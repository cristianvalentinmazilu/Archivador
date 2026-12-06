// Pruebas de la lógica de Arch. Se ejecutan con: node pruebas.js
import assert from 'assert';
import * as c from './js/logica/clasificar.js';
import * as cfg from './js/logica/config.js';
import * as v from './js/logica/vistas.js';
import { Sincronizador } from './js/datos/sincronizar.js';

const config = cfg.crearConfig(cfg.CONFIG_INICIAL);

const listaCarpetas = [
  { id: 'mac', name: 'Mi Mac' },
  { id: 'daw', name: 'DAW', parents: ['mac'] },
  { id: 'proy', name: 'Proyectos', parents: ['mac'] },
  { id: 'nt', name: 'Noves tecnologies', parents: ['daw'] },
  { id: 'l2', name: 'PT1-L2', parents: ['nt'] },
  { id: 'git', name: '.git', parents: ['l2'] },
  { id: 'cli', name: 'client', parents: ['l2'] },
  { id: 'dep', name: 'Desplegament d’aplicacions web', parents: ['daw'] },
  { id: 'lab', name: 'Laboratori 1', parents: ['dep'] },
  { id: 'oculta', name: '.claude', parents: ['daw'] },
  { id: 'cinc', name: 'Cinc.', parents: ['proy'] },
  { id: 'nuevo', name: 'Robòtica', parents: ['daw'] },
  { id: 'fuera', name: 'Finanzas' }
];
const carpetas = c.prepararCarpetas(listaCarpetas);

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOC = 'application/vnd.google-apps.document';
const PDF = 'application/pdf';
const HOJA = 'application/vnd.google-apps.spreadsheet';
const PNG = 'image/png';
const archivo = (name, mimeType, padre, extra = {}) => ({
  id: name, name, mimeType, parents: padre ? [padre] : [], ownedByMe: true, modifiedTime: '2026-12-01T10:00:00Z', ...extra
});

// ---------- Clasificar ----------

let d = c.clasificar(archivo('DEP - Meu - Lab.docx', WORD, 'lab'), carpetas);
assert.strictEqual(d.zona, 'daw');
assert.strictEqual(d.grupo, 'Desplegament d’aplicacions web');
assert.strictEqual(d.subcarpeta, 'Laboratori 1', 'se guarda la subcarpeta');
assert.strictEqual(d.tipo, 'doc', 'Word va en el mismo filtro que Google Docs');
assert.strictEqual(d.letra, 'W', 'pero se distingue por la letra');
assert.strictEqual(c.clasificar(archivo('Doc', DOC, 'lab'), carpetas).letra, 'D');
assert.strictEqual(cfg.buscarGrupo(config, d.grupo).sigla, 'DEP', 'el apóstrofo curvo no debe impedir encontrar la sigla');
assert.strictEqual(d.editable, true);

d = c.clasificar(archivo('Lab_Alumne.docx', WORD, 'lab'), carpetas);
assert.strictEqual(d.material, true, 'un enunciado es material');

d = c.clasificar(archivo('propuesta.docx', WORD, 'cli'), carpetas);
assert.strictEqual(d.material, true);
assert.strictEqual(d.enRepo, true, 'lo que hay bajo un repo se detecta');
assert.strictEqual(d.editable, false, 'lo de un repo no se edita');

assert.strictEqual(c.clasificar(archivo('oculto', DOC, 'oculta'), carpetas), null, 'las carpetas ocultas no salen');
assert.strictEqual(c.clasificar(archivo('nota.md', 'text/markdown', 'nt'), carpetas), null, 'los .md no salen');
assert.strictEqual(c.clasificar(archivo('borrado', DOC, 'nt', { trashed: true }), carpetas), null, 'la papelera no sale');

d = c.clasificar(archivo('Plan', DOC, 'cinc'), carpetas);
assert.strictEqual(d.zona, 'proy');
assert.strictEqual(cfg.buscarGrupo(config, d.grupo).sigla, 'CINC', 'el punto de «Cinc.» no molesta');

d = c.clasificar(archivo('Ajeno', DOC, null, { ownedByMe: false }), carpetas);
assert.strictEqual(d.zona, 'otros');
assert.strictEqual(d.editable, false);

