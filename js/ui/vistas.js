// Cada vista devuelve { titulo, nodos }. Reciben el contexto con los datos ya filtrados.

import { el, icono, iconoCarpeta, listaDocumentos, mosaicoDocumentos, rejillaCarpetas, seccion, vacio, colorVar } from './componentes.js';
import { recientes, fijados, contenidoCarpeta, raizCarpetas, buscarPorNombre, buscarCarpetas } from '../logica/vistas.js';
import { datosCarpeta } from '../logica/clasificar.js';
import { PALETA, colorCarpeta } from '../logica/config.js';

function documentos(docs, ctx, opciones) {
  return ctx.modo === 'cuadricula' ? mosaicoDocumentos(docs, ctx) : listaDocumentos(docs, ctx, opciones);
}

function conmutador(ctx) {
  return el('div', { class: 'conmutador', role: 'group', 'aria-label': 'Forma de ver los archivos' },
    el('button', { type: 'button', class: 'accion', 'aria-pressed': String(ctx.modo === 'lista'), title: 'Lista', 'aria-label': 'Ver en lista', onclick: () => ctx.cambiarModo('lista') }, icono('lista')),
    el('button', { type: 'button', class: 'accion', 'aria-pressed': String(ctx.modo === 'cuadricula'), title: 'Cuadrícula', 'aria-label': 'Ver en cuadrícula', onclick: () => ctx.cambiarModo('cuadricula') }, icono('cuadricula'))
  );
}

export function vistaInicio(ctx) {
  const nodos = [];
  const carpetasFijadas = fijados(ctx.carpetasVisibles());
  const docsFijados = fijados(ctx.documentos);
  if (carpetasFijadas.length || docsFijados.length) {
    nodos.push(seccion('Fijados',
      carpetasFijadas.length ? rejillaCarpetas(carpetasFijadas.map(c => ({ ...c, elementos: ctx.contar(c.id) })), ctx) : null,
      docsFijados.length ? listaDocumentos(docsFijados, ctx, { conRuta: true }) : null
    ));
  }
  const ultimos = recientes(ctx.documentos, ctx.ahora);
  nodos.push(seccion('Esta semana',
    ultimos.length ? listaDocumentos(ultimos, ctx, { conRuta: true }) : vacio('No has tocado nada en los últimos 7 días.')));
  nodos.push(el('a', { class: 'pista', href: '#/carpetas' }, icono('carpetas'), el('span', { texto: 'Ver todas tus carpetas' }), el('span', { class: 'flecha', texto: '→' })));
  if (!carpetasFijadas.length && !docsFijados.length) {
    nodos.push(el('p', { class: 'nota' }, 'Consejo: pulsa ', icono('pin', 'icono en-linea'), ' en una carpeta o un documento para tenerlo aquí a mano.'));
  }
  return { titulo: 'Inicio', nodos };
}

export function vistaCarpetas(ctx) {
  const raiz = raizCarpetas(ctx.documentos, ctx.porPadre, ctx.carpetas);
  const nodos = [];
  const bloque = (titulo, { carpetas, docs }) => {
    if (!carpetas.length && !docs.length) return;
    nodos.push(seccion(titulo,
      carpetas.length ? rejillaCarpetas(carpetas, ctx) : null,
      docs.length ? documentos(docs, ctx) : null));
  };
  bloque('Mi unidad', raiz.unidad);
  bloque('Ordenadores', { carpetas: raiz.ordenadores, docs: [] });
  bloque('Compartido conmigo', raiz.compartido);
  if (!nodos.length) nodos.push(vacio(ctx.cargando ? 'Cargando tus carpetas…' : 'No hay nada que enseñar todavía.'));
  return { titulo: 'Carpetas', nodos: [el('div', { class: 'barra-vista' }, conmutador(ctx)), ...nodos] };
}

function selectorColor(carpeta, ctx) {
  const actual = colorCarpeta(ctx.config, carpeta.id);
  const opcion = (clave, nombre) => el('button', {
    type: 'button', class: 'muestra', title: nombre, 'aria-label': nombre, 'aria-pressed': String((actual || null) === clave),
    estilo: { '--c': colorVar(clave) },
    onclick: e => { e.target.closest('details').open = false; ctx.alColor(carpeta.id, clave); }
  });
  return el('details', { class: 'selector-color' },
    el('summary', { class: 'accion', title: 'Color de la carpeta', 'aria-label': 'Color de la carpeta' }, icono('color')),
    el('div', { class: 'paleta' },
      opcion(null, 'Sin color'),
      Object.entries(PALETA).map(([clave, nombre]) => opcion(clave, nombre))
    )
  );
}

function migas(carpeta, ctx) {
  const partes = [el('a', { href: '#/carpetas', texto: carpeta.origen === 'compartido' && !carpeta.ruta.length ? 'Compartido conmigo' : 'Carpetas' })];
  carpeta.ruta.forEach(r => partes.push(el('span', { class: 'separador', texto: '›' }), el('a', { href: '#/carpeta/' + encodeURIComponent(r.id), texto: r.nombre })));
  return el('nav', { class: 'migas', 'aria-label': 'Ruta' }, partes);
}

