---
name: mejorar-modelo
description: Mejora el aspecto de un modelo 3D ya creado (realismo, detalle, materiales, silueta) sin romper sus animaciones. Úsala con /mejorar-modelo o cuando pidan que un modelo se vea más real o más bonito.
argument-hint: "[modelo] [qué mejorar]"
---

# Mejorar un modelo

1. Haz una captura del estado actual y guarda una copia de `visor.html`.
2. Pregunta con AskUserQuestion qué mejorar (`multiSelect: true`): Silueta y proporciones / Materiales y texturas / Piezas de detalle / Luces y efectos. No preguntes lo que ya hayan dicho.
3. Cambia solo lo elegido. Conserva nombres de nodos y animaciones: el juego del usuario depende de ellos.
4. Prueba como en `crear-modelo` y muestra el antes y el después.

Habla en el idioma del usuario. Si no dice qué modelo, búscalo en la carpeta de trabajo (`visor.html`) y, si hay varios, pregunta cuál.
Lee antes las reglas de diseño, construcción y prueba en `../crear-modelo/SKILL.md`; el motor está en `../crear-modelo/plantilla-visor.html`.
