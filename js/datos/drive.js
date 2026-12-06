// Todo lo que habla con Google: entrar en la cuenta y usar la API de Drive.

import { CLIENT_ID } from '../../config.js';
import { MIMES, MIME_ATAJO, MIME_CARPETA } from '../logica/clasificar.js';
import { leerLocal, guardarLocal, olvidarLocal } from './almacen.js';

const API = 'https://www.googleapis.com/drive/v3';
const SUBIDA = 'https://www.googleapis.com/upload/drive/v3';
const PERMISO = 'https://www.googleapis.com/auth/drive';
const NOMBRE_CONFIG = 'arch-config.json';

export const CAMPOS_ARCHIVO = 'id,name,mimeType,modifiedTime,webViewLink,parents,ownedByMe,trashed,properties,capabilities(canEdit),shortcutDetails(targetId,targetMimeType)';
const CAMPOS_CARPETA = 'id,name,parents,mimeType,trashed,ownedByMe,properties,capabilities(canEdit)';

// La sesión dura lo que dice Google (una hora). Se guarda para que la app instalada
// no pida entrar cada vez que se abre dentro de esa hora.
let sesion = leerLocal('sesion', null);

export function hayClienteId() {
  return Boolean(CLIENT_ID);
}

export function tokenValido() {
  return Boolean(sesion && sesion.caduca > Date.now());
}

// Milisegundos que le quedan a la sesión (0 si ya ha caducado)
export function quedaSesion() {
  return sesion ? Math.max(0, sesion.caduca - Date.now()) : 0;
}

function olvidarSesion() {
  sesion = null;
  olvidarLocal('sesion');
}

export function cerrarSesion() {
  if (sesion && window.google && google.accounts) google.accounts.oauth2.revoke(sesion.valor, () => {});
  olvidarSesion();
}

// Abre la ventana de Google. Debe llamarse justo al pulsar un botón, o el navegador la bloquea.
// Con «pista» (el correo de la última vez) y sin pedir cuenta, renovar es un solo clic.
export function entrar(pista) {
  return new Promise((resolver, rechazar) => {
    if (!window.google || !google.accounts) {
      rechazar({ tipo: 'sin-google' });
      return;
    }
    const cliente = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: PERMISO,
      hint: pista || undefined,
      callback: respuesta => {
        if (respuesta.error) {
          rechazar({ tipo: 'entrada', detalle: respuesta.error });
          return;
        }
        sesion = {
          valor: respuesta.access_token,
          caduca: Date.now() + (Number(respuesta.expires_in) - 60) * 1000
        };
        guardarLocal('sesion', sesion);
        resolver();
      },
      error_callback: error => rechazar({ tipo: 'entrada', detalle: error.type })
    });
    cliente.requestAccessToken({ prompt: pista ? '' : 'select_account' });
  });
}

async function pedir(url, opciones = {}) {
  if (!tokenValido()) throw { tipo: 'sesion' };
  const cabeceras = { Authorization: 'Bearer ' + sesion.valor, ...(opciones.headers || {}) };
  if (typeof opciones.body === 'string' && !cabeceras['Content-Type']) cabeceras['Content-Type'] = 'application/json';
  let respuesta;
  try {
    respuesta = await fetch(url, { ...opciones, headers: cabeceras });
  } catch (error) {
    throw { tipo: 'red' };
  }
  if (respuesta.status === 401) {
    olvidarSesion();
    throw { tipo: 'sesion' };
  }
  if (!respuesta.ok) {
    let detalle = '';
    try { detalle = (await respuesta.json()).error.message; } catch (error) { /* sin detalle */ }
    throw { tipo: respuesta.status === 429 || respuesta.status >= 500 ? 'ocupado' : 'rechazo', estado: respuesta.status, detalle };
  }
  return respuesta.json();
}

// Solo lecturas: si Google está ocupado, se reintenta una vez
async function leer(ruta) {
  try {
    return await pedir(API + ruta);
  } catch (error) {
    if (error.tipo !== 'ocupado') throw error;
    await new Promise(r => setTimeout(r, 1000 + Math.random() * 1000));
    return pedir(API + ruta);
  }
}

async function listar(consulta, campos, maxPaginas = 50, tamano = 1000) {
  const todos = [];
  let pagina = '';
  let vueltas = 0;
  do {
    const parametros = new URLSearchParams({ q: consulta, pageSize: String(tamano), fields: 'nextPageToken,files(' + campos + ')' });
    if (pagina) parametros.set('pageToken', pagina);
    const datos = await leer('/files?' + parametros);
    todos.push(...(datos.files || []));
    pagina = datos.nextPageToken || '';
    vueltas++;
  } while (pagina && vueltas < maxPaginas);
  return todos;
}

