// Motor de sprites pixel art 2.5D: cada personaje es un muñeco 3D de elipsoides y cápsulas
// que se pinta a 64x64 con sombreado por tonos y contorno. Sirve en el navegador y en Node.
export const LADO = 64;
export const ANCLA = [32, 59];                       // pies del personaje dentro del cuadro
export const DIRECCIONES = ['abajo', 'izquierda', 'derecha', 'arriba'];
export const ANIMACIONES = {
  reposo:  { cuadros: 4,  fps: 5,  bucle: true },
  caminar: { cuadros: 8,  fps: 10, bucle: true },
  correr:  { cuadros: 8,  fps: 14, bucle: true },
  saltar:  { cuadros: 6,  fps: 10, bucle: false },
  atacar:  { cuadros: 6,  fps: 12, bucle: false },
  dano:    { cuadros: 3,  fps: 9,  bucle: false },
  caer:    { cuadros: 6,  fps: 9,  bucle: false },
  cargar:  { cuadros: 12, fps: 9,  bucle: false },
  aura:    { cuadros: 6,  fps: 12, bucle: true },
};

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
// material = [sombra, base, luz, brillo] + color de contorno
const M = (sombra, base, luz, brillo, linea) => ({ tonos: [sombra, base, luz, brillo].map(hex), linea: hex(linea) });

const PIEL = M('#c9785e', '#f2ae85', '#ffcfa6', '#ffe6c6', '#6b2f33');

export const PERSONAJES = {
  guerrero: {
    nombre: 'Dorián', clase: 'Guerrero', grito: '¡HAAAAA!',
    mat: {
      piel: PIEL,
      pelo: M('#8a3d22', '#c4652a', '#ef9440', '#ffc468', '#47180f'),
      poder: M('#e89a12', '#ffd23a', '#fff07a', '#ffffd8', '#9a5200'),
      ropa: M('#a9adc4', '#dfe3ee', '#f7f9ff', '#ffffff', '#3d3f5c'),
      adorno: M('#b86f0e', '#f0ae1e', '#ffd84a', '#fff3a8', '#5c2f00'),
      tela: M('#8f1f34', '#cf3347', '#ee5a58', '#ff8a74', '#40081a'),
      pierna: M('#3f4266', '#5c6190', '#7d84b4', '#a3abd4', '#1d1e36'),
      bota: M('#5c3322', '#8b5130', '#b87442', '#dc9a60', '#2a1410'),
      metal: M('#7186a8', '#b9cbe4', '#e6f0ff', '#ffffff', '#27324c'),
    },
    aura: ['#fffbd0', '#ffd93a', '#ff9a12'],
    peinado: 'picos', arma: 'espada', hombreras: true,
  },
  maga: {
    nombre: 'Selene', clase: 'Maga', grito: '¡YAAAAH!',
    mat: {
      piel: PIEL,
      pelo: M('#b63d78', '#e9649f', '#ff93bd', '#ffc4da', '#5a1240'),
      poder: M('#e870c8', '#ffaef0', '#ffdcfb', '#ffffff', '#8c2a86'),
      ropa: M('#12808f', '#1fb8bd', '#4fdfd4', '#a6fff0', '#06343f'),
      adorno: M('#b86f0e', '#f0ae1e', '#ffd84a', '#fff3a8', '#5c2f00'),
      tela: M('#c24b8a', '#f477ae', '#ffa3c6', '#ffd0e0', '#561438'),
      pierna: M('#0c5a70', '#14808f', '#22a6aa', '#55d0c6', '#052a36'),
      bota: M('#6a2a6a', '#96418c', '#c465ac', '#e99ace', '#2e0c34'),
      metal: M('#7a4526', '#a9683a', '#d0915a', '#efc08a', '#321808'),
      magia: M('#2fc4e8', '#84f4ff', '#d4ffff', '#ffffff', '#0a5a86'),
    },
    aura: ['#f4ffff', '#6cf6ee', '#e85fd0'],
    peinado: 'largo', arma: 'baston', sombrero: true, tunica: true,
  },
  arquero: {
    nombre: 'Tilo', clase: 'Arquero', grito: '¡HYAAAA!',
    mat: {
      piel: PIEL,
      pelo: M('#8c5a28', '#bf8438', '#e2ac55', '#f8d488', '#44260c'),
      poder: M('#8fcf1e', '#c8ff3c', '#eaff92', '#ffffe0', '#3f7000'),
      ropa: M('#4f8f24', '#7cc42e', '#aee64a', '#dcff8a', '#1d3d0c'),
      adorno: M('#c9a870', '#f2dca4', '#fff2cc', '#ffffee', '#6a4c22'),
      tela: M('#c9b383', '#efe0b4', '#fff6d8', '#ffffff', '#6a5430'),
      pierna: M('#6a4a2c', '#94693c', '#bb8c52', '#dcb274', '#301e0e'),
      bota: M('#4c2c1c', '#764428', '#a06238', '#c68a54', '#220f08'),
      metal: M('#7a4a20', '#ab6c2c', '#d8953e', '#f4bf66', '#351a04'),
    },
    aura: ['#fbffe0', '#c4ff3a', '#3fc46a'],
    peinado: 'coleta', arma: 'arco', carcaj: true,
  },
};

// ---------- poses ----------
const seno = Math.sin, coseno = Math.cos, TAU = Math.PI * 2;
const mezcla = (a, b, t) => a + (b - a) * t;

function poseBase() {
  return {
    salto: 0, agacha: 0, inclina: 0, cabeza: 0, temblor: 0, retro: 0,
    pI: { gira: 0, rodilla: 0, abre: 0 }, pD: { gira: 0, rodilla: 0, abre: 0 },
    bI: { gira: 0.05, abre: 0.28, codo: 0.35 }, bD: { gira: 0.05, abre: 0.28, codo: 0.35 },
    arma: 0.9, boca: 0, ojos: 'abiertos', poder: 0, aura: 0, capa: 0, caida: 0,
    tajo: null, magia: 0, proyectil: 0, tension: 0, flecha: -1, destello: 0, piedras: 0, onda: 0,
  };
}

