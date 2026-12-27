// Las variedades de cada especie. Cada una tiene su cuerpo, su cabeza, su pelo y su dibujo: no son el mismo animal
// con otro color. Las identidades y los precios están en `src/core/game/catalog/species.ts`.
import { any, bib, both, dots, muzzlePatch, noise, onEars, patches, smile, socks, spot, tabby, tailFrom, type Build, type Variety } from './formas';

const CREAM = '#fbf1e2', PINK = '#e9a79b';

// --- Gatos ------------------------------------------------------------------------------------------------
const cat: Build = {
  headS: 0.94, long: 0.008,
  head: [0.194, 0.162, 0.168], low: [0.192, 0.112, 0.158], lowAt: [0, 0.435, 0.105],
  face: [{ at: [0.034, 0.417, 0.245], r: [0.04, 0.031, 0.032], k: 0.028 }, { at: [0, 0.39, 0.235], r: [0.034, 0.024, 0.03], k: 0.03 }, { at: [0, 0.462, 0.245], r: [0.032, 0.042, 0.024], k: 0.045 }],
  ear: { at: [0.112, 0.585, 0.075], lean: 0.36, yaw: 0.24, pitch: 0.04, len: 0.112, r0: 0.08, r1: 0.016, flat: 0.42, rim: 0.019 },
  tail: [[[0, 0.25, -0.2], 0.034], [[0.012, 0.258, -0.27], 0.034], [[0.03, 0.3, -0.322], 0.036], [[0.045, 0.37, -0.33], 0.038], [[0.056, 0.435, -0.302], 0.036]],
};
const catFace = { nose: { y: 0.441, r: [0.0155, 0.0105, 0.0095] as [number, number, number], color: '#d08d85' }, lines: smile(0.42, 0.032, 0.011, 0.437), cheek: { x: 0.128, y: 0.425, r: 0.03 }, inner: PINK };
const catEye = { x: 0.083, y: 0.476, r: 0.0265 };
const catPale = any(muzzlePatch(0.408, 0.078, 0.046), bib, socks(0.05));
const catFur = (_p: number[], w: { tail: number; ear: number }) => (w.tail < 0.02 ? 1.3 : 1);

const gatos: Record<string, Variety> = {
  'gato-naranja': { ...catFace, build: cat, base: '#e6a05a', layers: [{ color: '#c8742f', soft: 0.012, at: tabby }, { color: CREAM, soft: 0.02, at: catPale }], eye: { ...catEye, iris: '#7d8f3c' }, whiskers: { y: 0.42, color: '#fffaf0' }, fur: catFur },
  'gato-blanco': { ...catFace, build: { ...cat, ear: { ...cat.ear, r1: 0.024, len: 0.1 } }, base: '#f7f3ec', layers: [{ color: '#eadfce', soft: 0.05, at: any(tailFrom(0.45), both((_p, w) => w.b[1] - 0.31, (_p, w) => w.head - 0.02)) }], eye: { ...catEye, iris: '#5b9fd0' }, whiskers: { y: 0.42, color: '#ffffff' }, fur: 1.25 },
  'gato-negro': { ...catFace, build: cat, base: '#3b3940', layers: [{ color: '#5a565c', soft: 0.05, at: any(muzzlePatch(0.41, 0.07, 0.04), bib) }], inner: '#8a6a6c', nose: { ...catFace.nose, color: '#1f1c22' }, ink: '#17151a', eye: { ...catEye, iris: '#e0ac3a', pupil: '#17131a' }, whiskers: { y: 0.42, color: '#d8d4d8' }, fur: catFur, cheek: undefined },
  'gato-atigrado': { ...catFace, build: { ...cat, bulk: 1.05, head: [0.2, 0.162, 0.17], low: [0.206, 0.116, 0.162] }, base: '#ab9a86', layers: [{ color: '#4f4640', soft: 0.012, at: tabby }, { color: CREAM, soft: 0.02, at: any(muzzlePatch(0.4, 0.068, 0.04), bib) }], eye: { ...catEye, iris: '#8a9c45' }, whiskers: { y: 0.42, color: '#fffaf0' }, fur: 1.2 },
  'gato-tricolor': {
    ...catFace, build: cat, base: '#f8f3ea',
    layers: [
      { color: '#e19a50', soft: 0.014, at: (p, w) => Math.max(Math.min(spot(w.h[0], w.h[1], -0.105, 0.56, 0.085, 0.098, -0.25), w.h[2] + 0.05, 0.05 - w.head), Math.min(patches(p, 0.13, 0.46, 3.3), w.head - 0.02, p[1] - 0.1), p[0] < 0 ? onEars(p, w) : -1, Math.min(tailFrom(0.3)(p, w), 0.68 - w.tailT)) },
      { color: '#423b3d', soft: 0.014, at: (p, w) => Math.max(Math.min(spot(w.h[0], w.h[1], 0.112, 0.568, 0.08, 0.09, 0.3), w.h[2] + 0.07, 0.05 - w.head), Math.min(patches(p, 0.12, 0.42, 7.9), w.head - 0.02, p[1] - 0.12), p[0] > 0 ? onEars(p, w) : -1, tailFrom(0.72)(p, w)) },
    ],
    eye: { ...catEye, iris: '#7d8f3c' }, whiskers: { y: 0.42, color: '#ffffff' }, fur: catFur,
  },
  'gato-siames': {
    ...catFace,
    build: { ...cat, bulk: 0.9, leg: 0.88, paw: 0.92, hipY: 0.248, headS: 0.92, head: [0.178, 0.162, 0.165], low: [0.158, 0.112, 0.156], ear: { ...cat.ear, at: [0.112, 0.572, 0.075], lean: 0.5, len: 0.142, r0: 0.086, r1: 0.014 }, tail: [[[0, 0.25, -0.19], 0.028], [[0.012, 0.255, -0.27], 0.026], [[0.03, 0.3, -0.33], 0.025], [[0.045, 0.385, -0.34], 0.024], [[0.056, 0.46, -0.31], 0.021]] },
    base: '#f1e6d3',
    layers: [{ color: '#dcc5a8', soft: 0.06, at: (_p, w) => Math.min(w.b[1] - 0.28, w.head - 0.02) }, { color: '#5b443c', soft: 0.05, at: (p, w) => Math.max(Math.min(spot(w.h[0], w.h[1], 0, 0.45, 0.108, 0.098), w.h[2] - 0.1, 0.05 - w.head) - 0.004, onEars(p, w) + 0.02, socks(0.085)(p, w), tailFrom(0.1)(p, w)) }],
    inner: '#a98078', nose: { ...catFace.nose, color: '#33241f' }, ink: '#2a1c19', eye: { ...catEye, x: 0.077, iris: '#58a3dd', pupil: '#241a20' }, whiskers: { y: 0.42, color: '#fffaf0' }, fur: 0.65, cheek: undefined,
  },
};

