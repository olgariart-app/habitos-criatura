// Objetos de la muestra, con materiales propios: gres, lana, cuero, latón, roble, barro y hojas.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, type V } from './malla';
import { coatMaterial, coatUniforms, layered, setCoat } from '../../src/game/models/pets/coat';

const rnd = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
type Draw = (x: CanvasRenderingContext2D, w: number, h: number, R: () => number) => void;
function canvas(w: number, h: number, draw: Draw, srgb = true, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h, rnd(23));
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  return t;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const lathe = (p: [number, number][], seg = 72) => new THREE.LatheGeometry(new THREE.SplineCurve(p.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(p.length * 7), seg);
const speckle = (base: string, dots: string[], n: number, max = 2.2): Draw => (x, w, h, R) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { x.globalAlpha = 0.15 + R() * 0.6; x.fillStyle = dots[Math.floor(R() * dots.length)]; x.beginPath(); x.arc(R() * w, R() * h, 0.4 + R() ** 3 * max, 0, 7); x.fill(); }
  x.globalAlpha = 1;
};

/** Veta de roble: fibras largas, poros y algún aguaje. */
export const oak = (repeat?: [number, number], tone: [string, string, string] = ['#d39a63', '#b67a47', '#e4b681']) => {
  const draw = (bump: boolean): Draw => (x, w, h, R) => {
    x.fillStyle = bump ? '#a0a0a0' : tone[0]; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) {
      const y0 = R() * h, amp = 3 + R() * 10, f = 0.004 + R() * 0.006, ph = R() * 7;
      x.strokeStyle = bump ? (R() > 0.5 ? '#8a8a8a' : '#b4b4b4') : R() > 0.45 ? tone[1] : tone[2];
      x.globalAlpha = 0.06 + R() * 0.16; x.lineWidth = 3 + R() * 9;
      x.beginPath(); for (let k = 0; k <= w; k += 16) x.lineTo(k, y0 + Math.sin(k * f + ph) * amp); x.stroke();
    }
    for (let i = 0; i < 90; i++) { x.globalAlpha = 0.08 + R() * 0.3; x.fillStyle = bump ? '#505050' : '#6b4524'; x.fillRect(R() * w, R() * h, 20 + R() * 40, 3); }
    x.globalAlpha = 1;
  };
  return new THREE.MeshStandardMaterial({ map: canvas(1024, 512, draw(false), true, repeat), bumpMap: canvas(1024, 512, draw(true), false, repeat), bumpScale: 0.5, roughness: 0.78 });
};

