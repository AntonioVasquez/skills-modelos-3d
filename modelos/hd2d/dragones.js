// Tres dragones originales con esqueleto. Frente hacia -Z, pies en y = 0.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const azar = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

const FORMAS = {
  brasa: {
    nombre: 'Brasa', lomo: '#b8261c', panza: '#f4b047', ala: '#e8622a', hueso: '#7a1710', cuerno: '#3a2420', ojo: '#ffd21a',
    grueso: 1, cuello: 1, cola: 1, ala_larga: 1, dedos: 4, pinchos: 'cono', cuernos: 'curvos',
    aliento: ['#fff6b0', '#ffc21f', '#ff6a12', '#d8260c'],
  },
  escarcha: {
    nombre: 'Escarcha', lomo: '#4a86c8', panza: '#e4f4ff', ala: '#9fd8f8', hueso: '#2c5688', cuerno: '#c8f0ff', ojo: '#38f0ff',
    grueso: 0.8, cuello: 1.3, cola: 1.25, ala_larga: 1.18, dedos: 3, pinchos: 'cristal', cuernos: 'rectos',
    aliento: ['#ffffff', '#d4f6ff', '#86d8ff', '#4a9ae8'],
  },
  musgo: {
    nombre: 'Musgo', lomo: '#4c6e2a', panza: '#c9ae72', ala: '#8fb840', hueso: '#5a3d22', cuerno: '#8a6034', ojo: '#ffb21a',
    grueso: 1.25, cuello: 0.7, cola: 0.85, ala_larga: 0.85, dedos: 3, pinchos: 'hoja', cuernos: 'ramas',
    aliento: ['#f2ff9a', '#b8f03a', '#6ac42a', '#3a7a28'],
  },
};

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.08, ...o });

