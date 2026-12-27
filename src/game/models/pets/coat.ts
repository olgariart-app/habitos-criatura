// Pelaje por capas: la misma malla se dibuja varias veces en una sola orden, cada una un poco más afuera y siguiendo
// la dirección del pelo; en cada capa solo quedan las puntas que llegan hasta ahí.
//
// Atributos de cada vértice (los calcula `tools/arte/esculpir.ts`): `_layer`, cuánto se entra en cada capa de color;
// `_fur`, hacia dónde cae el pelo y cuánto mide; `_soft`, interior de la oreja, sombra de contacto y rubor.
import * as THREE from 'three';

/** Colores y pelo de una variedad, tal como vienen en su archivo. */
export type Coat = { base: string; layers: [string, number][]; inner: string; curl: number; long: number };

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

export type CoatUniforms = ReturnType<typeof coatUniforms>;
export function coatUniforms(c: Coat) {
  const layer = (i: number) => new THREE.Color(c.layers[i]?.[0] ?? c.base);
  return {
    uHair: { value: hairVolume() },
    uBase: { value: new THREE.Color(c.base) },
    uColors: { value: [0, 1, 2, 3].map(layer) },
    uSoft: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => c.layers[i]?.[1] ?? 0.01)) },
    uInner: { value: new THREE.Color(c.inner) },
    uCurl: { value: c.curl },
    uLong: { value: c.long * 1.25 },
    uLayers: { value: 1 },
    uTime: { value: 0 },
  };
}

