// Ejemplos de enemigos, escenario y objetos. Frente hacia -Z, pies en y = 0.
import * as THREE from 'three';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...o });
function malla(padre, geo, m, x = 0, y = 0, z = 0, nombre) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (nombre) o.name = nombre; padre.add(o); return o;
}
function nodo(padre, nombre, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.name = nombre; g.position.set(x, y, z); padre.add(g); return g;
}
const bola = (r, s = 24) => new THREE.SphereGeometry(r, s, Math.round(s * 0.75));
const caja = (x, y, z) => new THREE.BoxGeometry(x, y, z, 4, 4, 4);
const cil = (a, b, h, s = 16) => new THREE.CylinderGeometry(a, b, h, s, 4);

// pistas: {nodo: {p|r|s: [[t, x, y, z], ...]}}; la posición es relativa a la de reposo
function clip(raiz, nombre, dur, pistas) {
  const tracks = [];
  for (const [n, canales] of Object.entries(pistas)) {
    const o = raiz.getObjectByName(n);
    for (const [c, claves] of Object.entries(canales)) {
      const t = claves.map(k => k[0] * dur);
      if (c === 'r') tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, t,
        claves.flatMap(k => new THREE.Quaternion().setFromEuler(new THREE.Euler(k[1], k[2], k[3])).toArray())));
      else {
        const base = c === 'p' ? o.position.toArray() : [0, 0, 0];
        tracks.push(new THREE.VectorKeyframeTrack(`${n}.${c === 'p' ? 'position' : 'scale'}`, t,
          claves.flatMap(k => [k[1] + base[0], k[2] + base[1], k[3] + base[2]])));
      }
    }
  }
  return new THREE.AnimationClip(nombre, dur, tracks);
}

