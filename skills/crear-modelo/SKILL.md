---
name: crear-modelo
description: Crea modelos 3D para juegos de navegador con three.js (naves, vehículos, torretas, armas, objetos, robots), haciendo preguntas paso a paso y entregando .glb animado, visor y código de integración. Úsala cuando el usuario escriba /crear-modelo o pida crear un modelo 3D para su juego.
argument-hint: "[idea del modelo]"
---

# Crear modelo 3D paso a paso

Habla en el idioma del usuario. Lo que venga en `$ARGUMENTS` es la idea inicial: no preguntes lo que ya esté dicho.

## 1. Preguntas (una tanda por paso, con AskUserQuestion)

No escribas código antes de terminar. El usuario siempre puede escribir su propia respuesta en "Other".

**Paso 1 — Qué es**
- ¿Un modelo de qué? Nave o avión / Vehículo terrestre / Arma o torreta / Objeto o escenario
- ¿Qué estilo? Realista (chapa, reflejos) / Low-poly / Caricatura / Neón futurista
- ¿Cuántas variantes? 1 / 2 / 3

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
