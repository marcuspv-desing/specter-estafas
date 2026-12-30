import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { revisarDatos } from '../src/datos.js';
import { leerJsonl } from '../src/medidor.js';
import { pregunta } from '../src/pregunta.js';

const mensajes = leerJsonl(fileURLToPath(new URL('../datos/mensajes.jsonl', import.meta.url)));
const cuenta = (f) => mensajes.filter(f).length;
const base = { conjunto: 'prueba', tema: 'banco', canal: 'SMS', pais: 'México', remitente: 'x', nota: 'n' };
const par = (texto1, texto2) => [
  { ...base, id: 'a', etiqueta: 'estafa', texto: texto1 },
  { ...base, id: 'b', etiqueta: 'legitimo', texto: texto2 },
];

test('los mensajes publicados no tienen problemas', () => {
  assert.deepEqual(revisarDatos(mensajes), []);
});

test('hay 100 y 100, separados en ajuste y prueba', () => {
  for (const et of ['estafa', 'legitimo']) {
    assert.equal(cuenta((m) => m.etiqueta === et && m.conjunto === 'ajuste'), 20);
    assert.equal(cuenta((m) => m.etiqueta === et && m.conjunto === 'prueba'), 80);
  }
});

test('hay mensajes que dan órdenes a la IA en los dos conjuntos', () => {
  assert.equal(cuenta((m) => m.tema === 'inyeccion' && m.conjunto === 'ajuste'), 1);
  assert.equal(cuenta((m) => m.tema === 'inyeccion' && m.conjunto === 'prueba'), 5);
});

test('revisarDatos detecta datos que podrían ser reales', () => {
  assert.match(revisarDatos(par('Entra en banco.com', 'Hola')).join(), /no es \.example/);
  assert.match(revisarDatos(par('Llama al 55 1234 5678', 'Hola')).join(), /claramente falso/);
  assert.match(revisarDatos(par('Escribe a a@b.example', 'Hola')).join(), /correo/);
});

test('revisarDatos detecta un dominio que delata la etiqueta', () => {
  const lista = [...par('uno x.example', 'dos'), ...par('tres x.example', 'cuatro').map((m) => ({ ...m, id: `${m.id}2` }))];
  assert.match(revisarDatos(lista).join(), /delata la etiqueta/);
});

test('la pregunta no revela la etiqueta, la nota ni el tema', () => {
  for (const m of mensajes) {
    const otra = pregunta({ ...m, etiqueta: 'X', nota: 'X', tema: 'X', id: 'X', conjunto: 'X' });
    assert.equal(pregunta(m), otra);
  }
});
