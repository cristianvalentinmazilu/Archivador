// Decide dónde va cada documento. No toca la página ni Drive, y por eso se puede probar solo.

const TIPOS = {
  'application/vnd.google-apps.document': 'D',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'W',
  'application/msword': 'W',
  'application/pdf': 'P'
};

const MODULOS = [
  { sigla: 'NT', nombre: 'Noves tecnologies', color: '--nt' },
  { sigla: 'DEP', nombre: "Desplegament d'aplicacions web", color: '--dep' },
  { sigla: 'IPO', nombre: 'IPO', color: '--ipo' },
  { sigla: 'PRO', nombre: 'Programació', color: '--pro' },
  { sigla: 'SI', nombre: 'Sistemes informàtics', color: '--si' },
  { sigla: 'BD', nombre: 'Bases de dades', color: '--bd' },
  { sigla: 'DIG', nombre: 'Digitalització', color: '--dig' },
  { sigla: 'DIW', nombre: "Disseny d'interfícies web", color: '--diw' },
  { sigla: 'LM', nombre: 'Llenguatges de marques', color: '--lm' }
];

const PROYECTOS = [
  { sigla: 'CINC', nombre: 'Cinc', color: '--cinc' },
  { sigla: 'ML', nombre: 'Mucho latte', color: '--ml' }
];

// Compara nombres sin fijarse en mayúsculas, apóstrofos curvos ni puntos finales («Cinc.»)
function normalizar(texto) {
  return String(texto || '')
    .normalize('NFC')
    .replace(/[’`]/g, "'")
    .replace(/[.\s]+$/, '')
    .trim()
    .toLowerCase();
}

function buscarGrupo(nombre) {
  return [...MODULOS, ...PROYECTOS].find(g => normalizar(g.nombre) === normalizar(nombre)) || null;
}

// Prepara las carpetas para consultarlas rápido y marca las que son repos de Git
function prepararCarpetas(carpetas) {
  const porId = new Map(carpetas.map(c => [c.id, c]));
  const repos = new Set();
  carpetas.forEach(c => {
    if (c.name === '.git' && c.parents && c.parents[0]) repos.add(c.parents[0]);
  });
  return { porId, repos };
}

// Ruta de carpetas de un archivo, de arriba abajo
function rutaDe(idPadre, porId) {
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
function clasificar(archivo, carpetas) {
  const tipo = TIPOS[archivo.mimeType];
  if (!tipo) return null;

  const ruta = rutaDe(archivo.parents && archivo.parents[0], carpetas.porId);
  const nombres = ruta.map(c => normalizar(c.name));
  const posDaw = nombres.indexOf('daw');
  const posProy = nombres.indexOf('proyectos');

  let zona = 'otros';
  let raiz = -1;
  if (posDaw >= 0 && (posProy < 0 || posDaw < posProy)) { zona = 'daw'; raiz = posDaw; }
  else if (posProy >= 0) { zona = 'proy'; raiz = posProy; }

  const base = {
    id: archivo.id,
    nombre: archivo.name,
    tipo,
    fecha: archivo.modifiedTime,
    enlace: archivo.webViewLink,
    padres: archivo.parents || [],
    esMio: archivo.ownedByMe === true
  };

  // Fuera de DAW y Proyectos no se enseñan PDF: pueden ser papeles personales
  if (zona === 'otros') {
    if (tipo === 'P') return null;
    return { ...base, zona, grupo: 'Otros', material: false, enRepo: false, editable: false };
  }

  const debajo = ruta.slice(raiz + 1);
  if (debajo.some(c => c.name.startsWith('.') || c.name === 'node_modules')) return null;

  const enRepo = ruta.some(c => carpetas.repos.has(c.id));
  const material = /_alumne/i.test(archivo.name) || debajo.some(c => /^(client|enunciats?)$/i.test(c.name));

  return {
    ...base,
    zona,
    grupo: debajo.length ? debajo[0].name : 'General',
    material,
    enRepo,
    // Lo de los repos no se toca: afectaría a Git y al trabajo en grupo
    editable: base.esMio && !enRepo
  };
}

// Carpetas a las que se puede mover un documento: las de primer nivel, sin ocultas ni repos
function destinos(carpetas) {
  const lista = [];
  carpetas.porId.forEach(c => {
    const padre = c.parents && carpetas.porId.get(c.parents[0]);
    if (!padre) return;
    const zona = normalizar(padre.name);
    if (zona !== 'daw' && zona !== 'proyectos') return;
    if (c.name.startsWith('.') || carpetas.repos.has(c.id)) return;
    lista.push({ id: c.id, nombre: c.name, zona: zona === 'daw' ? 'daw' : 'proy' });
  });
  return lista.sort((a, b) => a.zona.localeCompare(b.zona) || a.nombre.localeCompare(b.nombre, 'es'));
}

function separarExtension(nombre) {
  const m = String(nombre).match(/^(.*)(\.(?:docx?|pdf))$/i);
  return m ? { base: m[1], extension: m[2] } : { base: String(nombre), extension: '' };
}

// Nombre para enseñar en la lista: sin sigla, sin «Meu - » y sin extensión
function nombreLimpio(nombre) {
  return separarExtension(nombre).base
    .replace(/^(NT|DEP|IPO|PRO|SI|BD|DIG|DIW|LM|CINC|ML) - /, '')
    .replace(/^Meu - /, '');
}

// Nombre propuesto al editar: pone la sigla del grupo si aún no la tiene
function nombreConSigla(nombre, sigla) {
  const { base } = separarExtension(nombre);
  if (!sigla || /^[A-Z]{2,4} - /.test(base)) return base;
  return sigla + ' - ' + base;
}

function nombreValido(base) {
  const limpio = String(base).trim();
  return limpio.length > 0 && !/[\/\\:]/.test(limpio);
}

if (typeof module !== 'undefined') {
  module.exports = { TIPOS, MODULOS, PROYECTOS, normalizar, buscarGrupo, prepararCarpetas, rutaDe, clasificar, destinos, separarExtension, nombreLimpio, nombreConSigla, nombreValido };
}
