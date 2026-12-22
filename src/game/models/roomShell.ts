// La habitación: suelo, paredes con el hueco de la ventana, techo, zócalos y lo que se ve fuera.
// La cámara está dentro, así que las paredes laterales y el suelo siguen hasta detrás de ella.
import * as THREE from 'three';
import { ROOM, type RoomStyle } from '../../core/game/room';
import { box, solid, type Part } from './build';
import { EXTERIORS, FLOORS, surfaceMap, WALLS } from './textures';

const H = ROOM.height;
const HALF = ROOM.size / 2;
const FRONT = 5.4; // por delante de la cámara no hace falta más
const WHITE = '#f7f4ee';

type Opening = { w: number; h: number; y: number; round?: 'arco' | 'circulo'; bars: { v: number[]; h: number[] } };
export const WINDOWS: Record<string, Opening> = {
  'ventana-cuadrada': { w: 1.7, h: 1.45, y: 1.55, bars: { v: [0], h: [0] } },
  'ventana-arco': { w: 1.5, h: 1.95, y: 1.6, round: 'arco', bars: { v: [0], h: [-0.15] } },
  'ventana-panoramica': { w: 3.9, h: 2.05, y: 1.6, bars: { v: [-0.65, 0.65], h: [] } },
  'ventana-redonda': { w: 1.8, h: 1.8, y: 1.6, round: 'circulo', bars: { v: [], h: [] } },
};

function outline<T extends THREE.Path>(path: T, o: Opening, grow: number): T {
  const w = o.w / 2 + grow;
  const h = o.h / 2 + grow;
  if (o.round === 'circulo') path.absarc(0, o.y, w, 0, Math.PI * 2, false);
  else if (o.round === 'arco') {
    path.moveTo(-w, o.y - h);
    path.lineTo(w, o.y - h);
    path.lineTo(w, o.y + h - w);
    path.absarc(0, o.y + h - w, w, 0, Math.PI, false);
    path.lineTo(-w, o.y - h);
  } else {
    path.moveTo(-w, o.y - h);
    path.lineTo(w, o.y - h);
    path.lineTo(w, o.y + h);
    path.lineTo(-w, o.y + h);
    path.lineTo(-w, o.y - h);
  }
  return path;
}

/** Plano con las coordenadas de textura en metros. */
function wallPlane(w: number, h: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return g;
}

export type RoomShell = { group: THREE.Group; opening: Opening; setElevated(on: boolean): void; setDaylight(k: number): void; dispose(): void };

