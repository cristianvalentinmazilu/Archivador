// Cada vista devuelve { titulo, nodos }. Reciben el contexto con los datos ya filtrados.

import { el, icono, listaDocumentos, tarjetaGrupo, losaDocumento, seccion, vacio, colorVar } from './componentes.js';
import { recientes, fijados, bandeja, gruposDeZona, porSubcarpeta, buscarPorNombre } from '../logica/vistas.js';
import { PALETA, normalizar, siglaAutomatica, siglaValida, buscarGrupo } from '../logica/config.js';

const NOMBRE_ZONA = { daw: 'Módulos', proy: 'Proyectos' };

function chipsGrupos(zona, ctx) {
  return el('div', { class: 'chips' }, gruposDeZona(zona, ctx.documentos, ctx.config).map(g =>
    el('a', { class: 'chip', href: '#/grupo/' + zona + '/' + encodeURIComponent(g.nombre), estilo: { '--c': colorVar(g.color) }, title: g.nombre },
      el('span', { class: 'chip-sigla', texto: g.sigla }),
      el('span', { class: 'chip-nombre', texto: g.nombre }),
      el('span', { class: 'cuantos', texto: String(g.docs.length) })
    )
  ));
}

export function vistaInicio(ctx) {
  const nodos = [];
  const lista = fijados(ctx.documentos);
  if (lista.length) nodos.push(seccion('Fijados', listaDocumentos(lista, ctx, { mezcla: true, conRuta: true })));

  const ultimos = recientes(ctx.documentos, ctx.ahora);
  nodos.push(seccion('Esta semana',
    ultimos.length ? listaDocumentos(ultimos, ctx, { mezcla: true, conRuta: true }) : vacio('No has tocado nada en los últimos 7 días.')
  ));

  const sueltos = bandeja(ctx.todos).length;
  if (sueltos) {
    nodos.push(el('a', { class: 'pista', href: '#/bandeja' }, icono('bandeja'),
      el('span', { texto: sueltos + (sueltos === 1 ? ' documento sin clasificar' : ' documentos sin clasificar') + ' en la Bandeja' }),
      el('span', { class: 'flecha', texto: '→' })));
  }

  nodos.push(seccion('Módulos', chipsGrupos('daw', ctx)));
  nodos.push(seccion('Proyectos', chipsGrupos('proy', ctx)));
  if (!lista.length) nodos.push(el('p', { class: 'nota' }, 'Consejo: pulsa ', icono('pin', 'icono en-linea'), ' en un documento para fijarlo aquí arriba.'));
  return { titulo: 'Inicio', nodos };
}

export function vistaZona(ctx, zona) {
  const grupos = gruposDeZona(zona, ctx.documentos, ctx.config);
  return {
    titulo: NOMBRE_ZONA[zona],
    nodos: [el('div', { class: 'rejilla' }, grupos.map(g => tarjetaGrupo(g, ctx, { vacio: ctx.cargando && !ctx.todos.length ? 'Cargando…' : 'Nada con estos filtros.' })))]
  };
}

