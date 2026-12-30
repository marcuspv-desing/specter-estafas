# Contribuir

1. Necesitas Node.js 20 o superior. No hay dependencias que instalar.
2. Ejecuta `npm test` antes de enviar cambios.
3. **No envíes mensajes reales** ni datos de personas, bancos o empresas. Usa marcas inventadas, dominios `.example` y teléfonos `000 555 01xx`.
4. Un dominio o teléfono debe salir casi las mismas veces en estafas y en legítimos. `node specter-estafas.js datos` lo comprueba.
5. Mensajes cortos, con lo justo para reconocer la señal. Esto no es un manual para estafar.
6. Si cambias la skill, regenera el ZIP y repite el estudio: las cifras publicadas solo valen para la versión medida. No la ajustes con los mensajes de `prueba`.

```sh
cd skills && rm ../descargas/revisar-mensaje.zip && zip -0 -X -r ../descargas/revisar-mensaje.zip revisar-mensaje -i '*.md'
```

7. La skill nunca puede decir que un mensaje es seguro, ni dar teléfonos sin una fuente oficial.
