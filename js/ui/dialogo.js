// Diálogo para renombrar y mover un documento. Una sola petición a Drive: o se hace todo, o nada.

import { el } from './componentes.js';
import { destinos, separarExtension, nombreValido } from '../logica/clasificar.js';

const $ = id => document.getElementById(id);

export function crearDialogoEdicion({ obtenerCarpetas, guardar, explicarError }) {
  let editando = null;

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
    if (destino) partes.push('Se moverá a «' + $('campo-carpeta').selectedOptions[0].textContent + '». Si esa carpeta está en tu Mac, también cambiará allí.');
    $('dialogo-resumen').textContent = partes.join(' ') || 'No hay cambios.';
    $('dialogo-guardar').disabled = !nombreValido(base) || (!nombre && !destino);
  }

  function abrir(doc) {
    const carpetas = obtenerCarpetas();
    if (!carpetas) return false;
    editando = doc;
    $('campo-nombre').value = separarExtension(doc.nombre).base;
    $('campo-extension').textContent = separarExtension(doc.nombre).extension;
    const donde = doc.ruta.length ? doc.ruta.map(r => r.nombre).join(' / ') : 'Mi unidad';
    $('campo-carpeta').replaceChildren(
      el('option', { value: '', texto: 'Dejarlo en ' + donde }),
      ...destinos(carpetas).filter(d => !doc.padres.includes(d.id)).map(d => el('option', { value: d.id, texto: d.camino }))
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