function relieveEscamas() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), img = g.createImageData(n, n);
  const alto = (x, y) => {
    const fila = Math.floor(y / 16), dx = ((x + (fila % 2) * 8) % 16) - 8, dy = (y % 16) - 8;
    return Math.max(0, 1 - Math.hypot(dx, dy) / 10);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = V((alto(x - 1, y) - alto(x + 1, y)) * 3, (alto(x, y + 1) - alto(x, y - 1)) * 3, 1).normalize();
    img.data.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], (y * n + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// tubo con piel a lo largo de puntos {p, r, hueso}; color de lomo y panza por vértice
function tubo(puntos, huesos, f, material, lados = 28, pasos = 7) {
  const pos = [], col = [], uv = [], si = [], sw = [], tri = [];
  const curva = new THREE.CatmullRomCurve3(puntos.map(q => q.p), false, 'centripetal');
  const n = (puntos.length - 1) * pasos, lomo = new THREE.Color(f.lomo), panza = new THREE.Color(f.panza);
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = t * (puntos.length - 1), a = Math.min(puntos.length - 2, Math.floor(s)), k = s - a;
    const centro = curva.getPoint(t), dir = curva.getTangent(t).normalize();
    const lado = V(1, 0, 0).addScaledVector(dir, -dir.x).normalize(), sube = new THREE.Vector3().crossVectors(dir, lado).normalize();
    if (sube.y < 0) sube.negate();
    const r = THREE.MathUtils.lerp(puntos[a].r, puntos[a + 1].r, k);
    for (let j = 0; j <= lados; j++) {
      const an = j / lados * Math.PI * 2, cy = Math.sin(an);
      const p = centro.clone().addScaledVector(lado, Math.cos(an) * r).addScaledVector(sube, cy * r);
      pos.push(p.x, p.y, p.z); uv.push(j / lados * 6, i / 5);
      const c = (cy < -0.55 ? panza.clone().multiplyScalar(i % 4 < 1 ? 0.78 : 1) : lomo.clone().multiplyScalar(0.82 + azar(i, j % lados, 1) * 0.32 + Math.max(0, cy) * -0.08));
      col.push(c.r, c.g, c.b);
      si.push(puntos[a].hueso, puntos[a + 1].hueso, 0, 0);
      const w = THREE.MathUtils.smoothstep(k, 0.15, 0.85); sw.push(1 - w, w, 0, 0);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < lados; j++) {
    const a = i * (lados + 1) + j, b = a + lados + 1;
    tri.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(tri);
  // que las caras miren hacia fuera sea cual sea el sentido del recorrido
  g.computeVertexNormals();
  const nor = g.attributes.normal, m = Math.floor(n / 2) * (lados + 1);
  if (V(nor.getX(m), nor.getY(m), nor.getZ(m)).dot(V(...pos.slice(m * 3, m * 3 + 3)).sub(curva.getPoint(Math.floor(n / 2) / n))) < 0) {
    for (let i = 0; i < tri.length; i += 3) [tri[i + 1], tri[i + 2]] = [tri[i + 2], tri[i + 1]];
    g.setIndex(tri); g.computeVertexNormals();
  }
  const malla = new THREE.SkinnedMesh(g, material);
  return malla;
}

// membrana con grosor: dos caras, para que se vea por arriba y por abajo en cualquier motor
function membrana(puntos, color) {
  const pos = [], tri = [];
  for (const dy of [0.012, -0.012]) {
    const base = pos.length / 3;
    for (const p of puntos) pos.push(p.x, p.y + dy, p.z);
    for (let i = 1; i < puntos.length - 1; i++) {
      const [a, b, c] = [base, base + i, base + i + 1];
      const nor = new THREE.Triangle(puntos[0], puntos[i], puntos[i + 1]).getNormal(V(0, 0, 0));
      if ((nor.y > 0) === (dy > 0)) tri.push(a, b, c); else tri.push(a, c, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(tri); g.computeVertexNormals();
  return new THREE.Mesh(g, mat(color, { roughness: 0.65 }));
}

function palo(a, b, r1, r2, material) {
  const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, d.length(), 10, 3), material);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}
const pieza = (padre, geo, material, x, y, z) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); padre.add(m); return m; };

export function dragon(clave) {
  const f = FORMAS[clave], g = f.grueso;
  const escena = new THREE.Group(), raiz = new THREE.Group(); escena.name = clave; raiz.name = 'raiz'; escena.add(raiz);
  const huesos = [], mundo = {};
  const hueso = (nombre, padre, p) => {
    const b = new THREE.Bone(); b.name = nombre; mundo[nombre] = p.clone();
    b.position.copy(padre ? p.clone().sub(mundo[padre.name]) : p);
    (padre ?? raiz).add(b); huesos.push(b); return b;
  };
  const idx = b => huesos.indexOf(b);

  // columna
  const cadera = hueso('cadera', null, V(0, 1.65, 0.8)), pecho = hueso('pecho', cadera, V(0, 1.8, -0.7));
  const cuello = [], Lc = f.cuello;
  let ant = pecho;
  [[2.35, -1.3], [2.95, -1.62], [3.45, -1.92]].forEach(([y, z], i) => {
    ant = hueso(`cuello${i + 1}`, ant, V(0, 1.8 + (y - 1.8) * Lc, -0.7 + (z + 0.7) * Lc)); cuello.push(ant);
  });
  const pc = mundo[ant.name].clone().add(V(0, 0.28, -0.38));
  const cabeza = hueso('cabeza', ant, pc), mandibula = hueso('mandibula', cabeza, pc.clone().add(V(0, -0.14, -0.05)));
  const cola = [];
  ant = cadera;
  [[1.45, 1.75], [1.2, 2.55], [1.0, 3.35], [0.95, 4.1]].forEach(([y, z], i) => {
    ant = hueso(`cola${i + 1}`, ant, V(0, y, 0.8 + (z - 0.8) * f.cola)); cola.push(ant);
  });
  const puntaCola = mundo.cola4.clone().add(V(0, 0.1, 0.65 * f.cola));

  const relieve = relieveEscamas();
  const piel = mat('#ffffff', { vertexColors: true, normalMap: relieve, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.48 });
  const columna = [
    { p: puntaCola, r: 0.03, hueso: idx(cola[3]) },
    ...[[3, 0.15], [2, 0.26], [1, 0.38], [0, 0.55]].map(([i, r]) => ({ p: mundo[cola[i].name], r: r * g, hueso: idx(cola[i]) })),
    { p: mundo.cadera, r: 0.74 * g, hueso: idx(cadera) },
    { p: V(0, 1.6, 0.05), r: 0.85 * g, hueso: idx(cadera) },
    { p: mundo.pecho, r: 0.82 * g, hueso: idx(pecho) },
    ...cuello.map((b, i) => ({ p: mundo[b.name], r: [0.46, 0.35, 0.3][i] * g, hueso: idx(b) })),
    { p: pc, r: 0.27 * g, hueso: idx(cabeza) },
  ];
  const tubos = [tubo(columna, huesos, f, piel)];

  // patas
  const patas = [];
  for (const [zona, padre, z] of [['d', pecho, -0.75], ['t', cadera, 0.95]])
    for (const [lado, n] of [[-1, 'i'], [1, 'd']]) {
      const x = lado * 0.62 * g, atras = zona === 't';
      const a = hueso(`pata_${zona}${n}_1`, padre, V(x, 1.5, z));
      const b = hueso(`pata_${zona}${n}_2`, a, V(x * 1.18, 0.82, z + (atras ? 0.32 : -0.08)));
      const c = hueso(`pata_${zona}${n}_3`, b, V(x * 1.18, 0.18, z - (atras ? 0.05 : 0.18)));
      tubos.push(tubo([
        { p: mundo[a.name].clone().add(V(-x * 0.35, 0.15, 0)), r: (atras ? 0.42 : 0.32) * g, hueso: idx(a) },
        { p: mundo[a.name], r: (atras ? 0.4 : 0.3) * g, hueso: idx(a) },
        { p: mundo[b.name], r: 0.2 * g, hueso: idx(b) },
        { p: mundo[c.name], r: 0.15 * g, hueso: idx(c) },
      ], huesos, f, piel, 16, 6));
      const pie = pieza(c, new THREE.SphereGeometry(0.22 * g, 16, 12), mat(f.lomo), 0, -0.04, -0.12); pie.scale.set(1.05, 0.62, 1.45);
      for (const d of [-1, 0, 1]) {
        const una = pieza(c, new THREE.ConeGeometry(0.065, 0.24, 8), mat(f.cuerno, { roughness: 0.3 }), d * 0.13 * g, -0.1, -0.45 * g);
        una.rotation.x = -Math.PI / 2 - 0.25;
      }
      patas.push({ a, b, c, zona, lado });
    }

  // cabeza
  const cuero = mat(f.lomo), asta = mat(f.cuerno, { roughness: 0.3, metalness: 0.2 }), diente = mat('#fff4d8', { roughness: 0.25 });
  const bulto = (padre, m, x, y, z, rx, ry, rz) => { const o = pieza(padre, new THREE.SphereGeometry(1, ...(Math.max(rx, ry, rz) < 0.25 ? [10, 7] : [24, 18])), m, x, y, z); o.scale.set(rx, ry, rz); return o; };
  bulto(cabeza, cuero, 0, 0.06, -0.05, 0.4, 0.33, 0.45);
  bulto(cabeza, cuero, 0, 0.0, -0.55, 0.27, 0.17, 0.48);
  bulto(cabeza, cuero, 0, 0.07, -0.95, 0.19, 0.14, 0.17);
  bulto(mandibula, mat(f.panza), 0, -0.07, -0.45, 0.24, 0.09, 0.52);
  bulto(mandibula, mat('#7a1c2c'), 0, -0.005, -0.45, 0.17, 0.04, 0.44);
  for (const l of [-1, 1]) {
    bulto(cabeza, mat(f.ojo, { emissive: f.ojo, emissiveIntensity: 0.55 }), l * 0.3, 0.14, -0.32, 0.09, 0.09, 0.11);
    bulto(cabeza, mat('#160c08'), l * 0.375, 0.14, -0.36, 0.025, 0.07, 0.035);
    bulto(cabeza, cuero, l * 0.27, 0.26, -0.3, 0.13, 0.07, 0.24).rotation.z = l * 0.3;
    bulto(cabeza, mat('#1c0c08'), l * 0.1, 0.16, -1.02, 0.04, 0.035, 0.05);
    for (let i = 0; i < 5; i++) {
      const d = pieza(cabeza, new THREE.ConeGeometry(0.035, i ? 0.11 : 0.19, 6), diente, l * (0.22 - i * 0.015), -0.17, -0.45 - i * 0.12);
      d.rotation.x = Math.PI;
      pieza(mandibula, new THREE.ConeGeometry(0.028, 0.09, 6), diente, l * (0.19 - i * 0.012), 0.05, -0.52 - i * 0.11);
    }
    const base = V(l * 0.24, 0.28, 0.12);
    if (f.cuernos === 'curvos') {
      const c = new THREE.CatmullRomCurve3([base, V(l * 0.42, 0.62, 0.38), V(l * 0.46, 0.75, 0.78), V(l * 0.4, 0.7, 1.08)]);
      for (let i = 0; i < 6; i++) cabeza.add(palo(c.getPoint(i / 6), c.getPoint((i + 1) / 6), 0.12 * (1 - i / 6.5), 0.12 * (1 - (i + 1) / 6.5), asta));
      cabeza.add(palo(V(l * 0.36, 0.05, 0.1), V(l * 0.66, 0.12, 0.5), 0.07, 0.008, asta));
    } else if (f.cuernos === 'rectos') {
      cabeza.add(palo(base, V(l * 0.34, 0.72, 1.15), 0.11, 0.006, asta));
      cabeza.add(palo(V(l * 0.34, 0.12, 0.1), V(l * 0.6, 0.3, 0.8), 0.07, 0.005, asta));
      cabeza.add(palo(V(l * 0.3, -0.06, 0.05), V(l * 0.55, -0.1, 0.55), 0.05, 0.004, asta));
    } else {
      const p1 = V(l * 0.42, 0.66, 0.22), p2 = V(l * 0.66, 1.0, 0.34);
      cabeza.add(palo(base, p1, 0.11, 0.075, asta), palo(p1, p2, 0.075, 0.02, asta));
      cabeza.add(palo(p1, V(l * 0.36, 1.05, 0.14), 0.055, 0.012, asta), palo(V(l * 0.55, 0.85, 0.29), V(l * 0.88, 0.9, 0.46), 0.04, 0.008, asta));
      for (const p of [p2, V(l * 0.36, 1.05, 0.14), V(l * 0.88, 0.9, 0.46)]) bulto(cabeza, mat('#7ab82e'), p.x, p.y, p.z, 0.13, 0.05, 0.09);
    }
  }

  // cresta a lo largo del lomo
  const crestaEn = (b, dy, dz, t) => {
    const color = f.pinchos === 'cristal' ? mat(f.cuerno, { roughness: 0.1, metalness: 0.35, emissive: '#1a5070' })
      : f.pinchos === 'hoja' ? mat('#6fa02c', { roughness: 0.8 }) : mat(f.cuerno);
    const geo = f.pinchos === 'cristal' ? new THREE.OctahedronGeometry(0.5) : new THREE.ConeGeometry(0.34, 1, f.pinchos === 'hoja' ? 8 : 10, 2);
    const o = pieza(b, geo, color, 0, dy, dz);
    o.scale.set(t * (f.pinchos === 'hoja' ? 0.35 : 0.5), t * (f.pinchos === 'cristal' ? 1.15 : 0.8), t * (f.pinchos === 'hoja' ? 1.1 : 0.75));
    o.rotation.x = f.pinchos === 'cristal' ? 0.5 : 0.65;
  };
  crestaEn(cadera, 0.8 * g, 0, 0.55); crestaEn(cadera, 0.82 * g, -0.48, 0.5); crestaEn(pecho, 0.82 * g, 0.4, 0.55); crestaEn(pecho, 0.82 * g, -0.05, 0.5);
  cuello.forEach((b, i) => { crestaEn(b, [0.44, 0.36, 0.32][i] * g, 0.16, 0.42 - i * 0.04); });
  cola.forEach((b, i) => { crestaEn(b, [0.55, 0.4, 0.28, 0.17][i] * g, 0.1, 0.45 - i * 0.07); if (i < 3) crestaEn(b, [0.47, 0.34, 0.22][i] * g, 0.48, 0.36 - i * 0.06); });
  // remate de la cola
  const fin = puntaCola.clone().sub(mundo.cola4);
  if (f.pinchos === 'cono') { const o = pieza(cola[3], new THREE.OctahedronGeometry(0.34), asta, fin.x, fin.y, fin.z); o.scale.set(1.1, 0.25, 1.4); }
  if (f.pinchos === 'cristal') for (const [x, r] of [[-0.14, 0.25], [0, 0], [0.14, -0.25]]) { const o = pieza(cola[3], new THREE.OctahedronGeometry(0.26), mat(f.cuerno, { roughness: 0.1, emissive: '#1a5070' }), fin.x + x, fin.y, fin.z); o.scale.set(0.35, 0.35, 1.7); o.rotation.y = -r; }
  if (f.pinchos === 'hoja') for (const r of [-0.7, 0, 0.7]) { const o = bulto(cola[3], mat('#6fa02c'), fin.x + r * 0.28, fin.y, fin.z + 0.1, 0.15, 0.05, 0.4); o.rotation.y = r; }
  // detalles propios
  if (clave === 'musgo') for (let i = 0; i < 26; i++) {
    const b = i % 2 ? cadera : pecho, a = azar(i, 2, 3) * 2.4 - 1.2, z = azar(i, 5, 1) * 0.9 - 0.45;
    bulto(b, mat(i % 3 ? '#5f8f26' : '#86b33a', { roughness: 1 }), Math.sin(a) * 0.84 * g, Math.cos(a) * 0.8 * g - 0.05, z, 0.19, 0.11, 0.2);
  }
  if (clave === 'escarcha') for (const l of [-1, 1]) for (let i = 0; i < 4; i++) {
    const o = pieza(pecho, new THREE.OctahedronGeometry(0.3), mat(f.cuerno, { roughness: 0.1, emissive: '#1a5070' }), l * 0.55, 0.55 - i * 0.05, -0.2 + i * 0.3);
    o.scale.set(0.3, 1.1 - i * 0.15, 0.35); o.rotation.set(0.6, 0, -l * 0.5);
  }

  // alas: brazo y antebrazo con dedos y membrana
  const alas = [], L = f.ala_larga, hm = mat(f.hueso);
  for (const [lado, n] of [[-1, 'i'], [1, 'd']]) {
    const hombro = V(lado * 0.52 * g, 2.3, -0.55);
    const a = hueso(`ala_${n}_1`, pecho, hombro);
    const codo = V(lado * 1.55 * L, 0.4, -0.25), b = hueso(`ala_${n}_2`, a, hombro.clone().add(codo));
    const o = V(0, 0, 0), flanco = V(-lado * 0.1, -0.15, 1.35);
    a.add(palo(o, codo, 0.15, 0.09, hm));
    a.add(membrana([o, codo, codo.clone().add(V(lado * 0.05, -0.2, 1.45)), V(lado * 0.75 * L, -0.02, 1.2), flanco], f.ala));
    const muneca = V(lado * 1.15 * L, 0.25, -0.35);
    b.add(palo(o, muneca, 0.1, 0.07, hm));
    const puntas = f.dedos === 4
      ? [V(lado * 3.0, 0.1, 0.15), V(lado * 2.45, -0.05, 1.15), V(lado * 1.55, -0.15, 1.75), V(lado * 0.6, -0.2, 1.7)]
      : [V(lado * 3.15, 0.15, 0.3), V(lado * 2.0, -0.08, 1.45), V(lado * 0.75, -0.2, 1.65)];
    puntas.forEach(p => p.multiplyScalar(L));
    for (const p of puntas) b.add(palo(muneca, p, 0.055, 0.008, hm));
    const borde = [muneca, puntas[0]];
    for (let i = 1; i < puntas.length; i++) borde.push(puntas[i - 1].clone().lerp(puntas[i], 0.5).lerp(muneca, f.pinchos === 'hoja' ? -0.08 : 0.22), puntas[i]);
    borde.push(V(lado * 0.05, -0.2, 1.45), o);
    b.add(membrana(borde, f.ala));
    const garra = pieza(b, new THREE.ConeGeometry(0.06, 0.28, 8), asta, muneca.x, muneca.y + 0.08, muneca.z - 0.14); garra.rotation.x = -1.2;
    alas.push({ a, b, lado });
  }

  escena.updateMatrixWorld(true);
  const esqueleto = new THREE.Skeleton(huesos);
  tubos.forEach((t, i) => { t.name = `piel_${i}`; raiz.add(t); t.bind(esqueleto, new THREE.Matrix4()); });

  // aliento: bocanadas que salen de la boca
  const bocanadas = [];
  const geoFuego = new THREE.IcosahedronGeometry(0.22, 1);
  for (let i = 0; i < 44; i++) {
    const capa = i % 4;
    const m = new THREE.MeshBasicMaterial({ color: f.aliento[capa], transparent: capa > 1, opacity: capa > 1 ? 0.82 : 1 });
    const o = new THREE.Mesh(geoFuego, m); o.name = `aliento_${i}`; o.userData.luz = true; o.scale.setScalar(0);
    o.position.set(0, -0.1, -1.05); cabeza.add(o); bocanadas.push({ o, capa, i });
  }

  // ---------- animaciones ----------
  const animados = [raiz, ...huesos];
  const reposoPos = new Map(animados.map(o => [o, o.position.clone()]));
  const N = {}; for (const o of animados) N[o.name] = o;
  const sin = Math.sin, TAU = Math.PI * 2, suave = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  const rampa = (t, ...p) => {                      // p: [tiempo, valor]...
    if (t <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) if (t <= p[i][0]) return THREE.MathUtils.lerp(p[i - 1][1], p[i][1], suave(p[i - 1][0], p[i][0], t));
    return p.at(-1)[1];
  };
  const clip = (nombre, dur, cuadros, poner) => {
    const tiempos = [], datos = animados.map(() => ({ p: [], q: [] })), fuego = bocanadas.map(() => ({ p: [], s: [] }));
    const q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let k = 0; k <= cuadros; k++) {
      const t = k / cuadros; tiempos.push(t * dur);
      const r = {}, d = {};
      const gira = (n, x = 0, y = 0, z = 0) => { const v = r[n] ??= [0, 0, 0]; v[0] += x; v[1] += y; v[2] += z; };
      const mueve = (n, x = 0, y = 0, z = 0) => { d[n] = [x, y, z]; };
      // alas plegadas, salvo que la animación diga otra cosa
      const alear = (abre, bate, codo = 0) => alas.forEach(({ lado, a }) => {
        gira(a.name, 0, -lado * (1 - abre) * 1.05, lado * ((1 - abre) * 0.65 + bate));
        gira(a.name.replace('_1', '_2'), 0, -lado * (1 - abre) * 1.5, lado * (codo - (1 - abre) * 0.35));
      });
      const hocico = poner(t, gira, mueve, alear) ?? 0;
      animados.forEach((o, i) => {
        e.set(...(r[o.name] ?? [0, 0, 0])); q.setFromEuler(e);
        const base = reposoPos.get(o), dd = d[o.name] ?? [0, 0, 0];
        datos[i].q.push(q.x, q.y, q.z, q.w); datos[i].p.push(base.x + dd[0], base.y + dd[1], base.z + dd[2]);
      });
      bocanadas.forEach(({ i: n, capa }, j) => {
        const largo = [1.9, 2.8, 3.8, 4.6][capa], fase = (t * 3.2 + azar(n, 1, 2)) % 1;
        const fuerza = hocico * Math.sin(Math.min(1, fase * 1.15) * Math.PI) ** 0.5;
        const abre = fase * fase * (0.6 + capa * 0.32);
        fuego[j].p.push((azar(n, 3, 4) - 0.5) * abre * 2, -0.1 + (azar(n, 5, 6) - 0.5) * abre * 1.4 - fase * 0.15, -1.05 - fase * largo);
        const s = fuerza > 0.01 ? (0.45 + fase * (1.75 + capa * 0.45)) * fuerza : 0;
        fuego[j].s.push(s, s, s * 1.25);
      });
    }
    const pistas = [];
    animados.forEach((o, i) => pistas.push(new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, tiempos, datos[i].q), new THREE.VectorKeyframeTrack(`${o.name}.position`, tiempos, datos[i].p)));
    bocanadas.forEach(({ o }, j) => pistas.push(new THREE.VectorKeyframeTrack(`${o.name}.position`, tiempos, fuego[j].p), new THREE.VectorKeyframeTrack(`${o.name}.scale`, tiempos, fuego[j].s)));
    return new THREE.AnimationClip(nombre, dur, pistas);
  };

  const colear = (t, gira, amp, veces = 1) => cola.forEach((b, i) => gira(b.name, sin(t * TAU * veces - i * 0.8) * amp * 0.4, sin(t * TAU * veces - i * 0.9) * amp));
  const clips = [
    clip('reposo', 3, 36, (t, gira, mueve, alear) => {
      const a = sin(t * TAU);
      mueve('pecho', 0, a * 0.035, 0); alear(0.06 + a * 0.03, 0);
      cuello.forEach((b, i) => gira(b.name, sin(t * TAU - i) * 0.04, sin(t * TAU) * 0.05));
      gira('cabeza', sin(t * TAU - 2) * 0.05, sin(t * TAU - 1) * 0.12); gira('mandibula', -0.04 - Math.max(0, a) * 0.05);
      colear(t, gira, 0.16);
    }),
    clip('caminar', 1.4, 32, (t, gira, mueve, alear) => {
      mueve('raiz', 0, Math.abs(sin(t * TAU * 1)) * 0.09, 0); alear(0.05, sin(t * TAU * 2) * 0.05);
      for (const { a, b, c, zona, lado } of patas) {
        const fase = t * TAU + ((zona === 'd') === (lado < 0) ? 0 : Math.PI);
        const paso = sin(fase) * 0.45, alza = Math.max(0, Math.cos(fase)) * 0.7;
        gira(a.name, paso + alza * 0.3); gira(b.name, -alza * (zona === 't' ? 0.5 : 1)); gira(c.name, -paso + alza * (zona === 't' ? 0.2 : 0.7));
      }
      cuello.forEach((b, i) => gira(b.name, sin(t * TAU * 2 - i * 0.7) * 0.05));
      gira('pecho', 0, sin(t * TAU) * 0.06); colear(t, gira, 0.2);
    }),
    clip('volar', 1.3, 32, (t, gira, mueve, alear) => {
      const bate = sin(t * TAU);
      mueve('raiz', 0, 1.6 - Math.cos(t * TAU) * 0.22, 0); gira('cadera', 0.08 + bate * 0.04);
      alear(1, bate * 0.72 + 0.12, sin(t * TAU - 1.1) * 0.45);
      for (const { a, b, c, zona } of patas) { const k = zona === 'd' ? 1 : -1; gira(a.name, k * 0.55 - (zona === 't' ? 0.35 : 0)); gira(b.name, zona === 'd' ? -1.25 : -0.5); gira(c.name, -0.4); }
      cuello.forEach((b, i) => gira(b.name, -0.16 + sin(t * TAU - i * 0.6) * 0.04)); gira('cabeza', 0.32);
      cola.forEach((b, i) => gira(b.name, sin(t * TAU - i * 0.8) * 0.1 - 0.04, sin(t * TAU - i) * 0.05));
    }),
    clip('atacar', 1, 30, (t, gira, mueve, alear) => {
      const k = rampa(t, [0, 0], [0.32, -1], [0.52, 1], [0.7, 0.7], [1, 0]);
      mueve('raiz', 0, 0, -Math.max(0, k) * 0.75 + Math.max(0, -k) * 0.25);
      alear(0.05 + Math.abs(k) * 0.4, -k * 0.2);
      cuello.forEach((b, i) => gira(b.name, k < 0 ? -k * 0.18 : -k * [0.42, 0.22, 0.05][i]));
      gira('cabeza', k < 0 ? k * 0.2 : k * 0.55);
      gira('mandibula', -rampa(t, [0, 0], [0.3, 0.75], [0.46, 0.7], [0.56, 0], [1, 0]));
      colear(t, gira, 0.18);
    }),
    clip('aliento', 2.6, 60, (t, gira, mueve, alear) => {
      const carga = rampa(t, [0, 0], [0.22, 1], [0.32, 0]), echa = rampa(t, [0.22, 0], [0.34, 1], [0.82, 1], [0.96, 0]);
      alear(0.05 + echa * 0.5 + carga * 0.3, echa * 0.15 + sin(t * TAU * 6) * echa * 0.04);
      mueve('raiz', 0, -echa * 0.1, carga * 0.2 - echa * 0.15);
      cuello.forEach((b, i) => gira(b.name, carga * 0.2 - echa * [0.45, 0.22, 0.02][i]));
      gira('cabeza', -carga * 0.2 + echa * 0.64 + sin(t * TAU * 9) * echa * 0.025, sin(t * TAU * 1.6) * echa * 0.14);
      gira('mandibula', -echa * 0.7 - carga * 0.15);
      colear(t, gira, 0.14 + echa * 0.08, 2);
      return rampa(t, [0.27, 0], [0.36, 1], [0.8, 1], [0.9, 0]);
    }),
    clip('dano', 0.7, 20, (t, gira, mueve, alear) => {
      const k = rampa(t, [0, 0], [0.18, 1], [1, 0]);
      mueve('raiz', 0, k * 0.12, k * 0.5); alear(0.05 + k * 0.55, k * 0.2);
      cuello.forEach(b => gira(b.name, k * 0.2)); gira('cabeza', k * 0.2, k * 0.35, k * 0.2); gira('mandibula', -k * 0.5); colear(t, gira, k * 0.25);
    }),
    clip('morir', 2, 40, (t, gira, mueve, alear) => {
      const tira = rampa(t, [0.12, 0], [0.65, 1]), alza = rampa(t, [0, 0], [0.18, 1], [0.45, 0]);
      mueve('raiz', tira * 0.9, -tira * 0.62 + alza * 0.15, 0); gira('raiz', 0, 0, -tira * 1.05);
      alear(0.08 + alza * 0.6 + tira * 0.3, alza * 0.3 - tira * 0.35);
      for (const { a, b, lado } of patas) { gira(a.name, tira * (lado < 0 ? 0.5 : -0.3), 0, lado * tira * 0.25); gira(b.name, -tira * 0.8); }
      cuello.forEach((b, i) => gira(b.name, alza * 0.2 - tira * [0.4, 0.3, 0.15][i], 0, tira * 0.08));
      gira('cabeza', tira * 0.45, 0, tira * 0.35); gira('mandibula', -alza * 0.6 - tira * 0.3);
      cola.forEach(b => gira(b.name, tira * 0.06, tira * 0.12));
    }),
  ];

  return { escena, clips, pixel: 2, caja: new THREE.Box3(V(-3.6, 0, -4.2), V(3.6, 5, 4.6)) };
}

export const DRAGONES = Object.fromEntries(Object.entries(FORMAS).map(([k, v]) => [k, { nombre: v.nombre, grupo: 'Dragones', crear: () => dragon(k) }]));
