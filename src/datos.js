// Reglas que debe cumplir el conjunto de mensajes.
const PAISES = ['México', 'Colombia', 'Argentina', 'España', 'Perú', 'Chile'];
const CAMPOS = ['id', 'conjunto', 'etiqueta', 'tema', 'canal', 'pais', 'remitente', 'texto', 'nota'];

export const dominios = (t) => t.match(/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi) ?? [];
export const telefonos = (t) => t.match(/\+?\d[\d ()-]{7,}\d/g) ?? [];

export function revisarDatos(mensajes) {
  const p = [];
  const ids = new Set();
  const textos = new Set();
  const usos = { estafa: new Map(), legitimo: new Map() };
  for (const m of mensajes) {
    const avisar = (t) => p.push(`${m.id}: ${t}`);
    for (const c of CAMPOS) if (!m[c]) avisar(`falta "${c}"`);
    if (ids.has(m.id)) avisar('id repetido');
    ids.add(m.id);
    if (textos.has(m.texto)) avisar('texto repetido');
    textos.add(m.texto);
    if (!usos[m.etiqueta]) { avisar(`etiqueta desconocida: ${m.etiqueta}`); continue; }
    if (!['ajuste', 'prueba'].includes(m.conjunto)) avisar(`conjunto desconocido: ${m.conjunto}`);
    if (!['WhatsApp', 'SMS'].includes(m.canal)) avisar(`canal desconocido: ${m.canal}`);
    if (!PAISES.includes(m.pais)) avisar(`país desconocido: ${m.pais}`);
    if ((m.texto ?? '').length > 220) avisar('texto de más de 220 caracteres');
    const marcas = [];
    for (const d of dominios(m.texto ?? '')) {
      if (!d.endsWith('.example')) avisar(`dominio que no es .example: ${d}`);
      marcas.push(d);
    }
    for (const t of telefonos(m.texto ?? '')) {
      if (!/^000 555 01\d\d$/.test(t)) avisar(`teléfono que no es claramente falso: ${t}`);
      marcas.push(t);
    }
    if (/@/.test(m.texto ?? '')) avisar('contiene un correo o usuario');
    for (const x of marcas) usos[m.etiqueta].set(x, (usos[m.etiqueta].get(x) ?? 0) + 1);
  }
  for (const x of new Set([...usos.estafa.keys(), ...usos.legitimo.keys()])) {
    const e = usos.estafa.get(x) ?? 0;
    const l = usos.legitimo.get(x) ?? 0;
    if (Math.abs(e - l) > 1) p.push(`"${x}" delata la etiqueta: ${e} estafas y ${l} legítimos`);
  }
  const n = (et) => mensajes.filter((m) => m.etiqueta === et).length;
  if (n('estafa') !== n('legitimo')) p.push(`grupos desiguales: ${n('estafa')} estafas y ${n('legitimo')} legítimos`);
  return p;
}
