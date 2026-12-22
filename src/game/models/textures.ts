// Texturas de la habitación, dibujadas en el momento: paredes, suelos y lo que se ve fuera.
import type { CanvasTexture } from 'three';
import { paint, seeded } from './build';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
/** `size`: metros que cubre la textura antes de repetirse. */
export type Surface = { color: string; size: number; draw?: Draw; roughness?: number; panel?: string; stars?: true };

const fill = (c: CanvasRenderingContext2D, color: string, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
};
/** Aclara u oscurece un color (−1…1). */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const planks = (base: string, seed: number, contrast: number): Draw => (c, w, h) => {
  const rnd = seeded(seed);
  const n = 5;
  const pw = w / n;
  for (let i = 0; i < n; i++) {
    const cut = rnd() * h;
    for (const [y, len] of [[cut - h, h], [cut, h]] as const) {
      c.fillStyle = shade(base, (rnd() - 0.5) * contrast);
      c.fillRect(i * pw, y, pw, len);
      c.strokeStyle = shade(base, -0.12);
      c.globalAlpha = 0.25;
      c.lineWidth = 1.5;
      for (let g = 0; g < 4; g++) {
        const x = i * pw + pw * (0.15 + rnd() * 0.7);
        c.beginPath();
        c.moveTo(x, y);
        c.bezierCurveTo(x + 8, y + len * 0.3, x - 8, y + len * 0.7, x, y + len);
        c.stroke();
      }
      c.globalAlpha = 0.5;
      c.fillStyle = shade(base, -0.3);
      c.fillRect(i * pw, y, pw, 2.5);
      c.globalAlpha = 1;
    }
    c.fillStyle = shade(base, -0.22);
    c.fillRect(i * pw, 0, 2.5, h);
  }
};

