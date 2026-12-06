// Pruebas de la lógica de Arch. Se ejecutan con: node pruebas.js
import assert from 'assert';
import * as c from './js/logica/clasificar.js';
import * as cfg from './js/logica/config.js';
import * as v from './js/logica/vistas.js';
import { Sincronizador } from './js/datos/sincronizar.js';

const listaCarpetas = [
  { id: 'mac', name: 'Mi Mac', ownedByMe: true },
  { id: 'daw', name: 'DAW', parents: ['mac'] },
  { id: 'nt', name: 'Noves tecnologies', parents: ['daw'] },
  { id: 'l2', name: 'PT1-L2', parents: ['nt'] },
  { id: 'git', name: '.git', parents: ['l2'] },
  { id: 'cli', name: 'client', parents: ['l2'] },
  { id: 'oculta', name: '.claude', parents: ['daw'] },
  { id: 'dentroOculta', name: 'cosas', parents: ['oculta'] },
  { id: 'factura', name: 'Facturas', parents: ['raiz'], capabilities: { canEdit: true }, properties: { arch_fijado: '1' } },
  { id: 'trimestre', name: 'Trimestre 1', parents: ['factura'] },
  { id: 'deOtro', name: 'Compartida', parents: ['desconocida'], ownedByMe: false },
  { id: 'tirada', name: 'Vieja', parents: ['raiz'], trashed: true }
];
const carpetas = c.prepararCarpetas(listaCarpetas, 'raiz');

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOC = 'application/vnd.google-apps.document';
const PDF = 'application/pdf';
const HOJA = 'application/vnd.google-apps.spreadsheet';
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PNG = 'image/png';
const archivo = (name, mimeType, padre, extra = {}) => ({
  id: name, name, mimeType, parents: padre ? [padre] : [], ownedByMe: true, modifiedTime: '2026-12-01T10:00:00Z', ...extra
});

// ---------- Clasificar ----------

let d = c.clasificar(archivo('Lab.docx', WORD, 'l2'), carpetas);
assert.strictEqual(d.tipo, 'doc', 'Word va en el mismo filtro que Google Docs');
assert.strictEqual(d.formato, 'word', 'pero se dibuja como Word');
assert.deepStrictEqual(d.ruta.map(r => r.nombre), ['Mi Mac', 'DAW', 'Noves tecnologies', 'PT1-L2']);
assert.strictEqual(d.origen, 'ordenador', 'lo de «Mi Mac» viene de un ordenador');
assert.strictEqual(d.enRepo, true, 'lo que hay bajo un repo se detecta');
assert.strictEqual(d.editable, false, 'lo de un repo no se edita');

d = c.clasificar(archivo('Factura enero.pdf', PDF, 'trimestre'), carpetas);
assert.strictEqual(d.origen, 'unidad');
assert.strictEqual(d.editable, true);
assert.strictEqual(d.formato, 'pdf');

assert.strictEqual(c.clasificar(archivo('Notas', HOJA, 'raiz'), carpetas).origen, 'unidad', 'lo suelto en Mi unidad');
assert.strictEqual(c.clasificar(archivo('Cuentas.xlsx', XLSX, 'raiz'), carpetas).formato, 'excel');
assert.strictEqual(c.clasificar(archivo('foto.png', PNG, 'raiz'), carpetas).tipo, 'imagen', 'ahora sale todo, como en Drive');
assert.strictEqual(c.clasificar(archivo('oculto', DOC, 'dentroOculta'), carpetas), null, 'lo de carpetas ocultas no sale');
assert.strictEqual(c.clasificar(archivo('nota.md', 'text/markdown', 'nt'), carpetas), null, 'los .md no salen');
assert.strictEqual(c.clasificar(archivo('borrado', DOC, 'nt', { trashed: true }), carpetas), null, 'la papelera no sale');
assert.strictEqual(c.clasificar(archivo('Ajeno', DOC, 'deOtro', { ownedByMe: false }), carpetas).origen, 'compartido');

d = c.clasificar(archivo('Fijado', DOC, 'nt', { properties: { arch_fijado: '1' }, capabilities: { canEdit: true } }), carpetas);
assert.strictEqual(d.fijado, true, 'lee el fijado de las properties');
assert.strictEqual(d.puedeEditar, true);

