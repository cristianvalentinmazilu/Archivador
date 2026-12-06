// Piezas de la página que se repiten: iconos, filas de documento, carpetas.

import { INFO_TIPOS, nombreLimpio } from '../logica/clasificar.js';
import { colorCarpeta } from '../logica/config.js';

// Crea un elemento: el('a', { href: '#', class: 'x', onclick }, hijos…)
export function el(etiqueta, props = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  Object.entries(props).forEach(([clave, valor]) => {
    if (valor === false || valor == null) return;
    if (clave === 'class') nodo.className = valor;
    else if (clave === 'texto') nodo.textContent = valor;
    else if (clave.startsWith('on')) nodo[clave] = valor;
    else if (clave === 'estilo') Object.entries(valor).forEach(([k, val]) => nodo.style.setProperty(k, val));
    else nodo.setAttribute(clave, valor === true ? '' : valor);
  });
  nodo.append(...hijos.flat().filter(h => h != null && h !== false));
  return nodo;
}

function svg(clase, viewBox, contenido) {
  const caja = document.createElement('span');
  caja.className = clase;
  caja.setAttribute('aria-hidden', 'true');
  caja.innerHTML = '<svg viewBox="' + viewBox + '" xmlns="http://www.w3.org/2000/svg">' + contenido + '</svg>';
  return caja;
}

// ---------- Iconos de interfaz (trazo) ----------

const TRAZOS = {
  inicio: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  carpetas: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h4l2 2h7A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  pin: '<path d="M9 4h6l-1 6 3 3v1.5H7V13l3-3z"/><path d="M12 14.5V20"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
  cuadricula: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  color: '<circle cx="12" cy="12" r="8"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="14.5" cy="9" r="1.2" fill="currentColor"/><circle cx="15.5" cy="14" r="1.2" fill="currentColor"/>'
};