function limo() {
  const s = new THREE.Group(), cuerpo = nodo(s, 'cuerpo');
  const geo = bola(1.6, 40), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = y < 0 ? 1.18 : 1 - 0.18 * (y / 1.6);
    p.setXYZ(i, p.getX(i) * k, (y < 0 ? y * 0.45 : y * 0.95) + 0.72, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  malla(cuerpo, geo, mat('#3fc46a', { roughness: 0.2 }));
  for (const l of [-1, 1]) {
    malla(cuerpo, bola(0.3), mat('#ffffff'), l * 0.55, 1.35, -1.35);
    malla(cuerpo, bola(0.16), mat('#14231a'), l * 0.55, 1.33, -1.62);
    malla(cuerpo, caja(0.6, 0.12, 0.12), mat('#1d5c34'), l * 0.55, 1.75, -1.4).rotation.z = l * 0.4;
    malla(cuerpo, new THREE.ConeGeometry(0.12, 0.3, 8), mat('#ffffff'), l * 0.25, 0.82, -1.7).rotation.x = Math.PI;
  }
  malla(cuerpo, caja(0.8, 0.28, 0.2), mat('#14402a'), 0, 0.85, -1.66);
  malla(cuerpo, bola(0.32), mat('#a6ffc0', { roughness: 0.1 }), -0.75, 1.85, -0.6);
  malla(cuerpo, new THREE.ConeGeometry(0.4, 0.8, 12), mat('#3fc46a', { roughness: 0.2 }), 0.2, 2.5, 0.1).rotation.z = -0.35;
  const e = (t, x, y) => [t, x, y, x];
  return { escena: s, clips: [
    clip(s, 'reposo', 1.4, { cuerpo: { s: [e(0, 1, 1), e(0.5, 1.07, 0.9), e(1, 1, 1)] } }),
    clip(s, 'saltar', 1, { cuerpo: { s: [e(0, 1, 1), e(0.2, 1.25, 0.65), e(0.45, 0.85, 1.25), e(0.75, 1, 1), e(0.85, 1.3, 0.6), e(1, 1, 1)],
      p: [[0, 0, 0, 0], [0.2, 0, 0, 0], [0.5, 0, 2.2, 0], [0.8, 0, 0, 0], [1, 0, 0, 0]] } }),
    clip(s, 'atacar', 0.8, { cuerpo: { p: [[0, 0, 0, 0], [0.3, 0, 0, 0.7], [0.55, 0, 0.5, -1.6], [1, 0, 0, 0]], r: [[0, 0, 0, 0], [0.3, 0.25, 0, 0], [0.55, -0.4, 0, 0], [1, 0, 0, 0]] } }),
    clip(s, 'morir', 1.2, { cuerpo: { s: [e(0, 1, 1), e(0.3, 0.8, 1.3), e(0.7, 1.5, 0.3), e(1, 1.7, 0.12)] } }),
  ] };
}

function esqueleto() {
  const s = new THREE.Group(), hueso = mat('#e8e2cc'), oscuro = mat('#241c22'), oxido = mat('#8a5a3a', { metalness: 0.5 });
  const todo = nodo(s, 'todo'), cadera = nodo(todo, 'cadera', 0, 2.1, 0), torso = nodo(cadera, 'torso');
  malla(cadera, caja(0.9, 0.35, 0.5), hueso);
  malla(torso, cil(0.13, 0.13, 1.3), hueso, 0, 0.7, 0.1);
  for (let i = 0; i < 4; i++) {
    const c = malla(torso, new THREE.TorusGeometry(0.55 - i * 0.05, 0.085, 8, 24), hueso, 0, 1.35 - i * 0.24, 0);
    c.rotation.x = Math.PI / 2; c.scale.y = 0.7;
  }
  const cabeza = nodo(torso, 'cabeza', 0, 1.95, 0);
  malla(cabeza, bola(0.62), hueso, 0, 0.15, 0);
  malla(cabeza, caja(0.66, 0.3, 0.55), hueso, 0, -0.38, -0.1);
  for (const l of [-1, 1]) {
    malla(cabeza, bola(0.17), oscuro, l * 0.24, 0.14, -0.53);
    malla(cabeza, bola(0.07), mat('#ff4a3a', { emissive: '#ff2a1a' }), l * 0.24, 0.14, -0.68);
  }
  for (let i = -2; i <= 2; i++) malla(cabeza, caja(0.08, 0.16, 0.06), oscuro, i * 0.12, -0.36, -0.38);
  for (const [l, n] of [[-1, 'izq'], [1, 'der']]) {
    const brazo = nodo(torso, `brazo_${n}`, l * 0.78, 1.35, 0);
    malla(brazo, bola(0.2), hueso);
    malla(brazo, cil(0.11, 0.09, 0.8), hueso, 0, -0.45, 0);
    malla(brazo, bola(0.13), hueso, 0, -0.88, 0);
    malla(brazo, cil(0.09, 0.08, 0.75), hueso, 0, -1.25, 0);
    malla(brazo, bola(0.18), hueso, 0, -1.68, 0);
    if (l === 1) {
      const arma = nodo(brazo, 'espada', 0, -1.68, 0);
      malla(arma, caja(0.14, 0.14, 0.5), oscuro, 0, 0, 0.05);
      malla(arma, caja(0.6, 0.16, 0.14), oxido, 0, 0, -0.25);
      malla(arma, caja(0.24, 0.08, 1.5), mat('#9aa3ad', { metalness: 0.7, roughness: 0.4 }), 0, 0, -1.05);
    } else {
      const escudo = malla(brazo, cil(0.7, 0.7, 0.14, 24), oxido, -0.22, -1.35, -0.15); escudo.rotation.z = Math.PI / 2;
      malla(brazo, bola(0.18), hueso, -0.34, -1.35, -0.15);
    }
    const pierna = nodo(cadera, `pierna_${n}`, l * 0.32, -0.1, 0);
    malla(pierna, cil(0.13, 0.11, 0.9), hueso, 0, -0.5, 0);
    malla(pierna, bola(0.15), hueso, 0, -0.98, 0);
    malla(pierna, cil(0.11, 0.09, 0.85), hueso, 0, -1.42, 0);
    malla(pierna, caja(0.35, 0.2, 0.7), hueso, 0, -1.9, -0.18);
  }
  const R = (t, x, y = 0, z = 0) => [t, x, y, z];
  return { escena: s, clips: [
    clip(s, 'reposo', 2, { torso: { r: [R(0, 0), R(0.5, -0.05), R(1, 0)] }, cabeza: { r: [R(0, 0, -0.2), R(0.5, 0, 0.2), R(1, 0, -0.2)] }, brazo_der: { r: [R(0, 0.3), R(0.5, 0.4), R(1, 0.3)] } }),
    clip(s, 'caminar', 1, { pierna_izq: { r: [R(0, 0.6), R(0.5, -0.6), R(1, 0.6)] }, pierna_der: { r: [R(0, -0.6), R(0.5, 0.6), R(1, -0.6)] },
      brazo_izq: { r: [R(0, -0.4), R(0.5, 0.4), R(1, -0.4)] }, brazo_der: { r: [R(0, 0.6), R(0.5, 0.2), R(1, 0.6)] },
      cadera: { p: [[0, 0, 0, 0], [0.25, 0, 0.14, 0], [0.5, 0, 0, 0], [0.75, 0, 0.14, 0], [1, 0, 0, 0]] } }),
    clip(s, 'atacar', 0.9, { brazo_der: { r: [R(0, 0.3), R(0.4, 2.9), R(0.55, 0.9), R(0.7, 0.3), R(1, 0.3)] }, torso: { r: [R(0, 0), R(0.4, 0.2), R(0.6, -0.4), R(1, 0)] } }),
    clip(s, 'morir', 1.4, { todo: { r: [R(0, 0), R(0.35, 0.3), R(0.8, 1.5), R(1, 1.5)], p: [[0, 0, 0, 0], [0.35, 0, 0, 0], [0.8, 0, 0.55, 0], [1, 0, 0.55, 0]] },
      cabeza: { r: [R(0, 0), R(0.6, 0.6, 0.8), R(1, 0.9, 1.2)] } }),
  ] };
}

function roble() {
  const s = new THREE.Group(), corteza = mat('#7a5234', { roughness: 0.95 });
  malla(s, cil(0.4, 0.65, 2.6, 12), corteza, 0, 1.3, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.256, r = malla(s, cil(0.12, 0.28, 1, 8), corteza, Math.cos(a) * 0.6, 0.2, Math.sin(a) * 0.6);
    r.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
  }
  const copa = nodo(s, 'copa', 0, 2.4, 0);
  [[0, 1.4, 0, 1.6, '#4a9a3f'], [-1.3, 0.8, 0.2, 1.1, '#3d8a39'], [1.25, 0.9, -0.1, 1.15, '#57a847'], [0.2, 0.9, -1.1, 1.0, '#4a9a3f'],
   [-0.3, 1.0, 1.1, 1.05, '#3d8a39'], [0.3, 2.6, 0.1, 1.05, '#67ba50'], [-0.8, 2.1, -0.3, 0.9, '#57a847']]
    .forEach(([x, y, z, r, c]) => {
      const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        v.multiplyScalar(1 + 0.09 * Math.sin(v.x * 9) * Math.sin(v.y * 9) * Math.sin(v.z * 9) * 3);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); malla(copa, g, mat(c, { roughness: 0.9 }), x, y, z);
    });
  for (let i = 0; i < 9; i++) { const a = i * 2.4; malla(copa, bola(0.17, 10), mat('#d9362f', { roughness: 0.3 }), Math.cos(a) * 1.75, 0.6 + (i % 4) * 0.45, Math.sin(a) * 1.55); }
  return { escena: s, clips: [clip(s, 'viento', 3, { copa: { r: [[0, 0, 0, 0], [0.25, 0.02, 0, 0.05], [0.75, -0.02, 0, -0.05], [1, 0, 0, 0]] } })] };
}