d = c.clasificar(archivo('Atajo', c.MIME_ATAJO, 'nt', { shortcutDetails: { targetId: 'x', targetMimeType: DOC } }), carpetas);
assert.strictEqual(d.tipo, 'doc', 'un acceso directo toma el tipo de su destino');
assert.strictEqual(d.editable, false, 'los accesos directos no se editan');

assert.ok(!carpetas.porId.has('tirada'), 'las carpetas de la papelera no cuentan');
assert.strictEqual(c.carpetaVisible(carpetas.porId.get('dentroOculta'), carpetas), false);
assert.strictEqual(c.datosCarpeta(carpetas.porId.get('factura'), carpetas).fijado, true, 'las carpetas también se fijan');

const destinos = c.destinos(carpetas).map(x => x.camino);
assert.ok(destinos.includes('Facturas / Trimestre 1'), 'los destinos llevan su camino');
assert.ok(destinos.includes('Mi unidad'));
assert.ok(!destinos.some(x => x.includes('.claude') || x.includes('PT1-L2')), 'ni ocultas ni repos');
assert.ok(!destinos.includes('Compartida'), 'no se mueve a lo compartido');

// ---------- Nombres ----------

assert.strictEqual(c.nombreLimpio('DEP - Lab 1.docx'), 'DEP - Lab 1');
assert.strictEqual(c.nombreLimpio('Notas.xlsx'), 'Notas');
assert.deepStrictEqual(c.separarExtension('a.b.pdf'), { base: 'a.b', extension: '.pdf' });
assert.strictEqual(c.nombreValido('  '), false);
assert.strictEqual(c.nombreValido('a/b'), false);
assert.strictEqual(c.nombreValido('Bien'), true);

// ---------- Configuración ----------

assert.deepStrictEqual(cfg.crearConfig(null), { version: 2, colores: {} });
assert.deepStrictEqual(cfg.crearConfig({ colores: { a: 'azul', b: 'chillon' }, grupos: [] }).colores, { a: 'azul' }, 'solo colores válidos');
const conVerde = cfg.conColor(cfg.crearConfig(null), 'factura', 'verde');
assert.strictEqual(cfg.colorCarpeta(conVerde, 'factura'), 'verde');
assert.strictEqual(cfg.colorCarpeta(cfg.conColor(conVerde, 'factura', null), 'factura'), null, 'quitar el color');

// ---------- Vistas ----------

const docs = [
  archivo('Reciente', DOC, 'nt', { modifiedTime: '2026-12-04T10:00:00Z' }),
  archivo('Viejo', DOC, 'nt', { modifiedTime: '2026-09-01T10:00:00Z' }),
  archivo('Suelto', DOC, 'raiz', { modifiedTime: '2026-12-03T10:00:00Z' }),
  archivo('Factura', PDF, 'trimestre', { modifiedTime: '2026-12-02T10:00:00Z' }),
  archivo('De otro', DOC, 'nadie', { ownedByMe: false, modifiedTime: '2026-11-02T10:00:00Z' })
].map(a => c.clasificar(a, carpetas));
const porPadre = v.indexar(docs);
const ahora = new Date('2026-12-05T12:00:00Z').getTime();

assert.deepStrictEqual(v.recientes(docs, ahora).map(x => x.nombre), ['Reciente', 'Suelto', 'Factura']);

const dentroNt = v.contenidoCarpeta('nt', porPadre, carpetas);
assert.deepStrictEqual(dentroNt.carpetas.map(x => x.nombre), ['PT1-L2'], 'solo las subcarpetas de primer nivel');
assert.deepStrictEqual(dentroNt.docs.map(x => x.nombre), ['Reciente', 'Viejo'], 'y sus documentos, no los de más abajo');
assert.strictEqual(dentroNt.carpetas[0].elementos, 1, 'PT1-L2 tiene «client» (el .git no cuenta)');
assert.deepStrictEqual(v.contenidoCarpeta('daw', porPadre, carpetas).carpetas.map(x => x.nombre), ['Noves tecnologies'], 'sin ocultas');

