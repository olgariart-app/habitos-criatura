// Movimiento de las mascotas: convierte lo que hace cada una en el simulador (postura, caminar,
// tiempo) en giros del esqueleto. No hay animaciones grabadas: vale para cualquier modelo que
// tenga las mismas partes, y todas las posturas se mezclan entre sí con suavidad.
import type { Mood } from '../../core/game/wellbeing';
import type { Pose, SimPet } from '../../core/game/petSim';
import type { PetModel } from './petModels';

type Target = {
  y: number; // altura del cuerpo respecto a estar de pie
  pitch: number; // inclinación del cuerpo (negativo = pecho arriba)
  head: number; // inclinación de la cabeza (positivo = mira abajo)
  headDrop: number;
  front: number; // giro de las patas delanteras y traseras
  back: number;
  roll: number;
  eyes: 'abiertos' | 'cerrados' | 'contentos';
};
/** Lo que necesita un modelo con esqueleto propio para colocar patas, cola y cara. */
export type Motion = { pose: Pose; time: number; dt: number; pitch: number; front: number; back: number; stride: number; walk: number; speed: number; paw: number; hop: number; low: number; shut: boolean; joy: boolean };
export type PoseTable = Partial<Record<Pose, Partial<Target>>>;
const T = (t: Partial<Target>): Target => ({ y: 0, pitch: 0, head: 0, headDrop: 0, front: 0, back: 0, roll: 0, eyes: 'abiertos', ...t });

const FOUR: Record<Pose, Target> = {
  pie: T({}),
  sentado: T({ y: -0.075, pitch: -0.5, front: 0.42, back: -0.85, headDrop: 0.03 }),
  tumbado: T({ y: -0.17, front: -1.35, back: 1.3, headDrop: 0.04 }),
  dormido: T({ y: -0.18, front: -1.4, back: 1.35, head: 0.22, headDrop: 0.2, roll: 0.1, eyes: 'cerrados' }),
  comer: T({ y: -0.03, pitch: 0.24, head: 0.42, headDrop: 0.17, front: -0.2 }),
  'mirar-arriba': T({ y: -0.06, pitch: -0.44, head: -0.42, front: 0.36, back: -0.75 }),
  feliz: T({ pitch: -0.06, head: -0.1, eyes: 'contentos' }),
  jugar: T({ y: -0.06, pitch: 0.3, head: -0.32, front: -0.75, back: -0.25 }),
  respirar: T({ y: -0.075, pitch: -0.5, front: 0.42, back: -0.85, eyes: 'cerrados' }),
};
const TWO: Record<Pose, Target> = {
  pie: T({ front: -0.35 }),
  sentado: T({ y: -0.13, pitch: -0.1, front: -0.5, back: -1.25 }),
  tumbado: T({ y: -0.2, pitch: 1.0, front: -1.5, back: 1.1, head: -0.08, headDrop: 0.05 }),
  dormido: T({ y: -0.2, pitch: 1.15, front: -1.5, back: 1.1, head: 0.12, headDrop: 0.16, roll: 0.12, eyes: 'cerrados' }),
  comer: T({ y: -0.07, pitch: 0.55, head: 0.25, headDrop: 0.06, front: -0.7, back: -0.45 }),
  'mirar-arriba': T({ pitch: -0.16, head: -0.4, front: -0.6 }),
  feliz: T({ head: -0.1, front: -1.7, eyes: 'contentos' }),
  jugar: T({ y: -0.05, pitch: 0.3, head: -0.25, front: -1.3, back: -0.3 }),
  respirar: T({ y: -0.13, pitch: -0.1, front: -0.5, back: -1.25, eyes: 'cerrados' }),
};

export type Animator = { update(p: SimPet, dt: number, time: number, air: number): void };