function cabana() {
  const s = new THREE.Group(), pared = mat('#e6cf9c'), viga = mat('#6e4a2c'), teja = mat('#b8483a'), piedra = mat('#8d8f9c', { roughness: 0.95 });
  malla(s, caja(4.4, 0.4, 3.6), piedra, 0, 0.2, 0);
  malla(s, caja(4, 2.4, 3.2), pared, 0, 1.6, 0);
  for (const x of [-2, 2]) for (const z of [-1.6, 1.6]) malla(s, caja(0.22, 2.5, 0.22), viga, x, 1.6, z);
  for (const z of [-1.62, 1.62]) malla(s, caja(4.2, 0.18, 0.12), viga, 0, 2.75, z);
  const perfil = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 1.5)]);
  const hastial = new THREE.ExtrudeGeometry(perfil, { depth: 3.2, bevelEnabled: false }); hastial.translate(0, 0, -1.6);
  malla(s, hastial, pared, 0, 2.8, 0);
  for (const l of [-1, 1]) {
    const agua = malla(s, caja(2.85, 0.2, 3.9), teja, l * 1.14, 3.58, 0); agua.rotation.z = -l * 0.644;
    for (let i = 0; i < 5; i++) malla(agua, caja(0.1, 0.1, 3.9), mat('#8f342c'), -1.2 + i * 0.6, 0.12, 0);
  }
  const puerta = nodo(s, 'puerta', -0.55, 0.4, -1.63);
  malla(puerta, caja(1.1, 1.7, 0.14), viga, 0.55, 0.85, 0);
  malla(puerta, bola(0.09, 10), mat('#ffd24a', { metalness: 0.8 }), 0.9, 0.85, -0.12);
  for (const x of [-1.35, 1.35]) {
    malla(s, caja(0.8, 0.8, 0.08), mat('#ffd98a', { emissive: '#a8741c' }), x, 1.75, -1.62);
    for (const [w, h] of [[0.96, 0.1], [0.1, 0.96]]) malla(s, caja(w, h, 0.14), viga, x, 1.75, -1.64);
    malla(s, caja(1, 0.18, 0.3), viga, x, 1.25, -1.7);
  }
  malla(s, caja(0.6, 1.6, 0.6), piedra, 1.2, 3.9, 0.7);
  const humo = [0, 1, 2].map(i => { const h = nodo(s, `humo_${i}`, 1.2, 4.8, 0.7); malla(h, bola(0.3, 12), mat('#d8dbe8', { roughness: 1 })); return h; });
  const pistas = {};
  humo.forEach((_, i) => {
    const claves = k => Array.from({ length: 13 }, (_, j) => { const t = j / 12, f = (t + i / 3) % 1; return k(t, f); });
    pistas[`humo_${i}`] = { p: claves((t, f) => [t, f * 0.6, f * 1.8, 0]), s: claves((t, f) => { const e = Math.sin(f * Math.PI) * 0.9 + 0.1; return [t, e, e, e]; }) };
  });
  return { escena: s, clips: [
    clip(s, 'humo', 3, pistas),
    clip(s, 'abrir', 1.2, { puerta: { r: [[0, 0, 0, 0], [0.7, 0, 1.9, 0], [1, 0, 1.75, 0]] } }),
  ] };
}

