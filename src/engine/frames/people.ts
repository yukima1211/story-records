import * as THREE from 'three';
import { makeFigure, mesh, wear } from '../primitives';
import { GROUND, STAND_X, handPos, handsMid, person, type FrameArgs } from './common';

// Five people at the gate. Poses are given on folded time (0..8 with the temari,
// 18..26 without it); see common.ts → fold. Each key is a whole gesture, so the
// same table read backwards is still the same person doing the same thing.

/** root height that puts the hips at `hip` above the ground */
const hipAt = (hip: number, s: number) => GROUND + hip - 0.11 * s;

// ─── I  てのひら — a child ───
// With the temari: catches it, bounces it once on the stone, lifts it high to look at it.
// Without it: looks at its empty palms, then crouches to peer into the gate.
const CHILD = 0.68;
export const child = person({
  figure: ({ kit, figureMat }: FrameArgs) => makeFigure(kit, figureMat, { scale: CHILD }),
  base: { x: STAND_X + 0.01, y: GROUND },
  keys: {
    0: { rotY: 0.9, aL: -0.9, aR: -0.9, headX: -0.45 },
    2: { rotY: 0.9, aL: -1.5, aR: -1.5, aLz: 0.2, aRz: -0.2, headX: -0.35 },
    4: { rotY: 0.8, aL: -1.75, aR: -1.75, aLz: 0.3, aRz: -0.3, headX: -0.15, lean: 0.08 },
    5: { rotY: 0.3, aL: -1.2, aR: -1.2, aLz: 0.3, aRz: -0.3, headX: 0.25 },
    6: { rotY: 0.15, aL: -0.25, aR: -0.75, headX: 0.55, lean: 0.14 },
    7: { rotY: 0.1, aL: -0.3, aR: -1.0, headX: 0.35, lean: 0.06 },
    8: { rotY: 0, aL: -2.95, aR: -2.95, aLz: 0.22, aRz: -0.22, headX: -0.6, lift: 0.006 },
    18: { rotY: 0.9, aL: -0.5, aR: -0.5, headX: -0.3 },
    20: { rotY: 0.35, aL: -0.25, aR: -0.25, headX: 0 },
    22: { rotY: 0.05, aL: -1.1, aR: -1.1, aLz: -0.15, aRz: 0.15, headX: 0.6 },
    24: { rotY: 0.6, aL: -0.9, aR: -0.9, headX: 0.15, lean: 0.4, lift: -0.04, lL: -1.0, lR: 0.6 },
    26: { rotY: 0.95, aL: -0.8, aR: -0.6, headX: -0.05, lean: 0.5, lift: -0.055, lL: -1.4, lR: 0.95 },
  },
  held: (fj, g, f) => {
    if (fj === 6) {
      // bounced: on the stone under the right hand
      const h = handPos(g, f.handR);
      return new THREE.Vector3(h.x, GROUND + 0.023, h.z + 0.01);
    }
    if (fj === 7) return handPos(g, f.handR).add(new THREE.Vector3(0, -0.028, 0.01));
    return handsMid(g, f);
  },
});

// ─── II  巻きかけ — an old woman on a low stool ───
// A red thread comes out of the gate. With the temari she winds that thread onto it;
// without it she holds the end and draws it in, hand over hand.
const OLD = 0.9;
const STOOL = 0.075;
export const grandmother = person({
  figure: ({ kit, figureMat }: FrameArgs) => {
    const f = makeFigure(kit, figureMat, { scale: OLD, skirt: true });
    wear(f, mesh(kit.geo.sphere, figureMat, 0.024, 0.022, 0.022, 0, 0.29, -0.03)); // hair in a bun
    wear(f, mesh(kit.geo.taper, kit.mat.dark, 0.085, 0.07, 0.066, 0, 0.21, 0)); // a shawl over the shoulders
    return f;
  },
  base: { x: STAND_X - 0.005, y: hipAt(STOOL, OLD), z: 0.085, lL: -0.85, lR: -0.85 },
  props: (g, kit) => {
    g.add(mesh(kit.geo.box, kit.mat.bronze, 0.07, STOOL, 0.05, STAND_X - 0.005, GROUND + STOOL / 2, 0.07));
  },
  keys: {
    0: { rotY: 0.75, aL: -1.0, aR: -1.0, headX: -0.4, lean: 0.18 },
    2: { rotY: 0.75, aL: -1.5, aR: -1.5, aLz: 0.2, aRz: -0.2, headX: -0.3, lean: 0.18 },
    4: { rotY: 0.7, aL: -1.7, aR: -1.7, aLz: 0.3, aRz: -0.3, headX: -0.1, lean: 0.22 },
    5: { rotY: 0.35, aL: -1.25, aLz: 0.4, aR: -1.0, aRz: -0.1, headX: 0.35, lean: 0.25 },
    6: { rotY: 0.3, aL: -1.25, aLz: 0.4, aR: -1.6, aRz: -0.55, headX: 0.4, lean: 0.25 },
    7: { rotY: 0.3, aL: -1.25, aLz: 0.4, aR: -0.85, aRz: 0.15, headX: 0.45, lean: 0.25 },
    8: { rotY: 0.35, aL: -1.5, aLz: 0.35, aR: -1.45, aRz: -0.35, headX: 0.55, lean: 0.3 },
    18: { rotY: 0.75, aL: -0.9, aR: -0.9, headX: -0.3, lean: 0.18 },
    20: { rotY: 0.6, aL: -0.8, aR: -1.45, aRz: -0.1, headX: 0, lean: 0.2 },
    22: { rotY: 0.6, aL: -1.45, aLz: 0.2, aR: -0.8, headX: 0.1, lean: 0.24 },
    24: { rotY: 0.65, aL: -0.8, aR: -1.45, aRz: -0.1, headX: 0.15, lean: 0.24 },
    26: { rotY: 0.85, aL: -1.25, aR: -1.3, aLz: 0.3, aRz: -0.3, headX: -0.35, lean: 0.12 },
  },
  // wound in the left hand
  held: (fj, g, f) => (fj <= 4 ? handsMid(g, f) : handPos(g, f.handL).add(new THREE.Vector3(0.018, 0.02, 0.02))),
  thread: true,
});