export function coatMaterial(u: CoatUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.92, metalness: 0, alphaToCoverage: true,
    // La cobertura no debe quedar escrita en el alfa del lienzo: aclararía el pelo al componer la página
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 _layer, _fur, _soft;
uniform float uTime, uLayers, uCurl, uLong;
varying float vH, vLen; varying vec3 vRest, vSoft; varying vec4 vLayer;`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat shell = float(gl_InstanceID) / max(1.0, uLayers - 1.0);\nobjectNormal = normalize(objectNormal + _fur.xyz * 0.3 * shell);')
      .replace('#include <begin_vertex>', `
vH = shell; vRest = position; vLayer = _layer * 0.06; vSoft = vec3((_soft.x - 0.5) * 0.02, _soft.yz);
vLen = max(0.0, _fur.w) * uLong;
// Mechones: grupos de pelo un poco más largos que sus vecinos
float tuft = 0.78 + 0.22 * sin(position.x * 170.0 + position.y * 120.0) * sin(position.z * 150.0 - position.y * 95.0);
float len = vLen * mix(1.0, tuft, step(0.006, vLen));
vec3 sway = vec3(sin(uTime * 1.3 + position.y * 14.0), 0.0, cos(uTime * 1.1 + position.x * 12.0)) * 0.05 * shell;
float lie = mix(0.55 + 0.75 * shell, 0.12, uCurl);
vec3 grow = normalize(normal * (1.0 - 0.35 * shell * (1.0 - uCurl)) + _fur.xyz * lie + sway + vec3(0.0, -0.16 * shell, 0.0));
vec3 transformed = position + grow * len * shell;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler3D;
uniform sampler3D uHair; uniform vec3 uBase, uColors[4], uInner; uniform vec4 uSoft; uniform float uCurl;
varying float vH, vLen; varying vec3 vRest, vSoft; varying vec4 vLayer;`)
      .replace('#include <color_fragment>', `
// Translúcida (cuando tapa a otra): puntos salteados, porque las capas no se pueden mezclar
if (opacity < 0.99 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > opacity) discard;
float dens = mix(mix(17.0, 11.5, smoothstep(0.007, 0.02, vLen)), 9.0, uCurl);
vec3 where = vRest;
if (uCurl > 0.0) where += uCurl * 0.006 * vec3(sin(vRest.y * 210.0 + vH * 5.0), sin(vRest.z * 190.0 + vH * 4.0), sin(vRest.x * 230.0 + vH * 5.0));
vec2 hair = texture(uHair, where * dens, -1.0).rg;
// Lejos, cada pelo mide menos de un píxel: se usa el tono medio para que no parpadee
float far = smoothstep(0.45, 1.6, length(fwidth(vRest)) * dens * 16.0);
vec2 wide = texture(uHair, vRest * 6.0).rg;
float cover = 1.0;
if (vH > 0.0) {
  float edge = hair.r + far * mix(0.16, 0.05, vH) - vH * 0.92;
  float soft = max(fwidth(edge), mix(0.02, 0.14, far));
  cover = clamp(edge / soft + 0.5, 0.0, 1.0);
  if (cover < 0.05) discard;
}
// Los bordes entre colores siguen los mechones: el pelo de un color cae sobre el otro
float ragged = ((wide.g - 0.5) * 0.9 + (hair.g - 0.5) * (1.0 - far) * 0.6) * min(vLen * 0.95, 0.011);
vec4 e = vLayer + ragged;
vec4 k = smoothstep(-uSoft - 0.0012, uSoft + 0.0012, e);
vec3 c = uBase;
for (int i = 0; i < 4; i++) c = mix(c, uColors[i], k[i]);
// Vetas amplias: ningún pelaje es de un solo tono
c *= 1.0 + (wide.g - 0.5) * 0.16 * smoothstep(0.002, 0.008, vLen);
float inner = smoothstep(-0.0015, 0.0015, vSoft.x);
c = mix(c, uInner, inner * 0.85);
c = mix(c, vec3(0.87, 0.4, 0.32), 0.42 * smoothstep(0.0, 0.7, vSoft.z));
// Punta más clara, tono propio de cada pelo y raíz en sombra
float furry = smoothstep(0.0012, 0.005, vLen);
c *= mix(1.0, mix(0.76, 1.13, mix(hair.g, 0.6, far * 0.8)), furry);
c = mix(c, c * 1.13 + 0.012, smoothstep(0.55, 1.0, vH) * (1.0 - far * 0.8));
float root = mix(1.0, mix(mix(0.6, 0.84, far), 1.0, pow(vH, 0.7)), smoothstep(0.002, 0.008, vLen));
// Los huecos se oscurecen hacia un tono cálido, no hacia el gris
diffuseColor.rgb = c * root * mix(vec3(0.5, 0.4, 0.37), vec3(1.0), smoothstep(-0.05, 1.0, vSoft.y));
diffuseColor.a = cover;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.55, roughnessFactor, smoothstep(0.0006, 0.003, vLen));')
      // Luz que se cuela por el borde del pelo
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0) * (0.1 + 0.2 * vH);
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pelaje-2';
  return m;
}

/** La misma geometría, lista para dibujarse por capas. El número se cambia con `instanceCount` y `uLayers`. */
export function layered(g: THREE.BufferGeometry): THREE.InstancedBufferGeometry {
  const out = new THREE.InstancedBufferGeometry();
  out.index = g.index;
  for (const [k, a] of Object.entries(g.attributes)) out.setAttribute(k, a);
  return out;
}

// --- Ojos -----------------------------------------------------------------------------------------------------
/** Ojo húmedo: pupila grande, iris con vetas más claro por abajo y reborde oscuro. Se aplica a una esfera de radio 1. */
export function eyeMaterial(iris: string, pupil: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.12, metalness: 0 });
  const u = { uIris: { value: new THREE.Color(iris) }, uPupil: { value: new THREE.Color(pupil) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uIris, uPupil; varying vec3 vEye;')
      .replace('#include <color_fragment>', `
float r = length(vEye.xy), a = atan(vEye.y, vEye.x);
float vein = 0.86 + 0.14 * sin(a * 23.0 + sin(a * 7.0) * 2.0);
vec3 iris = uIris * vein * mix(0.42, 1.25, smoothstep(0.55, -0.7, vEye.y));
vec3 c = mix(uPupil, iris, smoothstep(0.44, 0.56, r));
diffuseColor.rgb = mix(c, uPupil * 0.8, smoothstep(0.8, 0.92, r));`);
  };
  m.customProgramCacheKey = () => 'ojo';
  return m;
}
