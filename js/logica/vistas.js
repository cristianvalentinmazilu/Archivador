// Qué sale en cada vista. Sin DOM: se prueba con node.

import { plano } from './config.js';
import { carpetaOculta, datosCarpeta } from './clasificar.js';

const DIA = 24 * 60 * 60 * 1000;

export function pasaFiltros(doc, filtros) {
  return Boolean(filtros[doc.tipo]);
}

export function porFecha(docs) {
  return [...docs].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

function porNombre(lista) {
  return [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

export function recientes(docs, ahora, dias = 7, maximo = 15) {
  const desde = ahora - dias * DIA;
  return porFecha(docs.filter(d => new Date(d.fecha).getTime() >= desde)).slice(0, maximo);
}

export function fijados(lista) {
  return porNombre(lista.filter(d => d.fijado));
}

// Índice para no recorrer todos los documentos en cada carpeta
export function indexar(docs) {
  const porPadre = new Map();
  docs.forEach(d => {
    if (!porPadre.has(d.padre)) porPadre.set(d.padre, []);
    porPadre.get(d.padre).push(d);
  });
  return porPadre;
}

function subcarpetas(id, carpetas) {
  return (carpetas.hijas.get(id) || []).filter(c => !carpetaOculta(c.name));
}

// Lo que hay dentro de una carpeta: sus subcarpetas (por nombre) y sus documentos (más recientes primero)
export function contenidoCarpeta(id, porPadre, carpetas) {
  return {
    carpetas: porNombre(subcarpetas(id, carpetas).map(c => ({ ...datosCarpeta(c, carpetas), elementos: contarElementos(c.id, porPadre, carpetas) }))),
    docs: porFecha(porPadre.get(id) || [])
  };
}

export function contarElementos(id, porPadre, carpetas) {
  return subcarpetas(id, carpetas).length + (porPadre.get(id) || []).length;
}

// La entrada de «Carpetas», como en Drive: Mi unidad, Ordenadores y Compartido conmigo
export function raizCarpetas(docs, porPadre, carpetas) {
  const unidad = carpetas.raiz ? contenidoCarpeta(carpetas.raiz, porPadre, carpetas) : { carpetas: [], docs: [] };
  const ordenadores = [];
  const compartidas = [];
  carpetas.porId.forEach(c => {
    if (carpetaOculta(c.name)) return;
    const padre = c.parents && c.parents[0];
    const fila = () => ({ ...datosCarpeta(c, carpetas), elementos: contarElementos(c.id, porPadre, carpetas) });
    if (!padre) (c.ownedByMe === false ? compartidas : ordenadores).push(fila());
    else if (padre !== carpetas.raiz && !carpetas.porId.has(padre)) compartidas.push(fila());
  });
  const docsCompartidos = docs.filter(d => d.origen === 'compartido' && !d.ruta.length);
  return {
    unidad,
    ordenadores: porNombre(ordenadores),
    compartido: { carpetas: porNombre(compartidas), docs: porFecha(docsCompartidos) }
  };
}

export function buscarPorNombre(docs, texto) {
  const palabras = plano(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  return porFecha(docs.filter(d => {
    const pajar = plano([d.nombre, ...d.ruta.map(r => r.nombre)].join(' '));
    return palabras.every(p => pajar.includes(p));
  }));
}

export function buscarCarpetas(carpetas, texto, porPadre) {
  const palabras = plano(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  const lista = [];
  carpetas.porId.forEach(c => {
    if (carpetaOculta(c.name)) return;
    const nombre = plano(c.name);
    if (!palabras.every(p => nombre.includes(p))) return;
    const datos = datosCarpeta(c, carpetas);
    if (datos.ruta.some(r => carpetaOculta(r.nombre))) return;
    lista.push({ ...datos, elementos: contarElementos(c.id, porPadre, carpetas) });
  });
  return porNombre(lista);
}