export function pose(anim, i, quien) {
  const p = poseBase();
  const n = ANIMACIONES[anim].cuadros, t = i / n, c = seno(t * TAU);
  const arma = PERSONAJES[quien].arma;
  if (arma === 'espada') { p.bD = { gira: 0.25, abre: 0.34, codo: 0.55 }; p.arma = 0.55; }
  if (arma === 'baston') { p.bD = { gira: 0.25, abre: 0.62, codo: 0.9 }; p.arma = 1.55; }
  if (arma === 'arco')   { p.bI = { gira: 0.25, abre: 0.3, codo: 0.6 }; }

  if (anim === 'reposo') {
    p.agacha = [0, 0.4, 0.9, 0.4][i]; p.capa = c * 0.1;
    p.bI.abre += c * 0.04; p.bD.abre += c * 0.04;
    if (i === 3) p.ojos = 'cerrados';
  }
  if (anim === 'caminar' || anim === 'correr') {
    const corre = anim === 'correr', amp = corre ? 1.0 : 0.62;
    p.pI.gira = c * amp; p.pD.gira = -c * amp;
    p.pI.rodilla = Math.max(0, coseno(t * TAU)) * (corre ? 1.7 : 0.9);
    p.pD.rodilla = Math.max(0, -coseno(t * TAU)) * (corre ? 1.7 : 0.9);
    p.salto = Math.abs(coseno(t * TAU)) * (corre ? 2 : 1);
    p.bI.gira += -c * amp * 0.9; p.bD.gira += c * amp * (arma === 'arco' ? 0.9 : 0.4);
    if (corre) { p.inclina = 0.3; p.bI.codo = 1.3; p.capa = 0.9 + c * 0.15; if (arma !== 'baston') p.bD.codo = 1.3; }
    else p.capa = 0.3 + c * 0.1;
  }
  if (anim === 'saltar') {
    p.salto = [0, 0, 5, 7, 5, 0][i];
    p.agacha = [1.5, 3.5, 0, 0, 0, 3][i];
    const k = [0.2, 0.5, 1.2, 1.6, 0.9, 0.3][i];
    p.pI.rodilla = k; p.pD.rodilla = k * 0.5; p.pI.gira = k * 0.6; p.pD.gira = k * 0.1;
    const alza = [-0.3, -0.6, 1.3, 1.6, 1.0, 0.3][i];
    p.bI.gira += alza; p.bI.abre += [0, 0, .4, .6, .4, 0][i];
    if (arma !== 'baston') p.bD.gira += alza * 0.7;
    p.capa = [0, 0, -0.1, 0.5, 1.1, 0.4][i];
  }
  if (anim === 'atacar') {
    p.ojos = 'fieros'; p.boca = i >= 2 && i <= 4 ? 1 : 0;
    p.pI.gira = [0, .1, .5, .55, .45, .15][i]; p.pD.gira = [0, -.2, -.4, -.45, -.35, -.1][i];
    p.agacha = [0.5, 1, 2.2, 2.5, 1.8, 0.6][i];
    if (arma === 'espada') {
      p.bD = { gira: [1.4, 2.7, 1.5, 0.6, 0.5, 0.3][i], abre: [.5, .35, .1, .15, .3, .34][i], codo: [.9, .7, .1, .2, .4, .5][i] };
      p.arma = [1.9, 2.5, 0.15, -0.55, -0.35, 0.3][i];
      p.inclina = [-.1, -.22, .25, .35, .25, .05][i];
      if (i === 2 || i === 3) p.tajo = i === 2 ? [2.4, 0.1] : [1.4, -0.7];
      p.bI = { gira: .8, abre: .35, codo: 1.2 };
    } else if (arma === 'baston') {
      p.bD = { gira: [.8, 1.7, 1.5, 1.45, 1.3, .5][i], abre: .25, codo: [1, .8, .15, .1, .3, .8][i] };
      p.arma = [1.5, 1.8, 0.45, 0.35, 0.6, 1.4][i];
      p.bI = { gira: [.3, .9, 1.5, 1.5, 1.2, .2][i], abre: .3, codo: .2 };
      p.magia = [.3, .8, 1, .6, .3, 0][i];
      p.proyectil = [0, 0, 0, 5, 12, 19][i];
    } else {
      p.bI = { gira: [1.0, 1.55, 1.55, 1.55, 1.45, .6][i], abre: .08, codo: .05 };
      p.tension = [.1, .6, 1, 0, 0, 0][i];
      p.bD = { gira: [1.0, 1.4, 1.35, 1.0, .8, .3][i], abre: [.1, .3, .45, .6, .5, .3][i], codo: [.6, 1.7, 2.3, 1.6, 1.0, .4][i] };
      p.flecha = [0, 0, 0, 9, 18, -1][i];
    }
  }
  if (anim === 'dano') {
    p.inclina = [-.38, -.3, -.1][i]; p.cabeza = [-.35, -.2, 0][i]; p.retro = [-3, -2.5, -1][i];
    p.ojos = 'dolor'; p.boca = 1; p.destello = i === 0 ? 1 : 0;
    p.bI.abre = [1.0, .8, .45][i]; p.bD.abre = [.9, .7, .45][i];
    p.pI.gira = .25; p.pD.gira = -.3; p.pD.rodilla = .4;
  }
  if (anim === 'caer') {
    p.ojos = i < 4 ? 'dolor' : 'cerrados'; p.boca = i < 3 ? 1 : 0;
    p.caida = [0.1, 0.45, 0.95, 1.57, 1.45, 1.57][i];
    p.salto = [0, 1, 2, 0, 1.5, 0][i];
    p.bI.abre = [.8, 1.1, 1.2, .9, .8, .6][i]; p.bD.abre = p.bI.abre;
    p.pI.gira = .3; p.pD.gira = -.15; p.destello = i === 0 ? 1 : 0;
  }
  if (anim === 'cargar' || anim === 'aura') {
    const k = anim === 'aura' ? 8 + (i % 4) : i;      // fase dentro de la carga
    p.ojos = k < 3 ? 'cerrados' : 'fieros';
    p.pI.abre = p.pD.abre = [.1, .18, .26, .3, .34, .36, .38, .4, .42, .42, .42, .42][k];
    p.agacha = [1.5, 3, 3.6, 3.8, 3.8, 4, 4.2, 0, 2, 2.4, 2, 2.4][k];
    const puños = { gira: -0.15, abre: 0.55, codo: 1.7 };
    p.bI = { ...puños }; p.bD = { ...puños };
    p.arma = arma === 'baston' ? 1.55 : -0.35;
    if (k < 7) {
      p.inclina = [.1, .22, .28, .3, .28, .25, .22][k];
      p.cabeza = [.2, .35, .3, .2, .1, 0, -.1][k];
      p.boca = [0, 0, 0, 1, 1, 2, 2][k];
      p.poder = [0, 0, .1, .3, .45, .6, .75][k];
      p.aura = [0, .15, .3, .4, .5, .6, .7][k];
      p.temblor = k >= 2 ? (k % 2 ? 1 : -1) : 0;
      p.piedras = k >= 2 ? (k - 1) / 5 : 0;
    } else {
      p.poder = 1; p.boca = 2; p.piedras = 1;
      p.aura = k === 7 ? 1.55 : 1 + (i % 2) * 0.12;
      p.inclina = k === 7 ? -.25 : -.05; p.cabeza = k === 7 ? -.4 : -.12;
      if (k === 7) { p.bI = { gira: -.2, abre: 1.35, codo: .5 }; p.bD = { gira: -.2, abre: 1.35, codo: .5 }; p.destello = 0.35; p.onda = 1; }
      if (k === 8) p.onda = 2;
      p.temblor = anim === 'aura' ? 0 : (k % 2 ? 1 : -1);
      if (anim === 'aura') { p.boca = i % 3 ? 1 : 2; p.capa = 0.7; }
    }
    p.capa = Math.max(p.capa, p.poder * 0.8 + seno(i * 2.4) * 0.15);
  }
  return p;
}

