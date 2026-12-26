// Acabado de las mascotas: mate, con grano fino, y colores planos de borde limpio. El color, las marcas y el
// rubor se calculan aquí: cambiarlos no reconstruye el modelo.
//
// Atributos de cada vértice, como distancia al borde (positiva dentro): `_zone` (tono claro, interior de las
// orejas, cuernos y alas) y `_mark` (manchas, rayas, antifaz y puntas). `_soft`: rubor y sombra de contacto.
import * as THREE from 'three';
import type { Look, Mark } from '../../../core/game/catalog/species';

const MARK_CHANNEL: Record<Mark, [number, number, number, number]> = { liso: [0, 0, 0, 0], manchas: [1, 0, 0, 0], rayas: [0, 1, 0, 0], antifaz: [0, 0, 1, 0], puntas: [0, 0, 0, 1] };

export type ClayUniforms = ReturnType<typeof clayUniforms>;
export const clayUniforms = () => ({
  uBase: { value: new THREE.Color() },
  uPale: { value: new THREE.Color() },
  uMarkColor: { value: new THREE.Color() },
  uPink: { value: new THREE.Color('#f0a994') },
  uTrim: { value: new THREE.Color('#ecb263') },
  uMark: { value: new THREE.Vector4() },
  /** 0: sin grano, para las que se ven de lejos. */
  uGrain: { value: 1 },
});
export function setClay(u: ClayUniforms, l: Look): void {
  u.uBase.value.set(l.color);
  u.uPale.value.set(l.color).lerp(new THREE.Color('#fff5e6'), 0.88);
  u.uMarkColor.value.set(l.markColor);
  u.uMark.value.set(...(MARK_CHANNEL[l.mark] ?? MARK_CHANNEL.liso));
}

export function clayMaterial(u: ClayUniforms): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 _zone, _mark, _soft; uniform vec4 uMark; varying vec4 vZone; varying vec2 vSoft; varying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n// Sin marca elegida, siempre fuera\nvZone = vec4(_zone.xyz, dot(_mark, uMark) - 1.0 + dot(uMark, vec4(1.0))); vSoft = _soft.xy; vRest = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uBase, uPale, uMarkColor, uPink, uTrim; uniform float uGrain; uniform mat3 normalMatrix;
varying vec4 vZone; varying vec2 vSoft; varying vec3 vRest;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float zone(float d) { float w = max(fwidth(d) * 0.8, 0.018); return smoothstep(-w, w, d); }`)
      .replace('#include <color_fragment>', `
// Translúcida (cuando tapa a otra): puntos salteados, para que no se vean las piezas de dentro
if (opacity < 0.99 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > opacity) discard;
// Lejos, cada grano mide menos de un píxel: se retira para que no parpadee
float fine = uGrain * (1.0 - smoothstep(0.002, 0.006, length(fwidth(vRest))));
vec3 q = vRest * 300.0;
float g0 = fine > 0.01 ? noise(q) : 0.5;
vec3 c = mix(uBase, uPale, zone(vZone.x));
c = mix(c, uMarkColor, zone(vZone.w));
c = mix(c, uPink, 0.86 * zone(vZone.y));
c = mix(c, uTrim, zone(vZone.z));
c = mix(c, uPink, 0.6 * smoothstep(0.0, 0.3, vSoft.x));
c *= 1.0 + (g0 - 0.5) * 0.12 * fine;
// Los huecos se oscurecen hacia un tono cálido, no hacia el gris
diffuseColor.rgb = c * mix(vec3(0.52, 0.40, 0.36), vec3(1.0), smoothstep(-0.05, 1.0, vSoft.y));
diffuseColor.a = 1.0;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (fine > 0.01) {
  vec3 slope = vec3(noise(q + vec3(0.35, 0.0, 0.0)), noise(q + vec3(0.0, 0.35, 0.0)), noise(q + vec3(0.0, 0.0, 0.35))) - g0;
  normal = normalize(normal - normalMatrix * slope * 0.4 * fine);
}`)
      // Borde suave, como el de una pieza mate
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0) * 0.16;
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'mate';
  return m;
}
