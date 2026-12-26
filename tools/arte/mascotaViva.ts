// La mascota montada: malla con textura de terciopelo, cara, nariz, bigotes y collar, y un reposo con vida.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FACES, setFace, type EyeAt, type Face, type MouthAt } from './cara';
import { surface, type V } from './malla';
import { hd } from './especies';
import { collar } from './objetos';
import { LAYERS, coatMaterial, coatUniforms, withLayers, type Coat } from './pelo';

export type PetKind = 'gato' | 'perro' | 'conejo' | 'zorro';
type Dress = { coat: Coat; iris: [string, string]; nose: { color: string; size: V }; mouth: MouthAt; whiskers: V | null };
const DRESS: Record<PetKind, Dress> = {
  gato: { coat: { base: '#8f9bb3', cream: '#f3ece2', dark: '#5d6880' }, iris: ['#4d7f5c', '#b5cf7a'], nose: { color: '#c9777a', size: [0.92, 0.78, 0.8] }, mouth: { y: 0.4925, top: 0.501, z: 0.29, w: 0.0165 }, whiskers: [0.02, 0.4905, 0.312] },
  perro: { coat: { base: '#e0ac68', cream: '#f8ecd8', dark: '#8d5638' }, iris: ['#5b3320', '#b9763c'], nose: { color: '#35232a', size: [1.6, 1.5, 1.3] }, mouth: { y: 0.4865, top: 0.5, z: 0.305, w: 0.021 }, whiskers: null },
  conejo: { coat: { base: '#cdb49c', cream: '#f8f0e4', dark: '#8b6f5c' }, iris: ['#5a3526', '#a86a44'], nose: { color: '#cf8a86', size: [0.8, 0.72, 0.75] }, mouth: { y: 0.4915, top: 0.501, z: 0.295, w: 0.0125 }, whiskers: [0.018, 0.49, 0.316] },
  zorro: { coat: { base: '#e08a66', cream: '#f6e6d2', dark: '#4a3140' }, iris: ['#6e3b1e', '#d08a3e'], nose: { color: '#3a2530', size: [1.3, 1.2, 1.2] }, mouth: { y: 0.484, top: 0.496, z: 0.315, w: 0.016 }, whiskers: null },
};
export const coatOf = (k: PetKind) => DRESS[k].coat;

/** Bigotes finos que se afilan hacia la punta. */
function whiskers(at: V): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6 });
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
    const lift = 0.02 - k * 0.018;
    const from = new THREE.Vector3(...hd(s * at[0], at[1] + 0.002 - k * 0.0035, at[2] - k * 0.002)).setZ(hd(0, 0, at[2])[2] - 0.012);
    const c = new THREE.QuadraticBezierCurve3(from, from.clone().add(new THREE.Vector3(s * 0.06, lift + 0.008, 0.008)), from.clone().add(new THREE.Vector3(s * 0.118, lift * 1.3 - 0.012, -0.018)));
    const t = new THREE.TubeGeometry(c, 14, 0.0011, 6);
    const p = t.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = Math.floor(i / 7) / 14, o = c.getPointAt(u);
      v.fromBufferAttribute(p, i).sub(o).multiplyScalar(1 - 0.8 * u).add(o);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.add(new THREE.Mesh(t, m));
  }
  return g;
}