function cofre() {
  const s = new THREE.Group(), madera = mat('#9a6234'), hierro = mat('#575d70', { metalness: 0.7, roughness: 0.35 }), oro = mat('#ffc93c', { metalness: 0.85, roughness: 0.25 });
  malla(s, caja(3, 1.4, 2), madera, 0, 0.7, 0);
  for (const x of [-1.2, 0, 1.2]) malla(s, caja(0.22, 1.46, 2.08), hierro, x, 0.7, 0);
  for (let i = 0; i < 26; i++) malla(s, cil(0.2, 0.2, 0.08, 12), oro, Math.sin(i * 7) * 1.2, 1.38 + (i % 3) * 0.05, Math.cos(i * 4.3) * 0.7).rotation.z = Math.sin(i) * 0.4;
  malla(s, new THREE.OctahedronGeometry(0.3), mat('#4ad8ff', { emissive: '#0a5a86', roughness: 0.1 }), 0.4, 1.65, -0.2);
  const tapa = nodo(s, 'tapa', 0, 1.42, 1);
  const media = (r, largo) => { const g = new THREE.CylinderGeometry(r, r, largo, 24, 4, false, 0, Math.PI); g.rotateZ(Math.PI / 2); return g; };
  malla(tapa, media(1, 3), madera, 0, 0, -1).scale.y = 0.75;
  for (const x of [-1.2, 0, 1.2]) malla(tapa, media(1.04, 0.22), hierro, x, 0, -1).scale.y = 0.75;
  malla(tapa, caja(3.06, 0.14, 2.06), hierro, 0, 0, -1);
  malla(tapa, caja(0.5, 0.6, 0.14), oro, 0, -0.1, -2.05);
  return { escena: s, clips: [clip(s, 'abrir', 1.4, { tapa: { r: [[0, 0, 0, 0], [0.15, -0.08, 0, 0], [0.65, 2.1, 0, 0], [0.85, 1.85, 0, 0], [1, 1.95, 0, 0]] } })] };
}

