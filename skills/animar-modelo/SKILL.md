---
name: animar-modelo
description: Añade o ajusta animaciones de un modelo 3D (motores, disparo, maniobras, partes móviles, transformaciones). Úsala con /animar-modelo o cuando pidan que un modelo se mueva.
argument-hint: "[modelo] [qué animación]"
---

# Animar un modelo

1. Lista las animaciones que ya tiene.
2. Pregunta lo que falte: qué hace el movimiento, si es en bucle o de una vez, cuánto dura y qué tecla lo lanza en el visor.
3. Las piezas que se muevan deben ser nodos propios (`movil`) con el origen en el punto de giro. Usa `pista`, `giro`, `arma`, `chorro` y `vuelo`.
4. Las animaciones de una vez terminan donde empiezan.
5. Comprueba que ninguna pista apunte a un nodo inexistente y que el .glb exportado conserve todos los clips.

Habla en el idioma del usuario. Si no dice qué modelo, búscalo en la carpeta de trabajo (`visor.html`) y, si hay varios, pregunta cuál.
Lee antes las reglas de diseño, construcción y prueba en `../crear-modelo/SKILL.md`; el motor está en `../crear-modelo/plantilla-visor.html`.
