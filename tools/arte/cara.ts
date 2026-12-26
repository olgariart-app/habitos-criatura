// La cara se dibuja en el propio material, sobre el pelaje: ojos, párpados y boca con bordes nítidos
// a cualquier distancia, sin piezas pegadas. Cambiar de cara es cambiar estos números.
import * as THREE from 'three';

export type Face = {
  /** Media anchura, altura por arriba y por abajo, e inclinación del ojo (en radios). */
  shape: [number, number, number, number];
  round: number; // 0,5 = elipse; más alto, más almendrado
  lid: number; // párpado en reposo: 0 abierto, 1 cerrado
  iris: number; // radio del iris; si llena el ojo, no se ve blanco
  pupil: [number, number];
  line: [number, number]; // contorno por arriba y por abajo
  glint: number;
  dark: boolean; // ojo oscuro en vez del color de la especie
  smile: number;
};

export const FACES: Record<string, Face> = {
  Dulce: { shape: [0.78, 0.88, 0.82, 0], round: 0.5, lid: 0, iris: 1.1, pupil: [0.5, 0.56], line: [0.07, 0.03], glint: 0.2, dark: true, smile: 1 },
  Despierta: { shape: [1.02, 0.92, 0.74, 0.16], round: 0.62, lid: 0.04, iris: 0.86, pupil: [0.42, 0.52], line: [0.15, 0.04], glint: 0.17, dark: false, smile: 1.35 },
  Serena: { shape: [0.92, 0.86, 0.6, -0.2], round: 0.5, lid: 0.16, iris: 0.8, pupil: [0.5, 0.54], line: [0.13, 0.03], glint: 0.16, dark: false, smile: 1.15 },
};

export type EyeAt = { at: [number, number, number]; n: [number, number, number]; r: number };
export type MouthAt = { y: number; top: number; z: number; w: number };

/** Sin cara (objetos con la misma textura), los ojos quedan lejos y el trazo de la boca no aparece. */
const NOWHERE: EyeAt = { at: [0, -9, 0], n: [0, 0, 1], r: 0.01 };
const SILENT: MouthAt = { y: 0, top: 0, z: 99, w: 1 };

export function faceUniforms(eyes: EyeAt[] = [NOWHERE, NOWHERE], mouth: MouthAt = SILENT) {
  return {
    uEyeAt: { value: eyes.map((e) => new THREE.Vector3(...e.at)) },
    uEyeN: { value: eyes.map((e) => new THREE.Vector3(...e.n)) },
    uEyeR: { value: eyes[0].r },
    uShape: { value: new THREE.Vector4(1, 1, 1, 0) },
    uRound: { value: 0.5 },
    uLid: { value: 0 },
    uBlink: { value: 0 },
    uGaze: { value: new THREE.Vector2() },
    uIris: { value: 1 },
    uPupil: { value: new THREE.Vector2() },
    uLine: { value: new THREE.Vector2() },
    uGlint: { value: 0.2 },
    uIrisTop: { value: new THREE.Color() },
    uIrisLow: { value: new THREE.Color() },
    uInk: { value: new THREE.Color('#2c1b22') },
    uMouth: { value: new THREE.Vector4(mouth.y, mouth.top, mouth.z, mouth.w) },
    uSmile: { value: 1 },
  };
}

export function setFace(u: ReturnType<typeof faceUniforms>, f: Face, iris: [string, string]) {
  u.uShape.value.set(...f.shape);
  u.uRound.value = f.round;
  u.uLid.value = f.lid;
  u.uIris.value = f.iris;
  u.uPupil.value.set(...f.pupil);
  u.uLine.value.set(...f.line);
  u.uGlint.value = f.glint;
  u.uIrisTop.value.set(f.dark ? '#24141a' : iris[0]);
  u.uIrisLow.value.set(f.dark ? '#7a4630' : iris[1]);
  u.uSmile.value = f.smile;
}