// ---------- pintor ----------
const LUZ = (() => { const v = [-0.45, 0.62, 0.64], l = Math.hypot(...v); return v.map(a => a / l); })();
const INCLINA_CAMARA = 0.28, cc = coseno(INCLINA_CAMARA), sc = seno(INCLINA_CAMARA);

class Lienzo {
  constructor() {
    this.z = new Float32Array(LADO * LADO).fill(-1e9);
    this.mat = new Array(LADO * LADO).fill(null);
    this.tono = new Int8Array(LADO * LADO);
    this.parte = new Int16Array(LADO * LADO);
  }
  punto(x, y, z, mat, parte, nx, ny, nz) {
    if (x < 0 || y < 0 || x >= LADO || y >= LADO) return;
    const k = y * LADO + x;
    if (z <= this.z[k]) return;
    const d = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2];
    this.z[k] = z; this.mat[k] = mat; this.parte[k] = parte;
    this.tono[k] = d < 0.22 ? 0 : d < 0.68 ? 1 : d < 0.93 ? 2 : 3;
  }
  elipsoide(sx, sy, z, rx, ry, rz, mat, parte) {
    for (let y = Math.floor(sy - ry); y <= Math.ceil(sy + ry); y++)
      for (let x = Math.floor(sx - rx); x <= Math.ceil(sx + rx); x++) {
        const u = (x + 0.5 - sx) / rx, v = (y + 0.5 - sy) / ry, q = 1 - u * u - v * v;
        if (q < 0) continue;
        const w = Math.sqrt(q);
        let nx = u / rx, ny = -v / ry, nz = w / rz; const l = Math.hypot(nx, ny, nz);
        this.punto(x, y, z + rz * w, mat, parte, nx / l, ny / l, nz / l);
      }
  }
}

// Convierte un punto local del personaje (x derecha, y arriba, z al frente) a pantalla.
function camara(dir, p) {
  const giroCaida = dir === 'izquierda' ? -1 : 1, ang = p.caida * giroCaida;
  const ca = coseno(ang), sa = seno(ang);
  return q => {
    const [x, y, z0] = q, z = z0 + p.retro;
    let vx, d;
    if (dir === 'abajo') { vx = -x; d = z; }
    else if (dir === 'arriba') { vx = x; d = -z; }
    else if (dir === 'izquierda') { vx = -z; d = -x; }
    else { vx = z; d = x; }
    let vy = y;
    if (p.caida) {                                     // caída: gira en el plano de la pantalla
      const rx = vx, ry = vy - 4;
      vx = rx * ca - ry * sa + giroCaida * seno(p.caida) * 17;
      vy = rx * sa + ry * ca + 4 + seno(p.caida) * 7;
    }
    vx += p.temblor * 0.6;
    return [ANCLA[0] + vx, ANCLA[1] - ((vy + p.salto) * cc - d * sc), d * cc + vy * sc];
  };
}

const suma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const haciaBrazo = (gira, abre, lado) => [seno(abre) * lado, -coseno(gira) * coseno(abre), seno(gira) * coseno(abre)];

