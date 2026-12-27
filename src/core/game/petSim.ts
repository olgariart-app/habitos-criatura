// COMPORTAMIENTO DE LAS MASCOTAS. Simula la habitación: qué hace cada una, por dónde camina y
// cómo se mueven las pelotas. Lógica pura: no sabe nada de 3D, de la interfaz ni de lo guardado.
// La escena lee `pets`, `balls` y `food` en cada fotograma y los dibuja con los modelos que haya.
import { itemOf, placeableOf, type PlaceItem } from './catalog/items';
import { speciesOf, type SpeciesId } from './catalog/species';
import { ACTIVITIES, BEHAVIOR, type AutonomousKind } from './config/behavior';
import { step as walkStep, type Walker } from './movement';
import { findPath, isWalkable, nearestWalkable, walkableCellsNear, type NavGrid } from './navigation';
import { footprint, FRONT_SPOT, ROOM, roomGrid, WINDOW_SPOT, type Placed } from './room';
import type { Vec2 } from './types';
import type { Mood } from './wellbeing';

export type Pose = 'pie' | 'sentado' | 'tumbado' | 'dormido' | 'comer' | 'mirar-arriba' | 'feliz' | 'jugar' | 'respirar';
export type ActivityKind = AutonomousKind | 'comer' | 'caricia' | 'llamada' | 'acompanar';
export type SharedKind = 'concentracion' | 'descanso' | 'respiracion';

/** `ir`: caminando · `subir`/`bajar`: saltando a un mueble o al suelo · `hacer`: en ello. */
type Phase = 'ir' | 'subir' | 'hacer' | 'bajar';

export type SimPet = {
  id: string;
  species: SpeciesId;
  mood: Mood;
  treated: boolean;
  walker: Walker;
  y: number;
  /** Caminando ahora mismo (para la animación). */
  moving: boolean;
  speed: number;
  pose: Pose;
  /** Segundos en la postura actual. */
  poseTime: number;
  activity: ActivityKind;
  phase: Phase;
  /** Segundos que quedan de la actividad. */
  left: number;
  /** Punto al que mira cuando está quieta. */
  look: Vec2 | null;
  /** Mueble, juguete o pelota que está usando. */
  target: string | null;
  friend: string | null;
  mount: { from: Vec2; to: Vec2; y0: number; y1: number; t: number } | null;
  last: ActivityKind | null;
};

export type SimBall = { uid: string; itemId: string; r: number; x: number; y: number; z: number; vx: number; vy: number; vz: number };
export type SimFood = { petId: string; x: number; z: number; y: number; /** Producto servido. */ item: string; /** Está en un cuenco de la habitación: no hace falta su propio plato. */ inBowl: boolean; amount: number };
export type PetInput = { id: string; species: SpeciesId; mood: Mood; treated: boolean };

/** Hacia donde está la cámara, delante de la habitación. */
export const CAMERA_LOOK: Vec2 = { x: 0, z: 5 };
const GRAVITY = 9.5;
const POSE_FOR_SHARED: Record<SharedKind, Pose> = { concentracion: 'tumbado', descanso: 'dormido', respiracion: 'respirar' };
const angleTo = (a: Vec2, b: Vec2) => Math.atan2(b.x - a.x, b.z - a.z);
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);

export class PetSim {
  pets: SimPet[] = [];
  balls: SimBall[] = [];
  food: SimFood | null = null;
  night = false;
  shared: { kind: SharedKind; leader: string } | null = null;
  private items: Placed[] = [];
  private grid: NavGrid = roomGrid([]);
  private rnd: () => number;

  constructor(rnd: () => number = Math.random) {
    this.rnd = rnd;
  }

  // --- Entradas ----------------------------------------------------------------

