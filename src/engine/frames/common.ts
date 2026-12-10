import * as THREE from 'three';
import { FLY, HOLD, wrapFrame } from '../../data/player';
import type { Kit } from '../kit';
import { mesh, type Figure } from '../primitives';

// ───────────────────────────────────────────────────────────
//  「門」 — the one set every plate of every record shares.
//
//  A gate stands in the middle of each plate. Its opening is dark: whatever
//  goes in does not come out on this side. The bottom records (I–III) stand
//  to the left of it, the top records (IV–VI) are drawn the same way and
//  mirrored, so they stand to the right. Stacked, the two worlds face each
//  other across one gate.
//
//  The two sides never touch. In front of the gate stands a slim stone, and
//  the red temari is the only thing that crosses: one person sets it down on
//  the stone and leaves it; in another time, someone else finds it there.
//  Each record holds it for half its loop:
//    j = 0 … FLY−1         it is found on the stone and lifted into the hands
//    j = FLY … HOLD−FLY−1   it is held (each person has their own way)
//    j = HOLD−FLY … HOLD−1  it is set back down on the stone, and let go
//    j = HOLD … FRAMES−1    the stone is empty — each person waits in their own way
//
//  Every pose is a palindrome inside each half (see fold): played backwards,
//  a throw is a catch, a bow rises and falls the same way, the ball flies a
//  parabola either way. There is no first frame; any frame is a turn and a
//  resolution at once.
// ───────────────────────────────────────────────────────────

/** Everything a frame builder gets. Frames are STATIC poses — the rotation animates them. */
export interface FrameArgs {
  kit: Kit;
  figureMat: THREE.Material;
  accentMat: THREE.Material;
  /** frame at which the temari comes out of the gate in this record */
  enter: number;
}

/** builds plate k of a record, in the DESIGN_W × DESIGN_H space, +z out */
export type FrameFactory = (k: number, args: FrameArgs) => THREE.Object3D;

export const GROUND = -0.4;
export const GATE_X = 0.07;
export const GATE_H = 0.43;
const NUKI_Y = GROUND + 0.35;
/** where the temari passes through the gate */
export const GATE_POINT = new THREE.Vector3(0, GROUND + 0.17, 0.045);
/** the stone in front of the gate: the one place both sides share */
const STONE_H = 0.125;
const STONE_Z = 0.112;
/** where the temari rests on the stone (both sides set it down and find it here) */
export const REST_POINT = new THREE.Vector3(0, GROUND + STONE_H + 0.006 + 0.021, STONE_Z);
/** where everyone stands (left of the gate; the top records are mirrored) */
export const STAND_X = -0.155;

let voidMat: THREE.MeshStandardMaterial | null = null;
let stoneMat: THREE.MeshStandardMaterial | null = null;

export function buildStage(kit: Kit): THREE.Group {
  const { geo, mat } = kit;
  voidMat ??= new THREE.MeshStandardMaterial({ color: '#030304', metalness: 0.1, roughness: 0.95 });
  const g = new THREE.Group();
  // the floor: one stone slab, and a low step under the gate
  g.add(mesh(geo.box, mat.stage, 0.5, 0.012, 0.17, 0, GROUND - 0.006, 0.085));
  g.add(mesh(geo.box, mat.gunmetal, 0.21, 0.01, 0.07, 0, GROUND + 0.005, 0.045));
  // posts
  for (const x of [-GATE_X, GATE_X]) g.add(mesh(geo.cyl, mat.bronze, 0.018, GATE_H, 0.018, x, GROUND + GATE_H / 2, 0.045));
  // lintel with a thin brass line on top, and the tie beam below it
  g.add(mesh(geo.box, mat.bronze, 0.24, 0.018, 0.03, 0, GROUND + GATE_H + 0.009, 0.045));
  g.add(mesh(geo.box, mat.brass, 0.25, 0.004, 0.032, 0, GROUND + GATE_H + 0.02, 0.045));
  g.add(mesh(geo.box, mat.bronze, 0.18, 0.012, 0.016, 0, NUKI_Y, 0.045));
  // the opening: a dark veil set back behind the posts
  g.add(mesh(geo.box, voidMat, 2 * GATE_X - 0.016, NUKI_Y - GROUND - 0.01, 0.004, 0, (NUKI_Y + GROUND) / 2 + 0.005, 0.028));
  // the stone before the gate: a slim plinth with a shallow dish on top, where the temari is left
  stoneMat ??= new THREE.MeshStandardMaterial({ color: '#8e877c', metalness: 0.05, roughness: 0.8 });
  g.add(mesh(geo.box, stoneMat, 0.034, 0.012, 0.034, 0, GROUND + 0.006, STONE_Z));
  g.add(mesh(geo.box, stoneMat, 0.024, STONE_H - 0.012, 0.024, 0, GROUND + STONE_H / 2 + 0.006, STONE_Z));
  g.add(mesh(geo.cyl, mat.brass, 0.032, 0.006, 0.032, 0, GROUND + STONE_H + 0.003, STONE_Z));
  return g;
}