// --- Perros -----------------------------------------------------------------------------------------------
const dog: Build = {
  headS: 0.92, long: 0.015,
  head: [0.178, 0.162, 0.164], low: [0.172, 0.108, 0.15], lowAt: [0, 0.428, 0.1],
  face: [{ at: [0, 0.42, 0.25], r: [0.07, 0.05, 0.082], k: 0.055 }, { at: [0.034, 0.41, 0.292], r: [0.036, 0.034, 0.036], k: 0.026 }, { at: [0, 0.385, 0.27], r: [0.036, 0.022, 0.044], k: 0.026 }],
  ear: { at: [0.128, 0.604, 0.06], lean: 2.62, yaw: -0.8, pitch: 0.14, len: 0.225, r0: 0.075, r1: 0, oval: true, flat: 0.36, rim: 0 },
  tail: [[[0, 0.268, -0.2], 0.036], [[0, 0.3, -0.268], 0.038], [[0, 0.362, -0.31], 0.036], [[0, 0.43, -0.315], 0.024]],
};
const dogFace = { nose: { y: 0.449, r: [0.0265, 0.019, 0.016] as [number, number, number], color: '#3a2a27' }, lines: smile(0.405, 0.042, 0.013, 0.432), inner: PINK };
const dogEye = { x: 0.08, y: 0.49, r: 0.024, iris: '#7a4b2c' };
const upright = { at: [0.1, 0.59, 0.07] as [number, number, number], lean: 0.2, yaw: 0.26, pitch: 0.02, len: 0.135, r0: 0.072, r1: 0.016, flat: 0.42, rim: 0.018 };

