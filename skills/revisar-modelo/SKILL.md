---
name: revisar-modelo
description: Control de calidad de un modelo 3D o un .glb antes de meterlo en un juego: peso, triángulos, mallas, texturas, animaciones, orientación y escala. Úsala con /revisar-modelo.
argument-hint: "[archivo .glb o modelo]"
---

# Revisar un modelo

Solo informa; no cambies nada sin que lo pidan.

Carga el .glb con `GLTFLoader` y mide: peso, triángulos, mallas (llamadas de dibujo), tamaño de texturas, medidas, orientación (frente en -Z), origen centrado, clips y su duración, pistas sin nodo y piezas flotantes o atravesadas (capturas de frente, lado y arriba).

Referencias para navegador: hasta 30 mil triángulos, 30 mallas y 3 MB por modelo protagonista; la mitad para enemigos que se repiten.

Entrega una tabla con cada medida, si pasa o no, y los arreglos propuestos por orden de importancia.

Habla en el idioma del usuario. Si no dice qué modelo, búscalo en la carpeta de trabajo (`visor.html`) y, si hay varios, pregunta cuál.
Lee antes las reglas de diseño, construcción y prueba en `../crear-modelo/SKILL.md`; el motor está en `../crear-modelo/plantilla-visor.html`.
