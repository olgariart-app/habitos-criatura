// Pelo por capas: la misma malla se dibuja N veces en una sola orden, cada una un poco más
// afuera y siguiendo la dirección del pelo; en cada capa solo quedan las puntas que llegan.
import * as THREE from 'three';
import { FACE_GLSL, faceUniforms, type EyeAt, type MouthAt } from './cara';

let hairs: THREE.Data3DTexture | null = null;
/** Volumen repetible con un pelo por celda: R = altura donde termina, G = tono de ese pelo. */
function hairVolume(): THREE.Data3DTexture {
  if (hairs) return hairs;
  const N = 64, C = 16, W = N / C;
  let s = 11;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cell = Array.from({ length: C ** 3 }, () => [R(), R(), R(), 0.45 + 0.55 * R(), R()]);
  const data = new Uint8Array(N ** 3 * 2);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let best = 0, tone = 0;
    const cx = Math.floor(x / W), cy = Math.floor(y / W), cz = Math.floor(z / W);
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const c = cell[((cx + i + C) % C) + C * (((cy + j + C) % C) + C * ((cz + k + C) % C))];
      const d = Math.hypot(x / W - cx - i - c[0], y / W - cy - j - c[1], z / W - cz - k - c[2]);
      const v = c[3] * Math.max(0, 1 - (d / 0.86) ** 1.8);
      if (v > best) { best = v; tone = c[4]; }
    }
    data.set([best * 255, tone * 255], (x + N * (y + N * z)) * 2);
  }
  hairs = new THREE.Data3DTexture(data, N, N, N);
  hairs.format = THREE.RGFormat;
  hairs.wrapS = hairs.wrapT = hairs.wrapR = THREE.RepeatWrapping;
  hairs.magFilter = THREE.LinearFilter;
  hairs.minFilter = THREE.LinearMipmapLinearFilter;
  hairs.generateMipmaps = true;
  hairs.needsUpdate = true;
  return hairs;
}

export type Coat = { base: string; cream: string; dark: string };
export const LAYERS = 12;

export function coatUniforms(c: Coat, eyes?: EyeAt[], mouth?: MouthAt) {
  return {
    ...faceUniforms(eyes, mouth),
    uHair: { value: hairVolume() },
    uBase: { value: new THREE.Color(c.base) },
    uCream: { value: new THREE.Color(c.cream) },
    uDark: { value: new THREE.Color(c.dark) },
    uTime: { value: 0 },
  };
}

export function coatMaterial(u: ReturnType<typeof coatUniforms>): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, alphaToCoverage: true,
    // La cobertura no debe quedar escrita en el alfa del lienzo: aclararía el pelo al componer la página
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec3 _comb; attribute vec4 _fur; attribute float layer;
uniform float uTime;
varying float vH; varying vec3 vRest; varying vec4 vFur;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + _comb * 0.35 * layer);')
      .replace('#include <begin_vertex>', `
vH = layer; vFur = _fur; vRest = position;
float tuft = 0.8 + 0.2 * sin(position.x * 190.0 + position.y * 130.0) * sin(position.z * 170.0 - position.y * 90.0);
float len = _fur.x * mix(1.0, tuft, step(0.01, _fur.x));
vec3 sway = vec3(sin(uTime * 1.3 + position.y * 14.0), 0.0, cos(uTime * 1.1 + position.x * 12.0)) * 0.05 * layer;
vec3 grow = normalize(normal * (1.0 - 0.35 * layer) + _comb * (0.55 + 0.75 * layer) + sway + vec3(0.0, -0.18 * layer, 0.0));
vec3 transformed = position + grow * len * layer;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler3D;
uniform sampler3D uHair; uniform vec3 uBase, uCream, uDark;
varying float vH; varying vec3 vRest; varying vec4 vFur;
${FACE_GLSL}`)
      .replace('#include <color_fragment>', `
float wet, glint;
vec4 eye = drawEye(vRest, wet, glint);
if (vH > 0.0 && eye.a > 0.5) discard; // sobre el ojo no crece pelo
float dens = mix(26.0, 17.0, smoothstep(0.007, 0.016, vFur.x));
vec2 hair = texture(uHair, vRest * dens, -1.0).rg;
// Lejos, cada pelo mide menos de un píxel: se usa el tono medio para que no parpadee
float far = smoothstep(0.45, 1.6, length(fwidth(vRest)) * dens * 16.0);
vec2 wide = texture(uHair, vRest * 7.0).rg;
float cover = 1.0;
if (vH > 0.0) {
  float edge = hair.r + far * mix(0.16, 0.05, vH) - vH * 0.92;
  float soft = max(fwidth(edge), mix(0.02, 0.14, far));
  cover = clamp(edge / soft + 0.5, 0.0, 1.0);
  if (cover < 0.05) discard;
}
float patchy = (wide.g - 0.5) * 0.22;
float skin = max(0.0, vFur.y - 1.0);
vec3 c = mix(uBase, uCream, smoothstep(0.25, 0.75, min(vFur.y, 1.0) + patchy));
c = mix(c, vec3(0.8, 0.42, 0.36), smoothstep(0.0, 1.0, skin) * 0.72);
c = mix(c, uDark, clamp(vFur.z + patchy * 0.5 * step(0.05, vFur.z) * smoothstep(0.012, 0.03, vFur.x), 0.0, 1.0));
// Punta más clara, tono propio de cada pelo y raíz en sombra
c *= mix(0.8, 1.12, mix(hair.g, 0.55, far));
c = mix(c, c * 1.14 + 0.01, smoothstep(0.55, 1.0, vH) * (1.0 - vFur.z) * (1.0 - far * 0.8));
float root = mix(1.0, mix(mix(0.7, 0.9, far), 1.0, pow(vH, 0.7)), smoothstep(0.002, 0.008, vFur.x));
diffuseColor.rgb = mix(c * root, uInk, 0.88 * drawMouth(vRest)) * mix(0.5, 1.0, vFur.w);
if (vH == 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, eye.rgb, eye.a);
diffuseColor.a = cover;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.28, wet);')
      // Luz que se cuela por el borde del pelo
      .replace('#include <opaque_fragment>', `float rim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
outgoingLight += diffuseColor.rgb * rim * 0.22 * vH;
outgoingLight = mix(outgoingLight, vec3(1.0, 0.97, 0.92), glint);
#include <opaque_fragment>`);
  };
  return m;
}

/** Añade las capas a una malla con esqueleto. */
export function withLayers(g: THREE.BufferGeometry, layers: number): THREE.InstancedBufferGeometry {
  const out = new THREE.InstancedBufferGeometry();
  out.index = g.index;
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a);
  out.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: layers }, (_, i) => i / (layers - 1)), 1));
  out.instanceCount = layers;
  return out;
}
