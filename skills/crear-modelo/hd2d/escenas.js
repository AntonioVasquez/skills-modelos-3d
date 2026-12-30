// Escenarios HD-2D: geometría 3D con texturas pixel art dibujadas por código.
// Cada función devuelve { grupo, cielo, niebla, luces del ambiente, obstaculos, enemigos, actualizar(t) }.
import * as THREE from 'three';

export const PX = 24;                    // píxeles de textura por unidad del mundo
const MITAD = 17;                        // el suelo mide 34 × 34

let semilla = 7;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + azar() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v);
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tono = (paleta, t) => paleta[Math.max(0, Math.min(paleta.length - 1, t * paleta.length | 0))];

// ---------- texturas ----------
function textura(ancho, alto, pintar, repetir = true) {
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const g = c.getContext('2d'), img = g.createImageData(ancho, alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const col = pintar(x, y);
    if (col) img.data.set([...col, 255], (y * ancho + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// piedras irregulares (celdas de Voronoi) con borde oscuro y bisel
function empedrado(x, y, lado, paleta) {
  const gx = Math.floor(x / lado), gy = Math.floor(y / lado);
  let d1 = 1e9, d2 = 1e9, id = 0, px = 0, py = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const cx = (gx + i + 0.15 + hash(gx + i, gy + j) * 0.7) * lado, cy = (gy + j + 0.15 + hash(gy + j, gx + i + 9) * 0.7) * lado;
    const d = Math.hypot(x - cx, y - cy);
    if (d < d1) { d2 = d1; d1 = d; id = hash(gx + i + 3, gy + j + 5); px = x - cx; py = y - cy; } else if (d < d2) d2 = d;
  }
  if (d2 - d1 < 1.3) return paleta[0];
  const luz = 0.3 + id * 0.35 + (-(px + py) / lado) * 0.3 + (ruido(x / 3, y / 3) - 0.5) * 0.45;
  return tono(paleta.slice(1), luz);
}
const P = {
  roca: ['#332a28', '#57483f', '#7a675a', '#988273', '#b6a08c'].map(rgb),
  losa: ['#1c1c24', '#383a46', '#4a4c58', '#5e606c', '#747681'].map(rgb),
  muro: ['#1b1d24', '#33363f', '#484c56', '#5f636c', '#777a80'].map(rgb),
  verde: ['#14261a', '#24401f', '#365a24', '#4f762a', '#719632'].map(rgb),
  tierra: ['#4a2f18', '#7a5024', '#a2702f', '#bf8d40', '#d8aa5a'].map(rgb),
  madera: ['#2a180e', '#4c2c17', '#6d4221', '#8d5b2e', '#aa7640'].map(rgb),
};
const roca = () => textura(96, 96, (x, y) => tono(P.roca.slice(1), ruido(x / 14, y / 7) * 0.65 + ruido(x / 3, y / 3) * 0.35 - (ruido(x / 9, y / 30) < 0.28 ? 0.4 : 0)));
const piedraMuro = () => textura(96, 96, (x, y) => {
  const fila = y / 16 | 0, bx = (x + (fila % 2) * 16) % 32, by = y % 16;
  if (by < 1 || bx < 1) return P.muro[0];
  const g = hash((x + (fila % 2) * 16) / 32 | 0, fila);
  return tono(P.muro.slice(1), 0.25 + g * 0.3 + (by < 3 || bx < 3 ? 0.25 : 0) - (by > 13 ? 0.2 : 0) + (ruido(x / 4, y / 4) - 0.5) * 0.6);
});
const madera = () => textura(48, 48, (x, y) => x % 12 === 0 ? P.madera[0] : tono(P.madera.slice(1), ruido(x / 2, y / 14) * 0.9));

const mat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, ...o });
const luzPropia = (color, fuerza = 2) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: fuerza });

