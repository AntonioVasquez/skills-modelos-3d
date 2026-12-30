// Arenalba: pueblo de desierto. Geometría 3D con texturas pixel art dibujadas por código.
import * as THREE from 'three';

export const PX = 24, MITAD = 20;
let semilla = 5;
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + azar() * (b - a);
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const ruido = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v);
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const paleta = (...c) => c.map(rgb);
const tono = (p, t) => p[Math.max(0, Math.min(p.length - 1, t * p.length | 0))];

export function textura(ancho, alto, pintar, repetir = true) {
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const g = c.getContext('2d'), img = g.createImageData(ancho, alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) { const col = pintar(x, y); if (col) img.data.set([...col, 255], (y * ancho + x) * 4); }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const ARENA = paleta('#6e4a2c', '#8f6438', '#ad7e46', '#c49456', '#d6aa68');
const LOSA = paleta('#4a3428', '#7a5a42', '#957058', '#ad876a');
const ADOBE = paleta('#8a5030', '#b0703f', '#c4854c', '#d69a5c', '#e4ae70');
const MADERA = paleta('#2a180e', '#4c2c17', '#6d4221', '#8d5b2e');
const PIEDRA = paleta('#3a302c', '#6a5c50', '#847464', '#9e8e7a', '#b8a892');

const adobe = () => textura(96, 96, (x, y) => tono(ADOBE, 0.55 + (ruido(x / 18, y / 18) - 0.5) * 0.55 + (ruido(x / 3, y / 3) - 0.5) * 0.35 - (ruido(x / 7, y / 40) < 0.2 ? 0.25 : 0) - (ruido(x / 9, y / 9) > 0.78 && y % 12 < 1 ? 0.5 : 0)));
const piedra = () => textura(96, 96, (x, y) => {
  const fila = y / 12 | 0, dx = x + (fila % 2) * 12, bx = dx % 24;
  if (y % 12 < 1 || bx < 1) return PIEDRA[0];
  return tono(PIEDRA.slice(1), 0.25 + hash(dx / 24 | 0, fila) * 0.45 + (y % 12 < 3 ? 0.25 : 0) + (ruido(x / 3, y / 3) - 0.5) * 0.55);
});
const madera = () => textura(48, 48, (x, y) => x % 12 === 0 ? MADERA[0] : tono(MADERA.slice(1), ruido(x / 2, y / 14) * 0.95));
const tela = (a, b) => textura(96, 96, (x, y) => { const c = rgb((x / 16 | 0) % 2 ? a : b), k = 0.82 + ruido(x / 2, y / 2) * 0.3; return c.map(v => Math.min(255, v * k | 0)); });

export const mat = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, ...o });
export const liso = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
export const brillo = (color, f = 2) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: color, emissiveIntensity: f });