export function bowl(): THREE.Group {
  const g = new THREE.Group();
  const glaze = new THREE.MeshPhysicalMaterial({ map: canvas(1024, 512, speckle('#7fc4a6', ['#5fa98a', '#d9efe2'], 260, 5)), bumpMap: canvas(512, 256, speckle('#808080', ['#606060', '#a0a0a0'], 900, 7), false), bumpScale: 0.35, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.25, side: THREE.DoubleSide });
  const clay = new THREE.MeshStandardMaterial({ map: canvas(512, 256, speckle('#a27a58', ['#7a563a', '#c39b77'], 2200, 1.4)), roughness: 0.95 });
  g.add(mesh(lathe([[0.072, 0.014], [0.088, 0.024], [0.101, 0.046], [0.106, 0.066], [0.1045, 0.0705], [0.1, 0.069], [0.094, 0.05], [0.08, 0.03], [0.05, 0.022], [0.001, 0.02]]), glaze));
  g.add(mesh(lathe([[0.001, 0.003], [0.062, 0.003], [0.068, 0.0], [0.072, 0.003], [0.0735, 0.015]]), clay));
  // Croquetas: tres formas irregulares repartidas
  const R = rnd(5);
  for (let k = 0; k < 3; k++) {
    const s = mergeVertices(new THREE.IcosahedronGeometry(0.0145, 4).deleteAttribute('uv').deleteAttribute('normal'));
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.07 * Math.sin(v.x * 260 + k * 2) * Math.sin(v.y * 240 + k);
      p.setXYZ(i, v.x * n, v.y * n * (0.62 + k * 0.08), v.z * n * (1 - k * 0.1));
    }
    s.computeVertexNormals();
    const m = new THREE.InstancedMesh(s, new THREE.MeshStandardMaterial({ roughness: 0.88 }), 30);
    const o = new THREE.Object3D();
    for (let i = 0; i < 30; i++) {
      const r = Math.sqrt(R()) * 0.074, a = R() * 7;
      o.position.set(Math.cos(a) * r, 0.048 + 0.022 * (1 - (r / 0.085) ** 2) + R() * 0.008, Math.sin(a) * r);
      o.rotation.set(R() * 7, R() * 7, R() * 7);
      o.scale.setScalar(0.85 + R() * 0.35);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(['#b87440', '#cf8d50', '#a5613a'][k]).multiplyScalar(0.8 + R() * 0.4));
    }
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/** Cama de borreguillo: usa el mismo sistema de capas que el pelo, con lana corta y rizada. */
export function bed(): THREE.Group {
  const wob = (a: number) => 1 + 0.018 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 7);
  const f = (p: V) => {
    const a = Math.atan2(p[2], p[0]);
    const r = Math.hypot(p[0], p[2]) / wob(a);
    const entry = Math.max(0, Math.cos(a - 1.2)) ** 6 * 0.03; // la entrada, más baja
    const crease = 0.006 * Math.exp(-((((((a / Math.PI) * 5 + 10) % 1) - 0.5) ** 2) / 0.004));
    const tube = Math.hypot((r - 0.245) / 1.05, (p[1] - 0.068 + entry * 0.5) * 1.02) - (0.071 - entry * 0.55 - crease);
    const pad = Math.hypot(Math.max(0, r - 0.2), (p[1] - 0.045 - 0.016 * Math.cos(r * 8)) * 1) - 0.03;
    const h = Math.max(0.018 - Math.abs(tube - pad), 0) / 0.018;
    return Math.max(Math.min(tube, pad) - (h * h * 0.018) / 4, 0.002 - p[1]);
  };
  const { positions, indices } = surface(f, [-0.36, -0.01, -0.36], [0.36, 0.16, 0.36], 0.0125);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const n = positions.length / 3;
  const comb = new Float32Array(n * 3), fur = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
    comb.set([Math.sin(x * 230 + z * 90) * 0.8, 0.2 * Math.sin(z * 260), Math.cos(z * 240 + y * 180) * 0.8], i * 3);
    const nx = g.attributes.normal;
    let ao = 0;
    for (const h of [0.02, 0.05]) ao += 0.5 * Math.min(1, Math.max(0, f([x + nx.getX(i) * h, y + nx.getY(i) * h, z + nx.getZ(i) * h]) / h));
    fur.set([0.011 / 0.025, 0.5, ao], i * 4);
  }
  g.setAttribute('_comb', new THREE.BufferAttribute(comb, 3));
  g.setAttribute('_fur', new THREE.BufferAttribute(fur, 4));
  const u = coatUniforms();
  setCoat(u, { color: '#f0dcc0', mark: 'liso', markColor: '#d8bd9a' });
  const layers = layered(g);
  layers.instanceCount = u.uLayers.value = 12;
  const wool = mesh(layers, coatMaterial(u));
  wool.castShadow = false;
  wool.frustumCulled = false;
  const shade = mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shade.receiveShadow = false;
  const out = new THREE.Group();
  out.add(wool, shade);
  return out;
}

export function yarn(): THREE.Mesh {
  const R = rnd(9);
  const parts: THREE.BufferGeometry[] = [new THREE.SphereGeometry(0.049, 24, 16)];
  for (let k = 0; k < 11; k++) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 6.3, R() * 6.3, R() * 6.3));
    for (let i = -2; i <= 2; i++) {
      const off = i * 0.0078, r = Math.sqrt(0.0525 ** 2 - off * off) + R() * 0.0016;
      parts.push(new THREE.TorusGeometry(r, 0.0042, 7, 48).translate(0, 0, off).applyQuaternion(q));
    }
  }
  const twist = canvas(64, 64, (x) => { x.fillStyle = '#555'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 9; for (let i = -64; i < 128; i += 21) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 40, 0); x.stroke(); } }, false, [70, 2]);
  return mesh(mergeGeometries(parts)!, new THREE.MeshStandardMaterial({ color: '#8f7fd6', roughness: 0.95, bumpMap: twist, bumpScale: 1.6 }));
}