function construir(quien, p, dir, grabar, soplo) {
  // viento: cuánto se desplaza un punto según lo suelto que esté (soplo va en ejes del personaje)
  const aire = (peso, fase = 0) => {
    if (!soplo) return [0, 0, 0];
    const o = peso * (1 + 0.3 * seno(soplo.f * TAU + fase));
    return [soplo.x * o, Math.abs(soplo.x + soplo.z) * o * 0.35 + seno(soplo.f * TAU * 2 + fase) * peso * 0.1, soplo.z * o * (soplo.z > 0 ? 0.45 : 1)];
  };
  const per = PERSONAJES[quien], M_ = per.mat;
  const lz = new Lienzo(), ver = camara(dir, p);
  const lateral = dir === 'izquierda' || dir === 'derecha';
  const tumbado = p.caida > 0.8;
  let parte = 0;
  const bola = (c, rx, ry, rz, mat, id = ++parte) => {
    grabar?.push({ t: 'bola', c: [...c], r: [rx, ry, rz], mat });
    const [sx, sy, z] = ver(c);
    let a = lateral ? rz : rx, b = ry; const f = lateral ? rx : rz;
    if (tumbado) [a, b] = [b, a];
    lz.elipsoide(sx, sy, z, a, b, f, mat, id);
  };
  const tubo = (a, b, r1, r2, mat, id = ++parte) => {
    grabar?.push({ t: 'tubo', a: [...a], b: [...b], r1, r2, mat });
    const pasos = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.4));
    for (let i = 0; i <= pasos; i++) {
      const t = i / pasos, r = mezcla(r1, r2, t);
      const [sx, sy, z] = ver([mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)]);
      lz.elipsoide(sx, sy, z, r, r, r, mat, id);
    }
  };

  // cadera y piernas: la pierna más baja toca el suelo
  const cadera = 12 - p.agacha;
  const piernas = [[-1, p.pI], [1, p.pD]].map(([lado, q]) => {
    const h = [lado * 3, cadera, 0];
    const muslo = [seno(q.abre) * lado, -coseno(q.gira) * coseno(q.abre), seno(q.gira)];
    const dobla = q.rodilla + p.agacha * 0.2;
    const rod = suma(h, muslo, 5);
    rod[2] += p.agacha * 0.45;
    const pie = suma(rod, [seno(q.abre) * lado, -coseno(q.gira - dobla), seno(q.gira - dobla)], 5);
    return { lado, h, rod, pie };
  });
  const bajo = Math.min(...piernas.map(l => l.pie[1]));
  const sube = 1.8 - bajo;
  for (const l of piernas) { l.h[1] += sube; l.rod[1] += sube; l.pie[1] += sube; }
  const base = cadera + sube;

  // tronco inclinado alrededor de la cadera
  const ci = coseno(p.inclina), si = seno(p.inclina);
  const tr = (x, y, z) => [x, base + y * ci - z * si, y * si + z * ci];

  for (const l of piernas) {
    const id = ++parte;
    tubo(l.h, l.rod, 2.3, 2.1, M_.pierna, id);
    tubo(l.rod, l.pie, 2.1, 1.9, M_.pierna, id);
    const idB = ++parte;
    tubo(suma(l.pie, [0, 2.2, 0]), l.pie, 2.4, 2.4, M_.bota, idB);
    bola(suma(l.pie, [0, -0.2, 1.3]), 2.6, 2.0, 3.4, M_.bota, idB);
    bola(suma(l.pie, [0, 2.4, 0]), 2.7, 0.9, 2.7, M_.adorno);
  }

  // torso
  const pecho = ++parte;
  tubo(tr(0, 1, 0), tr(0, 7.5, 0), 4.5, 5.0, M_.ropa, pecho);
  bola(tr(0, 1.2, 0), 4.9, 1.5, 4.6, M_.bota);                       // cinturón
  bola(tr(0, 1.2, 4.2), 1.4, 1.3, 1.1, M_.adorno);                   // hebilla
  if (per.tunica) {
    const falda = ++parte;
    for (let k = 0; k < 8; k++) bola(suma(tr(0, 1 - k, 0), aire(k * 0.36, k * 0.5)), 4.8 + k * 0.42, 1.3, 4.4 + k * 0.36, M_.ropa, falda);
    bola(suma(tr(0, -6.3, 0), aire(2.7, 3.5)), 8.0, 1.0, 7.1, M_.adorno);
  } else {
    bola(tr(0, -0.5, 0), 4.9, 2.6, 4.4, quien === 'guerrero' ? M_.tela : M_.ropa);
  }
  tubo(tr(-3.4, 8.2, 2.2), tr(0, 6, 4.6), 0.9, 0.9, M_.adorno, pecho + 500);
  tubo(tr(3.4, 8.2, 2.2), tr(0, 6, 4.6), 0.9, 0.9, M_.adorno, pecho + 500);
  if (quien === 'guerrero') bola(tr(0, 5.2, 4.7), 1.3, 1.3, 1.0, M_.tela);

  // capa
  if (quien !== 'maga') {
    const capa = ++parte;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, ancho = 4.6 + t * 2.4;
      const fondo = -3.6 - t * (1.2 + p.capa * 7) - p.capa * seno(t * 5 + p.capa * 9) * 0.6;
      const alto = 8.5 - t * (quien === 'guerrero' ? 14 : 10) * (1 - p.capa * 0.35);
      const v = aire(t * 8, t * 5), izq = suma(tr(-ancho, alto, fondo + 0.8), v), med = suma(tr(0, alto, fondo), v), dcha = suma(tr(ancho, alto, fondo + 0.8), v);
      tubo(izq, med, 1.2, 1.2, M_.tela, capa);
      tubo(med, dcha, 1.2, 1.2, M_.tela, capa);
    }
  }
  if (per.carcaj) {
    tubo(tr(-3.5, 1, -5.8), tr(2.5, 10, -5.8), 1.9, 2.1, M_.bota);
    for (const dx of [-1.2, 0.4, 2]) {
      const id = ++parte;
      tubo(tr(2.5 + dx, 10, -5.8), tr(3.5 + dx, 13.6, -5.8), 0.55, 0.55, M_.metal, id);
      bola(tr(3.6 + dx, 14, -5.8), 1.1, 1.3, 1.0, M_.adorno, id);
    }
  }

  // cabeza
  const cab = tr(0, 18.5, p.cabeza * 4);
  cab[1] -= Math.abs(p.cabeza) * 1.2;
  const h = (x, y, z) => [cab[0] + x, cab[1] + y - z * p.cabeza * 0.35, cab[2] + z];
  tubo(tr(0, 8, 0), h(0, -6, 0), 2, 2, M_.piel);
  bola(h(0, 0, 0), 8.4, 8.0, 7.8, M_.piel);
  for (const l of [-1, 1]) bola(h(l * 8, -1, -0.5), 1.5, 2.0, 1.4, M_.piel);

  // pelo: casquete y mechones; con poder se eriza y cambia de color
  const pelo = p.poder > 0.5 || (p.poder > 0.25 && Math.round(p.poder * 20) % 2) ? M_.poder : M_.pelo;
  const idP = ++parte;
  bola(h(0, 2.6, -1.6), 9.1, 7.2, 8.2, pelo, idP);
  bola(h(0, -1, -3.6), 8.4, 7.4, 6.0, pelo, idP);
  const mechon = (desde, hacia, largo, grosor, meta) => {
    const k = p.poder, arriba = meta ?? [hacia[0] * 0.55, 1, hacia[2] * 0.4 - 0.15];
    const d = [0, 1, 2].map(j => mezcla(hacia[j], arriba[j], k));
    const l = Math.hypot(...d) || 1, L = largo * (1 + k * 0.45);
    const punta = suma([0, 1, 2].map(j => desde[j] + d[j] / l * (meta ? largo : L)), aire(largo * (meta ? 0.7 : 0.55), desde[0] * 0.6));
    tubo(h(...desde), h(...punta), grosor, 0.45, pelo, idP);
  };
  // flequillo
  mechon([-4.6, 5.4, 5.0], [-0.55, -0.55, 0.45], 4.6, 2.2);
  mechon([-1.0, 6.2, 5.8], [-0.35, -0.75, 0.55], 4.2, 2.2);
  mechon([2.8, 6.0, 5.4], [0.6, -0.55, 0.45], 4.4, 2.2);
  if (per.peinado === 'picos') {
    [[-6, 5, 1, -1, .5, .2], [6, 5, 1, 1, .5, .2], [-4, 8, 0, -.7, 1, .1], [0, 9, 1, -.1, 1, .45], [4, 8, 0, .75, 1, .1],
     [-6, 4, -4, -1, .35, -.7], [6, 4, -4, 1, .35, -.7], [0, 6, -7, 0, .5, -1], [-3, 2, -7, -.4, -.25, -1], [3, 2, -7, .4, -.25, -1]]
      .forEach(([x, y, z, a, b, c]) => mechon([x, y, z], [a, b, c], 5.4, 2.8));
    for (const l of [-1, 1]) mechon([l * 7.6, 2, 0.4], [l * 0.2, -1, -0.1], 4.6, 1.8);
  } else if (per.peinado === 'largo') {
    for (const x of [-6, -3, 0, 3, 6]) mechon([x, -1, -5.4], [x * 0.04, -1, -0.2 - p.capa * 0.5], 11.5, 3.0, [x * 0.22, -0.35, -1]);
    for (const l of [-1, 1]) mechon([l * 7.8, 2, -0.8], [l * 0.22, -1, -0.1], 10.5, 2.1, [l * 1.4, -0.15, -0.5]);
  } else {
    for (const l of [-1, 1]) mechon([l * 7.6, 2.5, 0.2], [l * 0.25, -1, -0.1], 5.6, 2.0);
    mechon([-4, 7, -1], [-0.6, 0.8, -0.3], 3.6, 2.4); mechon([3, 7.6, 0], [0.4, 0.9, 0], 3.4, 2.4);
    bola(h(0, 3.5, -8.6), 2.3, 2.3, 2.0, M_.adorno);
    mechon([0, 3, -9.4], [0.05, -0.7, -0.75 - p.capa * 0.4], 9, 3.0);
    bola(h(0, 4.4, -0.4), 9.0, 1.25, 8.6, M_.ropa);                  // cinta
  }
  if (per.sombrero) {
    const alza = p.poder * 1.6, s = ++parte;
    bola(h(0, 6.4 + alza, -1.2), 12.6, 1.5, 11.4, M_.ropa, s);
    bola(h(0, 8 + alza, -1.6), 7.7, 1.7, 7.4, M_.adorno);
    const cono = ++parte;
    tubo(h(0, 8.6 + alza, -1.6), h(0.6, 13.5 + alza, -2.8), 6.6, 3.6, M_.ropa, cono);
    tubo(h(0.6, 13.5 + alza, -2.8), suma(h(3.6, 16.6 + alza, -5.4 - p.capa * 2), aire(4, 1)), 3.6, 0.8, M_.ropa, cono);
    bola(h(0, 8.6 + alza, 5.6), 1.8, 1.8, 1.0, M_.magia);
  }

  // brazos
  const manos = [[-1, p.bI], [1, p.bD]].map(([lado, q]) => {
    const hombro = tr(lado * 5.3, 7.2, 0);
    const codo = suma(hombro, haciaBrazo(q.gira + p.inclina * 0.3, q.abre, lado), 4.6);
    const mano = suma(codo, haciaBrazo(q.gira + q.codo, q.abre * 0.5, lado), 4.4);
    const id = ++parte;
    tubo(hombro, codo, 2.2, 1.8, M_.ropa, id);
    tubo(codo, mano, 1.7, 1.5, M_.piel, id);
    tubo(suma(codo, haciaBrazo(q.gira + q.codo, q.abre * 0.5, lado), 1.4), suma(codo, haciaBrazo(q.gira + q.codo, q.abre * 0.5, lado), 2.8), 2.0, 1.9, M_.bota);
    bola(mano, 1.9, 1.9, 1.9, M_.piel);
    if (per.hombreras) { const s = ++parte; bola(suma(hombro, [lado * 0.6, 0.9, 0]), 3.3, 2.7, 3.3, M_.ropa, s); bola(suma(hombro, [lado * 0.7, -0.7, 0]), 3.4, 1.0, 3.4, M_.adorno); }
    return mano;
  });
  const [manoI, manoD] = manos;
  const fx = [];

  if (per.arma === 'espada') {
    const d = [0.12, seno(p.arma), coseno(p.arma)], id = ++parte;
    const guarda = suma(manoD, d, 2.2);
    tubo(suma(manoD, d, -2.2), guarda, 0.9, 0.9, M_.bota, id);
    bola(suma(manoD, d, -2.8), 1.3, 1.3, 1.3, M_.adorno);
    tubo(suma(guarda, [1, 0, 0], -3), suma(guarda, [1, 0, 0], 3), 1.0, 1.0, M_.adorno);
    const hoja = ++parte;
    tubo(suma(guarda, d, 1), suma(guarda, d, 12), 1.55, 1.4, M_.metal, hoja);
    tubo(suma(guarda, d, 12), suma(guarda, d, 15), 1.4, 0.4, M_.metal, hoja);
    // escudo en el brazo izquierdo
    const e = suma(manoI, [-1.2, 0.6, 0.8]);
    bola(e, 4.6, 5.4, 2.0, M_.adorno);
    bola(suma(e, [-0.3, 0, 0.9]), 3.3, 4.1, 1.8, M_.ropa);
    bola(suma(e, [-0.5, 0, 2.2]), 1.4, 1.6, 1.0, M_.tela);
    if (p.tajo) {
      const [a0, a1] = p.tajo;
      for (let k = 0; k <= 34; k++) {
        const t = k / 34, a = mezcla(a0, a1, t);
        for (let r = 11; r <= 17; r += 1) if (r > 17 - 6 * seno(Math.PI * Math.min(1, t * 0.8 + 0.2)))
          fx.push([suma([manoD[0] * 0.4, base + 8, 3], [0.3 * (1 - t) - 0.1, seno(a), coseno(a)], r), r > 15 ? '#ffffff' : '#ffe58a', 0.45 + 0.55 * t]);
      }
    }
  }
  if (per.arma === 'baston') {
    const d = [0.06, seno(p.arma), coseno(p.arma)], id = ++parte;
    const punta = suma(manoD, d, 13);
    tubo(suma(manoD, d, -8), punta, 1.0, 1.0, M_.metal, id);
    for (const l of [-1, 1]) tubo(punta, suma(suma(punta, d, 3), [l * 2.6, 0, 0]), 0.9, 0.7, M_.adorno);
    const orbe = suma(punta, d, 3.4);
    bola(orbe, 2.6, 2.6, 2.6, M_.magia);
    const brillo = p.magia + p.aura * 0.6;
    if (brillo > 0) for (let k = 0; k < 14; k++) {
      const a = k / 14 * TAU, r = 3.4 + brillo * 2.2 + (k % 2);
      fx.push([suma(orbe, [coseno(a) * r * (lateral ? 0 : 1), seno(a) * r, coseno(a) * r * (lateral ? 1 : 0)]), k % 2 ? '#ffffff' : per.aura[1], 0.8]);
    }
    if (p.proyectil) {
      const c = [manoD[0] * 0.3, base + 7, 9 + p.proyectil];
      bola(c, 3.6, 3.6, 3.6, M_.magia);
      for (let k = 1; k < 26; k++) fx.push([suma(c, [seno(k * 2.1) * 2.6, coseno(k * 3.3) * 2.6, -k * 0.45]), k % 3 ? per.aura[1] : per.aura[2], 1 - k / 30]);
    }
  }
  if (per.arma === 'arco') {
    const apunta = p.bI.gira > 1.2;
    const c = suma(manoI, [0, 0, 0.6]);
    const eje = apunta ? [0, 1, 0] : [0, coseno(0.5), seno(0.5)];
    const id = ++parte, puntas = [];
    for (const l of [-1, 1]) {
      let ant = c;
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, q = suma(suma(c, eje, l * t * 11), [0, 0, 1], 2.6 * seno(t * 2.2) - p.tension * 2.6 * t * t);
        tubo(ant, q, 1.05 - t * 0.4, 1.05 - t * 0.4, M_.metal, id); ant = q;
      }
      puntas.push(ant);
    }
    bola(c, 1.4, 2, 1.4, M_.adorno);
    const nock = apunta && p.tension ? [manoD[0] * 0.25 + c[0] * 0.75, c[1], c[2] - 2 - p.tension * 6] : suma(c, [0, 0, -0.2], 1);
    for (const q of puntas) for (let k = 0; k <= 20; k++)
      fx.push([[0, 1, 2].map(j => mezcla(q[j], nock[j], k / 20)), '#f4f4e8', 0.75]);
    if (p.flecha >= 0 && apunta) {
      const a = p.flecha ? [c[0], c[1], c[2] + p.flecha] : nock, fid = ++parte;
      tubo(a, suma(a, [0, 0, 11]), 0.7, 0.7, M_.adorno, fid);
      bola(suma(a, [0, 0, 12]), 1.3, 1.3, 2, M_.ropa, fid);
      if (p.flecha) for (let k = 1; k < 10; k++) fx.push([suma(a, [0, 0, -k]), per.aura[1], 1 - k / 10]);
    }
  }

  // cara: solo en los píxeles donde la cara queda a la vista
  const sello = (pt, filas, colores) => {
    if (filas.length === 3) grabar?.push({ t: 'ojo', c: [...pt], color: colores.i });
    const [sx, sy, z] = ver(pt), x0 = Math.round(sx - filas[0].length / 2), y0 = Math.round(sy - filas.length / 2);
    filas.forEach((fila, j) => [...fila].forEach((ch, i) => {
      if (ch === '.') return;
      const x = x0 + i, y = y0 + j, k = y * LADO + x;
      if (x < 0 || y < 0 || x >= LADO || y >= LADO || lz.z[k] > z + 1.6) return;
      lz.z[k] = z; lz.mat[k] = { fijo: hex(colores[ch]), linea: M_.piel.linea }; lz.parte[k] = 999;
    }));
  };
  if (dir !== 'arriba') {
    const brillante = p.poder > 0.6;
    const iris = brillante ? per.aura[1] : quien === 'guerrero' ? '#3a6fd8' : quien === 'maga' ? '#8a3fd0' : '#2f9a4a';
    const col = { n: '#2a1428', i: iris, b: '#ffffff', c: '#6b2f33', r: '#e8707c', m: '#5a1220', l: '#ff7a86' };
    for (const l of [-1, 1]) {
      if (lateral && l !== (dir === 'derecha' ? 1 : -1)) continue;
      const pos = h(lateral ? l * 6 : l * 3.4, -0.8, lateral ? 5.8 : 7.6);
      const der = dir === 'derecha';
      let ojo;
      if (p.ojos === 'cerrados') ojo = ['...', 'nnn', '...'];
      else if (p.ojos === 'dolor') ojo = (l < 0) !== lateral ? ['n..', '.nn', 'n..'] : ['..n', 'nn.', '..n'];
      else if (brillante) ojo = ['nnn', 'bib', 'iii'];
      else if (p.ojos === 'fieros') ojo = ['nnn', 'nbi', '.ii'];
      else ojo = ['nnn', 'bin', 'iin'];
      if (lateral) ojo = ojo.map(f => der ? f.slice(1) : f.slice(0, 2));
      sello(pos, ojo, col);
      if (p.ojos === 'fieros') sello(h(lateral ? l * 6 : l * 3.6, 1.8, lateral ? 6.8 : 7.8),
        lateral ? ['cc'] : l < 0 ? (dir === 'abajo' ? ['..c', 'cc.'] : ['cc.', '..c']) : (dir === 'abajo' ? ['c..', '.cc'] : ['.cc', 'c..']), col);
      if (!lateral) sello(h(l * 5.4, -3.2, 6.6), ['rr'], col);
    }
    const boca = h(0, -4.4, 7.4);
    const bocaLado = lateral ? [boca[0] + (dir === 'derecha' ? 3 : -3), boca[1], boca[2] - 0.6] : boca;
    sello(bocaLado, p.boca === 2 ? ['.mm.', 'mmmm', 'mllm'] : p.boca === 1 ? ['mm', 'll'] : ['cc'], col);
  }

  return { lz, fx, ver, base, per };
}

