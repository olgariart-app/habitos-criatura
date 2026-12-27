// Suelo del barrio: césped, calzada, aceras, caminos y plaza. Cada zona es una forma plana con una
// textura pequeña que se repite en metros, así de cerca se ve nítida.
import * as THREE from 'three';
import { PATHS, STREET } from '../../core/game/catalog/neighbourhood';
import { box, noise3, paint, seeded, solid, type Part } from './build';

type Ctx = CanvasRenderingContext2D;
type Look = { size: number; draw: (c: Ctx, w: number, h: number) => void; rough?: number };
const fill = (c: Ctx, color: string, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
};
/** Motas repartidas que encajan al repetirse la textura. */
const specks = (c: Ctx, w: number, h: number, n: number, colors: string[], r: [number, number], seed: number, stretch = 1) => {
  const rnd = seeded(seed);
  for (let i = 0; i < n; i++) {
    const [x, y, s, a] = [rnd() * w, rnd() * h, r[0] + rnd() * (r[1] - r[0]), rnd() * 6.3];
    c.fillStyle = colors[Math.floor(rnd() * colors.length)];
    for (const dx of x < s * 2 ? [0, w] : x > w - s * 2 ? [0, -w] : [0])
      for (const dy of y < s * 2 ? [0, h] : y > h - s * 2 ? [0, -h] : [0]) {
        c.beginPath();
        c.ellipse(x + dx, y + dy, s, s * stretch, a, 0, 7);
        c.fill();
      }
  }
};
const GRASS: Look = {
  size: 3.2,
  draw: (c, w, h) => {
    fill(c, '#8fb071', w, h);
    specks(c, w, h, 260, ['#87a96a55', '#9dbb7c55', '#7fa26455'], [14, 40], 3);
    const rnd = seeded(8);
    c.lineWidth = 2;
    c.lineCap = 'round';
    for (let i = 0; i < 4200; i++) {
      const [x, y, l, a] = [rnd() * w, rnd() * h, 6 + rnd() * 9, rnd() * 6.3];
      c.strokeStyle = ['#7b9f5f', '#a5c283', '#86aa68', '#95b775'][i % 4];
      c.globalAlpha = 0.55;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
    c.globalAlpha = 1;
  },
};
const ROAD: Look = {
  size: 2.6,
  draw: (c, w, h) => {
    fill(c, '#8b8c90', w, h);
    specks(c, w, h, 90, ['#83848955', '#95969a55'], [20, 60], 4);
    specks(c, w, h, 5200, ['#82838a', '#95969b', '#9c9da1', '#7d7e84'], [0.7, 1.7], 5);
  },
};
const PAVING: Look = {
  size: 2.4,
  draw: (c, w, h) => {
    fill(c, '#a9a195', w, h);
    const rnd = seeded(6), n = 4, s = w / n;
    for (let y = 0; y < n; y++)
      for (let x = -1; x < n; x++) {
        c.fillStyle = ['#d3cbbd', '#cbc2b3', '#d9d2c5', '#c6bdae'][Math.floor(rnd() * 4)];
        for (const dx of [0, w]) {
          c.beginPath();
          c.roundRect(x * s + (y % 2 ? s / 2 : 0) + 3 + dx * (x < 0 ? 1 : 0), y * s + 3, s - 6, s - 6, 9);
          c.fill();
        }
      }
    specks(c, w, h, 1500, ['#b8ae9f66', '#e6dfd366', '#a89e9066'], [1, 2.6], 7);
  },
};
const COBBLE: Look = {
  size: 2.8,
  draw: (c, w, h) => {
    fill(c, '#a59a89', w, h);
    const n = 9, s = w / n;
    for (let y = 0; y < n; y++)
      for (let x = -1; x <= n; x++) {
        c.fillStyle = ['#d8c8b2', '#cdbba4', '#dfd2be', '#c7b59f', '#d6bfa8'][((((x % n) + n) % n) * 7 + y * 3) % 5];
        const j = (k: number) => (Math.sin((((x % n) + n) % n) * 12.9 + y * 78.2 + k) * 43758.5) % 1;
        c.beginPath();
        c.roundRect(x * s + (y % 2 ? s / 2 : 0) + 3 + j(1) * 2, y * s + 3 + j(2) * 2, s - 6, s - 6, 14);
        c.fill();
      }
    specks(c, w, h, 900, ['#b9a99344', '#efe5d644'], [1, 3], 2);
  },
};
const DIRT: Look = {
  size: 2.4,
  draw: (c, w, h) => {
    fill(c, '#d3bd98', w, h);
    specks(c, w, h, 120, ['#cab28b66', '#dcc8a566'], [14, 44], 12);
    specks(c, w, h, 2600, ['#c8b089', '#dfcca9', '#bda581', '#e6d8bb'], [0.7, 1.9], 13, 0.8);
  },
};

function material(l: Look, layer = 0): THREE.MeshStandardMaterial {
  const map = paint(512, 512, l.draw);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, roughness: l.rough ?? 0.95, polygonOffset: layer > 0, polygonOffsetFactor: -layer * 2, polygonOffsetUnits: -layer * 4 });
}
function lay(geo: THREE.BufferGeometry, l: Look, y: number, layer = 0): THREE.Mesh {
  // La forma viene en el plano x, z escrito como x, y.
  const p = geo.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2), n = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getY(i)];
    uv.set([x / l.size, z / l.size], i * 2);
    n.set([0, 1, 0], i * 3);
    p.setXYZ(i, x, y, z);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  // Al tumbar la forma se invierten las caras.
  geo.index!.array.reverse();
  const m = new THREE.Mesh(geo, material(l, layer));
  m.receiveShadow = true;
  return m;
}
const rect = (x0: number, x1: number, z0: number, z1: number, nx = 1, nz = 1) => new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).translate((x0 + x1) / 2, (z0 + z1) / 2, 0);