export function stool(): THREE.Group {
  const g = new THREE.Group();
  const wood = oak([1, 1]);
  const seat = lathe([[0.001, 0.0], [0.12, 0.0], [0.15, 0.004], [0.163, 0.02], [0.155, 0.037], [0.13, 0.042], [0.06, 0.041], [0.001, 0.0405]], 80);
  const p = seat.attributes.position, uv = seat.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 2.2 + 0.5, p.getZ(i) * 2.2 + 0.5); // veta recta
  const top = mesh(seat, wood);
  top.position.y = 0.3;
  g.add(top);
  const legWood = oak([0.3, 0.1]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const leg = mesh(lathe([[0.001, 0], [0.017, 0.002], [0.0195, 0.06], [0.0225, 0.17], [0.02, 0.3], [0.001, 0.304]], 28), legWood);
    const l = leg.geometry.attributes.uv;
    for (let k = 0; k < l.count; k++) l.setXY(k, l.getY(k) * 3, l.getX(k));
    leg.position.set(Math.cos(a) * 0.132, 0, Math.sin(a) * 0.132);
    leg.rotation.set(Math.sin(a) * -0.14, 0, Math.cos(a) * 0.14);
    g.add(leg);
  }
  return g;
}

export function plant(): THREE.Group {
  const g = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({ map: canvas(1024, 512, (x, w, h, R) => { speckle('#e2785f', ['#c9604a', '#f3a48d'], 420, 4)(x, w, h, R); for (let i = 0; i < 14; i++) { x.globalAlpha = 0.06 + R() * 0.06; x.fillStyle = R() > 0.4 ? '#f3b39d' : '#b9543f'; x.fillRect(0, R() * h, w, 1 + R() * 5); } x.globalAlpha = 1; }), roughness: 0.93, side: THREE.DoubleSide });
  g.add(mesh(lathe([[0.001, 0.0], [0.045, 0.0], [0.05, 0.004], [0.062, 0.06], [0.0685, 0.098], [0.074, 0.1], [0.0765, 0.108], [0.0765, 0.12], [0.073, 0.123], [0.068, 0.12], [0.0655, 0.1]]), clay));
  const soil = mesh(new THREE.CircleGeometry(0.066, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: canvas(256, 256, speckle('#3b2c20', ['#21170f', '#5b4634'], 1800, 2.6)), roughness: 1 }));
  soil.position.y = 0.108;
  g.add(soil);
  const R = rnd(31);
  const bark = new THREE.MeshStandardMaterial({ color: '#6d5a45', roughness: 0.95 });
  const L = 0.075;
  const leaf = new THREE.PlaneGeometry(0.046, L, 4, 8).translate(0, L / 2, 0);
  const lp = leaf.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const t = lp.getY(i) / L, x = lp.getX(i) * Math.sin(Math.PI * Math.min(0.995, 0.06 + 0.94 * t) ** 0.9) ** 0.8;
    lp.setXYZ(i, x, lp.getY(i), Math.abs(x) * 0.4 - 0.012 * t * t);
  }
  leaf.computeVertexNormals();
  const spots: THREE.Matrix4[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let b = 0; b < 5; b++) {
    const a = b * 2.4, lean = b === 0 ? 0.02 : 0.06 + R() * 0.09, high = 0.2 + R() * 0.12;
    const c = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((t) => new THREE.Vector3(Math.cos(a) * lean * t ** 1.5 + (R() - 0.5) * 0.012 * t, 0.1 + high * t, Math.sin(a) * lean * t ** 1.5 + (R() - 0.5) * 0.012 * t)));
    g.add(mesh(new THREE.TubeGeometry(c, 20, 0.0042, 7), bark));
    for (let i = 0; i < 9; i++) {
      const t = 0.25 + 0.75 * (i / 8), turn = i * 1.75 + R();
      const dir = new THREE.Vector3(Math.cos(turn), 0.55 + R() * 0.5, Math.sin(turn)).normalize();
      spots.push(new THREE.Matrix4().compose(c.getPoint(t), new THREE.Quaternion().setFromUnitVectors(up, dir).multiply(new THREE.Quaternion().setFromAxisAngle(up, R() * 6)), new THREE.Vector3().setScalar(0.65 + R() * 0.5)));
    }
  }
  const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), spots.length);
  spots.forEach((m, i) => { leaves.setMatrixAt(i, m); leaves.setColorAt(i, new THREE.Color(['#4f9b78', '#66b08a', '#83c49d'][i % 3]).multiplyScalar(0.8 + R() * 0.35)); });
  leaves.castShadow = leaves.receiveShadow = true;
  g.add(leaves);
  return g;
}