// ---------- acabado ----------
const ruido = (x, y) => { const s = seno(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const suave = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi;
  return mezcla(mezcla(ruido(xi, yi), ruido(xi + 1, yi), a), mezcla(ruido(xi, yi + 1), ruido(xi + 1, yi + 1), a), b);
};

// viento: -1 sopla hacia la izquierda de la pantalla, 1 hacia la derecha, 0 calma
export function dibujar(quien, anim, dir, i, viento = 0) {
  const p = pose(anim, i, quien);
  const soplo = viento ? { x: dir === 'abajo' ? -viento : dir === 'arriba' ? viento : 0, z: dir === 'derecha' ? viento : dir === 'izquierda' ? -viento : 0, f: i / ANIMACIONES[anim].cuadros } : null;
  const { lz, fx, ver, per } = construir(quien, p, dir, null, soplo);
  const img = new Uint8ClampedArray(LADO * LADO * 4);
  const pon = (x, y, c, a = 1) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= LADO || y >= LADO) return;
    const k = (y * LADO + x) * 4, prev = img[k + 3] / 255, out = a + prev * (1 - a);
    for (let j = 0; j < 3; j++) img[k + j] = (c[j] * a + img[k + j] * prev * (1 - a)) / out;
    img[k + 3] = out * 255;
  };
  const lleno = k => lz.mat[k] !== null;
  const vecinos = (x, y) => [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < LADO && b < LADO);
  const auraC = per.aura.map(hex);

  // aura: llamas detrás de la silueta, estiradas hacia arriba
  if (p.aura > 0) {
    const borde = [];
    for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++)
      if (lleno(y * LADO + x) && vecinos(x, y).some(([a, b]) => !lleno(b * LADO + a))) borde.push(x, y);
    const fase = anim === 'aura' ? i / ANIMACIONES.aura.cuadros : i * 0.23;
    for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
      if (lleno(y * LADO + x)) continue;
      let min = 99;
      for (let k = 0; k < borde.length; k += 2) {
        const dx = (x - borde[k]) * 1.25, dy = borde[k + 1] - y;
        const d = Math.hypot(dx, dy > 0 ? dy * 0.62 : dy * 1.4);
        if (d < min) min = d;
      }
      const n = suave(x * 0.34 + seno(y * 0.2 + fase * TAU) * 0.6, y * 0.17 + fase * 6);
      const margen = Math.min(1, (y + 1) / 8, (x + 1) / 5, (LADO - x) / 5);
      const alcance = 8.2 * p.aura * (0.35 + n * 1.25) * margen;
      if (min > alcance) continue;
      const q = min / alcance;
      if (q < 0.3) pon(x, y, auraC[0], 0.95);
      else if (q < 0.66) pon(x, y, auraC[1], 0.82);
      else pon(x, y, auraC[2], 0.62);
    }
  }
  // anillo en el suelo y onda expansiva
  const anillo = (r, color, a) => {
    for (let k = 0; k < 90; k++) {
      const an = k / 90 * TAU, x = ANCLA[0] + coseno(an) * r, y = ANCLA[1] + seno(an) * r * 0.3;
      if (!lleno(Math.round(y) * LADO + Math.round(x)) || seno(an) > 0.3) pon(x, y, color, a);
    }
  };
  if (p.aura > 0.45) anillo(13 + (i % 3) * 1.5, auraC[1], 0.7);
  if (p.onda) { anillo(p.onda * 14, auraC[0], 0.95); anillo(p.onda * 14 + 2, auraC[1], 0.7); }

  // personaje con contorno
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) {
    const k = y * LADO + x, m = lz.mat[k];
    if (m) {
      let c = m.fijo ?? m.tonos[lz.tono[k]];
      if (!m.fijo && lz.parte[k] !== 999 && vecinos(x, y).some(([a, b]) => {
        const j = b * LADO + a;
        return lleno(j) && lz.parte[j] !== lz.parte[k] && lz.z[j] - lz.z[k] > 2.6;
      })) c = m.tonos[0].map((v, j) => (v + m.linea[j]) / 2);
      pon(x, y, c);
    } else {
      let mejor = null, z = -1e9;
      for (const [a, b] of vecinos(x, y)) { const j = b * LADO + a; if (lleno(j) && lz.z[j] > z) { z = lz.z[j]; mejor = lz.mat[j]; } }
      if (mejor) pon(x, y, p.aura > 0.45 ? mejor.linea.map((v, j) => (v + auraC[2][j]) / 2) : mejor.linea);
    }
  }

  for (const [pt, color, a] of fx) {
    const [sx, sy, z] = ver(pt), x = Math.round(sx), y = Math.round(sy), k = y * LADO + x;
    if (x >= 0 && x < LADO && y >= 0 && y < LADO && (!lleno(k) || lz.z[k] <= z + 1)) pon(x, y, hex(color), a);
  }

  // piedras que flotan, chispas y rayos
  if (p.piedras) for (let k = 0; k < 9; k++) {
    const x = ANCLA[0] + (k - 4) * 6 + ruido(k, 1) * 4;
    const sube = ((ruido(k, 2) + i * (0.11 + ruido(k, 3) * 0.07)) % 1) * 24 * p.piedras;
    const y = ANCLA[1] + 2 - sube;
    if (Math.abs(x - ANCLA[0]) < 9 && sube > 5) continue;
    pon(x, y, [132, 108, 92]); pon(x + 1, y, [176, 150, 124]);
    if (k % 2) { pon(x, y + 1, [78, 62, 58]); pon(x + 1, y + 1, [132, 108, 92]); }
  }
  if (p.aura > 0.6) {
    for (let k = 0; k < 10; k++) {
      const x = ANCLA[0] + (ruido(k, i + 7) - 0.5) * 44, y = ANCLA[1] - ruido(k + 3, i) * 50;
      pon(x, y, [255, 255, 255]); if (k % 3 === 0) { pon(x, y - 1, auraC[1]); pon(x, y - 2, auraC[1], 0.6); }
    }
    for (let r = 0; r < 2; r++) {
      let x = ANCLA[0] + (r ? 1 : -1) * (10 + ruido(r, i) * 6), y = ANCLA[1] - 8 - ruido(r + 5, i) * 30;
      for (let k = 0; k < 9; k++) {
        pon(x, y, k % 2 ? [255, 255, 255] : auraC[0]); pon(x + 1, y, auraC[1], 0.7);
        x += ruido(k, r + i) > 0.5 ? 1 : -1; y += 1;
      }
    }
  }
  if (p.destello) for (let k = 0; k < img.length; k += 4) if (img[k + 3]) for (let j = 0; j < 3; j++) img[k + j] = mezcla(img[k + j], 255, p.destello * 0.75);
  return img;
}

