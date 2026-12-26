// Mascota de la prueba lista para la escena: acabado mate con grano fino y zonas de color de borde limpio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Id } from './formas';

export type Colors = { base: string; pale: string; mark: string; dark: string; nose: string };
export const COLORS: Record<Id, Colors> = {
  gato: { base: '#9aa3b8', pale: '#f6ecdd', mark: '#6f7a94', dark: '#4b3a35', nose: '#c98279' },
  perro: { base: '#deac70', pale: '#fbefdb', mark: '#a06a45', dark: '#4b3a35', nose: '#5b3d32' },
  conejo: { base: '#d9bfa6', pale: '#fcf3e6', mark: '#a58870', dark: '#4b3a35', nose: '#cf8b80' },
  zorro: { base: '#d0713c', pale: '#fbecd6', mark: '#a65a30', dark: '#5f4036', nose: '#4b332c' },
};
type Extras = { eyes: { at: number[]; n: number[]; r: number[] }[]; nose: { at: number[]; n: number[]; r: number[] }; lines: { r: number; pts: number[][] }[] };
const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

const GRAIN = `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float grain(vec3 p) { return noise(p * 230.0) * 0.6 + noise(p * 520.0) * 0.4; }`;

export function clay(c: Colors) {
  const u = { uBase: { value: new THREE.Color(c.base) }, uPale: { value: new THREE.Color(c.pale) }, uMarkC: { value: new THREE.Color(c.mark) }, uDark: { value: new THREE.Color(c.dark) }, uPink: { value: new THREE.Color('#f0a994') } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.78, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#fff1e2') });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 _zone, _soft; varying vec4 vZone; varying vec2 vSoft; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = _zone; vSoft = _soft.xy; vRest = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uBase, uPale, uMarkC, uDark, uPink; varying vec4 vZone; varying vec2 vSoft; varying vec3 vRest; uniform mat3 normalMatrix;${GRAIN}
float zone(float d) { float w = max(fwidth(d) * 0.8, 0.018); return smoothstep(-w, w, d); }`)
      .replace('#include <color_fragment>', `
float g = grain(vRest), fine = 1.0 - smoothstep(0.002, 0.007, length(fwidth(vRest)));
vec3 c = mix(uBase, uPale, zone(vZone.x));
c = mix(c, uMarkC, zone(vZone.y));
c = mix(c, mix(uPink, uPale, 0.25), zone(vZone.z));
c = mix(c, uDark, zone(vZone.w));
c = mix(c, uPink, 0.62 * smoothstep(0.0, 0.3, vSoft.x));
c *= 1.0 + (g - 0.5) * 0.13 * fine;
// Los huecos se oscurecen hacia un tono cálido, no hacia el gris
diffuseColor.rgb = c * mix(vec3(0.52, 0.40, 0.36), vec3(1.0), smoothstep(-0.05, 1.0, vSoft.y));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
// Relieve del grano: pendiente del ruido en la propia pieza, pasada a la vista
vec3 q = vRest * 300.0; float g0 = noise(q);
vec3 slope = vec3(noise(q + vec3(0.35, 0.0, 0.0)), noise(q + vec3(0.0, 0.35, 0.0)), noise(q + vec3(0.0, 0.0, 0.35))) - g0;
normal = normalize(normal - normalMatrix * slope * 0.42 * fine);`);
  };
  return { m, u };
}
export async function piece(url: string, id: Id, colors = COLORS[id]) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const body = g.scene.getObjectByName('cuerpo') as THREE.Mesh;
  const x = body.userData as Extras;
  const { m, u } = clay(colors);
  body.material = m;
  body.castShadow = body.receiveShadow = true;
  const root = new THREE.Group();
  root.add(g.scene);
  const ball = new THREE.SphereGeometry(1, 40, 28);
  const put = (at: number[], n: number[], r: number[], mat: THREE.Material, out = 0) => {
    const o = new THREE.Mesh(ball, mat);
    o.position.copy(v3(at)).addScaledVector(v3(n), out);
    o.lookAt(o.position.clone().add(v3(n)));
    o.scale.set(r[0], r[1], r[2]);
    root.add(o);
    return o;
  };
  const eye = new THREE.MeshPhysicalMaterial({ color: '#2b1a17', roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15 });
  const shine = new THREE.MeshBasicMaterial({ color: '#fffaf2' });
  const eyes: THREE.Object3D[] = [];
  for (const e of x.eyes) {
    const flat = [e.n[0] * 0.75, e.n[1] * 0.4, e.n[2]];
    const o = put(e.at, flat, [e.r[0], e.r[1], 0.011], eye, -0.002);
    eyes.push(o);
    const s = new THREE.Mesh(ball, shine);
    s.position.set(0.32, 0.42, 0.82);
    s.position.x *= -1;
    s.scale.set(0.24, 0.19, 0.12);
    o.add(s);
  }
  const noseMat = new THREE.MeshPhysicalMaterial({ color: colors.nose, roughness: 0.5 });
  put(x.nose.at, x.nose.n, x.nose.r, noseMat, x.nose.r[2] * 0.25).castShadow = true;
  const ink = new THREE.MeshStandardMaterial({ color: '#4b2f29', roughness: 0.7 });
  for (const l of x.lines) {
    const c = new THREE.CatmullRomCurve3(l.pts.map(v3));
    root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 48, l.r, 8), ink));
    for (const p of [l.pts[0], l.pts.at(-1)!]) put(p, [0, 0, 1], [l.r, l.r, l.r], ink);
  }
  const setColors = (n: Colors) => {
    u.uBase.value.set(n.base); u.uPale.value.set(n.pale); u.uMarkC.value.set(n.mark); u.uDark.value.set(n.dark);
    noseMat.color.set(n.nose);
  };
  const open = eyes.map((e) => e.scale.y);
  /** Respira y parpadea; en la prueba todavía no camina. */
  const live = (t: number) => {
    const breath = Math.sin(t * 1.9) * 0.006;
    root.scale.set(1 - breath * 0.5, 1 + breath, 1 - breath * 0.5);
    const b = t % 4.3;
    const shut = b < 0.18 ? Math.sin((b / 0.18) * Math.PI) : 0;
    eyes.forEach((e, i) => (e.scale.y = open[i] * (1 - 0.88 * shut)));
  };
  return { root, setColors, live };
}
