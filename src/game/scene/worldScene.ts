// ESCENA de «Mi mundo»: crea los objetos 3D a partir de los datos y, en cada fotograma, los
// coloca según el simulador. No decide nada: las reglas están en core/game.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { placeableOf, type WearSlot } from '../../core/game/catalog/items';
import { footprint, ROOM, type Placed, type Room } from '../../core/game/room';
import { between, type PetSim } from '../../core/game/petSim';
import type { Vec2 } from '../../core/game/types';
import type { ViewMode, ViewPet } from '../../core/game/view';
import { disposeObject } from '../engine/dispose';
import { itemOf } from '../../core/game/catalog/items';
import { paint } from '../models/build';
import { foodModel, type FoodModel } from '../models/food';
import { furniture } from '../models/furniture';
import { animatePet, type Animator } from '../models/petAnimator';
import { petModel, type PetModel } from '../models/petModels';
import { forgetFailures, isLoaded, load } from '../models/pets/sculpted';
import { roomShell, type RoomShell } from '../models/roomShell';
import { wear } from '../models/wearables';
import { CameraRig } from './cameraRig';
import { Particles } from './particles';

type PetNode = { model: PetModel; animator: Animator; worn: Map<WearSlot, { id: string; remove(): void }>; blob: THREE.Mesh; puff: number; fade: number };
type ItemNode = { placed: Placed; object: THREE.Object3D; height: number; hidden: boolean };
export type Pick = { kind: 'mascota' | 'pelota' | 'objeto'; id: string } | { kind: 'suelo'; at: Vec2 } | null;

const REACH = 0.52; // radio de toque alrededor de una mascota

export class WorldScene {
  readonly rig: CameraRig;
  mode: ViewMode = 'seguir';
  focusId: string | null = null;
  held = false;
  air: (() => number) | null = null;
  /** El dispositivo no llega: menos capas de textura. */
  coarse = false;
  private root = new THREE.Group();
  private shell: RoomShell | null = null;
  private styleKey = '';
  private items = new Map<string, ItemNode>();
  private pets = new Map<string, PetNode>();
  private balls = new Map<string, { mesh: THREE.Object3D; x: number; z: number; spin: THREE.Quaternion }>();
  private served: { key: string; model: FoodModel } | null = null;
  private blobMap: THREE.Texture;
  private marker: THREE.Mesh;
  private particles: Particles;
  private hemi = new THREE.HemisphereLight('#ffffff', '#cdbfae', 1);
  private key = new THREE.DirectionalLight('#fff4e2', 2);
  /** Dos luces fijas: lámparas o neones. Cambiar cuántas hay recompilaría los materiales. */
  private accents = [new THREE.PointLight('#ffd9a0', 0, 7, 1.6), new THREE.PointLight('#ffd9a0', 0, 7, 1.6)];
  private daylight = 1;
  private room: Room | null = null;
  private time = 0;
  private wayAt = 0;
  private env: THREE.Texture;
  private ray = new THREE.Raycaster();