  setRoom(items: Placed[]): void {
    const before = new Map(this.items.map((i) => [i.uid, i]));
    this.items = items;
    this.grid = roomGrid(items);
    const old = new Map(this.balls.map((b) => [b.uid, b]));
    this.balls = items.flatMap((p) => {
      const item = placeableOf(p.itemId);
      if (item?.use?.how !== 'pelota') return [];
      const was = before.get(p.uid);
      const keep = old.get(p.uid);
      if (keep && was && was.x === p.x && was.z === p.z) return [keep];
      const r = item.w / 2;
      return [{ uid: p.uid, itemId: p.itemId, r, x: p.x, y: r, z: p.z, vx: 0, vy: 0, vz: 0 }];
    });
    for (const p of this.pets) {
      const now = p.target ? items.find((i) => i.uid === p.target) : null;
      const was = p.target ? before.get(p.target) : null;
      const moved = !!p.target && (!now || !was || now.x !== was.x || now.z !== was.z || now.rot !== was.rot);
      // Si le han movido el mueble o le han puesto algo encima, vuelve al suelo libre más cercano.
      if (moved || (p.y === 0 && !p.mount && !isWalkable(this.grid, p.walker.character.position))) this.toFloor(p);
      p.walker = { ...p.walker, path: [], from: undefined };
      if (p.phase === 'ir') p.left = 0;
    }
  }

  setPets(list: PetInput[]): void {
    this.pets = list.map((i, n) => {
      const old = this.pets.find((p) => p.id === i.id);
      if (old) return Object.assign(old, i);
      const position = nearestWalkable(this.grid, { x: (n % 3) * 1.1 - 1.1, z: 0.9 - Math.floor(n / 3) * 1.1 }) ?? FRONT_SPOT;
      return {
        ...i,
        walker: { character: { position, facing: (this.rnd() - 0.5) * 1.2 }, path: [] },
        y: 0,
        moving: false,
        speed: 0,
        pose: 'pie' as const,
        poseTime: 0,
        activity: 'mirar' as const,
        phase: 'hacer' as const,
        left: 0.6 + this.rnd() * 2.5 + n * 0.8,
        look: null,
        target: null,
        friend: null,
        mount: null,
        last: null,
      };
    });
  }

  pet(id: string): SimPet | undefined {
    return this.pets.find((p) => p.id === id);
  }

  // --- Lo que puede pedir la persona ----------------------------------------------

  /** Caricia: reacciona enseguida, haga lo que haga y tenga el bienestar que tenga. */
  stroke(id: string): void {
    const p = this.pet(id);
    if (!p || p.mount || p.activity === 'comer') return;
    if (p.activity !== 'caricia') {
      p.last = p.activity;
      this.release(p, p.y > 0.05);
      p.activity = 'caricia';
      p.phase = 'hacer';
      p.look = CAMERA_LOOK;
      this.setPose(p, p.pose === 'dormido' || p.pose === 'tumbado' ? 'tumbado' : 'feliz');
    }
    p.left = BEHAVIOR.strokeSeconds;
  }

  /** Se acerca a la cámara. */
  call(id: string): void {
    const p = this.pet(id);
    if (!p || p.activity === 'comer') return;
    this.begin(p, 'llamada', { ...FRONT_SPOT }, 7, CAMERA_LOOK);
  }

  /** Va al punto del suelo que se ha tocado. */
  goTo(id: string, at: Vec2): void {
    const p = this.pet(id);
    if (!p || p.activity === 'comer') return;
    this.begin(p, 'llamada', at, 4, CAMERA_LOOK);
  }

  /** Aparta a quien se haya parado entre la cámara (`from`) y la mascota en primer plano. */
  makeWay(focus: string, from: Vec2): void {
    const f = this.pet(focus);
    if (!f) return;
    const a = f.walker.character.position;
    for (const p of this.pets) {
      if (p === f || this.busy(p) || p.friend === focus || p.phase !== 'hacer' || p.pose === 'dormido') continue;
      const b = p.walker.character.position;
      if (!between(b, a, from, 0.75)) continue;
      const side = b.x === a.x ? (this.rnd() < 0.5 ? -1 : 1) : Math.sign(b.x - a.x);
      const spots = [side, -side].map((s) => nearestWalkable(this.grid, { x: Math.max(-2.5, Math.min(2.5, a.x + s * 1.7)), z: a.z - 0.5 }));
      const to = spots.find((s) => s && !between(s, a, from, 0.75));
      if (to) this.begin(p, 'pasear', to, 1, CAMERA_LOOK);
    }
  }