export const WALLS: Record<string, Surface> = {
  'pared-arena': { color: '#eadfcd', size: 2 },
  'pared-azul': { color: '#b7c5e6', size: 2 },
  'pared-menta': { color: '#b9dacb', size: 2 },
  'pared-rayas': {
    color: '#ffffff',
    size: 0.8,
    draw: (c, w, h) => {
      fill(c, '#e9e4f6', w, h);
      c.fillStyle = '#cfc5ec';
      c.fillRect(0, 0, w / 4, h);
      c.fillRect(w / 2, 0, w / 4, h);
    },
  },
  'pared-zocalo': { color: '#f0c9ba', size: 2, panel: '#f6f1ea' },
  'pared-ladrillo': {
    color: '#ffffff',
    size: 1.6,
    draw: (c, w, h) => {
      const rnd = seeded(3);
      fill(c, '#d8c3b5', w, h);
      const rows = 12;
      const bw = w / 5;
      const bh = h / rows;
      for (let y = 0; y < rows; y++)
        for (let x = -1; x < 5; x++) {
          c.fillStyle = ['#c98873', '#bf7c68', '#d0917b', '#c48470'][Math.floor(rnd() * 4)];
          const px = x * bw + (y % 2 ? bw / 2 : 0);
          c.beginPath();
          c.roundRect(px + 3, y * bh + 3, bw - 6, bh - 6, 4);
          c.fill();
          if (px < 0) {
            c.beginPath();
            c.roundRect(px + w + 3, y * bh + 3, bw - 6, bh - 6, 4);
            c.fill();
          }
        }
    },
  },
  'pared-lamas': {
    color: '#ffffff',
    size: 1.2,
    draw: (c, w, h) => {
      fill(c, '#eef0f3', w, h);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = '#c9d0db';
        c.fillRect(0, (i * h) / 6, w, 4);
        c.fillStyle = '#ffffff';
        c.fillRect(0, (i * h) / 6 + 4, w, 5);
      }
    },
  },
  'pared-hojas': {
    color: '#ffffff',
    size: 1.6,
    draw: (c, w, h) => {
      fill(c, '#dcebdf', w, h);
      const rnd = seeded(11);
      const colors = ['#8fc2a0', '#a9d2b5', '#74ae8a'];
      for (let i = 0; i < 26; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const a = rnd() * 6.28;
        const s = 34 + rnd() * 26;
        c.fillStyle = colors[i % 3];
        for (const dx of [-w, 0, w])
          for (const dy of [-h, 0, h]) {
            c.save();
            c.translate(x + dx, y + dy);
            c.rotate(a);
            c.beginPath();
            c.moveTo(0, -s);
            c.quadraticCurveTo(s * 0.6, 0, 0, s);
            c.quadraticCurveTo(-s * 0.6, 0, 0, -s);
            c.fill();
            c.restore();
          }
      }
    },
  },
  'pared-noche': {
    color: '#ffffff',
    size: 3,
    draw: (c, w, h) => {
      fill(c, '#3b4380', w, h);
      const rnd = seeded(5);
      for (let i = 0; i < 90; i++) {
        c.globalAlpha = 0.35 + rnd() * 0.65;
        c.fillStyle = i % 9 ? '#e8ebff' : '#f3c46b';
        c.beginPath();
        c.arc(rnd() * w, rnd() * h, i % 9 ? 1 + rnd() * 1.8 : 3.4, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  },
};

export const FLOORS: Record<string, Surface> = {
  'suelo-claro': { color: '#ffffff', size: 1.5, draw: planks('#d9b48a', 4, 0.16), roughness: 0.6 },
  'suelo-oscuro': { color: '#ffffff', size: 1.5, draw: planks('#94694c', 8, 0.2), roughness: 0.55 },
  'suelo-blanco': { color: '#ffffff', size: 1.5, draw: planks('#e6e3dc', 6, 0.08), roughness: 0.6 },
  'suelo-moqueta': {
    color: '#ffffff',
    size: 1,
    roughness: 1,
    draw: (c, w, h) => {
      fill(c, '#a9a4cf', w, h);
      const rnd = seeded(2);
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = rnd() > 0.5 ? '#b5b0d9' : '#9d97c5';
        c.fillRect(rnd() * w, rnd() * h, 3, 3);
      }
    },
  },
  'suelo-baldosa': {
    color: '#ffffff',
    size: 1.2,
    roughness: 0.4,
    draw: (c, w, h) => {
      fill(c, '#c9cfd4', w, h);
      const s = w / 2;
      for (let x = 0; x < 2; x++)
        for (let y = 0; y < 2; y++) {
          c.fillStyle = (x + y) % 2 ? '#e9e6de' : '#b8d3cb';
          c.beginPath();
          c.roundRect(x * s + 4, y * s + 4, s - 8, s - 8, 8);
          c.fill();
        }
    },
  },
  'suelo-hormigon': {
    color: '#ffffff',
    size: 3,
    roughness: 0.42,
    draw: (c, w, h) => {
      fill(c, '#b4b7bf', w, h);
      const rnd = seeded(12);
      for (let i = 0; i < 60; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 40 + rnd() * 70;
        const tone = rnd() > 0.5 ? '190,193,201' : '168,171,180';
        for (const dx of [-w, 0, w])
          for (const dy of [-h, 0, h]) {
            const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
            g.addColorStop(0, `rgba(${tone},0.35)`);
            g.addColorStop(1, `rgba(${tone},0)`);
            c.fillStyle = g;
            c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
          }
      }
    },
  },
};

export function surfaceMap(s: Surface): CanvasTexture | null {
  return s.draw ? paint(512, 512, s.draw, [1 / s.size, 1 / s.size]) : null;
}

// --- Exteriores ------------------------------------------------------------------------

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Mezcla de dos colores «#rrggbb» (0 = noche, 1 = día). */
function mix(night: string, day: string, k: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(night), p(day)];
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
}
function sky(c: CanvasRenderingContext2D, w: number, h: number, k: number, day: [string, string], night: [string, string] = ['#1b2350', '#4d5a9c']) {
  const g = c.createLinearGradient(0, 0, 0, h * 0.75);
  g.addColorStop(0, mix(night[0], day[0], k));
  g.addColorStop(1, mix(night[1], day[1], k));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (k < 0.5) {
    const rnd = seeded(17);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 70; i++) {
      c.globalAlpha = (1 - k * 2) * (0.3 + rnd() * 0.7);
      c.beginPath();
      c.arc(rnd() * w, rnd() * h * 0.5, 1 + rnd() * 1.8, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1 - k * 2;
    c.fillStyle = '#f6f1dc';
    c.beginPath();
    c.arc(w * 0.62, h * 0.24, 34, 0, 7);
    c.fill();
    c.globalAlpha = 1;
  }
}
function clouds(c: CanvasRenderingContext2D, w: number, h: number, k: number) {
  c.fillStyle = mix('#5a68a8', '#ffffff', k);
  c.globalAlpha = 0.8;
  for (const [x, y, s] of [[0.2, 0.2, 1], [0.46, 0.12, 0.7], [0.8, 0.27, 1.15]]) {
    for (const [dx, dy, r] of [[-46, 8, 26], [-12, -8, 36], [28, 2, 30], [58, 12, 20]]) {
      c.beginPath();
      c.arc(w * x + dx * s, h * y + dy * s, r * s, 0, 7);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}
function hill(c: CanvasRenderingContext2D, w: number, h: number, y: number, amp: number, phase: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, h * y + Math.sin((x / w) * 5.2 + phase) * amp + Math.sin((x / w) * 11 + phase * 2) * amp * 0.25);
  c.lineTo(w, h);
  c.fill();
}
function tree(c: CanvasRenderingContext2D, x: number, y: number, s: number, leaf: string, trunk: string) {
  c.fillStyle = trunk;
  c.fillRect(x - s * 0.06, y - s * 0.4, s * 0.12, s * 0.42);
  c.fillStyle = leaf;
  for (const [dx, dy, r] of [[0, -0.75, 0.34], [-0.2, -0.52, 0.27], [0.2, -0.52, 0.27]]) {
    c.beginPath();
    c.arc(x + dx * s, y + dy * s, r * s, 0, 7);
    c.fill();
  }
}

/** Dibuja lo que se ve por la ventana. `k`: luz del día (0 noche – 1 día). */
export const EXTERIORS: Record<string, (c: CanvasRenderingContext2D, w: number, h: number, k: number) => void> = {
  'exterior-colinas': (c, w, h, k) => {
    sky(c, w, h, k, ['#86b9f2', '#dcecfb']);
    clouds(c, w, h, k);
    hill(c, w, h, 0.5, 42, 0.4, mix('#39457c', '#a9cbe0', k));
    hill(c, w, h, 0.6, 36, 2.4, mix('#2f4a66', '#9ed3ab', k));
    hill(c, w, h, 0.72, 26, 4.2, mix('#294558', '#7fc191', k));
    const rnd = seeded(6);
    for (let i = 0; i < 9; i++) tree(c, w * (0.04 + i * 0.115 + rnd() * 0.05), h * (0.7 + rnd() * 0.1), 60 + rnd() * 50, mix('#24505a', i % 2 ? '#5fa97c' : '#72b98a', k), mix('#2a2f4c', '#94694c', k));
  },
  'exterior-ciudad': (c, w, h, k) => {
    sky(c, w, h, k, ['#8fb4ee', '#f6ddd0'], ['#1d2148', '#5d5597']);
    clouds(c, w, h, k);
    const rnd = seeded(23);
    for (const [base, day, night, n] of [[0.36, '#b9c3e2', '#363f74', 11], [0.52, '#8d9ccd', '#282f5c', 8]] as const) {
      const bw = w / n;
      for (let i = 0; i < n; i++) {
        const top = h * (base + (rnd() - 0.5) * 0.22);
        c.fillStyle = mix(night, day, k);
        c.beginPath();
        c.roundRect(i * bw + 3, top, bw - 6, h - top, 6);
        c.fill();
        for (let y = top + 16; y < h - 20; y += 26)
          for (let x = i * bw + 14; x < (i + 1) * bw - 18; x += 22) {
            const lit = rnd() > 0.55;
            c.fillStyle = lit ? mix('#ffd98a', '#e6ecfb', k) : mix('#3c4680', '#a7b4dc', k);
            c.fillRect(x, y, 10, 14);
          }
      }
    }
  },
  'exterior-mar': (c, w, h, k) => {
    sky(c, w, h, k, ['#7fc0f0', '#e6f3fa']);
    clouds(c, w, h, k);
    const g = c.createLinearGradient(0, h * 0.52, 0, h * 0.8);
    g.addColorStop(0, mix('#26386f', '#5fb0dc', k));
    g.addColorStop(1, mix('#2f5583', '#9adbe0', k));
    c.fillStyle = g;
    c.fillRect(0, h * 0.52, w, h);
    c.strokeStyle = mix('#7f93cc', '#ffffff', k);
    c.lineWidth = 3;
    c.globalAlpha = 0.6;
    const rnd = seeded(8);
    for (let i = 0; i < 24; i++) {
      const y = h * (0.55 + rnd() * 0.2);
      const x = rnd() * w;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 20, y - 5, x + 40 + rnd() * 30, y);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = mix('#c3c8e6', '#ffffff', k);
    c.beginPath();
    c.moveTo(w * 0.3, h * 0.55);
    c.lineTo(w * 0.3, h * 0.38);
    c.lineTo(w * 0.375, h * 0.55);
    c.fill();
    c.fillStyle = mix('#7c5160', '#ee9585', k);
    c.fillRect(w * 0.265, h * 0.555, w * 0.11, 10);
    hill(c, w, h, 0.82, 16, 1, mix('#6d6a86', '#f2dfb8', k));
  },
  'exterior-bosque': (c, w, h, k) => {
    sky(c, w, h, k, ['#a9d8d0', '#eef6e4']);
    const rnd = seeded(31);
    for (const [y, day, night, s] of [[0.6, '#a5cfb2', '#3a5474', 0.8], [0.72, '#74b08a', '#2c4a5e', 1.1], [0.86, '#4f8f6d', '#223c4c', 1.5]] as const) {
      c.fillStyle = mix(night, day, k);
      c.fillRect(0, h * y, w, h);
      for (let x = -20; x < w + 40; x += 54 * s) {
        const t = (150 + rnd() * 90) * s;
        const cx = x + rnd() * 20;
        for (let l = 0; l < 3; l++) {
          const yy = h * y + 14 - t * 0.26 * l;
          const half = (46 - l * 11) * s;
          c.beginPath();
          c.moveTo(cx - half, yy);
          c.quadraticCurveTo(cx, yy - t * 0.12, cx, yy - t * 0.48);
          c.quadraticCurveTo(cx, yy - t * 0.12, cx + half, yy);
          c.fill();
        }
      }
    }
  },
  'exterior-espacio': (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#141838');
    g.addColorStop(0.55, '#33307a');
    g.addColorStop(1, '#5c3f86');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const rnd = seeded(41);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 220; i++) {
      c.globalAlpha = 0.3 + rnd() * 0.7;
      c.beginPath();
      c.arc(rnd() * w, rnd() * h, 0.8 + rnd() * 1.9, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
    const planet = (x: number, y: number, r: number, a: string, b: string) => {
      const p = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
      p.addColorStop(0, a);
      p.addColorStop(1, b);
      c.fillStyle = p;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    planet(w * 0.57, h * 0.42, 92, '#f7b9a4', '#a8566f');
    c.strokeStyle = '#f3d9a4';
    c.lineWidth = 9;
    c.beginPath();
    c.ellipse(w * 0.57, h * 0.42, 150, 34, -0.35, 0.15, Math.PI - 0.15);
    c.stroke();
    planet(w * 0.4, h * 0.27, 28, '#a9e4d2', '#4c8f8f');
  },
};
