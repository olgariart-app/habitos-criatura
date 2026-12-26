// El fénec montado: malla con pelo, ojos, nariz y bigotes, y un reposo con vida.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { surface, type V } from './malla';
import { collar } from './objetos';
import { LAYERS, coatMaterial, coatUniforms, withLayers, type Coat } from './pelo';

export const NATURAL: Coat = { base: '#c0946a', cream: '#ddcdb4', dark: '#33241b' };
const S = 1.16;
const hd = (x: number, y: number, z: number): V => [x * S, 0.49 + (y - 0.49) * S, 0.22 + (z - 0.22) * S];

function irisTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d')!;
  const [cx, cy, R] = [256, 256, 205];
  x.fillStyle = '#20140d';
  x.fillRect(0, 0, 512, 512);
  let g = x.createRadialGradient(cx, cy, 60, cx, cy, R);
  g.addColorStop(0, '#4a2a10'); g.addColorStop(0.45, '#74451b'); g.addColorStop(0.82, '#4f2d12'); g.addColorStop(1, '#1d110a');
  x.fillStyle = g;
  x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  let s = 5; const Q = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const a = Q() * 7, r0 = 92 + Q() * 25, r1 = 130 + Q() * 65;
    x.strokeStyle = Q() > 0.5 ? `rgba(196,132,66,${0.08 + Q() * 0.2})` : `rgba(40,20,8,${0.08 + Q() * 0.22})`;
    x.lineWidth = 0.8 + Q() * 2;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a + 0.05) * r1, cy + Math.sin(a + 0.05) * r1); x.stroke();
  }
  g = x.createRadialGradient(cx, cy, 92, cx, cy, 118);
  g.addColorStop(0, '#080504'); g.addColorStop(0.7, 'rgba(8,5,4,.9)'); g.addColorStop(1, 'rgba(8,5,4,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 120, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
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

export type Fox = { root: THREE.Group; update(t: number): void; setCoat(c: Coat): void; setLayers(n: number): void; triangles: number };

export async function fox(glb: ArrayBuffer, layers = LAYERS): Promise<Fox> {
  const gltf = await new GLTFLoader().parseAsync(glb, '');
  const root = new THREE.Group();
  root.add(gltf.scene);
  const body = gltf.scene.getObjectByName('cuerpo') as THREE.SkinnedMesh;
  const source = body.geometry;
  const u = coatUniforms(NATURAL);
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

  // Ojos: globo con iris pintado y una córnea brillante; párpados que cierran sobre él
  const iris = irisTexture();
  const lids: THREE.Object3D[] = [];
  const lidColor = new THREE.MeshStandardMaterial({ color: '#2e1f17', roughness: 0.6, side: THREE.DoubleSide });
  const lidSkin = new THREE.MeshStandardMaterial({ color: '#7a583c', roughness: 0.85, side: THREE.DoubleSide });
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const node = bone(s < 0 ? 'ojoI' : 'ojoD');
    const r = node.userData.r as number;
    const eye = new THREE.Group();
    const g = new THREE.SphereGeometry(r, 40, 28);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (p.getX(i) / r) * 0.52, 0.5 + (p.getY(i) / r) * 0.52);
    const ball = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 }));
    eye.add(ball);
    eye.rotation.y = -s * 0.38; // la mirada, algo más al frente que la cuenca
    const socket = new THREE.Group();
    socket.add(eye);
    for (const up of [1, -1]) {
      // Media esfera que en reposo queda recogida arriba (o abajo) y gira para cerrar
      const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), up > 0 ? lidSkin : lidColor);
      const hinge = new THREE.Group();
      hinge.rotation.z = s * 0.2;
      if (up < 0) lid.rotation.x = Math.PI;
      const pivot = new THREE.Group();
      pivot.userData = { up };
      pivot.add(lid);
      hinge.add(pivot);
      socket.add(hinge);
      lids.push(pivot);
    }
    // Borde del párpado: remata el pelo alrededor del ojo
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, r * 0.11, 12, 48), lidColor);
    rim.position.z = r * 0.5;
    rim.rotation.z = s * 0.25;
    rim.scale.set(1.04, 0.92, 1);
    socket.add(rim);
    node.add(socket);
    eyes.push(ball);
  }
  const nose = new THREE.Mesh(noseGeometry(), new THREE.MeshPhysicalMaterial({ color: '#1d1614', roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 }));
  nose.scale.setScalar(1.12);
  nose.rotation.x = -0.12;
  nose.castShadow = true;
  attach('cabeza', nose, hd(0, 0.4985, 0.3875));

  // Collar
  const strap = collar();
  strap.rotation.x = 0.62;
  strap.scale.set(0.855, 1, 0.98);
  attach('cuello', strap, [0, 0.418, 0.174]);

  // Bigotes
  const hair = new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: 0.6 });
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = hd(s * (0.0135 + 0.001 * (i % 3)), 0.4925 - 0.004 * (i % 3), 0.362 - 0.0055 * Math.floor(i / 2));
    const len = 0.055 + 0.012 * ((i * 37) % 5) / 4;
    const up = 0.2 - 0.12 * (i % 3);
    const pts = [0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(s * len * t, len * (up * t - 0.35 * t * t), -len * 0.45 * t * t));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.0002, 4);
    attach('cabeza', new THREE.Mesh(g, hair), a);
  }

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
    for (const l of lids) l.rotation.x = l.userData.up > 0 ? -0.32 + shut * 0.64 : 0.66 - shut * 0.4;
  };
  update(0);
  return {
    root,
    update,
    setCoat(c) { u.uBase.value.set(c.base); u.uCream.value.set(c.cream); u.uDark.value.set(c.dark); },
    setLayers(n) { body.geometry = withLayers(source, n); },
    triangles: source.index!.count / 3,
  };
}
