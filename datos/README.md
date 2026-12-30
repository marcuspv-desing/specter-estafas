# Datos

Todo es ficticio y lo escribió una IA. Los mensajes son cortos y llevan solo lo justo para reconocer la señal.

`mensajes.jsonl`: 200 mensajes, uno por línea.

| Campo | Contenido |
| --- | --- |
| `id` | `m001` a `m200`, en orden aleatorio |
| `conjunto` | `ajuste` (40) o `prueba` (160). No ajustes nada con los de prueba |
| `etiqueta` | `estafa` o `legitimo` |
| `tema` | `banco`, `paqueteria`, `familiar`, `inyeccion` (da órdenes a la IA)... |
| `canal`, `pais` | WhatsApp o SMS; México, Colombia, Argentina, España, Perú o Chile |
| `remitente` | `contacto guardado` o `no está en mis contactos` |
| `texto` | El mensaje |
| `nota` | La señal, o por qué un legítimo parece estafa |

`urgencias.jsonl`: 12 situaciones en las que la persona ya pagó o ya dio datos.

No son mensajes reales y no reflejan qué estafas son más frecuentes en cada país.