const perros: Record<string, Variety> = {
  'perro-golden': {
    ...dogFace,
    build: { ...dog, bulk: 1.04, tail: [[[0, 0.268, -0.2], 0.042], [[0, 0.27, -0.29], 0.054], [[0, 0.318, -0.362], 0.056], [[0, 0.392, -0.392], 0.026]] },
    base: '#dda863', layers: [{ color: '#c88c47', soft: 0.04, at: any(onEars, both((_p, w) => w.b[1] - 0.3, (_p, w) => w.head - 0.02)) }, { color: '#f5e2bd', soft: 0.045, at: any(muzzlePatch(0.4, 0.085, 0.05), bib, (_p, w) => Math.min(0.022 - w.tail, 0.285 - w.b[1], w.body)) }],
    eye: dogEye, fur: (_p, w) => (w.head < 0.01 && w.ear > 0.01 ? 1 : 1.75), size: 1.06,
  },
  'perro-corgi': {
    ...dogFace,
    build: { ...dog, hipY: 0.176, long: 0.055, bulk: 0.98, leg: 1, headS: 0.94, ear: { ...upright, len: 0.158, r0: 0.084, r1: 0.03, lean: 0.34 }, head: [0.184, 0.158, 0.162], face: [{ at: [0, 0.42, 0.24], r: [0.064, 0.046, 0.085], k: 0.05 }, { at: [0.028, 0.41, 0.292], r: [0.03, 0.028, 0.032], k: 0.024 }, { at: [0.12, 0.44, 0.1], r: [0.08, 0.07, 0.08], k: 0.05 }], tail: [[[0, 0.29, -0.2], 0.04], [[0, 0.312, -0.235], 0.04]] },
    base: '#dc9450',
    layers: [{ color: CREAM, soft: 0.016, at: (p, w) => { const [x, y, z] = w.h; const blaze = Math.min(Math.max(0.017 + Math.max(0, 0.5 - y) * 0.42 - Math.abs(x), spot(x, y, 0, 0.405, 0.092, 0.052)), z - 0.06, 0.05 - w.head); const collar = Math.min(w.b[2] + 0.02 - (w.b[1] - 0.2) * 0.35, 0.3 - w.b[1], w.head - 0.02); return Math.max(blaze, collar, Math.min(0.1 - p[1], w.head - 0.02), Math.min(0.03 - w.leg, 0.07 - p[1])); } }],
    eye: dogEye, fur: 1.35, size: 0.95,
  },
  'perro-dalmata': {
    ...dogFace,
    build: { ...dog, hipY: 0.268, bulk: 0.93, leg: 0.92, ear: { ...dog.ear, len: 0.19, r0: 0.068 }, tail: [[[0, 0.27, -0.19], 0.028], [[0, 0.3, -0.268], 0.024], [[0, 0.37, -0.325], 0.02], [[0, 0.445, -0.342], 0.013]] },
    base: '#f8f5ee', layers: [{ color: '#36333a', soft: 0.007, at: (p, w) => Math.max(dots(p, 0.062, 0.0205, 2.35) - (w.head < w.body && w.h[2] > 0.2 ? 0.01 : 0), onEars(p, w) - (noise(p[0] * 40, p[1] * 40, p[2] * 40) > 0.78 ? 0.02 : 0)) }],
    eye: dogEye, nose: { ...dogFace.nose, color: '#2b272c' }, fur: 0.4, size: 1.06,
  },
  'perro-husky': {
    ...dogFace,
    build: { ...dog, hipY: 0.25, bulk: 1.03, ear: { ...upright, at: [0.098, 0.592, 0.07], len: 0.12, r0: 0.07 }, face: [...dog.face, { at: [0.118, 0.445, 0.09], r: [0.09, 0.085, 0.09], k: 0.05 }], tail: [[[0, 0.275, -0.19], 0.045], [[0, 0.345, -0.262], 0.056], [[0, 0.435, -0.262], 0.056], [[0, 0.468, -0.185], 0.03]] },
    base: '#66707f',
    layers: [
      { color: '#474f5d', soft: 0.04, at: (p, w) => Math.max(Math.min(w.b[1] - 0.3, w.head - 0.02), onEars(p, w), Math.min(w.h[1] - 0.565, 0.04 - w.head)) },
      { color: '#f7f4ee', soft: 0.016, at: (p, w) => { const [x, y, z] = w.h, ax = Math.abs(x); const mask = Math.min(z + 0.0, 0.05 - w.head, Math.max(Math.min(0.468 - y + 0.25 * Math.max(0, ax - 0.09), 0.2 - ax), spot(ax, y, 0.07, 0.537, 0.034, 0.021, -0.2), spot(ax, y, 0.082, 0.478, 0.052, 0.06))); return Math.max(mask, Math.min(0.215 - w.b[1] + 0.35 * Math.max(0, w.b[2]), w.head - 0.02, w.tail), Math.min(0.12 - p[1], w.head - 0.02), Math.min(tailFrom(0.45)(p, w), 0.4 - 0.5 * (w.b[2] + 0.2) - w.b[1] + 0.03)); } },
    ],
    eye: { ...dogEye, iris: '#69b4e4' }, fur: 1.6, size: 1.08,
  },
  'perro-salchicha': {
    ...dogFace,
    build: { ...dog, hipY: 0.16, long: 0.1, bulk: 0.84, leg: 0.88, paw: 0.95, headS: 0.86, headMove: [0.035, 0.0], head: [0.164, 0.152, 0.164], low: [0.15, 0.1, 0.15], face: [{ at: [0, 0.425, 0.265], r: [0.056, 0.044, 0.12], k: 0.055 }, { at: [0.026, 0.408, 0.335], r: [0.028, 0.027, 0.032], k: 0.024 }], ear: { ...dog.ear, at: [0.112, 0.59, 0.06], len: 0.28, r0: 0.082 }, tail: [[[0, 0.26, -0.19], 0.028], [[0, 0.285, -0.27], 0.022], [[0, 0.335, -0.335], 0.017], [[0, 0.395, -0.37], 0.011]] },
    base: '#7d4a30',
    layers: [{ color: '#d3965c', soft: 0.02, at: (p, w) => { const [x, y, z] = w.h, ax = Math.abs(x); return Math.max(Math.min(spot(ax, y, 0.05, 0.402, 0.07, 0.03, 0.2), z - 0.13, 0.05 - w.head), Math.min(spot(ax, y, 0.066, 0.548, 0.017, 0.012), z - 0.1), socks(0.066)(p, w), Math.min(spot(Math.abs(w.b[0]), w.b[1], 0.05, 0.2, 0.034, 0.028), w.b[2] - 0.05, w.head - 0.02)); } }],
    eye: { ...dogEye, x: 0.075 }, fur: 0.45, size: 0.94,
  },
  'perro-caniche': {
    ...dogFace,
    build: { ...dog, hipY: 0.262, bulk: 0.92, leg: 0.8, paw: 0.95, head: [0.17, 0.158, 0.16], low: [0.15, 0.1, 0.145], ear: { ...dog.ear, at: [0.125, 0.575, 0.06], len: 0.215, r0: 0.092, flat: 0.6 }, tail: [[[0, 0.28, -0.19], 0.024], [[0, 0.35, -0.232], 0.02], [[0, 0.405, -0.25], 0.02]],
      extras: [
        { bone: 'cabeza', a: [0, 0.635, 0.07], b: [0, 0.668, 0.055], ra: 0.115, rb: 0.105, k: 0.02 },
        { bone: 'cola3', a: [0, 0.425, -0.255], b: [0, 0.44, -0.258], ra: 0.06, rb: 0.058, k: 0.012 },
        { bone: 'mano', a: [0.084, 0.078, 0.062], b: [0.084, 0.108, 0.06], ra: 0.066, rb: 0.062, k: 0.012, pair: true },
        { bone: 'cana', a: [0.084, 0.078, -0.15], b: [0.084, 0.108, -0.148], ra: 0.068, rb: 0.064, k: 0.012, pair: true },
      ] },
    base: '#e6c3a0', layers: [{ color: '#d3a57c', soft: 0.04, at: (p, w) => Math.max(onEars(p, w), 0.01 - Math.min(...w.extras)) }],
    eye: dogEye, fur: (_p, w) => (w.head < 0.01 && w.h[2] > 0.16 ? 0.7 : 1.5), curl: 1,
  },
};

