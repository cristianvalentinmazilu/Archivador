// Pinta la página y responde a los botones.

const $ = id => document.getElementById(id);

const FILTROS = [
  ['D', 'Google Docs'],
  ['W', 'Word'],
  ['P', 'PDF'],
  ['material', 'Enunciados y material'],
  ['otros', 'Otros']
];

function guardado(clave, porDefecto) {
  try {
    const valor = localStorage.getItem(clave);
    return valor ? JSON.parse(valor) : porDefecto;
  } catch (error) {
    return porDefecto;
  }
}

function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (error) { /* sin almacenamiento */ }
}

function olvidar(clave) {
  try { localStorage.removeItem(clave); } catch (error) { /* sin almacenamiento */ }
}

const filtros = { D: true, W: true, P: true, material: false, otros: false, ...guardado('archivador-filtros', {}) };
let documentos = guardado('archivador-documentos', []);
let hora = guardado('archivador-hora', 0);
let cuenta = guardado('archivador-cuenta', '');
let carpetas = null;
let cargando = false;
let editando = null;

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

// ---------- Pintar ----------

function formatoFecha(iso) {
  const fecha = new Date(iso);
  return isNaN(fecha) ? '' : fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
}

function pasaFiltros(doc, texto) {
  if (!filtros[doc.tipo]) return false;
  if (doc.material && !filtros.material) return false;
  if (!texto) return true;
  const grupo = buscarGrupo(doc.grupo);
  return (doc.nombre + ' ' + doc.grupo + ' ' + (grupo ? grupo.sigla : '')).toLowerCase().includes(texto);
}

function filaDocumento(doc) {
  const fila = document.createElement('li');
  fila.className = 'fila';

  const enlace = document.createElement('a');
  enlace.className = 'documento';
  enlace.href = doc.enlace;
  enlace.target = '_blank';
  enlace.rel = 'noopener';
  enlace.title = doc.nombre;

  const tipo = document.createElement('span');
  tipo.className = 'tipo';
  tipo.textContent = doc.tipo;

  const nombre = document.createElement('span');
  nombre.className = 'nombre';
  nombre.textContent = nombreLimpio(doc.nombre);

  const fecha = document.createElement('span');
  fecha.className = 'fecha';
  fecha.textContent = formatoFecha(doc.fecha);

  enlace.append(tipo, nombre, fecha);
  fila.append(enlace);

  if (doc.editable) {
    const editar = document.createElement('button');
    editar.type = 'button';
    editar.className = 'editar';
    editar.textContent = 'Editar';
    editar.setAttribute('aria-label', 'Renombrar o mover ' + doc.nombre);
    editar.onclick = () => abrirDialogo(doc);
    fila.append(editar);
  } else if (doc.enRepo) {
    const marca = document.createElement('span');
    marca.className = 'marca';
    marca.textContent = 'repo';
    marca.title = 'Está dentro de un repo de Git y por eso no se edita desde aquí';
    fila.append(marca);
  }
  return fila;
}

function tarjeta(sigla, nombre, color, lista, texto) {
  const caja = document.createElement('article');
  caja.className = 'modulo';
  caja.style.setProperty('--c', 'var(' + color + ')');

  const pestana = document.createElement('div');
  pestana.className = 'pestana';
  pestana.textContent = sigla;

  const hoja = document.createElement('div');
  hoja.className = 'hoja';

  const titulo = document.createElement('h3');
  titulo.append(nombre);
  const cuantos = document.createElement('span');
  cuantos.className = 'cuantos';
  cuantos.textContent = lista.length;
  titulo.append(cuantos);
  hoja.append(titulo);

  if (lista.length) {
    const ul = document.createElement('ul');
    [...lista]
      .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
      .forEach(doc => ul.append(filaDocumento(doc)));
    hoja.append(ul);
  } else {
    const vacio = document.createElement('p');
    vacio.className = 'vacio';
    vacio.textContent = cargando && !documentos.length ? 'Cargando…' : (texto ? 'Sin resultados.' : 'Nada con estos filtros.');
    hoja.append(vacio);
  }
  caja.append(pestana, hoja);
  return caja;
}

