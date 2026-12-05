// Diálogo para renombrar y mover un documento. Una sola petición a Drive: o se hace todo, o nada.

import { el } from './componentes.js';
import { destinos, raices, separarExtension, nombreConSigla, nombreValido } from '../logica/clasificar.js';
import { buscarGrupo, normalizar } from '../logica/config.js';

const $ = id => document.getElementById(id);

export function crearDialogoEdicion({ obtener, guardar, explicarError }) {
  let editando = null;
  let opciones = [];

  function cambios() {
    const base = $('campo-nombre').value.trim();
    const nombre = base + $('campo-extension').textContent;
    const destino = $('campo-carpeta').value;
    return {
      base,
      nombre: nombre !== editando.nombre ? nombre : null,
      destino: destino && !editando.padres.includes(destino) ? destino : null
    };
  }

  function resumir() {
    const { base, nombre, destino } = cambios();
    const partes = [];
    if (nombre) partes.push('Se renombrará a «' + nombre + '».');
    if (destino) {
      const opcion = $('campo-carpeta').selectedOptions[0];
      partes.push('Se moverá a «' + opcion.textContent + '». También cambiará en tu Mac.');
    }
    $('dialogo-resumen').textContent = partes.join(' ') || 'No hay cambios.';
    $('dialogo-guardar').disabled = !nombreValido(base) || (!nombre && !destino);
  }

  function abrir(doc) {
    const { carpetas, config } = obtener();
    if (!carpetas) return false;
    editando = doc;
    const grupo = buscarGrupo(config, doc.grupo);
    $('campo-nombre').value = nombreConSigla(doc.nombre, grupo && grupo.sigla);
    $('campo-extension').textContent = separarExtension(doc.nombre).extension;

    opciones = destinos(carpetas);
    const actual = opciones.find(d => doc.padres.includes(d.id))
      || opciones.find(d => normalizar(d.nombre) === normalizar(doc.grupo) && doc.subcarpeta === '');
    const grupoOpciones = (etiqueta, lista) => lista.length
      ? el('optgroup', { label: etiqueta }, lista.map(d => el('option', { value: d.id, texto: d.nombre })))
      : null;
    const sinCambio = el('option', { value: '', texto: actual ? actual.nombre : 'Dejarlo donde está' + (doc.subcarpeta ? ' (' + doc.subcarpeta + ')' : '') });
    $('campo-carpeta').replaceChildren(
      sinCambio,
      grupoOpciones('Módulos', opciones.filter(d => d.zona === 'daw' && d !== actual)),
      grupoOpciones('Proyectos', opciones.filter(d => d.zona === 'proy' && d !== actual)),
      grupoOpciones('Raíz', raices(carpetas).filter(r => !doc.padres.includes(r.id)))
    );
    $('campo-carpeta').value = '';
    $('dialogo-error').hidden = true;
    resumir();
    $('dialogo').showModal();
    return true;
  }

  async function enviar(evento) {
    evento.preventDefault();
    const { base, nombre, destino } = cambios();
    if (!nombreValido(base) || (!nombre && !destino)) return;
    const boton = $('dialogo-guardar');
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    $('dialogo-error').hidden = true;
    try {
      await guardar(editando, { nombre, destino });
      $('dialogo').close();
    } catch (error) {
      $('dialogo-error').textContent = explicarError(error);
      $('dialogo-error').hidden = false;
    } finally {
      boton.textContent = 'Guardar';
      if ($('dialogo').open) resumir();
    }
  }

  $('dialogo-form').addEventListener('submit', enviar);
  $('dialogo-cancelar').addEventListener('click', () => $('dialogo').close());
  $('campo-nombre').addEventListener('input', resumir);
  $('campo-carpeta').addEventListener('change', resumir);

  return { abrir };
}
