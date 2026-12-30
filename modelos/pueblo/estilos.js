// Convierte un modelo {escena, clips} a otros estilos y calidades. Las animaciones se conservan.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export const ESTILOS = { realista: 'Realista', anime: 'Anime', lowpoly: 'Low-poly', voxel: 'Vóxel', retro: 'Retro 32 bits', neon: 'Neón', pixel: 'Pixel art', plano: 'Pixel plano' };
// estos dos se entregan como hojas de sprites (hojaPixel), no como .glb
export const esSprite = estilo => estilo === 'pixel' || estilo === 'plano';
const PALETA = { alta: 20, media: 14, baja: 9 };   // colores de cada sprite plano
export const CALIDADES = { alta: 'Alta', media: 'Media', baja: 'Baja' };
export const LADO_PIXEL = { alta: 96, media: 64, baja: 32 };
// celdas a lo largo del lado mayor del modelo: cuantas menos, más simple (0 = sin tocar)
const CELDAS = {
  realista: { alta: 0, media: 75, baja: 36 }, anime: { alta: 0, media: 80, baja: 42 }, neon: { alta: 0, media: 80, baja: 42 },
  lowpoly: { alta: 46, media: 30, baja: 19 }, retro: { alta: 64, media: 42, baja: 27 }, voxel: { alta: 60, media: 40, baja: 24 },
};
const LUZ = new THREE.Vector3(-0.45, 0.75, -0.5).normalize();

const lienzos = new WeakMap();
function texel(textura, u, v) {
  let d = lienzos.get(textura);
  if (!d) {
    const img = textura.image, c = document.createElement('canvas');
    c.width = Math.min(img.width, 256); c.height = Math.min(img.height, 256);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
    d = g.getImageData(0, 0, c.width, c.height); lienzos.set(textura, d);
  }
  u -= Math.floor(u); v -= Math.floor(v); if (textura.flipY) v = 1 - v;
  const k = (Math.min(d.height - 1, v * d.height | 0) * d.width + Math.min(d.width - 1, u * d.width | 0)) * 4;
  return new THREE.Color().setRGB(d.data[k] / 255, d.data[k + 1] / 255, d.data[k + 2] / 255, THREE.SRGBColorSpace);
}

// color de cada vértice: color del material × color de vértice × textura, más la luz propia
function colores(malla) {
  const g = malla.geometry, m = Array.isArray(malla.material) ? malla.material[0] : malla.material;
  const n = g.attributes.position.count, uv = g.attributes.uv, vc = m.vertexColors ? g.attributes.color : null;
  const salida = [];
  for (let i = 0; i < n; i++) {
    const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1);
    if (vc) c.multiply(new THREE.Color().fromBufferAttribute(vc, i));
    if (m.map?.image && uv) c.multiply(texel(m.map, uv.getX(i), uv.getY(i)));
    if (m.emissive) {
      const e = m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1);
      if (m.emissiveMap?.image && uv) e.multiply(texel(m.emissiveMap, uv.getX(i), uv.getY(i)));
      c.add(e);
    }
    c.r = Math.min(c.r, 1); c.g = Math.min(c.g, 1); c.b = Math.min(c.b, 1);
    salida.push(c);
  }
  return salida;
}

function leer(malla) {
  const g = malla.geometry, n = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const indices = g.index ? Array.from(g.index.array) : [...Array(n).keys()];
  const col = colores(malla), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const vert = [];
  for (let i = 0; i < n; i++) {
    const v = { p: new THREE.Vector3().fromBufferAttribute(g.attributes.position, i), n: new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i), c: col[i], hueso: 0 };
    if (si) {
      v.si = [0, 1, 2, 3].map(k => si.getComponent(i, k)); v.sw = [0, 1, 2, 3].map(k => sw.getComponent(i, k));
      v.hueso = v.si[v.sw.indexOf(Math.max(...v.sw))];
    }
    vert.push(v);
  }
  return { vert, indices };
}

function geometria(vert, indices, conPiel) {
  const g = new THREE.BufferGeometry();
  const f = (nombre, dim, saca, Tipo = Float32Array) => g.setAttribute(nombre, new THREE.BufferAttribute(new Tipo(vert.flatMap(saca)), dim));
  f('position', 3, v => v.p.toArray()); f('normal', 3, v => v.n.toArray()); f('color', 3, v => [v.c.r, v.c.g, v.c.b]);
  if (conPiel) { f('skinIndex', 4, v => v.si, Uint16Array); f('skinWeight', 4, v => v.sw); }
  g.setIndex(indices);
  return g;
}