function pintarZona(caja, zona, fijos, texto) {
  const visibles = documentos.filter(d => d.zona === zona && pasaFiltros(d, texto));
  const conocidos = new Set(fijos.map(g => normalizar(g.nombre)));
  caja.replaceChildren();
  fijos.forEach(g => {
    caja.append(tarjeta(g.sigla, g.nombre, g.color, visibles.filter(d => normalizar(d.grupo) === normalizar(g.nombre)), texto));
  });
  // Carpetas nuevas que aún no tienen sigla: salen solas, si tienen algo que enseñar
  [...new Set(visibles.map(d => d.grupo))]
    .filter(g => !conocidos.has(normalizar(g)))
    .sort()
    .forEach(g => caja.append(tarjeta(g.slice(0, 4).toUpperCase(), g, '--otros', visibles.filter(d => d.grupo === g), texto)));
  return visibles.length;
}

function pintar() {
  const texto = $('buscador').value.trim().toLowerCase();
  let total = pintarZona($('zona-daw'), 'daw', MODULOS, texto) + pintarZona($('zona-proy'), 'proy', PROYECTOS, texto);

  $('zona-otros-caja').hidden = !filtros.otros;
  if (filtros.otros) {
    const lista = documentos.filter(d => d.zona === 'otros' && pasaFiltros(d, texto));
    total += lista.length;
    $('zona-otros').replaceChildren(tarjeta('···', 'Otros documentos', '--otros', lista, texto));
  }

  $('filtros').replaceChildren(...FILTROS.map(([clave, etiqueta]) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'filtro';
    boton.textContent = etiqueta;
    boton.setAttribute('aria-pressed', String(Boolean(filtros[clave])));
    boton.onclick = () => {
      filtros[clave] = !filtros[clave];
      guardar('archivador-filtros', filtros);
      pintar();
    };
    return boton;
  }));

  if (!cargando && documentos.length) {
    const cuando = hora
      ? new Date(hora).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : '';
    $('estado').textContent = [
      total + (total === 1 ? ' documento' : ' documentos'),
      cuando && 'actualizado ' + cuando,
      cuenta
    ].filter(Boolean).join(' · ');
  }
}

function mostrarEntrada() {
  $('entrada').hidden = false;
  $('contenido').hidden = !documentos.length;
  $('boton-actualizar').hidden = true;
  $('boton-salir').hidden = true;
  if (documentos.length) pintar();
  else $('estado').textContent = 'Sin sesión';
}

function mostrarContenido() {
  $('entrada').hidden = true;
  $('contenido').hidden = false;
  $('boton-actualizar').hidden = false;
  $('boton-salir').hidden = false;
}

// ---------- Cargar de Drive ----------

async function cargar() {
  if (cargando) return;
  cargando = true;
  $('boton-actualizar').disabled = true;
  avisar('');
  mostrarContenido();
  $('estado').textContent = 'Buscando tus documentos en Drive…';
  pintar();
  try {
    const [listaCarpetas, listaDocumentos, correo] = await Promise.all([leerCarpetas(), leerDocumentos(), leerCuenta()]);
    carpetas = prepararCarpetas(listaCarpetas);
    documentos = listaDocumentos.map(a => clasificar(a, carpetas)).filter(Boolean);
    hora = Date.now();
    cuenta = correo;
    guardar('archivador-documentos', documentos);
    guardar('archivador-hora', hora);
    guardar('archivador-cuenta', cuenta);
  } catch (error) {
    if (error.tipo === 'sesion') {
      avisar(explicarError(error), 'Volver a entrar', alEntrar);
    } else {
      avisar(explicarError(error), 'Reintentar', cargar);
    }
    $('estado').textContent = documentos.length ? 'Lista guardada' : 'Sin datos de Drive';
  } finally {
    cargando = false;
    $('boton-actualizar').disabled = false;
    pintar();
  }
}

async function alEntrar() {
  try {
    await entrar();
    await cargar();
  } catch (error) {
    avisar(explicarError(error));
  }
}

// ---------- Renombrar y mover ----------

