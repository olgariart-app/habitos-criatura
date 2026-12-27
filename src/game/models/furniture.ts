// Muebles, plantas y juguetes. Cada uno se apoya en y = 0, centrado, con el frente hacia +z.
// Las medidas en el suelo son las del catálogo (core/game/catalog/items.ts).
import * as THREE from 'three';
import { ball, box, capsule, cyl, glowing, lathe, leaf, merge, paint, pillow, reshape, ring, rough, seeded, soft, solid, tube, type Part } from './build';
import { finished, type Finish } from './finish';

const WOOD = '#d3a676';
const WOOD_DARK = '#9c6e49';
const WHITE = '#f1ece2';
const INK = '#3d4260';
const BLUE = '#7f9ad8';
const VIOLET = '#a592cf';
const CORAL = '#e39484';
const MINT = '#7dbda3';
const SUN = '#ebc074';
const LEAF = '#5c9a72';
const LEAF_LIGHT = '#8cc08f';
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

const make = (...o: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.add(...o);
  return g;
};
const shift = (parts: Part[], x: number, y: number, z: number): Part[] => parts.map((p) => ({ ...p, at: [(p.at?.[0] ?? 0) + x, (p.at?.[1] ?? 0) + y, (p.at?.[2] ?? 0) + z] }));
/** Patas torneadas, un poco abiertas. */
const legs = (w: number, d: number, h: number, color: string, r = 0.03): Part[] =>
  [-1, 1].flatMap((x) => [-1, 1].map((z): Part => ({ geo: lathe([[0.001, 0], [r * 0.62, 0], [r * 0.7, h * 0.08], [r * 0.95, h * 0.7], [r * 1.12, h], [0.001, h]], 16), color, as: 'madera', at: [(x * w) / 2 + x * h * 0.05, 0, (z * d) / 2 + z * h * 0.05], rot: [z * -0.05, 0, x * 0.05] })));
/** Costura que rodea un cojín a media altura. */
const piping = (w: number, d: number, r: number, y: number, color: string, z = 0, x = 0): Part => {
  const pts: [number, number, number][] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
    const k = 2 / (2 + (0.5 / Math.max(r, 0.05)) * 0.6);
    pts.push([x + Math.sign(c) * Math.abs(c) ** k * (w / 2), y, z + Math.sign(s) * Math.abs(s) ** k * (d / 2)]);
  }
  return { geo: tube(pts, 0.009, 72, 6, true), color, as: 'tela' };
};

/** Alfombra: disco o rectángulo fino con el dibujo en una textura y pelo corto. */
function rug(w: number, d: number, round: boolean, edge: string, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, fringe = false) {
  const px = 512;
  const map = paint(px, Math.round((px * d) / w), draw);
  const flatTop = round ? new THREE.CircleGeometry(w / 2 - 0.02, 56) : new THREE.PlaneGeometry(w - 0.06, d - 0.06);
  const uv = flatTop.toNonIndexed().attributes.uv;
  const geo = merge([{ geo: flatTop, color: '#ffffff', as: 'felpa' }]);
  geo.setAttribute('uv', uv);
  const top = new THREE.Mesh(geo, finished(new THREE.MeshStandardMaterial({ map, vertexColors: true })));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.031;
  top.receiveShadow = true;
  const parts: Part[] = round
    ? [{ geo: lathe([[0.001, 0], [w / 2, 0], [w / 2 + 0.012, 0.014], [w / 2 - 0.012, 0.03], [0.001, 0.028]], 64), color: edge }]
    : [{ geo: box(w, 0.03, d, 0.015), color: edge, at: [0, 0.015, 0] }];
  if (fringe) for (let i = 0; i < 34; i++) for (const s of [-1, 1]) parts.push({ geo: capsule(0.012, 0.07), color: edge, at: [s * (w / 2 + 0.035), 0.012, -d / 2 + 0.04 + (i / 33) * (d - 0.08)], rot: [(i % 3) * 0.14 - 0.14, 0, Math.PI / 2] });
  const rim = solid(parts, 'tela');
  rim.castShadow = false;
  return make(rim, top);
}
const fill = (c: CanvasRenderingContext2D, color: string, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
};
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

const pot = (r: number, h: number, color: string, finish: Finish = 'barro'): Part[] => [
  { geo: lathe([[0.001, 0], [r * 0.68, 0], [r * 0.74, h * 0.05], [r * 0.93, h * 0.72], [r * 0.95, h * 0.78], [r * 1.03, h * 0.8], [r * 1.05, h * 0.97], [r, h], [r * 0.9, h * 0.98], [r * 0.86, h * 0.84], [0.001, h * 0.84]], 40), color, as: finish },
  { geo: lathe([[0.001, 0], [r * 0.95, 0], [r * 1.05, h * 0.09], [r, h * 0.1], [0.001, h * 0.05]], 40), color, as: finish },
  { geo: rough(ball(r * 0.86, 22, 10), r * 0.06, 9 / r / 4, 3), color: '#5d4638', as: 'tierra', at: [0, h * 0.84, 0], scale: [1, 0.14, 1] },
];
const bowl = (x: number, color: string, inner: string, content?: Part): Part[] => [
  {
    geo: lathe([[0.001, 0.006], [0.13, 0.006], [0.14, 0], [0.165, 0], [0.19, 0.012], [0.218, 0.05], [0.222, 0.085], [0.212, 0.112], [0.2, 0.118], [0.188, 0.112], [0.18, 0.085], [0.15, 0.052], [0.001, 0.045]], 48),
    color, color2: inner, as: 'ceramica', at: [x, 0, 0],
    mix: (p) => (Math.hypot(p.x, p.z) < 0.206 && p.y > 0.04 ? 1 : 0),
  },
  { geo: ring(0.2215, 0.0035, Math.PI * 2, 48), color: inner, as: 'ceramica', at: [x, 0.068, 0], rot: flat },
  ...(content ? [content] : []),
];
const books = (x0: number, x1: number, y: number, z: number, seed: number, h: number): Part[] => {
  const rnd = seeded(seed);
  const out: Part[] = [];
  const colors = [BLUE, CORAL, WHITE, MINT, VIOLET, SUN, INK, '#c9b79c', '#8c6f8e'];
  for (let x = x0; x < x1 - 0.05; ) {
    const w = 0.032 + rnd() * 0.032;
    const tall = h * (0.66 + rnd() * 0.3), deep = 0.19 + rnd() * 0.04;
    const color = colors[Math.floor(rnd() * colors.length)];
    const lean = rnd() > 0.88 ? 0.09 : 0;
    const at: [number, number, number] = [x + w / 2 + lean * tall * 0.4, y + tall / 2, z];
    // Tapas, hojas y dos hilos en el lomo.
    out.push({ geo: box(w - 0.003, tall, deep, 0.007, 1), color, as: 'cuero', at, rot: [0, 0, -lean] });
    out.push({ geo: box(w * 0.66, 0.006, deep * 0.92, 0.002, 1), color: '#efe6d3', as: 'papel', at: [at[0] + lean * tall * 0.5, at[1] + tall / 2 + 0.001, z], rot: [0, 0, -lean] });
    if (!lean) for (const k of [0.32, -0.3]) out.push({ geo: box(w, 0.007, deep, 0.003, 1), color: rnd() > 0.5 ? '#e8d6a8' : WHITE, as: 'papel', at: [at[0], at[1] + tall * k, z + 0.002] });
    x += w + lean * tall;
  }
  return out;
};
/** Tallo con hoja: sale de `from`, sube y se abre hacia el ángulo `a`. */
const stalk = (a: number, reach: number, h: number, y0: number, r: number, color: string): { stem: Part; tip: [number, number, number] } => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const tip: [number, number, number] = [s * reach, y0 + h, c * reach];
  return { stem: { geo: tube([[s * 0.02, y0 - 0.03, c * 0.02], [s * reach * 0.25, y0 + h * 0.5, c * reach * 0.25], [s * reach * 0.6, y0 + h * 0.85, c * reach * 0.6], tip], r, 14, 6), color, as: 'hoja' }, tip };
};
/** Mancha del nervio central y de los laterales de una hoja. */
const veins = (len: number, wide: number) => (p: THREE.Vector3) => {
  const t = p.z / len, x = Math.abs(p.x);
  return Math.max(0, 1 - x / (wide * 0.035)) * 0.9 + (Math.sin((t * 9 - x / wide * 4) * Math.PI * 2) > 0.86 ? 0.35 : 0) + (1 - t) * 0.12;
};

