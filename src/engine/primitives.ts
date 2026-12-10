import * as THREE from 'three';
import type { Kit } from './kit';

export const TAU = Math.PI * 2;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 0→1 progress of p within [a,b] */
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);
/** seamless oscillation: integer k keeps loops perfect */
export const wave = (p: number, k: number, off = 0) => Math.sin(TAU * (k * p + off));
export const frac = (x: number) => x - Math.floor(x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** bump: 0 outside [a,b], 1 in the middle */
export const bump = (p: number, a: number, b: number) => Math.sin(Math.PI * seg(p, a, b));

export function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  sx: number,
  sy: number,
  sz: number,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  return m;
}

export interface Figure {
  root: THREE.Group;
  body: THREE.Group;
  /** everything above the hips; leaning bends here. Attach with `wear`. */
  upper: THREE.Group;
  head: THREE.Mesh;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  /** end of the right arm (attach things here) */
  handR: THREE.Group;
  handL: THREE.Group;
  clip?: THREE.Mesh;
}

/** hip height of a figure at scale 1 */
export const HIP = 0.11;

/** put a part on the upper body; y is measured from the feet, as everywhere else */
export function wear(f: Figure, m: THREE.Object3D): THREE.Object3D {
  m.position.y -= HIP;
  f.upper.add(m);
  return m;
}

/**
 * A small abstract figure (~0.3 tall in design space), facing +z.
 * root origin = feet.
 */
export function makeFigure(
  kit: Kit,
  mat: THREE.Material,
  opts: { scale?: number; clip?: boolean; hat?: boolean; skirt?: boolean } = {},
): Figure {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const s = opts.scale ?? 1;
  body.scale.setScalar(s);

  const leg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.11, 0);
    g.add(mesh(kit.geo.box, mat, 0.022, 0.11, 0.024, 0, -0.055, 0));
    body.add(g);
    return g;
  };
  const legL = leg(-0.017);
  const legR = leg(0.017);

  // the upper body hinges at the hips
  const upper = new THREE.Group();
  upper.position.y = HIP;
  body.add(upper);
  const torso = mesh(opts.skirt ? kit.geo.taper : kit.geo.cyl, mat, 0.07, 0.13, 0.05, 0, 0.175 - HIP, 0);
  if (opts.skirt) torso.scale.set(0.08, 0.13, 0.06);
  upper.add(torso);

  const head = mesh(kit.geo.sphere, mat, 0.034, 0.038, 0.034, 0, 0.27 - HIP, 0);
  upper.add(head);

  const arm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.225 - HIP, 0);
    g.add(mesh(kit.geo.box, mat, 0.016, 0.1, 0.018, 0, -0.05, 0));
    const hand = new THREE.Group();
    hand.position.set(0, -0.1, 0);
    g.add(hand);
    upper.add(g);
    return { g, hand };
  };
  const L = arm(-0.046);
  const R = arm(0.046);

  let clip: THREE.Mesh | undefined;
  if (opts.clip) {
    clip = mesh(kit.geo.box, kit.mat.brass, 0.02, 0.008, 0.012, 0.022, 0.012, 0.012);
    clip.rotation.z = -0.5;
    head.add(clip);
    // compensate head scale so the clip keeps its intended size
    clip.scale.set(0.02 / 0.034, 0.008 / 0.038, 0.012 / 0.034);
    clip.position.set(0.65, 0.35, 0.35);
  }
  if (opts.hat) {
    const brim = mesh(kit.geo.cyl, mat, 0.09, 0.006, 0.09, 0, 0.3 - HIP, 0);
    const top = mesh(kit.geo.cyl, mat, 0.05, 0.03, 0.05, 0, 0.315 - HIP, 0);
    upper.add(brim, top);
  }

  return { root, body, upper, head, armL: L.g, armR: R.g, legL, legR, handR: R.hand, handL: L.hand, clip };
}

/** standard walk cycle; t in turns of step */
export function walk(f: Figure, t: number, amp = 0.5) {
  const s = Math.sin(TAU * t);
  f.legL.rotation.x = s * amp;
  f.legR.rotation.x = -s * amp;
  f.armL.rotation.x = -s * amp * 0.6;
  f.armR.rotation.x = s * amp * 0.6;
  f.body.position.y = Math.abs(Math.cos(TAU * t)) * 0.006;
}

export function still(f: Figure) {
  f.legL.rotation.x = f.legR.rotation.x = 0;
  f.armL.rotation.x = f.armR.rotation.x = 0;
  f.armL.rotation.z = f.armR.rotation.z = 0;
  f.body.position.y = 0;
}