export function leerCarpetas() {
  return listar("mimeType = '" + MIME_CARPETA + "' and trashed = false", CAMPOS_CARPETA);
}

export function leerArchivos() {
  const tipos = [...MIMES, MIME_ATAJO].map(t => "mimeType = '" + t + "'").join(' or ');
  return listar('trashed = false and (' + tipos + ')', CAMPOS_ARCHIVO);
}

// Id de «Mi unidad», para saber qué carpetas están arriba del todo
export function leerRaiz() {
  return leer('/files/root?fields=id').then(d => d.id);
}

export function leerCuenta() {
  return leer('/about?fields=user(emailAddress)').then(d => d.user.emailAddress);
}

// ---------- Cambios desde la última vez ----------

export function leerTokenCambios() {
  return leer('/changes/startPageToken').then(d => d.startPageToken);
}

export async function leerCambios(token) {
  const cambios = [];
  let pagina = token;
  let vueltas = 0;
  while (pagina && vueltas < 50) {
    const parametros = new URLSearchParams({
      pageToken: pagina,
      pageSize: '1000',
      includeRemoved: 'true',
      spaces: 'drive',
      fields: 'nextPageToken,newStartPageToken,changes(fileId,removed,file(' + CAMPOS_ARCHIVO + '))'
    });
    const datos = await leer('/changes?' + parametros);
    cambios.push(...(datos.changes || []));
    if (datos.newStartPageToken) return { cambios, token: datos.newStartPageToken };
    pagina = datos.nextPageToken;
    vueltas++;
  }
  throw { tipo: 'cambios' };
}

// ---------- Escrituras (siempre tras un clic del usuario) ----------

// Renombra y/o mueve con una sola petición: o se hace todo, o nada
export function guardarCambios(id, { nombre, destino, padres }) {
  const parametros = new URLSearchParams({ fields: CAMPOS_ARCHIVO });
  if (destino) {
    parametros.set('addParents', destino);
    parametros.set('removeParents', padres.join(','));
  }
  return pedir(API + '/files/' + encodeURIComponent(id) + '?' + parametros, {
    method: 'PATCH',
    body: JSON.stringify(nombre ? { name: nombre } : {})
  });
}

// «Fijar» se guarda en el propio archivo: no cambia ni el nombre ni el contenido
export function fijar(id, valor) {
  const parametros = new URLSearchParams({ fields: CAMPOS_ARCHIVO });
  return pedir(API + '/files/' + encodeURIComponent(id) + '?' + parametros, {
    method: 'PATCH',
    body: JSON.stringify({ properties: { arch_fijado: valor ? '1' : null } })
  });
}

// ---------- Búsqueda dentro del contenido ----------

export async function buscarContenido(texto) {
  const seguro = texto.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const archivos = await listar("fullText contains '" + seguro + "' and trashed = false", 'id', 1, 200);
  return new Set(archivos.map(a => a.id));
}

// ---------- Configuración en Drive ----------

export async function leerConfig() {
  const encontrados = await listar("name = '" + NOMBRE_CONFIG + "' and trashed = false and 'me' in owners", 'id,modifiedTime', 1, 10);
  if (!encontrados.length) return null;
  const elegido = encontrados.sort((a, b) => String(b.modifiedTime).localeCompare(String(a.modifiedTime)))[0];
  try {
    return { id: elegido.id, datos: await leer('/files/' + encodeURIComponent(elegido.id) + '?alt=media') };
  } catch (error) {
    if (error.tipo === 'rechazo') return { id: elegido.id, datos: null };
    throw error;
  }
}

export async function guardarConfig(id, datos) {
  const cuerpo = JSON.stringify(datos, null, 2);
  if (id) {
    await pedir(SUBIDA + '/files/' + encodeURIComponent(id) + '?uploadType=media&fields=id', { method: 'PATCH', body: cuerpo });
    return id;
  }
  const limite = 'arch' + Math.random().toString(36).slice(2);
  const meta = JSON.stringify({ name: NOMBRE_CONFIG, mimeType: 'application/json', description: 'Configuración de Arch: módulos, siglas y colores.' });
  const multiparte = [
    '--' + limite, 'Content-Type: application/json; charset=UTF-8', '', meta,
    '--' + limite, 'Content-Type: application/json', '', cuerpo,
    '--' + limite + '--', ''
  ].join('\r\n');
  const creado = await pedir(SUBIDA + '/files?uploadType=multipart&fields=id', {
    method: 'POST',
    headers: { 'Content-Type': 'multipart/related; boundary=' + limite },
    body: multiparte
  });
  return creado.id;
}