  /** Sirve comida: la mascota va al cuenco más cercano. Las golosinas, o si no hay cuenco, en un plato delante. */
  serve(id: string, itemId: string): void {
    const p = this.pet(id);
    const food = itemOf(itemId);
    if (!p || food?.kind !== 'comida') return;
    const pos = p.walker.character.position;
    const bowls = this.items.filter((i) => placeableOf(i.itemId)?.use?.how === 'comer').sort((a, b) => dist(a, pos) - dist(b, pos));
    const bowl = food.tier === 'golosina' ? undefined : bowls[0];
    if (bowl) {
      // El comedero doble lleva la comida en su cuenco izquierdo.
      const side = bowl.itemId === 'cuenco-doble' ? -0.23 : 0;
      this.food = { petId: id, x: bowl.x + side * Math.cos((bowl.rot * Math.PI) / 2), z: bowl.z - side * Math.sin((bowl.rot * Math.PI) / 2), y: side ? 0.115 : 0.055, item: itemId, inBowl: true, amount: 1 };
      this.begin(p, 'comer', this.beside(bowl, pos), BEHAVIOR.eatSeconds, bowl, bowl.uid);
    } else {
      const at = nearestWalkable(this.grid, { x: 0.5, z: 1.7 }) ?? FRONT_SPOT;
      this.food = { petId: id, x: at.x, z: at.z, y: 0.02, item: itemId, inBowl: false, amount: 1 };
      this.begin(p, 'comer', { x: at.x - 0.55, z: at.z }, BEHAVIOR.eatSeconds, at);
    }
  }

  /** Lanza una pelota al centro; la mascota indicada (y alguna otra con ganas) va detrás. */
  throwBall(chaser: string, dir?: Vec2): boolean {
    const b = this.balls[0];
    if (!b) return false;
    const aim = dir ?? { x: (this.rnd() - 0.5) * 2.2, z: -1.6 - this.rnd() };
    Object.assign(b, { x: 0, z: 2.1, y: 0.7, vx: aim.x * 1.9, vz: aim.z * 1.9, vy: 2.6 });
    for (const p of this.pets) {
      const willing = p.id === chaser || (p.mood === 'activo' && !this.busy(p) && this.rnd() < 0.45);
      if (willing && p.activity !== 'comer') this.begin(p, 'pelota', { x: b.x, z: b.z - 0.5 }, 12, null, b.uid);
    }
    return true;
  }

  startShared(kind: SharedKind, leader: string): void {
    this.shared = { kind, leader };
    const p = this.pet(leader);
    if (p) this.begin(p, 'acompanar', { x: 0, z: 1.5 }, Infinity, CAMERA_LOOK);
  }

  stopShared(): void {
    const p = this.shared && this.pet(this.shared.leader);
    this.shared = null;
    if (p?.activity === 'acompanar') {
      p.left = 1.8;
      this.setPose(p, 'feliz');
    }
  }

  // --- Paso de tiempo ---------------------------------------------------------------

  step(seconds: number): void {
    const dt = Math.min(Math.max(seconds, 0), 0.1);
    if (dt === 0) return;
    for (const p of this.pets) this.stepPet(p, dt);
    this.separate();
    for (const b of this.balls) this.stepBall(b, dt);
  }

