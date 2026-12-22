// Muebles, plantas y juguetes. Cada uno se apoya en y = 0, centrado, con el frente hacia +z.
// Las medidas en el suelo son las del catálogo (core/game/catalog/items.ts).
import * as THREE from 'three';
import { ball, box, capsule, cone, cyl, glowing, lathe, paint, ring, seeded, solid, type Part } from './build';

const WOOD = '#d6ab7d';
const WOOD_DARK = '#a97c56';
const WHITE = '#f4f1ea';
const INK = '#3a4066';
const BLUE = '#7f9fee';
const VIOLET = '#a68fe0';
const CORAL = '#ee9585';
const MINT = '#74c5ab';
const SUN = '#f0c470';
const LEAF = '#5fa57c';
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

const make = (...o: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.add(...o);
  return g;
};
const legs = (w: number, d: number, h: number, color: string, r = 0.03): Part[] =>
  [-1, 1].flatMap((x) => [-1, 1].map((z): Part => ({ geo: cyl(r, r * 0.75, h, 14), color, at: [(x * w) / 2, h / 2, (z * d) / 2] })));

/** Alfombra: disco o rectángulo fino con el dibujo en una textura. */
function rug(w: number, d: number, round: boolean, edge: string, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const px = 512;
  const map = paint(px, Math.round((px * d) / w), draw);
  const top = new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2 - 0.02, 56) : new THREE.PlaneGeometry(w - 0.06, d - 0.06), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.031;
  top.receiveShadow = true;
  const rim = solid([round ? { geo: cyl(w / 2, w / 2, 0.028, 56), color: edge, at: [0, 0.014, 0] } : { geo: box(w, 0.028, d, 0.014), color: edge, at: [0, 0.014, 0] }], { roughness: 0.95 });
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

const pot = (r: number, h: number, color: string): Part[] => [
  { geo: lathe([[0.001, 0], [r * 0.72, 0], [r * 0.98, h * 0.9], [r, h], [r * 0.86, h], [r * 0.82, h * 0.9], [0.001, h * 0.88]]), color },
  { geo: cyl(r * 0.84, r * 0.84, 0.01, 24), color: '#6d5345', at: [0, h * 0.9, 0] },
];
const bowl = (x: number, color: string, content: string): Part[] => [
  { geo: lathe([[0.001, 0], [0.19, 0], [0.225, 0.03], [0.185, 0.115], [0.16, 0.115], [0.14, 0.05], [0.001, 0.045]], 36), color, at: [x, 0, 0] },
  { geo: cyl(0.145, 0.14, 0.02, 28), color: content, at: [x, 0.066, 0] },
];
const books = (x0: number, x1: number, y: number, z: number, seed: number, h: number): Part[] => {
  const rnd = seeded(seed);
  const out: Part[] = [];
  const colors = [BLUE, CORAL, WHITE, MINT, VIOLET, SUN, INK];
  for (let x = x0; x < x1 - 0.05; ) {
    const w = 0.035 + rnd() * 0.035;
    const tall = h * (0.68 + rnd() * 0.3);
    out.push({ geo: box(w - 0.004, tall, 0.2, 0.008, 1), color: colors[Math.floor(rnd() * colors.length)], at: [x + w / 2, y + tall / 2, z] });
    x += w;
  }
  return out;
};

