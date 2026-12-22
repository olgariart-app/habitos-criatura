// Material de las mascotas: mate, con el color y las marcas calculados en la tarjeta gráfica.
// Cambiar de color o de marcas no reconstruye el modelo ni necesita texturas.
//
// Atributos de cada vértice: `color` (piezas de color fijo: ojos, hocico…), `fur` (1 = lleva el
// color de la mascota), `zone` (1 cuerpo, 2 cabeza, 3 extremidades) y `tip` (0 base → 1 punta).
import * as THREE from 'three';
import type { Look, Mark } from '../../core/game/catalog/species';

const PATTERN: Record<Mark, number> = { liso: 0, manchas: 1, rayas: 2, antifaz: 3, puntas: 4 };

export type FurMaterial = THREE.MeshStandardMaterial & { setLook(l: Look): void };

export function furMaterial(look: Look): FurMaterial {
  const uniforms = { uFur: { value: new THREE.Color() }, uSoft: { value: new THREE.Color() }, uMarkColor: { value: new THREE.Color() }, uPattern: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }) as FurMaterial;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float fur;\nattribute float zone;\nattribute float tip;\nvarying float vFur;\nvarying float vZone;\nvarying float vTip;\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = fur; vZone = zone; vTip = tip; vAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
uniform vec3 uFur, uSoft, uMarkColor;
uniform int uPattern;
varying float vFur, vZone, vTip;
varying vec3 vAt;
float edge(float d) { float w = max(fwidth(d), 0.001); return 1.0 - smoothstep(-w, w, d); }
float spot(vec3 c, float r) { return edge(distance(vAt, c) - r); }
vec3 petColor() {
  bool body = vZone < 1.5, head = vZone > 1.5 && vZone < 2.5, limb = vZone > 2.5;
  vec3 c = uFur;
  if (uPattern == 1) {
    float k = 0.0;
    if (body) k = max(max(spot(vec3(0.24, 0.16, 0.06), 0.15), spot(vec3(-0.2, 0.2, -0.14), 0.17)), max(spot(vec3(0.16, 0.12, -0.28), 0.12), spot(vec3(-0.3, 0.0, 0.1), 0.1)));
    if (head) k = max(spot(vec3(0.17, 0.2, 0.2), 0.16), spot(vec3(-0.24, 0.16, -0.14), 0.15));
    c = mix(c, uMarkColor, k);
  } else if (uPattern == 2) {
    float up = smoothstep(-0.02, 0.0, vAt.y - (body ? 0.05 : 0.14));
    float s = edge(0.35 - sin(body ? vAt.z * 30.0 : vAt.z * 26.0 + 1.2));
    if (!limb) c = mix(c, uMarkColor, s * up * (head ? step(abs(vAt.x), 0.17) : 1.0));
    else c = mix(c, uMarkColor, edge(0.3 - sin(vTip * 17.0)) * step(0.35, vTip));
  } else if (uPattern == 3) {
    if (head) { vec2 q = (vec2(abs(vAt.x), vAt.y) - vec2(0.135, 0.015)) / vec2(0.135, 0.115); c = mix(c, uMarkColor, edge((length(q) - 1.0) * 0.12) * step(0.0, vAt.z)); }
  } else if (uPattern == 4) {
    if (limb) c = mix(c, uMarkColor, edge(0.58 - vTip));
  }
  // Vientre y hocico más claros
  if (body) { vec2 q = vec2(vAt.x / 0.19, (vAt.y + 0.1) / 0.2); c = mix(c, uSoft, edge((length(q) - 1.0) * 0.18) * step(0.0, vAt.z)); }
  if (head) { vec2 q = vec2(vAt.x / 0.135, (vAt.y + 0.1) / 0.085); c = mix(c, uSoft, edge((length(q) - 1.0) * 0.1) * step(0.05, vAt.z)); }
  return c;
}`,
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vColor.rgb, petColor(), step(0.5, vFur));');
  };
  m.customProgramCacheKey = () => 'mascota';
  m.setLook = (l) => {
    uniforms.uFur.value.set(l.color);
    uniforms.uSoft.value.set(l.color).lerp(new THREE.Color('#fffaf2'), 0.62);
    uniforms.uMarkColor.value.set(l.markColor);
    uniforms.uPattern.value = PATTERN[l.mark] ?? 0;
  };
  m.setLook(look);
  return m;
}
