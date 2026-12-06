// Decide dónde va cada documento. No toca la página ni Drive, y por eso se puede probar solo.

import { normalizar } from './config.js';

export const MIME_CARPETA = 'application/vnd.google-apps.folder';
export const MIME_ATAJO = 'application/vnd.google-apps.shortcut';

export const TIPOS = {
  'application/vnd.google-apps.document': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'doc',
  'application/msword': 'doc',
  'application/pdf': 'pdf',
  'application/vnd.google-apps.spreadsheet': 'hoja',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'hoja',
  'application/vnd.ms-excel': 'hoja',
  'application/vnd.google-apps.presentation': 'diapo',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'diapo',
  'application/vnd.ms-powerpoint': 'diapo',
  'image/png': 'imagen',
  'image/jpeg': 'imagen',
  'image/webp': 'imagen',
  'image/gif': 'imagen',
  'image/heic': 'imagen',
  'image/svg+xml': 'imagen'
};

export const INFO_TIPOS = {
  doc: { letra: 'D', etiqueta: 'Documentos' },
  pdf: { letra: 'P', etiqueta: 'PDF' },
  hoja: { letra: 'H', etiqueta: 'Hojas de cálculo' },
  diapo: { letra: 'S', etiqueta: 'Presentaciones' },
  imagen: { letra: 'I', etiqueta: 'Imágenes' }
};

// Google Docs y Word van en el mismo filtro, pero en la lista se distinguen por la letra
const MIMES_WORD = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword'
]);

export function letraDe(archivo, tipo) {
  const mime = archivo.mimeType === MIME_ATAJO ? archivo.shortcutDetails && archivo.shortcutDetails.targetMimeType : archivo.mimeType;
  return MIMES_WORD.has(mime) ? 'W' : INFO_TIPOS[tipo].letra;
}

// Tipos que pueden ser papeles o fotos personales: fuera de DAW y Proyectos no se enseñan
const PRIVADOS_FUERA = new Set(['pdf', 'imagen']);

export function tipoDe(archivo) {
  if (!archivo) return null;
  if (archivo.mimeType === MIME_ATAJO) {
    return TIPOS[archivo.shortcutDetails && archivo.shortcutDetails.targetMimeType] || null;
  }
  return TIPOS[archivo.mimeType] || null;
}

// Prepara las carpetas para consultarlas rápido y marca las que son repos de Git
export function prepararCarpetas(carpetas) {
  const porId = new Map(carpetas.map(c => [c.id, c]));
  const repos = new Set();
  carpetas.forEach(c => {
    if (c.name === '.git' && c.parents && c.parents[0]) repos.add(c.parents[0]);
  });
  return { porId, repos };
}

// Ruta de carpetas de un archivo, de arriba abajo
export function rutaDe(idPadre, porId) {
  const ruta = [];
  let id = idPadre;
  let vueltas = 0;
  while (id && porId.has(id) && vueltas < 40) {
    const carpeta = porId.get(id);
    ruta.unshift(carpeta);
    id = carpeta.parents && carpeta.parents[0];
    vueltas++;
  }
  return ruta;
}