export function vistaCarpeta(ctx, id) {
  const cruda = ctx.carpetas.porId.get(id);
  if (!cruda) {
    return { titulo: 'Carpeta', nodos: [vacio(ctx.cargando ? 'Cargando…' : 'Esta carpeta ya no existe o no se puede ver.'), el('a', { class: 'volver', href: '#/carpetas', texto: '← Carpetas' })] };
  }
  const carpeta = datosCarpeta(cruda, ctx.carpetas);
  const dentro = contenidoCarpeta(id, ctx.porPadre, ctx.carpetas);
  const total = dentro.carpetas.length + dentro.docs.length;
  const cabecera = el('div', { class: 'cabecera-carpeta', estilo: { '--c': colorVar(colorCarpeta(ctx.config, id)) } },
    migas(carpeta, ctx),
    el('div', { class: 'cabecera-carpeta-fila' },
      iconoCarpeta('carpeta-icono grande'),
      el('div', { class: 'carpeta-texto' },
        el('h1', { class: 'titulo-carpeta', texto: carpeta.nombre }),
        el('span', { class: 'cuantos', texto: total === 0 ? 'Vacía' : total + (total === 1 ? ' elemento' : ' elementos') })
      ),
      el('div', { class: 'herramientas-carpeta' },
        carpeta.puedeEditar ? el('button', {
          type: 'button', class: 'accion fijar', 'aria-pressed': String(carpeta.fijado), title: carpeta.fijado ? 'Quitar de fijados' : 'Fijar en Inicio',
          'aria-label': carpeta.fijado ? 'Quitar de fijados' : 'Fijar en Inicio', onclick: () => ctx.alFijar(carpeta)
        }, icono('pin')) : null,
        selectorColor(carpeta, ctx),
        conmutador(ctx)
      )
    )
  );
  const nodos = [cabecera];
  if (dentro.carpetas.length) nodos.push(seccion('Carpetas', rejillaCarpetas(dentro.carpetas, ctx)));
  if (dentro.docs.length) nodos.push(seccion('Archivos', documentos(dentro.docs, ctx)));
  if (!total) nodos.push(vacio('Esta carpeta está vacía, o lo que tiene no pasa los filtros.'));
  return { titulo: carpeta.nombre, nodos };
}

export function vistaBuscar(ctx, texto) {
  const nodos = [];
  const carpetas = buscarCarpetas(ctx.carpetas, texto, ctx.porPadre);
  if (carpetas.length) nodos.push(seccion('Carpetas', rejillaCarpetas(carpetas.slice(0, 24), ctx, { conRuta: true })));
  const porNombre = buscarPorNombre(ctx.documentos, texto);
  nodos.push(seccion('Archivos', porNombre.length ? listaDocumentos(porNombre.slice(0, 100), ctx, { conRuta: true }) : vacio('Ningún nombre coincide.')));

  const c = ctx.contenido;
  let dentro;
  if (!c.disponible) dentro = vacio('Entra con Google para buscar también dentro de los documentos.');
  else if (texto.trim().length < 3) dentro = vacio('Escribe al menos 3 letras para buscar dentro.');
  else if (c.cargando || c.texto !== texto) dentro = vacio('Buscando dentro de los documentos…');
  else if (c.error) dentro = vacio(c.error);
  else {
    const vistos = new Set(porNombre.map(d => d.id));
    const extra = ctx.documentos.filter(d => c.ids.has(d.id) && !vistos.has(d.id));
    dentro = extra.length ? listaDocumentos(extra, ctx, { conRuta: true }) : vacio('Nada más dentro del contenido.');
  }
  nodos.push(seccion('Dentro del contenido', dentro));
  return { titulo: 'Buscar «' + texto + '»', nodos };
}

export function vistaAjustes(ctx) {
  return {
    titulo: 'Ajustes',
    nodos: [
      seccion('Cuenta',
        el('p', { class: 'nota', texto: ctx.cuenta ? 'Conectado como ' + ctx.cuenta + '.' : 'Sin sesión.' }),
        el('div', { class: 'fila-botones' },
          el('button', { type: 'button', class: 'boton', texto: 'Releer todo Drive', onclick: ctx.alReleer }),
          ctx.cuenta ? el('button', { type: 'button', class: 'boton', texto: 'Salir', onclick: ctx.alSalir }) : null
        )
      ),
      seccion('Personalizar',
        el('p', { class: 'nota' }, 'El color de cada carpeta se cambia desde dentro de la carpeta, con el botón ', icono('color', 'icono en-linea'),
          '. Se guarda en «arch-config.json», en tu Drive, para verlo igual en todos tus dispositivos.')
      ),
      seccion('Atajos de teclado',
        el('ul', { class: 'atajos' },
          el('li', {}, el('kbd', { texto: '⌘ K' }), ' o ', el('kbd', { texto: 'Ctrl K' }), ' — ir a cualquier carpeta o archivo'),
          el('li', {}, el('kbd', { texto: '/' }), ' — buscar')
        )
      )
    ]
  };
}