/** Banda con los bordes un poco irregulares que sigue una curva. */
function band(points: [number, number][], width: number, closed: boolean): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, z, 0)), closed);
  const n = points.length * 9;
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt((i / n) % (closed ? 1 : 1.0001)), t = curve.getTangentAt(Math.min(i / n, 1));
    for (const s of [-1, 0, 1]) {
      const w = (width / 2) * (1 + (noise3(p.x * 1.4 + s * 9, p.y * 1.4, 0, 3) - 0.5) * 0.45);
      pos.push(p.x - t.y * s * w, p.y + t.x * s * w, 0);
    }
    if (i < n) for (const k of [0, 1]) {
      const a = i * 3 + k;
      index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

export function streetGround(): THREE.Group {
  const g = new THREE.Group();
  const { road, kerb, plaza } = STREET;
  // Césped, con manchas suaves más claras y más oscuras
  const lawn = rect(-60, 60, kerb, 60, 80, 40);
  const grass = lay(lawn, GRASS, 0);
  const p = lawn.attributes.position, tint = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = 0.88 + noise3(p.getX(i) * 0.35, 0, p.getZ(i) * 0.35, 6) * 0.26;
    tint.set([v * 1.02, v, v * 0.94], i * 3);
  }
  lawn.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  (grass.material as THREE.MeshStandardMaterial).vertexColors = true;
  const back = lay(rect(-60, 60, -60, -5.6), GRASS, -0.01);
  g.add(grass, back, lay(rect(-60, 60, -road, road), ROAD, -0.09), lay(rect(-60, 60, -5.7, -road), PAVING, 0), lay(rect(-60, 60, road, kerb), PAVING, 0));
  g.add(lay(rect(plaza.x0, plaza.x1, kerb, 21), COBBLE, 0, 1));
  PATHS.forEach((q) => g.add(lay(band(q.points, q.width, !!q.closed), DIRT, 0.002, 1)));
  // Bordillos, pasos de cebra y tapas de registro
  const parts: Part[] = [];
  for (const s of [-1, 1]) for (let x = -30; x < 30; x += 1.2) parts.push({ geo: box(1.18, 0.12, 0.16, 0.025, 1), color: '#c9c1b4', as: 'barro', at: [x + 0.6, -0.045, s * (road + 0.02)] });
  for (let x = plaza.x0; x < 22; x += 1.2) parts.push({ geo: box(1.18, 0.05, 0.14, 0.02, 1), color: '#c2b7a5', as: 'barro', at: [x + 0.6, 0, kerb] });
  for (const c of STREET.crossings) for (let i = 0; i < 5; i++) parts.push({ geo: box(0.42, 0.012, road * 2 - 0.5, 0.004, 1), color: '#ece7dc', as: 'barro', at: [c + (i - 2) * 0.78, -0.087, 0] });
  for (let x = -28; x < 28; x += 3.4) if (STREET.crossings.every((c) => Math.abs(x - c) > 3)) parts.push({ geo: box(1.5, 0.01, 0.1, 0.004, 1), color: '#ddd8cd', as: 'barro', at: [x, -0.088, 0] });
  const trims = solid(parts);
  trims.castShadow = false;
  g.add(trims);
  return g;
}
