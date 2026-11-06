// Todo lo que habla con Google: entrar en la cuenta y usar la API de Drive.

const API = 'https://www.googleapis.com/drive/v3';
const PERMISO = 'https://www.googleapis.com/auth/drive';
const CLAVE_SESION = 'archivador-sesion';

let clienteToken = null;
let token = leerSesion();

function leerSesion() {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE_SESION));
    return guardada && guardada.caduca > Date.now() ? guardada.valor : null;
  } catch (error) {
    return null;
  }
}

function hayToken() {
  return Boolean(token);
}

function cerrarSesion() {
  if (token && window.google) google.accounts.oauth2.revoke(token, () => {});
  token = null;
  try { sessionStorage.removeItem(CLAVE_SESION); } catch (error) { /* sin almacenamiento */ }
}

// Abre la ventana de Google. Debe llamarse al pulsar un botón, o el navegador la bloquea.
function entrar() {
  return new Promise((resolver, rechazar) => {
    if (!window.google || !google.accounts) {
      rechazar({ tipo: 'sin-google' });
      return;
    }
    clienteToken = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: PERMISO,
      callback: respuesta => {
        if (respuesta.error) {
          rechazar({ tipo: 'entrada', detalle: respuesta.error });
          return;
        }
        token = respuesta.access_token;
        try {
          sessionStorage.setItem(CLAVE_SESION, JSON.stringify({
            valor: token,
            caduca: Date.now() + (Number(respuesta.expires_in) - 60) * 1000
          }));
        } catch (error) { /* sin almacenamiento: la sesión dura hasta recargar */ }
        resolver();
      },
      error_callback: error => rechazar({ tipo: 'entrada', detalle: error.type })
    });
    clienteToken.requestAccessToken({ prompt: token ? '' : 'select_account' });
  });
}

async function pedir(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(API + ruta, {
      ...opciones,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {})
      }
    });
  } catch (error) {
    throw { tipo: 'red' };
  }
  if (respuesta.status === 401) {
    token = null;
    try { sessionStorage.removeItem(CLAVE_SESION); } catch (error) { /* sin almacenamiento */ }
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
    return await pedir(ruta);
  } catch (error) {
    if (error.tipo !== 'ocupado') throw error;
    await new Promise(r => setTimeout(r, 1000 + Math.random() * 1000));
    return pedir(ruta);
  }
}

async function listar(consulta, campos) {
  const todos = [];
  let pagina = '';
  let vueltas = 0;
  do {
    const parametros = new URLSearchParams({
      q: consulta,
      pageSize: '1000',
      fields: 'nextPageToken,files(' + campos + ')'
    });
    if (pagina) parametros.set('pageToken', pagina);
    const datos = await leer('/files?' + parametros);
    todos.push(...(datos.files || []));
    pagina = datos.nextPageToken || '';
    vueltas++;
  } while (pagina && vueltas < 50);
  return todos;
}

function leerCarpetas() {
  return listar("mimeType = 'application/vnd.google-apps.folder' and trashed = false", 'id,name,parents');
}

function leerDocumentos() {
  const tipos = Object.keys(TIPOS).map(t => "mimeType = '" + t + "'").join(' or ');
  return listar('trashed = false and (' + tipos + ')', 'id,name,mimeType,modifiedTime,webViewLink,parents,ownedByMe');
}

function leerCuenta() {
  return leer('/about?fields=user(emailAddress)').then(d => d.user.emailAddress);
}

// Renombra y/o mueve con una sola petición: o se hace todo, o nada
function guardarCambios(id, { nombre, destino, padres }) {
  const parametros = new URLSearchParams({ fields: 'id,name,mimeType,modifiedTime,webViewLink,parents,ownedByMe' });
  if (destino) {
    parametros.set('addParents', destino);
    parametros.set('removeParents', padres.join(','));
  }
  return pedir('/files/' + encodeURIComponent(id) + '?' + parametros, {
    method: 'PATCH',
    body: JSON.stringify(nombre ? { name: nombre } : {})
  });
}
