// CÁMARA. Está dentro de la habitación, a la altura de los ojos de la mascota y un poco inclinada
// hacia abajo. Sigue con suavidad a la mascota elegida; solo se eleva al decorar.
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { ROOM } from '../../core/game/room';
import type { ViewMode } from '../../core/game/view';

export type CameraSubject = { x: number; y: number; z: number; /** Altura de los ojos. */ eye: number; /** Hacia dónde mira. */ facing: number };
type Shot = { pos: Vector3; at: Vector3; fov: number };

const RAD = Math.PI / 180;
/** Ángulo vertical que deja ver `width` metros de ancho a una distancia. */
const fovFor = (width: number, d: number, aspect: number) => (2 * Math.atan(width / (2 * d * aspect))) / RAD;

function shotFor(mode: ViewMode, s: CameraSubject | null, aspect: number, covered: number): Shot {
  if (mode === 'decorar') {
    const fov = MathUtils.clamp(fovFor(6.5, 8.6, aspect), 40, 76);
    return { pos: new Vector3(0, 7.9, 4.5), at: new Vector3(0, 0, -0.35), fov };
  }
  if (mode === 'amplia' || !s) return { pos: new Vector3(s ? s.x * 0.5 : 0, 1.35, 5.1), at: new Vector3(s ? s.x * 0.7 : 0, 0.5, 0), fov: MathUtils.clamp(fovFor(3.6, 4.7, aspect), 50, 74) };
  if (mode === 'cerca') {
    const d = 1.75 + covered; // con un panel abierto queda menos sitio: un poco más lejos
    // Delante de la mascota o, si está de espaldas, a un lado; nunca al otro lado de la pared.
    const turn = Math.atan2(Math.sin(s.facing), Math.cos(s.facing));
    const side = Math.sign(turn) || 1;
    const a = Math.abs(turn) < 0.9 ? turn * 0.75 : side * Math.min(1.15, Math.abs(turn) * 0.75);
    const lim = ROOM.size / 2 - 0.3;
    let x = s.x + Math.sin(a) * d;
    if (Math.abs(x) > lim) x = Math.abs(s.x - Math.sin(a) * d) < lim && Math.abs(turn) > 2 ? s.x - Math.sin(a) * d : Math.sign(x) * lim;
    const z = s.z + Math.sqrt(Math.max(0.6, d * d - (x - s.x) ** 2));
    return { pos: new Vector3(x, s.y + s.eye + 0.2, z), at: new Vector3(s.x, s.y + s.eye * 0.82, s.z), fov: MathUtils.clamp(fovFor(1.42 + covered * 0.7, d, aspect), 40, 70) };
  }
  const z = MathUtils.clamp(s.z + 2.9, 2.5, 4.5);
  const pos = new Vector3(s.x * 0.55, 1.0 + s.y * 0.5, z);
  const d = Math.hypot(pos.x - s.x, z - s.z);
  // Al alejarse la mascota, la vista se cierra un poco para no perderla.
  const fov = MathUtils.clamp(fovFor(Math.max(1.75, 0.42 * d), d, aspect), 40, 66);
  return { pos, at: new Vector3(s.x, s.y + s.eye * 0.75, s.z), fov };
}

export class CameraRig {
  private pos = new Vector3(0, 1.3, 4.7);
  private at = new Vector3(0, 0.6, 0);
  private fov = 60;
  private yaw = 0;
  private pitch = 0;
  private idle = 99;
  private settled = false;
  covered = 0;

  constructor(private camera: PerspectiveCamera) {}

  /** Mirar alrededor arrastrando el dedo. */
  lookAround(dx: number, dy: number): void {
    this.yaw = MathUtils.clamp(this.yaw + dx * 0.0042, -1.25, 1.25);
    this.pitch = MathUtils.clamp(this.pitch + dy * 0.0026, -0.38, 0.38);
    this.idle = 0;
  }

  /** Coloca la cámara directamente en su sitio, sin recorrido. */
  snap(): void {
    this.settled = false;
  }

  update(dt: number, mode: ViewMode, subject: CameraSubject | null, held: boolean): void {
    const cam = this.camera;
    const wide = cam.aspect > 1.1; // en pantallas anchas el panel va a un lado
    const shot = shotFor(mode, subject, cam.aspect, wide ? 0 : this.covered);
    const k = this.settled ? 1 - Math.exp(-dt * (mode === 'cerca' ? 3.4 : 2.6)) : 1;
    this.settled = true;
    this.pos.lerp(shot.pos, k);
    this.at.lerp(shot.at, this.settled && k < 1 ? 1 - Math.exp(-dt * 3.6) : 1);
    this.fov += (shot.fov - this.fov) * k;

    // Tras un rato sin tocar, la mirada vuelve despacio a la mascota.
    this.idle = held ? 0 : this.idle + dt;
    if (mode === 'decorar' || this.idle > 4.5) {
      const back = Math.exp(-dt * (mode === 'decorar' ? 6 : 1.6));
      this.yaw *= back;
      this.pitch *= back;
    }
    cam.position.copy(this.pos);
    cam.fov = this.fov;
    // Un panel tapa la parte de abajo: el centro de la imagen sube lo mismo.
    const shift = this.covered * 0.5;
    if (shift > 0.005) cam.setViewOffset(cam.aspect * 1000, 1000, wide ? shift * 740 * cam.aspect : 0, wide ? 0 : shift * 1000, cam.aspect * 1000, 1000);
    else if (cam.view) cam.clearViewOffset();
    cam.lookAt(this.at);
    if (this.yaw || this.pitch) {
      cam.rotation.reorder('YXZ');
      cam.rotation.y += this.yaw;
      cam.rotation.x = MathUtils.clamp(cam.rotation.x + this.pitch, -1.2, 0.7);
    }
    cam.updateProjectionMatrix();
  }
}