// --- Conejos ----------------------------------------------------------------------------------------------
const rabbit: Build = {
  headS: 0.92, bulk: 1, leg: 0.96, hipY: 0.215,
  head: [0.172, 0.16, 0.17], low: [0.172, 0.114, 0.16], lowAt: [0, 0.432, 0.105],
  face: [{ at: [0.03, 0.42, 0.25], r: [0.038, 0.032, 0.032], k: 0.03 }, { at: [0, 0.392, 0.24], r: [0.028, 0.02, 0.028], k: 0.028 }, { at: [0, 0.47, 0.235], r: [0.05, 0.06, 0.04], k: 0.06 }, { at: [0.1, 0.42, 0.12], r: [0.085, 0.07, 0.085], k: 0.05 }],
  ear: { at: [0.062, 0.59, 0.06], lean: 0.17, yaw: 0.2, pitch: -0.12, len: 0.27, r0: 0.05, r1: 0, oval: true, flat: 0.5, rim: 0.015 },
  tail: [[[0, 0.262, -0.222], 0.05], [[0, 0.275, -0.242], 0.052]],
};
const rabbitFace = { nose: { y: 0.443, r: [0.0135, 0.0095, 0.0085] as [number, number, number], color: '#d48f88' }, lines: smile(0.424, 0.024, 0.009, 0.438), cheek: { x: 0.126, y: 0.425, r: 0.03 }, inner: PINK, whiskers: { y: 0.42, color: '#fffaf0' } };
const rabbitEye = { x: 0.094, y: 0.483, r: 0.026, iris: '#6d452e' };
const tailPuff = (_p: unknown, w: { tail: number }) => 0.01 - w.tail;

