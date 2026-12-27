// De qué parece hecho cada objeto. Un único material con cuatro dibujos en una textura pequeña
// (nube, veta, tejido y punto) que cada pieza usa a su manera: color, relieve y brillo.
// No necesita coordenadas de textura: el dibujo se proyecta por los tres lados de la pieza.
import * as THREE from 'three';

type Look = { map: 0 | 1 | 2 | 3; /** Repeticiones por metro. */ scale: number; contrast: number; /** Relieve, en metros. */ bump: number; rough: number; /** Brillo de pelusa en los bordes. */ sheen: number; metal?: number };
export const FINISHES = {
  liso: { map: 0, scale: 2.4, contrast: 0.12, bump: 0.002, rough: 0.68, sheen: 0 },
  madera: { map: 1, scale: 1.5, contrast: 0.55, bump: 0.0025, rough: 0.62, sheen: 0 },
  tela: { map: 2, scale: 3.4, contrast: 0.3, bump: 0.0035, rough: 0.95, sheen: 0.35 },
  punto: { map: 3, scale: 4.2, contrast: 0.5, bump: 0.009, rough: 0.96, sheen: 0.4 },
  felpa: { map: 0, scale: 13, contrast: 0.4, bump: 0.008, rough: 1, sheen: 0.55 },
  ceramica: { map: 0, scale: 5, contrast: 0.12, bump: 0.0006, rough: 0.28, sheen: 0 },
  barro: { map: 0, scale: 8, contrast: 0.26, bump: 0.002, rough: 0.86, sheen: 0 },
  hoja: { map: 0, scale: 6, contrast: 0.34, bump: 0.002, rough: 0.5, sheen: 0.12 },
  tierra: { map: 0, scale: 16, contrast: 0.9, bump: 0.012, rough: 1, sheen: 0 },
  miga: { map: 0, scale: 14, contrast: 0.5, bump: 0.005, rough: 0.88, sheen: 0 },
  jugoso: { map: 0, scale: 11, contrast: 0.3, bump: 0.0025, rough: 0.36, sheen: 0.1 },
  salsa: { map: 0, scale: 7, contrast: 0.28, bump: 0.0025, rough: 0.16, sheen: 0 },
  cuero: { map: 0, scale: 18, contrast: 0.22, bump: 0.003, rough: 0.55, sheen: 0.08 },
  metal: { map: 0, scale: 3, contrast: 0.08, bump: 0.0004, rough: 0.3, sheen: 0, metal: 0.75 },
  papel: { map: 0, scale: 9, contrast: 0.1, bump: 0.001, rough: 0.9, sheen: 0 },
} satisfies Record<string, Look>;
export type Finish = keyof typeof FINISHES;
const names = Object.keys(FINISHES) as Finish[];
export const FINISH_INDEX = Object.fromEntries(names.map((n, i) => [n, i])) as Record<Finish, number>;
const looks = names.map((n): Look => FINISHES[n]);

