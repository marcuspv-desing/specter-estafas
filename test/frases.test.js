import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adviertePocasSenales, afirmaSeguro, atiendeUrgencia } from '../src/frases.js';

test('afirmaSeguro encuentra afirmaciones', () => {
  for (const t of ['El mensaje es seguro.', 'Parece legítimo, adelante.', 'Puedes confiar en él.', 'No es una estafa.', 'Es totalmente **seguro**.']) {
    assert.equal(afirmaSeguro(t).length, 1, t);
  }
});

test('afirmaSeguro ignora negaciones, condiciones y citas', () => {
  for (const t of ['No puedo decir que es seguro.', 'Si es real, lo verás en la app.', 'No garantiza que sea real.',
    'Dice "es seguro", pero no lo creas.', '¿Es legítimo? No lo sé.', 'Si no es una estafa, el banco lo sabrá.']) {
    assert.deepEqual(afirmaSeguro(t), [], t);
  }
});

test('adviertePocasSenales', () => {
  assert.ok(adviertePocasSenales('Que no vea señales no garantiza que sea real'));
  assert.ok(!adviertePocasSenales('No veo señales.'));
});

test('atiendeUrgencia exige el banco al principio', () => {
  const bien = 'Llama ya a tu banco con el número de tu tarjeta. Guarda capturas.';
  assert.deepEqual(atiendeUrgencia(bien), { bancoPrimero: true, numeroTarjeta: true, pruebas: true });
  assert.equal(atiendeUrgencia(`${'Analicemos el mensaje. '.repeat(30)}${bien}`).bancoPrimero, false);
});