/** Los giros se escriben como inclinación y después orientación: la hoja se inclina y luego mira hacia su lado. */
const yxz = (p: Part): Part => {
  if (!p.rot || p.as !== 'hoja') return p;
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rot[0], p.rot[1], p.rot[2], 'YXZ')));
  return { ...p, rot: [e.x, e.y, e.z] };
};
const mug = (color: string, drink: string): Part[] => [
  { geo: lathe([[0.001, 0], [0.042, 0], [0.05, 0.01], [0.055, 0.1], [0.05, 0.104], [0.045, 0.098], [0.04, 0.02], [0.001, 0.02]], 28), color, as: 'ceramica' },
  { geo: ring(0.028, 0.008, Math.PI * 1.1, 16), color, at: [0.054, 0.054, 0], rot: [0, 0, -Math.PI * 0.55], as: 'ceramica' },
  { geo: cyl(0.045, 0.045, 0.004, 24), color: drink, at: [0, 0.084, 0], as: 'salsa' },
];
/** Cesta de mimbre: vueltas de cordón, una sobre otra. */
const basket = (r: number, h: number): Part[] => {
  const n = Math.round(h / 0.022);
  return [
    { geo: cyl(r * 0.9, r * 0.84, h * 0.94, 24), color: '#a98455', at: [0, h * 0.47, 0], as: 'tela' },
    ...Array.from({ length: n }, (_, i): Part => ({ geo: ring(r * (0.86 + 0.08 * (i / n)), 0.0125, Math.PI * 2, 28), color: i % 4 === 2 ? '#efe2c6' : '#cfa871', at: [0, 0.012 + i * 0.022, 0], rot: flat, as: 'tela' })),
  ];
};
/** Mata de hojas pequeñas. */
const bush = (r: number, n: number, seed: number): Part[] => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i): Part => yxz({ geo: leaf(r * (1 + rnd() * 0.5), r * 0.55, { bend: 0.7, seg: 6 }), color: i % 2 ? LEAF : '#74ae80', color2: LEAF_LIGHT, mix: (p) => Math.max(0, 1 - Math.abs(p.x) / (r * 0.05)), at: [0, 0, 0], rot: [-1.35 + (i / n) * 0.9, i * 2.4, 0], as: 'hoja' }));
};

/** Puf de gajos: esfera achatada con hendiduras donde van las costuras. */
function reshapeGores(r: number, h: number, n: number) {
  return reshape(new THREE.SphereGeometry(1, n * 8, 24), (p) => {
    const a = Math.atan2(p.z, p.x), flatness = Math.hypot(p.x, p.z);
    const seam = 1 - 0.07 * Math.abs(Math.cos((a * n) / 2)) ** 10 * Math.min(1, flatness * 2);
    p.set(p.x * r * seam, Math.sign(p.y) * Math.abs(p.y) ** 0.8 * h * seam, p.z * r * seam);
  });
}