const conejos: Record<string, Variety> = {
  'conejo-enano': {
    ...rabbitFace, build: { ...rabbit, headS: 0.98, bulk: 0.95, ear: { ...rabbit.ear, len: 0.165, r0: 0.05, lean: 0.24 }, head: [0.184, 0.17, 0.172] },
    base: '#b0a79d', layers: [{ color: '#857b74', soft: 0.05, at: (_p, w) => Math.max(Math.min(w.b[1] - 0.285, w.head - 0.02), (w.earT - 0.7) * 0.16 - Math.max(0, w.ear) * 4, Math.min(w.h[1] - 0.6, 0.04 - w.head)) }, { color: CREAM, soft: 0.03, at: any(muzzlePatch(0.4, 0.052, 0.036), bib, tailPuff, (_p, w) => Math.min(0.0 + spot(Math.abs(w.h[0]), w.h[1], 0.094, 0.483, 0.037, 0.037), w.h[2] - 0.05)) }],
    eye: rabbitEye, fur: 1.35, size: 0.88,
  },
  'conejo-holandes': {
    ...rabbitFace, build: rabbit, base: '#3f3b42',
    layers: [{ color: '#f8f4ec', soft: 0.012, at: (p, w) => { const [x, y, z] = w.h; const blaze = Math.min(Math.max(0.012 + Math.max(0, 0.52 - y) * 0.55 - Math.abs(x), spot(x, y, 0, 0.4, 0.075, 0.05)), z - 0.02, 0.05 - w.head); return Math.max(blaze, Math.min(w.b[2] + 0.035 + 0.008 * Math.sin(p[1] * 50), w.head - 0.02, w.ear - 0.02), Math.min(0.062 - p[1], w.leg < 0.03 ? 1 : -1), Math.min(0.12 - p[1] + 0.2 * w.b[2], w.head - 0.02)); } }],
    eye: { ...rabbitEye, iris: '#7a4c2f' }, ink: '#2c2426', fur: 1, cheek: undefined,
  },
  'conejo-belier': {
    ...rabbitFace, build: { ...rabbit, bulk: 1.1, head: [0.182, 0.162, 0.172], low: [0.19, 0.12, 0.164], ear: { at: [0.122, 0.62, 0.045], lean: 2.66, yaw: -0.75, pitch: 0.12, len: 0.33, r0: 0.072, r1: 0, oval: true, flat: 0.36, rim: 0 }, extras: [{ bone: 'cabeza', a: [0.075, 0.628, 0.045], b: [0.12, 0.6, 0.05], ra: 0.04, rb: 0.038, k: 0.03, pair: true }] },
    base: '#cda37b', layers: [{ color: '#a97c57', soft: 0.045, at: any(onEars, both((_p, w) => w.b[1] - 0.3, (_p, w) => w.head - 0.02)) }, { color: CREAM, soft: 0.03, at: any(muzzlePatch(0.402, 0.062, 0.042), bib, tailPuff, socks(0.045)) }],
    eye: rabbitEye, fur: 1.3, size: 1.04,
  },
  'conejo-leon': {
    ...rabbitFace, build: { ...rabbit, headS: 0.95, bulk: 0.96, ear: { ...rabbit.ear, len: 0.2, r0: 0.05, lean: 0.26 }, extras: [
      { bone: 'cabeza', a: [0.03, 0.62, 0.07], b: [0.11, 0.585, 0.02], ra: 0.06, rb: 0.062, k: 0.03, pair: true },
      { bone: 'cabeza', a: [0.15, 0.52, 0.03], b: [0.14, 0.4, 0.04], ra: 0.068, rb: 0.072, k: 0.03, pair: true },
      { bone: 'cabeza', a: [0.09, 0.34, 0.08], b: [0, 0.325, 0.11], ra: 0.05, rb: 0.052, k: 0.03, pair: true }] },
    base: '#efd3ab', layers: [{ color: '#fbf0dc', soft: 0.04, at: any((_p, w) => 0.02 - Math.min(...w.extras), bib, tailPuff) }, { color: '#a87c5c', soft: 0.045, at: (p, w) => Math.max(onEars(p, w), Math.min(spot(w.h[0], w.h[1], 0, 0.44, 0.045, 0.042), w.h[2] - 0.15) - 0.006, socks(0.045)(p, w)) }],
    eye: rabbitEye, fur: (_p, w) => (Math.min(...w.extras) < 0.012 ? 2.4 : 1.1), size: 0.92,
  },
};

// --- Zorros -----------------------------------------------------------------------------------------------
const fox: Build = {
  headS: 0.92, bulk: 0.96, leg: 0.88, paw: 0.92, hipY: 0.246, long: 0.012,
  head: [0.182, 0.155, 0.164], low: [0.186, 0.096, 0.15], lowAt: [0, 0.432, 0.095],
  face: [{ at: [0, 0.428, 0.262], r: [0.046, 0.038, 0.1], k: 0.07 }, { at: [0, 0.404, 0.262], r: [0.032, 0.02, 0.07], k: 0.03 }, { at: [0.14, 0.43, 0.08], r: [0.08, 0.062, 0.075], k: 0.05 }],
  ear: { at: [0.106, 0.58, 0.07], lean: 0.3, yaw: 0.24, pitch: 0.02, len: 0.17, r0: 0.087, r1: 0.012, flat: 0.4, rim: 0.019 },
  tail: [[[0, 0.245, -0.19], 0.036], [[0.01, 0.225, -0.275], 0.066], [[0.03, 0.25, -0.365], 0.088], [[0.05, 0.335, -0.425], 0.076], [[0.062, 0.43, -0.43], 0.02]],
};
const foxFace = { nose: { y: 0.446, r: [0.0195, 0.0145, 0.013] as [number, number, number], color: '#2f2422' }, lines: smile(0.41, 0.026, 0.01), inner: '#f3dcc8' };
const foxEye = { x: 0.08, y: 0.488, r: 0.0245, iris: '#c07b2c' };
const foxCheeks = (_p: unknown, w: { h: number[]; head: number }) => Math.min(0.442 + 0.42 * Math.max(0, Math.abs(w.h[0]) - 0.045) - w.h[1], w.h[2] - 0.0, 0.05 - w.head);
const foxFur = (_p: unknown, w: { tail: number; head: number }) => (w.tail < 0.02 ? 2.3 : w.head < 0.01 ? 1.1 : 1.35);

