# Skills de Claude Code para modelos 3D

Seis comandos para crear modelos 3D para juegos de navegador con three.js, con animaciones y exportación a `.glb`.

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

## Instalación

Copia las carpetas de `skills/` en `~/.claude/skills/` y abre una sesión nueva. Cópialas todas: las demás usan la plantilla de `crear-modelo`.

PowerShell:

```powershell
Copy-Item -Recurse skills/* "$HOME/.claude/skills/"
```

La plantilla (`skills/crear-modelo/plantilla-visor.html`) incluye tres naves originales de ejemplo: Cernícalo, Mantarraya y Pez Martillo.