// ─── III  一礼 — a man ───
// With the temari: receives it with both hands and raises it above his head.
// Without it: bows to the gate, slowly, all the way down.
const MAN = 1.05;
export const father = person({
  figure: ({ kit, figureMat, accentMat }: FrameArgs) => {
    const f = makeFigure(kit, figureMat, { scale: MAN, hat: true });
    wear(f, mesh(kit.geo.cyl, accentMat, 0.052, 0.006, 0.052, 0, 0.307, 0)); // hat band
    wear(f, mesh(kit.geo.taper, kit.mat.dark, 0.08, 0.13, 0.058, 0, 0.17, 0)); // a dark coat
    return f;
  },
  base: { x: STAND_X, y: GROUND },
  keys: {
    0: { rotY: 0.9, aL: -0.7, aR: -0.7, headX: -0.35 },
    2: { rotY: 0.9, aL: -1.3, aR: -1.3, aLz: 0.2, aRz: -0.2, headX: -0.25 },
    4: { rotY: 0.85, aL: -1.6, aR: -1.6, aLz: 0.3, aRz: -0.3, headX: -0.1 },
    5: { rotY: 0.5, aL: -1.3, aR: -1.3, aLz: 0.32, aRz: -0.32, headX: 0.2, lean: 0.04 },
    6: { rotY: 0.25, aL: -2.0, aR: -2.0, aLz: 0.28, aRz: -0.28, headX: -0.15 },
    7: { rotY: 0.05, aL: -2.6, aR: -2.6, aLz: 0.24, aRz: -0.24, headX: -0.45 },
    8: { rotY: 0, aL: -3.0, aR: -3.0, aLz: 0.2, aRz: -0.2, headX: -0.6, lift: 0.008 },
    18: { rotY: 0.9, aL: -0.45, aR: -0.45, headX: -0.2 },
    20: { rotY: 0.9, aL: -0.1, aR: -0.1, headX: 0 },
    22: { rotY: 0.9, aL: 0, aR: 0, headX: 0.2, lean: 0.3 },
    24: { rotY: 0.9, aL: 0.05, aR: 0.05, headX: 0.3, lean: 0.7 },
    26: { rotY: 0.9, aL: 0.1, aR: 0.1, headX: 0.3, lean: 0.95 },
  },
  // raised above the hat, not resting on it
  held: (fj, g, f) => handsMid(g, f, fj >= 7 ? 0.04 : 0.022),
});

