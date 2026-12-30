// Personaje 2.5D para three.js: una hoja de sprites que siempre mira a la cámara.
//   const heroe = await Sprite25D.cargar(THREE, 'sprites/guerrero');   // guerrero.png + guerrero.json
//   scene.add(heroe.objeto);
//   heroe.poner('caminar', 'derecha');
//   heroe.actualizar(dt, camera);                                      // en cada fotograma
export class Sprite25D {
  static async cargar(THREE, ruta, alto) {
    const [atlas, textura] = await Promise.all([
      fetch(`${ruta}.json`).then(r => r.json()),
      new THREE.TextureLoader().loadAsync(`${ruta}.png`),
    ]);
    return new Sprite25D(THREE, textura, atlas, alto);
  }

  // alto = unidades del mundo que ocupa un cuadro completo (el personaje usa unos 2/3)
  constructor(THREE, textura, atlas, alto = 3) {
    this.THREE = THREE; this.atlas = atlas; this.alto = alto;
    textura.magFilter = textura.minFilter = THREE.NearestFilter;
    textura.generateMipmaps = false;
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.repeat.set(atlas.cuadro / atlas.ancho, atlas.cuadro / atlas.alto);
    this.textura = textura;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, alphaTest: 0.02 }));
    this.sprite.center.set(atlas.ancla[0] / atlas.cuadro, 1 - atlas.ancla[1] / atlas.cuadro);
    this.objeto = new THREE.Group();             // mueve este grupo: su posición son los pies
    this.objeto.add(this.sprite);
    this.anim = 'reposo'; this.dir = 'abajo'; this.tiempo = 0; this.terminado = false; this.alTerminar = null;
    this._v = new THREE.Vector3();
    this.actualizar(0);
  }

  poner(anim, dir = this.dir, reiniciar = false) {
    if (anim !== this.anim || reiniciar) { this.anim = anim; this.tiempo = 0; this.terminado = false; }
    this.dir = dir;
  }

  get cuadro() {
    const a = this.atlas.animaciones[this.anim], n = Math.floor(this.tiempo * a.fps);
    return a.bucle ? n % a.cuadros : Math.min(n, a.cuadros - 1);
  }

  actualizar(dt, camara) {
    const a = this.atlas.animaciones[this.anim];
    this.tiempo += dt;
    const i = this.cuadro, fila = a.filas[this.dir], c = this.atlas.cuadro;
    this.textura.offset.set(i * c / this.atlas.ancho, 1 - (fila + 1) * c / this.atlas.alto);
    let escala = this.alto;
    if (camara) {
      // acerca el dibujo a la cámara sin cambiar cómo se ve, para que el suelo no corte los pies
      const v = this._v.copy(camara.position).sub(this.objeto.position), d = v.length(), paso = Math.min(1.2, d * 0.5);
      this.sprite.position.copy(v).multiplyScalar(paso / d);
      escala = this.alto * (d - paso) / d;
    }
    this.sprite.scale.set(escala, escala, 1);
    if (!a.bucle && !this.terminado && this.tiempo * a.fps >= a.cuadros) { this.terminado = true; this.alTerminar?.(this.anim); }
  }
}
