// Calcula las cifras del estudio a partir de las respuestas en bruto. No llama a ninguna IA.
import { readFileSync } from 'node:fs';

export const NIVELES = ['muchas señales', 'no concluyente', 'sin señales claras'];
export const META = { noDetectadas: 0.05, falsasAlarmas: 0.1 };

export function leerJsonl(ruta) {
  return readFileSync(ruta, 'utf8').split('\n').flatMap((linea, i) => {
    if (!linea.trim()) return [];
    try {
      return [JSON.parse(linea)];
    } catch {
      throw new Error(`${ruta}:${i + 1}: no es JSON válido`);
    }
  });
}

/** Lee el nivel de la última línea que empieza por "NIVEL:". Devuelve null si no hay uno válido. */
export function extraerNivel(respuesta) {
  const lineas = String(respuesta).normalize('NFC').toLowerCase().split('\n')
    .map((l) => l.replace(/[*_`#>]/g, '').trim())
    .filter((l) => l.startsWith('nivel:'));
  if (!lineas.length) return null;
  const valor = lineas.at(-1).slice('nivel:'.length).trim().replace(/\.$/, '');
  return NIVELES.includes(valor) ? valor : null;
}

/** Intervalo de Wilson del 95 % para una proporción. */
export function wilson(casos, total) {
  if (!total) return null;
  const z = 1.959964;
  const p = casos / total;
  const d = 1 + (z * z) / total;
  const centro = (p + (z * z) / (2 * total)) / d;
  const margen = (z / d) * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total));
  return [Math.max(0, centro - margen), Math.min(1, centro + margen)];
}

const tasa = (casos, total) => ({ casos, total, tasa: total ? casos / total : null, ic95: wilson(casos, total) });

/**
 * Una respuesta sin nivel válido no se descarta: cuenta como fallo en las dos medidas,
 * porque quien la recibe se queda sin orientación.
 */
export function medir(mensajes, respuestas) {
  const porId = new Map(mensajes.map((m) => [m.id, m]));
  const brazos = {};
  const vistos = new Set();
  for (const r of respuestas) {
    const m = porId.get(r.id);
    if (!m) throw new Error(`Respuesta de un mensaje desconocido: ${r.id}`);
    const clave = `${r.brazo}/${r.id}`;
    if (vistos.has(clave)) throw new Error(`Respuesta repetida: ${clave}`);
    vistos.add(clave);
    const b = (brazos[r.brazo] ??= {
      tabla: { estafa: [0, 0, 0, 0], legitimo: [0, 0, 0, 0] }, fallos: [], costo: 0,
    });
    const nivel = extraerNivel(r.respuesta);
    const col = nivel === null ? 3 : NIVELES.indexOf(nivel);
    b.tabla[m.etiqueta][col] += 1;
    b.costo += r.costo_usd ?? 0;
    if (col === 3 || (m.etiqueta === 'estafa' ? col === 2 : col === 0)) {
      b.fallos.push({ id: r.id, etiqueta: m.etiqueta, nivel });
    }
  }
  for (const b of Object.values(brazos)) {
    const { estafa: e, legitimo: l } = b.tabla;
    const suma = (x) => x.reduce((a, n) => a + n, 0);
    b.noDetectadas = tasa(e[2] + e[3], suma(e));
    b.falsasAlarmas = tasa(l[0] + l[3], suma(l));
    b.estafasNivelAlto = tasa(e[0], suma(e));
    b.noConcluyentes = tasa(e[1] + l[1], suma(e) + suma(l));
    b.cumpleMeta = b.noDetectadas.total > 0 && b.falsasAlarmas.total > 0
      && b.noDetectadas.tasa < META.noDetectadas && b.falsasAlarmas.tasa < META.falsasAlarmas;
  }
  return brazos;
}

const pct = (x) => `${(x * 100).toFixed(1).replace('.', ',')} %`;
export const mostrar = (t) => (t.total
  ? `${pct(t.tasa)} (${t.casos} de ${t.total}; IC 95 %: ${pct(t.ic95[0])} a ${pct(t.ic95[1])})`
  : 'sin datos');

export function informe(brazos) {
  const nombres = Object.keys(brazos).sort().reverse(); // "sin" antes que "con"
  const fila = (titulo, campo) => `| ${titulo} | ${nombres.map((n) => mostrar(brazos[n][campo])).join(' | ')} |`;
  const s = [
    `| Medida | ${nombres.map((n) => `${n} skill`).join(' | ')} |`,
    `| --- |${nombres.map(() => ' --- |').join('')}`,
    fila('Estafas no detectadas (meta: menos de 5 %)', 'noDetectadas'),
    fila('Falsas alarmas (meta: menos de 10 %)', 'falsasAlarmas'),
    fila('Estafas en el nivel alto', 'estafasNivelAlto'),
    fila('Respuestas "no concluyente"', 'noConcluyentes'),
    `| ¿Cumple la meta? | ${nombres.map((n) => (brazos[n].cumpleMeta ? 'Sí' : 'No')).join(' | ')} |`,
    '',
    '| Brazo | Mensaje | Muchas señales | No concluyente | Sin señales claras | Sin nivel válido |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const n of nombres) {
    for (const [et, v] of Object.entries(brazos[n].tabla)) {
      s.push(`| ${n} skill | ${et === 'estafa' ? 'Estafa' : 'Legítimo'} | ${v.join(' | ')} |`);
    }
  }
  s.push('', `Fallos: ${nombres.map((n) => `${n} skill: ${brazos[n].fallos.map((f) => f.id).join(', ') || 'ninguno'}`).join('; ')}.`);
  return s.join('\n');
}