assert.strictEqual(c.clasificar(archivo('nomina.pdf', PDF, 'fuera'), carpetas), null, 'los PDF de fuera no salen');
assert.strictEqual(c.clasificar(archivo('foto.png', PNG, 'fuera'), carpetas), null, 'las imágenes de fuera no salen');
assert.strictEqual(c.clasificar(archivo('Notas', HOJA, 'nt'), carpetas).tipo, 'hoja', 'las hojas de cálculo salen');
assert.strictEqual(c.clasificar(archivo('captura.png', PNG, 'nt'), carpetas).tipo, 'imagen');

d = c.clasificar(archivo('Fijado', DOC, 'nt', { properties: { arch_fijado: '1' }, capabilities: { canEdit: true } }), carpetas);
assert.strictEqual(d.fijado, true, 'lee el fijado de las properties');
assert.strictEqual(d.puedeEditar, true);

d = c.clasificar(archivo('Atajo', c.MIME_ATAJO, 'nt', { shortcutDetails: { targetId: 'x', targetMimeType: DOC } }), carpetas);
assert.strictEqual(d.tipo, 'doc', 'un acceso directo toma el tipo de su destino');
assert.strictEqual(d.atajo, true);
assert.strictEqual(d.editable, false, 'los accesos directos no se editan');
assert.strictEqual(c.clasificar(archivo('Atajo2', c.MIME_ATAJO, 'nt', { shortcutDetails: { targetMimeType: 'video/mp4' } }), carpetas), null);

const destinos = c.destinos(carpetas).map(x => x.nombre);
assert.ok(destinos.includes('Noves tecnologies') && destinos.includes('Cinc.'));
assert.ok(!destinos.includes('.claude'), 'no se mueve a carpetas ocultas');
assert.ok(!destinos.includes('PT1-L2'), 'solo carpetas de primer nivel');

// ---------- Nombres ----------

const siglas = cfg.siglas(config);
assert.strictEqual(c.nombreLimpio('DEP - Meu - Lab 1.docx', siglas), 'Lab 1');
assert.strictEqual(c.nombreLimpio('XYZ - Lab 1.docx', siglas), 'XYZ - Lab 1', 'solo quita siglas conocidas');
assert.strictEqual(c.nombreLimpio('Notas.xlsx', siglas), 'Notas');
assert.strictEqual(c.nombreConSigla('Lab 1.docx', 'DEP'), 'DEP - Lab 1');
assert.strictEqual(c.nombreConSigla('DEP - Lab 1.docx', 'DEP'), 'DEP - Lab 1', 'no duplica la sigla');
assert.deepStrictEqual(c.separarExtension('a.b.pdf'), { base: 'a.b', extension: '.pdf' });
assert.strictEqual(c.nombreValido('  '), false);
assert.strictEqual(c.nombreValido('a/b'), false);
assert.strictEqual(c.nombreValido('Bien'), true);

// ---------- Configuración ----------

assert.strictEqual(cfg.crearConfig(null).grupos.length, cfg.CONFIG_INICIAL.grupos.length, 'sin datos, la inicial');
const rara = cfg.crearConfig({ grupos: [
  { zona: 'daw', nombre: 'Robòtica', sigla: 'rob', color: 'morado-chillon' },
  { zona: 'daw', nombre: 'robòtica.', sigla: 'R2' },
  { zona: 'luna', nombre: 'X', sigla: 'X' },
  { zona: 'proy', nombre: 'Web', sigla: 'demasiado-larga', color: 'azul' }
] });
assert.strictEqual(rara.grupos.length, 2, 'quita duplicados y zonas raras');
assert.deepStrictEqual(rara.grupos[0], { zona: 'daw', nombre: 'Robòtica', sigla: 'ROB', color: 'gris' });
assert.strictEqual(rara.grupos[1].sigla, 'WEB', 'sigla inválida → automática');
assert.strictEqual(cfg.siglaAutomatica('Àlgebra'), 'ALGE');
assert.strictEqual(cfg.datosGrupo(config, 'Robòtica', 'daw').conocido, false);

// ---------- Vistas ----------