// Hoja completa: una fila por animación y dirección, en el orden de ANIMACIONES y DIRECCIONES.
export function hoja(quien, viento = 0) {
  const columnas = Math.max(...Object.values(ANIMACIONES).map(a => a.cuadros));
  const filas = Object.keys(ANIMACIONES).length * DIRECCIONES.length;
  const ancho = columnas * LADO, alto = filas * LADO, datos = new Uint8ClampedArray(ancho * alto * 4);
  const atlas = { personaje: PERSONAJES[quien].nombre, clase: PERSONAJES[quien].clase, cuadro: LADO, ancla: ANCLA, ancho, alto, direcciones: DIRECCIONES, animaciones: {} };
  let fila = 0;
  for (const [anim, info] of Object.entries(ANIMACIONES)) {
    atlas.animaciones[anim] = { ...info, filas: {} };
    for (const dir of DIRECCIONES) {
      atlas.animaciones[anim].filas[dir] = fila;
      for (let i = 0; i < info.cuadros; i++) {
        const c = dibujar(quien, anim, dir, i, viento);
        for (let y = 0; y < LADO; y++) datos.set(c.subarray(y * LADO * 4, (y + 1) * LADO * 4), ((fila * LADO + y) * ancho + i * LADO) * 4);
      }
      fila++;
    }
  }
  return { ancho, alto, datos, atlas };
}

// Las piezas del muñeco en 3D para un cuadro (z al frente), para construir el modelo tridimensional.
export function piezas(quien, anim, i) {
  const p = pose(anim, i, quien), lista = [];
  construir(quien, p, 'abajo', lista);
  return { lista, pose: p };
}
