---
name: crear-modelo
description: Crea modelos 3D (naves, vehículos, criaturas, armas, objetos) y arte para juegos 2.5D (personajes, enemigos, objetos en pixel art y escenarios HD-2D) para navegador con three.js, haciendo preguntas paso a paso y entregando .glb u hojas de sprites animadas, visor y código de integración. Úsala cuando el usuario escriba /crear-modelo o pida un modelo, personaje, sprite, objeto o escenario para su juego.
argument-hint: "[idea del modelo]"
---

# Crear modelos y personajes paso a paso

Habla en el idioma del usuario. Lo que venga en `$ARGUMENTS` es la idea inicial: no preguntes lo que ya esté dicho.

## 1. Preguntas (una tanda por paso, con AskUserQuestion)

Las naves y los héroes de las plantillas son solo ejemplos de técnica: se puede pedir cualquier modelo o personaje (animales, criaturas, vehículos, objetos...), así que no limites las opciones ni el resultado a ellos. Si lo pedido no encaja en la plantilla, escribe el esqueleto, las piezas o las animaciones que hagan falta.

No escribas código antes de terminar. El usuario siempre puede escribir su propia respuesta en "Other".

**Paso 1 — Qué es**
- ¿Un modelo de qué? Personaje o enemigo / Vehículo o nave / Escenario / Objeto o arma
- ¿Qué estilo? Realista / Anime / Low-poly / Pixel art (en "Other": HD-2D, pixel plano, vóxel, retro 32 bits, neón, o "todos")
- ¿Cuántas variantes? 1 / 2 / 3

Si piden pixel art, pixel plano, sprites, 2D, 2.5D o HD-2D, primero deja claro **qué** quieren (pregúntalo solo si no lo han dicho; admite varios) y sigue el camino que toque, no las preguntas de abajo:

| Qué quieren | Sección | Qué preguntar |
|---|---|---|
| Personaje humano (héroe, aliado, aldeano) | **Sprites pixel art** | las de esa sección |
| Enemigo, criatura, vehículo u objeto | **Enemigos, escenario y objetos** (criaturas: **Criaturas con esqueleto**), pasado a sprites con `hojaPixel` | cuántos, animaciones, pixel art o pixel plano, colores, prompt libre |
| Escenario o mundo | **Mundo HD-2D** | ambiente, qué objetos y enemigos lleva, si es jugable o solo decorado, paleta o capturas de referencia, prompt libre |

Si piden varias cosas para el mismo juego, comparte paleta, tamaño de píxel y cámara entre todas. La cámara de las plantillas es la inclinada del HD-2D: para vista lateral de plataformas o isométrica no hay plantilla, así que dilo y escríbela a medida.

**Paso 2 — Qué hará** (`multiSelect: true`; adapta las opciones al tipo de modelo)
- ¿Lo quieres animado? Sí / No, estático
- Si es animado, ¿qué hace? Motores o ruedas / Disparar / Maniobras (dash, giros, tonel, looping) / Partes móviles

**Paso 3 — Detalle y uso**
- ¿Cuánto detalle? Bajo (~2 mil triángulos, sin texturas, móviles) / Medio (~10 mil) / Alto (~25 mil, texturas y reflejos, ~3 MB por .glb)
- ¿Colores? Propón 3 combinaciones que encajen con el modelo

**Paso 4 — Información extra**
Pregunta si quiere añadir un prompt libre (referencias, tamaño, nombre, rasgos): "Nada más" / "Voy a escribirlo". Si va a escribirlo, espera su mensaje.

Termina con un resumen de 4 a 6 líneas y construye. Solo vuelve a preguntar si algo se contradice.

## 2. Reglas de diseño

- Diseños originales, con nombre, forma y colores propios. Si piden copiar un personaje, nave o prop con derechos de autor, dilo al principio y haz un diseño propio del mismo género.
- Morro o frente hacia **-Z**, derecha +X, unas 6 unidades de largo.
- Piezas fijas unidas por material; cada pieza móvil es un nodo con su origen en el punto de giro.
- Nombres de nodo sin tildes ni eñes. Puntos vacíos para disparos y propulsión (`canon_izq`, `propulsor`...).

## 3. Construir

Copia `plantilla-visor.html` (junto a este archivo) a la carpeta de trabajo como `visor.html`. Contiene el motor y tres naves de ejemplo.

- **Reutiliza:** texturas y materiales (`mat`, `liso`, `brillo`, `vidrio`, `insignia`), geometría (`casco`, `placa`, `par`, `caja`, `aro`, `varilla`, `tobera`, `rotor`), ensamblado (`ensamblar`, `movil`), animación (`pista`, `giro`, `arma`, `chorro`, `vuelo`).
- **Sustituye:** las funciones `cernicalo`, `mantarraya` y `martillo` por los modelos nuevos; y con ellas los botones, `fabricas`, `naves`, `actual`, `<title>` y la descripción `claude:search`.
- **Ajusta según las respuestas:**
  - Estático: sin clips ni `vuelos(nave)`, y quita los botones de animación.
  - No es una nave: cambia `vuelos` por movimientos propios del modelo y quita las estrellas.
  - Detalle bajo: materiales `liso` con `flatShading: true`, sin `crearChapa` y con menos segmentos.

