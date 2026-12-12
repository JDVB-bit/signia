# SignIA — inspección local de modelos de mano

Generado con Blender 5.3.1, importador nativo glTF, Cycles (48 muestras, denoising) y 1000×1000 px por vista. Se utilizó un fondo gris neutro, tres luces de área y cámara ortográfica. Cada mano se centró y encuadró según sus límites importados; la escala visual se normalizó por su eje longitudinal. Los originales no se modificaron.

Reproducción desde la raíz del repositorio:

```powershell
& 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --python front/app/.staging/comparison/render_glb_comparison.py
python front/app/.staging/comparison/compose_comparison.py
```

El segundo comando acepta los renders existentes para construir las hojas comparativas. `inspection.json` contiene datos del importador, mallas, materiales/texturas, huesos, clips y prueba de deformación.

## Resultado

| Modelo | GLB | Malla importada | Materiales/texturas | Rig y deformación | Observación |
|---|---:|---:|---|---|---|
| Innerscene | 506,696 B | 8,120 vértices; 12,728 tris | 1 material; sin imágenes | 16 huesos; 1,836 vértices cambian al rotar `index_01_r` 25°; sin clip | Mano estilizada, superficie lisa; dedos y pulgar legibles, pocos pliegues/detalle de uñas. |
| Mint | 1,311,460 B | 11,684 vértices; 19,990 tris | 1 material; base color, normal y ORM empaquetadas, 2048² cada una | Estática; no armature, grupos de vértices ni clips | Silueta orgánica y pliegues palmares suaves; el meñique está algo flexionado. Calidad/tamaño equilibrados, pero no se pueden articular sus dedos. |
| Willit | 9,039,184 B | 99,084 vértices; 185,078 tris en 6 mallas | 4 materiales; una imagen 512² usada por la piel | 37 huesos; malla y uñas con Armature Modifier; 16,054 vértices cambian al rotar `mixamorig:RightHandIndex1` 25°; clip `hand_articulation` | Más detalle visible en pliegues, uñas y articulaciones; mayor peso y coste de render. El GLB tiene una discrepancia en su canal de morph weights. |

## Incidencia Willit

El GLB original provoca un error del importador de Blender 5.3.1: `AttributeError: 'NoneType' object has no attribute 'id_type'` en `animation_weight.py`. El canal `weights` apunta al nodo `hand_skin`, pero sus primitivas no declaran morph targets. Se creó `willit-blender-inspection-only.glb`, una copia temporal que elimina solo ese canal inválido y los samplers que quedan sin uso. Conserva los bytes de geometría, materiales, texturas, skin weights y canales de animación de huesos. La copia es 108 bytes menor que el original. Los renders Willit muestran esa geometría/materiales en pose de reposo; no se muestra el canal defectuoso.

El importador recuperó el clip de huesos `hand_articulation` en la copia: 370 curvas Blender, rango aproximado de 0.8 a 144.8 frames. El GLB local no contiene morph targets en sus seis mallas; por tanto, las afirmaciones de la página sobre morph targets correctivos no coinciden con el archivo inspeccionado. La asociación de huesos sí mueve la geometría en la prueba de pose descrita arriba.

## Licencias y uso web

- Innerscene: [página del modelo](https://www.innerscene.com/tools/library/3d-parts/posable-anatomical-right-hand-f6098b4f), que declara CC0 y atribuye el origen a assets MakeHuman/MPFB también CC0.
- Mint: [página del modelo](https://mint.gg/free-3d-models/human-hand-model), que declara CC0 1.0 y confirma GLB binario, estático, 19,990 triángulos y tres texturas embebidas.
- Willit: [página del modelo](https://willitblender.dev/assets/1fda09d0-bcdd-4696-a555-aff3022443ea), que declara CC0 para uso comercial. El dato de tamaño de esa página (6.6 MB) no coincide con el archivo local (9.04 MB); la página también anuncia animación y morph targets, aunque el archivo local carece de targets en malla y su canal `weights` falla al importarlo.

Las licencias proceden de las páginas de origen, no de metadatos de licencia embebidos en los GLB. La carga glTF/GLB en Three.js está soportada por `GLTFLoader`; React Three Fiber puede usarlo a través de `useLoader`. Esto acredita compatibilidad de formato, no una integración probada de estos modelos dentro de SignIA.

## Recomendación

Willit es la opción con mayor realismo visible y articulación funcional en la prueba de Blender, con uñas modeladas y pliegues más definidos. La recomiendo para la siguiente fase **solo después de resolver o quitar el canal de morph inválido y medir el rendimiento en navegador**. Sus 9.04 MB y 185k triángulos son un coste apreciable para el hero móvil. Mint es la alternativa equilibrada si prima una carga más ligera y la pose de mano abierta basta; es casi diez veces más pequeña, pero sus dedos no son articulables. Innerscene es la opción ligera articulable, aunque visualmente menos detallada.

No se integró ningún candidato en la aplicación.
