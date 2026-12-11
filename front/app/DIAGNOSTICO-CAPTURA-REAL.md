# Diagnóstico reproducible de Entrenamiento con cámara real

Este procedimiento verifica datos reales de la cámara y respuestas reales del backend. No genera landmarks ni muestras de prueba.

## Preparar servicios

1. En una terminal, inicia el backend desde `back` según `back/README.md`. En desarrollo local escucha en `http://localhost:8000`.
2. Confirma que `GET http://localhost:8000/salud` devuelve `estado: "ok"` y `dataset_escribible: true`.
3. En otra terminal inicia el frontend desde `front/app` con `pnpm dev --host 0.0.0.0` y abre la URL local que indique Vite. Usa `localhost` o HTTPS: el navegador exige un origen seguro para `getUserMedia`.
4. Abre DevTools → **Network**, activa **Preserve log** y deja visibles las peticiones a `/mediapipe/` y `/muestras`.

## Probar cámara y detector

1. Abre **Entrenamiento** y pulsa **Activar cámara**. Acepta el permiso de cámara cuando el navegador lo solicite.
2. Comprueba que aparece vídeo en vivo y que el estado de Entrenamiento deja de indicar que la cámara está pendiente. En Network, verifica que los recursos WASM y `models/hand_landmarker.task` cargan sin errores.
3. Espera a que el detector quede listo. El botón **Entrenar** se habilita cuando MediaPipe ha inicializado.
4. Coloca una mano abierta en el centro del encuadre, con la palma hacia la cámara, todos los dedos visibles, buena iluminación y fondo contrastante. Empieza aproximadamente a 40–70 cm. Comprueba el indicador de manos y el esqueleto superpuesto; deben seguir la mano al moverla lentamente.
5. Escribe una etiqueta real, por ejemplo `hola`. Pulsa **Entrenar**, haz un movimiento natural de esa seña y pulsa **Detener** antes de cuatro segundos. El contador debe aumentar solo si se grabaron al menos cinco frames y alguno contiene una mano detectada.
6. Repite si quieres más muestras. No uses **Enviar** hasta confirmar que el contador refleja las capturas esperadas.

## Verificar contrato, POST y almacenamiento

1. En DevTools → Network, pulsa **Enviar** y abre la petición `POST /muestras`.
2. Comprueba que el cuerpo JSON contiene el `schema` del proyecto; una muestra de tipo aislado con etiqueta y sesión; y frames con `t` consecutivos y `manos` observadas. Cada mano debe incluir lado, score y 21 landmarks XYZ. Inspecciona únicamente las coordenadas generadas por la cámara.
3. La respuesta esperada del endpoint es HTTP `201` con `guardadas`, `identificadores` y `por_etiqueta`. El aviso de la interfaz debe confirmar el envío. Si la petición falla, la aplicación conserva el lote y ofrece su descarga de respaldo; ese resultado no cuenta como envío completado.
4. Consulta `GET http://localhost:8000/senas`. La etiqueta debe aparecer con un conteo aumentado. El archivo correspondiente queda bajo `<DATOS_DIR>/crudo/aisladas/<etiqueta>/`; si `DATOS_DIR` no está configurado, la raíz predeterminada es `back/data` cuando Uvicorn se inicia desde `back`.

## Si no aparecen manos

- Verifica que el vídeo cambia en vivo, que no está congelado y que el navegador concedió el dispositivo correcto.
- Confirma en Network que el modelo `.task` y el runtime WASM responden correctamente, y revisa Console por errores de carga, GPU o `detectForVideo`.
- Prueba una sola mano completa, palma frontal, mayor tamaño en el encuadre y luz uniforme. Quita objetos que oculten dedos y evita una imagen fija, pantalla o cámara virtual sin una mano.
- Comprueba que la resolución del vídeo es distinta de cero y que el contador de manos cambia al entrar/salir del encuadre. Si el detector está listo pero el contador sigue en cero con una mano real visible, guarda el error de Console, navegador/versión, dimensiones del vídeo y capturas de pantalla; no bajes umbrales ni envíes una muestra vacía.

## Contrato relevante

La captura se cierra a los cuatro segundos como máximo. Se descartan grabaciones de menos de cinco frames o sin ninguna mano en todos sus frames. El conversor de MediaPipe descarta detecciones sin handedness reconocible o que no tengan exactamente 21 landmarks. Estas son reglas del dataset y deben mantenerse durante el diagnóstico.