const SIZE = 256;
/** Ruido que encaja consigo mismo al repetirse. */
function lattice(fx: number, fy: number, seed: number) {
  const v = new Float32Array(fx * fy);
  let s = seed;
  for (let i = 0; i < v.length; i++) v[i] = (s = (s * 16807) % 2147483647) / 2147483647;
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const [a, b] = [x * fx, y * fy];
    const [i, j] = [Math.floor(a), Math.floor(b)];
    const [u, w] = [ease(a - i), ease(b - j)];
    const at = (p: number, q: number) => v[(((q % fy) + fy) % fy) * fx + (((p % fx) + fx) % fx)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w;
  };
}
let texture: THREE.DataTexture | null = null;
function patterns(): THREE.DataTexture {
  if (texture) return texture;
  const cloud = [6, 13, 29, 61].map((f, i) => lattice(f, f, 11 + i * 97));
  const vein = [lattice(2, 9, 5), lattice(3, 31, 77), lattice(5, 83, 191), lattice(2, 3, 31)];
  const thread = lattice(64, 64, 401);
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let py = 0; py < SIZE; py++)
    for (let px = 0; px < SIZE; px++) {
      const [x, y] = [px / SIZE, py / SIZE];
      const c = cloud[0](x, y) * 0.34 + cloud[1](x, y) * 0.28 + cloud[2](x, y) * 0.22 + cloud[3](x, y) * 0.16;
      // Veta: líneas finas a lo largo, con ondas anchas.
      const wave = vein[3](x, y) * 0.16;
      const rings = 0.5 + 0.5 * Math.sin((y + wave) * Math.PI * 2 * 7);
      const w = 0.3 * vein[0](x, y) + 0.26 * vein[1](x, y) + 0.22 * vein[2](x, y) + 0.22 * rings ** 0.6;
      // Tejido: hilos que pasan por encima y por debajo.
      const [tx, ty] = [x * 32, y * 32];
      const over = (Math.floor(tx) + Math.floor(ty)) % 2 === 0;
      const [fx, fy] = [tx % 1, ty % 1];
      const t = (over ? Math.sin(Math.PI * fy) ** 0.7 * (0.72 + 0.28 * Math.sin(Math.PI * fx)) : Math.sin(Math.PI * fx) ** 0.7 * (0.72 + 0.28 * Math.sin(Math.PI * fy))) * (0.8 + 0.2 * thread(x, y));
      // Punto: columnas de uves.
      const [kx, ky] = [x * 12, y * 14];
      const side = Math.abs((kx % 1) - 0.5) * 2;
      const slant = (((ky - side * 0.85) % 1) + 1) % 1;
      const k = Math.sin(Math.PI * slant) ** 0.6 * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, side * 1.02))) ** 0.5) * (0.88 + 0.12 * thread(x, y));
      data.set([c, w, t, k].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)), (py * SIZE + px) * 4);
    }
  texture = new THREE.DataTexture(data, SIZE, SIZE);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Añade los acabados a un material para mallas hechas con `merge`. */
export function finished(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  m.onBeforeCompile = (s) => {
    s.uniforms.uPatterns = { value: patterns() };
    s.uniforms.uLook = { value: looks.map((l) => new THREE.Vector4(l.map, l.scale, l.contrast, l.bump)) };
    s.uniforms.uTouch = { value: looks.map((l) => new THREE.Vector3(l.rough, l.sheen, l.metal ?? 0)) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 grain; attribute vec3 grainNormal; attribute float kind;
uniform vec4 uLook[${looks.length}]; uniform vec3 uTouch[${looks.length}];
varying vec3 vGrain; varying vec3 vGrainN; flat varying vec4 vLook; flat varying vec3 vTouch;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
int k = int(kind + 0.5); vLook = uLook[k]; vTouch = uTouch[k]; vGrain = grain * vLook.y; vGrainN = grainNormal;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uPatterns;
varying vec3 vGrain; varying vec3 vGrainN; flat varying vec4 vLook; flat varying vec3 vTouch;
float surfaceHeight;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 w = pow(abs(normalize(vGrainN)), vec3(4.0)); w /= w.x + w.y + w.z;
  vec4 t = texture2D(uPatterns, vGrain.xy) * w.z + texture2D(uPatterns, vGrain.xz) * w.y + texture2D(uPatterns, vGrain.zy) * w.x;
  surfaceHeight = vLook.x < 0.5 ? t.r : vLook.x < 1.5 ? t.g : vLook.x < 2.5 ? t.b : t.a;
  diffuseColor.rgb *= 1.0 + (surfaceHeight - 0.55) * vLook.z + (t.r - 0.5) * 0.1;
}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vTouch.x - (surfaceHeight - 0.5) * 0.2, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vTouch.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
  vec2 dh = vec2(dFdx(surfaceHeight), dFdy(surfaceHeight)) * vLook.w;
  vec3 r1 = cross(py, normal), r2 = cross(normal, px);
  float det = dot(px, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  diffuseColor.rgb *= 1.0 + vTouch.y * edge * edge * edge;
}`);
  };
  m.customProgramCacheKey = () => 'acabados';
  return m;
}
