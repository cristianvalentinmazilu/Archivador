// Prepara los archivos y carpetas de Drive para enseñarlos. No toca la página ni Drive, y por eso se puede probar solo.

export const MIME_CARPETA = 'application/vnd.google-apps.folder';
export const MIME_ATAJO = 'application/vnd.google-apps.shortcut';

const TIPOS = {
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

export const MIMES = Object.keys(TIPOS);

export const INFO_TIPOS = {
  doc: { etiqueta: 'Documentos' },
  pdf: { etiqueta: 'PDF' },
  hoja: { etiqueta: 'Hojas de cálculo' },
  diapo: { etiqueta: 'Presentaciones' },
  imagen: { etiqueta: 'Imágenes' }
};

// Formato concreto, para el dibujo: un Word no se dibuja igual que un Google Docs
const FORMATOS = {
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'word',
  'application/msword': 'word',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'excel',
  'application/vnd.ms-excel': 'excel',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'powerpoint',
  'application/vnd.ms-powerpoint': 'powerpoint'
};

function mimeReal(archivo) {
  return archivo.mimeType === MIME_ATAJO ? archivo.shortcutDetails && archivo.shortcutDetails.targetMimeType : archivo.mimeType;
}

export function tipoDe(archivo) {
  return (archivo && TIPOS[mimeReal(archivo)]) || null;
}

export function formatoDe(archivo) {
  return FORMATOS[mimeReal(archivo)] || tipoDe(archivo);
}

// Carpetas que no se enseñan: ocultas (.git, .claude…) y dependencias
export function carpetaOculta(nombre) {
  return nombre.startsWith('.') || nombre === 'node_modules';
}

// Prepara las carpetas para consultarlas rápido: por id, por padre, y cuáles son repos de Git
export function prepararCarpetas(lista, raiz = '') {
  const porId = new Map();
  const hijas = new Map();
  const repos = new Set();
  lista.forEach(c => {
    if (c.trashed) return;
    porId.set(c.id, c);
    if (c.name === '.git' && c.parents && c.parents[0]) repos.add(c.parents[0]);
  });
  porId.forEach(c => {
    const padre = c.parents && c.parents[0];
    if (!padre) return;
    if (!hijas.has(padre)) hijas.set(padre, []);
    hijas.get(padre).push(c);
  });
  return { porId, hijas, repos, raiz };
}

// Ruta de carpetas de un elemento, de arriba abajo
export function rutaDe(idPadre, carpetas) {
  const ruta = [];
  let id = idPadre;
  let vueltas = 0;
  while (id && carpetas.porId.has(id) && vueltas < 60) {
    const carpeta = carpetas.porId.get(id);
    ruta.unshift(carpeta);
    id = carpeta.parents && carpeta.parents[0];
    vueltas++;
  }
  return ruta;
}

// Una carpeta se enseña si ni ella ni ninguna de sus madres está oculta
export function carpetaVisible(carpeta, carpetas) {
  if (!carpeta || carpetaOculta(carpeta.name)) return false;
  return !rutaDe(carpeta.parents && carpeta.parents[0], carpetas).some(c => carpetaOculta(c.name));
}

// Dónde empieza una ruta: en «Mi unidad», en un ordenador sincronizado o en algo compartido
export function origenDe(ruta, idPadre, carpetas, esMio) {
  if (!ruta.length) {
    if (idPadre && idPadre === carpetas.raiz) return 'unidad';
    return esMio && !idPadre ? 'unidad' : 'compartido';
  }
  const arriba = ruta[0];
  const padreArriba = arriba.parents && arriba.parents[0];
  if (padreArriba === carpetas.raiz) return 'unidad';
  if (!padreArriba) return arriba.ownedByMe === false ? 'compartido' : 'ordenador';
  return 'compartido';
}

// Devuelve el archivo listo para enseñar, o null si no debe salir
export function clasificar(archivo, carpetas) {
  const tipo = tipoDe(archivo);
  if (!tipo || archivo.trashed) return null;
  const padre = (archivo.parents && archivo.parents[0]) || '';
  const ruta = rutaDe(padre, carpetas);
  if (ruta.some(c => carpetaOculta(c.name))) return null;

  const atajo = archivo.mimeType === MIME_ATAJO;
  const esMio = archivo.ownedByMe === true;
  const enRepo = ruta.some(c => carpetas.repos.has(c.id));
  return {
    id: archivo.id,
    nombre: archivo.name,
    tipo,
    formato: formatoDe(archivo),
    fecha: archivo.modifiedTime,
    enlace: archivo.webViewLink,
    padre,
    padres: archivo.parents || [],
    ruta: ruta.map(c => ({ id: c.id, nombre: c.name })),
    origen: origenDe(ruta, padre, carpetas, esMio),
    esMio,
    puedeEditar: Boolean(archivo.capabilities && archivo.capabilities.canEdit),
    fijado: Boolean(archivo.properties && archivo.properties.arch_fijado === '1'),
    atajo,
    enRepo,
    // Lo de los repos no se toca: afectaría a Git y al trabajo en grupo
    editable: esMio && !enRepo && !atajo
  };
}

// La carpeta, lista para enseñar
export function datosCarpeta(carpeta, carpetas) {
  const padre = (carpeta.parents && carpeta.parents[0]) || '';
  const ruta = rutaDe(padre, carpetas);
  return {
    id: carpeta.id,
    nombre: carpeta.name,
    padre,
    ruta: ruta.map(c => ({ id: c.id, nombre: c.name })),
    origen: origenDe(ruta, padre, carpetas, carpeta.ownedByMe !== false),
    puedeEditar: Boolean(carpeta.capabilities && carpeta.capabilities.canEdit),
    fijado: Boolean(carpeta.properties && carpeta.properties.arch_fijado === '1'),
    enRepo: carpetas.repos.has(carpeta.id) || ruta.some(c => carpetas.repos.has(c.id))
  };
}

// Carpetas a las que se puede mover un documento: todas las visibles, menos las de repos
export function destinos(carpetas) {
  const lista = [];
  carpetas.porId.forEach(c => {
    if (!carpetaVisible(c, carpetas)) return;
    const datos = datosCarpeta(c, carpetas);
    if (datos.enRepo || datos.origen === 'compartido') return;
    lista.push({ id: c.id, nombre: c.name, camino: [...datos.ruta.map(r => r.nombre), c.name].join(' / ') });
  });
  if (carpetas.raiz) lista.push({ id: carpetas.raiz, nombre: 'Mi unidad', camino: 'Mi unidad' });
  return lista.sort((a, b) => a.camino.localeCompare(b.camino, 'es', { numeric: true }));
}

const EXTENSIONES = /^(.*)(\.(?:docx?|pdf|xlsx?|pptx?|png|jpe?g|webp|gif|heic|svg))$/i;

export function separarExtension(nombre) {
  const m = String(nombre).match(EXTENSIONES);
  return m ? { base: m[1], extension: m[2] } : { base: String(nombre), extension: '' };
}

// Nombre para enseñar en la lista: sin la extensión
export function nombreLimpio(nombre) {
  return separarExtension(nombre).base || String(nombre);
}

export function nombreValido(base) {
  const limpio = String(base).trim();
  return limpio.length > 0 && !/[\/\\:]/.test(limpio);
}