export function vistaGrupo(ctx, zona, nombre) {
  const grupo = gruposDeZona(zona, ctx.documentos, ctx.config).find(g => normalizar(g.nombre) === normalizar(nombre));
  if (!grupo) {
    return { titulo: nombre, nodos: [vacio('No hay ningún módulo o proyecto con ese nombre, o no tiene nada con estos filtros.'), el('a', { href: '#/' + (zona === 'proy' ? 'proyectos' : 'modulos'), texto: '← Volver' })] };
  }
  const cabecera = el('div', { class: 'cabecera-grupo', estilo: { '--c': colorVar(grupo.color) } },
    el('a', { class: 'volver', href: '#/' + (zona === 'proy' ? 'proyectos' : 'modulos'), texto: '← ' + NOMBRE_ZONA[zona] }),
    el('div', { class: 'cabecera-grupo-fila' },
      el('span', { class: 'pestana grande', texto: grupo.sigla }),
      el('span', { class: 'cuantos', texto: grupo.docs.length + (grupo.docs.length === 1 ? ' documento' : ' documentos') }),
      el('div', { class: 'conmutador', role: 'group', 'aria-label': 'Forma de ver' },
        el('button', { type: 'button', class: 'accion', 'aria-pressed': String(ctx.modo === 'lista'), title: 'Lista', 'aria-label': 'Ver en lista', onclick: () => ctx.cambiarModo('lista') }, icono('lista')),
        el('button', { type: 'button', class: 'accion', 'aria-pressed': String(ctx.modo === 'cuadricula'), title: 'Cuadrícula', 'aria-label': 'Ver en cuadrícula', onclick: () => ctx.cambiarModo('cuadricula') }, icono('cuadricula'))
      )
    )
  );
  const partes = porSubcarpeta(grupo.docs).map(sub =>
    el('section', { class: 'subcarpeta', estilo: { '--c': colorVar(grupo.color) } },
      el('h3', {}, sub.nombre || 'Sueltos en ' + grupo.nombre, el('span', { class: 'cuantos', texto: String(sub.docs.length) })),
      ctx.modo === 'cuadricula'
        ? el('ul', { class: 'mosaico' }, sub.docs.map(d => losaDocumento(d, ctx)))
        : listaDocumentos(sub.docs, ctx)
    )
  );
  return { titulo: grupo.nombre, nodos: [cabecera, ...(partes.length ? partes : [vacio('Nada con estos filtros.')])] };
}

export function vistaBandeja(ctx) {
  const todos = bandeja(ctx.documentos);
  const sueltos = todos.filter(d => d.zona !== 'otros');
  const fuera = todos.filter(d => d.zona === 'otros');
  const nodos = [el('p', { class: 'nota', texto: 'Documentos que aún no están en ningún módulo ni proyecto. Pulsa «Editar» para moverlos a su sitio. Los PDF e imágenes de fuera no salen nunca, por si son papeles personales.' })];
  if (sueltos.length) nodos.push(seccion('Sueltos en DAW o Proyectos', listaDocumentos(sueltos, ctx)));
  if (fuera.length) nodos.push(seccion('Fuera de DAW y Proyectos', listaDocumentos(fuera, ctx)));
  if (!todos.length) nodos.push(vacio('Todo en su sitio. 🎉'));
  return { titulo: 'Bandeja', nodos };
}

export function vistaBuscar(ctx, texto) {
  const porNombre = buscarPorNombre(ctx.documentos, texto, ctx.config);
  const nodos = [seccion('Por nombre', porNombre.length ? listaDocumentos(porNombre.slice(0, 100), ctx, { mezcla: true, conRuta: true }) : vacio('Ningún nombre coincide.'))];

  const c = ctx.contenido;
  let dentro;
  if (!c.disponible) dentro = vacio('Entra con Google para buscar también dentro de los documentos.');
  else if (texto.trim().length < 3) dentro = vacio('Escribe al menos 3 letras para buscar dentro.');
  else if (c.cargando || c.texto !== texto) dentro = vacio('Buscando dentro de los documentos…');
  else if (c.error) dentro = vacio(c.error);
  else {
    const vistos = new Set(porNombre.map(d => d.id));
    const extra = ctx.documentos.filter(d => c.ids.has(d.id) && !vistos.has(d.id));
    dentro = extra.length ? listaDocumentos(extra, ctx, { mezcla: true, conRuta: true }) : vacio('Nada más dentro del contenido.');
  }
  nodos.push(seccion('Dentro del contenido', dentro));
  return { titulo: 'Buscar «' + texto + '»', nodos };
}