function uvMundo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv.push(u * PX / 96, v * PX / 96);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function pueblo() {
  semilla = 5;
  const grupo = new THREE.Group(), obstaculos = [], viento = { value: 1 }, faroles = [], vivos = [];
  const malla = (geo, m, x, y, z, padre = grupo) => {
    geo.translate(x, y, z); const o = new THREE.Mesh(uvMundo(geo), m); o.castShadow = o.receiveShadow = true; padre.add(o); return o;
  };
  const bloque = (m, x, z, w, h, d, y = 0, padre) => malla(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, padre);
  const cil = (m, x, z, r1, r2, h, y = 0, n = 10, padre) => malla(new THREE.CylinderGeometry(r2, r1, h, n), m, x, y + h / 2, z, padre);
  const tapa = (x, z, w, d) => obstaculos.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });

  const mAdobe = mat(adobe()), mAdobe2 = mat(adobe(), { color: '#e8b0a0' }), mAdobe3 = mat(adobe(), { color: '#fff0d8' }), mPiedra = mat(piedra()), mMadera = mat(madera()), mTrapo = mat(tela('#b83a30', '#e8d4a8'), { side: THREE.DoubleSide }), mTrapo2 = mat(tela('#2a6a8a', '#d8c898'), { side: THREE.DoubleSide });

  // ---------- suelo: arena con plaza de losas y caminos ----------
  const n = MITAD * 2 * PX;
  const suelo = textura(n, n, (x, y) => {
    const wx = x / PX - MITAD, wz = y / PX - MITAD;
    const plaza = Math.hypot(wx * 0.85, wz + 0.5) - 4.6 + (ruido(x / 20, y / 20) - 0.5) * 2;
    if (plaza < 0 || Math.abs(wz - 2 - Math.sin(wx * 0.35)) < 1 + (ruido(x / 9, y / 9) - 0.5)) {
      const L = 22, fila = y / L | 0, dx = x + (fila % 2) * 11 + (ruido(x / 8, y / 8) * 5 | 0), by = (y + (ruido(y / 8, x / 8) * 5 | 0)) % L;
      if (dx % L < 2 || by < 2) return hash(x, y) > 0.5 ? LOSA[0] : ARENA[1];
      return tono(LOSA.slice(1), hash(dx / L | 0, fila) * 0.6 + (ruido(x / 4, y / 4) - 0.3) * 0.6);
    }
    return tono(ARENA, 0.5 + (ruido(x / 40, y / 40) - 0.5) * 0.6 + Math.sin((wz + ruido(x / 60, y / 60) * 4) * 5) * 0.09 + (hash(x, y) - 0.5) * 0.28);
  }, false);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(MITAD * 2, MITAD * 2), mat(suelo, { color: '#c9b8b0', roughness: 0.55 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; grupo.add(piso);

  // charcos: máscara para el reflejo (más grandes en la plaza y los caminos)
  const charcos = textura(256, 256, (x, y) => {
    const wx = x / 256 * 40 - 20, wz = y / 256 * 40 - 20;
    const v = ruido(wx / 2.1 + 3, wz / 1.5 + 8) * 0.75 + ruido(wx * 1.4, wz * 1.4) * 0.25;
    const t = Math.max(0, Math.min(1, (v - 0.56) / 0.11));
    return [t * 255 | 0, 0, 0];
  }, false);
  charcos.colorSpace = THREE.NoColorSpace; charcos.magFilter = charcos.minFilter = THREE.LinearFilter; charcos.generateMipmaps = false;

  // ---------- casas de adobe ----------
  const ventana = (x, y, z) => {
    bloque(mMadera, x, z, 0.75, 0.85, 0.1, y - 0.07);
    bloque(brillo('#ffb050', 1.7), x, z + 0.04, 0.6, 0.68, 0.06, y);
    bloque(mMadera, x, z + 0.08, 0.07, 0.68, 0.04, y); bloque(mMadera, x, z + 0.08, 0.6, 0.07, 0.04, y + 0.32);
  };
  const casa = (x, z, w, h, d, m, { cupula, puerta = 0, toldo } = {}) => {
    bloque(m, x, z, w, h, d); tapa(x, z, w + 0.1, d + 0.1);
    bloque(m, x, z, w + 0.25, 0.18, d + 0.25, h);
    for (const [bx, bz, bw, bd] of [[0, d / 2, w, 0.2], [0, -d / 2, w, 0.2], [-w / 2, 0, 0.2, d], [w / 2, 0, 0.2, d]]) bloque(m, x + bx, z + bz, bw, 0.4, bd, h + 0.15);
    for (let i = -w / 2 + 0.2; i <= w / 2 - 0.1; i += 0.55) bloque(m, x + i, z + d / 2, 0.24, 0.2, 0.22, h + 0.55);
    for (let i = -w / 2 + 0.4; i < w / 2; i += 0.8) { const v = cil(mMadera, 0, 0, 0.09, 0.09, 0.5); v.geometry.rotateX(Math.PI / 2); v.geometry.translate(x + i, h - 0.35, z + d / 2 + 0.2); }
    const fz = z + d / 2 + 0.03;
    bloque(mMadera, x + puerta, fz, 0.95, 1.55, 0.1); bloque(liso('#20100a'), x + puerta, fz + 0.05, 0.75, 1.42, 0.04);
    bloque(m, x + puerta, fz + 0.03, 1.2, 0.18, 0.18, 1.55);
    for (const dx of [-w / 2 + 0.75, w / 2 - 0.75]) if (Math.abs(dx - puerta) > 0.9) ventana(x + dx, 1.0, fz);
    if (h > 2.9) for (const dx of [-w / 4, w / 4]) ventana(x + dx, 2.15, fz);
    if (cupula) { malla(new THREE.SphereGeometry(Math.min(w, d) * 0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, x, h + 0.18, z); cil(mMadera, x, z, 0.05, 0.02, 0.5, h + 0.15 + Math.min(w, d) * 0.32); }
    if (toldo) trapo(x + puerta, 1.95, fz + 0.45, 1.7, 0.9, mTrapo2, 0.35);
  };
  // tela que se agita con el viento: cuelga del borde trasero
  function trapo(x, y, z, w, d, m, caida) {
    const geo = new THREE.PlaneGeometry(w, d, 14, 8); geo.rotateX(-Math.PI / 2 + caida);
    const base = geo.attributes.position.array.slice(), o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; grupo.add(o);
    vivos.push(t => {
      const p = geo.attributes.position;
      const v = viento.value, a = Math.abs(v), cuelga = caida > 1;
      for (let i = 0; i < p.count; i++) {
        const bx = base[i * 3], bz = base[i * 3 + 2], k = (bz + d / 2) / d;
        p.setX(i, bx + v * k * (cuelga ? 0.5 : 0.16));
        p.setY(i, base[i * 3 + 1] + (cuelga ? a * k * k * 0.3 : 0) + (Math.sin(t * 7 - bx * 4 * Math.sign(v) + bz * 2) * 0.09 + Math.sin(t * 11 + bx * 5) * 0.035) * k * (0.2 + a));
      }
      p.needsUpdate = true; geo.computeVertexNormals();
    });
    return o;
  }
  casa(-9.5, -6.5, 4.2, 2.7, 3, mAdobe, { puerta: -0.4, toldo: true });
  casa(-4.3, -8, 4, 3.4, 3, mAdobe3, { cupula: true });
  casa(1.4, -9, 4.6, 2.6, 2.8, mAdobe2, { puerta: 0.8 });
  casa(7.3, -7.4, 4.4, 3.2, 3.2, mAdobe, { cupula: true, puerta: -0.6 });
  casa(12.6, -4.6, 3.6, 2.5, 3.4, mAdobe3, { puerta: 0.3, toldo: true });
  casa(-13.2, -0.5, 3.4, 2.4, 3.8, mAdobe2);
  casa(13.5, 2.8, 3.2, 2.2, 3, mAdobe2);
  for (let x = -18; x <= 18; x += 4.5) casa(x + entre(-0.6, 0.6), -14.5 + entre(-1, 1), entre(3, 4.2), entre(2.4, 4.4), 3, [mAdobe, mAdobe2, mAdobe3][Math.abs(x * 2 | 0) % 3], { cupula: azar() < 0.3 });

  // ---------- pozo ----------
  {
    const x = -2.2, z = -1.2;
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const b = bloque(mPiedra, 0, 0, 0.42, 0.85, 0.32); b.geometry.rotateY(-a + Math.PI / 2); b.geometry.translate(x + Math.cos(a) * 1.02, 0, z + Math.sin(a) * 1.02); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const b = bloque(mPiedra, 0, 0, 0.46, 0.14, 0.44, 0.85); b.geometry.rotateY(-a + Math.PI / 2); b.geometry.translate(x + Math.cos(a) * 1.04, 0, z + Math.sin(a) * 1.04); }
    const agua = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), liso('#1a4a68', { roughness: 0.1, metalness: 0.5 })); agua.rotation.x = -Math.PI / 2; agua.position.set(x, 0.62, z); grupo.add(agua);
    for (const l of [-1, 1]) bloque(mMadera, x + l * 1.05, z, 0.18, 2.5, 0.18);
    bloque(mMadera, x, z, 2.35, 0.14, 0.14, 2.2);
    for (const l of [-1, 1]) { const t = bloque(mMadera, 0, 0, 2.6, 0.09, 0.85); t.geometry.rotateX(l * 0.55); t.geometry.translate(x, 2.66, z + l * 0.33); }
    const cubo = new THREE.Group(); cubo.position.set(x + 0.15, 2.2, z); grupo.add(cubo);
    cil(liso('#c8a86a'), 0, 0, 0.02, 0.02, 0.95, -0.95, 6, cubo); cil(mMadera, 0, 0, 0.17, 0.22, 0.34, -1.25, 10, cubo);
    vivos.push(t => { const v = viento.value; cubo.rotation.z = v * 0.3 + Math.sin(t * 2.1) * 0.1 * Math.abs(v); cubo.rotation.x = Math.sin(t * 1.5) * 0.06 * v; });
    tapa(x, z, 2.3, 2.1);
  }

  // ---------- farol ----------
  const farol = (x, y, z, poste = true) => {
    if (poste) { cil(mMadera, x, z, 0.09, 0.06, y + 0.3); bloque(mMadera, x + 0.22, z, 0.5, 0.07, 0.07, y + 0.22); tapa(x, z, 0.3, 0.3); }
    const c = new THREE.Group(); c.position.set(poste ? x + 0.42 : x, y + 0.22, z); grupo.add(c);
    bloque(brillo('#ffb54a', 3.2), 0, 0, 0.22, 0.3, 0.22, -0.42, c); bloque(liso('#241408'), 0, 0, 0.3, 0.07, 0.3, -0.12, c); bloque(liso('#241408'), 0, 0, 0.26, 0.06, 0.26, -0.48, c);
    const l = new THREE.PointLight('#ff9a3a', 9, 7.5, 1.6); l.position.y = -0.3; c.add(l); faroles.push(l);
    vivos.push(t => { const v = viento.value; c.rotation.z = v * 0.42 + Math.sin(t * 2.6 + x) * 0.12 * Math.abs(v); });
  };

  // ---------- puesto de mercado ----------
  {
    const x = 4, z = -1.6;
    for (const [px, pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.8], [1.6, 0.8]]) cil(mMadera, x + px, z + pz, 0.08, 0.07, pz < 0 ? 2.55 : 2.1);
    trapo(x, 2.38, z - 0.02, 3.7, 2.1, mTrapo, 0.25);
    const banderines = [];
    for (let i = -1.7; i < 1.75; i += 0.34) { const f = malla(new THREE.ConeGeometry(0.15, 0.3, 4), mTrapo, 0, 0, 0); f.geometry.rotateX(Math.PI); f.geometry.translate(0, -0.15, 0); f.position.set(x + i, 2.13, z + 1.02); banderines.push(f); }
    vivos.push(t => banderines.forEach((f, i) => { f.rotation.z = viento.value * 0.8 + Math.sin(t * 12 + i) * 0.16 * Math.abs(viento.value); }));
    bloque(mMadera, x, z + 0.45, 3.1, 0.75, 0.75); bloque(mMadera, x, z + 0.45, 3.3, 0.1, 0.95, 0.75); tapa(x, z + 0.1, 3.5, 2);
    const fruta = (fx, color) => { for (let i = 0; i < 14; i++) malla(new THREE.SphereGeometry(0.11, 8, 6), liso(color, { roughness: 0.4 }), x + fx + entre(-0.26, 0.26), 0.94 + (i > 9 ? 0.13 : 0), z + 0.45 + entre(-0.24, 0.24) * (i > 9 ? 0.4 : 1)); bloque(mMadera, x + fx, z + 0.82, 0.7, 0.14, 0.05, 0.85); };
    fruta(-1.05, '#e8682a'); fruta(-0.25, '#c82a3a'); fruta(0.55, '#8ab82e'); fruta(1.25, '#e8c030');
    for (const dx of [-2.3, 2.25]) { bloque(mMadera, x + dx, z + 0.3, 0.7, 0.62, 0.7); bloque(mMadera, x + dx + 0.1, z + 0.25, 0.5, 0.45, 0.5, 0.62); tapa(x + dx, z + 0.3, 0.75, 0.75); }
    farol(x + 1.45, 1.55, z + 0.95, false);
  }
  // vasijas
  const vasija = (x, z, s, c) => {
    const pts = [[0, 0], [0.2, 0], [0.34, 0.22], [0.36, 0.42], [0.22, 0.62], [0.13, 0.68], [0.2, 0.8]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    malla(new THREE.LatheGeometry(pts, 12), liso(c, { side: THREE.DoubleSide, roughness: 0.45 }), x, 0, z); tapa(x, z, 0.5 * s, 0.5 * s);
  };
  vasija(6.9, -0.6, 1.15, '#a8502c'); vasija(7.45, -1.1, 0.85, '#c8783c'); vasija(-7.3, -4.4, 1.2, '#a8502c'); vasija(-6.7, -4.6, 0.8, '#3a7080'); vasija(10.4, -2.4, 1, '#c8783c'); vasija(-11.2, 2.3, 1.1, '#a8502c');

  farol(-6, 1.9, -3.2); farol(8.8, 1.9, 0.8); farol(-7.5, 1.9, 4.6); farol(1.2, 1.9, -5.6); farol(3.6, 1.9, 5.8);

  // ---------- banderas: señalan hacia dónde sopla ----------
  const bandera = (x, z, color) => {
    cil(mMadera, x, z, 0.08, 0.05, 3.4); tapa(x, z, 0.3, 0.3);
    const geo = new THREE.PlaneGeometry(1.4, 0.7, 14, 4); geo.translate(0.7, 0, 0);
    const base = geo.attributes.position.array.slice(), o = new THREE.Mesh(geo, liso(color, { side: THREE.DoubleSide }));
    o.position.set(x, 3, z); o.castShadow = true; grupo.add(o);
    vivos.push(t => {
      const p = geo.attributes.position, v = viento.value, a = Math.abs(v);
      for (let i = 0; i < p.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1], k = bx / 1.4;
        p.setXYZ(i, bx * Math.sign(v || 1) * (0.25 + 0.75 * a), by - (1 - a) * bx * 0.9, Math.sin(t * 9 - bx * 5) * 0.16 * k * (0.15 + a));
      }
      p.needsUpdate = true; geo.computeVertexNormals();
    });
  };
  bandera(-3.9, 1.1, '#d8402e'); bandera(7.7, 2.3, '#2a86a8');

  // ---------- palmeras y cactus ----------
  const hoja = textura(64, 24, (x, y) => {
    const m = 12 + Math.sin(x / 63 * Math.PI) * -1.5, ancho = Math.sin(Math.min(1, x / 60) * Math.PI) * 11;
    if (Math.abs(y - m) < 1) return [120, 130, 50];
    if (Math.abs(y - m) < ancho && (x + Math.abs(y - m) * 1.4 | 0) % 5 > 1) return tono(paleta('#1e3a1c', '#2e5424', '#46702c', '#64903a'), ruido(x / 6, y / 4));
  }, false);
  const mHoja = new THREE.MeshStandardMaterial({ map: hoja, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 });
  const palmera = (x, z, h) => {
    const arbol = new THREE.Group(); arbol.position.set(x, 0, z); grupo.add(arbol);
    for (let i = 0; i < 9; i++) { const k = i / 9; cil(mMadera, k * k * 0.6, 0, 0.24 - k * 0.09, 0.2 - k * 0.09, h / 9 + 0.04, i * h / 9, 8, arbol); }
    const copa = new THREE.Group(); copa.position.set(0.6, h, 0); arbol.add(copa);
    const ramas = [];
    for (let i = 0; i < 9; i++) {
      const geo = new THREE.PlaneGeometry(2.6, 0.95, 10, 1); geo.translate(1.3, 0, 0); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, p.getX(j) * 0.42 - p.getX(j) ** 2 * 0.24);
      geo.computeVertexNormals();
      const o = new THREE.Mesh(geo, mHoja); o.rotation.y = i / 9 * Math.PI * 2 + entre(-0.2, 0.2); o.castShadow = true; copa.add(o); ramas.push([o, o.rotation.y]);
    }
    for (let i = 0; i < 3; i++) malla(new THREE.SphereGeometry(0.14, 8, 6), liso('#6a4020'), Math.cos(i * 2.1) * 0.2, -0.2, Math.sin(i * 2.1) * 0.2, copa);
    vivos.push(t => {
      const v = viento.value, a = Math.abs(v);
      arbol.rotation.z = -v * 0.09 + Math.sin(t * 1.9 + x) * 0.015 * a;
      copa.rotation.z = -v * 0.22 + Math.sin(t * 2.3 + x) * 0.08 * a; copa.rotation.x = Math.sin(t * 1.7 + z) * 0.06 * a;
      // las hojas se peinan hacia sotavento
      for (const [o, base] of ramas) { const destino = v >= 0 ? 0 : Math.PI, giro = Math.atan2(Math.sin(destino - base), Math.cos(destino - base)); o.rotation.y = base + giro * a * 0.55 + Math.sin(t * 6 + base * 3) * 0.05 * a; }
    });
    tapa(x, z, 0.6, 0.6);
  };
  palmera(-8.6, -2.4, 3.6); palmera(10.2, -0.2, 3.9); palmera(-11.5, 5.5, 3.2); palmera(11.8, 6.6, 3.4); palmera(-1, -6.2, 3); palmera(-16, -8, 4.2); palmera(16.5, -7, 4);
  const mCactus = liso('#3e7038');
  const cactus = (x, z, s) => {
    cil(mCactus, x, z, 0.2 * s, 0.18 * s, 1.4 * s); malla(new THREE.SphereGeometry(0.18 * s, 10, 6), mCactus, x, 1.4 * s, z);
    for (const l of [-1, 1]) { const y = (l > 0 ? 0.75 : 0.5) * s; bloque(mCactus, x + l * 0.28 * s, z, 0.4 * s, 0.17 * s, 0.17 * s, y); cil(mCactus, x + l * 0.45 * s, z, 0.1 * s, 0.09 * s, 0.55 * s, y); }
    tapa(x, z, 0.5 * s, 0.4 * s);
  };
  cactus(-14, 4, 1.3); cactus(15, -1, 1.1); cactus(9.5, 7.5, 0.8); cactus(-9.8, 7.6, 1);
  // piedras sueltas y vallas
  for (let i = 0; i < 70; i++) { const x = entre(-17, 17), z = entre(-6, 11); if (Math.hypot(x, z) < 6) continue; const r = entre(0.06, 0.2); malla(new THREE.DodecahedronGeometry(r, 0), mPiedra, x, r * 0.5, z); }
  const valla = (x0, x1, z) => { for (let x = x0; x <= x1; x += 0.9) bloque(mMadera, x, z, 0.13, 0.85, 0.13); for (const y of [0.35, 0.65]) bloque(mMadera, (x0 + x1) / 2, z, x1 - x0, 0.07, 0.05, y); tapa((x0 + x1) / 2, z, x1 - x0, 0.25); };
  valla(-12, -8.4, 3.4); valla(6.6, 10.2, 3.9);
  // ropa tendida
  bloque(liso('#c8a86a'), -10.9, -3.6, 3.4, 0.03, 0.03, 2.25);
  for (const x of [-12.6, -9.2]) cil(mMadera, x, -3.6, 0.07, 0.06, 2.35);
  [[-11.8, mTrapo], [-10.9, mTrapo2], [-10, mTrapo]].forEach(([x, m]) => trapo(x, 1.85, -3.6, 0.65, 0.8, m, Math.PI / 2 - 0.15));

  return { grupo, obstaculos, charcos, faroles, viento, actualizar(t) { vivos.forEach(f => f(t)); } };
}