const MAKE: Record<string, () => THREE.Object3D> = {
  // --- Camas y asientos
  cama: () =>
    make(
      solid([
        { geo: ball(0.6, 36, 18), color: BLUE, at: [0, 0.11, 0], scale: [1, 0.2, 0.83] },
        { geo: ball(0.47, 36, 16), color: '#dfe6fb', at: [0, 0.185, 0], scale: [1, 0.13, 0.8] },
      ]),
    ),
  'cama-nido': () =>
    make(
      solid([
        { geo: cyl(0.52, 0.55, 0.14, 40), color: '#e9e2f8', at: [0, 0.09, 0] },
        { geo: ring(0.5, 0.15, Math.PI * 2, 44), color: VIOLET, at: [0, 0.17, 0], rot: flat, scale: [1, 1, 1.15] },
        { geo: ball(0.42, 32, 14), color: WHITE, at: [0, 0.16, 0], scale: [1, 0.16, 1] },
      ]),
    ),
  'cama-tarima': () =>
    make(
      solid([
        ...legs(1.1, 1.36, 0.14, WOOD_DARK, 0.04),
        { geo: box(1.3, 0.1, 1.6, 0.04), color: WOOD, at: [0, 0.17, 0] },
        { geo: box(1.3, 0.62, 0.09, 0.045), color: WOOD, at: [0, 0.42, -0.755] },
        { geo: box(1.16, 0.2, 1.42, 0.09, 4), color: WHITE, at: [0, 0.31, 0.04] },
        { geo: box(1.2, 0.17, 0.86, 0.08, 4), color: MINT, at: [0, 0.345, 0.33] },
        { geo: box(0.8, 0.14, 0.32, 0.07, 4), color: SUN, at: [0, 0.45, -0.47], rot: [-0.18, 0, 0] },
      ]),
    ),
  puf: () =>
    make(
      solid([
        { geo: ball(0.5, 40, 24), color: CORAL, at: [0, 0.24, 0], scale: [1, 0.5, 1] },
        { geo: ring(0.485, 0.014, Math.PI * 2, 44), color: '#cf6f60', at: [0, 0.24, 0], rot: flat },
        { geo: ball(0.03, 14, 10), color: '#cf6f60', at: [0, 0.488, 0], scale: [1, 0.5, 1] },
      ]),
    ),
  sofa: () =>
    make(
      solid([
        ...legs(1.6, 0.7, 0.13, WOOD_DARK, 0.035),
        { geo: box(1.86, 0.24, 0.92, 0.09, 4), color: '#6f88d8', at: [0, 0.24, 0] },
        { geo: box(1.86, 0.56, 0.26, 0.12, 4), color: '#6f88d8', at: [0, 0.54, -0.35] },
        ...[-1, 1].map((s): Part => ({ geo: box(0.25, 0.38, 0.92, 0.11, 4), color: '#6f88d8', at: [s * 0.82, 0.4, 0] })),
        ...[-1, 1].map((s): Part => ({ geo: box(0.69, 0.15, 0.66, 0.065, 4), color: '#8ea4ea', at: [s * 0.35, 0.385, 0.1] })),
        { geo: box(0.36, 0.32, 0.13, 0.06, 4), color: SUN, at: [-0.48, 0.58, -0.13], rot: [-0.28, 0.2, 0.08] },
      ]),
    ),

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
      const colors = ['#ee9585', '#f0c470', '#74c5ab', '#7f9fee', '#a68fe0'];
      colors.forEach((k, i) => {
        c.fillStyle = k;
        c.fillRect((w / 5) * i + w * 0.045, h * 0.07, w * 0.11, h * 0.86);
      });
    }),
  'alfombra-geo': () =>
    rug(2.4, 2.0, false, '#454c70', (c, w, h) => {
      fill(c, '#50587f', w, h);
      const s = w / 6;
      const colors = ['#7f9fee', '#ee9585', '#f0c470', '#e8e4f6', '#74c5ab'];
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
      disc(c, w * 0.66, h * 0.41, 20, '#ee9585');
      disc(c, w * 0.25, h * 0.64, 27, '#74c5ab');
      disc(c, w * 0.63, h * 0.88, 34, '#a68fe0');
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
      disc(c, w / 2, h / 2, w * 0.16, '#ee9585');
      disc(c, w / 2, h / 2, w * 0.03, '#f4f1ea');
    }),

  // --- Mesas y estanterías
  mesa: () =>
    make(
      solid([
        ...legs(1.02, 0.52, 0.38, WOOD_DARK, 0.035),
        { geo: box(1.3, 0.07, 0.8, 0.035), color: WOOD, at: [0, 0.4, 0] },
        { geo: box(0.3, 0.045, 0.22, 0.012, 1), color: BLUE, at: [-0.3, 0.458, 0.05], rot: [0, 0.3, 0] },
        { geo: box(0.27, 0.04, 0.2, 0.012, 1), color: CORAL, at: [-0.29, 0.5, 0.05], rot: [0, 0.1, 0] },
        { geo: lathe([[0.001, 0], [0.055, 0], [0.065, 0.11], [0.055, 0.11], [0.046, 0.02], [0.001, 0.02]], 24), color: WHITE, at: [0.33, 0.435, -0.06] },
      ]),
    ),
  'mesa-redonda': () =>
    make(
      solid([
        { geo: cyl(0.45, 0.43, 0.06, 44), color: WHITE, at: [0, 0.47, 0] },
        { geo: cyl(0.05, 0.07, 0.42, 20), color: INK, at: [0, 0.23, 0] },
        { geo: cyl(0.24, 0.27, 0.04, 36), color: INK, at: [0, 0.02, 0] },
        { geo: lathe([[0.001, 0], [0.05, 0], [0.085, 0.08], [0.06, 0.18], [0.034, 0.23], [0.04, 0.25], [0.001, 0.25]], 26), color: MINT, at: [0.08, 0.5, -0.08] },
      ]),
    ),
  estanteria: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.06, 1.0, 0.42, 0.025, 2), color: WOOD, at: [s * 0.62, 0.5, 0] })),
        ...[0.08, 0.52, 0.97].map((y): Part => ({ geo: box(1.28, 0.055, 0.42, 0.022, 2), color: WOOD, at: [0, y, 0] })),
        { geo: box(1.2, 0.95, 0.03, 0.01, 1), color: '#c0946a', at: [0, 0.5, -0.18] },
        ...books(-0.57, 0.12, 0.107, 0.02, 7, 0.36),
        { geo: ball(0.12, 24, 16), color: SUN, at: [0.36, 0.225, 0.04] },
        ...books(-0.1, 0.57, 0.547, 0.02, 21, 0.36),
        { geo: box(0.26, 0.2, 0.22, 0.04), color: CORAL, at: [-0.4, 0.65, 0.02] },
        ...pot(0.09, 0.13, WHITE).map((p): Part => ({ ...p, at: [-0.36, (p.at?.[1] ?? 0) + 0.997, 0] })),
        { geo: ball(0.11, 18, 12), color: LEAF, at: [-0.36, 1.19, 0], scale: [1, 0.85, 1] },
      ]),
    ),
  libreria: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.06, 2.0, 0.46, 0.025, 2), color: WHITE, at: [s * 0.47, 1, 0] })),
        ...[0.07, 0.55, 1.03, 1.5, 1.97].map((y): Part => ({ geo: box(0.98, 0.055, 0.46, 0.022, 2), color: WHITE, at: [0, y, 0] })),
        { geo: box(0.92, 1.92, 0.03, 0.01, 1), color: '#dcd7ea', at: [0, 1, -0.2] },
        ...books(-0.42, 0.42, 0.1, 0.02, 5, 0.4),
        ...books(-0.42, 0.05, 0.58, 0.02, 14, 0.4),
        { geo: ball(0.13, 24, 16), color: CORAL, at: [0.24, 0.71, 0.03] },
        ...books(-0.05, 0.42, 1.06, 0.02, 33, 0.4),
        { geo: cone(0.12, 0.28, 24), color: MINT, at: [-0.25, 1.2, 0.03] },
        ...books(-0.42, 0.2, 1.53, 0.02, 52, 0.38),
      ]),
    ),

  // --- Plantas
  monstera: () => {
    const parts: Part[] = pot(0.23, 0.32, '#e8a08f');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const h = 0.55 + (i % 4) * 0.17;
      const out = 0.16 + (i % 3) * 0.08;
      parts.push({ geo: cyl(0.012, 0.016, h, 8), color: '#4f8f69', at: [Math.sin(a) * out * 0.5, 0.28 + h / 2, Math.cos(a) * out * 0.5], rot: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] });
      parts.push({ geo: ball(0.17, 18, 10), color: i % 2 ? LEAF : '#78bd90', at: [Math.sin(a) * (out + 0.1), 0.3 + h, Math.cos(a) * (out + 0.1)], rot: [Math.cos(a) * 0.85, a, -Math.sin(a) * 0.4], scale: [1, 0.12, 1.2] });
    }
    return make(solid(parts));
  },
  cactus: () =>
    make(
      solid([
        ...pot(0.18, 0.22, VIOLET),
        { geo: capsule(0.13, 0.4), color: '#6db28a', at: [0, 0.48, 0] },
        { geo: capsule(0.062, 0.14), color: '#7dc099', at: [0.2, 0.58, 0] },
        { geo: capsule(0.05, 0.1), color: '#7dc099', at: [0.14, 0.47, 0], rot: [0, 0, 1.4] },
        { geo: capsule(0.055, 0.1), color: '#7dc099', at: [-0.18, 0.47, 0.02] },
        { geo: ball(0.05, 14, 10), color: CORAL, at: [0.02, 0.82, 0], scale: [1, 0.7, 1] },
      ]),
    ),
  ficus: () => {
    const rnd = seeded(9);
    const parts: Part[] = [...pot(0.26, 0.36, WHITE), { geo: cyl(0.03, 0.045, 0.95, 12), color: WOOD_DARK, at: [0, 0.8, 0], rot: [0, 0, 0.05] }];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const r = 0.12 + rnd() * 0.17;
      parts.push({ geo: ball(0.17 + rnd() * 0.07, 16, 12), color: ['#5fa57c', '#70b78c', '#549770'][i % 3], at: [Math.sin(a) * r, 1.2 + rnd() * 0.48, Math.cos(a) * r], scale: [1, 0.85, 1] });
    }
    return make(solid(parts));
  },

  // --- Cuencos y luz
  cuenco: () => make(solid(bowl(0, MINT, '#e9e4d8'))),
  'cuenco-doble': () => make(solid([{ geo: box(0.94, 0.05, 0.46, 0.025), color: WOOD, at: [0, 0.028, 0] }, ...[...bowl(-0.23, WHITE, '#d9a865'), ...bowl(0.23, WHITE, '#9fc8ea')].map((p): Part => ({ ...p, at: [p.at![0], p.at![1] + 0.05, 0], scale: 0.92 }))])),
  lampara: () => {
    const g = make(
      solid([
        { geo: cyl(0.2, 0.22, 0.04, 36), color: INK, at: [0, 0.02, 0] },
        { geo: cyl(0.016, 0.016, 1.45, 12), color: INK, at: [0, 0.76, 0] },
      ]),
      glowing([{ geo: lathe([[0.13, 0.28], [0.235, 0], [0.225, 0], [0.12, 0.27]], 36), color: '#ffe3ad', at: [0, 1.38, 0] }]),
    );
    g.userData.light = 1.45;
    return g;
  },

  // --- Especiales
  acuario: () => {
    const water = new THREE.Mesh(box(1.1, 0.52, 0.48, 0.05), new THREE.MeshStandardMaterial({ color: '#8fd0f0', transparent: true, opacity: 0.38, roughness: 0.05, depthWrite: false }));
    water.position.y = 0.76;
    const fish = (x: number, y: number, z: number, color: string, s: number): Part[] => [
      { geo: ball(0.05, 16, 10), color, at: [x, y, z], scale: [1.5, 0.9, 0.6] },
      { geo: cone(0.04, 0.06, 12), color, at: [x - s * 0.09, y, z], rot: [0, 0, s * -1.57], scale: [1, 1, 0.3] },
    ];
    return make(
      solid([
        { geo: box(1.2, 0.46, 0.58, 0.05), color: WOOD, at: [0, 0.25, 0] },
        { geo: box(0.55, 0.32, 0.02, 0.01, 1), color: '#c0946a', at: [-0.29, 0.25, 0.29] },
        { geo: box(0.55, 0.32, 0.02, 0.01, 1), color: '#c0946a', at: [0.29, 0.25, 0.29] },
        { geo: box(1.08, 0.08, 0.46, 0.02), color: '#f0dcb4', at: [0, 0.55, 0] },
        { geo: box(1.14, 0.05, 0.52, 0.02), color: INK, at: [0, 1.04, 0] },
        ...[-0.35, -0.24, 0.38].map((x, i): Part => ({ geo: capsule(0.022, 0.2 + i * 0.05), color: LEAF, at: [x, 0.72, -0.08], rot: [0, 0, 0.12 - i * 0.12] })),
        { geo: ball(0.09, 14, 10), color: VIOLET, at: [0.2, 0.6, 0], scale: [1, 0.7, 1] },
        ...fish(-0.06, 0.82, 0.08, CORAL, 1),
        ...fish(0.27, 0.9, -0.02, SUN, -1),
        ...fish(-0.32, 0.72, 0.1, BLUE, 1),
      ]),
      water,
    );
  },
  tocadiscos: () =>
    make(
      solid([
        ...legs(0.72, 0.4, 0.28, WOOD_DARK, 0.03),
        { geo: box(0.9, 0.3, 0.56, 0.05), color: WOOD, at: [0, 0.42, 0] },
        ...books(-0.38, 0.0, 0.31, 0.11, 4, 0.2),
        { geo: box(0.72, 0.09, 0.48, 0.035), color: CORAL, at: [0, 0.615, 0] },
        { geo: cyl(0.19, 0.19, 0.016, 44), color: '#262a44', at: [-0.1, 0.67, 0] },
        { geo: cyl(0.062, 0.062, 0.02, 24), color: SUN, at: [-0.1, 0.672, 0] },
        { geo: cyl(0.01, 0.01, 0.25, 8), color: WHITE, at: [0.2, 0.695, 0.02], rot: [Math.PI / 2, 0, 0.42] },
        { geo: cyl(0.03, 0.03, 0.05, 16), color: WHITE, at: [0.25, 0.68, -0.14] },
      ]),
    ),
  telescopio: () =>
    make(
      solid([
        ...[0, 1, 2].map((i): Part => {
          const a = (i / 3) * Math.PI * 2;
          return { geo: cyl(0.02, 0.026, 0.92, 10), color: WOOD_DARK, at: [Math.sin(a) * 0.17, 0.44, Math.cos(a) * 0.17], rot: [-Math.cos(a) * 0.37, 0, Math.sin(a) * 0.37] };
        }),
        { geo: ball(0.07, 18, 12), color: SUN, at: [0, 0.9, 0] },
        { geo: cyl(0.105, 0.085, 0.7, 30), color: WHITE, at: [0, 1.06, -0.1], rot: [-0.95, 0, 0] },
        { geo: cyl(0.122, 0.122, 0.1, 30), color: BLUE, at: [0, 1.25, -0.365], rot: [-0.95, 0, 0] },
        { geo: cyl(0.045, 0.045, 0.16, 20), color: INK, at: [0, 0.84, 0.205], rot: [-0.95, 0, 0] },
      ]),
    ),
  altavoz: () =>
    make(
      solid([
        { geo: box(0.56, 1.05, 0.46, 0.06), color: '#3a4066', at: [0, 0.56, 0] },
        { geo: ring(0.17, 0.022, Math.PI * 2, 36), color: CORAL, at: [0, 0.36, 0.232] },
        { geo: ball(0.15, 28, 14), color: '#262a44', at: [0, 0.36, 0.21], scale: [1, 1, 0.3] },
        { geo: ball(0.06, 18, 10), color: CORAL, at: [0, 0.36, 0.25], scale: [1, 1, 0.4] },
        { geo: ring(0.1, 0.016, Math.PI * 2, 30), color: SUN, at: [0, 0.8, 0.232] },
        { geo: ball(0.085, 22, 12), color: '#262a44', at: [0, 0.8, 0.215], scale: [1, 1, 0.3] },
      ]),
    ),

  // --- Juguetes
  pelota: () =>
    make(
      solid([
        { geo: ball(0.2, 32, 24), color: CORAL },
        { geo: ring(0.199, 0.014, Math.PI * 2, 40), color: WHITE },
        { geo: ring(0.199, 0.014, Math.PI * 2, 40), color: WHITE, rot: [0, Math.PI / 2, 0] },
      ]),
    ),
  'pelota-rayas': () => {
    const colors = [WHITE, BLUE, WHITE, SUN, WHITE, MINT];
    return make(solid(colors.map((color, i): Part => ({ geo: new THREE.SphereGeometry(0.25, 10, 22, (i / 6) * Math.PI * 2, Math.PI / 3), color, rot: [0, 0, 0.35] }))));
  },
  anillas: () => {
    const r = [0.2, 0.17, 0.14, 0.11];
    const c = [BLUE, MINT, SUN, CORAL];
    return make(solid([{ geo: cyl(0.2, 0.22, 0.05, 32), color: WOOD, at: [0, 0.025, 0] }, { geo: cyl(0.028, 0.028, 0.46, 14), color: WOOD, at: [0, 0.27, 0] }, { geo: ball(0.045, 16, 12), color: WOOD, at: [0, 0.5, 0] }, ...r.map((x, i): Part => ({ geo: ring(x * 0.72, 0.052 - i * 0.003, Math.PI * 2, 32), color: c[i], at: [0, 0.1 + i * 0.092, 0], rot: flat }))]));
  },
  coche: () =>
    make(
      solid([
        { geo: box(0.32, 0.15, 0.62, 0.06), color: BLUE, at: [0, 0.17, 0] },
        { geo: box(0.27, 0.15, 0.3, 0.06), color: WHITE, at: [0, 0.3, -0.04] },
        ...[-1, 1].flatMap((x) => [-0.19, 0.19].flatMap((z): Part[] => [{ geo: cyl(0.085, 0.085, 0.06, 24), color: INK, at: [x * 0.165, 0.085, z], rot: [0, 0, Math.PI / 2] }, { geo: cyl(0.038, 0.038, 0.065, 18), color: SUN, at: [x * 0.168, 0.085, z], rot: [0, 0, Math.PI / 2] }])),
        ...[-1, 1].map((x): Part => ({ geo: ball(0.028, 12, 8), color: SUN, at: [x * 0.09, 0.18, 0.31] })),
      ]),
    ),
  robot: () =>
    make(
      solid([
        ...[-1, 1].map((s): Part => ({ geo: box(0.11, 0.1, 0.16, 0.03), color: INK, at: [s * 0.08, 0.05, 0.01] })),
        { geo: box(0.3, 0.26, 0.2, 0.05), color: VIOLET, at: [0, 0.23, 0] },
        { geo: box(0.26, 0.19, 0.2, 0.05), color: WHITE, at: [0, 0.47, 0] },
        ...[-1, 1].map((s): Part => ({ geo: ball(0.028, 12, 8), color: INK, at: [s * 0.06, 0.48, 0.1] })),
        ...[-1, 1].map((s): Part => ({ geo: capsule(0.028, 0.12), color: INK, at: [s * 0.185, 0.23, 0.01], rot: [0, 0, s * 0.25] })),
        { geo: cyl(0.008, 0.008, 0.09, 8), color: INK, at: [0, 0.6, 0] },
        { geo: ball(0.03, 12, 8), color: CORAL, at: [0, 0.65, 0] },
        { geo: cyl(0.045, 0.045, 0.012, 20), color: SUN, at: [0, 0.24, 0.102], rot: flat },
      ]),
    ),
};

/** Modelo de un mueble; si falta, una caja provisional con sus medidas. */
export function furniture(itemId: string, w = 0.5, d = 0.5): THREE.Object3D {
  return (MAKE[itemId] ?? (() => make(solid([{ geo: box(w, 0.4, d), color: '#c9cde0', at: [0, 0.2, 0] }]))))();
}
export const furnitureIds = Object.keys(MAKE);
