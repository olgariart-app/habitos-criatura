// PASEO POR EL BARRIO. Mueve a quien va delante (con el dedo o tocando un sitio) y a quienes le
// acompañan, y sabe qué hay cerca. Lógica pura: no sabe nada de 3D, de la interfaz ni de lo guardado.
import { groundAt, HIDING, HOME_DOOR, KEEPSAKES, OBSTACLES, SPOTS, ZONE, type Keepsake, type Spot, type SpotAct } from './catalog/neighbourhood';
import { speciesOf } from './catalog/species';
import { step as walkStep } from './movement';
import { buildNavGrid, findPath, isWalkable, nearestWalkable, type NavGrid } from './navigation';
import type { PetInput, Pose, SimPet } from './petSim';
import type { Vec2 } from './types';

export type Find = { item: Keepsake; at: Vec2 };
export type StrollEvent = { kind: 'rincon'; spot: Spot; says: string } | { kind: 'hallazgo'; item: Keepsake; pet: string };

const POSE: Record<SpotAct, Pose> = { oler: 'comer', mirar: 'mirar-arriba', jugar: 'jugar', descansar: 'tumbado', sentarse: 'sentado' };
const SECONDS: Record<SpotAct, number> = { oler: 4, mirar: 4.5, jugar: 5, descansar: 8, sentarse: 5 };
const WALK = 2.3, RUN = 3.7;
/** A qué distancia se ofrece lo que se puede hacer en un rincón. */
const REACH = 2.3;
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
const angle = (a: Vec2, b: Vec2) => Math.atan2(b.x - a.x, b.z - a.z);

let grid: NavGrid | null = null;
/** Por dónde se puede andar. Se calcula una vez. */
export function zoneGrid(): NavGrid {
  if (grid) return grid;
  grid = buildNavGrid({ size: ZONE.size, walkLimit: ZONE.size / 2, cell: ZONE.cell, obstacles: OBSTACLES }, ZONE.petRadius);
  for (let ix = 0; ix < grid.n; ix++)
    for (let iz = 0; iz < grid.n; iz++) {
      const x = -grid.half + (ix + 0.5) * grid.cell, z = -grid.half + (iz + 0.5) * grid.cell;
      if (x < ZONE.minX || x > ZONE.maxX || z < ZONE.minZ || z > ZONE.maxZ) grid.blocked[ix * grid.n + iz] = 1;
    }
  return grid;
}

export class StrollSim {
  pets: SimPet[] = [];
  /** Rincón que está al alcance de quien va delante. */
  near: Spot | null = null;
  /** Rincón en el que está ahora. */
  visiting: Spot | null = null;
  finds: Find[] = [];
  onEvent: ((e: StrollEvent) => void) | null = null;
  private grid = zoneGrid();
  /** Dirección pedida con el dedo o el teclado; su longitud (0 a 1) es la prisa. */
  private push: Vec2 = { x: 0, z: 0 };
  /** Segundos que lleva parado quien va delante. */
  idle = 0;
  private told = new Map<string, number>();
  private leaving = 0;

  constructor(list: PetInput[], private rnd: () => number = Math.random) {
    this.pets = list.map((i, n) => ({
      ...i,
      walker: { character: { position: { x: HOME_DOOR.x + (n ? (n % 2 ? -0.7 : 0.7) : 0), z: HOME_DOOR.z - (n ? 0.5 : 0) }, facing: 0 }, path: [] },
      y: 0, moving: false, speed: 0, pose: 'pie', poseTime: 0, activity: 'mirar', phase: 'hacer', left: 1, look: null, target: null, friend: null, mount: null, last: null,
    }));
    // Hallazgos del día: tres, en sitios distintos.
    const spots = [...HIDING], items = [...KEEPSAKES];
    const take = <T,>(l: T[]) => l.splice(Math.floor(this.rnd() * l.length), 1)[0];
    for (let i = 0; i < 3; i++) this.finds.push({ item: take(items), at: take(spots) });
    this.goTo({ x: HOME_DOOR.x, z: HOME_DOOR.z + 1.7 }); // salen de casa andando
    this.leaving = 1.6;
  }

  get leader(): SimPet {
    return this.pets[0];
  }

  steer(dir: Vec2): void {
    const l = Math.hypot(dir.x, dir.z);
    this.push = l > 1 ? { x: dir.x / l, z: dir.z / l } : dir;
    if (l > 0.05) this.leaveSpot();
  }

  /** Va hasta un punto rodeando lo que haya. */
  goTo(at: Vec2): void {
    this.leaveSpot();
    const p = this.leader;
    p.walker = { character: p.walker.character, path: findPath(this.grid, p.walker.character.position, at) };
    p.phase = 'ir';
    p.activity = 'pasear';
  }

  /** Hace lo que ofrece el rincón cercano. */
  visit(spot: Spot | null = this.near): void {
    if (!spot) return;
    this.goTo(spot.at);
    this.visiting = spot;
    this.near = null;
  }

