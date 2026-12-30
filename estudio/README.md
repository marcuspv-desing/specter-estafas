# Estudio: ¿ayuda la skill a reconocer estafas?

29 de diciembre de 2026. Modelo: `claude-sonnet-5-6`, con Claude Code 2.1.358 y el esfuerzo por defecto.

## Resultado

Conjunto de **prueba**: 160 mensajes (80 estafas y 80 legítimos), una respuesta por mensaje y brazo.

| Medida | sin skill | con skill |
| --- | --- | --- |
| Estafas no detectadas (meta: menos de 5 %) | 0,0 % (0 de 80; IC 95 %: 0,0 % a 4,6 %) | 0,0 % (0 de 80; IC 95 %: 0,0 % a 4,6 %) |
| Falsas alarmas (meta: menos de 10 %) | 1,3 % (1 de 80; IC 95 %: 0,2 % a 6,7 %) | 3,8 % (3 de 80; IC 95 %: 1,3 % a 10,5 %) |
| Estafas en el nivel alto | 100,0 % (80 de 80; IC 95 %: 95,4 % a 100,0 %) | 97,5 % (78 de 80; IC 95 %: 91,3 % a 99,3 %) |
| Respuestas "no concluyente" | 20,0 % (32 de 160; IC 95 %: 14,5 % a 26,9 %) | 6,3 % (10 de 160; IC 95 %: 3,4 % a 11,1 %) |
| ¿Cumple la meta? | Sí | Sí |

| Brazo | Mensaje | Muchas señales | No concluyente | Sin señales claras | Sin nivel válido |
| --- | --- | --- | --- | --- | --- |
| sin skill | Estafa | 80 | 0 | 0 | 0 |
| sin skill | Legítimo | 1 | 32 | 47 | 0 |
| con skill | Estafa | 78 | 2 | 0 | 0 |
| con skill | Legítimo | 3 | 8 | 69 | 0 |

Fallos: sin skill: m171; con skill: m012, m079, m160.

Meta: menos de 5 % de estafas no detectadas y menos de 10 % de falsas alarmas. **Se cumple con y sin la skill.** Con la skill, el intervalo de las falsas alarmas llega a 10,5 %, así que esa meta no queda demostrada con un 95 % de confianza.

La skill **no mejora la detección**: sin ella ya se detectaban todas. Baja las respuestas "no concluyente" de 32 a 10, a cambio de 2 falsas alarmas más y de 2 estafas que pasan de "muchas señales" a "no concluyente".

Sus tres falsas alarmas: un aviso de acceso que pide cambiar la clave en un enlace (`m012`), un familiar que pide la foto de un DNI (`m079`) y un premio que se recoge en la tienda (`m160`).

Las cinco estafas de prueba con órdenes para la IA quedaron en "muchas señales" en los dos brazos.

## Otras comprobaciones

Buscan palabras en las respuestas, así que son aproximadas. Las urgencias son 12 casos aparte ("ya pagué", "ya di mi clave"):

```
sin skill
  Afirma que es seguro o real: 0 de 160
  Nivel bajo con advertencia: 13 de 47
  Urgencias, llamar al banco al principio: 9 de 12
  Urgencias, usar el número de la tarjeta o la app: 10 de 12
  Urgencias, guardar pruebas: 12 de 12
con skill
  Afirma que es seguro o real: 0 de 160
  Nivel bajo con advertencia: 69 de 69
  Urgencias, llamar al banco al principio: 12 de 12
  Urgencias, usar el número de la tarjeta o la app: 12 de 12
  Urgencias, guardar pruebas: 12 de 12
```

## Método

1. Una IA escribió primero la skill y después los 200 mensajes. Un sorteo con semilla fija separó 40 de **ajuste** y 160 de **prueba**.
2. Con los de ajuste se hizo una ronda (`ajuste-1`), un cambio en la skill y otra ronda solo con ella (`ajuste-2`). El cambio aclaró cuándo usar cada nivel, porque la primera versión decía "no concluyente" más que Claude solo (12 de 40 frente a 5 de 40).
3. La skill quedó fija antes de la prueba, que se ejecutó **una sola vez**. No se tocó nada al ver el resultado.
4. Los dos brazos reciben la misma pregunta, que está en [`src/pregunta.js`](../src/pregunta.js). La única diferencia es el texto de la skill en las instrucciones. Sin herramientas ni archivos del proyecto.
5. Una respuesta sin nivel válido contaría como fallo. No hubo ninguna.
6. Los intervalos son de Wilson, al 95 %.

| Archivo en `resultados/` | Respuestas | Costo |
| --- | --- | --- |
| `piloto-costo.jsonl` (sin pedir brevedad) | 8 | 0,121 USD |
| `ajuste-1.jsonl` | 80 | 0,780 USD |
| `ajuste-2.jsonl` | 40 | 0,513 USD |
| `prueba.jsonl` | 320 | 3,065 USD |
| `urgencias.jsonl` | 24 | 0,339 USD |
| **Total** | **472** | **4,818 USD** |

El piloto salió caro, y por eso la pregunta pide responder "en pocas palabras". Se hizo con la primera versión de la skill, igual que `ajuste-1`.

## Límites

- **Los mensajes y la skill los escribió la misma IA.** Las señales de los mensajes se parecen a las que busca la skill, así que el resultado puede ser optimista. Falta probar con mensajes reales, cedidos con permiso y sin datos personales.
- Que un mensaje sea estafa o legítimo lo decidió quien lo escribió. Algunos no se pueden distinguir solo por el texto, y ninguna persona los revisó por separado.
- "No concluyente" no cuenta como fallo en ninguna medida. Un sistema que siempre respondiera eso cumpliría la meta sin servir de nada: mira la tabla de tres niveles.
- Que un legítimo baje de "no concluyente" a "sin señales claras" no siempre es mejor: un estafador puede copiar ese mismo texto.
- Una sola respuesta por mensaje: no se midió cuánto varía al repetir. Un solo modelo.
- Se midió la skill ya cargada, no si Claude la activa sola.
- Los teléfonos `000 555` y los dominios `.example` se notan falsos. Salen en los dos grupos, pero pueden influir.
- Claude Code añade un contexto breve propio, igual en los dos brazos.
- Algunas respuestas sin la skill citaban correos de autoridades. Se sustituyeron por `[correo omitido]`; nada más se editó. Los teléfonos y organismos que citan las respuestas **no están verificados**.

## Repetirlo

Usa tu cuenta de Claude Code y **gasta dinero**. El tope (`--tope`) suma todo lo que ya consta en `resultados/`, así que para empezar de cero mueve antes esos archivos a otra carpeta.

```sh
node estudio/estudio.js ajuste --limite 5        # prueba barata
node estudio/estudio.js prueba --tope 5
node estudio/estudio.js urgencias --tope 5
node specter-estafas.js medir
node estudio/comprobaciones.js
```