  private stepPet(p: SimPet, dt: number): void {
    p.poseTime += dt;
    p.moving = false;
    if (p.mount) return this.stepMount(p, dt);
    if (p.phase === 'ir') {
      if (p.activity === 'pelota') this.chase(p);
      if (p.walker.path.length) {
        p.speed = speciesOf(p.species).personality.speed * BEHAVIOR.moodSpeed[p.mood] * (p.activity === 'pelota' ? 1.7 : p.activity === 'llamada' ? 1.3 : 1);
        const r = walkStep(p.walker, dt, p.speed);
        p.walker = r.walker;
        p.moving = true;
        if (p.activity === 'pelota') p.left -= dt;
        if (!r.arrived && p.left > 0) return;
        if (!r.arrived) return this.next(p);
      }
      return this.arrive(p);
    }
    if (p.look) this.turnTo(p, p.look, dt);
    p.left -= dt;
    if (p.activity === 'comer' && this.food?.petId === p.id) this.food.amount = Math.max(0, p.left / BEHAVIOR.eatSeconds);
    if (p.left > 0) return;
    if (p.activity === 'comer') {
      const eaten = this.food && itemOf(this.food.item);
      this.food = null;
      p.activity = 'mirar';
      p.look = CAMERA_LOOK;
      // Una golosina se celebra más rato.
      p.left = eaten?.kind === 'comida' && eaten.tier === 'golosina' ? 5 : 2.4;
      this.setPose(p, 'feliz');
      return;
    }
    this.next(p);
  }

  /** Termina lo que hacía: baja al suelo si está subida y elige otra cosa. */
  private next(p: SimPet): void {
    if (p.y > 0.05) return this.dismount(p);
    p.last = p.activity;
    this.release(p);
    if (this.shared?.leader === p.id) return this.startShared(this.shared.kind, p.id);
    this.choose(p);
  }

  private arrive(p: SimPet): void {
    const item = p.target ? this.items.find((i) => i.uid === p.target) : undefined;
    const def = item && placeableOf(item.itemId);
    const use = def?.use;
    p.phase = 'hacer';
    switch (p.activity) {
      case 'pasear':
        this.setPose(p, 'pie');
        return;
      case 'dormir':
      case 'mueble':
        if (item && def && use?.how === 'encima') {
          if (def.flat) return this.setPose(p, p.activity === 'dormir' ? 'dormido' : use.pose);
          p.phase = 'subir';
          p.mount = { from: { ...p.walker.character.position }, to: { x: item.x, z: item.z }, y0: 0, y1: use.y, t: 0 };
          return this.setPose(p, 'pie');
        }
        return this.setPose(p, p.activity === 'dormir' ? 'dormido' : use?.how === 'al-lado' ? use.pose : 'sentado');
      case 'ventana':
        return this.setPose(p, 'mirar-arriba');
      case 'juguete':
        return this.setPose(p, 'jugar');
      case 'comer':
        return this.setPose(p, 'comer');
      case 'sentarse':
      case 'camara':
        return this.setPose(p, 'sentado');
      case 'llamada':
        return this.setPose(p, 'feliz');
      case 'buscar-comida':
        return this.setPose(p, p.target ? 'mirar-arriba' : 'sentado');
      case 'amigo': {
        const f = p.friend ? this.pet(p.friend) : undefined;
        // Espera a que llegue la otra; si ya no viene, sigue a lo suyo.
        if (!f || f.friend !== p.id) p.left = Math.min(p.left, 1);
        return this.setPose(p, this.rnd() < 0.5 ? 'jugar' : 'feliz');
      }
      case 'acompanar':
        return this.setPose(p, this.shared ? POSE_FOR_SHARED[this.shared.kind] : 'sentado');
      default:
        return this.setPose(p, 'pie');
    }
  }