  stroke(id: string): void {
    const p = this.pets.find((x) => x.id === id);
    if (!p || this.visiting) return;
    if (p === this.leader) this.stop();
    p.walker = { ...p.walker, path: [] };
    p.activity = 'caricia';
    p.phase = 'hacer';
    p.left = 1.8;
    this.pose(p, 'feliz');
  }

  /** Distancia hasta la puerta de casa. */
  get toHome(): number {
    return dist(this.leader.walker.character.position, HOME_DOOR);
  }

  private stop(): void {
    this.leaveSpot();
    this.leader.walker = { ...this.leader.walker, path: [] };
  }
  private leaveSpot(): void {
    if (!this.visiting) return;
    this.visiting = null;
    this.leader.phase = 'ir';
    this.pose(this.leader, 'pie');
  }
  private pose(p: SimPet, pose: Pose): void {
    if (p.pose === pose) return;
    p.pose = pose;
    p.poseTime = 0;
  }

  step(seconds: number): void {
    const dt = Math.min(Math.max(seconds, 0), 0.1);
    if (!dt) return;
    for (const p of this.pets) {
      p.poseTime += dt;
      p.moving = false;
    }
    this.leading(this.leader, dt);
    this.pets.slice(1).forEach((p, i) => this.following(p, i, dt));
    this.separate();
    for (const p of this.pets) p.y = groundAt(p.walker.character.position.z);
    this.notice();
  }

  private leading(p: SimPet, dt: number): void {
    const force = Math.hypot(this.push.x, this.push.z);
    this.leaving = Math.max(0, this.leaving - dt);
    if (force > 0.05 && !this.leaving) {
      p.walker = { ...p.walker, path: [] };
      p.activity = 'pasear';
      this.pose(p, 'pie');
      this.slide(p, this.push, speciesSpeed(p) * (force > 0.8 ? RUN : WALK * (0.5 + force * 0.6)), dt);
      this.idle = 0;
      return;
    }
    if (p.walker.path.length) {
      this.pose(p, 'pie');
      p.speed = speciesSpeed(p) * WALK;
      const r = walkStep(p.walker, dt, p.speed);
      p.walker = r.walker;
      p.moving = true;
      this.idle = 0;
      if (r.arrived && this.visiting) this.arrive(p);
      return;
    }
    if (this.visiting) {
      if (p.phase !== 'hacer') return this.arrive(p);
      this.turn(p, this.visiting.look, dt);
      p.left -= dt;
      if (p.left <= 0) this.leaveSpot();
      return;
    }
    this.idle += dt;
    this.rest(p, dt);
  }

  private arrive(p: SimPet): void {
    const s = this.visiting!;
    p.phase = 'hacer';
    p.activity = 'mirar';
    p.left = SECONDS[s.act];
    this.pose(p, POSE[s.act]);
    const n = this.told.get(s.id) ?? Math.floor(this.rnd() * s.says.length);
    this.told.set(s.id, n + 1);
    this.onEvent?.({ kind: 'rincon', spot: s, says: s.says[n % s.says.length] });
  }

  /** Quieta: acaba la caricia y, al rato, se sienta. */
  private rest(p: SimPet, dt: number): void {
    if (p.activity === 'caricia') {
      p.left -= dt;
      if (p.left > 0) return;
      p.activity = 'mirar';
      return this.pose(p, 'pie');
    }
    if (this.idle > 9) this.pose(p, 'sentado');
    else if (p.pose !== 'pie') this.pose(p, 'pie');
  }

  /** Las que acompañan van detrás, cada una a su lado y a su ritmo; paradas, se entretienen. */
  private following(p: SimPet, i: number, dt: number): void {
    const l = this.leader.walker.character;
    const pos = p.walker.character.position;
    if (p.activity === 'caricia') {
      p.left -= dt;
      if (p.left > 0) return;
      p.activity = 'mirar';
      this.pose(p, 'pie');
    }
    const side = i % 2 ? 1 : -1;
    const [sin, cos] = [Math.sin(l.facing), Math.cos(l.facing)];
    const back = 0.3 + i * 0.3;
    const goal = { x: l.position.x - sin * back + cos * side * 1.1, z: l.position.z - cos * back - sin * side * 1.1 };
    const far = dist(pos, goal), apart = dist(pos, l.position);
    const walking = this.leader.moving;
    const end = p.walker.path.at(-1);
    if (apart > 5 && (!end || dist(end, goal) > 4)) {
      // Se ha quedado atrás (un rodeo): ruta completa, que se rehace si quien va delante sigue alejándose.
      p.walker = { character: p.walker.character, path: findPath(this.grid, pos, goal) };
    }
    if (p.walker.path.length) {
      p.speed = Math.max(speciesSpeed(p) * RUN, apart > 5 ? this.leader.speed * 1.3 : 0);
      const r = walkStep(p.walker, dt, p.speed);
      p.walker = r.walker;
      p.moving = true;
      this.pose(p, 'pie');
      if (apart < 3 && walking) p.walker = { ...p.walker, path: [] };
      return;
    }
    if (far > (walking ? 0.25 : 1.5) && (walking || p.activity !== 'amigo')) {
      this.pose(p, 'pie');
      p.activity = 'pasear';
      const v = Math.min(RUN * 1.15, Math.max(1.1, far * 1.9 + (walking ? this.leader.speed * 0.55 : 0)));
      this.slide(p, { x: (goal.x - pos.x) / far, z: (goal.z - pos.z) / far }, v, dt);
      p.left = 1.2 + this.rnd() * 2;
      return;
    }
    // Ya está al lado: mira, se sienta, juega con quien tenga cerca o curiosea.
    p.left -= dt;
    if (p.look) this.turn(p, p.look, dt);
    if (p.left > 0) return;
    const what = this.rnd();
    p.activity = 'mirar';
    p.look = what < 0.45 ? { ...l.position } : { x: pos.x + (this.rnd() - 0.5) * 6, z: pos.z + (this.rnd() - 0.5) * 6 };
    this.pose(p, what < 0.2 ? 'jugar' : what < 0.35 ? 'sentado' : what < 0.55 ? 'comer' : what < 0.65 ? 'feliz' : 'pie');
    p.left = 2 + this.rnd() * 3.5;
  }

