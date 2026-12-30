// Los héroes pixel en 3D: cada pieza del muñeco es un nodo animado con las mismas poses.
import * as THREE from 'three';
import { PERSONAJES, ANIMACIONES, piezas } from './motor.js';

const E = 0.12, Y = new THREE.Vector3(0, 1, 0);
const v3 = a => new THREE.Vector3(...a).multiplyScalar(E);

function capsula(r1, r2, largo) {
  const puntos = [];
  for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; puntos.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r1), Math.sin(a) * r1 - largo / 2)); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; puntos.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r2), Math.sin(a) * r2 + largo / 2)); }
  return new THREE.LatheGeometry(puntos, 10);
}

export function heroe3d(quien) {
  const mats = new Map();
  const material = color => {
    if (!mats.has(color)) mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
    return mats.get(color);
  };
  const cuadros = [];
  for (const [anim, info] of Object.entries(ANIMACIONES))
    for (let i = 0; i < info.cuadros; i++) {
      const { lista, pose } = piezas(quien, anim, i);
      cuadros.push({ anim, i, pose, solidas: lista.filter(p => p.t !== 'ojo'), ojos: lista.filter(p => p.t === 'ojo') });
    }
  const escena = new THREE.Group(), raiz = new THREE.Group(); escena.name = quien; raiz.name = 'raiz';
  const frente = new THREE.Group(); frente.rotation.y = Math.PI; frente.add(raiz); escena.add(frente);

  const total = Math.max(...cuadros.map(c => c.solidas.length)), nodos = [];
  for (let k = 0; k < total; k++) {
    const p = (cuadros.find(c => c.solidas[k]) ?? cuadros[0]).solidas[k];
    let geo, largo = 1;
    if (p.t === 'bola') geo = new THREE.SphereGeometry(1, 14, 10);
    else { largo = Math.max(0.05, v3(p.a).distanceTo(v3(p.b))); geo = capsula(p.r1 * E, p.r2 * E, largo); }
    const color = p.mat.tonos ? new THREE.Color().setRGB(...p.mat.tonos[1].map(c => c / 255), THREE.SRGBColorSpace).getHex() : 0xffffff;
    const m = new THREE.Mesh(geo, material(color)); m.name = `pieza_${k}`; raiz.add(m);
    nodos.push({ m, largo });
  }
  const ojos = [-1, 1].map((l, k) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), material(0x241430)); m.name = `ojo_${k}`; raiz.add(m); return m;
  });

  const colocar = c => {
    nodos.forEach(({ m, largo }, k) => {
      const p = c.solidas[k];
      if (!p) { m.scale.setScalar(0); return; }
      if (p.t === 'bola') { m.position.copy(v3(p.c)); m.scale.set(...p.r).multiplyScalar(E); m.quaternion.identity(); }
      else {
        const a = v3(p.a), b = v3(p.b), d = b.clone().sub(a), l = d.length();
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(Y, l > 1e-4 ? d.divideScalar(l) : Y);
        m.scale.set(1, Math.max(0.05, l) / largo, 1);
      }
    });
    const cerrados = c.pose.ojos === 'cerrados';
    ojos.forEach((m, k) => {
      const o = c.ojos[k];
      if (!o) { m.scale.setScalar(0); return; }
      m.position.copy(v3(o.c)); m.scale.set(1.25, cerrados ? 0.3 : 1.6, 0.8).multiplyScalar(E);
    });
    const caida = c.pose.caida;
    raiz.position.set(c.pose.temblor * 0.6 * E, (c.pose.salto + Math.sin(caida) * 7) * E, c.pose.retro * E);
    raiz.rotation.x = -caida;
  };

  const objetos = [raiz, ...nodos.map(n => n.m), ...ojos];
  const clips = Object.entries(ANIMACIONES).map(([anim, info]) => {
    const suyos = cuadros.filter(c => c.anim === anim), tiempos = [];
    const datos = objetos.map(() => ({ p: [], q: [], s: [] }));
    const vuelta = info.bucle ? [...suyos, suyos[0]] : suyos;
    vuelta.forEach((c, i) => {
      tiempos.push(i / info.fps); colocar(c);
      objetos.forEach((o, k) => { datos[k].p.push(...o.position.toArray()); datos[k].q.push(...o.quaternion.toArray()); datos[k].s.push(...o.scale.toArray()); });
    });
    const pistas = objetos.flatMap((o, k) => [
      new THREE.VectorKeyframeTrack(`${o.name}.position`, tiempos, datos[k].p),
      new THREE.QuaternionKeyframeTrack(`${o.name}.quaternion`, tiempos, datos[k].q),
      new THREE.VectorKeyframeTrack(`${o.name}.scale`, tiempos, datos[k].s),
    ]);
    return new THREE.AnimationClip(anim, tiempos.at(-1), pistas);
  });
  colocar(cuadros[0]);
  return { escena, clips };
}

export const HEROES = Object.fromEntries(Object.entries(PERSONAJES).map(([k, v]) => [k, { nombre: v.nombre, grupo: 'Héroes', crear: () => heroe3d(k) }]));