  private stepMount(p: SimPet, dt: number): void {
    const m = p.mount!;
    m.t = Math.min(1, m.t + dt / BEHAVIOR.mountSeconds);
    const k = m.t * m.t * (3 - 2 * m.t);
    const position = { x: m.from.x + (m.to.x - m.from.x) * k, z: m.from.z + (m.to.z - m.from.z) * k };
    const facing = p.phase === 'subir' && m.t < 1 ? angleTo(m.from, m.to) : p.walker.character.facing;
    p.walker = { character: { position, facing }, path: [] };
    p.y = m.y0 + (m.y1 - m.y0) * k + Math.sin(Math.PI * m.t) * 0.22;
    p.moving = true;
    p.speed = 1;
    if (m.t < 1) return;
    p.mount = null;
    p.y = m.y1;
    p.moving = false;
    if (p.phase === 'bajar') {
      p.y = 0;
      return this.next(p);
    }
    p.phase = 'hacer';
    const item = this.items.find((i) => i.uid === p.target);
    const use = item && placeableOf(item.itemId)?.use;
    // Se coloca mirando hacia delante del mueble.
    if (item) p.look = { x: item.x + Math.sin((item.rot * Math.PI) / 2) * 4, z: item.z + Math.cos((item.rot * Math.PI) / 2) * 4 };
    this.setPose(p, p.activity === 'dormir' ? 'dormido' : use?.how === 'encima' ? use.pose : 'sentado');
  }

  private dismount(p: SimPet): void {
    const from = p.walker.character.position;
    const to = nearestWalkable(this.grid, from) ?? FRONT_SPOT;
    p.phase = 'bajar';
    p.mount = { from: { ...from }, to, y0: p.y, y1: 0, t: 0 };
    this.setPose(p, 'pie');
  }

  /** Vuelta inmediata al suelo libre (al redecorar). */
  private toFloor(p: SimPet): void {
    const position = nearestWalkable(this.grid, p.walker.character.position) ?? FRONT_SPOT;
    p.walker = { character: { position, facing: p.walker.character.facing }, path: [] };
    p.y = 0;
    p.mount = null;
    if (p.activity === 'comer') this.food = null;
    this.release(p);
    p.activity = 'mirar';
    p.phase = 'hacer';
    p.left = 0.5 + this.rnd();
    this.setPose(p, 'pie');
  }

  // --- Decidir -------------------------------------------------------------------------

  private busy(p: SimPet): boolean {
    return p.activity === 'comer' || p.activity === 'caricia' || p.activity === 'llamada' || p.activity === 'acompanar' || !!p.mount || p.y > 0.05;
  }

  /** Muebles libres que cumplen `test`. */
  private available(p: SimPet, test: (d: PlaceItem) => boolean): Placed[] {
    const taken = new Set(this.pets.filter((o) => o !== p).map((o) => o.target));
    return this.items.filter((i) => {
      const d = placeableOf(i.itemId);
      return !!d && !taken.has(i.uid) && test(d);
    });
  }

  private choose(p: SimPet): void {
    const traits = speciesOf(p.species).personality;
    const others = this.pets.filter((o) => o !== p);
    const options = (Object.keys(ACTIVITIES) as AutonomousKind[]).map((kind) => {
      const a = ACTIVITIES[kind];
      let w = a.weight * traits[a.trait] * a.mood[p.mood];
      if (others.some((o) => o.activity === kind)) w *= BEHAVIOR.sameAsOther;
      if (p.last === kind) w *= BEHAVIOR.repeat;
      if (kind === 'dormir' && this.night) w *= BEHAVIOR.nightSleep;
      if (p.treated && (kind === 'pelota' || kind === 'juguete' || kind === 'amigo')) w *= BEHAVIOR.treatPlay;
      // Durante una actividad compartida las demás no se ponen delante ni alborotan.
      if (this.shared && (kind === 'camara' || kind === 'pelota' || kind === 'amigo' || kind === 'buscar-comida')) w = 0;
      if (!this.possible(p, kind)) w = 0;
      return { kind, w };
    });
    let r = this.rnd() * options.reduce((s, o) => s + o.w, 0);
    const pick = options.find((o) => o.w > 0 && (r -= o.w) <= 0)?.kind ?? 'pasear';
    const [a, b] = ACTIVITIES[pick].seconds;
    this.start(p, pick, a + this.rnd() * (b - a));
  }