// ─── time ───

/** frames since the temari came out of the gate in this record */
export const since = (k: number, enter: number) => wrapFrame(k - enter);

/**
 * Fold j onto the first half of each half-loop, so that every pose is a palindrome:
 *   0..8 → itself, 9..17 → 8..0, 18..26 → itself, 27..35 → 26..18.
 */
export function fold(j: number): number {
  const h = HOLD / 2;
  if (j < HOLD) return j < h ? j : HOLD - 1 - j;
  const i = j - HOLD;
  return HOLD + (i < h ? i : HOLD - 1 - i);
}

export type BallPhase = { kind: 'none' } | { kind: 'held' } | { kind: 'fly'; s: number };
/** where the temari is at j: s = 0 in the hands … 1 resting on the stone (first and last frame of the half) */
export function ballPhase(j: number): BallPhase {
  if (j >= HOLD) return { kind: 'none' };
  if (j < FLY) return { kind: 'fly', s: 1 - j / FLY };
  if (j >= HOLD - FLY) return { kind: 'fly', s: (j - (HOLD - FLY) + 1) / FLY };
  return { kind: 'held' };
}

// ─── people ───

export interface Pose {
  x: number;
  y: number;
  z?: number;
  rotY?: number;
  /** sideways sway of the whole figure (rad) */
  roll?: number;
  /** body lean forward (rad) */
  lean?: number;
  headX?: number;
  headY?: number;
  aL?: number;
  aR?: number;
  aLz?: number;
  aRz?: number;
  lL?: number;
  lR?: number;
  lift?: number;
}

export function pose(f: Figure, p: Pose) {
  f.root.position.set(p.x, p.y, p.z ?? 0.09);
  f.root.rotation.set(0, p.rotY ?? 0, p.roll ?? 0, 'YXZ');
  f.upper.rotation.x = p.lean ?? 0;
  f.body.position.y = p.lift ?? 0;
  f.head.rotation.set(p.headX ?? 0, p.headY ?? 0, 0);
  f.armL.rotation.set(p.aL ?? 0, 0, p.aLz ?? 0);
  f.armR.rotation.set(p.aR ?? 0, 0, p.aRz ?? 0);
  f.legL.rotation.x = p.lL ?? 0;
  f.legR.rotation.x = p.lR ?? 0;
}

/** world position of a hand, expressed in the frame group's space */
export function handPos(frame: THREE.Object3D, hand: THREE.Object3D): THREE.Vector3 {
  frame.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  hand.getWorldPosition(v);
  return frame.worldToLocal(v);
}

/** between both hands, a little in front: where a held temari sits */
export function handsMid(frame: THREE.Object3D, f: Figure, up = 0.022): THREE.Vector3 {
  const a = handPos(frame, f.handL);
  const b = handPos(frame, f.handR);
  return a.add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, up, 0.012));
}

/** thin rod between two points (threads) */
export function strand(kit: Kit, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, t = 0.0022) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(kit.geo.box, mat);
  m.scale.set(t, Math.max(1e-4, d.length()), t);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/**
 * Keyframe track over folded time: give poses at a few frames, get an interpolated
 * pose for any frame. Keys in one half never blend into the other half.
 */