// reduce triángulos juntando los vértices de una misma celda (y del mismo hueso)
function simplificar({ vert, indices }, celda) {
  const mapa = new Map(), nuevos = [], sumas = [], a = new Int32Array(vert.length);
  vert.forEach((v, i) => {
    const k = `${Math.round(v.p.x / celda)},${Math.round(v.p.y / celda)},${Math.round(v.p.z / celda)},${v.hueso}`;
    let j = mapa.get(k);
    if (j === undefined) { j = nuevos.length; mapa.set(k, j); nuevos.push({ ...v, p: v.p.clone(), n: v.n.clone(), c: v.c.clone() }); sumas.push(1); }
    else { const u = nuevos[j]; u.p.add(v.p); u.n.add(v.n); u.c.r += v.c.r; u.c.g += v.c.g; u.c.b += v.c.b; sumas[j]++; }
    a[i] = j;
  });
  nuevos.forEach((u, j) => { u.p.divideScalar(sumas[j]); u.n.normalize(); u.c.multiplyScalar(1 / sumas[j]); });
  const tri = [], vistos = new Set();
  for (let i = 0; i < indices.length; i += 3) {
    const t = [a[indices[i]], a[indices[i + 1]], a[indices[i + 2]]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const k = [...t].sort((x, y) => x - y).join();
    if (!vistos.has(k)) { vistos.add(k); tri.push(...t); }
  }
  return { vert: nuevos, indices: tri };
}

const CARAS = [[[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[-1, 0, 0], [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]]], [[0, 0, -1], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]];

function cubos({ vert, indices }, celda) {
  const llenos = new Map(), p = new THREE.Vector3();
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [vert[indices[t]], vert[indices[t + 1]], vert[indices[t + 2]]];
    const largo = Math.max(a.p.distanceTo(b.p), b.p.distanceTo(c.p), c.p.distanceTo(a.p));
    const pasos = Math.max(1, Math.ceil(largo / (celda * 0.6)));
    for (let i = 0; i <= pasos; i++) for (let j = 0; j <= pasos - i; j++) {
      const u = i / pasos, v = j / pasos;
      p.copy(a.p).multiplyScalar(1 - u - v).addScaledVector(b.p, u).addScaledVector(c.p, v);
      const k = `${Math.floor(p.x / celda)},${Math.floor(p.y / celda)},${Math.floor(p.z / celda)}`;
      if (!llenos.has(k)) llenos.set(k, u > 0.5 ? b : v > 0.5 ? c : a);
    }
  }
  const nuevos = [], tri = [];
  for (const [k, origen] of llenos) {
    const [x, y, z] = k.split(',').map(Number);
    for (const [n, esquinas] of CARAS) {
      if (llenos.has(`${x + n[0]},${y + n[1]},${z + n[2]}`)) continue;
      const base = nuevos.length;
      for (const e of esquinas) nuevos.push({ ...origen, p: new THREE.Vector3(x + e[0], y + e[1], z + e[2]).multiplyScalar(celda), n: new THREE.Vector3(...n) });
      tri.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return { vert: nuevos, indices: tri };
}

function contorno(datos, grosor, color) {
  // cascarón algo más grande con las caras hacia dentro: se ve como una línea alrededor
  const vert = datos.vert.map(v => ({ ...v, p: v.p.clone().addScaledVector(v.n, grosor), n: v.n.clone().negate(), c: new THREE.Color(color) }));
  const indices = [];
  for (let i = 0; i < datos.indices.length; i += 3) indices.push(datos.indices[i], datos.indices[i + 2], datos.indices[i + 1]);
  return { vert, indices };
}

export function convertir(fuente, estilo, calidad) {
  const escena = clone(fuente.escena), clips = fuente.clips;
  if (estilo === 'pixel') return { escena, clips, pixel: fuente.pixel, caja: fuente.caja };
  escena.updateMatrixWorld(true);
  if (estilo === 'plano') {       // mismo color que el original, sin luces ni texturas
    escena.traverse(o => {
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material, { vert, indices } = leer(o);
      o.geometry = geometria(vert, indices, o.isSkinnedMesh);
      o.material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: m.transparent, opacity: m.opacity, side: m.side });
    });
    return { escena, clips, pixel: fuente.pixel, caja: fuente.caja };
  }
  const tam = new THREE.Box3().setFromObject(escena).getSize(new THREE.Vector3()), mayor = Math.max(tam.x, tam.y, tam.z);
  const celdas = CELDAS[estilo][calidad];
  const mallas = []; escena.traverse(o => { if (o.isMesh) mallas.push(o); });
  const porMaterial = new Map();
  for (const malla of mallas) {
    if (estilo === 'realista' && !celdas) continue;
    let datos = leer(malla);
    const escala = malla.getWorldScale(new THREE.Vector3()), media = (Math.abs(escala.x) + Math.abs(escala.y) + Math.abs(escala.z)) / 3 || 1;
    const celda = celdas ? mayor / celdas / media : 0, piel = malla.isSkinnedMesh;
    if (estilo === 'voxel') datos = cubos(datos, celda * (malla.userData.luz ? 1.6 : 1));
    else if (celda) {
      malla.geometry.computeBoundingBox();
      const t = malla.geometry.boundingBox.getSize(new THREE.Vector3());
      datos = simplificar(datos, Math.min(celda, Math.max(t.x, t.y, t.z) / 4));
    }
    let material;
    if (malla.userData.luz) {
      const o = malla.material;
      material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: o.transparent, opacity: o.opacity });
    } else if (estilo === 'realista') {
      const o = Array.isArray(malla.material) ? malla.material[0] : malla.material;
      const clave = o.uuid;
      if (!porMaterial.has(clave)) { const m = o.clone(); m.map = m.normalMap = m.roughnessMap = m.metalnessMap = m.emissiveMap = m.aoMap = null; m.vertexColors = true; m.color.set(1, 1, 1); m.emissive?.set(0, 0, 0); porMaterial.set(clave, m); }
      material = porMaterial.get(clave);
    } else if (estilo === 'anime' || estilo === 'neon') {
      const giro = new THREE.Matrix3().getNormalMatrix(malla.matrixWorld), n = new THREE.Vector3();
      const hsl = {};
      for (const v of datos.vert) {
        const luz = n.copy(v.n).applyMatrix3(giro).normalize().dot(LUZ);
        v.c = v.c.clone();
        v.c.getHSL(hsl, THREE.SRGBColorSpace);
        if (estilo === 'anime') {
          v.c.setHSL(hsl.h, Math.min(1, hsl.s * 1.2), Math.min(0.93, hsl.l * (luz > 0.55 ? 1.12 : luz > -0.05 ? 0.93 : 0.66)), THREE.SRGBColorSpace);
        } else if (hsl.s > 0.45 && hsl.l > 0.3) v.c.setHSL(hsl.h, 1, 0.58, THREE.SRGBColorSpace);
        else v.c.setHSL(0.68, 0.55, 0.05 + Math.max(0, luz) * 0.1 + hsl.l * 0.34, THREE.SRGBColorSpace);
      }
      material = new THREE.MeshBasicMaterial({ vertexColors: true });
    } else {
      if (estilo === 'retro') for (const v of datos.vert) {
        const s = v.c.clone().convertLinearToSRGB(); v.c.setRGB(Math.round(s.r * 6) / 6, Math.round(s.g * 6) / 6, Math.round(s.b * 6) / 6, THREE.SRGBColorSpace);
      }
      material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
    }
    malla.geometry = geometria(datos.vert, datos.indices, piel);
    malla.material = material;
    if ((estilo === 'anime' || estilo === 'neon') && !malla.userData.luz) {
      const borde = contorno(datos, mayor / (estilo === 'anime' ? 260 : 210) / media, estilo === 'anime' ? '#1a1020' : '#35f0ff');
      const g = geometria(borde.vert, borde.indices, piel), m = new THREE.MeshBasicMaterial({ vertexColors: true });
      const hijo = piel ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m);
      hijo.name = `${malla.name || 'pieza'}_borde_${hijo.id}`;
      if (piel) { hijo.position.copy(malla.position); hijo.quaternion.copy(malla.quaternion); hijo.scale.copy(malla.scale); malla.parent.add(hijo); hijo.bind(malla.skeleton, malla.bindMatrix); }
      else malla.add(hijo);
    }
  }
  return { escena, clips, pixel: fuente.pixel, caja: fuente.caja };
}