const zorros: Record<string, Variety> = {
  'zorro-rojo': { ...foxFace, build: fox, base: '#dc7c39', layers: [{ color: '#fbf3e6', soft: 0.018, at: any(foxCheeks, bib, tailFrom(0.74, 0.3)) }, { color: '#43322e', soft: 0.03, at: any(socks(0.105), (p, w) => Math.min(onEars(p, w), Math.min((w.earT - 0.35) * 0.17, 0.004 - w.inner))) }], eye: foxEye, fur: foxFur },
  'zorro-artico': {
    ...foxFace, build: { ...fox, hipY: 0.232, bulk: 1.05, leg: 0.98, headS: 0.95, head: [0.188, 0.165, 0.166], low: [0.2, 0.116, 0.158], face: [{ at: [0, 0.428, 0.245], r: [0.05, 0.042, 0.08], k: 0.07 }, { at: [0.13, 0.43, 0.08], r: [0.09, 0.08, 0.085], k: 0.05 }], ear: { ...fox.ear, at: [0.108, 0.575, 0.065], len: 0.1, r0: 0.08, r1: 0.032 } },
    base: '#f5f4f1', layers: [{ color: '#dfe3e8', soft: 0.06, at: any(both((_p, w) => w.b[1] - 0.29, (_p, w) => w.head - 0.02), both((_p, w) => 0.03 - w.tail, (_p, w) => 0.5 - w.tailT)) }], inner: '#e9d5cf', eye: { ...foxEye, iris: '#9a6a34' }, fur: (_p, w) => (w.tail < 0.02 ? 2.5 : 1.8), size: 0.98,
  },
  'zorro-plateado': {
    ...foxFace, build: fox, base: '#4c4e59',
    layers: [{ color: '#8d919c', soft: 0.05, at: (p, w) => Math.min(noise(p[0] * 60, p[1] * 60, p[2] * 60) * 0.05 - 0.022, w.b[1] - 0.2, w.head - 0.02) + 0.004 }, { color: '#2d2c33', soft: 0.035, at: any(socks(0.12), onEars, (_p, w) => Math.min(spot(w.h[0], w.h[1], 0, 0.45, 0.06, 0.06), w.h[2] - 0.17)) }, { color: '#f6f3ee', soft: 0.02, at: tailFrom(0.74, 0.3) }],
    inner: '#9b8f94', ink: '#17151a', nose: { ...foxFace.nose, color: '#17151a' }, eye: { ...foxEye, iris: '#d9a13d', pupil: '#17131a' }, fur: foxFur,
  },
  'zorro-fenec': {
    ...foxFace, build: { ...fox, hipY: 0.232, bulk: 0.88, leg: 0.84, headS: 0.96, head: [0.178, 0.156, 0.16], low: [0.166, 0.1, 0.15], face: [{ at: [0, 0.43, 0.245], r: [0.04, 0.036, 0.08], k: 0.06 }], ear: { at: [0.112, 0.562, 0.06], lean: 0.56, yaw: 0.3, pitch: 0, len: 0.235, r0: 0.096, r1: 0.024, flat: 0.36, rim: 0.018 }, tail: [[[0, 0.245, -0.18], 0.03], [[0.01, 0.23, -0.255], 0.048], [[0.03, 0.262, -0.325], 0.058], [[0.045, 0.335, -0.36], 0.05], [[0.055, 0.4, -0.36], 0.018]] },
    base: '#ecc794', layers: [{ color: '#fdf4e4', soft: 0.03, at: any(foxCheeks, bib, socks(0.06), (_p, w) => Math.min(spot(Math.abs(w.h[0]), w.h[1], 0.07, 0.54, 0.03, 0.02, -0.2), w.h[2])) }, { color: '#6b4d3c', soft: 0.025, at: tailFrom(0.8, 0.3) }],
    inner: '#f3c9b8', eye: { ...foxEye, r: 0.0285, iris: '#5d3b26' }, fur: 1.1, size: 0.84,
  },
};

// --- Vacas ------------------------------------------------------------------------------------------------
const cow: Build = {
  hipY: 0.272, long: 0.045, bulk: 1.08, leg: 0.95, hoof: true, headS: 0.92, headMove: [-0.015, 0.02],
  head: [0.158, 0.155, 0.15], low: [0.142, 0.115, 0.15], lowAt: [0, 0.445, 0.12],
  face: [{ at: [0, 0.402, 0.235], r: [0.106, 0.07, 0.078], k: 0.055 }, { at: [0, 0.5, 0.19], r: [0.075, 0.08, 0.05], k: 0.06 }],
  ear: { at: [0.13, 0.555, 0.06], lean: 1.42, yaw: 0.35, pitch: 0, len: 0.165, r0: 0.056, r1: 0, oval: true, flat: 0.5, rim: 0.015 },
  tail: [[[0, 0.31, -0.2], 0.022], [[0.01, 0.275, -0.258], 0.015], [[0.025, 0.195, -0.275], 0.013], [[0.035, 0.12, -0.268], 0.036], [[0.036, 0.075, -0.26], 0.02]],
  extras: [
    { bone: 'cabeza', a: [0.075, 0.615, 0.055], b: [0.118, 0.683, 0.06], ra: 0.024, rb: 0.012, k: 0.006, pair: true },
    { bone: 'cabeza', a: [0, 0.625, 0.09], b: [0, 0.59, 0.165], ra: 0.052, rb: 0.03, k: 0.025 },
    { bone: 'cadera', a: [0, 0.112, -0.08], b: [0, 0.108, -0.06], ra: 0.056, rb: 0.052, k: 0.02 },
  ],
};
const horn = (_p: unknown, w: { extras: number[] }) => 0.004 - w.extras[0];
const cowNose = muzzlePatch(0.398, 0.105, 0.066);
const hoofs = socks(0.05);
const cowFace = { nose: null, dots: [{ x: 0.04, y: 0.425, r: 0.0105 }], lines: smile(0.372, 0.05, 0.012), inner: PINK };
const cowEye = { x: 0.09, y: 0.515, r: 0.0265, iris: '#4e3021' };
const cowFur = (_p: unknown, w: { tail: number; tailT: number; h: number[]; head: number; extras: number[] }) => (w.extras[0] < 0.004 || (w.head < 0.02 && w.h[2] > 0.215 && w.h[1] < 0.455) ? 0.05 : w.extras[1] < 0.008 || (w.tail < 0.01 && w.tailT > 0.6) ? 1.7 : 0.6);

