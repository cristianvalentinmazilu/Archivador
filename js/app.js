// Arranque de Arch: estado, rutas (#/inicio, #/carpetas, #/carpeta/<id>…), sincronización y sesión.

import * as drive from './datos/drive.js';
import { leerLocal, guardarLocal, olvidarLocal, migrarDeArchivador } from './datos/almacen.js';
import { Sincronizador } from './datos/sincronizar.js';
import { prepararCarpetas, clasificar, datosCarpeta, carpetaVisible, INFO_TIPOS } from './logica/clasificar.js';
import { crearConfig, conColor } from './logica/config.js';
import { pasaFiltros, indexar, contarElementos } from './logica/vistas.js';
import * as vistas from './ui/vistas.js';
import { el, icono } from './ui/componentes.js';
import { crearDialogoEdicion } from './ui/dialogo.js';
import { iniciarComandos } from './ui/comandos.js';

const $ = id => document.getElementById(id);

migrarDeArchivador();

const FILTROS = Object.entries(INFO_TIPOS).map(([clave, info]) => [clave, info.etiqueta]);
const AVISO_SESION = 5 * 60 * 1000;

const estado = {
  config: crearConfig(leerLocal('config', null)),
  idConfig: leerLocal('id-config', ''),
  carpetas: null,
  todos: [],
  cuenta: leerLocal('cuenta', ''),
  cargando: false,
  filtros: { doc: true, pdf: true, hoja: true, diapo: true, imagen: true, ...leerLocal('filtros', {}) },
  modo: leerLocal('modo', 'lista'),
  contenido: { texto: '', ids: new Set(), cargando: false, error: '', disponible: false }
};

const sinc = new Sincronizador(drive, leerLocal('cache', null));

// ---------- Avisos ----------

function avisar(texto, boton, accion) {
  $('aviso-texto').textContent = texto || '';
  $('aviso').hidden = !texto;
  $('aviso-boton').hidden = !boton;
  $('aviso-boton').textContent = boton || '';
  $('aviso-boton').onclick = accion || null;
}

function explicarError(error) {
  switch (error && error.tipo) {
    case 'sesion': return 'Tu sesión de Google ha caducado.';
    case 'red': return 'No hay conexión con Google. Te dejo la última lista guardada.';
    case 'ocupado': return 'Google Drive está ocupado ahora mismo. Prueba otra vez en un momento.';
    case 'sin-google': return 'No se ha podido cargar la entrada de Google. Revisa la conexión y recarga la página.';
    case 'entrada': return error.detalle === 'popup_closed' || error.detalle === 'access_denied'
      ? 'No has terminado de entrar con Google.'
      : 'Google no ha dejado entrar (' + (error.detalle || 'sin detalle') + ').';
    case 'rechazo': return 'Drive lo ha rechazado: ' + (error.detalle || 'sin detalle') + '.';
    default: return 'Algo ha fallado al hablar con Drive.';
  }
}

// ---------- Datos ----------

function reclasificar() {
  estado.carpetas = prepararCarpetas([...sinc.carpetas.values()], sinc.raiz);
  estado.todos = [...sinc.archivos.values()].map(a => clasificar(a, estado.carpetas)).filter(Boolean);
}

function guardarCache() {
  if (!guardarLocal('cache', sinc.copia())) olvidarLocal('cache');
}

// Ejecuta la acción con sesión. Si ha caducado, abre Google en el mismo clic (si no, el navegador lo bloquea).
function conSesion(accion) {
  if (drive.tokenValido()) return accion();
  return drive.entrar(estado.cuenta).then(accion);
}

