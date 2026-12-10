// Contact sheet for checking frames (not part of the app).
//   ?rec=I                 one record, all frames
//   ?a=I&b=IV&off=9        a bottom and a top record superimposed, top shifted by off
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FRAMES, DESIGN_W, DESIGN_H } from '../src/data/player';
import { RECORD_MAP } from '../src/data/records';
import type { RecordId } from '../src/data/types';
import { getKit } from '../src/engine/kit';
import { resolveFrames } from '../src/engine/frames';

const q = new URLSearchParams(location.search);
const a = (q.get('a') ?? q.get('rec') ?? 'I') as RecordId;
const b = q.get('b') as RecordId | null;
const off = parseInt(q.get('off') ?? '0', 10);
const cols = parseInt(q.get('cols') ?? '12', 10);
const from = parseInt(q.get('from') ?? '0', 10);
const count = parseInt(q.get('n') ?? String(FRAMES), 10);

const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(2);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#050506');
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const key = new THREE.DirectionalLight('#fff3e0', 2.2);
key.position.set(0.6, 2, 3);
scene.add(key, new THREE.HemisphereLight('#bbb', '#222', 0.5));

const kit = getKit();
const mats = (id: RecordId) => {
  const c = RECORD_MAP[id];
  return {
    figureMat: new THREE.MeshStandardMaterial({ color: c.tint, metalness: 0.02, roughness: 0.78 }),
    accentMat: new THREE.MeshStandardMaterial({ color: c.accent, metalness: 1, roughness: 0.35 }),
  };
};
const ma = mats(a);
const mb = b ? mats(b) : null;
const fa = resolveFrames(RECORD_MAP[a].frames);
const fb = b ? resolveFrames(RECORD_MAP[b].frames) : null;
const wrap = (k: number) => ((k % FRAMES) + FRAMES) % FRAMES;

const rows = Math.ceil(count / cols);
const cw = DESIGN_W * 1.06, ch = DESIGN_H * 1.06;
for (let i = 0; i < count; i++) {
  const k = wrap(from + i);
  const g = new THREE.Group();
  g.position.set((i % cols) * cw, -Math.floor(i / cols) * ch, 0);
  const slab = new THREE.Mesh(kit.geo.box, kit.mat.plate);
  slab.scale.set(DESIGN_W, DESIGN_H, 0.02);
  slab.position.z = -0.012;
  g.add(slab);
  const ca = fa(k, { kit, ...ma, enter: RECORD_MAP[a].balloon });
  if (RECORD_MAP[a].tier === 'overlay') ca.scale.x = -1;
  g.add(ca);
  if (fb && mb && b) {
    const cb = fb(wrap(k + off), { kit, ...mb, enter: RECORD_MAP[b].balloon });
    cb.scale.x = -1;
    g.add(cb);
  }
  scene.add(g);
}
const totalW = cols * cw, totalH = rows * ch;
const aspect = W / H;
const viewH = Math.max(totalH, totalW / aspect) * 1.02;
const cam = new THREE.OrthographicCamera(-viewH * aspect / 2, viewH * aspect / 2, viewH / 2, -viewH / 2, 0.01, 20);
cam.position.set(totalW / 2 - cw / 2, -totalH / 2 + ch / 2, 5);
scene.add(cam);
renderer.render(scene, cam);
(window as unknown as { done: boolean }).done = true;
