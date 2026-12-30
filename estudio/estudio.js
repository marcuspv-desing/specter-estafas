#!/usr/bin/env node
// Repite el estudio. Gasta dinero: usa tu cuenta de Claude Code.
//   node estudio/estudio.js prueba [--salida nombre] [--brazo con|sin] [--limite n] [--tope 5] [--paralelo 6]
// Se puede interrumpir y repetir: no vuelve a preguntar lo que ya está respondido.
import { execFile } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { leerJsonl } from '../src/medidor.js';
import { pregunta, sistema } from '../src/pregunta.js';

const MODELO = 'claude-sonnet-5-6';
const raiz = fileURLToPath(new URL('..', import.meta.url));
const carpeta = join(raiz, 'estudio', 'resultados');
const { values: o, positionals: [conjunto] } = parseArgs({
  allowPositionals: true,
  options: {
    salida: { type: 'string' }, brazo: { type: 'string' }, limite: { type: 'string' },
    tope: { type: 'string', default: '5' }, paralelo: { type: 'string', default: '6' },
  },
});
if (!['ajuste', 'prueba', 'urgencias'].includes(conjunto)) {
  console.error('Uso: node estudio/estudio.js ajuste|prueba|urgencias [--salida nombre] [--limite n] [--tope usd]');
  process.exit(2);
}
const salida = join(carpeta, `${o.salida ?? conjunto}.jsonl`);
const skill = readFileSync(join(raiz, 'skills', 'revisar-mensaje', 'SKILL.md'), 'utf8');
let casos = conjunto === 'urgencias'
  ? leerJsonl(join(raiz, 'datos', 'urgencias.jsonl'))
  : leerJsonl(join(raiz, 'datos', 'mensajes.jsonl')).filter((m) => m.conjunto === conjunto);
if (o.limite) casos = casos.slice(0, Number(o.limite));

// El tope suma todo lo gastado que consta en la carpeta de resultados.
let gastado = readdirSync(carpeta).filter((f) => f.endsWith('.jsonl'))
  .flatMap((f) => leerJsonl(join(carpeta, f))).reduce((s, r) => s + (r.costo_usd ?? 0), 0);
const hechos = new Set(existsSync(salida) ? leerJsonl(salida).map((r) => `${r.brazo}/${r.id}`) : []);
const cola = casos.flatMap((m) => (o.brazo ? [o.brazo] : ['sin', 'con']).map((brazo) => ({ m, brazo })))
  .filter(({ m, brazo }) => !hechos.has(`${brazo}/${m.id}`));

const vacia = mkdtempSync(join(tmpdir(), 'estafas-')); // sin CLAUDE.md ni archivos del proyecto
function preguntar({ m, brazo }) {
  const args = ['-p', '--model', MODELO, '--system-prompt', sistema(brazo, skill), '--tools', '',
    '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence', '--output-format', 'json'];
  return new Promise((bien) => {
    const hijo = execFile('claude', args, { cwd: vacia, timeout: 180_000, maxBuffer: 1e7 }, (_e, out) => {
      try { bien(JSON.parse(out)); } catch { bien(null); }
    });
    hijo.stdin.on('error', () => {});
    hijo.stdin.end(pregunta(m));
  });
}

// Claude a veces cita correos de autoridades sin comprobarlos: no se publican.
const sinCorreos = (t) => t.replace(/[\w.-]+@[\w.-]+\w/g, '[correo omitido]');

let fallos = 0;
async function obrero() {
  while (cola.length && gastado < Number(o.tope) - 0.1) { // margen para las llamadas en curso
    const tarea = cola.shift();
    const r = await preguntar(tarea);
    gastado += r?.total_cost_usd ?? 0;
    if (!r || r.is_error) {
      fallos += 1;
      // El gasto de una llamada fallida también cuenta para el tope.
      appendFileSync(join(carpeta, 'errores.jsonl'), `${JSON.stringify({ id: tarea.m.id, brazo: tarea.brazo, conjunto, costo_usd: r?.total_cost_usd ?? null })}\n`);
      continue;
    }
    appendFileSync(salida, `${JSON.stringify({
      id: tarea.m.id, brazo: tarea.brazo, modelos: Object.keys(r.modelUsage), respuesta: sinCorreos(r.result),
      costo_usd: r.total_cost_usd, tokens_salida: r.usage.output_tokens, fecha: new Date().toISOString().slice(0, 10),
    })}\n`);
  }
}
await Promise.all(Array.from({ length: Number(o.paralelo) }, obrero));
rmSync(vacia, { recursive: true });
console.log(`Gastado en total: ${gastado.toFixed(3)} USD. Llamadas fallidas: ${fallos}. Pendientes: ${cola.length}.`);
process.exitCode = fallos || cola.length ? 1 : 0;
