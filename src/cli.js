import { fileURLToPath } from 'node:url';
import { informe, leerJsonl, medir } from './medidor.js';
import { revisarDatos } from './datos.js';

const MENSAJES = fileURLToPath(new URL('../datos/mensajes.jsonl', import.meta.url));
const RESULTADOS = fileURLToPath(new URL('../estudio/resultados/prueba.jsonl', import.meta.url));
const AYUDA = `Uso:
  specter-estafas medir [respuestas.jsonl] [--mensajes archivo] [--json]
      Calcula las cifras. Sin archivo, usa las respuestas publicadas del estudio.
  specter-estafas datos [mensajes.jsonl]
      Comprueba que los mensajes son ficticios y que nada delata la etiqueta.

Códigos de salida: 0 sin problemas, 1 hay problemas o no se cumple la meta, 2 error.`;

export function cli(args, { log = console.log, error = console.error } = {}) {
  try {
    const libres = [];
    let json = false;
    let mensajes = MENSAJES;
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (a === '--json') json = true;
      else if (a === '--mensajes') {
        mensajes = args[i += 1];
        if (!mensajes) throw new Error('--mensajes necesita un archivo');
      } else if (a === '--ayuda' || a === '--help' || a === '-h') { log(AYUDA); return 0; }
      else if (a.startsWith('-')) throw new Error(`Opción desconocida: ${a}`);
      else libres.push(a);
    }
    const [orden, ruta, ...sobra] = libres;
    if (sobra.length) throw new Error('Demasiados argumentos');
    if (orden === 'datos') {
      const lista = leerJsonl(ruta ?? mensajes);
      if (!lista.length) throw new Error('No hay mensajes');
      const problemas = revisarDatos(lista);
      for (const p of problemas) log(`PROBLEMA  ${p}`);
      log(`${lista.length} mensajes, ${problemas.length} problemas.`);
      return problemas.length ? 1 : 0;
    }
    if (orden === 'medir') {
      const brazos = medir(leerJsonl(mensajes), leerJsonl(ruta ?? RESULTADOS));
      if (!Object.keys(brazos).length) throw new Error('No hay respuestas que medir');
      log(json ? JSON.stringify(brazos, null, 2) : informe(brazos));
      // La meta es para la skill; si solo hay otro brazo, se juzga ese.
      const juzgado = brazos.con ? [brazos.con] : Object.values(brazos);
      return juzgado.every((b) => b.cumpleMeta) ? 0 : 1;
    }
    error(AYUDA);
    return 2;
  } catch (e) {
    error(`Error: ${e.message}`);
    return 2;
  }
}