  /** Avanza en una dirección y, si choca, resbala por el borde. */
  private slide(p: SimPet, dir: Vec2, speed: number, dt: number): void {
    const { position, facing } = p.walker.character;
    const want = Math.atan2(dir.x, dir.z);
    const d = Math.atan2(Math.sin(want - facing), Math.cos(want - facing));
    const turned = facing + d * Math.min(1, dt * 7);
    const v = speed * dt * Math.max(0.25, Math.cos(d));
    const l = Math.hypot(dir.x, dir.z) || 1;
    const [dx, dz] = [(dir.x / l) * v, (dir.z / l) * v];
    const free = (x: number, z: number) => isWalkable(this.grid, { x, z });
    let next = { x: position.x + dx, z: position.z + dz };
    if (!free(next.x, next.z)) {
      if (!free(position.x, position.z)) next = nearestWalkable(this.grid, position) ?? position;
      else next = this.around(position, want, v) ?? position;
    }
    const moved = dist(next, position);
    p.moving = moved > dt * 0.15;
    p.speed = Math.max(0.6, moved / dt);
    p.walker = { character: { position: next, facing: turned }, path: [] };
  }
  /** La desviación más pequeña que permite seguir: así se rodea un árbol sin quedarse pegado. */
  private around(at: Vec2, want: number, v: number): Vec2 | null {
    for (const a of [0.4, 0.8, 1.2, 1.5])
      for (const s of [1, -1]) {
        const to = { x: at.x + Math.sin(want + a * s) * v * Math.cos(a * 0.7), z: at.z + Math.cos(want + a * s) * v * Math.cos(a * 0.7) };
        const ahead = { x: at.x + Math.sin(want + a * s) * 0.3, z: at.z + Math.cos(want + a * s) * 0.3 };
        if (isWalkable(this.grid, to) && isWalkable(this.grid, ahead)) return to;
      }
    return null;
  }
  private turn(p: SimPet, to: Vec2, dt: number): void {
    const c = p.walker.character;
    if (dist(c.position, to) < 0.05) return;
    const want = angle(c.position, to);
    const d = Math.atan2(Math.sin(want - c.facing), Math.cos(want - c.facing));
    p.walker = { ...p.walker, character: { ...c, facing: c.facing + d * Math.min(1, dt * 4) } };
  }

  /** Que no se atraviesen entre ellas. Quien va delante no se mueve por esto. */
  private separate(): void {
    for (let i = 1; i < this.pets.length; i++)
      for (let j = 0; j < i; j++) {
        const [a, b] = [this.pets[i].walker.character, this.pets[j].walker.character];
        const d = dist(a.position, b.position);
        if (d > 0.85) continue;
        const [ux, uz] = d > 1e-3 ? [(a.position.x - b.position.x) / d, (a.position.z - b.position.z) / d] : [1, 0];
        const to = { x: a.position.x + ux * (0.85 - d) * 0.25, z: a.position.z + uz * (0.85 - d) * 0.25 };
        if (isWalkable(this.grid, to)) this.pets[i].walker = { ...this.pets[i].walker, character: { ...a, position: to } };
      }
  }

  private notice(): void {
    const at = this.leader.walker.character.position;
    let best: Spot | null = null;
    if (!this.visiting) for (const s of SPOTS) if (dist(at, s.at) < Math.min(REACH, best ? dist(at, best.at) : Infinity)) best = s;
    this.near = best;
    for (const p of this.pets) {
      const i = this.finds.findIndex((f) => dist(f.at, p.walker.character.position) < 0.75);
      if (i < 0) continue;
      const [f] = this.finds.splice(i, 1);
      this.onEvent?.({ kind: 'hallazgo', item: f.item, pet: p.id });
    }
  }
}

/** Unas especies son más ligeras que otras; en el paseo la diferencia es pequeña para ir juntas. */
const speciesSpeed = (p: SimPet) => 0.8 + 0.2 * Math.min(1.4, speciesOf(p.species).personality.speed);