  private possible(p: SimPet, kind: AutonomousKind): boolean {
    switch (kind) {
      case 'ventana':
      case 'camara':
        return !this.pets.some((o) => o !== p && o.activity === kind);
      case 'pelota':
        return this.balls.length > 0;
      case 'juguete':
        return this.available(p, (d) => d.group === 'juguetes' && d.use?.how === 'al-lado').length > 0;
      case 'mueble':
        return this.available(p, isRest).length > 0;
      case 'amigo':
        return this.pets.some((o) => o !== p && o.mood !== 'apatico' && !this.busy(o) && !o.friend && o.pose !== 'dormido');
      default:
        return true;
    }
  }

  private start(p: SimPet, kind: AutonomousKind, seconds: number): void {
    const pos = p.walker.character.position;
    const any = <T,>(l: T[]) => l[Math.floor(this.rnd() * l.length)];
    const use = (i: Placed) => {
      const d = placeableOf(i.itemId)!;
      if (d.flat) this.begin(p, kind, { x: i.x + (this.rnd() - 0.5) * 0.7, z: i.z + (this.rnd() - 0.5) * 0.5 }, seconds, this.rnd() < 0.6 ? CAMERA_LOOK : null, i.uid);
      else this.begin(p, kind, this.beside(i, pos), seconds, i, i.uid);
    };
    switch (kind) {
      case 'pasear':
        return this.begin(p, kind, this.randomSpot(), seconds, null);
      case 'mirar':
      case 'sentarse':
        this.begin(p, kind, pos, seconds, this.rnd() < 0.5 ? CAMERA_LOOK : this.randomSpot());
        return;
      case 'dormir': {
        const beds = this.available(p, (d) => d.group === 'camas');
        return beds.length ? use(any(beds)) : this.begin(p, kind, this.randomSpot(), seconds, null);
      }
      case 'ventana':
        return this.begin(p, kind, { x: WINDOW_SPOT.x + (this.rnd() - 0.5) * 0.8, z: WINDOW_SPOT.z }, seconds, { x: 0, z: -6 });
      case 'camara':
        return this.begin(p, kind, { x: (this.rnd() - 0.5) * 0.9, z: FRONT_SPOT.z }, seconds, CAMERA_LOOK);
      case 'pelota': {
        const b = any(this.balls);
        return this.begin(p, kind, { x: b.x, z: b.z }, seconds, null, b.uid);
      }
      case 'juguete':
        return use(any(this.available(p, (d) => d.group === 'juguetes' && d.use?.how === 'al-lado')));
      case 'mueble':
        return use(any(this.available(p, isRest)));
      case 'amigo': {
        const f = any(this.pets.filter((o) => o !== p && o.mood !== 'apatico' && !this.busy(o) && !o.friend && o.pose !== 'dormido'));
        const fp = f.walker.character.position;
        const mid = nearestWalkable(this.grid, { x: (pos.x + fp.x) / 2, z: (pos.z + fp.z) / 2 }) ?? pos;
        const side = pos.x <= fp.x ? -0.48 : 0.48;
        f.last = f.activity;
        this.begin(p, kind, { x: mid.x + side, z: mid.z }, seconds, { x: mid.x - side, z: mid.z });
        this.begin(f, kind, { x: mid.x - side, z: mid.z }, seconds + 0.6, { x: mid.x + side, z: mid.z });
        p.friend = f.id;
        f.friend = p.id;
        return;
      }
      case 'buscar-comida': {
        const bowls = this.available(p, (d) => d.use?.how === 'comer');
        if (bowls.length && this.rnd() < 0.6) return use(any(bowls));
        return this.begin(p, kind, { ...FRONT_SPOT }, seconds, CAMERA_LOOK);
      }
    }
  }