export function vistaAjustes(ctx) {
  // Filas: las carpetas reales de DAW y Proyectos, más los grupos de la config que ya no tengan carpeta
  const filas = [];
  const vistos = new Set();
  ctx.destinos.forEach(d => {
    const conocido = buscarGrupo(ctx.config, d.nombre);
    vistos.add(normalizar(d.nombre));
    filas.push({ zona: d.zona, nombre: d.nombre, sigla: conocido ? conocido.sigla : siglaAutomatica(d.nombre), color: conocido ? conocido.color : 'gris', nuevo: !conocido });
  });
  ctx.config.grupos.forEach(g => {
    if (!vistos.has(normalizar(g.nombre))) filas.push({ ...g, sinCarpeta: true });
  });
  filas.sort((a, b) => a.zona.localeCompare(b.zona) || a.nombre.localeCompare(b.nombre, 'es'));

  const cuerpo = el('tbody', {}, filas.map(f => {
    const muestra = el('span', { class: 'muestra', estilo: { '--c': colorVar(f.color) } });
    const color = el('select', { 'aria-label': 'Color de ' + f.nombre, 'data-campo': 'color', onchange: e => muestra.style.setProperty('--c', colorVar(e.target.value)) },
      Object.entries(PALETA).map(([clave, nombre]) => el('option', { value: clave, selected: clave === f.color, texto: nombre })));
    return el('tr', { 'data-zona': f.zona, 'data-nombre': f.nombre },
      el('td', { class: 'celda-zona', texto: f.zona === 'daw' ? 'Módulo' : 'Proyecto' }),
      el('td', {}, f.nombre, f.nuevo ? el('span', { class: 'detalle', texto: 'nueva' }) : null, f.sinCarpeta ? el('span', { class: 'detalle', texto: 'sin carpeta' }) : null),
      el('td', {}, el('input', { value: f.sigla, maxlength: '5', 'aria-label': 'Sigla de ' + f.nombre, 'data-campo': 'sigla', class: 'sigla-campo', autocomplete: 'off' })),
      el('td', {}, el('span', { class: 'color-campo' }, muestra, color))
    );
  }));

  const estadoGuardar = el('p', { class: 'nota', 'aria-live': 'polite', texto: ctx.idConfig ? 'Se guarda en «arch-config.json», en tu Drive.' : 'Aún no hay «arch-config.json» en tu Drive: se creará al guardar.' });
  const tabla = el('table', { class: 'tabla-grupos' },
    el('thead', {}, el('tr', {}, el('th', { texto: 'Tipo' }), el('th', { texto: 'Carpeta' }), el('th', { texto: 'Sigla' }), el('th', { texto: 'Color' }))),
    cuerpo);

  const guardar = el('button', {
    type: 'button', class: 'boton boton-principal', texto: 'Guardar en Drive',
    onclick: () => {
      const grupos = [...cuerpo.querySelectorAll('tr')].map(tr => ({
        zona: tr.dataset.zona,
        nombre: tr.dataset.nombre,
        sigla: tr.querySelector('[data-campo="sigla"]').value.trim().toUpperCase(),
        color: tr.querySelector('[data-campo="color"]').value
      }));
      const mala = grupos.find(g => !siglaValida(g.sigla));
      if (mala) {
        estadoGuardar.textContent = 'La sigla de «' + mala.nombre + '» tiene que ser de 1 a 5 letras o números, sin espacios.';
        return;
      }
      ctx.alGuardarConfig(grupos, estadoGuardar, guardar);
    }
  });

  return {
    titulo: 'Ajustes',
    nodos: [
      seccion('Módulos y proyectos',
        el('p', { class: 'nota', texto: 'Las carpetas de primer nivel dentro de DAW y Proyectos. La sigla es la que va delante de los nombres («DEP - Laboratori 1»).' }),
        el('div', { class: 'tabla-caja' }, tabla),
        el('div', { class: 'fila-botones' }, guardar),
        estadoGuardar
      ),
      seccion('Cuenta',
        el('p', { class: 'nota', texto: ctx.cuenta ? 'Conectado como ' + ctx.cuenta + '.' : 'Sin sesión.' }),
        el('div', { class: 'fila-botones' },
          el('button', { type: 'button', class: 'boton', texto: 'Releer todo Drive', onclick: ctx.alReleer }),
          ctx.cuenta ? el('button', { type: 'button', class: 'boton', texto: 'Salir', onclick: ctx.alSalir }) : null
        )
      ),
      seccion('Atajos de teclado',
        el('ul', { class: 'atajos' },
          el('li', {}, el('kbd', { texto: '⌘ K' }), ' o ', el('kbd', { texto: 'Ctrl K' }), ' — ir a cualquier documento, módulo o vista'),
          el('li', {}, el('kbd', { texto: '/' }), ' — buscar')
        )
      )
    ]
  };
}