export const FACE_GLSL = `
uniform vec3 uEyeAt[2]; uniform vec3 uEyeN[2]; uniform float uEyeR, uRound, uLid, uBlink, uIris, uGlint, uSmile;
uniform vec4 uShape, uMouth; uniform vec2 uGaze, uPupil, uLine; uniform vec3 uIrisTop, uIrisLow, uInk;
// Interior de la hendidura del ojo; "close" baja el párpado de arriba hasta una curva cerrada
float eyeSlit(vec2 e, float w, float up, float low, float close, float grow, float aa) {
  float k = max(0.0, 1.0 - pow(abs(e.x) / w, 2.0));
  float b = -low * pow(k, 0.5);
  float t = mix(up * pow(k, uRound), b * 0.72, close) + grow * smoothstep(0.0, 0.25, k);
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
    if (abs(dot(q, n)) > uEyeR * 1.3) continue;
    vec2 f = vec2(dot(q, r), dot(q, u)) / uEyeR;
    float aa = max(0.004, length(fwidth(f)) * 0.6);
    vec2 e = vec2(f.x * s, f.y);
    float c = cos(uShape.w), d = sin(uShape.w);
    e = vec2(c * e.x + d * e.y, c * e.y - d * e.x);
    float close = 1.0 - (1.0 - uLid) * (1.0 - uBlink);
    float eye = eyeSlit(e, uShape.x, uShape.y, uShape.z, close, 0.0, aa);
    float out_ = eyeSlit(e, uShape.x + uLine.x * 0.75, uShape.y, uShape.z + uLine.y, close, uLine.x * (0.75 + 0.35 * smoothstep(-0.6, 0.9, e.x)), aa);
    if (out_ < 0.01) continue;
    vec2 g = f - uGaze - vec2(-s * 0.05, 0.02);
    float ri = length(g);
    vec3 white = vec3(0.93, 0.89, 0.84);
    vec3 iris = mix(uIrisLow, uIrisTop, smoothstep(-0.75 * uIris, 0.45 * uIris, g.y));
    iris *= mix(1.0, 0.5, smoothstep(uIris * 0.8, uIris, ri));
    vec3 col = mix(white, iris, smoothstep(aa, -aa, ri - uIris));
    float pup = length(g / uPupil);
    col = mix(col, uInk * 0.35, smoothstep(0.06 + aa, -0.06 - aa, (pup - 1.0) * uPupil.x));
    // Sombra del párpado sobre el ojo
    float k = max(0.0, 1.0 - pow(abs(e.x) / uShape.x, 2.0));
    float top = mix(uShape.y * pow(k, uRound), -uShape.z * pow(k, 0.5) * 0.72, close);
    col *= mix(0.5, 1.0, smoothstep(0.0, 0.42, top - e.y));
    o = vec4(mix(uInk, col, eye), out_);
    wet = eye;
    glint = eye * max(smoothstep(aa, -aa, length(g - vec2(-0.27, 0.33) * min(uIris, 0.9)) - uGlint), 0.6 * smoothstep(aa, -aa, length(g - vec2(0.26, -0.3) * min(uIris, 0.9)) - uGlint * 0.42));
  }
  return o;
}
// Trazo de la boca: baja de la nariz y se abre en dos curvas que suben hacia fuera
float drawMouth(vec3 p) {
  vec3 l = vec3(p.x, (p.y - 0.415) / 1.5 + 0.49, (p.z - 0.165) / 1.5 + 0.22);
  if (l.z < uMouth.z) return 0.0;
  float x = abs(l.x), w = uMouth.w, t = x / w;
  float dep = 0.0042, rise = 0.0052 * uSmile;
  float y = uMouth.x - dep * 4.0 * t * (1.0 - t) + rise * t * t;
  float sl = (-dep * 4.0 * (1.0 - 2.0 * t) + 2.0 * rise * t) / w;
  float a = abs(l.y - y) / sqrt(1.0 + sl * sl);
  a = length(vec2(a, max(0.0, x - w)));
  float b = length(vec2(x, max(0.0, max(uMouth.x - l.y, l.y - uMouth.y))));
  float th = 0.00115 * (1.0 - 0.45 * min(1.0, t * t));
  float aa = max(0.0004, fwidth(l.y) * 0.8);
  return smoothstep(aa, -aa, min(a - th, b - 0.001));
}`;