export function track<T extends object>(keys: Record<number, T>, k: number): T {
  if (keys[k]) return keys[k];
  const half = k < HOLD ? 0 : 1;
  const ks = Object.keys(keys)
    .map(Number)
    .filter((x) => (x < HOLD ? 0 : 1) === half)
    .sort((a, b) => a - b);
  let a = ks[0];
  let b = ks[ks.length - 1];
  for (const x of ks) if (x <= k) a = x;
  for (let i = ks.length - 1; i >= 0; i--) if (ks[i] >= k) b = ks[i];
  if (a === b || k < a || k > b) return keys[k < a ? a : b];
  const t = (k - a) / (b - a);
  const e = t * t * (3 - 2 * t); // ease between keys: gestures settle instead of ticking
  const A = keys[a] as Record<string, number>;
  const B = keys[b] as Record<string, number>;
  const out: Record<string, number> = {};
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const va = A[key] ?? 0;
    const vb = B[key] ?? 0;
    out[key] = va + (vb - va) * e;
  }
  return out as T;
}

// ─── the red temari ───

const BALL_R = 0.021;

/** a red temari with three thin brass bands; spin turns it so the bands move */
export function temari(kit: Kit, p: THREE.Vector3, scale = 1, spin = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(p);
  g.userData.balloon = true;
  const inner = new THREE.Group();
  inner.rotation.set(0.45, spin, 0.25);
  inner.add(mesh(kit.geo.sphere, kit.mat.red, BALL_R, BALL_R, BALL_R));
  const r = BALL_R * 1.02;
  const a = mesh(kit.geo.torus, kit.mat.brass, r, r, r);
  const b = mesh(kit.geo.torus, kit.mat.brass, r, r, r);
  b.rotation.y = Math.PI / 2;
  const c = mesh(kit.geo.torus, kit.mat.brass, r, r, r);
  c.rotation.x = Math.PI / 2;
  inner.add(a, b, c);
  g.add(inner);
  g.scale.setScalar(scale);
  return g;
}

/** the way between the hands (R) and the stone: carried, not thrown — a low arc, the same both ways */
export function flight(R: THREE.Vector3, s: number): { p: THREE.Vector3; scale: number } {
  const S = REST_POINT;
  const C = new THREE.Vector3((R.x + S.x) / 2, Math.max(R.y, S.y) + 0.035, (R.z + S.z) / 2 + 0.01);
  const u = 1 - s;
  const p = new THREE.Vector3()
    .addScaledVector(R, u * u)
    .addScaledVector(C, 2 * u * s)
    .addScaledVector(S, s * s);
  return { p, scale: 1 };
}

// ─── a person, built from a pose table ───

export interface PersonSpec {
  figure: (args: FrameArgs) => Figure;
  /** fixed part of the pose (where they stand, sit or kneel) */
  base: Pose;
  /** poses on folded time: keys within 0..8 and 18..26 */
  keys: Record<number, Partial<Pose>>;
  /** props that belong to this person (stool …) */
  props?: (g: THREE.Group, kit: Kit) => void;
  /** where the temari is while held (folded j in FLY..8); default: between the hands */
  held?: (fj: number, g: THREE.Group, f: Figure) => THREE.Vector3;
  /** anything else that changes over time */
  extra?: (j: number, fj: number, g: THREE.Group, f: Figure, args: FrameArgs) => void;
}

export function person(spec: PersonSpec): FrameFactory {
  let R: THREE.Vector3 | null = null; // where the hands meet the temari (computed once)
  const poseAt = (fj: number): Pose => ({ ...spec.base, ...track(spec.keys as Record<number, Pose>, fj) });
  const ballAt = (fj: number, g: THREE.Group, f: Figure) => (spec.held ? spec.held(fj, g, f) : handsMid(g, f));

  return (k, args) => {
    const { kit } = args;
    const j = since(k, args.enter);
    const fj = fold(j);
    const g = new THREE.Group();
    g.add(buildStage(kit));
    spec.props?.(g, kit);
    const fig = spec.figure(args);
    pose(fig, poseAt(fj));
    g.add(fig.root);

    if (!R) {
      const tg = new THREE.Group();
      const tf = spec.figure(args);
      pose(tf, poseAt(FLY));
      tg.add(tf.root);
      R = ballAt(FLY, tg, tf);
    }

    const ph = ballPhase(j);
    let ballP: THREE.Vector3 | null = null;
    if (ph.kind === 'held') {
      ballP = ballAt(fj, g, fig);
      g.add(temari(kit, ballP, 1, j * 0.55));
    } else if (ph.kind === 'fly') {
      const { p, scale } = flight(R, ph.s);
      ballP = p;
      g.add(temari(kit, p, scale, j * 0.55));
    }
    spec.extra?.(j, fj, g, fig, args);
    return g;
  };
}
