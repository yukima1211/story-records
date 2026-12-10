import type { GeometryParams } from './types';

// ───────────────────────────────────────────────────────────
//  The player: ONE turntable, ONE spindle, ONE rotation.
//  Two records at most: one standing on the platter (bottom) and one
//  lowered from above (top). Each record carries FRAMES plates;
//  record #L (0 = bottom, 1 = top) occupies every 2nd slot starting
//  at L, so the two interleave into one ring:
//      slot: 0  1  2  3  4  5 …
//      rec : A  B  A  B  A  B …
// ───────────────────────────────────────────────────────────

export const TAU = Math.PI * 2;
export const FRAMES = 36;
export const MAX_LAYERS = 2;
export const SLOTS = FRAMES * MAX_LAYERS; // 48
export const SLOT_ANGLE = TAU / SLOTS;

/** per-record animation rate at speed ×1 (frames per second seen by the viewer) */
export const BASE_FPS = 6;

export const DECK_TOP = 0.5;
export const PLATTER_H = 0.1;
export const PLATTER_TOP = DECK_TOP + PLATTER_H;
export const PLATE_FOOT = 0.03;

export const DESIGN_W = 0.5;
export const DESIGN_H = 0.9;
export const RELIEF = 0.16;

export const wrapFrame = (k: number) => ((k % FRAMES) + FRAMES) % FRAMES;
/** relative offset wrapped to -(FRAMES/2 - 1)..FRAMES/2 */
export const wrapDelta = (d: number) => {
  const w = wrapFrame(d);
  return w > FRAMES / 2 ? w - FRAMES : w;
};

/** slot that holds frame k of the record on layer L with frame offset o */
export function slotOf(layer: number, frame: number, offset: number): number {
  return MAX_LAYERS * wrapFrame(frame - offset) + layer;
}

/**
 * strobe flash index f → ring position in slots. `layers` lists the layers that
 * hold a record (e.g. [0, 1], [0] or [1]); the strobe skips the empty ones.
 */
export function flashToSlot(f: number, layers: readonly number[]): number {
  const n = Math.max(1, layers.length);
  return MAX_LAYERS * Math.floor(f / n) + (layers[((f % n) + n) % n] ?? 0);
}

/** the red temari: frames it spends flying between hand and gate, at each end of its stay */
export const FLY = 4;

export function vignetteScale(g: GeometryParams): number {
  return Math.min(g.plateWidth / DESIGN_W, g.plateHeight / DESIGN_H);
}

export function band(g: GeometryParams) {
  const bottom = PLATTER_TOP + PLATE_FOOT + g.elevation;
  return { bottom, top: bottom + g.plateHeight };
}

/** arc gap between neighbouring plates in the full interleaved ring */
export function ringGap(g: GeometryParams): number {
  return (TAU * g.radius) / SLOTS - g.plateWidth;
}

/**
 * The red balloon. Every record holds it for exactly HOLD frames (half the loop)
 * and is without it for the other half. Stacked at the right offset, one record's
 * empty half is the other's full half, and the balloon never leaves the ring.
 */
export const HOLD = FRAMES / 2;
export const hasBalloon = (enter: number, k: number) => wrapFrame(k - enter) < HOLD;
/** offset (top − bottom) that closes the ring */
export const ringDelta = (enterBottom: number, enterTop: number) => wrapDelta(enterTop - enterBottom - HOLD);

// ───────────────────────────────────────────────────────────
//  How the strobe reads the ring. The platter and plates never change;
//  only which plate the flash catches next does — and that is a different piece.
//    gate   : every plate in turn — at each place the two worlds take turns (the work as drawn)
//    side   : every 2nd plate — each place keeps its own world: the two stand side by
//             side, each going on alone, never trading places
//    double : each frame, then the frame half a loop away — with the temari and
//             without it, at once (a double exposure under persistence of vision)
//    scroll : a strobe very slightly slower than the plates — nothing moves, the
//             whole ring drifts past like a picture scroll
// ───────────────────────────────────────────────────────────
export type Reading = 'gate' | 'side' | 'double' | 'scroll';
export const READINGS: readonly Reading[] = ['gate', 'side', 'double', 'scroll'];
/** how fast the scroll drifts, in slots per flash */
const SCROLL_DRIFT = 1 / 16;

/** rotor position in slots that the strobe shows when the rotor is at `pos` (flash units) */
export function readingSlot(r: Reading, pos: number, layers: readonly number[]): number {
  const n = Math.max(1, layers.length);
  const f = Math.floor(pos);
  switch (r) {
    case 'side':
      return MAX_LAYERS * Math.floor(f / n) + (layers[0] ?? 0);
    case 'double': {
      const odd = ((f % 2) + 2) % 2;
      return flashToSlot(Math.floor(f / 2), layers) + odd * MAX_LAYERS * HOLD;
    }
    case 'scroll':
      return (MAX_LAYERS * pos * SCROLL_DRIFT) / n + (layers[0] ?? 0);
    default:
      return flashToSlot(f, layers);
  }
}
