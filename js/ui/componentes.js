// Piezas de la página que se repiten: filas de documento, tarjetas de módulo, iconos.

import { INFO_TIPOS, nombreLimpio } from '../logica/clasificar.js';
import { datosGrupo, siglas } from '../logica/config.js';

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

// Iconos propios (trazos simples, 24×24)
const TRAZOS = {
  inicio: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  modulos: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  proyectos: '<path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h4l2 2h7A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/>',
  bandeja: '<path d="M4 13.5 6.5 5h11l2.5 8.5V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  actualizar: '<path d="M19 8a7.5 7.5 0 1 0 1 5"/><path d="M19.5 3.5V8H15"/>',
  buscar: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  pin: '<path d="M9 4h6l-1 6 3 3v1.5H7V13l3-3z"/><path d="M12 14.5V20"/>',
  lista: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
  cuadricula: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none"/>',
  atajo: '<path d="M7 17 17 7M9 7h8v8"/>'
};

export function icono(nombre, clase = 'icono') {
  const caja = document.createElement('span');
  caja.className = clase;
  caja.setAttribute('aria-hidden', 'true');
  caja.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + TRAZOS[nombre] + '</svg>';
  return caja;
}

export function colorVar(color) {
  return 'var(--c-' + color + ')';
}

function formatoFecha(iso) {
  const fecha = new Date(iso);
  if (isNaN(fecha)) return '';
  const opciones = { day: 'numeric', month: 'short' };
  if (fecha.getFullYear() !== new Date().getFullYear()) opciones.year = '2-digit';
  return fecha.toLocaleDateString('es-ES', opciones).replace('.', '');
}

// Una fila de documento. «mezcla» = la lista tiene documentos de varios módulos y se enseña la sigla.
export function filaDocumento(doc, ctx, { mezcla = false, conRuta = false } = {}) {
  const grupo = datosGrupo(ctx.config, doc.grupo, doc.zona);
  const fila = el('li', { class: 'fila', estilo: mezcla ? { '--c': doc.zona === 'otros' ? 'var(--c-gris)' : colorVar(grupo.color) } : {} });

  const detalle = [];
  if (conRuta && doc.subcarpeta) detalle.push(doc.subcarpeta);
  if (doc.atajo) detalle.push('acceso directo');

  const enlace = el('a', { class: 'documento', href: doc.enlace, target: '_blank', rel: 'noopener', title: doc.nombre },
    el('span', { class: 'tipo', title: INFO_TIPOS[doc.tipo].etiqueta, texto: INFO_TIPOS[doc.tipo].letra }),
    el('span', { class: 'nombre' },
      mezcla && doc.zona !== 'otros' && doc.grupo !== 'General' ? el('span', { class: 'sigla', texto: grupo.sigla }) : null,
      nombreLimpio(doc.nombre, siglas(ctx.config)),
      detalle.length ? el('span', { class: 'detalle', texto: detalle.join(' · ') }) : null
    ),
    el('span', { class: 'fecha', texto: formatoFecha(doc.fecha) })
  );
  fila.append(enlace);

  const acciones = el('span', { class: 'acciones-fila' });
  if (doc.puedeEditar) {
    const fijar = el('button', {
      type: 'button', class: 'accion fijar', 'aria-pressed': String(doc.fijado),
      'aria-label': (doc.fijado ? 'Quitar de fijados ' : 'Fijar ') + doc.nombre,
      title: doc.fijado ? 'Quitar de fijados' : 'Fijar en Inicio',
      onclick: () => ctx.alFijar(doc)
    }, icono('pin'));
    acciones.append(fijar);
  }
  if (doc.editable) {
    acciones.append(el('button', {
      type: 'button', class: 'accion editar', texto: 'Editar',
      'aria-label': 'Renombrar o mover ' + doc.nombre,
      onclick: () => ctx.alEditar(doc)
    }));
  } else if (doc.enRepo) {
    acciones.append(el('span', { class: 'marca', texto: 'repo', title: 'Está dentro de un repo de Git y por eso no se edita desde aquí' }));
  }
  if (acciones.childNodes.length) fila.append(acciones);
  return fila;
}

export function listaDocumentos(docs, ctx, opciones) {
  return el('ul', { class: 'lista' }, docs.map(d => filaDocumento(d, ctx, opciones)));
}

// Tarjeta de un módulo o proyecto: pestaña de color con la sigla y sus últimos documentos
export function tarjetaGrupo(grupo, ctx, { limite = 6, vacio = 'Nada con estos filtros.' } = {}) {
  const enlace = '#/grupo/' + grupo.zona + '/' + encodeURIComponent(grupo.nombre);
  const caja = el('article', { class: 'modulo', estilo: { '--c': colorVar(grupo.color) } },
    el('a', { class: 'pestana', href: enlace, texto: grupo.sigla }),
    el('div', { class: 'hoja' },
      el('h3', {}, el('a', { href: enlace, texto: grupo.nombre }), el('span', { class: 'cuantos', texto: String(grupo.docs.length) })),
      grupo.docs.length
        ? listaDocumentos(grupo.docs.slice(0, limite), ctx)
        : el('p', { class: 'vacio', texto: vacio }),
      grupo.docs.length > limite ? el('a', { class: 'ver-todo', href: enlace, texto: 'Ver los ' + grupo.docs.length + ' →' }) : null
    )
  );
  return caja;
}

// Documento como losa, para la vista en cuadrícula
export function losaDocumento(doc, ctx) {
  return el('li', { class: 'losa' },
    el('a', { href: doc.enlace, target: '_blank', rel: 'noopener', title: doc.nombre },
      el('span', { class: 'losa-tipo', texto: INFO_TIPOS[doc.tipo].letra }),
      el('span', { class: 'losa-nombre', texto: nombreLimpio(doc.nombre, siglas(ctx.config)) }),
      el('span', { class: 'fecha', texto: formatoFecha(doc.fecha) })
    ),
    doc.editable ? el('button', { type: 'button', class: 'accion editar', texto: 'Editar', 'aria-label': 'Renombrar o mover ' + doc.nombre, onclick: () => ctx.alEditar(doc) }) : null
  );
}

export function seccion(titulo, ...contenido) {
  return el('section', { class: 'seccion' }, el('h2', { class: 'rotulo', texto: titulo }), ...contenido);
}

export function vacio(texto) {
  return el('p', { class: 'vacio', texto });
}