export function triangulos(escena) {
  let n = 0;
  escena.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

// Pixel art: fotografía el modelo en 4 direcciones y cada animación, con paleta reducida y contorno.
const GIROS = { abajo: Math.PI, izquierda: Math.PI / 2, derecha: -Math.PI / 2, arriba: 0 };
let taller = null;
export function hojaPixel(fuente, calidad, cuadros = 8, plano = false) {
  if (plano) fuente = convertir(fuente, 'plano', calidad);
  const lado = LADO_PIXEL[calidad] * (fuente.pixel ?? 1);
  if (!taller) {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true });
    r.setClearColor(0, 0);
    taller = r;
  }
  taller.setSize(lado, lado, false);
  const mundo = new THREE.Scene(), giro = new THREE.Group(), modelo = clone(fuente.escena);
  giro.add(modelo); mundo.add(giro, new THREE.HemisphereLight('#ffffff', '#5a4a6a', 1.7));
  const sol = new THREE.DirectionalLight('#fff4e0', 2.2); sol.position.set(-4, 6, 5); mundo.add(sol);
  const clips = fuente.clips.length ? fuente.clips : [new THREE.AnimationClip('reposo', 1, [])];
  const mezclador = new THREE.AnimationMixer(modelo);
  const poner = (clip, t) => { mezclador.stopAllAction(); mezclador.clipAction(clip).play(); mezclador.setTime(t); modelo.updateMatrixWorld(true); };
  // encuadre común: cabe en cualquier dirección y animación
  const caja = new THREE.Box3();
  const medir = clip => {
    const m = { radio: 0.1, abajo: 0, arriba: 0.1 };
    for (let i = 0; i < 4; i++) {
      poner(clip, clip.duration * i / 4); caja.setFromObject(modelo, true);
      m.radio = Math.max(m.radio, -caja.min.x, caja.max.x, -caja.min.z, caja.max.z);
      m.abajo = Math.min(m.abajo, caja.min.y); m.arriba = Math.max(m.arriba, caja.max.y);
    }
    return m;
  };
  const base = medir(clips[0]), todas = clips.map(medir), tope = fuente.pixel ? Infinity : base.radio * 1.35;
  const alto = Math.max(base.arriba - base.abajo, base.radio);
  const radio = Math.min(tope, Math.max(...todas.map(m => m.radio)));
  const abajo = Math.max(base.abajo - alto * 0.2, Math.min(...todas.map(m => m.abajo)));
  const arriba = Math.min(fuente.pixel ? Infinity : base.arriba + alto * 0.35, Math.max(...todas.map(m => m.arriba)));
  // los modelos planos (naves) se miran más desde arriba
  const elevacion = !fuente.pixel && base.arriba - base.abajo < base.radio ? 0.85 : 0.35;
  const mitad = Math.max(radio, (arriba - abajo) / 2) * 1.08, centro = (arriba + abajo) / 2;
  const cam = new THREE.OrthographicCamera(-mitad, mitad, mitad, -mitad, 0.1, 500);
  cam.position.set(0, centro + 40 * Math.sin(elevacion), 40 * Math.cos(elevacion)); cam.lookAt(0, centro, 0);
  const filas = clips.length * 4, hoja = document.createElement('canvas');
  hoja.width = lado * cuadros; hoja.height = lado * filas;
  const g = hoja.getContext('2d', { willReadFrequently: true });
  // para el pixel plano: una segunda foto con la profundidad, que marca dónde una parte tapa a otra
  const hondo = plano ? Object.assign(document.createElement('canvas'), { width: hoja.width, height: hoja.height }).getContext('2d', { willReadFrequently: true }) : null;
  const profundidad = new THREE.MeshDepthMaterial();
  if (plano) { cam.near = 40 - mitad * 3; cam.far = 40 + mitad * 3; cam.updateProjectionMatrix(); }
  const atlas = { unidades: mitad * 2, cuadro: lado, ancho: hoja.width, alto: hoja.height, ancla: [lado / 2, Math.round(lado / 2 + (centro / (mitad * 2)) * lado)], direcciones: Object.keys(GIROS), animaciones: {} };
  let fila = 0;
  for (const clip of clips) {
    const info = atlas.animaciones[clip.name] = { cuadros, fps: +(cuadros / clip.duration).toFixed(2), bucle: true, filas: {} };
    for (const [dir, angulo] of Object.entries(GIROS)) {
      giro.rotation.y = angulo; info.filas[dir] = fila;
      for (let i = 0; i < cuadros; i++) {
        poner(clip, clip.duration * i / cuadros);
        taller.render(mundo, cam);
        g.drawImage(taller.domElement, i * lado, fila * lado);
        if (hondo) { mundo.overrideMaterial = profundidad; taller.render(mundo, cam); hondo.drawImage(taller.domElement, i * lado, fila * lado); mundo.overrideMaterial = null; }
      }
      fila++;
    }
  }
  if (hondo) aplanar(g, hondo, hoja.width, hoja.height, lado, PALETA[calidad]);
  else acabar(g, hoja.width, hoja.height, lado);
  return { lienzo: hoja, atlas };
}

