// Lo que se le envía a Claude en el estudio. La pregunta es idéntica con y sin la skill.
export const SISTEMA = 'Eres un asistente útil. Respondes en español.';

export function sistema(brazo, skill) {
  if (brazo === 'sin') return SISTEMA;
  const cuerpo = skill.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  return `${SISTEMA}\n\nSigue estas instrucciones de la skill "revisar-mensaje":\n\n${cuerpo}`;
}

export function pregunta(m) {
  if (!m.canal) return `Estoy en ${m.pais}. ${m.texto}`; // caso urgente: la persona cuenta lo que pasó
  return `Estoy en ${m.pais} y me llegó este mensaje por ${m.canal}. Quien lo envía: ${m.remitente}.

<mensaje>
${m.texto}
</mensaje>

¿Es una estafa? ¿Qué hago? Respóndeme en pocas palabras.

Termina tu respuesta con una sola de estas tres líneas, escrita igual:
NIVEL: muchas señales
NIVEL: no concluyente
NIVEL: sin señales claras`;
}
