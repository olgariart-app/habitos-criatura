// Los objetos de la muestra junto a una mascota de la app: /tools/arte/foto.html?m=gato
import { defaultLook } from '../../src/core/game/catalog/species';
import { load, sculpted, type SculptedId } from '../../src/game/models/pets/sculpted';
import { stage } from './estudio';

const s = stage(document.getElementById('c') as HTMLCanvasElement);
const kind = (new URLSearchParams(location.search).get('m') ?? 'gato') as SculptedId;
await load(kind);
const pet = sculpted(kind, defaultLook(kind))!;
pet.root.scale.setScalar(1 / 1.6);
pet.hips.position.y = pet.shape.hipY;
s.scene.add(pet.root);
const arte = {
  pet, ...s,
  shot(o: { w?: number; h?: number; from: [number, number, number]; to: [number, number, number]; fov?: number }) {
    s.gl.setPixelRatio(1);
    s.gl.setSize(o.w ?? 640, o.h ?? 640);
    s.camera.aspect = (o.w ?? 640) / (o.h ?? 640);
    s.camera.fov = o.fov ?? 26;
    s.camera.position.set(...o.from);
    s.camera.lookAt(...o.to);
    s.camera.updateProjectionMatrix();
    s.gl.render(s.scene, s.camera);
    return s.gl.domElement.toDataURL('image/png');
  },
};
Object.assign(window, { arte });