const docs = [
  archivo('NT - Reciente', DOC, 'nt', { modifiedTime: '2026-12-04T10:00:00Z' }),
  archivo('NT - Viejo', DOC, 'l2', { modifiedTime: '2026-09-01T10:00:00Z' }),
  archivo('Suelto en DAW', DOC, 'daw', { modifiedTime: '2026-12-03T10:00:00Z' }),
  archivo('Personal', DOC, null, { modifiedTime: '2026-12-04T11:00:00Z' }),
  archivo('Robot', DOC, 'nuevo', { modifiedTime: '2026-12-02T10:00:00Z' }),
  archivo('Enunciat_Alumne', PDF, 'nt', { modifiedTime: '2026-12-04T09:00:00Z' })
].map(a => c.clasificar(a, carpetas));
const ahora = new Date('2026-12-05T12:00:00Z').getTime();

assert.deepStrictEqual(v.recientes(docs, ahora).map(x => x.nombre),
  ['NT - Reciente', 'Enunciat_Alumne', 'Suelto en DAW', 'Robot'], 'recientes: sin los de fuera y sin los viejos');
assert.deepStrictEqual(v.bandeja(docs).map(x => x.nombre), ['Personal', 'Suelto en DAW']);

const gruposDaw = v.gruposDeZona('daw', docs, config);
assert.ok(gruposDaw.some(g => g.nombre === 'Robòtica' && g.sigla === 'ROBO' && !g.conocido), 'las carpetas nuevas salen solas');
assert.ok(!gruposDaw.some(g => g.nombre === 'General'), 'lo suelto va a la Bandeja, no a una tarjeta');
assert.strictEqual(gruposDaw.find(g => g.sigla === 'NT').docs.length, 3);

const subs = v.porSubcarpeta(gruposDaw.find(g => g.sigla === 'NT').docs);
assert.deepStrictEqual(subs.map(s => s.nombre), ['', 'PT1-L2'], 'lo suelto del módulo va primero');

const filtros = { doc: true, pdf: true, hoja: true, diapo: true, imagen: false, material: false };
assert.strictEqual(docs.filter(x => v.pasaFiltros(x, filtros)).length, 5, 'el material se oculta por defecto');

assert.deepStrictEqual(v.buscarPorNombre(docs, 'robotica', config).map(x => x.nombre), ['Robot'], 'busca sin acentos y por grupo');
assert.deepStrictEqual(v.buscarPorNombre(docs, 'nt viejo', config).map(x => x.nombre), ['NT - Viejo'], 'todas las palabras');

// ---------- Sincronización ----------

const falso = {
  llamadas: [],
  async leerTokenCambios() { this.llamadas.push('token'); return 't1'; },
  async leerCarpetas() { return listaCarpetas; },
  async leerArchivos() { return [archivo('A', DOC, 'nt'), archivo('B', DOC, 'l2')]; },
  async leerCambios(token) {
    this.llamadas.push('cambios ' + token);
    return { token: 't2', cambios: [
      { fileId: 'A', removed: false, file: archivo('A renombrado', DOC, 'nt', { id: 'A' }) },
      { fileId: 'l2', removed: false, file: { id: 'l2', mimeType: c.MIME_CARPETA, name: 'PT1-L2', trashed: true } },
      { fileId: 'C', removed: false, file: archivo('C', DOC, 'cinc', { id: 'C' }) }
    ] };
  }
};
const s = new Sincronizador(falso, null);
(async () => {
  assert.strictEqual(await s.actualizar(), 'completa');
  assert.strictEqual(s.archivos.size, 2);
  assert.strictEqual(await s.actualizar(), 'cambios', 'la segunda vez solo pide cambios');
  assert.deepStrictEqual(falso.llamadas, ['token', 'cambios t1']);
  assert.strictEqual(s.archivos.get('A').name, 'A renombrado');
  assert.ok(!s.archivos.has('B'), 'al tirar una carpeta se va lo de dentro');
  assert.ok(!s.carpetas.has('git'), 'y sus subcarpetas');
  assert.ok(s.archivos.has('C'));
  assert.strictEqual(s.token, 't2');

  const recuperado = new Sincronizador(falso, s.copia());
  assert.strictEqual(recuperado.archivos.size, s.archivos.size, 'la copia guardada se recupera');

  console.log('Todas las pruebas pasan');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
