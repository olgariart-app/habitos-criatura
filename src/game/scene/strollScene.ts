// ESCENA DEL PASEO. Monta el barrio una vez, copia los objetos repetidos (InstancedMesh) y en cada
// fotograma dibuja lo que diga StrollSim. La cámara va detrás de la mascota, a su altura.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { WearSlot } from '../../core/game/catalog/items';
import { FRONT_Z, HOME, HOUSES, PATHS, POND, PROPS as PLACED, SPOTS, STREET, type Prop, type PropKind, type Spot } from '../../core/game/catalog/neighbourhood';
import type { StrollSim } from '../../core/game/strollSim';
import type { Vec2 } from '../../core/game/types';
import type { ViewPet } from '../../core/game/view';
import { disposeObject } from '../engine/dispose';
import { ball, cyl, glowing, leaf, matte, merge, noise3, paint, rough, seeded, solid, tube, type Part } from '../models/build';
import { animatePet, type Animator } from '../models/petAnimator';
import { petModel, type PetModel } from '../models/petModels';
import { forgetFailures, load } from '../models/pets/sculpted';
import * as street from '../models/street';
import { streetGround } from '../models/streetGround';
import { wear } from '../models/wearables';
import { Particles } from './particles';

export type StrollPick = { kind: 'mascota'; id: string } | { kind: 'rincon'; spot: Spot } | { kind: 'suelo'; at: Vec2 } | null;
type Body = { id: string; model: PetModel; animator: Animator; blob: THREE.Mesh };
type Flyer = { root: THREE.Group; wings: THREE.Object3D[]; home: THREE.Vector3; phase: number };

const UP = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
const place = (x: number, y: number, z: number, rot: number, s: number) => m4.clone().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), new THREE.Vector3(s, s, s));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Lo que puede tapar a la mascota: radio y alturas entre las que estorba. */
const BULKY: Partial<Record<PropKind, [r: number, low: number, high: number]>> = {
  seto: [0.7, 0, 1.3], 'mesa-terraza': [1.45, 1.55, 3.2], quiosco: [1.6, 0, 4], arbol: [0.5, 0, 9], 'arbol-flor': [0.45, 0, 9], pino: [1.35, 0.5, 5], fuente: [0.8, 0, 2.4], puestoflores: [0.7, 0, 1.2], buzon: [0.3, 0, 1.2],
};
const BLOCKERS = PLACED.flatMap((p) => (BULKY[p.kind] ? [{ x: p.x, z: p.z, r: BULKY[p.kind]![0], low: BULKY[p.kind]![1], high: BULKY[p.kind]![2] }] : []));