// ─── IV  ゆりかご — a woman, kneeling ───
// With the temari: holds it to her chest and rocks it, then bends her head to it.
// Without it: hands in her lap; lifts one hand to the gate; joins her hands.
const MOTHER = 0.95;
export const mother = person({
  figure: ({ kit, figureMat }: FrameArgs) => {
    const f = makeFigure(kit, figureMat, { scale: MOTHER, skirt: true });
    // a long veil over the head and back
    wear(f, mesh(kit.geo.taper, kit.mat.dark, 0.06, 0.16, 0.05, 0, 0.22, -0.018));
    wear(f, mesh(kit.geo.sphere, kit.mat.dark, 0.038, 0.04, 0.036, 0, 0.276, -0.006));
    return f;
  },
  // sitting on her heels: hips low, legs folded back under her
  base: { x: STAND_X + 0.01, y: hipAt(0.045, MOTHER), z: 0.08, lL: 1.35, lR: 1.35 },
  keys: {
    0: { rotY: 0.8, aL: -1.2, aR: -1.2, headX: -0.4 },
    2: { rotY: 0.8, aL: -1.8, aR: -1.8, aLz: 0.2, aRz: -0.2, headX: -0.4 },
    4: { rotY: 0.75, aL: -2.0, aR: -2.0, aLz: 0.3, aRz: -0.3, headX: -0.2, lift: 0.015 },
    5: { rotY: 0.4, aL: -1.15, aR: -1.15, aLz: 0.45, aRz: -0.45, headX: 0.35 },
    6: { rotY: 0.4, aL: -1.15, aR: -1.15, aLz: 0.45, aRz: -0.45, headX: 0.4, roll: 0.12 },
    7: { rotY: 0.4, aL: -1.15, aR: -1.15, aLz: 0.45, aRz: -0.45, headX: 0.4, roll: -0.1 },
    8: { rotY: 0.4, aL: -1.15, aR: -1.15, aLz: 0.45, aRz: -0.45, headX: 0.65, lean: 0.2 },
    18: { rotY: 0.8, aL: -0.9, aR: -0.9, headX: -0.3 },
    20: { rotY: 0.6, aL: -0.5, aR: -0.5, headX: 0.15 },
    22: { rotY: 0.55, aL: -0.5, aR: -2.6, aRz: -0.1, headX: -0.2 },
    24: { rotY: 0.6, aL: -0.5, aR: -2.6, aRz: -0.45, headX: -0.25 },
    26: { rotY: 0.85, aL: -1.35, aR: -1.35, aLz: 0.5, aRz: -0.5, headX: 0.3, lean: 0.25 },
  },
  held: (fj, g, f) => (fj <= 4 ? handsMid(g, f) : handsMid(g, f, 0.03)),
});

// ─── VI  残照 — a young woman ───
// The old woman, fifty years before. A red thread runs from her into the gate too.
// With the temari: tosses it straight up and lets it hang there before it falls.
// Without it: winds the thread round her finger, then holds it out to the gate.
const MAIDEN = 0.98;
export const maiden = person({
  figure: ({ kit, figureMat }: FrameArgs) => {
    const f = makeFigure(kit, figureMat, { scale: MAIDEN, skirt: true });
    wear(f, mesh(kit.geo.sphere, figureMat, 0.022, 0.02, 0.02, 0, 0.292, -0.03)); // the same bun
    wear(f, mesh(kit.geo.sphere, kit.mat.red, 0.008, 0.008, 0.008, 0.016, 0.3, -0.032)); // a red hairpin
    return f;
  },
  base: { x: STAND_X, y: GROUND },
  keys: {
    0: { rotY: 0.9, aL: -1.0, aR: -1.0, headX: -0.4 },
    2: { rotY: 0.9, aL: -1.5, aR: -1.5, aLz: 0.2, aRz: -0.2, headX: -0.3 },
    4: { rotY: 0.85, aL: -1.7, aR: -1.7, aLz: 0.3, aRz: -0.3, headX: -0.15 },
    5: { rotY: 0.25, aL: -1.3, aR: -1.3, aLz: 0.35, aRz: -0.35, headX: 0.1 },
    6: { rotY: 0.15, aL: -2.4, aR: -2.4, aLz: 0.3, aRz: -0.3, headX: -0.4 },
    7: { rotY: 0.1, aL: -2.0, aR: -2.0, aLz: 0.25, aRz: -0.25, headX: -0.7 },
    8: { rotY: 0.1, aL: -2.15, aR: -2.15, aLz: 0.25, aRz: -0.25, headX: -0.8 },
    18: { rotY: 0.9, aL: -0.6, aR: -0.6, headX: -0.3 },
    20: { rotY: 0.5, aL: -0.3, aR: -1.3, aRz: -0.2, headX: 0.25 },
    22: { rotY: 0.3, aL: -1.4, aLz: 0.4, aR: -1.6, aRz: -0.3, headX: 0.4 },
    24: { rotY: 0.6, aL: -0.4, aR: -1.3, headX: 0.05 },
    26: { rotY: 0.95, aL: -0.3, aR: -1.7, aRz: -0.1, headX: -0.2 },
  },
  held: (fj, g, f) => {
    const m = handsMid(g, f);
    // thrown straight up: it leaves the hands, rises, and hangs at the top
    if (fj === 6) return m.add(new THREE.Vector3(0, 0.07, 0));
    if (fj === 7) return m.add(new THREE.Vector3(0, 0.23, 0));
    if (fj === 8) return m.add(new THREE.Vector3(0, 0.28, 0));
    return m;
  },
  thread: true,
});
