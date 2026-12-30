// node generar.mjs               -> escribe <personaje>.png y <personaje>.json
// node generar.mjs muestra DIR   -> además escribe láminas ampliadas para revisar
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PERSONAJES, ANIMACIONES, DIRECCIONES, LADO, dibujar, hoja } from './motor.js';

function png(ancho, alto, datos) {
  const trozo = (tipo, d) => {
    const b = Buffer.concat([Buffer.from(tipo), d]), n = Buffer.alloc(4), c = Buffer.alloc(4);
    n.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b));
    return Buffer.concat([n, b, c]);
  };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(ancho, 0); ih.writeUInt32BE(alto, 4); ih[8] = 8; ih[9] = 6;
  const crudo = Buffer.alloc((ancho * 4 + 1) * alto);
  for (let y = 0; y < alto; y++) Buffer.from(datos.buffer, y * ancho * 4, ancho * 4).copy(crudo, y * (ancho * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ih), trozo('IDAT', deflateSync(crudo)), trozo('IEND', Buffer.alloc(0))]);
}

// lámina: filas de cuadros [quien, anim, dir, i] ampliados sobre fondo oscuro
function lamina(ruta, filas, escala = 5) {
  const cols = Math.max(...filas.map(f => f.length)), W = cols * LADO * escala, H = filas.length * LADO * escala;
  const d = new Uint8ClampedArray(W * H * 4);
  for (let k = 0; k < d.length; k += 4) d.set([46, 52, 72, 255], k);
  filas.forEach((f, fy) => f.forEach((c, fx) => {
    const img = dibujar(...c);
    for (let y = 0; y < LADO * escala; y++) for (let x = 0; x < LADO * escala; x++) {
      const s = (Math.floor(y / escala) * LADO + Math.floor(x / escala)) * 4, a = img[s + 3] / 255;
      const o = ((fy * LADO * escala + y) * W + fx * LADO * escala + x) * 4;
      for (let j = 0; j < 3; j++) d[o + j] = img[s + j] * a + d[o + j] * (1 - a);
    }
  }));
  writeFileSync(ruta, png(W, H, d));
}

const aqui = dirname(fileURLToPath(import.meta.url));
const quienes = Object.keys(PERSONAJES);
if (process.argv[2] === 'muestra') {
  const dir = process.argv[3]; mkdirSync(dir, { recursive: true });
  lamina(join(dir, 'vistas.png'), quienes.map(q => DIRECCIONES.map(d => [q, 'reposo', d, 0])), 7);
  for (const q of quienes) {
    lamina(join(dir, `${q}-abajo.png`), Object.keys(ANIMACIONES).map(a => [...Array(ANIMACIONES[a].cuadros).keys()].map(i => [q, a, 'abajo', i])), 3);
    lamina(join(dir, `${q}-lado.png`), Object.keys(ANIMACIONES).map(a => [...Array(ANIMACIONES[a].cuadros).keys()].map(i => [q, a, 'derecha', i])), 3);
  }
  lamina(join(dir, 'carga.png'), quienes.map(q => [0, 4, 6, 7, 9].map(i => [q, 'cargar', 'abajo', i])), 6);
} else {
  for (const q of quienes) {
    const h = hoja(q);
    writeFileSync(join(aqui, `${q}.png`), png(h.ancho, h.alto, h.datos));
    writeFileSync(join(aqui, `${q}.json`), JSON.stringify(h.atlas, null, 1));
    console.log(q, `${h.ancho}x${h.alto}`);
  }
}