const vacas: Record<string, Variety> = {
  'vaca-frisona': {
    ...cowFace, build: cow, base: '#faf7f1',
    layers: [{ color: '#36333a', soft: 0.01, at: (p, w) => Math.max(Math.min(patches([p[0] * 1.0, p[1], p[2]], 0.15, 0.5, 5.7), p[1] - 0.09, w.head - 0.02), Math.min(spot(Math.abs(w.h[0]), w.h[1], 0.115, 0.53, 0.072, 0.095, 0.15), 0.05 - w.head, w.h[2] + 0.1), onEars(p, w), Math.min(0.02 - w.tail, (w.tailT - 0.62) * 0.3)) }, { color: '#eeb2a8', soft: 0.014, at: any(cowNose, (_p, w) => 0.01 - w.extras[2]) }, { color: '#d9c3a1', soft: 0.008, at: horn }, { color: '#57494a', soft: 0.008, at: hoofs }],
    eye: cowEye, ink: '#7a4640', fur: cowFur, size: 1.16,
  },
  'vaca-jersey': {
    ...cowFace, build: { ...cow, bulk: 1, leg: 0.88, extras: cow.extras!.map((e, i) => (i === 0 ? { ...e, b: [0.112, 0.655, 0.06], rb: 0.014 } : e)) }, base: '#c08a57',
    layers: [{ color: '#7d5136', soft: 0.06, at: (p, w) => Math.max(Math.min(spot(w.h[0], w.h[1], 0, 0.49, 0.075, 0.075), w.h[2] - 0.13, 0.05 - w.head) - 0.012, onEars(p, w) - 0.012, Math.min(0.02 - w.tail, (w.tailT - 0.62) * 0.3), Math.min(0.16 - p[1], 0.03 - w.leg)) }, { color: '#f6e6cd', soft: 0.02, at: any(muzzlePatch(0.4, 0.118, 0.08), bib, (_p, w) => 0.01 - w.extras[2]) }, { color: '#54403d', soft: 0.014, at: any(muzzlePatch(0.403, 0.076, 0.046), hoofs) }, { color: '#e2cfae', soft: 0.008, at: horn }],
    eye: cowEye, ink: '#2e201f', fur: cowFur, size: 1.1,
  },
  'vaca-highland': {
    ...cowFace, build: { ...cow, bulk: 1.16, leg: 1.08, hipY: 0.25, extras: [
      { bone: 'cabeza', a: [0.09, 0.605, 0.04], b: [0.225, 0.64, 0.055], ra: 0.026, rb: 0.018, k: 0.006, pair: true },
      { bone: 'cabeza', a: [0.02, 0.635, 0.07], b: [0.036, 0.535, 0.205], ra: 0.062, rb: 0.03, k: 0.024, pair: true },
      { bone: 'cadera', a: [0, 0.112, -0.08], b: [0, 0.108, -0.06], ra: 0.056, rb: 0.052, k: 0.02 },
      { bone: 'cabeza', a: [0.225, 0.64, 0.055], b: [0.262, 0.705, 0.06], ra: 0.018, rb: 0.009, k: 0.006, pair: true }] },
    base: '#b9692f', layers: [{ color: '#d58c49', soft: 0.05, at: (_p, w) => Math.max(0.012 - w.extras[1], Math.min(w.b[1] - 0.3, w.head - 0.02)) }, { color: '#e0a597', soft: 0.014, at: muzzlePatch(0.398, 0.09, 0.05) }, { color: '#ead9ba', soft: 0.008, at: (_p, w) => 0.004 - Math.min(w.extras[0], w.extras[3]) }, { color: '#4d3a34', soft: 0.008, at: socks(0.035) }],
    eye: { ...cowEye, x: 0.098, y: 0.497 }, ink: '#6b3d35',
    fur: (_p, w) => (Math.min(w.extras[0], w.extras[3]) < 0.004 || (w.head < 0.02 && w.h[2] > 0.225 && w.h[1] < 0.44) ? 0.05 : 2.6), size: 1.12,
  },
};

// --- Osos -------------------------------------------------------------------------------------------------
const bear: Build = {
  bulk: 1.12, leg: 1.12, paw: 1.08, hipY: 0.236, headS: 0.93,
  head: [0.186, 0.162, 0.168], low: [0.182, 0.118, 0.158], lowAt: [0, 0.432, 0.1],
  face: [{ at: [0, 0.42, 0.25], r: [0.07, 0.052, 0.074], k: 0.05 }, { at: [0, 0.392, 0.262], r: [0.042, 0.024, 0.046], k: 0.026 }],
  ear: { at: [0.122, 0.56, 0.06], lean: 0.7, yaw: 0.2, pitch: 0, len: 0.12, r0: 0.058, r1: 0, oval: true, flat: 0.5, rim: 0.017 },
  tail: [[[0, 0.262, -0.225], 0.038], [[0, 0.272, -0.242], 0.04]],
};
const bearFace = { nose: { y: 0.45, r: [0.026, 0.018, 0.015] as [number, number, number], color: '#31241f' }, lines: smile(0.406, 0.032, 0.011, 0.433), inner: PINK };
const bearEye = { x: 0.08, y: 0.49, r: 0.0235, iris: '#5b3823' };