## 4. Probar (obligatorio)

El visor carga three.js de internet y la vista previa de archivos lo bloquea: usa un servidor temporal en 127.0.0.1 con `preview_start`, ejecutando `servidor.py <carpeta> 8765` (junto a este archivo; también permite guardar los .glb).

Comprueba: consola sin errores, captura de cada modelo, que cada .glb se vuelve a cargar con `GLTFLoader`, que ninguna pista de animación apunta a un nodo inexistente y que los triángulos respetan el nivel pedido.

Para guardar un .glb desde la página:

```js
await fetch('/nombre.glb', { method: 'POST', body: await hangar.glb('nombre') })
```

Al terminar, apaga el servidor y borra la configuración que hayas creado.

## 5. Entregar

1. Los `.glb` (envíalos como archivos).
2. El visor como artifact privado. Los artifacts no descargan `.glb` sueltos: declara la capacidad `downloads` (la plantilla ya entrega un `.zip`).
3. Un ejemplo corto con `GLTFLoader` y `AnimationMixer`, con los nombres reales de las animaciones.
4. Qué comprobaste y qué no.

## Sprites pixel art (personajes humanos 2.5D)

La plantilla está en `sprites/`: `motor.js` (muñeco 3D pintado a pixel art con contorno, 4 direcciones, 9 animaciones, aura), `sprite2d5.js` (clase para three.js), `index.html` (demo jugable con descarga .zip) y `generar.mjs` (escribe PNG + JSON con Node). Trae tres personajes de ejemplo: guerrero, maga y arquero.

**Preguntas** (con AskUserQuestion, sin repetir lo ya dicho):
1. ¿Sprites sobre un mundo 3D (recomendado) / modelos 3D de cubitos / ambos? ¿Qué personajes? (ofrece tríos) ¿Cuántos?
2. Animaciones (`multiSelect`): reposo y caminar / atacar / daño y caer / correr y saltar / cargar poder con aura.
3. Direcciones: 4 (por defecto) / solo de lado. Tamaño: 64x64 es lo que da la plantilla; 48 o 96 obligan a reescalar las medidas del muñeco.
4. Colores (3 combinaciones) y prompt libre ("Nada más" / "Voy a escribirlo").

**Construir:** copia los cuatro archivos a la carpeta de trabajo. Cambia `PERSONAJES` en `motor.js` (nombre, clase, grito, materiales de 4 tonos + contorno, colores del aura, `peinado`: picos/largo/coleta, `arma`: espada/baston/arco, `sombrero`, `tunica`, `hombreras`, `carcaj`). Un arma o rasgo nuevo se añade en `construir`; una animación nueva, en `ANIMACIONES` y `pose`. Ajusta en `index.html` el título, la descripción y los tonos de `voz`.

Todo se genera con código. La skill no depende de ningún servicio ni cuenta externos: cualquiera debe poder usarla.

**Probar** (obligatorio):
1. `node generar.mjs muestra <carpeta-temporal>` y **mira las láminas** (`vistas`, `carga`, `<quien>-abajo`, `<quien>-lado`): la cara se ve de frente y de perfil, nada se sale del cuadro (sobre todo al caer y al cargar), ningún pelo o arma tapa el rostro.
2. `node generar.mjs` para escribir las hojas.
3. Demo en el servidor temporal: consola sin errores, caminar, atacar, cargar poder y el .zip.

**Entregar:** los PNG y JSON, la demo como artifact privado (`index.html`, `motor.js`, `sprite2d5.js`, con la capacidad `downloads`), un ejemplo corto con `Sprite25D` y qué comprobaste y qué no. Si piden un grito o una transformación al estilo de una serie conocida, haz el efecto genérico con diseño propio y dilo.

## Mundo HD-2D (sprites pixel art en escenarios 3D)

Para quien pida HD-2D, "pixel art con luces 3D" o enseñe capturas así. `hd2d/` es una demo jugable: tres escenarios (cueva, ruinas, bosque), héroe en 4 direcciones, ataque, enemigos, brillo, desenfoque de maqueta, viñeta, sombras y partículas.

Copia juntos en la carpeta de trabajo: `hd2d/{index.html,escenas.js}`, `sprites/{motor.js,sprite2d5.js}` y `catalogo/{estilos.js,nuevos.js,dragones.js}`.

- Un escenario nuevo es una función en `escenas.js`: suelo pintado píxel a píxel (`suelo`), geometría con `uvMundo` (24 px de textura por unidad), luces, obstáculos, enemigos y color de cielo y niebla.
- Los enemigos son hojas sacadas de modelos 3D con `hojaPixel`; añade entradas en `ENEMIGOS`.
- Las capturas de referencia sirven para el ambiente (paleta, luz, cámara); los personajes, mapas y diseños son propios.
- Di que no iguala un juego comercial con arte hecho a mano. Controles solo de teclado.

### Pueblo, animales y clima

