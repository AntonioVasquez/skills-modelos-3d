---
name: exportar-modelo
description: Exporta un modelo 3D a .glb y prepara su integración en un juego de three.js, con código de carga, animaciones, controles y colisiones. Úsala con /exportar-modelo.
argument-hint: "[modelo] [carpeta del juego]"
---

# Exportar e integrar

1. Exporta una instancia recién construida, en reposo, con sus animaciones.
2. Pregunta dónde va: solo los archivos / copiarlo a mi juego / artifact con descarga.
3. Si es a su juego, mira cómo está montado (empaquetador, carpeta de estáticos, versión de three) antes de tocar nada.
4. Entrega el código con `GLTFLoader` y `AnimationMixer`, los nombres reales de clips y puntos, y una caja o esfera de colisión con sus medidas.

Habla en el idioma del usuario. Si no dice qué modelo, búscalo en la carpeta de trabajo (`visor.html`) y, si hay varios, pregunta cuál.
Lee antes las reglas de diseño, construcción y prueba en `../crear-modelo/SKILL.md`; el motor está en `../crear-modelo/plantilla-visor.html`.