async function cargar({ todo = false } = {}) {
  if (estado.cargando) return;
  estado.cargando = true;
  $('boton-actualizar').disabled = true;
  $('boton-actualizar').classList.add('girando');
  avisar('');
  mostrarContenido();
  pintarEstado(sinc.vacio ? 'Leyendo tu Drive por primera vez…' : 'Buscando cambios…');
  try {
    if (todo) sinc.token = '';
    const [, correo, config] = await Promise.all([sinc.actualizar(), estado.cuenta ? Promise.resolve(estado.cuenta) : drive.leerCuenta(), drive.leerConfig()]);
    estado.cuenta = correo;
    guardarLocal('cuenta', correo);
    if (config) {
      estado.idConfig = config.id;
      estado.config = crearConfig(config.datos);
      guardarLocal('config', estado.config);
      guardarLocal('id-config', config.id);
    }
    reclasificar();
    guardarCache();
  } catch (error) {
    if (error.tipo === 'sesion') avisar(explicarError(error), 'Volver a entrar', () => conSesion(cargar).catch(e => avisar(explicarError(e))));
    else avisar(explicarError(error), 'Reintentar', () => cargar());
  } finally {
    estado.cargando = false;
    $('boton-actualizar').disabled = false;
    $('boton-actualizar').classList.remove('girando');
    pintar();
  }
}

// ---------- Acciones sobre documentos ----------

const dialogo = crearDialogoEdicion({
  obtenerCarpetas: () => estado.carpetas,
  explicarError,
  guardar: async (doc, cambios) => {
    const nuevo = await conSesion(() => drive.guardarCambios(doc.id, { ...cambios, padres: doc.padres }));
    sinc.ponerArchivo(nuevo);
    reclasificar();
    guardarCache();
    avisar('Cambios guardados en «' + nuevo.name + '».');
    pintar();
  }
});

function alEditar(doc) {
  if (!dialogo.abrir(doc)) avisar('Espera a que termine de cargar la lista para poder editar.');
}

// Sirve para documentos y para carpetas
function alFijar(item) {
  conSesion(() => drive.fijar(item.id, !item.fijado))
    .then(nuevo => {
      sinc.ponerArchivo(nuevo);
      reclasificar();
      guardarCache();
      pintar();
    })
    .catch(error => avisar(explicarError(error)));
}

// El color se ve al momento; si Drive falla, se deshace
function alColor(id, color) {
  const anterior = estado.config;
  const config = conColor(anterior, id, color);
  estado.config = config;
  pintar();
  conSesion(() => drive.guardarConfig(estado.idConfig, config))
    .then(nuevoId => {
      estado.idConfig = nuevoId;
      guardarLocal('config', config);
      guardarLocal('id-config', nuevoId);
    })
    .catch(error => {
      estado.config = anterior;
      pintar();
      avisar(explicarError(error));
    });
}

function salir() {
  drive.cerrarSesion();
  sinc.carpetas.clear();
  sinc.archivos.clear();
  sinc.token = '';
  estado.todos = [];
  estado.carpetas = null;
  estado.cuenta = '';
  ['cache', 'cuenta', 'config', 'id-config'].forEach(olvidarLocal);
  estado.config = crearConfig(null);
  estado.idConfig = '';
  avisar('');
  location.hash = '#/inicio';
  mostrarEntrada();
}

// ---------- Búsqueda dentro del contenido ----------

let esperaBusqueda = 0;
function buscarDentro(texto) {
  clearTimeout(esperaBusqueda);
  const c = estado.contenido;
  c.disponible = drive.tokenValido() && navigator.onLine;
  if (!c.disponible || texto.length < 3) return;
  c.cargando = true;
  esperaBusqueda = setTimeout(async () => {
    try {
      const ids = await drive.buscarContenido(texto);
      if ($('buscador').value.trim() !== texto) return;
      Object.assign(c, { texto, ids, cargando: false, error: '' });
    } catch (error) {
      if ($('buscador').value.trim() !== texto) return;
      Object.assign(c, { texto, ids: new Set(), cargando: false, error: explicarError(error) });
    }
    pintar();
  }, 450);
}

// ---------- Pintar ----------