// Devuelve el documento ya clasificado, o null si no debe salir en la app
export function clasificar(archivo, carpetas) {
  const tipo = tipoDe(archivo);
  if (!tipo || archivo.trashed) return null;

  const ruta = rutaDe(archivo.parents && archivo.parents[0], carpetas.porId);
  const nombres = ruta.map(c => normalizar(c.name));
  const posDaw = nombres.indexOf('daw');
  const posProy = nombres.indexOf('proyectos');

  let zona = 'otros';
  let raiz = -1;
  if (posDaw >= 0 && (posProy < 0 || posDaw < posProy)) { zona = 'daw'; raiz = posDaw; }
  else if (posProy >= 0) { zona = 'proy'; raiz = posProy; }

  const atajo = archivo.mimeType === MIME_ATAJO;
  const base = {
    id: archivo.id,
    nombre: archivo.name,
    tipo,
    letra: letraDe(archivo, tipo),
    fecha: archivo.modifiedTime,
    enlace: archivo.webViewLink,
    padres: archivo.parents || [],
    esMio: archivo.ownedByMe === true,
    puedeEditar: Boolean(archivo.capabilities && archivo.capabilities.canEdit),
    fijado: Boolean(archivo.properties && archivo.properties.arch_fijado === '1'),
    atajo
  };

  if (zona === 'otros') {
    if (PRIVADOS_FUERA.has(tipo)) return null;
    return { ...base, zona, grupo: 'Otros', subcarpeta: '', material: false, enRepo: false, editable: base.esMio && !atajo };
  }

  const debajo = ruta.slice(raiz + 1);
  if (debajo.some(c => c.name.startsWith('.') || c.name === 'node_modules')) return null;

  const enRepo = ruta.some(c => carpetas.repos.has(c.id));
  const material = /_alumne/i.test(archivo.name) || debajo.some(c => /^(client|enunciats?)$/i.test(c.name));

  return {
    ...base,
    zona,
    grupo: debajo.length ? debajo[0].name : 'General',
    subcarpeta: debajo.length > 1 ? debajo[1].name : '',
    material,
    enRepo,
    // Lo de los repos no se toca: afectaría a Git y al trabajo en grupo
    editable: base.esMio && !enRepo && !atajo
  };
}

// Carpetas a las que se puede mover un documento: las de primer nivel, sin ocultas ni repos
export function destinos(carpetas) {
  const lista = [];
  carpetas.porId.forEach(c => {
    const padre = c.parents && carpetas.porId.get(c.parents[0]);
    if (!padre || c.trashed) return;
    const zona = normalizar(padre.name);
    if (zona !== 'daw' && zona !== 'proyectos') return;
    if (c.name.startsWith('.') || carpetas.repos.has(c.id)) return;
    lista.push({ id: c.id, nombre: c.name, zona: zona === 'daw' ? 'daw' : 'proy' });
  });
  return lista.sort((a, b) => a.zona.localeCompare(b.zona) || a.nombre.localeCompare(b.nombre, 'es'));
}

// Las carpetas DAW y Proyectos en sí, para poder sacar algo de la Bandeja a la raíz
export function raices(carpetas) {
  const lista = [];
  carpetas.porId.forEach(c => {
    const nombre = normalizar(c.name);
    if (!c.trashed && (nombre === 'daw' || nombre === 'proyectos')) lista.push({ id: c.id, nombre: c.name });
  });
  return lista;
}

const EXTENSIONES = /^(.*)(\.(?:docx?|pdf|xlsx?|pptx?|png|jpe?g|webp|gif|heic|svg))$/i;

export function separarExtension(nombre) {
  const m = String(nombre).match(EXTENSIONES);
  return m ? { base: m[1], extension: m[2] } : { base: String(nombre), extension: '' };
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Nombre para enseñar en la lista: sin sigla, sin «Meu - » y sin extensión
export function nombreLimpio(nombre, listaSiglas = []) {
  let base = separarExtension(nombre).base;
  if (listaSiglas.length) {
    const patron = new RegExp('^(' + listaSiglas.map(escaparRegex).join('|') + ') - ');
    base = base.replace(patron, '');
  }
  return base.replace(/^Meu - /, '') || base;
}

// Nombre propuesto al editar: pone la sigla del grupo si aún no la tiene
export function nombreConSigla(nombre, sigla) {
  const { base } = separarExtension(nombre);
  if (!sigla || /^[A-Z0-9]{1,5} - /.test(base)) return base;
  return sigla + ' - ' + base;
}

export function nombreValido(base) {
  const limpio = String(base).trim();
  return limpio.length > 0 && !/[\/\\:]/.test(limpio);
}
