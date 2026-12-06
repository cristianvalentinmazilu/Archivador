// Paleta de comandos (⌘K / Ctrl K): escribir y saltar a cualquier documento, módulo o vista.

import { el } from './componentes.js';
import { plano } from '../logica/config.js';

const $ = id => document.getElementById(id);
const MAXIMO = 30;

// obtenerEntradas() devuelve [{ titulo, detalle, tipo, accion }]
export function iniciarComandos(obtenerEntradas) {
  const dialogo = $('comandos');
  const campo = $('comandos-campo');
  const lista = $('comandos-lista');
  let resultados = [];
  let elegido = 0;

  function pintar() {
    const palabras = plano(campo.value).split(/\s+/).filter(Boolean);
    const todas = obtenerEntradas();
    resultados = (palabras.length
      ? todas.filter(e => { const t = plano(e.titulo + ' ' + (e.detalle || '')); return palabras.every(p => t.includes(p)); })
      : todas.filter(e => e.tipo === 'vista' || e.tipo === 'acción')
    ).slice(0, MAXIMO);
    elegido = Math.min(elegido, Math.max(0, resultados.length - 1));
    lista.replaceChildren(...resultados.map((e, i) => el('li', {
      id: 'comando-' + i, role: 'option', class: 'comando', 'aria-selected': String(i === elegido),
      onmousedown: ev => { ev.preventDefault(); ejecutar(i); },
      onmousemove: () => { if (elegido !== i) { elegido = i; marcar(); } }
    },
      el('span', { class: 'comando-tipo', texto: e.tipo }),
      el('span', { class: 'comando-titulo', texto: e.titulo }),
      e.detalle ? el('span', { class: 'comando-detalle', texto: e.detalle }) : null
    )));
    if (!resultados.length) lista.append(el('li', { class: 'comando vacio', texto: 'Nada coincide.' }));
    campo.setAttribute('aria-activedescendant', resultados.length ? 'comando-' + elegido : '');
  }

  function marcar() {
    [...lista.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === elegido)));
    const activo = lista.children[elegido];
    if (activo) activo.scrollIntoView({ block: 'nearest' });
    campo.setAttribute('aria-activedescendant', 'comando-' + elegido);
  }

  function ejecutar(i) {
    const entrada = resultados[i];
    if (!entrada) return;
    dialogo.close();
    entrada.accion();
  }

  function abrir() {
    if (dialogo.open) return;
    campo.value = '';
    elegido = 0;
    pintar();
    dialogo.showModal();
    campo.focus();
  }

  campo.addEventListener('input', () => { elegido = 0; pintar(); });
  campo.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); elegido = Math.min(elegido + 1, resultados.length - 1); marcar(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); elegido = Math.max(elegido - 1, 0); marcar(); }
    else if (e.key === 'Enter') { e.preventDefault(); ejecutar(elegido); }
  });
  dialogo.addEventListener('click', e => { if (e.target === dialogo) dialogo.close(); });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      abrir();
    }
  });

  return { abrir };
}