/** Collar de cuero con costura, hebilla y chapa de latón. Se cuelga del hueso del cuello. */
export function collar(): THREE.Group {
  const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ map: canvas(1024, 64, (x, w, h, R) => { speckle('#7a4529', ['#5b301b', '#94593a'], 2600, 2)(x, w, h, R); x.strokeStyle = '#e4cfa9'; x.lineWidth = 3; x.setLineDash([13, 8]); for (const y of [9, h - 9]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } }), bumpMap: canvas(512, 64, speckle('#808080', ['#505050', '#b0b0b0'], 2600, 2), false), bumpScale: 0.7, roughness: 0.58, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ color: '#d9ab58', metalness: 0.45, roughness: 0.35 });
  const strap = lathe([[0.0735, -0.0085], [0.0762, -0.0088], [0.077, 0], [0.0762, 0.0088], [0.0735, 0.0085]], 96);
  const uv = strap.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i));
  g.add(mesh(strap, leather));
  const loop = mesh(new THREE.TorusGeometry(0.0065, 0.0012, 10, 28), brass);
  loop.position.set(0, -0.012, 0.0785);
  const tag = mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.0018, 40).rotateX(Math.PI / 2), brass);
  tag.position.set(0, -0.027, 0.092);
  const ring = mesh(new THREE.TorusGeometry(0.0125, 0.0011, 8, 40), brass);
  ring.position.copy(tag.position).setZ(0.093);
  g.add(loop, tag, ring);
  return g;
}

/** Suelo de tablas y pared de cal. */
export function room(): THREE.Group {
  const g = new THREE.Group();
  const boards = canvas(2048, 2048, (x, w, h, R) => {
    const n = 8, bh = h / n;
    for (let i = 0; i < n; i++) {
      const t = 0.9 + R() * 0.2;
      x.fillStyle = `rgb(${214 * t},${168 * t},${120 * t})`; x.fillRect(0, i * bh, w, bh);
      x.save(); x.beginPath(); x.rect(0, i * bh, w, bh); x.clip();
      for (let k = 0; k < 9; k++) { x.globalAlpha = 0.07 + R() * 0.1; x.strokeStyle = R() > 0.4 ? '#b98553' : '#edcb9f'; x.lineWidth = 4 + R() * 12; const y = (i + R()) * bh, ph = R() * 7; x.beginPath(); for (let q = 0; q <= w; q += 32) x.lineTo(q, y + Math.sin(q * 0.004 + ph) * 9); x.stroke(); }
      x.globalAlpha = 0.5; x.fillStyle = '#8a5f3a'; x.fillRect(0, (i + 1) * bh - 3, w, 3); x.fillRect(R() * w, i * bh, 3, bh); x.restore(); x.globalAlpha = 1;
    }
  }, true, [3.6, 3.6]);
  const floor = mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: boards, bumpMap: boards, bumpScale: 0.8, roughness: 0.6 }));
  floor.castShadow = false;
  const plaster = canvas(1024, 1024, (x, w, h, R) => { x.fillStyle = '#e9d9c6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.05; x.fillStyle = R() > 0.5 ? '#fff4e4' : '#d9c0a6'; x.beginPath(); x.ellipse(R() * w, R() * h, 20 + R() * 90, 8 + R() * 30, R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; });
  const wall = mesh(new THREE.PlaneGeometry(9, 3), new THREE.MeshStandardMaterial({ map: plaster, bumpMap: plaster, bumpScale: 1.2, roughness: 0.97 }));
  wall.position.set(0, 1.5, -1.05);
  wall.castShadow = false;
  const skirting = mesh(new THREE.BoxGeometry(9, 0.09, 0.02), new THREE.MeshStandardMaterial({ color: '#f6ecdf', roughness: 0.7 }));
  skirting.position.set(0, 0.045, -1.04);
  g.add(floor, wall, skirting);
  return g;
}