  private begin(p: SimPet, kind: ActivityKind, to: Vec2, seconds: number, look: Vec2 | null, target: string | null = null): void {
    if (p.activity === 'comer' && kind !== 'comer' && this.food?.petId === p.id) this.food = null;
    this.release(p);
    if (p.y > 0.05 || p.mount) {
      // Interrumpida mientras estaba subida a un mueble: baja de un salto y sigue andando.
      const position = nearestWalkable(this.grid, p.walker.character.position) ?? FRONT_SPOT;
      p.walker = { character: { position, facing: p.walker.character.facing }, path: [] };
      p.y = 0;
      p.mount = null;
    }
    const from = p.walker.character.position;
    const path = dist(from, to) < 0.12 ? [] : findPath(this.grid, from, to);
    p.walker = { character: p.walker.character, path };
    p.activity = kind;
    p.phase = 'ir';
    p.left = seconds;
    p.look = look && { x: look.x, z: look.z };
    p.target = target;
    this.setPose(p, 'pie');
  }

  /** Suelta el mueble y se despide de la otra mascota. */
  private release(p: SimPet, keepTarget = false): void {
    if (!keepTarget) p.target = null;
    const f = p.friend ? this.pet(p.friend) : undefined;
    if (f?.friend === p.id) {
      f.friend = null;
      if (f.activity === 'amigo') f.left = Math.min(f.left, 0.8);
    }
    p.friend = null;
  }

  private setPose(p: SimPet, pose: Pose): void {
    if (p.pose === pose) return;
    p.pose = pose;
    p.poseTime = 0;
  }

  private randomSpot(): Vec2 {
    const l = ROOM.walkLimit;
    const at = { x: (this.rnd() * 2 - 1) * l, z: -l + this.rnd() * (l + 1.9) };
    return nearestWalkable(this.grid, at) ?? FRONT_SPOT;
  }

  /** Punto libre desde el que usar un mueble: delante si se puede; si no, el lado más cercano. */
  private beside(i: Placed, from: Vec2): Vec2 {
    const d = placeableOf(i.itemId)!;
    const a = (i.rot * Math.PI) / 2;
    const reach = d.d / 2 + ROOM.petRadius + 0.12;
    if (d.group === 'cuencos' || d.group === 'juguetes' || d.group === 'mesas') {
      // Se usan desde cualquier lado: mejor desde detrás, para que se le vea la cara.
      const f = footprint(d, i.rot);
      const gapX = f.w / 2 + ROOM.petRadius + 0.12;
      const gapZ = f.d / 2 + ROOM.petRadius + 0.12;
      const sides = [{ x: i.x - gapX, z: i.z }, { x: i.x + gapX, z: i.z }].sort((p, q) => dist(p, from) - dist(q, from));
      const spot = [{ x: i.x, z: i.z - gapZ }, ...sides].find((p) => isWalkable(this.grid, p));
      if (spot) return spot;
    }
    const front = { x: i.x + Math.sin(a) * reach, z: i.z + Math.cos(a) * reach };
    if (isWalkable(this.grid, front)) return front;
    const cells = walkableCellsNear(this.grid, { center: i, ...footprint(d, i.rot) }, ROOM.petRadius + 0.35);
    cells.sort((p, q) => dist(p, from) - dist(q, from));
    return cells[0] ?? nearestWalkable(this.grid, i, from) ?? FRONT_SPOT;
  }

  private turnTo(p: SimPet, at: Vec2, dt: number): void {
    const c = p.walker.character;
    if (dist(c.position, at) < 0.05) return;
    const want = angleTo(c.position, at);
    const diff = Math.atan2(Math.sin(want - c.facing), Math.cos(want - c.facing));
    p.walker = { ...p.walker, character: { ...c, facing: c.facing + diff * Math.min(1, dt * 5) } };
  }

  // --- Pelotas -----------------------------------------------------------------------------