`pueblo/` es un segundo ejemplo HD-2D: pueblo de desierto explorable con casas, pozo, mercado, animales y tormenta. Copia juntos `pueblo/{index.html,pueblo.js,animales.js}`, `sprites/{motor.js,sprite2d5.js}` y `catalogo/estilos.js`. Parte de él para pueblos, aldeas o cualquier escena con fauna o clima.

- **Animales:** `animales.js` genera cuadrúpedos (`cuadrupedo`) y aves (`ave`) con nodos animados y los pasa a sprites; `atlas.unidades` da el tamaño en el mundo y `fuente.pixel` iguala el tamaño de píxel al del héroe. Sus conductas (deambular, seguir, huir, alzar el vuelo) están en `moverBicho`.
- **Clima:** lluvia, salpicaduras, arena, matojos, rayos con destello, telas y palmeras movidas por `fuerza` y sonido sintetizado.
- **Viento con dirección:** un solo valor con signo (`mundo.viento`) mueve lluvia, arena, matojos, palmeras, banderas, telas y faroles hacia el mismo lado. Para el pelo y la ropa, `hoja(quien, -1 | 0 | 1)` de `motor.js` dibuja la hoja con ese viento y `vestir` la cambia en el sprite. Todo objeto suelto nuevo debe leer ese valor; comprueba los dos sentidos, de frente, de espaldas y de perfil.
- **Charcos con reflejo:** un `Reflector` con sombreador propio y máscara de charcos. Los sprites que miran a cámara no se reflejan: cada uno lleva un doble vertical que solo se ve en el pase del reflejo.
- El reflejo pinta la escena dos veces: avisa de que en equipos modestos puede ir lento.

## Enemigos, escenario y objetos

`catalogo/nuevos.js` trae dos ejemplos de cada uno: limo y esqueleto, roble y cabaña, cofre y poción. Cada función devuelve `{escena, clips}` con `THREE.Group`, frente a -Z y pies en y = 0. Úsalos como patrón (`malla`, `nodo`, `clip`) para escribir los nuevos; las animaciones mueven nodos con nombre. Un enemigo lleva como mínimo reposo, atacar y morir.

Para pixel art de cualquiera de ellos (también escenario y objetos) usa `hojaPixel({escena, clips}, calidad)` de `catalogo/estilos.js`.

## Criaturas con esqueleto y efectos (dragones)

`catalogo/dragones.js` es el patrón para cualquier criatura (bestias, monturas, serpientes, jefes): esqueleto de `THREE.Bone`, piel continua con `tubo` a lo largo de columna, cola y patas, membranas de doble cara para alas, piezas rígidas colgadas de cada hueso y animaciones calculadas con `clip` (reposo, caminar, volar, atacar, aliento, daño, morir). Trae tres ejemplos: Brasa (fuego), Escarcha (hielo) y Musgo (bosque). Parte de él y cambia anatomía, medidas, colores y adornos; no entregues los mismos tres.

**Fuego, hielo, veneno o magia visibles:** bocanadas como mallas con `MeshBasicMaterial` y `userData.luz = true`, colgadas del hueso de la boca, con escala 0 salvo durante el ataque y posición y escala animadas por fotograma (así viajan dentro del `.glb`). `userData.luz` hace que el convertidor les respete el color, sin sombras ni contorno.

**Modelos grandes en pixel art:** devuelve `pixel: 2` (cuadros del doble) y `caja` (THREE.Box3 que abarca alas y efectos). Con calidad alta la hoja puede pasar de 4096 px: avísalo.

Revisa los triángulos (las piezas pequeñas necesitan pocos segmentos) y haz láminas de cada animación, con el efecto visto de lado y entero.

## Estilos y calidades

`catalogo/estilos.js` convierte cualquier `{escena, clips}` (también un `.glb` cargado) sin perder animaciones:

- `convertir(fuente, estilo, calidad)`: estilos `realista`, `anime`, `lowpoly`, `voxel`, `retro`, `neon`; calidades `alta`, `media`, `baja`.
- `hojaPixel(fuente, calidad)`: hoja de sprites en 4 direcciones a 96, 64 o 32 px.
- `hojaPixel(fuente, calidad, 8, true)`: **pixel plano**, sin sombreado, con paleta de 20, 14 o 9 colores, líneas donde una parte tapa a otra y contorno de un color. Es para quien pida pixel art plano, 2D clásico o sin sombras; mira la lámina: ojos y dientes deben seguir viéndose.
- `heroes3d.js` convierte los muñecos de `sprites/motor.js` en modelos 3D animados.

Si piden varios estilos o "todos", no modeles cada versión a mano: haz un modelo bueno y conviértelo. Para entregar la galería, copia `catalogo/` y `sprites/motor.js` a la misma carpeta y cambia `CATALOGO` en `index.html` (los `.glb` propios van en `modelos/`).

Límites que hay que decir: "realista" es el modelo original, no una mejora fotorrealista; convertir no añade detalle. Comprueba siempre con una lámina (una fila por modelo, una columna por estilo) y recargando los `.glb` exportados.