function abrirDialogo(doc) {
  if (!carpetas) {
    avisar('Espera a que termine de actualizarse la lista para poder editar.');
    return;
  }
  editando = doc;
  const grupo = buscarGrupo(doc.grupo);
  $('campo-nombre').value = nombreConSigla(doc.nombre, grupo && grupo.sigla);
  $('campo-extension').textContent = separarExtension(doc.nombre).extension;

  const actual = destinos(carpetas).find(d => normalizar(d.nombre) === normalizar(doc.grupo));
  const opciones = destinos(carpetas).map(d => {
    const opcion = document.createElement('option');
    opcion.value = d.id;
    opcion.textContent = d.nombre;
    return opcion;
  });
  $('campo-carpeta').replaceChildren(...opciones);
  $('campo-carpeta').value = actual ? actual.id : '';
  $('dialogo-error').hidden = true;
  actualizarResumen();
  $('dialogo').showModal();
}

function cambiosDelDialogo() {
  const base = $('campo-nombre').value.trim();
  const nombre = base + $('campo-extension').textContent;
  const actual = destinos(carpetas).find(d => normalizar(d.nombre) === normalizar(editando.grupo));
  const destino = $('campo-carpeta').value;
  return {
    base,
    nombre: nombre !== editando.nombre ? nombre : null,
    destino: destino && (!actual || destino !== actual.id) ? destino : null
  };
}

function actualizarResumen() {
  const { base, nombre, destino } = cambiosDelDialogo();
  const partes = [];
  if (nombre) partes.push('Se renombrará a «' + nombre + '».');
  if (destino) {
    const carpeta = $('campo-carpeta').selectedOptions[0];
    partes.push('Se moverá de «' + editando.grupo + '» a «' + carpeta.textContent + '». También cambiará en tu Mac.');
  }
  $('dialogo-resumen').textContent = partes.join(' ') || 'No hay cambios.';
  $('dialogo-guardar').disabled = !nombreValido(base) || (!nombre && !destino);
}

async function guardarDialogo(evento) {
  evento.preventDefault();
  const { base, nombre, destino } = cambiosDelDialogo();
  if (!nombreValido(base) || (!nombre && !destino)) return;
  const boton = $('dialogo-guardar');
  boton.disabled = true;
  boton.textContent = 'Guardando…';
  $('dialogo-error').hidden = true;
  try {
    const nuevo = await guardarCambios(editando.id, { nombre, destino, padres: editando.padres });
    const clasificado = clasificar(nuevo, carpetas);
    documentos = documentos.map(d => (d.id === editando.id ? clasificado : d)).filter(Boolean);
    guardar('archivador-documentos', documentos);
    $('dialogo').close();
    avisar('Cambios guardados en «' + nuevo.name + '».');
    pintar();
  } catch (error) {
    // La petición es una sola: si falla, no se ha aplicado nada a medias
    $('dialogo-error').textContent = explicarError(error);
    $('dialogo-error').hidden = false;
  } finally {
    boton.textContent = 'Guardar';
    if ($('dialogo').open) actualizarResumen();
  }
}

// ---------- Arranque ----------

$('buscador').addEventListener('input', pintar);
$('boton-actualizar').addEventListener('click', cargar);
$('boton-entrar').addEventListener('click', alEntrar);
$('boton-salir').addEventListener('click', () => {
  cerrarSesion();
  documentos = [];
  carpetas = null;
  hora = 0;
  cuenta = '';
  ['archivador-documentos', 'archivador-hora', 'archivador-cuenta'].forEach(olvidar);
  avisar('');
  mostrarEntrada();
});
$('dialogo-form').addEventListener('submit', guardarDialogo);
$('dialogo-cancelar').addEventListener('click', () => $('dialogo').close());
$('campo-nombre').addEventListener('input', actualizarResumen);
$('campo-carpeta').addEventListener('change', actualizarResumen);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

if (!CLIENT_ID) {
  $('estado').textContent = 'Falta conectar con Google';
  avisar('La app aún no tiene su acceso de Google. Hay que rellenar CLIENT_ID en config.js.');
} else if (hayToken()) {
  cargar();
} else {
  mostrarEntrada();
}

// La entrada de Google se carga aparte para que la página abra aunque falle
if (CLIENT_ID) {
  const script = document.createElement('script');
  script.src = 'https://accounts.google.com/gsi/client';
  script.async = true;
  document.head.append(script);
}