// UV según la posición en el mundo, para que la textura no se estire
function uvMundo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.push(u * PX / 96, v * PX / 96);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function deformar(geo, fuerza) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = v => (hash(v * 7.3, x + y * 3 + z * 5) - 0.5) * 2 * fuerza;
    p.setXYZ(i, x + s(1), y + s(2) * 0.6, z + s(3));
  }
  return geo;
}
function malla(grupo, geo, material, x, y, z) {
  geo.translate(x, y, z);
  const m = new THREE.Mesh(uvMundo(geo), material);
  m.castShadow = m.receiveShadow = true; grupo.add(m); return m;
}
const bloque = (grupo, material, x, z, w, h, d, y = 0) => malla(grupo, new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z);
const peñasco = (grupo, material, x, z, w, h, d, y = 0) => malla(grupo, deformar(new THREE.BoxGeometry(w, h, d, 2, 2, 2), Math.min(w, h, d) * 0.12), material, x, y + h / 2, z);
function estalagmita(grupo, material, x, z, alto, radio, y = 0) {
  const geo = new THREE.CylinderGeometry(radio * 0.08, radio, alto, 7, 5), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (hash(Math.round(p.getY(i) * 9), x) - 0.5) * 0.45; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  malla(grupo, geo, material, x, y + alto / 2, z);
}
function suelo(grupo, pintar) {
  const n = MITAD * 2 * PX, t = textura(n, n, (x, y) => pintar(x, y, x / PX - MITAD, y / PX - MITAD), false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(MITAD * 2, MITAD * 2), mat(t));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; grupo.add(m);
}
function luz(grupo, color, fuerza, x, y, z, alcance = 14) {
  const l = new THREE.PointLight(color, fuerza, alcance, 1.6); l.position.set(x, y, z); grupo.add(l); return l;
}
const nuevoEscenario = () => ({ grupo: new THREE.Group(), obstaculos: [], vivos: [] });
const tapa = (e, x, z, w, d) => e.obstaculos.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

// ---------- cueva ----------
export function cueva() {
  semilla = 11;
  const e = nuevoEscenario(), g = e.grupo, mr = mat(roca(), { flatShading: true }), osc = mat(roca(), { flatShading: true, color: '#8a8580' }), md = mat(madera());
  suelo(g, (x, y, wx, wz) => empedrado(x + ruido(x / 9, y / 9) * 7, y + ruido(y / 9, x / 9) * 7, 26, P.roca));

  // repisa de roca con agujas
  for (let x = -7; x <= 4.6; x += 1.45) {
    const fondo = -6.2 + Math.sin(x * 0.9) * 0.7;
    peñasco(g, mr, x, fondo, 1.6, entre(1.9, 2.5), 2.4); tapa(e, x, fondo, 1.6, 2.4);
  }
  for (let i = 0; i < 26; i++) { const x = entre(-4, 3.5); estalagmita(g, mr, x, entre(-7.1, -5.6), entre(0.8, 2.6) * (1 - Math.abs(x + 1) / 9), entre(0.18, 0.34), 2.1); }
  // grupos de agujas en primer plano y a los lados
  for (const [cx, cz, n, h] of [[-1.5, 5.6, 9, 2], [6.5, 5.2, 8, 1.9], [-8.5, 6.5, 10, 2.2], [8.6, -3.5, 7, 2.4], [-10, -1, 6, 2]]) {
    for (let i = 0; i < n; i++) estalagmita(g, osc, cx + entre(-1.1, 1.1), cz + entre(-0.7, 0.7), entre(0.6, h), entre(0.25, 0.45));
    for (let i = 0; i < 5; i++) peñasco(g, osc, cx + entre(-1.5, 1.5), cz + entre(-0.9, 0.9), entre(0.6, 1.3), entre(0.25, 0.6), entre(0.6, 1.2));
    tapa(e, cx, cz, 2.6, 1.7);
  }
  // paredes
  for (let i = -13; i <= 13; i += 2) {
    peñasco(g, osc, i, -11 + entre(-1, 1), 2.4, entre(2.5, 5.5), 2.5);
    peñasco(g, osc, -13 + entre(-0.8, 0.8), i, 2.4, entre(2, 4.5), 2.4);
    peñasco(g, osc, 13 + entre(-0.8, 0.8), i, 2.4, entre(2, 4.5), 2.4);
  }
  // escalera y cuerda
  for (let i = 0; i < 7; i++) bloque(g, md, 8, 1.2 + i * 0.34, 1.1, 0.09, 0.1, 0.02);
  for (const x of [7.45, 8.55]) bloque(g, md, x, 2.22, 0.12, 0.13, 2.4);
  for (let i = 0; i < 4; i++) bloque(g, md, 5.6 + i * 1.5, -2.2 - i * 0.5, 0.14, 1.1, 0.14);
  for (let i = 0; i < 3; i++) { const c = bloque(g, md, 0, 0, 1.6, 0.05, 0.05); c.geometry.rotateY(0.32); c.geometry.translate(6.35 + i * 1.5, 0.85, -2.45 - i * 0.5); }
  // cofre
  bloque(g, mat(madera(), { color: '#9a7cff' }), -1, -5.2, 1, 0.55, 0.7, 2.5); bloque(g, luzPropia('#e8b030', 1.2), -1, -4.85, 0.18, 0.2, 0.05, 2.8);

  const foco = luz(g, '#ffd2a8', 95, -1, 5, 0.5, 24);
  foco.castShadow = true; foco.shadow.mapSize.set(1024, 1024); foco.shadow.bias = -0.004;
  luz(g, '#ff7a30', 12, 8.5, 2, 3, 9); luz(g, '#5a7aff', 14, -10, 3, -5, 11);
  Object.assign(e, {
    cielo: '#07060a', niebla: [20, 44], ambiente: ['#b4aec4', '#4a3428', 1.25], sol: null, foco,
    particulas: { color: '#ffb060', n: 90, sube: 0.25, tam: 0.07 },
    enemigos: [['limo', -5, 0], ['dragon', 4, 0.5], ['limo', -2, 3]],
    actualizar: t => { foco.intensity = 95 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23) * 1.5; },
  });
  return e;
}