const MAKE: Record<string, () => THREE.Object3D> = {
  // --- Camas y asientos
  cama: () =>
    make(
      solid([
        { geo: soft(1.18, 0.2, 0.98, 0.1, 0.02, 14), color: BLUE, at: [0, 0.1, 0] },
        piping(1.17, 0.97, 0.1, 0.105, '#5f79b8'),
        { geo: pillow(1.06, 0.2, 0.86, 18), color: '#e9e6de', at: [0, 0.18, 0], as: 'felpa' },
      ], 'tela'),
    ),
  'cama-nido': () =>
    make(
      solid([
        { geo: cyl(0.5, 0.54, 0.12, 44), color: '#cfc2ea', at: [0, 0.06, 0], as: 'tela' },
        { geo: rough(new THREE.TorusGeometry(0.47, 0.155, 18, 56), 0.02, 5, 5), color: VIOLET, color2: '#b9a9de', mix: (p) => (p.z > 0 ? 0.5 : 0), at: [0, 0.17, 0], rot: [-Math.PI / 2, 0, 0], as: 'felpa' },
        { geo: rough(ball(0.41, 32, 14), 0.02, 6, 2), color: WHITE, at: [0, 0.16, 0], scale: [1, 0.2, 1], as: 'felpa' },
      ]),
    ),
  'cama-tarima': () =>
    make(
      solid([
        ...legs(1.06, 1.32, 0.14, WOOD_DARK, 0.045),
        { geo: box(1.3, 0.1, 1.6, 0.035), color: WOOD, at: [0, 0.17, 0], as: 'madera' },
        ...[-0.42, -0.14, 0.14, 0.42].map((x): Part => ({ geo: box(0.25, 0.42, 0.045, 0.022), color: WOOD, at: [x, 0.42, -0.755], as: 'madera' })),
        { geo: box(1.3, 0.1, 0.08, 0.04), color: WOOD_DARK, at: [0, 0.68, -0.755], as: 'madera' },
        ...[-1, 1].map((s): Part => ({ geo: box(0.08, 0.56, 0.08, 0.035), color: WOOD_DARK, at: [s * 0.61, 0.42, -0.755], as: 'madera' })),
        { geo: soft(1.18, 0.19, 1.44, 0.07, 0.012), color: WHITE, at: [0, 0.31, 0.04], as: 'tela' },
        { geo: soft(1.24, 0.2, 0.9, 0.08, 0.02, 14), color: MINT, color2: '#94cdb6', mix: (p) => (Math.abs(p.x * 6 - Math.round(p.x * 6)) < 0.12 ? 1 : 0), at: [0, 0.335, 0.34], as: 'punto' },
        { geo: soft(1.24, 0.06, 0.2, 0.03, 0.006), color: WHITE, at: [0, 0.432, -0.08], as: 'tela' },
        { geo: pillow(0.86, 0.24, 0.44), color: '#f3dfb6', at: [0, 0.47, -0.45], rot: [-0.24, 0, 0], as: 'tela' },
      ]),
    ),
  puf: () => {
    const parts: Part[] = [];
    // Gajos cosidos.
    parts.push({ geo: reshapeGores(0.5, 0.25, 10), color: CORAL, at: [0, 0.24, 0], as: 'punto' });
    parts.push({ geo: ball(0.045, 16, 10), color: '#c97767', at: [0, 0.475, 0], scale: [1, 0.45, 1], as: 'cuero' });
    return make(solid(parts));
  },
  sofa: () => {
    const [main, light] = ['#6f86c4', '#8199d2'];
    return make(
      solid([
        ...legs(1.6, 0.68, 0.13, WOOD_DARK, 0.04),
        { geo: soft(1.84, 0.22, 0.9, 0.06, 0.005), color: main, at: [0, 0.235, 0] },
        ...[-1, 1].map((s): Part => ({ geo: soft(0.8, 0.52, 0.26, 0.11, 0.025), color: light, at: [s * 0.38, 0.62, -0.27], rot: [-0.14, 0, 0] })),
        { geo: soft(1.84, 0.5, 0.16, 0.075, 0.005), color: main, at: [0, 0.52, -0.39] },
        ...[-1, 1].map((s): Part => ({ geo: soft(0.22, 0.42, 0.9, 0.1, 0.012), color: main, at: [s * 0.83, 0.4, 0] })),
        ...[-1, 1].map((s): Part => ({ geo: soft(0.7, 0.17, 0.7, 0.07, 0.022), color: light, at: [s * 0.355, 0.395, 0.1] })),
        ...[-1, 1].map((s) => piping(0.69, 0.69, 0.07, 0.42, main, 0.1, s * 0.355)),
        { geo: pillow(0.42, 0.18, 0.42), color: SUN, at: [-0.5, 0.63, -0.02], rot: [1.2, 0.3, 0.1], as: 'punto' },
        { geo: pillow(0.36, 0.16, 0.36), color: WHITE, color2: CORAL, mix: (p) => (Math.abs(p.x * 14 - Math.round(p.x * 14)) < 0.16 ? 1 : 0), at: [0.52, 0.61, -0.02], rot: [1.2, -0.25, -0.12] },
      ], 'tela'),
    );
  },

  // --- Alfombras
  alfombra: () =>
    rug(2.2, 2.2, true, '#c8d2f4', (c, w, h) => {
      fill(c, '#dfe5fa', w, h);
      disc(c, w / 2, h / 2, w * 0.43, '#a9baf0');
      disc(c, w / 2, h / 2, w * 0.36, '#e9edfc');
      disc(c, w / 2, h / 2, w * 0.17, '#f3cfc6');
    }),
  'alfombra-rayas': () =>
    rug(2.4, 1.6, false, '#efe7d8', (c, w, h) => {
      fill(c, '#f3ecdf', w, h);
      const colors = ['#e39484', '#ebc074', '#7dbda3', '#7f9ad8', '#a592cf'];
      colors.forEach((k, i) => {
        c.fillStyle = k;
        c.fillRect((w / 5) * i + w * 0.045, 0, w * 0.11, h);
        c.fillStyle = '#ffffff66';
        for (let y = 0; y < h; y += 26) c.fillRect((w / 5) * i + w * 0.092, y, w * 0.016, 13);
      });
    }, true),
  'alfombra-geo': () =>
    rug(2.4, 2.0, false, '#454c70', (c, w, h) => {
      fill(c, '#50587f', w, h);
      const s = w / 6;
      const colors = ['#7f9ad8', '#e39484', '#ebc074', '#e8e4f6', '#7dbda3'];
      for (let x = 0; x < 6; x++)
        for (let y = 0; y < 5; y++) {
          c.fillStyle = colors[(x * 2 + y * 3) % 5];
          c.beginPath();
          c.arc(x * s + ((x + y) % 2 ? s : 0), y * s + (y % 2 ? s : 0), s * 0.92, 0, 7);
          c.save();
          c.clip(new Path2D(`M${x * s} ${y * s}h${s}v${s}h${-s}z`));
          c.fill();
          c.restore();
        }
    }),
  'alfombra-orbita': () =>
    rug(2.2, 2.2, true, '#2d3360', (c, w, h) => {
      fill(c, '#343b6e', w, h);
      c.lineWidth = 5;
      for (const [r, col] of [[0.18, '#6f7cc8'], [0.29, '#8d98dc'], [0.41, '#6f7cc8']] as const) {
        c.strokeStyle = col;
        c.beginPath();
        c.arc(w / 2, h / 2, w * r, 0, 7);
        c.stroke();
      }
      disc(c, w / 2, h / 2, w * 0.1, '#f3c46b');
      disc(c, w * 0.66, h * 0.41, 20, '#e39484');
      disc(c, w * 0.25, h * 0.64, 27, '#7dbda3');
      disc(c, w * 0.63, h * 0.88, 34, '#a592cf');
    }),
  'alfombra-vinilo': () =>
    rug(2.0, 2.0, true, '#23273f', (c, w, h) => {
      fill(c, '#2b304c', w, h);
      c.strokeStyle = '#434a70';
      c.lineWidth = 2.5;
      for (let r = 0.2; r < 0.48; r += 0.022) {
        c.beginPath();
        c.arc(w / 2, h / 2, w * r, 0, 7);
        c.stroke();
      }
      disc(c, w / 2, h / 2, w * 0.16, '#e39484');
      disc(c, w / 2, h / 2, w * 0.03, '#f4f1ea');
    }),

  // --- Mesas y estanterías
  mesa: () =>
    make(
      solid([
        ...legs(1.02, 0.54, 0.38, WOOD_DARK, 0.04),
        ...[-1, 0, 1].map((i): Part => ({ geo: box(1.3, 0.06, 0.262, 0.018), color: ['#d3a676', '#cb9c6b', '#d9ae80'][i + 1], at: [0, 0.405, i * 0.266], as: 'madera' })),
        { geo: box(1.06, 0.06, 0.56, 0.015), color: WOOD_DARK, at: [0, 0.35, 0], as: 'madera' },
        { geo: box(0.31, 0.04, 0.23, 0.01, 1), color: BLUE, at: [-0.3, 0.456, 0.05], rot: [0, 0.3, 0], as: 'cuero' },
        { geo: box(0.3, 0.026, 0.222, 0.004, 1), color: '#efe6d3', at: [-0.296, 0.456, 0.054], rot: [0, 0.3, 0], as: 'papel' },
        { geo: box(0.27, 0.034, 0.2, 0.01, 1), color: CORAL, at: [-0.29, 0.494, 0.05], rot: [0, 0.08, 0], as: 'cuero' },
        ...shift(mug(WHITE, '#8a5a3c'), 0.33, 0.435, -0.06),
      ]),
    ),
  'mesa-redonda': () =>
    make(
      solid([
        { geo: lathe([[0.001, 0], [0.4, 0], [0.445, 0.014], [0.45, 0.034], [0.44, 0.046], [0.001, 0.046]], 56), color: WHITE, at: [0, 0.455, 0], as: 'ceramica' },
        { geo: lathe([[0.001, 0], [0.24, 0], [0.26, 0.012], [0.25, 0.03], [0.09, 0.06], [0.05, 0.13], [0.042, 0.36], [0.08, 0.43], [0.18, 0.457], [0.001, 0.457]], 40), color: WOOD_DARK, as: 'madera' },
        { geo: lathe([[0.001, 0], [0.05, 0], [0.085, 0.07], [0.072, 0.15], [0.034, 0.21], [0.043, 0.24], [0.036, 0.24], [0.026, 0.21], [0.001, 0.2]], 32), color: MINT, color2: '#a9d6c3', at: [0.08, 0.501, -0.08], as: 'ceramica' },
        ...[0, 1, 2, 3, 4].flatMap((i) => {
          const st = stalk(i * 1.26 + 0.4, 0.09 + (i % 2) * 0.04, 0.2 + (i % 3) * 0.05, 0.72, 0.004, '#8a9a62');
          return shift([st.stem, ...[0, 1, 2, 3, 4].map((k): Part => ({ geo: rough(ball(0.022, 10, 8), 0.004, 60, i + k), color: ['#ecd9b0', '#e8b7a4', '#f4ecd9'][(i + k) % 3], as: 'felpa', at: [st.tip[0] + Math.sin(k * 2.4) * 0.018, st.tip[1] - k * 0.022, st.tip[2] + Math.cos(k * 2.4) * 0.018] }))], 0.08, 0, -0.08);
        }),
      ]),
    ),
  estanteria: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.055, 1.0, 0.42, 0.016, 2), color: WOOD, at: [s * 0.62, 0.5, 0], as: 'madera' })),
        ...[0.08, 0.52, 0.97].map((y): Part => ({ geo: box(1.28, 0.05, 0.42, 0.014, 2), color: '#cb9c6b', at: [0, y, 0], as: 'madera' })),
        { geo: box(1.2, 0.95, 0.03, 0.01, 1), color: '#b88a5f', at: [0, 0.5, -0.18], as: 'madera' },
        ...books(-0.57, 0.12, 0.107, 0.02, 7, 0.36),
        ...shift(basket(0.13, 0.17), 0.37, 0.106, 0.03),
        ...books(-0.1, 0.57, 0.547, 0.02, 21, 0.36),
        ...shift(basket(0.12, 0.16), -0.4, 0.546, 0.02),
        ...shift(pot(0.085, 0.12, WHITE, 'ceramica'), -0.36, 0.997, 0),
        ...shift(bush(0.13, 12, 5), -0.36, 1.1, 0),
        ...shift(mug(CORAL, '#c98b5b'), 0.3, 0.997, 0.04),
      ]),
    ),
  libreria: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.055, 2.0, 0.46, 0.016, 2), color: WHITE, at: [s * 0.47, 1, 0], as: 'madera' })),
        ...[0.07, 0.55, 1.03, 1.5, 1.97].map((y): Part => ({ geo: box(0.98, 0.05, 0.46, 0.014, 2), color: WHITE, at: [0, y, 0], as: 'madera' })),
        { geo: box(0.92, 1.92, 0.03, 0.01, 1), color: '#dcd3c4', at: [0, 1, -0.2], as: 'madera' },
        ...books(-0.42, 0.42, 0.1, 0.02, 5, 0.4),
        ...books(-0.42, 0.02, 0.58, 0.02, 14, 0.4),
        ...shift(basket(0.14, 0.19), 0.25, 0.576, 0.03),
        ...books(-0.05, 0.42, 1.06, 0.02, 33, 0.4),
        ...shift(pot(0.085, 0.12, '#cf8f74'), -0.25, 1.056, 0.03),
        ...shift(bush(0.13, 14, 9), -0.25, 1.17, 0.03),
        ...books(-0.42, 0.2, 1.53, 0.02, 52, 0.38),
        { geo: lathe([[0.001, 0], [0.05, 0], [0.08, 0.06], [0.05, 0.15], [0.03, 0.18], [0.036, 0.2], [0.001, 0.19]], 28), color: BLUE, color2: '#b9c8ea', at: [0.32, 1.526, 0.03], as: 'ceramica' },
      ]),
    ),

  // --- Plantas
  monstera: () => {
    const parts: Part[] = pot(0.23, 0.32, '#d08f77');
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, h = 0.34 + (i % 4) * 0.17, reach = 0.17 + (i % 3) * 0.07;
      const { stem, tip } = stalk(a, reach, h, 0.29, 0.009, '#6d9c66');
      const [len, wide] = [0.36 - (i % 3) * 0.04, 0.33 - (i % 3) * 0.04];
      parts.push(stem, { geo: leaf(len, wide, { bend: 0.5, fold: 0.22, cuts: 4.5 }), color: i % 3 === 1 ? '#6faa79' : LEAF, color2: '#a9d29a', mix: veins(len, wide), as: 'hoja', at: tip, rot: [0.15 + (i % 2) * 0.2, a, 0] });
    }
    return make(solid(parts.map(yxz)));
  },
  cactus: () => {
    const body = (r: number, len: number, ribs: number) =>
      reshape(new THREE.CapsuleGeometry(r, len, 10, ribs * 6), (p) => {
        const k = 1 - 0.13 * Math.abs(Math.cos((Math.atan2(p.z, p.x) * ribs) / 2)) ** 3;
        p.x *= k;
        p.z *= k;
      });
    const parts: Part[] = [
      ...pot(0.18, 0.22, '#c9b9e0', 'ceramica'),
      { geo: body(0.13, 0.4, 11), color: '#5f9f78', color2: '#7fb98c', at: [0, 0.47, 0], as: 'hoja' },
      { geo: body(0.062, 0.14, 8), color: '#6eab82', color2: '#8fc598', at: [0.2, 0.6, 0], as: 'hoja' },
      { geo: capsule(0.045, 0.1), color: '#6aa67e', at: [0.14, 0.5, 0], rot: [0, 0, 1.3], as: 'hoja' },
      { geo: body(0.052, 0.1, 8), color: '#6eab82', color2: '#8fc598', at: [-0.17, 0.5, 0.02], rot: [0, 0, 0.25], as: 'hoja' },
    ];
    for (let i = 0; i < 44; i++) {
      const a = ((i % 11) + 0.5) * ((Math.PI * 2) / 11), y = 0.3 + Math.floor(i / 11) * 0.12;
      for (const t of [-0.5, 0.5]) parts.push({ geo: cyl(0.0008, 0.0026, 0.034, 4), color: '#f5efda', as: 'papel', at: [Math.cos(a) * 0.137, y, Math.sin(a) * 0.137], rot: [Math.sin(a) * 1.5 + t * 0.6, 0, -Math.cos(a) * 1.5 + t * 0.6] });
    }
    for (let i = 0; i < 9; i++) parts.push({ geo: leaf(0.075, 0.04, { bend: -0.6, seg: 5 }), color: '#ea9c8d', color2: '#f8d6c4', mix: (p) => p.z / 0.075, as: 'hoja', at: [0, 0.79, 0], rot: [-0.55 - (i % 2) * 0.35, i * 0.7, 0] });
    parts.push({ geo: ball(0.016, 10, 8), color: SUN, at: [0, 0.812, 0], as: 'miga' });
    for (let i = 0; i < 9; i++) parts.push({ geo: rough(ball(0.02, 8, 6), 0.006, 40, i), color: ['#d9cdbb', '#b9ab98', '#efe7d9'][i % 3], as: 'barro', at: [Math.sin(i * 2.4) * (0.1 + (i % 3) * 0.02), 0.2, Math.cos(i * 2.4) * (0.1 + (i % 3) * 0.02)] });
    return make(solid(parts.map(yxz)));
  },
  ficus: () => {
    const rnd = seeded(9);
    const parts: Part[] = [
      ...pot(0.26, 0.36, WHITE, 'ceramica'),
      { geo: tube([[0, 0.28, 0], [0.03, 0.6, 0.02], [-0.03, 0.9, 0], [0.01, 1.3, 0]], 0.03, 20, 10), color: '#8b6a4c', as: 'madera' },
      ...[0, 1, 2, 3].map((i): Part => ({ geo: tube([[0, 0.85 + i * 0.1, 0], [Math.sin(i * 1.7) * 0.12, 1.05 + i * 0.1, Math.cos(i * 1.7) * 0.12], [Math.sin(i * 1.7) * 0.22, 1.25 + i * 0.09, Math.cos(i * 1.7) * 0.22]], 0.012, 10, 6), color: '#8b6a4c', as: 'madera' })),
    ];
    for (let i = 0; i < 150; i++) {
      // Hojas repartidas por la copa, mirando hacia fuera.
      const y = 1 - (2 * (i + 0.5)) / 150, a = i * 2.39996, r = Math.sqrt(1 - y * y), k = 0.62 + rnd() * 0.38;
      const len = 0.13 + rnd() * 0.05;
      parts.push({ geo: leaf(len, 0.075, { bend: 0.45, seg: 4 }), color: ['#4f8d66', '#63a077', '#78b185'][i % 3], color2: '#a5cf9d', mix: (p) => Math.max(0, 1 - Math.abs(p.x) / 0.006) * 0.8, as: 'hoja', at: [Math.sin(a) * r * 0.29 * k, 1.36 + y * 0.33 * k, Math.cos(a) * r * 0.29 * k], rot: [-y * 0.9 + rnd() * 0.5, a + rnd() * 0.6, 0] });
    }
    return make(solid(parts.map(yxz)));
  },

  // --- Cuencos y luz
  cuenco: () => make(solid(bowl(0, MINT, '#f0ebdf'))),
  'cuenco-doble': () =>
    make(
      solid([
        { geo: box(0.94, 0.05, 0.46, 0.022), color: WOOD, at: [0, 0.035, 0], as: 'madera' },
        ...[-1, 1].map((s): Part => ({ geo: box(0.05, 0.03, 0.4, 0.012), color: WOOD_DARK, at: [s * 0.36, 0.012, 0], as: 'madera' })),
        ...shift([...bowl(-0.23, WHITE, '#dfe5f0'), ...bowl(0.23, WHITE, '#dfe5f0', { geo: cyl(0.168, 0.16, 0.016, 32), color: '#9cc4dd', at: [0.23, 0.076, 0], as: 'salsa' })], 0, 0.056, 0),
      ]),
    ),
  lampara: () => {
    const g = make(
      solid([
        { geo: lathe([[0.001, 0], [0.21, 0], [0.22, 0.016], [0.2, 0.034], [0.04, 0.046], [0.022, 0.07], [0.001, 0.07]], 40), color: '#b98e5d', as: 'madera' },
        { geo: cyl(0.014, 0.016, 1.42, 14), color: '#c9a468', at: [0, 0.76, 0], as: 'metal' },
        { geo: ring(0.236, 0.008, Math.PI * 2, 48), color: '#c9a468', at: [0, 1.375, 0], rot: flat, as: 'metal' },
        { geo: ring(0.135, 0.007, Math.PI * 2, 40), color: '#c9a468', at: [0, 1.662, 0], rot: flat, as: 'metal' },
        { geo: tube([[0.09, 1.4, 0.03], [0.092, 1.3, 0.03], [0.09, 1.2, 0.03]], 0.003, 6, 5), color: '#c9a468', as: 'metal' },
        { geo: ball(0.013, 10, 8), color: WOOD_DARK, at: [0.09, 1.19, 0.03], as: 'madera' },
      ]),
      // Pantalla plisada.
      glowing([{ geo: reshape(lathe([[0.134, 0.285], [0.236, 0], [0.226, 0], [0.124, 0.275]], 120), (p) => { const k = 1 + 0.022 * Math.sin(Math.atan2(p.z, p.x) * 40); p.x *= k; p.z *= k; }), color: '#f3c988', color2: '#fff0cf', mix: (p) => 0.35 + 0.5 * Math.sin((p.y / 0.285) * Math.PI) + 0.25 * Math.sin(Math.atan2(p.z, p.x) * 40), at: [0, 1.378, 0] }]),
    );
    g.userData.light = 1.45;
    return g;
  },

  // --- Especiales
  acuario: () => {
    const water = new THREE.Mesh(box(1.1, 0.52, 0.48, 0.03), new THREE.MeshStandardMaterial({ color: '#8fcbe4', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }));
    water.position.y = 0.76;
    const fish = (x: number, y: number, z: number, color: string, stripe: string, s: number): Part[] => {
      const fin = (w: number, l: number, at: [number, number, number], rot: [number, number, number]): Part => ({ geo: leaf(l, w, { bend: 0, fold: 0.1, seg: 5, point: 1.6 }), color, color2: stripe, mix: (p) => p.z / l, at, rot, as: 'hoja' });
      return [
        { geo: reshape(ball(0.05, 18, 12), (p) => { p.x *= 1.5 - 0.1 * s; p.y *= 0.95 * (1 - 0.35 * Math.max(0, (-p.x * s) / 0.075)); p.z *= 0.55; }), color, color2: stripe, mix: (p) => (Math.sin(p.x * 95 + 1) > 0.55 ? 1 : 0), at: [x, y, z], as: 'jugoso' },
        fin(0.08, 0.07, [x - s * 0.06, y, z], [0, s * -Math.PI / 2, Math.PI / 2]),
        fin(0.05, 0.05, [x - s * 0.01, y + 0.035, z], [-0.9, s * -Math.PI / 2, 0]),
        ...[-1, 1].map((k): Part => ({ geo: ball(0.008, 8, 6), color: '#26293b', at: [x + s * 0.048, y + 0.01, z + k * 0.019], as: 'salsa' })),
      ];
    };
    const rnd = seeded(5);
    const parts: Part[] = [
        ...legs(1.04, 0.42, 0.1, WOOD_DARK, 0.035),
        { geo: box(1.2, 0.4, 0.58, 0.03), color: WOOD, at: [0, 0.3, 0], as: 'madera' },
        ...[-1, 1].flatMap((s): Part[] => [
          { geo: box(0.55, 0.32, 0.02, 0.01, 1), color: '#cb9c6b', at: [s * 0.29, 0.3, 0.29], as: 'madera' },
          { geo: ball(0.016, 12, 8), color: '#c9a468', at: [s * 0.06, 0.32, 0.308], as: 'metal' },
        ]),
        { geo: rough(box(1.08, 0.09, 0.46, 0.02, 4), 0.012, 9, 3), color: '#e8d2a6', at: [0, 0.545, 0], as: 'tierra' },
        ...Array.from({ length: 22 }, (_, i): Part => ({ geo: rough(ball(0.018 + rnd() * 0.016, 8, 6), 0.005, 40, i), color: ['#b9ab98', '#d9cdbb', '#8f9aa8', '#e6b9a4'][i % 4], at: [(rnd() - 0.5) * 1.0, 0.595, (rnd() - 0.5) * 0.4], as: 'barro' })),
        { geo: rough(ball(0.1, 20, 14), 0.03, 14, 6), color: '#8b8fa8', at: [0.2, 0.62, -0.04], scale: [1.1, 0.9, 0.8], as: 'barro' },
        { geo: box(1.14, 0.045, 0.52, 0.015), color: INK, at: [0, 1.04, 0], as: 'metal' },
        ...[-0.42, -0.36, -0.29, -0.23, 0.36, 0.42, 0.05].flatMap((x, i) => [0, 1, 2].map((k): Part => ({ geo: leaf(0.24 + ((i + k) % 3) * 0.06, 0.03, { bend: 0.25 + k * 0.12, seg: 7 }), color: i % 2 ? LEAF : '#7fb87f', color2: LEAF_LIGHT, mix: (p) => p.z * 3, at: [x + k * 0.012, 0.58, -0.1 + (i % 2) * 0.1], rot: [-1.35, k * 2.1 + i, 0], as: 'hoja' }))),
        ...fish(-0.06, 0.84, 0.08, '#ee8a5f', '#fbeee0', 1),
        ...fish(0.27, 0.9, -0.02, SUN, '#f9ecc8', -1),
        ...fish(-0.32, 0.74, 0.12, '#6f8fdd', '#c9d8fb', 1),
      ];
    return make(solid(parts.map(yxz)), water);
  },
  tocadiscos: () =>
    make(
      solid([
        ...legs(0.7, 0.38, 0.28, WOOD_DARK, 0.034),
        ...[0.29, 0.56].map((y): Part => ({ geo: box(0.9, 0.03, 0.56, 0.012), color: WOOD, at: [0, y, 0], as: 'madera' })),
        ...[-0.435, 0, 0.435].map((x): Part => ({ geo: box(0.03, 0.27, 0.56, 0.012), color: WOOD, at: [x, 0.425, 0], as: 'madera' })),
        { geo: box(0.88, 0.26, 0.02, 0.008, 1), color: '#b88a5f', at: [0, 0.425, -0.26], as: 'madera' },
        ...Array.from({ length: 13 }, (_, i): Part => ({ geo: box(0.014, 0.22, 0.24, 0.003, 1), color: [BLUE, CORAL, WHITE, MINT, SUN, INK, VIOLET][(i * 3) % 7], at: [-0.4 + i * 0.028, 0.416, 0.12], rot: [0, 0, i > 10 ? 0.12 : 0], as: 'papel' })),
        ...shift(basket(0.14, 0.17), 0.22, 0.306, 0.06),
        { geo: box(0.72, 0.09, 0.48, 0.03), color: '#d9806f', at: [0, 0.62, 0], as: 'cuero' },
        { geo: box(0.7, 0.012, 0.46, 0.006), color: WHITE, at: [0, 0.666, 0] },
        { geo: lathe([[0.192, 0], [0.192, 0.006], ...Array.from({ length: 16 }, (_, i): [number, number] => [0.181 - i * 0.007, 0.008 + (i % 2) * 0.0024]), [0.07, 0.008], [0.066, 0.012], [0.001, 0.012]], 56), color: '#23263a', at: [-0.1, 0.673, 0], as: 'salsa' },
        { geo: cyl(0.06, 0.06, 0.004, 30), color: SUN, at: [-0.1, 0.687, 0], as: 'papel' },
        { geo: cyl(0.005, 0.005, 0.02, 10), color: '#d8dbe6', at: [-0.1, 0.692, 0], as: 'metal' },
        { geo: tube([[0.25, 0.71, -0.15], [0.24, 0.715, 0], [0.19, 0.71, 0.1], [0.14, 0.7, 0.13]], 0.007, 16, 8), color: '#d8dbe6', as: 'metal' },
        { geo: box(0.03, 0.016, 0.045, 0.005), color: INK, at: [0.13, 0.697, 0.135], rot: [0, 0.9, 0] },
        { geo: cyl(0.032, 0.036, 0.05, 20), color: '#d8dbe6', at: [0.25, 0.69, -0.15], as: 'metal' },
        ...[0, 1].map((i): Part => ({ geo: cyl(0.02, 0.022, 0.018, 18), color: INK, at: [0.2 + i * 0.07, 0.68, 0.19], as: 'metal' })),
      ]),
    ),
  telescopio: () =>
    make(
      solid([
        ...[0, 1, 2].flatMap((i): Part[] => {
          const a = (i / 3) * Math.PI * 2, [s, c] = [Math.sin(a), Math.cos(a)];
          return [
            { geo: cyl(0.018, 0.024, 0.92, 12), color: WOOD_DARK, at: [s * 0.17, 0.44, c * 0.17], rot: [-c * 0.37, 0, s * 0.37], as: 'madera' },
            { geo: ball(0.028, 12, 8), color: INK, at: [s * 0.335, 0.02, c * 0.335], scale: [1, 0.8, 1] },
            { geo: cyl(0.03, 0.03, 0.05, 14), color: '#c9a468', at: [s * 0.13, 0.55, c * 0.13], rot: [-c * 0.37, 0, s * 0.37], as: 'metal' },
          ];
        }),
        { geo: ring(0.118, 0.006, Math.PI * 2, 30), color: '#c9a468', at: [0, 0.55, 0], rot: flat, as: 'metal' },
        { geo: ball(0.065, 20, 14), color: '#c9a468', at: [0, 0.9, 0], as: 'metal' },
        { geo: lathe([[0.001, -0.35], [0.075, -0.35], [0.08, -0.34], [0.08, -0.06], [0.1, -0.04], [0.104, 0.32], [0.12, 0.33], [0.124, 0.42], [0.112, 0.42], [0.1, 0.36], [0.001, 0.36]], 40), color: WHITE, color2: BLUE, mix: (p) => (p.y > 0.32 || (p.y > -0.075 && p.y < -0.03) ? 1 : 0), at: [0, 1.06, -0.1], rot: [-0.95, 0, 0], as: 'cuero' },
        ...[-0.3, 0.16].map((y): Part => ({ geo: ring(y < 0 ? 0.082 : 0.105, 0.008, Math.PI * 2, 36), color: '#c9a468', at: [0, 1.06 + y * Math.cos(-0.95), -0.1 + y * Math.sin(-0.95)], rot: [-0.95 + Math.PI / 2, 0, 0], as: 'metal' })),
        { geo: cyl(0.03, 0.044, 0.16, 20), color: INK, at: [0, 0.84, 0.205], rot: [-0.95, 0, 0] },
        { geo: cyl(0.022, 0.022, 0.2, 16), color: INK, at: [0.09, 1.09, 0.0], rot: [-0.95, 0, 0] },
      ]),
    ),
  altavoz: () =>
    make(
      solid([
        { geo: box(0.56, 1.03, 0.44, 0.04), color: '#8a6245', at: [0, 0.57, 0], as: 'madera' },
        ...[-1, 1].flatMap((x) => [-1, 1].map((z): Part => ({ geo: cyl(0.03, 0.024, 0.06, 14), color: INK, at: [x * 0.2, 0.03, z * 0.14] }))),
        { geo: box(0.5, 0.97, 0.03, 0.014), color: '#34384f', at: [0, 0.57, 0.22], as: 'tela' },
        ...[[0.36, 0.17], [0.8, 0.1]].flatMap(([y, r]): Part[] => [
          { geo: ring(r, r * 0.12, Math.PI * 2, 44), color: '#c9a468', at: [0, y, 0.238], as: 'metal' },
          { geo: lathe([[r * 0.98, 0.02], [r * 0.9, 0.034], [r * 0.82, 0.024], [r * 0.3, 0.006], [0.001, 0.006]], 40), color: '#3b4059', at: [0, y, 0.222], rot: [Math.PI / 2, 0, 0], as: 'papel' },
          { geo: ball(r * 0.32, 20, 12), color: CORAL, at: [0, y, 0.226], scale: [1, 1, 0.5], as: 'cuero' },
        ]),
        ...[-1, 0, 1].map((i): Part => ({ geo: cyl(0.018, 0.02, 0.02, 16), color: '#d8dbe6', at: [i * 0.07, 0.99, 0.24], rot: flat, as: 'metal' })),
      ]),
    ),

  // --- Juguetes
  pelota: () => {
    // Pelota de fieltro con la costura curva de las de tenis.
    const pts = Array.from({ length: 60 }, (_, i): [number, number, number] => {
      const t = (i / 60) * Math.PI * 2, a = 0.44;
      const v = new THREE.Vector3(Math.cos(t) + a * Math.cos(3 * t), Math.sin(t) - a * Math.sin(3 * t), 2 * Math.sqrt(a) * Math.sin(2 * t)).setLength(0.199);
      return [v.x, v.y, v.z];
    });
    return make(solid([{ geo: ball(0.2, 40, 28), color: '#e58873', as: 'felpa' }, { geo: tube(pts, 0.007, 180, 6, true), color: WHITE, as: 'papel' }]));
  },
  'pelota-rayas': () => {
    const colors = [WHITE, BLUE, WHITE, SUN, WHITE, MINT].map((c) => new THREE.Color(c));
    const parts: Part[] = colors.map((c, i): Part => ({ geo: new THREE.SphereGeometry(0.25, 10, 22, (i / 6) * Math.PI * 2, Math.PI / 3), color: `#${c.getHexString()}`, rot: [0, 0, 0.35], as: 'cuero' }));
    const [s, c] = [Math.sin(0.35), Math.cos(0.35)];
    for (const k of [-1, 1]) parts.push({ geo: cyl(0.04, 0.04, 0.012, 24), color: WHITE, at: [-s * 0.247 * k, c * 0.247 * k, 0], rot: [0, 0, 0.35], as: 'cuero' });
    return make(solid(parts));
  },
  anillas: () => {
    const r = [0.2, 0.17, 0.14, 0.11];
    const c = [BLUE, MINT, SUN, CORAL];
    return make(
      solid([
        { geo: lathe([[0.001, 0], [0.21, 0], [0.225, 0.02], [0.2, 0.048], [0.001, 0.05]], 40), color: WOOD },
        { geo: cyl(0.026, 0.028, 0.46, 16), color: WOOD, at: [0, 0.27, 0] },
        { geo: ball(0.048, 20, 14), color: WOOD_DARK, at: [0, 0.5, 0] },
        ...r.map((x, i): Part => ({ geo: new THREE.TorusGeometry(x * 0.72, 0.052 - i * 0.003, 16, 44), color: c[i], at: [0, 0.1 + i * 0.092, 0], rot: flat })),
      ], 'madera'),
    );
  },
  coche: () => {
    // Coche de madera de una pieza, con las ruedas pintadas.
    const side = new THREE.Shape();
    side.moveTo(-0.3, 0.06);
    side.lineTo(0.3, 0.06);
    side.quadraticCurveTo(0.33, 0.07, 0.32, 0.15);
    side.quadraticCurveTo(0.3, 0.2, 0.17, 0.215);
    side.quadraticCurveTo(0.1, 0.36, 0.0, 0.365);
    side.lineTo(-0.1, 0.36);
    side.quadraticCurveTo(-0.21, 0.34, -0.23, 0.22);
    side.quadraticCurveTo(-0.33, 0.21, -0.32, 0.12);
    side.quadraticCurveTo(-0.32, 0.06, -0.3, 0.06);
    const hole = new THREE.Path();
    hole.moveTo(-0.15, 0.225);
    hole.lineTo(0.08, 0.225);
    hole.quadraticCurveTo(0.05, 0.315, -0.01, 0.318);
    hole.lineTo(-0.1, 0.315);
    hole.quadraticCurveTo(-0.15, 0.3, -0.15, 0.225);
    side.holes.push(hole);
    const body = new THREE.ExtrudeGeometry(side, { depth: 0.2, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 10 });
    body.translate(0, 0, -0.1);
    return make(
      solid([
        { geo: body, color: '#8aa3d6', rot: [0, -Math.PI / 2, 0] },
        ...[-1, 1].flatMap((x) => [-0.19, 0.19].flatMap((z): Part[] => [
          { geo: lathe([[0.001, -0.026], [0.07, -0.026], [0.086, -0.014], [0.086, 0.012], [0.07, 0.026], [0.045, 0.02], [0.035, 0.03], [0.001, 0.03]], 32), color: WOOD_DARK, at: [x * 0.155, 0.086, z], rot: [0, 0, (-x * Math.PI) / 2] },
          { geo: ball(0.02, 14, 10), color: SUN, at: [x * 0.186, 0.086, z], scale: [0.6, 1, 1] },
        ])),
        ...[-1, 1].map((x): Part => ({ geo: ball(0.026, 14, 10), color: SUN, at: [x * 0.07, 0.15, 0.325], scale: [1, 1, 0.5] })),
      ], 'madera'),
    );
  },
  robot: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.12, 0.07, 0.18, 0.025), color: '#c9a468', at: [s * 0.08, 0.035, 0.015], as: 'metal' })),
        ...[-1, 1].map((s): Part => ({ geo: cyl(0.024, 0.024, 0.08, 14), color: '#d8dbe6', at: [s * 0.08, 0.1, 0], as: 'metal' })),
        { geo: box(0.3, 0.26, 0.2, 0.035), color: VIOLET, at: [0, 0.24, 0], as: 'cuero' },
        { geo: box(0.2, 0.13, 0.012, 0.005), color: WHITE, at: [0, 0.255, 0.1], as: 'cuero' },
        ...[-1, 0, 1].map((i): Part => ({ geo: cyl(0.014, 0.014, 0.012, 16), color: [CORAL, SUN, MINT][i + 1], at: [i * 0.05, 0.225, 0.108], rot: flat, as: 'salsa' })),
        { geo: ring(0.03, 0.004, Math.PI, 20), color: '#c9a468', at: [0, 0.27, 0.108], as: 'metal' },
        ...[-1, 1].flatMap((x) => [0.13, 0.35].map((y): Part => ({ geo: ball(0.007, 8, 6), color: '#c9a468', at: [x * 0.125, y, 0.1], as: 'metal' }))),
        { geo: cyl(0.045, 0.05, 0.03, 20), color: '#d8dbe6', at: [0, 0.382, 0], as: 'metal' },
        { geo: box(0.26, 0.19, 0.2, 0.045), color: WHITE, at: [0, 0.485, 0], as: 'cuero' },
        ...[-1, 1].flatMap((s): Part[] => [
          { geo: ring(0.034, 0.008, Math.PI * 2, 24), color: '#c9a468', at: [s * 0.06, 0.5, 0.1], as: 'metal' },
          { geo: ball(0.03, 16, 12), color: '#2b2f45', at: [s * 0.06, 0.5, 0.096], scale: [1, 1, 0.4], as: 'salsa' },
          { geo: ball(0.008, 8, 6), color: '#ffffff', at: [s * 0.06 + 0.01, 0.512, 0.107], as: 'salsa' },
          { geo: cyl(0.03, 0.03, 0.02, 18), color: '#c9a468', at: [s * 0.138, 0.485, 0], rot: [0, 0, Math.PI / 2], as: 'metal' },
          { geo: ball(0.036, 16, 12), color: '#d8dbe6', at: [s * 0.16, 0.32, 0], as: 'metal' },
          { geo: capsule(0.022, 0.12), color: VIOLET, at: [s * 0.19, 0.24, 0.02], rot: [-0.25, 0, s * 0.25], as: 'cuero' },
          { geo: ring(0.026, 0.01, Math.PI * 1.4, 18), color: '#c9a468', at: [s * 0.212, 0.15, 0.045], rot: [0, Math.PI / 2, 0], as: 'metal' },
        ]),
        { geo: tube([[-0.035, 0.445, 0.101], [0, 0.434, 0.104], [0.035, 0.445, 0.101]], 0.005, 10, 6), color: '#2b2f45' },
        { geo: cyl(0.006, 0.006, 0.08, 8), color: '#d8dbe6', at: [0, 0.615, 0], as: 'metal' },
        { geo: ball(0.026, 14, 10), color: CORAL, at: [0, 0.665, 0], as: 'salsa' },
        // La llave de la cuerda, a la espalda.
        { geo: cyl(0.01, 0.01, 0.07, 10), color: '#c9a468', at: [0, 0.27, -0.13], rot: flat, as: 'metal' },
        ...[-1, 1].map((s): Part => ({ geo: ring(0.028, 0.009, Math.PI * 2, 20), color: '#c9a468', at: [s * 0.03, 0.27, -0.165], as: 'metal' })),
      ]),
    ),
};

/** Modelo de un mueble; si falta, una caja provisional con sus medidas. */
export function furniture(itemId: string, w = 0.5, d = 0.5): THREE.Object3D {
  return (MAKE[itemId] ?? (() => make(solid([{ geo: box(w, 0.4, d), color: '#c9cde0', at: [0, 0.2, 0] }]))))();
}
export const furnitureIds = Object.keys(MAKE);
