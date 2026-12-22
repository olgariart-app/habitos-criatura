// Pequeñas señales flotantes: destellos al acariciar y «z» al dormir. Un grupo fijo de piezas
// que se reutilizan.
import * as THREE from 'three';
import { paint } from '../models/build';

type Kind = 'brillo' | 'sueño';
type Bit = { sprite: THREE.Sprite; life: number; total: number; vx: number; vy: number; size: number };
const COLORS = ['#f3c46b', '#70c9ae', '#a98ae8', '#7195f5'];

export class Particles {
  readonly group = new THREE.Group();
  private bits: Bit[] = [];
  private maps: Record<Kind, THREE.Texture>;
  private next = 0;

  constructor() {
    this.maps = {
      brillo: paint(64, 64, (c) => {
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.moveTo(32, 3);
        c.quadraticCurveTo(35, 29, 61, 32);
        c.quadraticCurveTo(35, 35, 32, 61);
        c.quadraticCurveTo(29, 35, 3, 32);
        c.quadraticCurveTo(29, 29, 32, 3);
        c.fill();
      }),
      sueño: paint(64, 64, (c) => {
        c.strokeStyle = '#ffffff';
        c.lineWidth = 9;
        c.lineCap = c.lineJoin = 'round';
        c.stroke(new Path2D('M18 17h28L18 47h28'));
      }),
    };
    for (let i = 0; i < 14; i++) {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: this.maps.brillo }));
      sprite.visible = false;
      this.group.add(sprite);
      this.bits.push({ sprite, life: 0, total: 1, vx: 0, vy: 0, size: 0 });
    }
  }

  emit(kind: Kind, x: number, y: number, z: number): void {
    const b = this.bits[this.next++ % this.bits.length];
    b.sprite.material.map = this.maps[kind];
    b.sprite.material.color.set(kind === 'sueño' ? '#8d86d6' : COLORS[this.next % COLORS.length]);
    b.sprite.position.set(x, y, z);
    b.sprite.visible = true;
    b.total = b.life = kind === 'sueño' ? 2.4 : 1;
    b.vx = kind === 'sueño' ? 0.07 : (Math.random() - 0.5) * 0.25;
    b.vy = kind === 'sueño' ? 0.2 : 0.35;
    b.size = kind === 'sueño' ? 0.13 : 0.1 + Math.random() * 0.06;
  }

  update(dt: number, camera: THREE.Camera): void {
    for (const b of this.bits) {
      if (b.life <= 0) continue;
      b.life -= dt;
      const k = 1 - b.life / b.total;
      b.sprite.visible = b.life > 0;
      b.sprite.position.x += b.vx * dt;
      b.sprite.position.y += b.vy * dt;
      b.sprite.material.opacity = Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.2);
      b.sprite.scale.setScalar(b.size * (0.6 + k * 0.6) * Math.min(1, camera.position.distanceTo(b.sprite.position) / 1.6));
    }
  }

  dispose(): void {
    this.bits.forEach((b) => b.sprite.material.dispose());
    Object.values(this.maps).forEach((m) => m.dispose());
  }
}