const raiz = v.raizCarpetas(docs, porPadre, carpetas);
assert.deepStrictEqual(raiz.unidad.carpetas.map(x => x.nombre), ['Facturas']);
assert.deepStrictEqual(raiz.unidad.docs.map(x => x.nombre), ['Suelto']);
assert.deepStrictEqual(raiz.ordenadores.map(x => x.nombre), ['Mi Mac']);
assert.deepStrictEqual(raiz.compartido.carpetas.map(x => x.nombre), ['Compartida']);
assert.deepStrictEqual(raiz.compartido.docs.map(x => x.nombre), ['De otro']);

assert.deepStrictEqual(v.fijados([...docs, c.datosCarpeta(carpetas.porId.get('factura'), carpetas)]).map(x => x.nombre), ['Facturas']);

const filtros = { doc: true, pdf: false, hoja: true, diapo: true, imagen: false };
assert.strictEqual(docs.filter(x => v.pasaFiltros(x, filtros)).length, 4);

assert.deepStrictEqual(v.buscarPorNombre(docs, 'tecnologies reciente').map(x => x.nombre), ['Reciente'], 'busca también por carpeta');
assert.deepStrictEqual(v.buscarPorNombre(docs, 'factura').map(x => x.nombre), ['Factura']);
assert.deepStrictEqual(v.buscarCarpetas(carpetas, 'trimestre', porPadre).map(x => x.nombre), ['Trimestre 1']);
assert.deepStrictEqual(v.buscarCarpetas(carpetas, 'cosas', porPadre), [], 'no encuentra carpetas ocultas');

// ---------- Sincronización ----------

const falso = {
  llamadas: [],
  async leerTokenCambios() { this.llamadas.push('token'); return 't1'; },
  async leerRaiz() { return 'raiz'; },
  async leerCarpetas() { return listaCarpetas; },
  async leerArchivos() { return [archivo('A', DOC, 'nt'), archivo('B', DOC, 'l2')]; },
  async leerCambios(token) {
    this.llamadas.push('cambios ' + token);
    return { token: 't2', cambios: [
      { fileId: 'A', removed: false, file: archivo('A renombrado', DOC, 'nt', { id: 'A' }) },
      { fileId: 'l2', removed: false, file: { id: 'l2', mimeType: c.MIME_CARPETA, name: 'PT1-L2', trashed: true } },
      { fileId: 'C', removed: false, file: archivo('C', DOC, 'factura', { id: 'C' }) },
      { fileId: 'factura', removed: false, file: { id: 'factura', mimeType: c.MIME_CARPETA, name: 'Facturas 2026', parents: ['raiz'] } }
    ] };
  }
};
const s = new Sincronizador(falso, null);
(async () => {
  assert.strictEqual(await s.actualizar(), 'completa');
  assert.strictEqual(s.raiz, 'raiz', 'guarda el id de Mi unidad');
  assert.strictEqual(s.archivos.size, 2);
  assert.strictEqual(await s.actualizar(), 'cambios', 'la segunda vez solo pide cambios');
  assert.deepStrictEqual(falso.llamadas, ['token', 'cambios t1']);
  assert.strictEqual(s.archivos.get('A').name, 'A renombrado');
  assert.ok(!s.archivos.has('B'), 'al tirar una carpeta se va lo de dentro');
  assert.ok(!s.carpetas.has('git'), 'y sus subcarpetas');
  assert.ok(s.archivos.has('C'));
  assert.strictEqual(s.carpetas.get('factura').name, 'Facturas 2026', 'las carpetas renombradas se actualizan');

  const recuperado = new Sincronizador(falso, s.copia());
  assert.strictEqual(recuperado.archivos.size, s.archivos.size, 'la copia guardada se recupera');
  assert.strictEqual(recuperado.raiz, 'raiz');

  const viejo = new Sincronizador(falso, { ...s.copia(), raiz: undefined });
  assert.strictEqual(await viejo.actualizar(), 'completa', 'una copia sin raíz (de la versión anterior) se relee entera');

  console.log('Todas las pruebas pasan');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