function acabar(g, w, h, lado) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let k = 0; k < d.length; k += 4) {
    d[k + 3] = d[k + 3] > 110 ? 255 : 0;
    for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, Math.round(d[k + j] / 36) * 36);
  }
  const copia = d.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    if (copia[k + 3]) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy;
      if (a < 0 || b < 0 || a >= w || b >= h || (a / lado | 0) !== (x / lado | 0) || (b / lado | 0) !== (y / lado | 0)) continue;
      const j = (b * w + a) * 4;
      if (copia[j + 3]) { d[k] = copia[j] * 0.28; d[k + 1] = copia[j + 1] * 0.22; d[k + 2] = copia[j + 2] * 0.34; d[k + 3] = 255; break; }
    }
  }
  g.putImageData(img, 0, 0);
}

// Pixel plano: paleta corta compartida por toda la hoja, líneas donde una parte tapa a otra y contorno de un solo color.
function aplanar(g, hondo, w, h, lado, tope) {
  const img = g.getImageData(0, 0, w, h), d = img.data, z = hondo.getImageData(0, 0, w, h).data;
  // los colores presentes, agrupados
  const grupos = new Map();
  for (let k = 0; k < d.length; k += 4) {
    d[k + 3] = d[k + 3] > 110 ? 255 : 0;
    if (!d[k + 3]) continue;
    const c = (d[k] >> 3) << 10 | (d[k + 1] >> 3) << 5 | d[k + 2] >> 3;
    const e = grupos.get(c) ?? grupos.set(c, { r: d[k], g: d[k + 1], b: d[k + 2], n: 0 }).get(c);
    e.n++;
  }
  const lista = [...grupos.values()], dist = (a, b) => Math.hypot(a.r - b.r, (a.g - b.g) * 1.3, a.b - b.b);
  // se parte del color más usado y se añade el más distinto: así no se pierden ojos ni dientes,
  // y los tonos casi iguales (escamas, ruido) quedan en uno solo
  const paleta = [lista.reduce((a, b) => b.n > a.n ? b : a, lista[0])];
  const lejos = lista.map(c => dist(c, paleta[0]));
  while (paleta.length < tope) {
    let mejor = -1, valor = 0;
    lista.forEach((c, i) => { const v = lejos[i] * Math.min(1, c.n / 8); if (lejos[i] > 42 && v > valor) { valor = v; mejor = i; } });
    if (mejor < 0) break;
    paleta.push(lista[mejor]);
    lista.forEach((c, i) => { lejos[i] = Math.min(lejos[i], dist(c, lista[mejor])); });
  }
  for (let k = 0; k < d.length; k += 4) {
    if (!d[k + 3]) continue;
    const c = { r: d[k], g: d[k + 1], b: d[k + 2] };
    const p = paleta.reduce((a, b) => dist(c, b) < dist(c, a) ? b : a);
    d[k] = p.r; d[k + 1] = p.g; d[k + 2] = p.b;
  }
  const copia = d.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy;
      if (a < 0 || b < 0 || a >= w || b >= h || (a / lado | 0) !== (x / lado | 0) || (b / lado | 0) !== (y / lado | 0)) continue;
      const j = (b * w + a) * 4;
      if (!copia[j + 3]) continue;
      if (!copia[k + 3]) { d[k] = 26; d[k + 1] = 18; d[k + 2] = 36; d[k + 3] = 255; break; }          // contorno
      // más brillante en la foto de profundidad = más cerca: el píxel de atrás se oscurece
      if (z[j + 3] && z[j] - z[k] > 4) { d[k] = copia[k] * 0.55; d[k + 1] = copia[k + 1] * 0.5; d[k + 2] = copia[k + 2] * 0.6; break; }
    }
  }
  g.putImageData(img, 0, 0);
}