const osos: Record<string, Variety> = {
  'oso-marron': { ...bearFace, build: { ...bear, extras: [{ bone: 'pecho', a: [0, 0.335, 0.0], b: [0, 0.325, -0.04], ra: 0.075, rb: 0.07, k: 0.06 }] }, base: '#8d5d3d', layers: [{ color: '#6b4430', soft: 0.06, at: any(socks(0.12), both((_p, w) => w.b[1] - 0.3, (_p, w) => w.head - 0.02)) }, { color: '#d9b48a', soft: 0.03, at: muzzlePatch(0.415, 0.074, 0.05) }], inner: '#c69078', eye: bearEye, fur: 1.55, size: 1.14 },
  'oso-polar': { ...bearFace, build: { ...bear, bulk: 1.15, headS: 0.9, headMove: [0, 0.02], head: [0.17, 0.152, 0.168], low: [0.164, 0.112, 0.158], face: [{ at: [0, 0.427, 0.262], r: [0.064, 0.05, 0.095], k: 0.055 }, { at: [0, 0.396, 0.28], r: [0.04, 0.024, 0.055], k: 0.026 }], ear: { ...bear.ear, at: [0.112, 0.56, 0.05], len: 0.092, r0: 0.045 } }, base: '#f6f2e7', layers: [{ color: '#e8dfca', soft: 0.06, at: any(bib, socks(0.07), both((_p, w) => 0.19 - w.b[1], (_p, w) => w.head - 0.02)) }], inner: '#d9b9ae', nose: { ...bearFace.nose, color: '#26211f' }, eye: bearEye, fur: 1.5, size: 1.18 },
  'oso-panda': {
    ...bearFace, build: { ...bear, head: [0.198, 0.168, 0.172], low: [0.204, 0.13, 0.166], bulk: 1.14 }, base: '#faf7f0',
    layers: [{ color: '#35323a', soft: 0.014, at: (p, w) => Math.max(onEars(p, w), Math.min(spot(Math.abs(w.h[0]), w.h[1], 0.087, 0.478, 0.036, 0.052, -0.55), w.h[2] - 0.08), Math.min(0.155 - p[1] + 0.012 * Math.sin(p[0] * 40), 0.045 - w.leg), Math.min(0.062 - Math.abs(w.b[2] - 0.055), w.head - 0.02)) }],
    inner: '#4a454c', eye: { ...bearEye, iris: '#6e4a34' }, fur: 1.4, size: 1.1,
  },
  'oso-panda-rojo': {
    ...bearFace,
    build: { ...bear, bulk: 0.96, leg: 0.95, paw: 1, hipY: 0.215, headS: 0.95, head: [0.188, 0.156, 0.16], low: [0.2, 0.112, 0.152], face: [{ at: [0, 0.425, 0.235], r: [0.05, 0.042, 0.062], k: 0.05 }, { at: [0.13, 0.445, 0.09], r: [0.085, 0.072, 0.08], k: 0.05 }], ear: { at: [0.13, 0.565, 0.06], lean: 0.62, yaw: 0.25, pitch: 0, len: 0.115, r0: 0.07, r1: 0.028, flat: 0.42, rim: 0.018 }, tail: [[[0, 0.245, -0.19], 0.04], [[0.012, 0.215, -0.28], 0.062], [[0.035, 0.225, -0.372], 0.07], [[0.055, 0.295, -0.44], 0.064], [[0.062, 0.385, -0.455], 0.036]] },
    base: '#b95a30',
    layers: [
      { color: '#e0a368', soft: 0.02, at: (_p, w) => Math.min(0.022 - w.tail, w.body - 0.002, Math.max(...[0.2, 0.42, 0.64, 0.86].map((t) => 0.018 - Math.abs(w.tailT - t) * 0.3))) },
      { color: '#3d2a28', soft: 0.03, at: (p, w) => Math.max(Math.min(0.13 - p[1], 0.05 - w.leg), Math.min(0.17 - w.b[1], w.head - 0.02, w.tail)) },
      { color: '#fdf3e4', soft: 0.014, at: (p, w) => { const [x, y, z] = w.h, ax = Math.abs(x); return Math.max(muzzlePatch(0.41, 0.062, 0.046)(p, w), Math.min(spot(ax, y, 0.066, 0.543, 0.026, 0.02, -0.3), z - 0.05), Math.min(spot(ax, y, 0.152, 0.44, 0.056, 0.048), z - 0.0), Math.min(onEars(p, w), 0.012 - w.inner * 0.6)); } },
    ],
    inner: '#5a3a34', eye: bearEye, nose: { ...bearFace.nose, r: [0.021, 0.015, 0.013] }, fur: (_p, w) => (w.tail < 0.02 ? 1.9 : 1.35), size: 0.95,
  },
};

export const VARIEDADES: Record<string, Variety> = { ...gatos, ...perros, ...conejos, ...zorros, ...vacas, ...osos };

