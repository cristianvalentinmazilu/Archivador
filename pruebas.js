// Pruebas de clasificar.js. Se ejecutan con: node pruebas.js
const assert = require('assert');
const c = require('./clasificar.js');

const carpetas = c.prepararCarpetas([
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
  { id: 'fuera', name: 'Finanzas' }
]);

const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const DOC = 'application/vnd.google-apps.document';
const PDF = 'application/pdf';
const archivo = (name, mimeType, padre, ownedByMe = true) => ({ id: name, name, mimeType, parents: padre ? [padre] : [], ownedByMe });

let d = c.clasificar(archivo('DEP - Meu - Lab.docx', WORD, 'lab'), carpetas);
assert.strictEqual(d.zona, 'daw');
assert.strictEqual(d.grupo, 'Desplegament d’aplicacions web');
assert.strictEqual(c.buscarGrupo(d.grupo).sigla, 'DEP', 'el apóstrofo curvo no debe impedir encontrar la sigla');
assert.strictEqual(d.editable, true);

d = c.clasificar(archivo('Lab_Alumne.docx', WORD, 'lab'), carpetas);
assert.strictEqual(d.material, true, 'un enunciado es material');

d = c.clasificar(archivo('propuesta.docx', WORD, 'cli'), carpetas);
assert.strictEqual(d.material, true);
assert.strictEqual(d.enRepo, true, 'lo que hay bajo un repo se detecta');
assert.strictEqual(d.editable, false, 'lo de un repo no se edita');

assert.strictEqual(c.clasificar(archivo('oculto', DOC, 'oculta'), carpetas), null, 'las carpetas ocultas no salen');
assert.strictEqual(c.clasificar(archivo('nota.md', 'text/markdown', 'nt'), carpetas), null, 'los .md no salen');

d = c.clasificar(archivo('Plan', DOC, 'cinc'), carpetas);
assert.strictEqual(d.zona, 'proy');
assert.strictEqual(c.buscarGrupo(d.grupo).sigla, 'CINC', 'el punto de «Cinc.» no molesta');

d = c.clasificar(archivo('Ajeno', DOC, null, false), carpetas);
assert.strictEqual(d.zona, 'otros');
assert.strictEqual(d.editable, false);

assert.strictEqual(c.clasificar(archivo('nomina.pdf', PDF, 'fuera'), carpetas), null, 'los PDF de fuera no salen');

const destinos = c.destinos(carpetas).map(x => x.nombre);
assert.ok(destinos.includes('Noves tecnologies') && destinos.includes('Cinc.'));
assert.ok(!destinos.includes('.claude'), 'no se mueve a carpetas ocultas');
assert.ok(!destinos.includes('PT1-L2'), 'solo carpetas de primer nivel');

assert.strictEqual(c.nombreLimpio('DEP - Meu - Lab 1.docx'), 'Lab 1');
assert.strictEqual(c.nombreConSigla('Lab 1.docx', 'DEP'), 'DEP - Lab 1');
assert.strictEqual(c.nombreConSigla('DEP - Lab 1.docx', 'DEP'), 'DEP - Lab 1', 'no duplica la sigla');
assert.deepStrictEqual(c.separarExtension('a.b.pdf'), { base: 'a.b', extension: '.pdf' });
assert.strictEqual(c.nombreValido('  '), false);
assert.strictEqual(c.nombreValido('a/b'), false);
assert.strictEqual(c.nombreValido('Bien'), true);

console.log('Todas las pruebas pasan');
