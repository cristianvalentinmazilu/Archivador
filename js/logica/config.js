// Configuración de Arch: qué módulos y proyectos hay, con su sigla y su color.
// Se guarda en «arch-config.json» dentro de Drive; si no existe, se usa la inicial.

export const PALETA = {
  azul: 'Azul', verde: 'Verde', naranja: 'Naranja', violeta: 'Violeta', cian: 'Cian', frambuesa: 'Frambuesa',
  oliva: 'Oliva', rosa: 'Rosa', ocre: 'Ocre', coral: 'Coral', marron: 'Marrón', gris: 'Gris'
};

export const CONFIG_INICIAL = Object.freeze({
  version: 1,
  grupos: [
    { zona: 'daw', nombre: 'Noves tecnologies', sigla: 'NT', color: 'azul' },
    { zona: 'daw', nombre: "Desplegament d'aplicacions web", sigla: 'DEP', color: 'verde' },
    { zona: 'daw', nombre: 'IPO', sigla: 'IPO', color: 'naranja' },
    { zona: 'daw', nombre: 'Programació', sigla: 'PRO', color: 'violeta' },
    { zona: 'daw', nombre: 'Sistemes informàtics', sigla: 'SI', color: 'cian' },
    { zona: 'daw', nombre: 'Bases de dades', sigla: 'BD', color: 'frambuesa' },
    { zona: 'daw', nombre: 'Digitalització', sigla: 'DIG', color: 'oliva' },
    { zona: 'daw', nombre: "Disseny d'interfícies web", sigla: 'DIW', color: 'rosa' },
    { zona: 'daw', nombre: 'Llenguatges de marques', sigla: 'LM', color: 'ocre' },
    { zona: 'proy', nombre: 'Cinc', sigla: 'CINC', color: 'coral' },
    { zona: 'proy', nombre: 'Mucho latte', sigla: 'ML', color: 'marron' }
  ]
});

// Compara nombres sin fijarse en mayúsculas, apóstrofos curvos ni puntos finales («Cinc.»)
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFC')
    .replace(/[’`]/g, "'")
    .replace(/[.\s]+$/, '')
    .trim()
    .toLowerCase();
}

// Para buscar: además, sin acentos
export function plano(texto) {
  return normalizar(texto).normalize('NFD').replace(/\p{M}/gu, '');
}

export function siglaValida(sigla) {
  return /^[A-Z0-9]{1,5}$/.test(String(sigla || ''));
}

export function siglaAutomatica(nombre) {
  return plano(nombre).replace(/[^a-z0-9]/g, '').slice(0, 4).toUpperCase() || '···';
}

// Acepta lo que venga de Drive y devuelve siempre una configuración válida
export function crearConfig(datos) {
  if (!datos || !Array.isArray(datos.grupos)) return clonar(CONFIG_INICIAL);
  const vistos = new Set();
  const grupos = datos.grupos
    .filter(g => g && (g.zona === 'daw' || g.zona === 'proy') && typeof g.nombre === 'string' && g.nombre.trim())
    .map(g => ({
      zona: g.zona,
      nombre: g.nombre.trim(),
      sigla: siglaValida(String(g.sigla || '').toUpperCase()) ? String(g.sigla).toUpperCase() : siglaAutomatica(g.nombre),
      color: PALETA[g.color] ? g.color : 'gris'
    }))
    .filter(g => {
      const clave = normalizar(g.nombre);
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
  return { version: 1, grupos };
}

function clonar(config) {
  return { version: config.version, grupos: config.grupos.map(g => ({ ...g })) };
}

export function buscarGrupo(config, nombre) {
  return config.grupos.find(g => normalizar(g.nombre) === normalizar(nombre)) || null;
}

// Sigla y color de un grupo, aunque no esté en la configuración
export function datosGrupo(config, nombre, zona) {
  const conocido = buscarGrupo(config, nombre);
  if (conocido) return { ...conocido, conocido: true };
  return { zona, nombre, sigla: siglaAutomatica(nombre), color: 'gris', conocido: false };
}

export function siglas(config) {
  return config.grupos.map(g => g.sigla);
}
