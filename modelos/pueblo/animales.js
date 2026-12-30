// Animales del pueblo: modelos 3D con nodos animados que se fotografían a sprites pixel art.
import * as THREE from 'three';

const mat = color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
function pieza(padre, geo, color, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); padre.add(m); return m; }
function bola(padre, color, x, y, z, rx, ry, rz) { const m = pieza(padre, new THREE.SphereGeometry(1, 14, 10), color, x, y, z); m.scale.set(rx, ry, rz); return m; }
function nodo(padre, nombre, x, y, z) { const n = new THREE.Group(); n.name = nombre; n.position.set(x, y, z); padre.add(n); return n; }
function palo(padre, color, a, b, r1, r2 = r1) {
  const d = b.clone().sub(a), m = pieza(padre, new THREE.CylinderGeometry(r2, r1, d.length(), 8), color);
  m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// pistas: { nodo: t => [rx, ry, rz, dy] }
function clip(escena, nombre, dur, pistas, n = 16) {
  const tracks = [];
  for (const [quien, f] of Object.entries(pistas)) {
    const o = escena.getObjectByName(quien), tiempos = [], q = [], p = [];
    for (let i = 0; i <= n; i++) {
      const [rx = 0, ry = 0, rz = 0, dy = 0] = f(i / n);
      tiempos.push(i / n * dur);
      q.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)).toArray());
      p.push(o.position.x, o.position.y + dy, o.position.z);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${quien}.quaternion`, tiempos, q), new THREE.VectorKeyframeTrack(`${quien}.position`, tiempos, p));
  }
  return new THREE.AnimationClip(nombre, dur, tracks);
}
const S = Math.sin, T = Math.PI * 2;

// cuadrúpedo genérico: frente hacia -Z, pies en y = 0
function cuadrupedo(o) {
  const e = new THREE.Group(), cuerpo = nodo(e, 'cuerpo', 0, o.pata, 0);
  const [ancho, alto, largo] = o.tronco;
  bola(cuerpo, o.color, 0, alto * 0.7, 0, ancho, alto, largo);
  if (o.panza) bola(cuerpo, o.panza, 0, alto * 0.45, 0, ancho * 0.85, alto * 0.7, largo * 0.85);
  const cuello = nodo(cuerpo, 'cuello', 0, alto, -largo * 0.75);
  const [cy, cz] = o.cuello;
  palo(cuello, o.color, V(0, -alto * 0.2, 0.05), V(0, cy, cz), o.grosor * 1.35, o.grosor);
  const cabeza = nodo(cuello, 'cabeza', 0, cy, cz);
  const h = o.cabeza;
  bola(cabeza, o.color, 0, h * 0.2, 0, h * 0.85, h * 0.85, h);
  bola(cabeza, o.hocico ?? o.color, 0, 0, -h * (o.morro ?? 1), h * 0.55, h * 0.5, h * 0.65);
  bola(cabeza, '#1a0e0a', 0, h * 0.05, -h * ((o.morro ?? 1) + 0.6), h * 0.22, h * 0.18, h * 0.14);
  for (const l of [-1, 1]) {
    bola(cabeza, '#160c0a', l * h * 0.72, h * 0.4, -h * 0.45, h * 0.14, h * 0.18, h * 0.14);
    const oreja = pieza(cabeza, new THREE.ConeGeometry(h * 0.3, h * o.oreja, 6), o.oscuro, l * h * 0.55, h * (0.75 + o.oreja * 0.3), h * 0.15);
    oreja.rotation.z = -l * (o.caida ?? 0.3);
    if (o.cuernos) palo(cabeza, o.cuernos, V(l * h * 0.3, h * 0.85, 0), V(l * h * 0.6, h * 1.9, h * 0.8), h * 0.16, h * 0.04);
  }
  if (o.barba) pieza(cabeza, new THREE.ConeGeometry(h * 0.25, h * 0.9, 6), o.barba, 0, -h * 0.75, -h * 0.6).rotation.x = Math.PI;
  if (o.joroba) { bola(cuerpo, o.color, 0, alto * 1.55, 0.08, ancho * 0.75, alto * 0.75, largo * 0.45); bola(cuerpo, '#a8322c', 0, alto * 1.75, 0.08, ancho * 0.85, alto * 0.45, largo * 0.36); bola(cuerpo, '#e8b040', 0, alto * 1.42, 0.08, ancho * 0.98, alto * 0.14, largo * 0.4); }
  if (o.manchas) for (let i = 0; i < 4; i++) bola(cuerpo, o.manchas, (i % 2 ? 1 : -1) * ancho * 0.82, alto * (0.8 + (i % 3) * 0.2), largo * (i * 0.34 - 0.5), ancho * 0.25, alto * 0.35, largo * 0.2);
  const cola = nodo(cuerpo, 'cola', 0, alto * 1.1, largo * 0.9);
  palo(cola, o.oscuro, V(0, 0, 0), V(0, o.cola[0], o.cola[1]), o.grosor * 0.4, o.grosor * 0.2);
  const patas = [];
  for (const [nombre, x, z] of [['di', -1, -1], ['dd', 1, -1], ['ti', -1, 1], ['td', 1, 1]]) {
    const p = nodo(e, `pata_${nombre}`, x * ancho * 0.62, o.pata + alto * 0.35, z * largo * 0.58);
    palo(p, o.color, V(0, 0.05, 0), V(0, -o.pata - alto * 0.35 + 0.05, 0), o.grosor * 0.75, o.grosor * 0.5);
    bola(p, o.oscuro, 0, -o.pata - alto * 0.35 + o.grosor * 0.35, -o.grosor * 0.15, o.grosor * 0.62, o.grosor * 0.38, o.grosor * 0.75);
    patas.push(p.name);
  }
  const andar = {};
  patas.forEach((n, i) => { andar[n] = t => [S(t * T + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45]; });
  const baja = o.baja ?? 1.5;
  return {
    escena: e, clips: [
      clip(e, 'reposo', 2.4, { cuello: t => [S(t * T) * 0.05], cabeza: t => [0, S(t * T) * 0.35], cola: t => [0, 0, S(t * T * 2) * 0.35], cuerpo: t => [0, 0, 0, S(t * T) * 0.02] }),
      clip(e, 'caminar', o.paso ?? 1, { ...andar, cuerpo: t => [0, 0, 0, Math.abs(S(t * T)) * o.pata * 0.06], cuello: t => [S(t * T * 2) * 0.08], cola: t => [0, 0, S(t * T) * 0.3] }),
      clip(e, 'comer', 2.8, { cuello: t => [-baja * Math.min(1, S(t * Math.PI) * 1.8)], cabeza: t => [S(t * T * 4) * 0.12 + 0.4 * S(t * Math.PI)], cola: t => [0, 0, S(t * T * 2) * 0.3] }),
    ],
  };
}

function ave(o) {
  const e = new THREE.Group(), r = o.radio, cuerpo = nodo(e, 'cuerpo', 0, o.pata, 0);
  bola(cuerpo, o.color, 0, r * 0.8, 0, r * 0.8, r * 0.85, r * 1.15);
  const cuello = nodo(cuerpo, 'cuello', 0, r * 1.2, -r * 0.8);
  palo(cuello, o.cuello, V(0, -r * 0.3, 0.02), V(0, r * o.alto, -r * 0.35), r * 0.3, r * 0.2);
  const cabeza = nodo(cuello, 'cabeza', 0, r * o.alto, -r * 0.35);
  bola(cabeza, o.cabeza, 0, r * 0.1, 0, r * 0.38, r * 0.38, r * 0.42);
  const pico = pieza(cabeza, new THREE.ConeGeometry(r * 0.17, r * 0.55, 6), o.pico, 0, 0, -r * 0.6); pico.rotation.x = -Math.PI / 2;
  for (const l of [-1, 1]) bola(cabeza, '#140a08', l * r * 0.33, r * 0.2, -r * 0.15, r * 0.08, r * 0.1, r * 0.08);
  if (o.cresta) bola(cabeza, o.cresta, 0, r * 0.52, 0, r * 0.1, r * 0.22, r * 0.28);
  const cola = pieza(cuerpo, new THREE.ConeGeometry(r * 0.55, r * 1.3, 6), o.oscuro, 0, r * 1.1, r * 1.25); cola.rotation.x = 1.0; cola.scale.z = 0.4;
  for (const [n, l] of [['ala_i', -1], ['ala_d', 1]]) {
    const a = nodo(cuerpo, n, l * r * 0.68, r * 1.15, 0);
    bola(a, o.oscuro, l * r * o.ala * 0.45, -r * 0.1, r * 0.15, r * o.ala * 0.55, r * 0.12, r * 0.7);
    a.rotation.z = -l * 1.25;
  }
  for (const [n, l] of [['pata_i', -1], ['pata_d', 1]]) {
    const p = nodo(e, n, l * r * 0.35, o.pata + r * 0.2, 0);
    palo(p, o.pico, V(0, 0, 0), V(0, -o.pata - r * 0.2, 0), r * 0.09);
    bola(p, o.pico, 0, -o.pata - r * 0.2 + 0.015, -r * 0.18, r * 0.2, r * 0.06, r * 0.3);
  }
  const plegada = l => () => [0, 0, -l * 1.25];
  const quietas = { ala_i: plegada(-1), ala_d: plegada(1) };
  return {
    escena: e, clips: [
      clip(e, 'reposo', 2, { ...quietas, cabeza: t => [0, S(t * T) * 0.6] }),
      clip(e, 'caminar', 0.6, { ...quietas, pata_i: t => [S(t * T) * 0.6], pata_d: t => [-S(t * T) * 0.6], cuello: t => [S(t * T * 2) * 0.2] }),
      clip(e, 'comer', 1.4, { ...quietas, cuello: t => [-1.5 * Math.max(0, S(t * T * 2))] }),
      clip(e, 'volar', 0.7, { ala_i: t => [0, 0, -S(t * T) * 0.85], ala_d: t => [0, 0, S(t * T) * 0.85], pata_i: () => [1.1], pata_d: () => [1.1], cuerpo: t => [0, 0, 0, -S(t * T) * r * 0.15] }),
    ],
  };
}

export const ANIMALES = {
  camello: () => cuadrupedo({ color: '#c98f4e', panza: '#e0b378', oscuro: '#7a4f2c', hocico: '#e0b378', tronco: [0.42, 0.45, 0.85], pata: 0.95, cuello: [0.85, -0.55], cabeza: 0.22, morro: 1.15, oreja: 0.6, grosor: 0.14, cola: [-0.55, 0.2], joroba: true, baja: 2.1, paso: 1.5 }),
  cabra: () => cuadrupedo({ color: '#e8e0d0', oscuro: '#5a4438', manchas: '#8a5a38', tronco: [0.27, 0.28, 0.45], pata: 0.4, cuello: [0.32, -0.22], cabeza: 0.17, oreja: 0.9, caida: 1.2, cuernos: '#b09668', barba: '#d8cdb8', grosor: 0.085, cola: [0.2, 0.12], paso: 0.8 }),
  perro: () => cuadrupedo({ color: '#b06a2c', panza: '#f0ddc0', oscuro: '#4a2a18', hocico: '#f0ddc0', tronco: [0.21, 0.22, 0.4], pata: 0.3, cuello: [0.24, -0.16], cabeza: 0.17, oreja: 1.1, caida: 0.7, grosor: 0.07, cola: [0.32, 0.22], paso: 0.55, baja: 1.3 }),
  gato: () => cuadrupedo({ color: '#4a4650', panza: '#d8d2cc', oscuro: '#26232c', hocico: '#d8d2cc', tronco: [0.14, 0.15, 0.28], pata: 0.18, cuello: [0.15, -0.09], cabeza: 0.14, morro: 0.65, oreja: 0.9, grosor: 0.048, cola: [0.45, 0.14], paso: 0.6, baja: 1.1 }),
  gallina: () => ave({ color: '#f4ead8', oscuro: '#c8a880', cuello: '#f4ead8', cabeza: '#f4ead8', pico: '#e89a20', cresta: '#d8301c', radio: 0.22, pata: 0.11, alto: 0.45, ala: 0.9 }),
  gallina_roja: () => ave({ color: '#a85a28', oscuro: '#5a2a14', cuello: '#c87830', cabeza: '#c87830', pico: '#e8b020', cresta: '#d8301c', radio: 0.22, pata: 0.11, alto: 0.45, ala: 0.9 }),
  buitre: () => ave({ color: '#4a3428', oscuro: '#2a1c18', cuello: '#d8a890', cabeza: '#c8806c', pico: '#d8b060', radio: 0.3, pata: 0.22, alto: 1.4, ala: 2.6 }),
};
