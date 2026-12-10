import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { FRAMES } from '../../data/player';
import type { FrameFactory } from './common';

// ───────────────────────────────────────────────────────────
//  Future: Blender → GLB frames.
//
//  In records.ts set   frames: 'glb:/models/boy.glb'
//  and put the file in /public/models/.
//
//  Two ways to author it in Blender:
//   A) one animated action, 12 keyed poses → plate k shows time k/12 of the clip
//   B) 12 separate objects named frame_00 … frame_11 → plate k shows frame_k
//  Build inside a 0.5 (X) × 1.25 (Y) box, origin at centre, facing +Z.
//  Each plate is a frozen pose; the turntable + strobe animates them.
// ───────────────────────────────────────────────────────────

const cache = new Map<string, Promise<GLTF>>();
const loader = new GLTFLoader();
const load = (url: string) => {
  let p = cache.get(url);
  if (!p) cache.set(url, (p = loader.loadAsync(url)));
  return p;
};

export function glbFrames(url: string): FrameFactory {
  return (k) => {
    const root = new THREE.Group();
    load(url)
      .then((gltf) => {
        const named = gltf.scene.getObjectByName(`frame_${String(k).padStart(2, '0')}`);
        if (named) {
          root.add(named.clone(true));
          return;
        }
        const scene = skeletonClone(gltf.scene);
        root.add(scene);
        const clip = gltf.animations[0];
        if (clip) {
          const mixer = new THREE.AnimationMixer(scene);
          mixer.clipAction(clip).play();
          mixer.setTime((k / FRAMES) * clip.duration);
        }
      })
      .catch((err) => console.warn(`[STORY RECORDS] could not load ${url}`, err));
    return root;
  };
}
