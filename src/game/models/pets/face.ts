// La cara «Dulce»: ojos, párpados y boca se dibujan en el propio material, sobre el pelaje. Así
// tienen bordes nítidos a cualquier distancia y no hay piezas pegadas. `coat.ts` incluye este código.
import * as THREE from 'three';

type V3 = [number, number, number];
/** Sitio de cada ojo en el modelo: lo calcula el escultor (`tools/arte/mascota.ts`). */
export type EyeAt = { at: V3; n: V3; r: number };
/** Boca, en el espacio de la cabeza: altura, base de la nariz, desde qué fondo se dibuja y media anchura. */
export type MouthAt = { y: number; top: number; z: number; w: number };

/** Sin cara (objetos con la misma textura), los ojos quedan lejos y la boca no aparece. */
const NOWHERE: EyeAt = { at: [0, -9, 0], n: [0, 0, 1], r: 0.01 };
const SILENT: MouthAt = { y: 0, top: 0, z: 99, w: 1 };

export function faceUniforms(eyes: EyeAt[] = [NOWHERE, NOWHERE], mouth: MouthAt = SILENT) {
  return {
    uEyeAt: { value: eyes.map((e) => new THREE.Vector3(...e.at)) },
    uEyeN: { value: eyes.map((e) => new THREE.Vector3(...e.n)) },
    uEyeR: { value: eyes[0].r },
    /** 0 abiertos, 1 cerrados. */
    uShut: { value: 0 },
    /** Cerrados de alegría: el arco va hacia arriba. */
    uJoy: { value: 0 },
    uGaze: { value: new THREE.Vector2() },
    uMouth: { value: new THREE.Vector4(mouth.y, mouth.top, mouth.z, mouth.w) },
  };
}

export const FACE_GLSL = /* glsl */ `
uniform vec3 uEyeAt[2]; uniform vec3 uEyeN[2]; uniform float uEyeR, uShut, uJoy;
uniform vec4 uMouth; uniform vec2 uGaze;
const vec3 INK = vec3(0.025, 0.011, 0.016);
const vec3 EYE = vec3(0.78, 0.88, 0.82); // media anchura, altura por arriba y por abajo, en radios
// Hendidura del ojo. Al cerrarse, el párpado baja hasta una curva; de alegría, sube el de abajo
float eyeSlit(vec2 e, float w, float low, float grow, float aa) {
  float k = sqrt(max(0.0, 1.0 - e.x * e.x / (w * w)));
  float b = -low * k;
  float t = mix(EYE.y * k, b * 0.72, uShut * (1.0 - uJoy));
  t = mix(t, EYE.y * k * 0.35, uShut * uJoy);
  b = mix(b, EYE.y * k * 0.35 - 0.02, uShut * uJoy);
  t += grow * smoothstep(0.0, 0.5, k) * (1.0 + 0.7 * uShut);
  return smoothstep(-aa, aa, t - e.y) * smoothstep(-aa, aa, e.y - b) * step(0.0001, k);
}
// rgb del ojo; a = cuánto cubre. "glint" sale aparte porque no recibe luz
vec4 drawEye(vec3 p, out float wet, out float glint) {
  wet = 0.0; glint = 0.0;
  vec4 o = vec4(0.0);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0;
    vec3 q = p - uEyeAt[i], n = uEyeN[i];
    vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), n)), u = cross(n, r);
    vec2 f = vec2(dot(q, r), dot(q, u)) / uEyeR;
    float aa = max(0.004, length(fwidth(f)) * 0.6);
    if (abs(dot(q, n)) > uEyeR * 1.3 || dot(f, f) > 1.6) continue;
    vec2 e = vec2(f.x * s, f.y);
    float eye = eyeSlit(e, EYE.x, EYE.z, 0.0, aa);
    float around = eyeSlit(e, EYE.x + 0.052, EYE.z + 0.03, 0.05 + 0.025 * smoothstep(-0.6, 0.9, e.x), aa);
    if (around < 0.01) continue;
    vec2 g = f - uGaze - vec2(-s * 0.05, 0.02);
    vec3 col = mix(vec3(0.195, 0.061, 0.03), vec3(0.018, 0.007, 0.01), smoothstep(-0.8, 0.5, g.y));
    col = mix(col, INK * 0.35, smoothstep(0.06 + aa, -0.06 - aa, (length(g / vec2(0.5, 0.56)) - 1.0) * 0.5));
    float k = sqrt(max(0.0, 1.0 - e.x * e.x / (EYE.x * EYE.x)));
    col *= mix(0.5, 1.0, smoothstep(0.0, 0.42, EYE.y * k - e.y)); // sombra del párpado
    o = vec4(mix(INK, col, eye), around);
    wet = eye;
    glint = eye * (1.0 - uShut) * max(smoothstep(aa, -aa, length(g - vec2(-0.243, 0.297)) - 0.2), 0.6 * smoothstep(aa, -aa, length(g - vec2(0.234, -0.27)) - 0.084));
  }
  return o;
}
// Trazo de la boca: baja de la nariz y se abre en dos curvas que suben hacia fuera
float drawMouth(vec3 p) {
  vec3 l = vec3(p.x, (p.y - 0.415) / 1.5 + 0.49, (p.z - 0.165) / 1.5 + 0.22);
  float aa = max(0.0004, fwidth(l.y) * 0.8);
  if (l.z < uMouth.z) return 0.0;
  float x = abs(l.x), w = uMouth.w, t = x / w;
  float dep = 0.0042, rise = 0.0052;
  float y = uMouth.x - dep * 4.0 * t * (1.0 - t) + rise * t * t;
  float sl = (-dep * 4.0 * (1.0 - 2.0 * t) + 2.0 * rise * t) / w;
  float a = length(vec2(abs(l.y - y) / sqrt(1.0 + sl * sl), max(0.0, x - w)));
  float b = length(vec2(x, max(0.0, max(uMouth.x - l.y, l.y - uMouth.y))));
  float th = 0.00115 * (1.0 - 0.45 * min(1.0, t * t));
  return smoothstep(aa, -aa, min(a - th, b - 0.001));
}`;
