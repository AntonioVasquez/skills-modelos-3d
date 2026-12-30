# Skills de Claude Code para modelos 3D

Seis comandos para crear modelos 3D y personajes pixel art 2.5D para juegos de navegador con three.js, con animaciones, exportación a `.glb` y hojas de sprites. También monta mundos HD-2D: sprites pixel art en escenarios 3D.

| Comando | Para qué sirve |
|---|---|
| `/crear-modelo` | Pregunta paso a paso y construye el modelo |
| `/mejorar-modelo` | Más realismo y detalle sin romper animaciones |
| `/animar-modelo` | Añade o ajusta movimientos |
| `/variante-modelo` | Otros colores, armamento o versión enemiga |
| `/revisar-modelo` | Control de peso, triángulos, escala y fallos |
| `/exportar-modelo` | Exporta el `.glb` y lo integra en un juego |

## Ejemplos

Tres naves originales hechas con estas skills, con sus animaciones: disparo, tonel, dash y giro.

### Cernícalo

Alas en flecha invertida y un motor central.

![Cernícalo](docs/cernicalo.png)

![Cernícalo en movimiento](docs/cernicalo.gif)

### Mantarraya

Ala volante con dos motores.

![Mantarraya](docs/mantarraya.png)

![Mantarraya en movimiento](docs/mantarraya.gif)

### Pez Martillo

Morro en T y dos góndolas laterales.

![Pez Martillo](docs/martillo.png)

![Pez Martillo en movimiento](docs/martillo.gif)

## Personajes pixel art 2.5D

`/crear-modelo` también crea personajes: hojas de sprites de 64x64 en 4 direcciones (reposo, caminar, correr, saltar, atacar, daño, caer, cargar poder y aura), con una demo jugable y la clase `Sprite25D` para three.js. La plantilla está en `skills/crear-modelo/sprites/`.

![Guerrero, maga y arquero en cuatro direcciones](docs/sprites.png)

![Carga de poder con aura](docs/carga-de-poder.gif)

## Modelos incluidos

Son **ejemplos** de lo que se ha creado con los comandos, no un catálogo cerrado: con `/crear-modelo` describes lo que quieras y se construye a medida.

| Carpeta | Contenido |
|---|---|
| [`modelos/naves`](modelos/naves) | Cernícalo, Mantarraya y Pez Martillo en `.glb`, con su visor |
| [`modelos/gatos`](modelos/gatos) | Mandarina, Carbón y Nube en `.glb`, con su visor |
| [`modelos/hd2d`](modelos/hd2d) | Demo jugable HD-2D: sprites pixel art en escenarios 3D (cueva, ruinas y bosque). Sírvela con un servidor local, por ejemplo `python -m http.server` |
| [`modelos/pueblo`](modelos/pueblo) | Arenalba: pueblo de desierto HD-2D con pozo, mercado, animales, tormenta, viento con dirección y reflejos en los charcos. Sírvelo con un servidor local |
| [`modelos/dragones`](modelos/dragones) | Brasa (fuego), Escarcha (hielo) y Musgo (bosque) en `.glb`, con vuelo y aliento visible |
| [`modelos/heroes-pixel`](modelos/heroes-pixel) | Guerrero, maga y arquero: hojas PNG + JSON, demo 2.5D y `Sprite25D` |

Los visores cargan three.js de internet y necesitan un servidor local; desde la carpeta que quieras ver:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

## Estilos y calidades

El catálogo (`modelos/catalogo`) muestra 18 modelos, entre ellos tres dragones, enemigos (limo, esqueleto), escenario (roble, cabaña) y objetos (cofre, poción), en realista, anime, low-poly, vóxel, retro 32 bits, neón, pixel art y pixel plano, con calidad alta, media y baja. Exporta `.glb` animados y hojas de sprites.

Columnas: realista, anime, low-poly, vóxel, retro y neón.

![Héroes, gatos, naves, enemigos, escenario y objetos en seis estilos 3D](docs/estilos.png)

## Instalación

Copia las carpetas de `skills/` en `~/.claude/skills/` y abre una sesión nueva. Cópialas todas: las demás usan la plantilla de `crear-modelo`.

PowerShell:

```powershell
Copy-Item -Recurse skills/* "$HOME/.claude/skills/"
```

La plantilla (`skills/crear-modelo/plantilla-visor.html`) incluye tres naves originales de ejemplo: Cernícalo, Mantarraya y Pez Martillo.
