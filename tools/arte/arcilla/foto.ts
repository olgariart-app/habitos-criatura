// Fotos de la prueba: /tools/arte/arcilla/foto.html
import { studio } from './estudio';
import type { Id } from './formas';
import { piece } from './pieza';

const s = studio(document.getElementById('c') as HTMLCanvasElement);
const urls = import.meta.glob<string>('./modelos/*.glb', { eager: true, query: '?url', import: 'default' });
const all = Object.fromEntries(await Promise.all((['gato', 'perro', 'conejo', 'zorro'] as Id[]).map(async (id) => [id, await piece(urls[`./modelos/${id}.glb`], id)] as const)));
for (const p of Object.values(all)) s.scene.add(p.root);
type Shot = { w: number; h: number; from: number[]; to: number[]; fov?: number; show: { id: Id; x?: number; z?: number; turn?: number }[] };
Object.assign(window, {
  shot(o: Shot) {
    for (const p of Object.values(all)) p.root.visible = false;
    for (const q of o.show) { const r = all[q.id].root; r.visible = true; r.position.set(q.x ?? 0, 0, q.z ?? 0); r.rotation.y = q.turn ?? 0; }
    s.gl.setPixelRatio(1);
    s.gl.setSize(o.w, o.h);
    s.camera.aspect = o.w / o.h;
    s.camera.fov = o.fov ?? 22;
    s.camera.position.set(o.from[0], o.from[1], o.from[2]);
    s.camera.lookAt(o.to[0], o.to[1], o.to[2]);
    s.camera.updateProjectionMatrix();
    s.gl.render(s.scene, s.camera);
    return s.gl.domElement.toDataURL('image/jpeg', 0.92);
  },
});