function pocion() {
  const s = new THREE.Group(), frasco = nodo(s, 'frasco', 0, 0.3, 0);
  // el líquido es opaco; el vidrio se sugiere con el cuello y los brillos, así se ve en cualquier motor
  malla(frasco, bola(1.3, 40), mat('#e8366a', { roughness: 0.12, emissive: '#4a0620' }), 0, 1.3, 0);
  malla(frasco, cil(0.42, 0.55, 0.9, 24), mat('#cfe8ff', { roughness: 0.08, metalness: 0.2 }), 0, 2.8, 0);
  malla(frasco, new THREE.TorusGeometry(0.5, 0.14, 10, 28), mat('#e8c25a', { metalness: 0.8, roughness: 0.3 }), 0, 2.45, 0).rotation.x = Math.PI / 2;
  malla(frasco, cil(0.52, 0.52, 0.2, 24), mat('#cfe8ff', { roughness: 0.08 }), 0, 3.3, 0);
  malla(frasco, cil(0.4, 0.33, 0.5, 16), mat('#a5713f', { roughness: 0.95 }), 0, 3.6, 0);
  malla(frasco, bola(0.26, 12), mat('#ffffff', { emissive: '#777777' }), -0.55, 1.85, -1.02);
  malla(frasco, bola(0.12, 10), mat('#ffffff', { emissive: '#777777' }), -0.82, 1.4, -0.93);
  malla(frasco, caja(0.95, 0.75, 0.1), mat('#f2e3bc'), 0, 1.1, -1.29);
  for (const [w, h] of [[0.16, 0.5], [0.5, 0.16]]) malla(frasco, caja(w, h, 0.08), mat('#c4234f'), 0, 1.1, -1.35);
  return { escena: s, clips: [clip(s, 'flotar', 2.4, { frasco: {
    p: [[0, 0, 0, 0], [0.5, 0, 0.45, 0], [1, 0, 0, 0]],
    r: [[0, 0, 0, 0], [0.25, 0, Math.PI / 2, 0.08], [0.5, 0, Math.PI, 0], [0.75, 0, Math.PI * 1.5, -0.08], [1, 0, Math.PI * 2, 0]] } })] };
}

export const NUEVOS = {
  limo: { nombre: 'Limo', grupo: 'Enemigos', crear: limo },
  esqueleto: { nombre: 'Esqueleto', grupo: 'Enemigos', crear: esqueleto },
  roble: { nombre: 'Roble', grupo: 'Escenario', crear: roble },
  cabana: { nombre: 'Cabaña', grupo: 'Escenario', crear: cabana },
  cofre: { nombre: 'Cofre', grupo: 'Objetos', crear: cofre },
  pocion: { nombre: 'Poción', grupo: 'Objetos', crear: pocion },
};