  private chase(p: SimPet): void {
    const b = this.balls.find((x) => x.uid === p.target);
    if (!b) {
      p.left = 0;
      return;
    }
    const pos = p.walker.character.position;
    const d = dist(pos, b);
    if (d < b.r + 0.42 && b.y < 0.6) {
      // Le da un toque: hacia delante y algo hacia el centro, para no arrinconarla.
      const away = angleTo(pos, b) + (this.rnd() - 0.5) * 0.9;
      const power = 1.5 + this.rnd() * 1.6;
      b.vx = Math.sin(away) * power - b.x * 0.35;
      b.vz = Math.cos(away) * power - b.z * 0.35;
      b.vy = 0.8 + this.rnd() * 1.3;
      p.walker = { character: { position: pos, facing: angleTo(pos, b) }, path: [] };
    }
    const end = p.walker.path.at(-1);
    if (!end || dist(end, b) > 0.35) p.walker = { character: p.walker.character, path: findPath(this.grid, pos, { x: b.x, z: b.z }) };
  }

  private stepBall(b: SimBall, dt: number): void {
    if (b.vx === 0 && b.vz === 0 && b.vy === 0 && b.y <= b.r) return;
    b.vy -= GRAVITY * dt;
    b.y += b.vy * dt;
    if (b.y <= b.r) {
      b.y = b.r;
      b.vy = Math.abs(b.vy) > 0.7 ? -b.vy * 0.55 : 0;
      const roll = Math.exp(-0.9 * dt);
      b.vx *= roll;
      b.vz *= roll;
    }
    const lim = ROOM.size / 2 - b.r;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    if (Math.abs(b.x) > lim) {
      b.x = Math.sign(b.x) * lim;
      b.vx *= -0.6;
    }
    if (b.z < -lim || b.z > 2.5) {
      b.z = b.z < 0 ? -lim : 2.5;
      b.vz *= -0.6;
    }
    // Rebota en los muebles: sale por el lado por el que menos ha entrado.
    for (const i of this.items) {
      const d = placeableOf(i.itemId);
      if (!d || d.flat || d.use?.how === 'pelota') continue;
      const f = footprint(d, i.rot);
      const ox = f.w / 2 + b.r - Math.abs(b.x - i.x);
      const oz = f.d / 2 + b.r - Math.abs(b.z - i.z);
      if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) {
        const s = Math.sign(b.x - i.x) || 1;
        b.x += s * ox;
        b.vx = s * Math.abs(b.vx) * 0.6;
      } else {
        const s = Math.sign(b.z - i.z) || 1;
        b.z += s * oz;
        b.vz = s * Math.abs(b.vz) * 0.6;
      }
    }
    if (b.vy === 0 && Math.hypot(b.vx, b.vz) < 0.06) b.vx = b.vz = 0;
  }

  /** Dos mascotas en el suelo no se atraviesan: se apartan un poco. */
  private separate(): void {
    const min = ROOM.petRadius * 2 + 0.12;
    for (let i = 0; i < this.pets.length; i++) {
      for (let j = i + 1; j < this.pets.length; j++) {
        const a = this.pets[i];
        const b = this.pets[j];
        if (a.y > 0.05 || b.y > 0.05 || a.mount || b.mount) continue;
        const pa = a.walker.character.position;
        const pb = b.walker.character.position;
        const d = dist(pa, pb);
        if (d >= min) continue;
        const ang = d < 1e-3 ? this.rnd() * 6.28 : angleTo(pa, pb);
        const push = (min - d) / 2;
        const move = (p: SimPet, s: number) => {
          const c = p.walker.character;
          const to = { x: c.position.x + Math.sin(ang) * push * s, z: c.position.z + Math.cos(ang) * push * s };
          if (isWalkable(this.grid, to)) p.walker = { ...p.walker, character: { ...c, position: to } };
        };
        move(a, -1);
        move(b, 1);
      }
    }
  }
}

/** ¿Está `p` a menos de `r` de la línea que va de `a` a `b`, sin contar lo que queda detrás de `a`? */
export function between(p: Vec2, a: Vec2, b: Vec2, r: number): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1);
  return t > 0.05 && t < 1.2 && Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) < r;
}

/** Muebles que se usan para estar un rato: todo menos cuencos, pelotas y juguetes. */
function isRest(d: PlaceItem): boolean {
  return d.group !== 'juguetes' && (d.use?.how === 'encima' || d.use?.how === 'al-lado');
}
