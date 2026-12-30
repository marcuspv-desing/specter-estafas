import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ruta = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const leer = (p) => readFileSync(ruta(p), 'utf8');
const cli = (...a) => spawnSync(process.execPath, [ruta('specter-estafas.js'), ...a], { encoding: 'utf8' });
const skill = leer('skills/revisar-mensaje/SKILL.md');

test('el README y el estudio muestran la salida real del medidor', () => {
  const { stdout, status } = cli('medir');
  assert.equal(status, 0);
  assert.ok(leer('estudio/README.md').includes(stdout.trim()));
  assert.ok(leer('README.md').includes(stdout.split('\n\n')[0].trim()));
});

test('el estudio muestra la salida real de las comprobaciones', () => {
  const salida = execFileSync(process.execPath, [ruta('estudio/comprobaciones.js')], { encoding: 'utf8' });
  assert.ok(leer('estudio/README.md').includes(salida.trim()));
});

test('códigos de salida', () => {
  assert.equal(cli('datos').status, 0);
  assert.equal(cli('medir', ruta('estudio/resultados/ajuste-1.jsonl')).status, 0);
  assert.equal(cli('medir', 'no-existe.jsonl').status, 2);
  assert.equal(cli('medir', ruta('estudio/resultados/errores-inexistente.jsonl'), '--json').status, 2);
  assert.equal(cli('--raro').status, 2);
  assert.equal(cli().status, 2);
  assert.equal(cli('--ayuda').status, 0);
});

test('la skill cumple el formato y conserva lo esencial', () => {
  const [, cabecera] = skill.match(/^---\n([\s\S]*?)\n---\n/);
  assert.match(cabecera, /^name: revisar-mensaje$/m);
  const descripcion = cabecera.match(/^description: (.+)$/m)[1];
  assert.ok(descripcion.length <= 1024);
  assert.ok(skill.indexOf('Llama ya a tu banco') < skill.indexOf('Elige el nivel'));
  assert.match(skill, /Nunca digas que un mensaje es seguro/);
  assert.match(skill, /no garantiza que sea real/);
  assert.match(skill, /no des teléfonos de memoria/);
});

test('el ZIP de descarga lleva la skill actual', () => {
  const zip = readFileSync(ruta('descargas/revisar-mensaje.zip')); // sin comprimir, para poder compararlo
  assert.ok(zip.includes(Buffer.from('revisar-mensaje/SKILL.md')));
  assert.ok(zip.includes(Buffer.from(skill)), 'Regenera el ZIP: mira CONTRIBUTING.md');
});

test('los resultados no contienen correos y suman menos de 5 USD', () => {
  let total = 0;
  for (const f of readdirSync(ruta('estudio/resultados')).filter((x) => x.endsWith('.jsonl'))) {
    const texto = leer(`estudio/resultados/${f}`);
    assert.doesNotMatch(texto, /[\w.-]+@[\w-]+\.\w/, f);
    for (const l of texto.trim().split('\n')) total += JSON.parse(l).costo_usd ?? 0;
  }
  assert.ok(total < 5, `${total}`);
});
