// Qué documentos salen en cada vista. Sin DOM: se prueba con node.

import { normalizar, plano, datosGrupo } from './config.js';

const DIA = 24 * 60 * 60 * 1000;

export function pasaFiltros(doc, filtros) {
  if (!filtros[doc.tipo]) return false;
  if (doc.material && !filtros.material) return false;
  return true;
}

export function porFecha(docs) {
  return [...docs].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

export function recientes(docs, ahora, dias = 7, maximo = 15) {
  const desde = ahora - dias * DIA;
  return porFecha(docs.filter(d => d.zona !== 'otros' && new Date(d.fecha).getTime() >= desde)).slice(0, maximo);
}

export function fijados(docs) {
  return docs.filter(d => d.fijado).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Lo que está fuera de DAW y Proyectos, o suelto justo dentro de ellas
export function bandeja(docs) {
  return porFecha(docs.filter(d => d.zona === 'otros' || d.grupo === 'General'));
}

// Grupos de una zona: los de la configuración siempre, y las carpetas nuevas si tienen algo
export function gruposDeZona(zona, docs, config) {
  const deZona = docs.filter(d => d.zona === zona && d.grupo !== 'General');
  const conocidos = config.grupos.filter(g => g.zona === zona);
  const claves = new Set(conocidos.map(g => normalizar(g.nombre)));
  const grupos = conocidos.map(g => ({ ...g, conocido: true, docs: deZona.filter(d => normalizar(d.grupo) === normalizar(g.nombre)) }));
  [...new Set(deZona.map(d => d.grupo))]
    .filter(nombre => !claves.has(normalizar(nombre)))
    .sort((a, b) => a.localeCompare(b, 'es'))
    .forEach(nombre => grupos.push({ ...datosGrupo(config, nombre, zona), docs: deZona.filter(d => d.grupo === nombre) }));
  return grupos;
}

// Documentos de un grupo repartidos por subcarpeta; los sueltos, primero
export function porSubcarpeta(docs) {
  const mapa = new Map();
  porFecha(docs).forEach(d => {
    const clave = d.subcarpeta || '';
    if (!mapa.has(clave)) mapa.set(clave, []);
    mapa.get(clave).push(d);
  });
  return [...mapa.entries()]
    .sort(([a], [b]) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b, 'es', { numeric: true })))
    .map(([nombre, lista]) => ({ nombre, docs: lista }));
}

export function buscarPorNombre(docs, texto, config) {
  const palabras = plano(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  return porFecha(docs.filter(d => {
    const grupo = datosGrupo(config, d.grupo, d.zona);
    const pajar = plano([d.nombre, d.grupo, d.subcarpeta, grupo.sigla].join(' '));
    return palabras.every(p => pajar.includes(p));
  }));
}
