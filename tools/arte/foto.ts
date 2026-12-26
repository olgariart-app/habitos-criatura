import { stage } from './estudio';
import { fox } from './mascotaViva';
const s = stage(document.getElementById('c') as HTMLCanvasElement);
const f = await fox(await (await fetch('/tools/arte/mascota.glb')).arrayBuffer());
s.scene.add(f.root);
const arte = {
  fox: f, ...s,
  shot(o: { w?: number; h?: number; from: [number, number, number]; to: [number, number, number]; t?: number; fov?: number }) {
    s.gl.setPixelRatio(1);
    s.gl.setSize(o.w ?? 640, o.h ?? 640);
    s.camera.aspect = (o.w ?? 640) / (o.h ?? 640);
    s.camera.fov = o.fov ?? 26;
    s.camera.position.set(...o.from);
    s.camera.lookAt(...o.to);
    s.camera.updateProjectionMatrix();
    f.update(o.t ?? 0.5);
    s.gl.render(s.scene, s.camera);
    return s.gl.domElement.toDataURL('image/png');
  },
};
Object.assign(window, { arte });