// ---------- ruinas ----------
export function ruinas() {
  semilla = 23;
  const e = nuevoEscenario(), g = e.grupo, mm = mat(piedraMuro()), osc = mat(piedraMuro(), { color: '#77798a' }), verde = luzPropia('#38e8b0', 1.6);
  suelo(g, (x, y) => {
    const L = 48, bx = x % L, by = y % L, cx = x / L | 0, cy = y / L | 0;
    if (ruido(x / 30, y / 30) > 0.58 && Math.abs(ruido(x / 11, y / 11) - 0.5) < 0.012) return P.losa[0];
    if (bx < 2 || by < 2) return P.losa[0];
    const dx = Math.abs(bx - 24), dy = Math.abs(by - 24);
    let t = 0.35 + hash(cx, cy) * 0.25 + (ruido(x / 5, y / 5) - 0.5) * 0.6;
    if ((cx + cy) % 2 === 0) { const d = Math.max(dx, dy); if (d === 17 || d === 9) t -= 0.4; if (d === 16 || d === 8) t += 0.3; }
    else if (Math.min(dx, dy) === 4) t -= 0.35;
    if (bx < 4 || by < 4) t += 0.25;
    return tono(P.losa.slice(1), t);
  });
  const muro = (x0, x1, z, alto = 2.4) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    bloque(g, mm, cx, z, w, alto, 1); bloque(g, mm, cx, z, w + 0.3, 0.3, 1.3, alto); bloque(g, osc, cx, z, w + 0.2, 0.25, 1.2); tapa(e, cx, z, w, 1.1);
    for (let x = x0 + 0.4; x <= x1; x += 2.2) {
      bloque(g, mm, x, z + 0.55, 0.45, alto, 0.35); bloque(g, mm, x, z + 0.55, 0.65, 0.22, 0.55, alto);
      if (x + 1.1 < x1) { bloque(g, osc, x + 1.1, z + 0.5, 0.9, 1.5, 0.06, 0.3); bloque(g, verde, x + 1.1, z + 0.54, 0.12, 0.5, 0.05, 0.9); }
    }
  };
  muro(-11, -1.4, -4.5); muro(1.4, 11, -4.5); muro(-11, -5, -10); muro(-3, 3, -10); muro(5, 11, -10);
  muro(-13, 13, 8.5, 0.8);
  for (const x of [-11, 11]) { bloque(g, mm, x, 2, 1, 2.4, 13); bloque(g, mm, x, 2, 1.3, 0.3, 13.3, 2.4); tapa(e, x, 2, 1.1, 13); }
  // pedestales con cristal
  const cristales = [];
  for (const x of [-1.9, 1.9]) {
    bloque(g, mm, x, -4.4, 0.9, 1.1, 0.9, 2.7);
    const c = malla(g, new THREE.OctahedronGeometry(0.3), luzPropia('#40ffc0', 2.4), 0, 0, 0); c.position.set(x, 4.3, -4.4); cristales.push(c);
    luz(g, '#40e8b0', 9, x, 4, -3.4, 8);
  }
  // espejos y rayo de luz
  for (const [x, z] of [[-6, 0], [5, 0], [5, 5.5]]) {
    bloque(g, mm, x, z, 1.2, 0.5, 1.2); bloque(g, osc, x, z, 0.8, 0.3, 0.8, 0.5); tapa(e, x, z, 1.1, 1.1);
    const esp = malla(g, new THREE.CylinderGeometry(0.45, 0.45, 0.12, 6), luzPropia('#fff0c0', 1.3), 0, 0, 0);
    esp.position.set(x, 1.35, z); esp.rotation.set(Math.PI / 2 - 0.45, 0, 0);
  }
  const rayo = luzPropia('#70c8ff', 3.2);
  for (const [x, z, w, d] of [[-0.5, 0, 11, 0.06], [5, 2.75, 0.06, 5.5]]) { const m = bloque(g, rayo, x, z, w, 0.06, d, 1.3); m.castShadow = false; }
  luz(g, '#60b0ff', 10, -0.5, 1.6, 0.6, 8); luz(g, '#60b0ff', 10, 5, 1.6, 3, 8);
  const antorchas = [-8.5, 8.5].map(x => { bloque(g, osc, x, 6, 0.5, 1, 0.5); bloque(g, luzPropia('#ff8830', 3), x, 6, 0.3, 0.35, 0.3, 1.05); return luz(g, '#ff8a3a', 16, x, 2, 6, 10); });

  Object.assign(e, {
    cielo: '#05060d', niebla: [22, 46], ambiente: ['#a8a4b8', '#3a3030', 1.7], sol: { color: '#c8ccf0', fuerza: 1.5, pos: [-6, 12, 7] },
    particulas: { color: '#80ffd0', n: 70, sube: 0.1, tam: 0.06 },
    enemigos: [['esqueleto', -2, -1.5], ['esqueleto', 3, 2.5], ['limo', 0, -7]],
    actualizar: t => { cristales.forEach((c, i) => { c.rotation.y = t + i * 2; c.position.y = 4.3 + Math.sin(t * 2 + i) * 0.12; }); antorchas.forEach((a, i) => { a.intensity = 16 + Math.sin(t * 11 + i * 5) * 2; }); },
  });
  return e;
}