export function icono(nombre, clase = 'icono') {
  return svg(clase, '0 0 24 24', '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + TRAZOS[nombre] + '</g>');
}

// ---------- Ilustraciones de archivo ----------

// Hoja con la esquina doblada, de 32×40
const HOJA = '<path d="M5 1.5h17.5L31 10v26.5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-33a2 2 0 0 1 2-2z" fill="COLOR"/>'
  + '<path d="M22.5 1.5V8a2 2 0 0 0 2 2H31z" fill="#fff" fill-opacity=".45"/>';
const LETRA = (letra, tam = 13) => '<text x="17" y="30" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="' + tam + '" fill="#fff">' + letra + '</text>';

const DIBUJOS = {
  doc: { color: '#3b7bf0', dentro: '<path d="M9 17h16M9 21.5h16M9 26h16M9 30.5h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' },
  word: { color: '#2b5fb4', dentro: LETRA('W') },
  pdf: { color: '#e2393b', dentro: '<rect x="5.5" y="21" width="23" height="11" rx="2" fill="#fff" fill-opacity=".22"/>' + LETRA('PDF', 9.5).replace('y="30"', 'y="29.8"') },
  hoja: { color: '#1f9d55', dentro: '<rect x="8.5" y="16" width="17" height="16" rx="1" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M8.5 21.3h17M8.5 26.6h17M14.2 16v16" stroke="#fff" stroke-width="1.8"/>' },
  excel: { color: '#1b7340', dentro: LETRA('X') },
  diapo: { color: '#f2a516', dentro: '<rect x="8" y="17" width="18" height="12" rx="1.5" fill="none" stroke="#fff" stroke-width="2"/>' },
  powerpoint: { color: '#d0532b', dentro: LETRA('P') },
  imagen: { color: '#8a5cf5', dentro: '<circle cx="12" cy="18" r="2.6" fill="#fff"/><path d="M7 32l6.5-7.5 4.5 4.5 3.5-3.5L27 32z" fill="#fff"/>' }
};

const NOMBRES_FORMATO = { doc: 'Google Docs', word: 'Word', pdf: 'PDF', hoja: 'Hoja de cálculo', excel: 'Excel', diapo: 'Presentación', powerpoint: 'PowerPoint', imagen: 'Imagen' };

export function iconoArchivo(formato, clase = 'archivo-icono') {
  const dibujo = DIBUJOS[formato] || DIBUJOS.doc;
  const caja = svg(clase, '0 0 34 40', HOJA.replace('COLOR', dibujo.color) + dibujo.dentro);
  caja.title = NOMBRES_FORMATO[formato] || '';
  return caja;
}

export function iconoCarpeta(clase = 'carpeta-icono') {
  return svg(clase, '0 0 40 32',
    '<path d="M2 5a3 3 0 0 1 3-3h10l4 4h16a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="currentColor"/>'
    + '<path d="M2 11a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="currentColor"/>'
    + '<path d="M2 11a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#fff" fill-opacity=".18"/>');
}

export function colorVar(color) {
  return color ? 'var(--c-' + color + ')' : 'var(--carpeta)';
}

export function formatoFecha(iso) {
  const fecha = new Date(iso);
  if (isNaN(fecha)) return '';
  const opciones = { day: 'numeric', month: 'short' };
  if (fecha.getFullYear() !== new Date().getFullYear()) opciones.year = '2-digit';
  return fecha.toLocaleDateString('es-ES', opciones).replace('.', '');
}

function elementos(n) {
  return n === 0 ? 'Vacía' : n + (n === 1 ? ' elemento' : ' elementos');
}

// ---------- Documentos ----------

function botonFijar(item, ctx) {
  return el('button', {
    type: 'button', class: 'accion fijar', 'aria-pressed': String(item.fijado),
    'aria-label': (item.fijado ? 'Quitar de fijados ' : 'Fijar ') + item.nombre,
    title: item.fijado ? 'Quitar de fijados' : 'Fijar en Inicio',
    onclick: e => { e.preventDefault(); ctx.alFijar(item); }
  }, icono('pin'));
}

// Una fila de documento. «conRuta» añade la carpeta en la que está (para listas mezcladas).
export function filaDocumento(doc, ctx, { conRuta = false } = {}) {
  const detalle = [];
  if (conRuta) detalle.push(doc.ruta.length ? doc.ruta[doc.ruta.length - 1].nombre : doc.origen === 'compartido' ? 'Compartido' : 'Mi unidad');
  if (doc.atajo) detalle.push('acceso directo');

  const fila = el('li', { class: 'fila' },
    el('a', { class: 'documento', href: doc.enlace, target: '_blank', rel: 'noopener', title: doc.nombre },
      iconoArchivo(doc.formato),
      el('span', { class: 'nombre' },
        nombreLimpio(doc.nombre),
        detalle.length ? el('span', { class: 'detalle', texto: detalle.join(' · ') }) : null
      ),
      el('span', { class: 'fecha', texto: formatoFecha(doc.fecha) })
    )
  );
  const acciones = el('span', { class: 'acciones-fila' });
  if (doc.puedeEditar) acciones.append(botonFijar(doc, ctx));
  if (doc.editable) {
    acciones.append(el('button', { type: 'button', class: 'accion editar', texto: 'Editar', 'aria-label': 'Renombrar o mover ' + doc.nombre, onclick: () => ctx.alEditar(doc) }));
  } else if (doc.enRepo) {
    acciones.append(el('span', { class: 'marca', texto: 'repo', title: 'Está dentro de un repo de Git y por eso no se edita desde aquí' }));
  }
  if (acciones.childNodes.length) fila.append(acciones);
  return fila;
}

export function listaDocumentos(docs, ctx, opciones) {
  return el('ul', { class: 'lista' }, docs.map(d => filaDocumento(d, ctx, opciones)));
}

// Documento como losa, para la vista en cuadrícula
export function losaDocumento(doc, ctx) {
  return el('li', { class: 'losa' },
    el('a', { href: doc.enlace, target: '_blank', rel: 'noopener', title: doc.nombre },
      iconoArchivo(doc.formato, 'archivo-icono grande'),
      el('span', { class: 'losa-nombre', texto: nombreLimpio(doc.nombre) }),
      el('span', { class: 'fecha', texto: formatoFecha(doc.fecha) })
    ),
    doc.editable ? el('button', { type: 'button', class: 'accion editar', texto: 'Editar', 'aria-label': 'Renombrar o mover ' + doc.nombre, onclick: () => ctx.alEditar(doc) }) : null
  );
}

export function mosaicoDocumentos(docs, ctx) {
  return el('ul', { class: 'mosaico' }, docs.map(d => losaDocumento(d, ctx)));
}

// ---------- Carpetas ----------

export function losaCarpeta(carpeta, ctx, { conRuta = false } = {}) {
  const color = colorCarpeta(ctx.config, carpeta.id);
  return el('li', { class: 'carpeta', estilo: { '--c': colorVar(color) } },
    el('a', { href: '#/carpeta/' + encodeURIComponent(carpeta.id), title: carpeta.nombre },
      iconoCarpeta(),
      el('span', { class: 'carpeta-texto' },
        el('span', { class: 'carpeta-nombre', texto: carpeta.nombre }),
        el('span', { class: 'carpeta-detalle', texto: conRuta && carpeta.ruta.length ? carpeta.ruta[carpeta.ruta.length - 1].nombre : elementos(carpeta.elementos || 0) })
      )
    ),
    carpeta.puedeEditar ? botonFijar(carpeta, ctx) : null
  );
}

export function rejillaCarpetas(carpetas, ctx, opciones) {
  return el('ul', { class: 'carpetas' }, carpetas.map(c => losaCarpeta(c, ctx, opciones)));
}

export function seccion(titulo, ...contenido) {
  return el('section', { class: 'seccion' }, titulo ? el('h2', { class: 'rotulo', texto: titulo }) : null, ...contenido);
}

export function vacio(texto) {
  return el('p', { class: 'vacio', texto });
}

export { INFO_TIPOS };