function noseGeometry(): THREE.BufferGeometry {
  const e = (p: V, c: V, r: V) => (Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1) * Math.min(...r);
  const sm = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
  const f = (p: V) => {
    const q: V = [Math.abs(p[0]), p[1], p[2]];
    let d = e(q, [0, 0.0015, 0], [0.0118, 0.0082, 0.0092]);
    d = sm(d, e(q, [0.0066, -0.0012, 0.001], [0.0058, 0.0058, 0.0066]), 0.004);
    d = sm(d, e(q, [0, -0.0065, -0.0005], [0.0034, 0.006, 0.0056]), 0.004);
    d = Math.max(d, -e(q, [0.0052, -0.0016, 0.0088], [0.0024, 0.002, 0.0046]));
    return Math.max(d, -e(q, [0, -0.005, 0.0085], [0.0007, 0.0075, 0.0028]));
  };
  const { positions, indices } = surface(f, [-0.015, -0.015, -0.012], [0.015, 0.013, 0.013], 0.0007);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export type Pet = { root: THREE.Group; update(t: number): void; setCoat(c: Coat): void; setFace(f: Face): void; setLayers(n: number): void; triangles: number };

export async function pet(kind: PetKind, glb: ArrayBuffer, layers = LAYERS): Promise<Pet> {
  const dress = DRESS[kind];
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  const root = new THREE.Group();
  root.add(gltf.scene);
  const body = gltf.scene.getObjectByName('cuerpo') as THREE.SkinnedMesh;
  const source = body.geometry;
  const u = coatUniforms(dress.coat, gltf.scene.getObjectByName('cabeza')!.userData.eyes as EyeAt[], dress.mouth);
  setFace(u, FACES.Dulce, dress.iris);
  body.geometry = withLayers(source, layers);
  body.material = coatMaterial(u);
  body.frustumCulled = false;
  body.receiveShadow = true;
  // La sombra la proyecta la malla sin pelo: una pasada barata
  const shade = new THREE.SkinnedMesh(source, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shade.bind(body.skeleton, body.bindMatrix);
  shade.castShadow = true;
  shade.frustumCulled = false;
  gltf.scene.add(shade);

  const bone = (n: string) => gltf.scene.getObjectByName(n)!;
  root.updateMatrixWorld(true);
  const attach = (n: string, o: THREE.Object3D, at: V) => { const b = bone(n); o.position.set(...at).sub(b.getWorldPosition(new THREE.Vector3())); b.add(o); return o; };

  const nose = new THREE.Mesh(noseGeometry(), new THREE.MeshPhysicalMaterial({ color: dress.nose.color, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35 }));
  nose.scale.set(...dress.nose.size);
  nose.rotation.x = -0.12;
  nose.castShadow = true;
  bone('nariz').add(nose);
  if (dress.whiskers) attach('cabeza', whiskers(dress.whiskers), [0, 0, 0]);

  // Collar
  const strap = collar();
  strap.rotation.x = 0.52;
  strap.scale.set(1.22, 1.3, 1.25);
  attach('cuello', strap, [0, 0.33, 0.107]);

  const update = (t: number) => {
    u.uTime.value = t;
    const breath = Math.sin(t * 1.9);
    bone('pecho').scale.set(1 + breath * 0.012, 1 + breath * 0.009, 1);
    bone('pecho').rotation.x = breath * 0.006;
    // La mirada se detiene en varios puntos, sin balanceo continuo
    const k = t / 3.4;
    const looks = [[0, 0], [0.42, -0.04], [0.1, 0.1], [-0.36, 0.02], [0.05, -0.12]];
    const e = Math.min(1, (k % 1) * 5);
    const ease = e * e * (3 - 2 * e);
    const [a, b] = [looks[Math.floor(k) % 5], looks[(Math.floor(k) + 1) % 5]];
    const yaw = a[0] + (b[0] - a[0]) * ease, pitch = a[1] + (b[1] - a[1]) * ease;
    bone('cuello').rotation.set(pitch * 0.4, yaw * 0.4, 0);
    bone('cabeza').rotation.set(pitch * 0.6 + breath * 0.006, yaw * 0.6, yaw * 0.12);
    for (const [n, s, o] of [['orejaI', -1, 0], ['orejaD', 1, 2.1]] as const) {
      const flick = Math.max(0, Math.sin(t * 0.83 + o) - 0.965) * 9 * Math.sin(t * 34);
      bone(n).rotation.set(0.05 * Math.sin(t * 0.7 + o), s * (0.1 * Math.sin(t * 0.45 + o) + flick), s * flick * 0.5);
    }
    for (const [i, n] of ['cola1', 'cola2', 'cola3'].entries()) bone(n).rotation.y = Math.sin(t * 1.15 - i * 0.65) * (0.08 + i * 0.05);
    bone('cola2').rotation.x = Math.sin(t * 0.8) * 0.04;
    const bl = (t + 0.6) % 4.3;
    const shut = bl < 0.16 ? Math.sin((bl / 0.16) * Math.PI) : 0;
    u.uBlink.value = shut;
    u.uGaze.value.set((b[0] - Math.sin(yaw)) * 0.18 + yaw * 0.1, -pitch * 0.4);
  };
  update(0);
  return {
    root,
    update,
    setCoat(c) { u.uBase.value.set(c.base); u.uCream.value.set(c.cream); u.uDark.value.set(c.dark); },
    setFace(f) { setFace(u, f, dress.iris); },
    setLayers(n) { body.geometry = withLayers(source, n); },
    triangles: source.index!.count / 3,
  };
}