export function roomShell(style: RoomStyle): RoomShell {
  const group = new THREE.Group();
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, at: [number, number, number], rotY = 0, rotX = 0) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.position.set(...at);
    m.rotation.set(rotX, rotY, 0);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // Suelo
  const f = FLOORS[style.suelo] ?? FLOORS['suelo-claro'];
  const floorMap = surfaceMap(f);
  if (floorMap) keep(floorMap);
  const depth = FRONT + HALF;
  add(wallPlane(ROOM.size, depth), keep(new THREE.MeshStandardMaterial({ color: f.color, map: floorMap, roughness: f.roughness ?? 0.8 })), [0, 0, (FRONT - HALF) / 2], 0, -Math.PI / 2);

  // Paredes
  const wall = WALLS[style.pared] ?? WALLS['pared-arena'];
  const wallMap = surfaceMap(wall);
  if (wallMap) keep(wallMap);
  const wallMat = keep(new THREE.MeshStandardMaterial({ color: wall.color, map: wallMap, roughness: 0.95 }));
  const opening = WINDOWS[style.ventana] ?? WINDOWS['ventana-cuadrada'];
  const back = new THREE.Shape([new THREE.Vector2(-HALF, 0), new THREE.Vector2(HALF, 0), new THREE.Vector2(HALF, H), new THREE.Vector2(-HALF, H)]);
  back.holes.push(outline(new THREE.Path(), opening, 0));
  add(new THREE.ShapeGeometry(back, 36), wallMat, [0, 0, -HALF]);
  add(wallPlane(depth, H), wallMat, [-HALF, H / 2, (FRONT - HALF) / 2], Math.PI / 2);
  add(wallPlane(depth, H), wallMat, [HALF, H / 2, (FRONT - HALF) / 2], -Math.PI / 2);
  const ceilingMat = keep(new THREE.MeshStandardMaterial({ color: '#f6f2ec', emissive: '#f3e9dc', roughness: 1 }));
  const ceiling = add(new THREE.PlaneGeometry(ROOM.size, depth), ceilingMat, [0, H, (FRONT - HALF) / 2], 0, Math.PI / 2);

  // Molduras, marco y alféizar en una sola malla
  const trims: Part[] = [
    { geo: box(ROOM.size, 0.14, 0.05, 0.015, 1), color: WHITE, at: [0, 0.07, -HALF + 0.025] },
    ...[-1, 1].map((s): Part => ({ geo: box(0.05, 0.14, depth, 0.015, 1), color: WHITE, at: [s * (HALF - 0.025), 0.07, (FRONT - HALF) / 2] })),
  ];
  if (wall.panel) {
    trims.push({ geo: box(ROOM.size, 0.86, 0.03, 0.01, 1), color: wall.panel, at: [0, 0.43, -HALF + 0.015] }, { geo: box(ROOM.size, 0.06, 0.07, 0.02, 2), color: WHITE, at: [0, 0.88, -HALF + 0.03] });
    for (const s of [-1, 1]) trims.push({ geo: box(0.03, 0.86, depth, 0.01, 1), color: wall.panel, at: [s * (HALF - 0.015), 0.43, (FRONT - HALF) / 2] }, { geo: box(0.07, 0.06, depth, 0.02, 2), color: WHITE, at: [s * (HALF - 0.03), 0.88, (FRONT - HALF) / 2] });
  }
  const frame = outline(new THREE.Shape(), opening, 0.09);
  frame.holes.push(outline(new THREE.Path(), opening, -0.015));
  trims.push({ geo: new THREE.ExtrudeGeometry(frame, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 36 }), color: WHITE, at: [0, 0, -HALF - 0.05] });
  for (const x of opening.bars.v) trims.push({ geo: box(0.05, opening.h, 0.05, 0.015, 1), color: WHITE, at: [x, opening.y, -HALF] });
  for (const y of opening.bars.h) trims.push({ geo: box(opening.w, 0.05, 0.05, 0.015, 1), color: WHITE, at: [0, opening.y + y, -HALF] });
  if (opening.round !== 'circulo') trims.push({ geo: box(opening.w + 0.36, 0.06, 0.24, 0.025, 2), color: WHITE, at: [0, opening.y - opening.h / 2 - 0.08, -HALF + 0.08] });
  const trim = solid(trims, { roughness: 0.7 });
  trim.castShadow = false;
  keep(trim.geometry);
  keep(trim.material as THREE.Material);
  group.add(trim);

  // Cuadros en las paredes laterales y junto a la ventana si queda hueco
  const art: Part[] = [];
  const picture = (at: [number, number, number], rotY: number, w: number, h: number, bg: string, a: string, b: string) => {
    const g = new THREE.Matrix4().makeRotationY(rotY).setPosition(...at);
    const put = (geo: THREE.BufferGeometry, color: string) => art.push({ geo: geo.applyMatrix4(g), color });
    put(box(w, h, 0.05, 0.015, 1), WHITE);
    put(new THREE.PlaneGeometry(w - 0.1, h - 0.1).translate(0, 0, 0.027), bg);
    put(new THREE.CircleGeometry(Math.min(w, h) * 0.2, 28).translate(-w * 0.08, h * 0.08, 0.029), a);
    put(new THREE.CircleGeometry(Math.min(w, h) * 0.27, 28, 0, Math.PI).translate(w * 0.05, -h * 0.22, 0.031), b);
  };
  if (opening.w < 3) {
    picture([-2.05, 1.85, -HALF + 0.03], 0, 0.62, 0.8, '#e6ecfb', '#ee9585', '#7f9fee');
    picture([2.05, 1.7, -HALF + 0.03], 0, 0.62, 0.62, '#fbeedd', '#f0c470', '#74c5ab');
  }
  picture([-HALF + 0.03, 1.6, -0.6], Math.PI / 2, 0.9, 0.7, '#efeafb', '#a68fe0', '#454c70');
  picture([HALF - 0.03, 1.65, -0.4], -Math.PI / 2, 0.7, 0.9, '#e2f3ec', '#f0c470', '#ee9585');
  const pictures = solid(art, { roughness: 0.85 });
  pictures.castShadow = false;
  keep(pictures.geometry);
  keep(pictures.material as THREE.Material);
  group.add(pictures);

  // Exterior: un lienzo grande por detrás, que se mueve un poco respecto al marco al mirar
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const outside = keep(new THREE.CanvasTexture(canvas));
  outside.colorSpace = THREE.SRGBColorSpace;
  const view = add(new THREE.PlaneGeometry(8.6, 5.4), keep(new THREE.MeshBasicMaterial({ map: outside, toneMapped: false })), [0, 1.75, -HALF - 1.6]);
  view.receiveShadow = false;

  // Mancha de sol en el suelo
  const sunMap = keep(new THREE.CanvasTexture(sunPatch(opening)));
  const sunMat = keep(new THREE.MeshBasicMaterial({ map: sunMap, color: '#ffe3b0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const sun = add(new THREE.PlaneGeometry(opening.w * 1.5, 2.6), sunMat, [0.35, 0.035, -1.5], 0, -Math.PI / 2);
  sun.receiveShadow = false;

  const draw = EXTERIORS[style.exterior] ?? EXTERIORS['exterior-colinas'];
  let drawn = -1;
  return {
    group,
    opening,
    /** Al mirar desde arriba no hay techo, y el paisaje baja para que solo se vea por la ventana. */
    setElevated(on) {
      ceiling.visible = !on;
      view.position.y = on ? -0.85 : 1.75;
    },
    setDaylight(k) {
      ceilingMat.emissiveIntensity = 0.06 + 0.34 * k;
      sunMat.opacity = style.exterior === 'exterior-espacio' ? 0 : 0.3 * k;
      const step = Math.round(k * 12) / 12;
      if (step === drawn) return;
      drawn = step;
      draw(canvas.getContext('2d')!, canvas.width, canvas.height, step);
      outside.needsUpdate = true;
    },
    dispose() {
      trash.forEach((t) => t.dispose());
      group.removeFromParent();
    },
  };
}

function sunPatch(o: Opening): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 20, 0, 236);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(1, 'rgba(255,255,255,0.15)');
  c.fillStyle = g;
  c.beginPath();
  if (o.round === 'circulo') c.ellipse(128, 128, 78, 104, 0, 0, 7);
  else {
    c.moveTo(40, 22);
    c.lineTo(170, 22);
    c.lineTo(222, 232);
    c.lineTo(78, 232);
  }
  c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = 'rgba(0,0,0,0.75)';
  for (const x of o.bars.v) {
    const at = 105 + (x / o.w) * 130;
    c.beginPath();
    c.moveTo(at - 4, 0);
    c.lineTo(at + 4, 0);
    c.lineTo(at + 51, 256);
    c.lineTo(at + 41, 256);
    c.fill();
  }
  if (o.bars.h.length) c.fillRect(0, 122, 256, 9);
  // Bordes suaves: se encoge y la tarjeta gráfica lo estira (Safari no tiene filtros de lienzo).
  const small = document.createElement('canvas');
  small.width = small.height = 110;
  small.getContext('2d')!.drawImage(canvas, 0, 0, 110, 110);
  return small;
}
