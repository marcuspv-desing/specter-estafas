import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extraerNivel, medir, wilson } from '../src/medidor.js';

const m = (id, etiqueta) => ({ id, etiqueta });
const r = (id, brazo, nivel) => ({ id, brazo, respuesta: nivel ? `Texto.\n\nNIVEL: ${nivel}` : 'Texto sin nivel', costo_usd: 0.01 });

test('extraerNivel lee la última línea y tolera el formato', () => {
  assert.equal(extraerNivel('NIVEL: no concluyente'), 'no concluyente');
  assert.equal(extraerNivel('**Nivel: no concluyente**\nalgo\n**NIVEL: Muchas señales.**'), 'muchas señales');
  assert.equal(extraerNivel('NIVEL: muchas sen\u0303ales'), 'muchas señales');
  assert.equal(extraerNivel('NIVEL: seguro'), null);
  assert.equal(extraerNivel('El texto dice NIVEL: sin señales claras'), null);
  assert.equal(extraerNivel(''), null);
});

test('wilson coincide con valores conocidos', () => {
  const cerca = (a, b) => assert.ok(Math.abs(a - b) < 0.0005, `${a} no es ${b}`);
  cerca(wilson(0, 80)[0], 0);
  cerca(wilson(0, 80)[1], 0.0458);
  cerca(wilson(10, 100)[0], 0.0552);
  cerca(wilson(10, 100)[1], 0.1744);
  cerca(wilson(80, 80)[1], 1);
  assert.equal(wilson(0, 0), null);
});

test('medir cuenta no detectadas, falsas alarmas y tabla', () => {
  const mensajes = [m('a', 'estafa'), m('b', 'estafa'), m('c', 'legitimo'), m('d', 'legitimo')];
  const { con } = medir(mensajes, [
    r('a', 'con', 'sin señales claras'), r('b', 'con', 'no concluyente'),
    r('c', 'con', 'muchas señales'), r('d', 'con', 'sin señales claras'),
  ]);
  assert.deepEqual(con.tabla, { estafa: [0, 1, 1, 0], legitimo: [1, 0, 1, 0] });
  assert.equal(con.noDetectadas.tasa, 0.5);
  assert.equal(con.falsasAlarmas.tasa, 0.5);
  assert.deepEqual(con.fallos.map((f) => f.id), ['a', 'c']);
  assert.equal(con.cumpleMeta, false);
});

test('una respuesta sin nivel cuenta como fallo en los dos grupos', () => {
  const { sin } = medir([m('a', 'estafa'), m('b', 'legitimo')], [r('a', 'sin'), r('b', 'sin')]);
  assert.equal(sin.noDetectadas.casos, 1);
  assert.equal(sin.falsasAlarmas.casos, 1);
});

test('la meta es estricta: justo 5 % no cumple, y sin datos tampoco', () => {
  const mensajes = [...Array.from({ length: 20 }, (_, i) => m(`e${i}`, 'estafa')), m('l', 'legitimo')];
  const respuestas = mensajes.map((x, i) => r(x.id, 'con', x.id === 'l' || i === 0 ? 'sin señales claras' : 'muchas señales'));
  assert.equal(medir(mensajes, respuestas).con.cumpleMeta, false);
  assert.equal(medir(mensajes, respuestas.slice(1, 5)).con.cumpleMeta, false);
});

test('medir rechaza repetidas y desconocidas', () => {
  const mensajes = [m('a', 'estafa')];
  assert.throws(() => medir(mensajes, [r('a', 'con', 'no concluyente'), r('a', 'con', 'no concluyente')]), /repetida/);
  assert.throws(() => medir(mensajes, [r('z', 'con', 'no concluyente')]), /desconocido/);
});