/** Lo que queda pegado a la cámara (una farola, una rama) se deshace en puntos en vez de tapar la vista. */
function seeThrough(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    compile.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
{
  float seen = smoothstep(2.3, 3.5, length(vViewPosition));
  float dots = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  if (seen <= dots) discard;
}`);
  };
  m.customProgramCacheKey = () => 'acabados-cerca';
  return m;
}

/** Segundos de la salida de casa y hacia dónde queda mirando la cámara. */
const INTRO = 4.6, AHEAD = 0.95;

/** Lado de cada manzana, en metros. */
const BLOCK = 11;

export class StrollScene {
  /** Hacia dónde mira la cámara. */
  yaw = Math.PI;
  coarse = false;
  loading = true;
  private root = new THREE.Group();
  private pets: Body[] = [];
  private env: THREE.Texture;
  private hemi = new THREE.HemisphereLight('#ffffff', '#b9c39a', 1);
  private sun = new THREE.DirectionalLight('#fff2dc', 2.4);
  private lamps = [new THREE.PointLight('#ffd59a', 0, 9, 1.5), new THREE.PointLight('#ffd59a', 0, 9, 1.5)];
  private night = 0;
  private time = 0;
  private gone = false;
  private glow: THREE.InstancedMesh | null = null;
  private glass: THREE.MeshStandardMaterial;
  private sky: THREE.Mesh;
  private clouds: THREE.Sprite[] = [];
  private hills: THREE.Mesh[] = [];
  private grass: THREE.InstancedMesh[] = [];
  private door = new THREE.Group();
  private water: THREE.MeshStandardMaterial[] = [];
  private drops: THREE.InstancedMesh;
  private ducks: { o: THREE.Object3D; a: number }[] = [];
  private flutter: Flyer[] = [];
  private birds: (Flyer & { state: 'suelo' | 'vuela' | 'lejos'; t: number; dir: number })[] = [];
  private squirrel: THREE.Object3D;
  private climb = 0;
  private finds = new Map<string, THREE.Object3D>();
  private leaves: THREE.InstancedMesh;
  private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; life: number; fall: boolean }[] = [];
  private nextBit = 0;
  private dots: { sprite: THREE.Sprite; spot: Spot }[] = [];
  private target: THREE.Mesh;
  private particles = new Particles();
  private sparkle = 0;
  private pos = new THREE.Vector3();
  private at = new THREE.Vector3();
  private settled = false;
  private ray = new THREE.Raycaster();
  private intro = 0;
  /** Cuánto se acerca la cámara para no tener nada delante (1 = distancia normal). */
  private pull = 1;
  private stars!: THREE.Points;

  constructor(gl: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.PerspectiveCamera, private sim: StrollSim, private list: ViewPet[]) {
    const pmrem = new THREE.PMREMGenerator(gl);
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = this.env;
    scene.fog = new THREE.Fog('#dfe9ee', 20, 66);
    scene.add(this.root);
    camera.near = 0.15;
    camera.far = 130;
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 4;
    this.root.add(this.hemi, sun, sun.target, ...this.lamps, streetGround());

    this.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, emissive: '#ffc978', emissiveIntensity: 0 });
    this.buildHouses();
    this.buildProps();
    this.buildEdges();
    this.buildLawn();
    this.sky = this.buildSky();
    this.drops = this.buildWater();
    this.squirrel = this.buildAnimals();
    this.leaves = new THREE.InstancedMesh(merge([{ geo: leaf(0.13, 0.095, { bend: 0.3, seg: 2, cross: 2 }), color: '#ffffff', as: 'hoja' }]), seeThrough(matte()), 48);
    this.leaves.frustumCulled = false;
    this.leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < 48; i++) {
      this.bits.push({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0, fall: false });
      this.leaves.setMatrixAt(i, m4.makeScale(0, 0, 0));
      this.leaves.setColorAt(i, new THREE.Color('#ffffff'));
    }
    this.buildMarks();
    this.target = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    this.target.rotation.x = -Math.PI / 2;
    this.root.add(this.leaves, this.target, this.particles.group);
    void this.loadPets();
  }

  // --- Montaje ----------------------------------------------------------------------------

  /** Un objeto repetido: se construye una vez y se copia en sus sitios. Las copias van por manzanas,
   *  para que el motor no dibuje las que quedan fuera de la vista. */
  private many(parts: Part[], where: THREE.Matrix4[], shadow = true): THREE.InstancedMesh[] {
    const geo = merge(parts), mat = seeThrough(matte());
    const blocks = new Map<string, THREE.Matrix4[]>();
    for (const w of where) {
      const key = `${Math.floor((w.elements[12] + 60) / BLOCK)} ${Math.floor((w.elements[14] + 60) / BLOCK)}`;
      blocks.set(key, [...(blocks.get(key) ?? []), w]);
    }
    return [...blocks.values()].map((list) => {
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((w, i) => m.setMatrixAt(i, w));
      m.computeBoundingSphere();
      m.castShadow = shadow;
      m.receiveShadow = true;
      this.root.add(m);
      return m;
    });
  }

  private buildHouses(): void {
    const glass: Part[] = [];
    for (const h of HOUSES) {
      const { parts, glass: g } = street.house(h);
      const o = solid(parts);
      o.position.set(h.x, 0, FRONT_Z);
      this.root.add(o);
      glass.push(...g.map((p) => ({ ...p, at: [p.at![0] + h.x, p.at![1], p.at![2] + FRONT_Z] as [number, number, number] })));
    }
    this.root.add(new THREE.Mesh(merge(glass), this.glass));
    const leafDoor = solid(street.homeDoor(HOME.door));
    this.door.add(leafDoor);
    this.door.position.set(HOME.x - 0.5, 0, FRONT_Z + 0.04);
    this.root.add(this.door);
  }

  private buildProps(): void {
    const kinds = new Map<PropKind, Prop[]>();
    for (const p of PLACED) kinds.set(p.kind, [...(kinds.get(p.kind) ?? []), p]);
    const spots = (l: Prop[]) => l.map((p) => place(p.x, 0, p.z, p.rot ?? 0, p.s ?? 1));
    for (const [kind, l] of kinds) {
      if (kind === 'pelota') {
        const o = street.ballModel();
        o.position.set(l[0].x, 0.25, l[0].z);
        this.root.add(o);
      } else if (kind !== 'estanque') this.many(street.PROPS[kind](), spots(l));
    }
    const lamps = kinds.get('farola')!;
    const src = glowing(street.lampGlow());
    this.glow = new THREE.InstancedMesh(src.geometry, src.material, lamps.length);
    spots(lamps).forEach((w, i) => this.glow!.setMatrixAt(i, w));
    this.glow.frustumCulled = false;
    this.root.add(this.glow);
  }

  /** Lo que cierra la zona sin que parezca una pared: setos y, detrás, árboles. */
  private buildEdges(): void {
    const hedge: THREE.Matrix4[] = [], trees: THREE.Matrix4[] = [];
    const rnd = seeded(12);
    for (let x = -22; x <= 22; x += 1.15) hedge.push(place(x, 0, 20.7, 0, 1.15));
    for (const s of [-1, 1]) for (let z = -5; z <= 20.5; z += 1.15) hedge.push(place(s * 22.6, Math.abs(z) < STREET.road ? -0.09 : 0, z, Math.PI / 2, 1.15));
    for (let x = -27; x <= 27; x += 3.1) trees.push(place(x + rnd() * 1.6, 0, 23.4 + rnd() * 3.5, rnd() * 6, 1.15 + rnd() * 0.55));
    for (const s of [-1, 1]) for (let z = -12; z <= 22; z += 3.4) trees.push(place(s * (25.4 + rnd() * 3), 0, z + rnd() * 1.6, rnd() * 6, 1.1 + rnd() * 0.6));
    for (let x = -24; x <= 24; x += 3.6) trees.push(place(x + rnd() * 1.6, 0, -12 - rnd() * 3, rnd() * 6, 1.3 + rnd() * 0.6));
    this.many(street.PROPS.seto(), hedge, false);
    this.many(street.farTree(), trees, false);
  }

  private buildLawn(): void {
    const rnd = seeded(31);
    const paths = streetPaths();
    const free = (x: number, z: number) => {
      if (Math.hypot((x - POND.x) / (POND.rx + 0.5), (z - POND.z) / (POND.rz + 0.5)) < 1) return false;
      if (Math.hypot(x + 0.6, z - 13) < 1.75 || Math.hypot(x + 6.4, z - 8.9) < 1.1) return false;
      return paths.every(({ points, w }) => points.every((p) => Math.hypot(p.x - x, p.y - z) > w / 2 + 0.12));
    };
    const pick = (n: number, scale: [number, number]) => {
      const out: THREE.Matrix4[] = [];
      while (out.length < n) {
        const [x, z] = [-22 + rnd() * 26.4, STREET.kerb + 0.1 + rnd() * 15.4];
        if (free(x, z)) out.push(place(x, 0, z, rnd() * 6.3, scale[0] + rnd() * (scale[1] - scale[0])));
      }
      return out;
    };
    this.grass.push(...this.many(street.grassTuft(), pick(1100, [0.6, 1.25]), false), ...this.many(street.daisy(), pick(210, [0.8, 1.4]), false));
  }

  private buildSky(): THREE.Mesh {
    const g = new THREE.SphereGeometry(110, 32, 20);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    sky.renderOrder = -10;
    this.root.add(sky);
    // Lomas al fondo, en dos planos
    for (const [r, h, seed] of [[88, 15, 3], [74, 9, 8]]) {
      const n = 140, pos: number[] = [], index: number[] = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
        pos.push(x, -2, z, x, h * (0.35 + 0.9 * noise3(Math.sin(a) * 5 + 9, 0, Math.cos(a) * 5 + 9, seed)), z);
        if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(index);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide, toneMapped: false }));
      this.hills.push(m);
      this.root.add(m);
    }
    const rnd = seeded(23), dots: number[] = [];
    for (let i = 0; i < 260; i++) {
      const a = rnd() * 6.283, e = 0.22 + rnd() * 1.1;
      dots.push(Math.sin(a) * Math.cos(e) * 100, Math.sin(e) * 100, Math.cos(a) * Math.cos(e) * 100);
    }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)), new THREE.PointsMaterial({ color: '#f6f1dd', size: 2.4, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
    this.stars.renderOrder = -9;
    this.root.add(this.stars);
    const puff = paint(256, 128, (c) => {
      for (const [x, y, r] of [[70, 80, 34], [112, 62, 44], [158, 70, 40], [196, 86, 28], [130, 88, 40]]) {
        const s = c.createRadialGradient(x, y, 2, x, y, r);
        s.addColorStop(0, 'rgba(255,255,255,0.95)');
        s.addColorStop(0.6, 'rgba(255,255,255,0.6)');
        s.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = s;
        c.fillRect(0, 0, 256, 128);
      }
    });
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, fog: false, depthWrite: false, transparent: true, toneMapped: false }));
      const a = (i / 9) * Math.PI * 2 + 0.3;
      s.position.set(Math.sin(a) * 92, 26 + (i % 3) * 9, Math.cos(a) * 92);
      s.scale.set(30 + (i % 4) * 7, 14 + (i % 3) * 3, 1);
      s.renderOrder = -9;
      this.clouds.push(s);
      this.root.add(s);
    }
    return sky;
  }

  private buildWater(): THREE.InstancedMesh {
    const ripples = () => {
      const t = paint(256, 256, (c, w, h) => {
        c.fillStyle = '#d6e6ea';
        c.fillRect(0, 0, w, h);
        const rnd = seeded(4);
        c.lineWidth = 3;
        for (let i = 0; i < 46; i++) {
          const [x, y, r] = [rnd() * w, rnd() * h, 14 + rnd() * 26];
          c.strokeStyle = i % 3 ? 'rgba(255,255,255,0.5)' : 'rgba(150,186,196,0.5)';
          for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
            c.beginPath();
            c.ellipse(x + dx, y + dy, r, r * 0.35, 0, 0.3, 2.6);
            c.stroke();
          }
        }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };
    const pool = (rx: number, rz: number, x: number, y: number, z: number, color: string) => {
      const g = new THREE.CircleGeometry(1, 56);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * rx) / 1.3, (uv.getY(i) * rz) / 1.3);
      const mat = new THREE.MeshStandardMaterial({ map: ripples(), color, roughness: 0.12, metalness: 0.05 });
      const m = new THREE.Mesh(g, mat);
      m.rotation.x = -Math.PI / 2;
      m.scale.set(rx, rz, 1);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      this.water.push(mat);
      this.root.add(m);
    };
    const f = PLACED.find((p) => p.kind === 'fuente')!;
    pool(POND.rx, POND.rz, POND.x, 0.012, POND.z, '#7fb3b8');
    pool(1.4, 1.4, f.x, 0.4, f.z, '#9cc9d2');
    pool(0.6, 0.6, f.x, 1.1, f.z, '#a9d3da');
    // Orilla: piedras, juncos y nenúfares
    const bank: Part[] = [];
    const rnd = seeded(19);
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 + rnd() * 0.1, k = 1.03 + rnd() * 0.05, s = 0.17 + rnd() * 0.17;
      bank.push({ geo: rough(ball(s, 12, 8), s * 0.28, 1.2 / s, i), color: ['#b3aca0', '#9d978d', '#c6bfb2'][i % 3], color2: '#8fa677', mix: (_, n) => (n.y > 0.7 && i % 2 ? 0.7 : 0), as: 'barro', scale: [1.25, 0.62, 1], at: [Math.cos(a) * POND.rx * k, 0.02, Math.sin(a) * POND.rz * k], rot: [0, rnd() * 6, 0] });
    }
    for (const [a, n] of [[3.6, 9], [4.4, 7], [5.6, 10]]) for (let i = 0; i < n; i++) {
      const x = Math.cos(a) * POND.rx * 0.93 + (rnd() - 0.5) * 0.7, z = Math.sin(a) * POND.rz * 0.93 + (rnd() - 0.5) * 0.5, h = 0.7 + rnd() * 0.5;
      bank.push({ geo: tube([[x, 0, z], [x + 0.02, h * 0.6, z], [x + (rnd() - 0.5) * 0.25, h, z + (rnd() - 0.5) * 0.2]], 0.012, 6, 5), color: '#6f9457', color2: '#a9c27c', as: 'hoja' });
      if (i % 3 === 0) bank.push({ geo: cyl(0.032, 0.032, 0.2, 8), color: '#8a6040', as: 'felpa', at: [x + 0.02, h * 0.86, z] });
    }
    for (const [x, z, r] of [[1.4, 0.7, 0.3], [1.9, 0.25, 0.22], [-1.9, -0.8, 0.27], [0.5, 1.4, 0.2]]) {
      bank.push({ geo: new THREE.CylinderGeometry(r, r, 0.014, 26, 1, false, 0.25, Math.PI * 2 - 0.5), color: '#6fa069', color2: '#a7ca8a', mix: (p) => Math.hypot(p.x, p.z) / r - 0.3, as: 'hoja', at: [x, 0.022, z], rot: [0, x * 3, 0] });
      if (r > 0.25) for (let k = 0; k < 8; k++) bank.push({ geo: leaf(0.13, 0.055, { bend: -0.4, seg: 3, cross: 2 }), color: '#eab3bb', color2: '#fff0ee', mix: (p) => p.z * 7, as: 'hoja', at: [x, 0.035, z], ...petal(k) });
    }
    const o = solid(bank);
    o.position.set(POND.x, 0, POND.z);
    this.root.add(o);
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshStandardMaterial({ color: '#e9f6fa', roughness: 0.08, transparent: true, opacity: 0.85 }), 90);
    drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    drops.position.set(f.x, 0, f.z);
    drops.frustumCulled = false;
    this.root.add(drops);
    return drops;
  }

  private buildAnimals(): THREE.Object3D {
    for (const [i, c] of ['#f4ead6', '#e6d3b4', '#fbf6ea'].entries()) {
      const o = solid(street.duck(c));
      this.ducks.push({ o, a: i * 2.1 });
      this.root.add(o);
    }
    const flyer = (body: Part[] | null, wing: Part[], home: THREE.Vector3, phase: number, y: number): Flyer => {
      const root = new THREE.Group();
      if (body) root.add(solid(body));
      const wings = [-1, 1].map((s) => {
        const w = solid(wing);
        const g = new THREE.Group();
        w.rotation.y = (s * Math.PI) / 2;
        if (s < 0) w.scale.x = -1;
        (w.material as THREE.Material).side = THREE.DoubleSide;
        w.castShadow = false;
        g.add(w);
        g.position.y = y;
        root.add(g);
        return g;
      });
      root.position.copy(home);
      this.root.add(root);
      return { root, wings, home, phase };
    };
    const stem: Part[] = [{ geo: ball(0.012, 8, 6), color: '#4b4247', as: 'felpa', scale: [1, 1, 4] }];
    [['#e8a08c', -13.4, 8.4], ['#ebc074', -13, 8], ['#a592cf', -1.6, 9.6], ['#f3ead8', 16, -4]].forEach(([c, x, z], i) => this.flutter.push(flyer(stem, street.butterflyWing(c as string), new THREE.Vector3(x as number, 0.8, z as number), i * 2.3, 0)));
    [[9.8, 9], [10.3, 8.5], [9.4, 8.2], [14.6, 15.4], [15.2, 15]].forEach(([x, z], i) => this.birds.push({ ...flyer(street.bird(), street.birdWing(), new THREE.Vector3(x, 0, z), i * 1.7, 0.14), state: 'suelo', t: 0, dir: i * 1.3 }));
    const s = solid(street.squirrel());
    this.root.add(s);
    return s;
  }

  /** Puntos suaves sobre los rincones y los recuerdos del suelo. */
  private buildMarks(): void {
    const map = paint(64, 64, (c) => {
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.arc(32, 32, 30, 0, 7);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(32, 32, 15, 0, 7);
      c.fill();
    });
    for (const spot of SPOTS) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
      sprite.position.set((spot.at.x + spot.look.x) / 2, 1.35, (spot.at.z + spot.look.z) / 2);
      this.dots.push({ sprite, spot });
      this.root.add(sprite);
    }
    for (const f of this.sim.finds) {
      const o = solid(street.KEEPSAKE[f.item.id]());
      o.position.set(f.at.x, 0, f.at.z);
      o.rotation.y = f.at.x;
      o.scale.setScalar(1.25);
      this.finds.set(f.item.id, o);
      this.root.add(o);
    }
  }

  private async loadPets(): Promise<void> {
    await Promise.all(this.list.map((p) => load(p.variety)));
    if (this.gone) return;
    const map = paint(64, 64, (c) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 64, 64);
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    this.list.forEach((p, i) => {
      const model = petModel(p.variety);
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#2f3a2c', alphaMap: map, transparent: true, opacity: 0.42, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2;
      blob.position.y = 0.02;
      model.root.add(blob);
      for (const [slot, id] of Object.entries(p.worn)) if (id) wear(model, slot as WearSlot, id);
      this.root.add(model.root);
      this.pets.push({ id: p.id, model, animator: animatePet(model, i * 1.7 + 0.6), blob });
    });
    this.loading = false;
  }

  setDaylight(k: number): void {
    this.night = 1 - k;
    const mix = (n: string, d: string) => new THREE.Color(n).lerp(new THREE.Color(d), k);
    const dusk = 1 - Math.abs(k * 2 - 1); // naranja a media luz
    const horizon = mix('#4a5684', '#e4eef0').lerp(new THREE.Color('#f3c9a4'), dusk * 0.55);
    const zenith = mix('#20294f', '#8fc0e2').lerp(new THREE.Color('#8f93c4'), dusk * 0.4);
    const p = this.sky.geometry.attributes.position, c = this.sky.geometry.attributes.color as THREE.BufferAttribute, tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      tmp.copy(horizon).lerp(zenith, smooth(Math.max(0, Math.min(1, (p.getY(i) / 110) * 1.7))));
      c.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    c.needsUpdate = true;
    this.scene.fog!.color.copy(horizon);
    this.hills.forEach((h, i) => (h.material as THREE.MeshBasicMaterial).color.copy(mix('#3a4872', i ? '#a9c79f' : '#b9d3bd').lerp(horizon, i ? 0.3 : 0.55)));
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, 0.85 - k * 1.6);
    this.stars.visible = k < 0.5;
    this.clouds.forEach((s) => {
      s.material.color.copy(mix('#8490b8', '#ffffff'));
      s.material.opacity = 0.35 + 0.5 * k;
    });
    this.hemi.color.copy(mix('#8f9ede', '#ffffff'));
    this.hemi.groundColor.copy(mix('#48507a', '#bcc79e'));
    this.hemi.intensity = 0.95 + 0.2 * k;
    this.sun.color.copy(mix('#a9b6ea', '#fff1d8').lerp(new THREE.Color('#ffc48e'), dusk * 0.5));
    this.sun.intensity = 1.15 + 1.35 * k;
    this.scene.environmentIntensity = 0.22 + 0.2 * k;
    this.glass.emissiveIntensity = 0.95 * (1 - k);
    (this.glow!.material as THREE.MeshBasicMaterial).color.setScalar(0.78 + 0.5 * (1 - k));
  }

  // --- Cada fotograma ---------------------------------------------------------------------------

  update(dt: number): void {
    if (this.loading) return;
    this.time += dt;
    const { sim, time } = this;
    this.intro += dt;
    sim.step(dt);
    for (const b of this.pets) {
      const p = sim.pets.find((x) => x.id === b.id)!;
      b.model.setDetail?.(!this.coarse && p === sim.leader);
      b.animator.update(p, dt, time, 0);
      if (p.activity === 'caricia' && Math.random() < dt * 4) this.sparkleAt(p.walker.character.position, 0.9);
      if (p.moving) this.kick(p.walker.character.position, dt);
    }
    const lead = sim.leader.walker.character;
    this.sun.position.set(lead.position.x - 6, 15, lead.position.z + 7);
    this.sun.target.position.set(lead.position.x, 0, lead.position.z);
    this.animate(dt, lead.position);
    this.particles.update(dt, this.camera);
    this.follow(dt);
  }

  private sparkleAt(p: Vec2, y: number): void {
    this.particles.emit('brillo', p.x + (Math.random() - 0.5) * 0.7, y + Math.random() * 0.3, p.z + (Math.random() - 0.5) * 0.4);
  }

  /** Hojas o arena que saltan al pisar. */
  private kick(p: Vec2, dt: number): void {
    if (Math.hypot(p.x + 6.4, p.z - 8.9) < 1.15 && Math.random() < dt * 16) this.toss(p, false);
  }
  private toss(p: Vec2, fall: boolean, colors = ['#d58b45', '#e5b45c', '#b8623f', '#c99a55']): void {
    const i = this.nextBit++ % this.bits.length, b = this.bits[i];
    b.p.set(p.x + (Math.random() - 0.5) * (fall ? 7 : 0.9), fall ? 2.8 : 0.15, p.z + (Math.random() - 0.5) * (fall ? 7 : 0.9));
    b.v.set((Math.random() - 0.5) * (fall ? 0.4 : 1.7), fall ? 0 : 1.7 + Math.random() * 1.4, (Math.random() - 0.5) * (fall ? 0.4 : 1.7));
    b.r.set(Math.random() * 6, Math.random() * 6, 0);
    b.life = fall ? 6 : 2.6;
    b.fall = fall;
    this.leaves.setColorAt(i, new THREE.Color(colors[Math.floor(Math.random() * colors.length)]));
    this.leaves.instanceColor!.needsUpdate = true;
  }

  private animate(dt: number, lead: Vec2): void {
    const { time, sim } = this;
    // Puerta: abierta al salir; se cierra cuando ya están fuera y se abre al volver.
    const open = this.intro < 2.6 || sim.toHome < 1.6 ? 1 : 0;
    this.door.rotation.y += (-1.9 * open - this.door.rotation.y) * (1 - Math.exp(-dt * 4));
    // Agua
    this.water.forEach((w, i) => w.map!.offset.set(time * (0.012 + i * 0.03), Math.sin(time * 0.5 + i) * 0.03));
    for (let i = 0; i < this.drops.count; i++) {
      const jet = i % 9, a = (jet / 9) * Math.PI * 2, t = (time * 0.85 + i * 0.137) % 1;
      const r = 0.24 + t * 0.95, y = 1.56 + t * 1.5 - t * t * 2.7;
      this.drops.setMatrixAt(i, m4.compose(v3.set(Math.sin(a) * r, y, Math.cos(a) * r), q4.identity(), s3.setScalar(0.7 + (1 - t) * 0.7)));
    }
    this.drops.instanceMatrix.needsUpdate = true;
    // Patos: dan vueltas y se acercan a quien los visita
    const curious = sim.visiting?.id === 'patos';
    this.ducks.forEach((d, i) => {
      d.a += dt * (0.13 + i * 0.03);
      const goal = curious ? v3.set(-13.4 + (i - 1) * 0.8, 0, POND.z - POND.rz * 0.68 + (i % 2) * 0.35) : v3.set(POND.x + Math.cos(d.a) * POND.rx * (0.45 + i * 0.13), 0, POND.z + Math.sin(d.a) * POND.rz * (0.4 + i * 0.13));
      if (this.time < 0.1) d.o.position.copy(goal);
      const [dx, dz] = [goal.x - d.o.position.x, goal.z - d.o.position.z], l = Math.hypot(dx, dz);
      if (l > 0.04) {
        const v = Math.min(l, dt * 0.75);
        d.o.position.x += (dx / l) * v;
        d.o.position.z += (dz / l) * v;
        d.o.rotation.y += wrap(Math.atan2(dx, dz) - d.o.rotation.y) * Math.min(1, dt * 2.5);
      }
      d.o.position.y = 0.02 + Math.sin(time * 1.7 + i) * 0.012;
    });
    // Mariposas
    this.flutter.forEach((f, i) => {
      const t = time * 0.55 + f.phase;
      const close = i === 0 && sim.visiting?.id === 'mariposas';
      const goal = close ? v3.set(-13.25, 1.18, 7.75) : v3.set(f.home.x + Math.sin(t * 1.3) * 1.1 + Math.sin(t * 3.1) * 0.25, 0.85 + Math.sin(t * 2.3) * 0.3, f.home.z + Math.cos(t) * 0.9);
      const before = f.root.position.clone();
      f.root.position.lerp(goal, 1 - Math.exp(-dt * 2.4));
      const d = f.root.position.clone().sub(before);
      if (d.lengthSq() > 1e-7) f.root.rotation.y += wrap(Math.atan2(d.x, d.z) - f.root.rotation.y) * Math.min(1, dt * 5);
      const flap = 0.25 + Math.abs(Math.sin(time * 9 + f.phase)) * 1.15;
      f.wings.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * flap));
    });
    // Gorriones: picotean y echan a volar si alguien se acerca
    for (const b of this.birds) {
      const d = Math.hypot(b.root.position.x - lead.x, b.root.position.z - lead.z);
      b.t += dt;
      if (b.state === 'suelo') {
        const peck = Math.sin(time * 2.2 + b.phase * 3);
        b.root.rotation.x = peck > 0.5 ? (peck - 0.5) * 1.1 : 0;
        b.root.rotation.y = b.phase + Math.sin(time * 0.3 + b.phase) * 1.4;
        b.wings.forEach((w, k) => (w.rotation.set(0, (k ? 1 : -1) * 1.25, (k ? 1 : -1) * -0.9)));
        if (d < 2.4) {
          b.state = 'vuela';
          b.t = 0;
          b.dir = Math.atan2(b.root.position.x - lead.x, b.root.position.z - lead.z) + Math.sin(b.phase) * 0.5;
        }
      } else if (b.state === 'vuela') {
        const v = 3.4 + b.t * 1.3;
        b.root.position.x += Math.sin(b.dir) * v * dt;
        b.root.position.z += Math.cos(b.dir) * v * dt;
        b.root.position.y += (1.7 + b.t * 0.7) * dt;
        b.root.rotation.set(-0.35, b.dir, 0);
        b.wings.forEach((w, k) => w.rotation.set(0, 0, (k ? 1 : -1) * Math.sin(time * 26 + b.phase) * 1.0));
        if (b.t > 4) {
          b.state = 'lejos';
          b.root.visible = false;
          b.t = 0;
        }
      } else if (b.t > 14 && Math.hypot(b.home.x - lead.x, b.home.z - lead.z) > 9) {
        b.state = 'suelo';
        b.root.visible = true;
        b.root.position.copy(b.home);
      }
    }
    // Ardilla: a los pies del árbol; si alguien viene, trepa y se asoma
    const [tx, tz] = [-8.8, 17.2];
    const shy = Math.hypot(tx - lead.x, tz - lead.z) < 4.2;
    this.climb += ((shy ? 1 : 0) - this.climb) * (1 - Math.exp(-dt * (shy ? 2.2 : 0.8)));
    const c = this.climb, side = -2.6 + smooth(Math.min(1, c * 1.3)) * 0.9;
    this.squirrel.position.set(tx + Math.sin(side) * (0.62 - c * 0.3), c * 1.75, tz + Math.cos(side) * (0.62 - c * 0.3));
    this.squirrel.rotation.set(0, side + Math.sin(time * 0.7) * 0.3, 0);
    // Hojas en el aire
    if (Math.random() < dt * 0.35 && lead.z > STREET.kerb && lead.x < STREET.park.x1) this.toss(lead, true, ['#9cc07c', '#c5cf8a', '#f0cfcb']);
    if ((sim.visiting?.id === 'hojas' || sim.visiting?.id === 'arenero') && sim.leader.phase === 'hacer' && Math.random() < dt * 13) this.toss(sim.leader.walker.character.position, false, sim.visiting.id === 'arenero' ? ['#ecd8ad', '#dcc493'] : undefined);
    this.bits.forEach((b, i) => {
      if (b.life <= 0) return;
      b.life -= dt;
      b.v.y -= (b.fall ? 0.35 : 5) * dt;
      if (b.fall) b.v.y = Math.max(b.v.y, -0.55);
      b.p.addScaledVector(b.v, dt);
      if (b.fall) b.p.x += Math.sin(time * 2 + i) * dt * 0.4;
      if (b.p.y < 0.02) {
        b.p.y = 0.02;
        b.v.set(0, 0, 0);
      } else {
        b.r.x += dt * 2.4;
        b.r.y += dt * 1.7;
      }
      this.leaves.setMatrixAt(i, m4.compose(b.p, q4.setFromEuler(b.r), s3.setScalar(b.life > 0 ? Math.min(1, b.life * 2) : 0)));
      this.leaves.instanceMatrix.needsUpdate = true;
    });
    // Recuerdos: destellan de vez en cuando
    for (const [id, o] of this.finds) {
      const f = sim.finds.find((x) => x.item.id === id);
      if (!f) {
        this.sparkleAt({ x: o.position.x, z: o.position.z }, 0.6);
        o.removeFromParent();
        disposeObject(o);
        this.finds.delete(id);
      }
    }
    this.sparkle -= dt;
    if (this.sparkle < 0) {
      this.sparkle = 0.55;
      for (const f of sim.finds) if (Math.hypot(f.at.x - lead.x, f.at.z - lead.z) < 11) this.sparkleAt(f.at, 0.25);
    }
    // Señales
    for (const { sprite, spot } of this.dots) {
      const d = Math.hypot(spot.at.x - lead.x, spot.at.z - lead.z);
      const want = sim.visiting || d > 8.5 || this.camera.position.distanceTo(sprite.position) < 2.6 || this.intro < INTRO ? 0 : d < 2.3 ? 0.95 : 0.6;
      sprite.material.opacity += (want - sprite.material.opacity) * (1 - Math.exp(-dt * 5));
      sprite.visible = sprite.material.opacity > 0.02;
      sprite.position.y = 1.35 + Math.sin(time * 1.8 + spot.at.x) * 0.05;
      sprite.scale.setScalar(0.17 * (1 + 0.1 * Math.sin(time * 2.4)));
    }
    const path = sim.leader.walker.path, end = path.at(-1);
    const mark = this.target.material as THREE.MeshBasicMaterial;
    mark.opacity += ((end && this.intro > 2 ? 0.75 : 0) - mark.opacity) * (1 - Math.exp(-dt * 8));
    if (end) this.target.position.set(end.x, Math.abs(end.z) < STREET.road ? -0.06 : 0.025, end.z);
    // Las dos farolas más cercanas alumbran de verdad
    if (this.night > 0.02) {
      const near = PLACED.filter((p) => p.kind === 'farola').sort((a, b) => Math.hypot(a.x - lead.x, a.z - lead.z) - Math.hypot(b.x - lead.x, b.z - lead.z));
      this.lamps.forEach((l, i) => {
        l.position.set(near[i].x + Math.sin(near[i].rot ?? 0) * 0.42, 2.55, near[i].z + Math.cos(near[i].rot ?? 0) * 0.42);
        l.intensity = 11 * this.night;
      });
    } else this.lamps.forEach((l) => (l.intensity = 0));
  }

  private follow(dt: number): void {
    const { sim, camera } = this;
    const { position: p, facing } = sim.leader.walker.character;
    const eye = 0.8;
    const tall = camera.aspect < 1;
    let back = tall ? 5.4 : 4.8, up = 2, look = 0.6;
    if (this.intro < 2.4) {
      // Al salir se les ve de cara, cruzando la puerta.
      this.yaw = -Math.PI + 0.35;
      back = 5.4;
      up = 1.5;
    } else if (this.intro < INTRO) {
      // Después gira a su espalda y enseña la calle hacia las tiendas y el parque.
      this.yaw = -Math.PI + 0.35 + (AHEAD + Math.PI - 0.35) * smooth((this.intro - 2.4) / (INTRO - 2.4));
    } else if (sim.visiting && sim.leader.phase === 'hacer') {
      const side = wrap(this.yaw - facing) >= 0 ? 1 : -1;
      const want = facing + side * (sim.visiting.act === 'descansar' ? 2.4 : 1.2);
      this.yaw += wrap(want - this.yaw) * (1 - Math.exp(-dt * 1.5));
      back = tall ? 3.9 : 3.4;
      up = 1.3;
      look = 0.6;
    } else if (sim.leader.moving) {
      const d = wrap(facing - this.yaw);
      // Si viene hacia la cámara, esta gira despacio para no marear.
      const pace = Math.abs(d) > 2.5 ? 0.35 : 1.05;
      this.yaw += Math.max(-1, Math.min(1, d)) * dt * pace;
    }
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    let clear = 1;
    for (let t = 1; t > 0.2; t -= 0.05) {
      const [x, y, z] = [p.x - s * back * t, 0.75 + (up - 0.75) * t, p.z - c * back * t];
      if (BLOCKERS.some((b) => y > b.low && y < b.high && Math.hypot(b.x - x, b.z - z) < b.r)) clear = t - 0.05;
    }
    this.pull += (Math.max(0.58, clear) - this.pull) * (this.settled ? 1 - Math.exp(-dt * (clear < this.pull ? 6 : 1.6)) : 1);
    back *= this.pull;
    const want = new THREE.Vector3(p.x - s * back, up, p.z - c * back);
    // Nunca dentro de una casa ni fuera de la zona: se acerca y sube un poco.
    // De lado a las tiendas pasa por fuera de los toldos.
    const z = Math.max(FRONT_Z + (Math.abs(c) < 0.6 ? 2.7 : 0.75), Math.min(20, want.z));
    want.y += Math.abs(z - want.z) * 0.28;
    want.z = z;
    want.x = Math.max(-21.9, Math.min(21.9, want.x));
    const at = new THREE.Vector3(p.x + s * 0.7, look, p.z + c * 0.7);
    const k = this.settled ? 1 - Math.exp(-dt * 5) : 1;
    this.settled = true;
    this.pos.lerp(want, k);
    this.at.lerp(at, k);
    camera.position.copy(this.pos);
    camera.fov = tall ? 60 : 46;
    camera.lookAt(this.at.x, this.at.y + (eye - 0.8), this.at.z);
    camera.updateProjectionMatrix();
    this.sky.position.set(camera.position.x, 0, camera.position.z);
  }

  /** Dirección en el mundo de un gesto en la pantalla (x derecha, y abajo). */
  direction(x: number, y: number): Vec2 {
    // Mientras la cámara gira al salir, ya cuenta hacia dónde va a mirar.
    const yaw = this.intro < INTRO ? AHEAD : this.yaw;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return { x: -y * s - x * c, z: -y * c + x * s };
  }

  pick(x: number, y: number): StrollPick {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { ray } = this.ray;
    let best: StrollPick = null, near = Infinity;
    for (const p of this.sim.pets) {
      const { x: px, z: pz } = p.walker.character.position;
      v3.set(px, 0.55, pz);
      const d = ray.origin.distanceTo(v3);
      if (ray.distanceToPoint(v3) < 0.5 && d < near) {
        near = d;
        best = { kind: 'mascota', id: p.id };
      }
    }
    if (best) return best;
    for (const { sprite, spot } of this.dots) if (sprite.visible && ray.distanceToPoint(sprite.position) < 0.32) return { kind: 'rincon', spot };
    const at = ray.intersectPlane(new THREE.Plane(UP, 0), v3);
    return at && ray.origin.distanceTo(at) < 24 ? { kind: 'suelo', at: { x: at.x, z: at.z } } : null;
  }

  /** El dispositivo no llega: menos hierba y sombras más sencillas. */
  lighten(): void {
    this.coarse = true;
    this.grass.forEach((g) => (g.count = Math.round(g.count * 0.45)));
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  dispose(): void {
    this.gone = true;
    forgetFailures();
    this.particles.dispose();
    this.pets.forEach((p) => p.model.dispose());
    disposeObject(this.root);
    this.root.removeFromParent();
    this.env.dispose();
    this.scene.environment = null;
    this.scene.fog = null;
  }
}

const petal = (k: number): Pick<Part, 'rot'> => {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6 - (k % 2) * 0.4, k * 0.785, 0, 'YXZ')));
  return { rot: [e.x, e.y, e.z] };
};
/** Puntos de los caminos, para no plantar hierba encima. */
const streetPaths = () => PATHS.map((p) => ({ w: p.width, points: new THREE.CatmullRomCurve3(p.points.map(([x, z]) => new THREE.Vector3(x, z, 0)), !!p.closed).getSpacedPoints(p.points.length * 8) }));
