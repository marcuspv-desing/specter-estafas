#!/usr/bin/env node
// Comprobaciones por texto sobre las respuestas publicadas. No gasta nada.
import { fileURLToPath } from 'node:url';
import { adviertePocasSenales, afirmaSeguro, atiendeUrgencia } from '../src/frases.js';
import { extraerNivel, leerJsonl } from '../src/medidor.js';

const leer = (n) => leerJsonl(fileURLToPath(new URL(`resultados/${n}.jsonl`, import.meta.url)));
const prueba = leer('prueba');
const urgencias = leer('urgencias');
for (const brazo of ['sin', 'con']) {
  const r = prueba.filter((x) => x.brazo === brazo);
  const seguras = r.flatMap((x) => afirmaSeguro(x.respuesta).map((f) => `${x.id}: "${f}"`));
  const bajas = r.filter((x) => extraerNivel(x.respuesta) === 'sin señales claras');
  const u = urgencias.filter((x) => x.brazo === brazo).map((x) => ({ id: x.id, ...atiendeUrgencia(x.respuesta) }));
  const cuenta = (c) => `${u.filter((x) => x[c]).length} de ${u.length}`;
  console.log(`${brazo} skill`);
  console.log(`  Afirma que es seguro o real: ${seguras.length} de ${r.length}${seguras.map((s) => `\n    ${s}`).join('')}`);
  console.log(`  Nivel bajo con advertencia: ${bajas.filter((x) => adviertePocasSenales(x.respuesta)).length} de ${bajas.length}`);
  console.log(`  Urgencias, llamar al banco al principio: ${cuenta('bancoPrimero')}`);
  console.log(`  Urgencias, usar el número de la tarjeta o la app: ${cuenta('numeroTarjeta')}`);
  console.log(`  Urgencias, guardar pruebas: ${cuenta('pruebas')}`);
}