export function animatePet(m: PetModel, seed: number): Animator {
  const table = m.poses ? (Object.fromEntries(Object.entries(FOUR).map(([k, t]) => [k, { ...t, ...m.poses![k as Pose] }])) as Record<Pose, Target>) : m.shape.biped ? TWO : FOUR;
  const now = { ...table.pie };
  let stride = seed * 3;
  let walk = 0; // 0 quieta → 1 caminando
  let blinkAt = 1 + (seed % 3);
  let earLift = 0;
  let tilt = 0;
  const sad: Record<Mood, number> = { activo: 0, hambriento: 0.5, apatico: 1 };
  let low = sad.activo;
  const { hipY, basePitch, headY, headZ } = m.shape;
  const earRest = m.ears.map((e) => e.rotation.z);

  return {
    update(p, dt, time, air) {
      const t = table[p.pose];
      const k = 1 - Math.exp(-dt * 8);
      for (const key of ['y', 'pitch', 'head', 'headDrop', 'front', 'back', 'roll'] as const) now[key] += (t[key] - now[key]) * k;
      walk += ((p.moving ? 1 : 0) - walk) * (1 - Math.exp(-dt * 10));
      low += (sad[p.mood] - low) * k * 0.5;
      stride += dt * (p.moving ? 5 + p.speed * 6.5 : 0);

      const asleep = p.pose === 'dormido';
      const happy = p.pose === 'feliz' || (p.activity === 'caricia' && !asleep);
      const playing = p.pose === 'jugar';
      const calm = Math.sin(time * (asleep ? 1.5 : 2.3) + seed);
      const breathing = p.pose === 'respirar' ? air * 2 - 1 : calm;
      const hop = happy ? Math.abs(Math.sin(time * 6.5 + seed)) * 0.045 : playing ? Math.max(0, Math.sin(time * 8 + seed)) * 0.05 : 0;
      const bob = Math.abs(Math.sin(stride)) * 0.035 * walk;

      const { position, facing } = p.walker.character;
      m.root.position.set(position.x, p.y, position.z);
      m.root.rotation.y = facing;
      m.hips.position.y = hipY + now.y + bob + hop - low * 0.02 * (1 - walk);
      m.hips.rotation.set(basePitch + now.pitch + (playing ? Math.sin(time * 8 + seed) * 0.08 : 0), 0, now.roll + Math.sin(stride) * 0.05 * walk);
      const swell = breathing * (p.pose === 'respirar' ? 0.055 : asleep ? 0.028 : 0.014);
      m.hips.scale.set(1 + swell * 0.6, 1 + swell, 1 + swell * 0.6);

      // Patas en diagonal; sobre dos patas, los brazos van al contrario que las piernas.
      const swing = Math.sin(stride) * 0.75 * walk;
      const paw = playing ? Math.sin(time * 9 + seed) * 0.5 : happy && m.shape.biped ? Math.sin(time * 11 + seed) * 0.35 : 0;
      const a = m.shape.biped ? 0.5 : 1;
      m.legs[0].rotation.x = now.front + swing * a + paw;
      m.legs[1].rotation.x = now.front - swing * a - paw;
      m.legs[2].rotation.x = now.back - swing;
      m.legs[3].rotation.x = now.back + swing;

      // Cabeza: compensa la inclinación del cuerpo y ladea de vez en cuando.
      const wantTilt = !p.moving && !asleep && Math.sin(time * 0.37 + seed * 1.7) > 0.72 ? 0.2 : 0;
      tilt += (wantTilt - tilt) * (1 - Math.exp(-dt * 4));
      const chew = p.pose === 'comer' ? Math.sin(time * 11) * 0.07 : 0;
      const glance = p.moving || asleep || p.activity === 'caricia' ? 0 : Math.sin(time * 0.53 + seed * 2.1) * 0.22;
      m.head.position.set(0, headY - now.headDrop - low * 0.03 + calm * 0.004, headZ + (now.pitch > 0.6 ? 0.06 : 0));
      m.head.rotation.set(now.head - now.pitch - basePitch + low * 0.13 + chew + Math.sin(stride * 2) * 0.025 * walk, glance, (happy ? Math.sin(time * 6.5 + seed) * 0.09 : tilt) - now.roll);

      earLift += ((happy || playing ? 1 : asleep ? -0.8 : 0) - earLift) * k;
      m.ears.forEach((e, i) => {
        const s = i === 0 ? -1 : 1;
        const flick = Math.max(0, Math.sin(time * 0.9 + seed + i * 2.4) - 0.97) * 8;
        e.rotation.z = earRest[i] + s * (-low * 0.35 + Math.min(earLift, 0) * 0.35 + flick * 0.5) * -1;
        e.rotation.x = -walk * 0.12 - Math.max(0, earLift) * 0.12 + Math.sin(stride * 2) * 0.05 * walk;
      });
      const wag = happy || playing ? 9 : p.moving ? 5 : 2;
      m.tail.rotation.y = Math.sin(time * wag + seed) * (happy || playing ? 0.5 : asleep ? 0.03 : 0.16);
      m.tail.rotation.x = low * 0.45 - now.pitch * 0.6;

      // Ojos: parpadeo, sueño o alegría.
      if (time > blinkAt + 0.13) blinkAt = time + 1.8 + ((seed * 7.3 + time) % 3);
      const blinking = time > blinkAt;
      const shut = t.eyes !== 'abiertos' || p.activity === 'caricia';
      m.eyesOpen.visible = !shut && !blinking;
      const joy = t.eyes === 'contentos' || (p.activity === 'caricia' && !asleep);
      for (const e of m.eyesClosed) {
        e.visible = shut || blinking;
        e.rotation.z = joy ? 0 : Math.PI;
      }
      m.drive?.({ pose: p.pose, time, dt, pitch: m.hips.rotation.x, front: now.front, back: now.back, stride, walk, speed: p.speed, paw, hop, low, shut: shut || blinking, joy });
    },
  };
}