  constructor(
    private gl: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private sim: PetSim,
  ) {
    const pmrem = new THREE.PMREMGenerator(gl);
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = this.env;
    scene.add(this.root);
    this.rig = new CameraRig(camera);

    const { key } = this;
    key.position.set(-2.6, 6.5, 5);
    key.target.position.set(0, 0, -0.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 14 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 5;
    this.root.add(this.hemi, key, key.target, ...this.accents);

    this.blobMap = paint(64, 64, (c) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 64, 64);
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    });
    this.marker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthTest: false, toneMapped: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.renderOrder = 5;
    this.marker.visible = false;
    this.particles = new Particles();
    this.root.add(this.marker, this.particles.group);
  }

  // --- Contenido -----------------------------------------------------------------------

  setRoom(room: Room): void {
    this.room = room;
    const key = JSON.stringify(room.style);
    if (key !== this.styleKey) {
      this.shell?.dispose();
      this.shell = roomShell(room.style);
      this.root.add(this.shell.group);
      this.styleKey = key;
      this.applyLight();
    }
    const seen = new Set(room.items.map((i) => i.uid));
    for (const [uid, n] of this.items) {
      if (seen.has(uid) && n.placed.itemId === room.items.find((i) => i.uid === uid)?.itemId) continue;
      n.object.removeFromParent();
      disposeObject(n.object);
      this.items.delete(uid);
    }
    for (const p of room.items) {
      const def = placeableOf(p.itemId);
      if (!def) continue;
      let n = this.items.get(p.uid);
      if (!n) {
        const object = furniture(p.itemId, def.w, def.d);
        const height = new THREE.Box3().setFromObject(object).max.y;
        if (!def.flat && def.use?.how !== 'pelota') object.add(this.blob(def.w * 1.35, def.d * 1.45, 0.4));
        n = { placed: p, object, height, hidden: false };
        this.items.set(p.uid, n);
        this.root.add(object);
      }
      n.placed = p;
      n.object.position.set(p.x, def.use?.how === 'pelota' ? def.w / 2 : 0, p.z);
      n.object.rotation.y = (p.rot * Math.PI) / 2;
    }
    this.placeAccents();
  }

  /** Falta descargar el modelo de alguna mascota. */
  loading = false;
  private wanted: ViewPet[] = [];
  private gone = false;

  setPets(all: ViewPet[]): void {
    this.wanted = all;
    const missing = all.map((p) => p.variety).filter((s) => !isLoaded(s));
    this.loading = missing.length > 0;
    for (const s of new Set(missing)) void load(s).then(() => !this.gone && this.setPets(this.wanted));
    const list = all.filter((p) => isLoaded(p.variety));
    const seen = new Set(list.map((p) => p.id));
    for (const [id, n] of this.pets) {
      if (seen.has(id)) continue;
      n.model.root.removeFromParent();
      n.model.dispose();
      this.pets.delete(id);
    }
    list.forEach((p, i) => {
      let n = this.pets.get(p.id);
      if (!n) {
        const model = petModel(p.variety);
        model.root.add(this.blob(0.95, 0.95, 0.5));
        n = { model, animator: animatePet(model, i * 1.7 + 0.6), worn: new Map(), blob: model.root.children.at(-1) as THREE.Mesh, puff: 0, fade: 1 };
        this.pets.set(p.id, n);
        this.root.add(model.root);
      }
      for (const slot of ['cabeza', 'gafas', 'cuello'] as WearSlot[]) {
        const want = p.worn[slot];
        const has = n.worn.get(slot);
        if (has?.id === want) continue;
        has?.remove();
        n.worn.delete(slot);
        if (want) n.worn.set(slot, { id: want, remove: wear(n.model, slot, want) });
      }
    });
  }

  setDaylight(k: number): void {
    this.daylight = k;
    this.applyLight();
  }

  /** Marca el objeto elegido al decorar. */
  setEdit(edit: { uid: string | null; valid: boolean } | undefined): void {
    const p = edit?.uid ? this.items.get(edit.uid)?.placed : undefined;
    const def = p && placeableOf(p.itemId);
    this.marker.visible = !!def;
    if (!p || !def) return;
    const f = footprint(def, p.rot);
    this.marker.scale.set(f.w + 0.14, f.d + 0.14, 1);
    this.marker.position.set(p.x, 0.05, p.z);
    (this.marker.material as THREE.MeshBasicMaterial).color.set(edit!.valid ? '#70c9ae' : '#f0715f');
  }

  private blob(w: number, d: number, opacity: number): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ alphaMap: this.blobMap, color: '#2b2440', transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.036;
    m.renderOrder = 1;
    return m;
  }

  // --- Luz ---------------------------------------------------------------------------------

  private applyLight(): void {
    const style = this.room?.style.luz ?? 'luz-natural';
    const k = this.daylight;
    const mix = (night: string, day: string) => new THREE.Color(night).lerp(new THREE.Color(day), k);
    const warm = style === 'luz-calida';
    const neon = style === 'luz-neon';
    const studio = style === 'luz-estudio';
    // De noche la habitación se queda en penumbra agradable: las mascotas se ven siempre bien.
    this.hemi.color.copy(studio ? new THREE.Color('#ffffff') : warm ? mix('#e8b98c', '#ffe6c4') : mix('#8d97d8', '#ffffff'));
    this.hemi.groundColor.copy(warm ? mix('#8a5f55', '#d9b592') : mix('#5d5a86', '#d6c8b6'));
    this.hemi.intensity = studio ? 1.12 : 0.85 + 0.32 * k - (neon ? 0.15 : 0);
    this.key.color.copy(studio ? new THREE.Color('#ffffff') : warm ? mix('#ffc083', '#ffdcae') : mix('#ffd3a0', '#fff2df'));
    this.key.intensity = studio ? 2.5 : 1.6 + 0.7 * k - (neon ? 0.35 : 0);
    this.scene.environmentIntensity = 0.26 + 0.16 * (studio ? 1 : k);
    this.shell?.setDaylight(k);
    this.placeAccents();
    this.gl.shadowMap.needsUpdate = true;
  }

  private placeAccents(): void {
    const [a, b] = this.accents;
    const lamps = [...this.items.values()].filter((n) => n.object.userData.light);
    if (this.room?.style.luz === 'luz-neon') {
      a.color.set('#a98ae8');
      a.position.set(-2.5, 2.2, -1.6);
      b.color.set('#f39486');
      b.position.set(2.5, 1.6, 0.2);
      a.intensity = b.intensity = 9;
      return;
    }
    [a, b].forEach((l, i) => {
      const n = lamps[i];
      l.color.set('#ffd59a');
      l.intensity = n ? 3 + 5 * (1 - this.daylight) : 0;
      if (n) l.position.set(n.placed.x, n.object.userData.light as number, n.placed.z);
    });
  }

  // --- Cada fotograma --------------------------------------------------------------------------

  update(dt: number): void {
    this.time += dt;
    const { sim, time } = this;
    const editing = this.mode === 'decorar';
    if (!editing) sim.step(dt);
    const air = this.air?.() ?? 0;
    for (const p of sim.pets) {
      const n = this.pets.get(p.id);
      if (!n) continue;
      n.model.root.visible = !editing && n.fade > 0.05;
      if (editing) continue;
      n.model.setDetail?.(!this.coarse && p.id === (this.focusId ?? sim.pets[0].id) && this.mode !== 'amplia');
      n.animator.update(p, dt, time, air);
      n.blob.position.y = 0.036 - p.y;
      n.blob.visible = p.y < 0.6;
      n.puff -= dt;
      if (n.puff <= 0) {
        const { x, z } = p.walker.character.position;
        if (p.activity === 'caricia' || (p.treated && p.pose === 'feliz')) {
          this.particles.emit('brillo', x + (Math.random() - 0.5) * 0.8, p.y + 0.75 + Math.random() * 0.3, z + 0.2);
          n.puff = 0.32;
        } else if (p.pose === 'dormido') {
          this.particles.emit('sueño', x + 0.25, p.y + 0.62, z + 0.25);
          n.puff = 1.9;
        } else n.puff = 0.3;
      }
    }
    this.updateBalls(editing);
    this.updateFood(editing);
    this.particles.update(dt, this.camera);
    if (this.shell) this.shell.setElevated(editing);
    this.rig.update(dt, this.mode, this.subject(), this.held);
    if (!editing) this.clearSight(dt);
    else for (const n of this.items.values()) this.setHidden(n, false);
  }

  /** El plato servido, que se vacía a medida que comen. */
  private updateFood(editing: boolean): void {
    const f = this.sim.food;
    const key = f ? `${f.petId}:${f.item}:${f.inBowl}` : '';
    if (this.served && this.served.key !== key) {
      this.served.model.root.removeFromParent();
      this.served.model.dispose();
      this.served = null;
    }
    const item = f && itemOf(f.item);
    if (!f || item?.kind !== 'comida') return;
    if (!this.served) {
      this.served = { key, model: foodModel(item, !f.inBowl) };
      this.root.add(this.served.model.root);
    }
    const { root, eat } = this.served.model;
    root.visible = !editing;
    root.position.set(f.x, f.y, f.z);
    eat(f.amount);
  }

  /** Lo que sigue la cámara; `one`: siempre la mascota elegida, también en la vista amplia. */
  private subject(one = false) {
    const p = (this.focusId && this.sim.pet(this.focusId)) || this.sim.pets[0];
    const n = p && this.pets.get(p.id);
    if (!p || !n) return null;
    let { x, z } = p.walker.character.position;
    if (this.mode === 'amplia' && !one) {
      // Vista amplia: centrada en el grupo.
      const all = this.sim.pets.map((o) => o.walker.character.position);
      x = all.reduce((s, o) => s + o.x, 0) / all.length;
      z = all.reduce((s, o) => s + o.z, 0) / all.length;
    }
    const lying = p.pose === 'dormido' || p.pose === 'tumbado' ? 0.62 : p.pose === 'comer' ? 0.6 : 1;
    return { x, z, y: p.y, facing: p.walker.character.facing, eye: (n.model.shape.hipY + n.model.shape.headY) * lying };
  }

  private updateBalls(editing: boolean): void {
    for (const b of this.sim.balls) {
      const mesh = this.items.get(b.uid)?.object;
      if (!mesh || editing) continue;
      let s = this.balls.get(b.uid);
      if (!s) this.balls.set(b.uid, (s = { mesh, x: b.x, z: b.z, spin: new THREE.Quaternion() }));
      const dx = b.x - s.x;
      const dz = b.z - s.z;
      const d = Math.hypot(dx, dz);
      if (d > 1e-5 && d < 0.6) s.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(dz / d, 0, -dx / d), d / b.r));
      s.x = b.x;
      s.z = b.z;
      mesh.position.set(b.x, b.y, b.z);
      mesh.quaternion.copy(s.spin);
    }
    for (const uid of this.balls.keys()) if (!this.items.has(uid)) this.balls.delete(uid);
  }

  /** Si un mueble alto queda entre la cámara y la mascota, se vuelve casi transparente. */
  private clearSight(dt: number): void {
    const s = this.subject(true);
    const c = this.camera.position;
    const focus = (this.focusId && this.sim.pet(this.focusId)) || this.sim.pets[0];
    // Las otras mascotas se apartan andando; mientras tanto se desvanecen.
    if (focus && this.mode !== 'amplia' && this.time > this.wayAt) {
      this.wayAt = this.time + 0.7;
      this.sim.makeWay(focus.id, { x: c.x, z: c.z });
    }
    for (const p of this.sim.pets) {
      const n = this.pets.get(p.id);
      if (!n) continue;
      const blocks = p !== focus && this.mode !== 'amplia' && !!s && between(p.walker.character.position, s, c, 0.5);
      const fade = n.fade + ((blocks ? 0 : 1) - n.fade) * (1 - Math.exp(-dt * 7));
      this.setFade(n, blocks || fade < 0.98 ? fade : 1);
    }
    for (const n of this.items.values()) {
      const def = placeableOf(n.placed.itemId)!;
      let blocks = false;
      if (s && n.height > 0.42) {
        const { x, z } = n.placed;
        const dx = s.x - c.x;
        const dz = s.z - c.z;
        const t = ((x - c.x) * dx + (z - c.z) * dz) / (dx * dx + dz * dz || 1);
        const off = Math.hypot(c.x + dx * t - x, c.z + dz * t - z);
        const lineY = c.y + (s.y + s.eye - c.y) * t;
        blocks = t > -0.15 && t < 0.9 && off < Math.max(def.w, def.d) / 2 + 0.2 && n.height > lineY - 0.35;
      }
      this.setHidden(n, blocks);
    }
  }
  private setFade(n: PetNode, fade: number): void {
    if (n.fade === fade) return;
    const flip = (n.fade === 1) !== (fade === 1);
    n.fade = fade;
    n.model.root.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || o === n.blob) return;
      m.userData.solid ??= m.opacity;
      m.opacity = m.userData.solid * fade;
      if (!flip) return;
      m.userData.clear ??= m.transparent;
      m.transparent = fade < 1 || m.userData.clear;
      m.needsUpdate = true;
    });
  }
  private setHidden(n: ItemNode, hidden: boolean): void {
    if (n.hidden === hidden) return;
    n.hidden = hidden;
    n.object.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m) return;
      const was = (m.userData.before ??= { transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite });
      m.transparent = hidden || was.transparent;
      m.opacity = hidden ? was.opacity * 0.16 : was.opacity;
      m.depthWrite = hidden ? false : was.depthWrite;
      m.needsUpdate = true;
    });
  }

  // --- Qué hay bajo el dedo ------------------------------------------------------------------------

  /** `x`, `y`: posición en la pantalla de −1 a 1. */
  pick(x: number, y: number): Pick {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const { ray } = this.ray;
    if (this.mode === 'decorar') {
      const hits = this.ray.intersectObjects([...this.items.values()].map((n) => n.object), true);
      // Lo que está encima de una alfombra tiene preferencia sobre ella.
      const owner = (o: THREE.Object3D) => [...this.items.values()].find((n) => { let c: THREE.Object3D | null = o; while (c && c !== n.object) c = c.parent; return !!c; });
      const found = hits.map((h) => owner(h.object)).filter((n): n is ItemNode => !!n);
      const best = found.find((n) => !placeableOf(n.placed.itemId)?.flat) ?? found[0];
      if (best) return { kind: 'objeto', id: best.placed.uid };
      return this.floorAt(x, y);
    }
    let best: Pick = null;
    let near = Infinity;
    const center = new THREE.Vector3();
    const test = (r: number, pick: Pick) => {
      const d = center.clone().sub(ray.origin).dot(ray.direction);
      if (d > 0 && d < near && ray.distanceToPoint(center) < r) {
        near = d;
        best = pick;
      }
    };
    for (const b of this.sim.balls) {
      center.set(b.x, b.y, b.z);
      test(b.r + 0.12, { kind: 'pelota', id: b.uid });
    }
    for (const p of this.sim.pets) {
      const { x: px, z: pz } = p.walker.character.position;
      center.set(px, p.y + 0.5, pz);
      test(REACH, { kind: 'mascota', id: p.id });
    }
    return best ?? this.floorAt(x, y);
  }

  floorAt(x: number, y: number): Pick {
    this.ray.setFromCamera(new THREE.Vector2(x, y), this.camera);
    const at = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (!at || Math.abs(at.x) > ROOM.size / 2 || Math.abs(at.z) > ROOM.size / 2) return null;
    return { kind: 'suelo', at: { x: at.x, z: at.z } };
  }

  /** Punto de pantalla de un objeto (−1 a 1), para las pruebas y los controles. */
  project(x: number, y: number, z: number): Vec2 {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: v.x, z: v.y };
  }

  dispose(): void {
    this.gone = true;
    forgetFailures();
    this.shell?.dispose();
    this.particles.dispose();
    this.pets.forEach((n) => n.model.dispose());
    disposeObject(this.root);
    this.root.removeFromParent();
    this.blobMap.dispose();
    this.env.dispose();
    this.scene.environment = null;
  }
}