// ---------- bosque ----------
export function bosque() {
  semilla = 37;
  const e = nuevoEscenario(), g = e.grupo;
  const camino = (wx, wz) => Math.min(
    Math.abs(wx - Math.sin(wz * 0.35) * 2.2), Math.abs(wz - 1 - Math.sin(wx * 0.3) * 1.6) + 0.2,
    Math.abs(Math.hypot(wx + 1, wz + 3.5) - 3.6) + 0.35);
  suelo(g, (x, y, wx, wz) => {
    const d = camino(wx, wz) + (ruido(x / 7, y / 7) - 0.5) * 0.9 + (hash(x, y) - 0.5) * 0.35;
    if (d < 1) return tono(P.tierra.slice(1), ruido(x / 16, y / 16) * 0.55 + hash(x / 2 | 0, y / 2 | 0) * 0.45);
    const t = ruido(x / 28, y / 28) * 0.55 + ruido(x / 5, y / 5) * 0.25 + hash(x, y >> 1) * 0.3 - (d < 1.3 ? 0.3 : 0);
    return hash(x * 3, y * 7) > 0.996 ? [236, 232, 190] : tono(P.verde.slice(1), t);
  });
  // vegetación: planos recortados, instanciados
  const hojas = (ancho, alto, pintar) => textura(ancho, alto, pintar, false);
  const hierba = hojas(32, 32, (x, y) => {
    for (let i = 0; i < 9; i++) {
      const base = 4 + i * 3, punta = base + (hash(i, 1) - 0.5) * 12, altura = 12 + hash(i, 2) * 18, k = (31 - y) / altura;
      if (k >= 0 && k <= 1 && Math.abs(x - (base + (punta - base) * k * k)) < 1.5 * (1 - k) + 0.4) return tono(P.verde.slice(1), k * 0.75 + hash(i, 3) * 0.35);
    }
  });
  const follaje = paleta => hojas(64, 64, (x, y) => {
    const d = Math.hypot(x - 32, y - 32) / 30 + (ruido(x / 5, y / 5) - 0.5) * 0.9;
    if (d > 0.9 || hash(x / 2 | 0, y / 2 | 0) > 0.88) return;
    return tono(paleta, 0.75 - y / 90 + (ruido(x / 3, y / 3) - 0.5) * 0.9);
  });
  const viento = { value: 0 };
  const matPlanta = (map, color = '#ffffff') => {
    const m = new THREE.MeshStandardMaterial({ map, color, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
    m.onBeforeCompile = s => {
      s.uniforms.viento = viento;
      s.vertexShader = 'uniform float viento;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed.x += sin(viento * 1.7 + instanceMatrix[3].x + instanceMatrix[3].z) * 0.08 * uv.y;
        #endif`);
    };
    return m;
  };
  const planos = (w, h, n) => {
    const partes = [];
    for (let i = 0; i < n; i++) { const p = new THREE.PlaneGeometry(w, h); p.translate(0, h / 2, 0); p.rotateY(i * Math.PI / n); partes.push(p); }
    const pos = [], uv = [], idx = [];
    partes.forEach((p, i) => { pos.push(...p.attributes.position.array); uv.push(...p.attributes.uv.array); idx.push(...Array.from(p.index.array, v => v + i * 4)); });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3));   // luz desde arriba
    geo.setIndex(idx); return geo;
  };
  const sembrar = (geo, material, puntos, sombra) => {
    const m = new THREE.InstancedMesh(geo, material, puntos.length), o = new THREE.Object3D();
    puntos.forEach(([x, y, z, s, giro = entre(-0.3, 0.3)], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = giro; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = sombra; m.receiveShadow = true; g.add(m);
  };
  const matas = [];
  while (matas.length < 750) {
    const cx = entre(-14, 14), cz = entre(-12, 10);
    if (camino(cx, cz) < 1.7) continue;
    for (let i = 0; i < 5; i++) { const x = cx + entre(-0.6, 0.6), z = cz + entre(-0.6, 0.6); if (camino(x, z) > 1.3) matas.push([x, 0, z, entre(0.5, 1.15)]); }
  }
  sembrar(planos(0.9, 0.8, 2), matPlanta(hierba), matas, false);
  // flores
  const flor = hojas(16, 16, (x, y) => [[4, 6], [11, 4], [8, 10]].some(([a, b]) => Math.hypot(x - a, y - b) < 2.2) ? [240, 236, 200] : (Math.abs(x - 8) < 1 && y > 9 ? [70, 110, 40] : null));
  sembrar(planos(0.55, 0.55, 2), matPlanta(flor), Array.from({ length: 90 }, () => [entre(-12, 12), 0, entre(-10, 9), entre(0.6, 1)]).filter(p => camino(p[0], p[2]) > 1.3), false);
  // árboles: tronco y copa de recortes
  const tronco = mat(madera()), pino = follaje(P.verde), dorado = follaje(['#5a4012', '#8a6a18', '#b89422', '#dcc038', '#f4e46a'].map(rgb));
  const copaPino = [], copaOro = [];
  const arbol = (x, z, s, oro) => {
    malla(g, new THREE.CylinderGeometry(0.14 * s, 0.28 * s, 2.2 * s, 7), tronco, x, 1.1 * s, z); tapa(e, x, z, 0.8 * s, 0.8 * s);
    if (oro) for (let i = 0; i < 34; i++) { const a = entre(0, 6.28), r = entre(0, 1.3) * s; copaOro.push([x + Math.cos(a) * r, (1.5 + entre(0, 1.8)) * s, z + Math.sin(a) * r, s * entre(0.6, 0.95), entre(0, 3.1)]); }
    else for (let n = 0; n < 6; n++) for (let i = 0; i < 7 - n; i++) { const a = i / (7 - n) * 6.28 + n, r = (1.15 - n * 0.19) * s; copaPino.push([x + Math.cos(a) * r, (0.7 + n * 0.55) * s, z + Math.sin(a) * r, s * (0.95 - n * 0.09), entre(0, 3.1)]); }
  };
  arbol(-6.5, -0.5, 1.25); arbol(-4.3, -1.8, 0.95); arbol(5.2, -0.8, 1.3, true); arbol(8, 5, 1, true); arbol(-9, 4, 1.2);
  for (let x = -14; x <= 14; x += 2.1) arbol(x + entre(-0.6, 0.6), -11 + entre(-1.2, 1), entre(1, 1.6), azar() < 0.2);
  for (let z = -8; z <= 9; z += 2.4) { arbol(-13 + entre(-0.6, 0.6), z, entre(1, 1.4)); arbol(13 + entre(-0.6, 0.6), z, entre(1, 1.4), azar() < 0.3); }
  sembrar(planos(1.4, 1.2, 3), matPlanta(pino), copaPino, true);
  sembrar(planos(1.25, 1.1, 3), matPlanta(dorado), copaOro, true);
  // repisa de tierra con valla
  const tierra = mat(roca(), { color: '#d0a060', flatShading: true }), tabla = mat(madera());
  for (let x = 6; x <= 12; x += 1.5) { peñasco(g, tierra, x, -6, 1.7, entre(1, 1.3), 2.6); tapa(e, x, -6, 1.6, 2.6); }
  const valla = (x0, x1, z, y) => { for (let x = x0; x <= x1; x += 1.1) bloque(g, tabla, x, z, 0.16, 0.8, 0.16, y); for (const h of [0.35, 0.65]) bloque(g, tabla, (x0 + x1) / 2, z, x1 - x0, 0.08, 0.06, y + h); };
  valla(5.8, 12.4, -5, 1.15); valla(-11, -6.5, -5.5, 0); tapa(e, -8.75, -5.5, 4.6, 0.3);

  Object.assign(e, {
    cielo: '#8fb8d8', niebla: [24, 46], ambiente: ['#bcd8ff', '#4a3a18', 1.15], sol: { color: '#ffd38a', fuerza: 2.7, pos: [-9, 11, 4] },
    particulas: { color: '#fff2a0', n: 80, sube: 0.12, tam: 0.07 },
    enemigos: [['limo', 4, -3], ['limo', -4, 3.5], ['esqueleto', 2, 4.5]],
    actualizar: t => { viento.value = t; },
  });
  return e;
}

export const ESCENARIOS = { cueva: { nombre: 'Cueva', crear: cueva }, ruinas: { nombre: 'Ruinas', crear: ruinas }, bosque: { nombre: 'Bosque', crear: bosque } };