function leerRuta() {
  const partes = location.hash.replace(/^#\/?/, '').split('/').map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
  const vista = partes[0] || 'inicio';
  if (vista === 'carpeta' && partes[1]) return { vista, id: partes[1] };
  return { vista: ['inicio', 'carpetas', 'ajustes'].includes(vista) ? vista : 'inicio' };
}

function contexto() {
  const documentos = estado.todos.filter(d => pasaFiltros(d, estado.filtros));
  const porPadre = indexar(documentos);
  return {
    config: estado.config,
    todos: estado.todos,
    documentos,
    porPadre,
    carpetas: estado.carpetas,
    carpetasVisibles: () => [...estado.carpetas.porId.values()].filter(c => carpetaVisible(c, estado.carpetas)).map(c => datosCarpeta(c, estado.carpetas)),
    contar: id => contarElementos(id, porPadre, estado.carpetas),
    ahora: Date.now(),
    cargando: estado.cargando,
    modo: estado.modo,
    contenido: estado.contenido,
    cuenta: estado.cuenta,
    alEditar,
    alFijar,
    alColor,
    alSalir: salir,
    alReleer: () => conSesion(() => cargar({ todo: true })).catch(e => avisar(explicarError(e))),
    cambiarModo: modo => { estado.modo = modo; guardarLocal('modo', modo); pintar(); }
  };
}

function pintarEstado(texto) {
  if (texto) { $('estado').textContent = texto; return; }
  const total = estado.todos.length;
  const cuando = sinc.hora ? new Date(sinc.hora).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  $('estado').textContent = [total + (total === 1 ? ' archivo' : ' archivos'), cuando && 'actualizado ' + cuando].filter(Boolean).join(' · ');
}

function pintarFiltros() {
  $('filtros').replaceChildren(...FILTROS.map(([clave, etiqueta]) => el('button', {
    type: 'button', class: 'filtro', 'aria-pressed': String(Boolean(estado.filtros[clave])), texto: etiqueta,
    onclick: () => {
      estado.filtros[clave] = !estado.filtros[clave];
      guardarLocal('filtros', estado.filtros);
      pintar();
    }
  })));
}

function pintar() {
  const ruta = leerRuta();
  const texto = $('buscador').value.trim();
  const ctx = contexto();
  let resultado;
  if (texto) resultado = vistas.vistaBuscar(ctx, texto);
  else if (ruta.vista === 'carpetas') resultado = vistas.vistaCarpetas(ctx);
  else if (ruta.vista === 'carpeta') resultado = vistas.vistaCarpeta(ctx, ruta.id);
  else if (ruta.vista === 'ajustes') resultado = vistas.vistaAjustes(ctx);
  else resultado = vistas.vistaInicio(ctx);

  // Dentro de una carpeta, en el menú se marca «Carpetas»
  const activa = texto ? '' : ruta.vista === 'carpeta' ? 'carpetas' : ruta.vista;
  document.querySelectorAll('[data-vista]').forEach(a => {
    if (a.dataset.vista === activa) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  $('titulo').textContent = resultado.titulo;
  $('titulo').hidden = ruta.vista === 'carpeta' && !texto;
  document.title = resultado.titulo === 'Inicio' ? 'Arch' : resultado.titulo + ' · Arch';
  $('filtros').hidden = ruta.vista === 'ajustes' && !texto;
  pintarFiltros();
  $('vista').replaceChildren(...resultado.nodos);
  if (!estado.cargando) pintarEstado();
}

function mostrarEntrada() {
  $('entrada').hidden = false;
  $('contenido').hidden = !estado.todos.length;
  if (estado.todos.length) pintar();
  else pintarEstado('Sin sesión');
}

function mostrarContenido() {
  $('entrada').hidden = true;
  $('contenido').hidden = false;
}

// ---------- Paleta de comandos ----------

const comandos = iniciarComandos(() => {
  const ir = hash => () => { $('buscador').value = ''; location.hash = hash; pintar(); };
  const entradas = [
    { tipo: 'vista', titulo: 'Inicio', accion: ir('#/inicio') },
    { tipo: 'vista', titulo: 'Carpetas', accion: ir('#/carpetas') },
    { tipo: 'vista', titulo: 'Ajustes', accion: ir('#/ajustes') },
    { tipo: 'acción', titulo: 'Actualizar desde Drive', accion: () => $('boton-actualizar').click() }
  ];
  estado.carpetas.porId.forEach(c => {
    if (!carpetaVisible(c, estado.carpetas)) return;
    const datos = datosCarpeta(c, estado.carpetas);
    entradas.push({ tipo: 'carpeta', titulo: c.name, detalle: datos.ruta.map(r => r.nombre).join(' › '), accion: ir('#/carpeta/' + encodeURIComponent(c.id)) });
  });
  [...estado.todos].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).forEach(d =>
    entradas.push({ tipo: 'archivo', titulo: d.nombre, detalle: d.ruta.map(r => r.nombre).join(' › '), accion: () => window.open(d.enlace, '_blank', 'noopener') }));
  return entradas;
});

// ---------- Sesión que caduca ----------

function vigilarSesion() {
  if (!estado.cuenta || !drive.hayClienteId()) return;
  if (!$('aviso').hidden || !$('entrada').hidden) return;
  const queda = drive.quedaSesion();
  if (queda > 0 && queda < AVISO_SESION) {
    avisar('Tu sesión de Google caduca en unos minutos.', 'Renovar',
      () => drive.entrar(estado.cuenta).then(() => avisar('')).catch(e => avisar(explicarError(e))));
  } else if (queda === 0) {
    avisar('La sesión de Google ha caducado. Lo que ves es la última copia.', 'Continuar',
      () => drive.entrar(estado.cuenta).then(() => cargar()).catch(e => avisar(explicarError(e))));
  }
}

// ---------- Arranque ----------

$('buscador').addEventListener('input', () => {
  buscarDentro($('buscador').value.trim());
  pintar();
});
document.addEventListener('keydown', e => {
  const escribiendo = /^(input|textarea|select)$/i.test(document.activeElement.tagName);
  if (e.key === '/' && !escribiendo && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    $('buscador').focus();
  } else if (e.key === 'Escape' && document.activeElement === $('buscador') && $('buscador').value) {
    $('buscador').value = '';
    pintar();
  }
});
window.addEventListener('hashchange', () => {
  $('buscador').value = '';
  pintar();
  window.scrollTo(0, 0);
});
$('boton-comandos').addEventListener('click', () => comandos.abrir());
$('boton-actualizar').addEventListener('click', () => conSesion(() => cargar()).catch(e => avisar(explicarError(e))));
$('boton-entrar').addEventListener('click', () => drive.entrar(estado.cuenta).then(() => cargar()).catch(e => avisar(explicarError(e))));
$('menu-movil').append(...[...$('menu').children].map(a => a.cloneNode(true)));
document.querySelectorAll('.menu [data-icono]').forEach(a => a.prepend(icono(a.dataset.icono)));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

reclasificar();
if (!drive.hayClienteId()) {
  pintarEstado('Falta conectar con Google');
  avisar('La app aún no tiene su acceso de Google. Hay que rellenar CLIENT_ID en config.js.');
} else if (drive.tokenValido()) {
  pintar();
  cargar();
} else if (estado.todos.length && estado.cuenta) {
  // Hay copia guardada: se enseña al momento y se ofrece renovar la sesión con un clic
  mostrarContenido();
  pintar();
  avisar('Te enseño la última copia guardada. Entra para traer los cambios.', 'Continuar', () => drive.entrar(estado.cuenta).then(() => cargar()).catch(e => avisar(explicarError(e))));
} else {
  mostrarEntrada();
}
setInterval(vigilarSesion, 60 * 1000);

// La entrada de Google se carga aparte para que la página abra aunque falle
if (drive.hayClienteId()) {
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  document.head.append(script);
}
