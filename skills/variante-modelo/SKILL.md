---
name: variante-modelo
description: Crea una variante de un modelo 3D existente (otro color, armamento, tamaño, facción o versión enemiga). Úsala con /variante-modelo.
argument-hint: "[modelo] [tipo de variante]"
---

# Variante de un modelo

1. Pregunta con AskUserQuestion: Otros colores / Otro armamento / Versión enemiga / Versión pesada o ligera.
2. Reutiliza la función del modelo con parámetros; no la copies entera.
3. Mantén los mismos nombres de puntos y animaciones para que el juego cambie de variante sin tocar código.
4. El .glb lleva el nombre `<modelo>-<variante>.glb`.

Habla en el idioma del usuario. Si no dice qué modelo, búscalo en la carpeta de trabajo (`visor.html`) y, si hay varios, pregunta cuál.
Lee antes las reglas de diseño, construcción y prueba en `../crear-modelo/SKILL.md`; el motor está en `../crear-modelo/plantilla-visor.html`.
