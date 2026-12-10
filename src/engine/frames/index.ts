import type { FrameFactory } from './common';
import { crane } from './crane';
import { glbFrames } from './glb';
import { child, father, grandmother, maiden, mother } from './people';

/** procedural frame sets — register new ones here */
export const FRAME_SETS: Record<string, FrameFactory> = { child, grandmother, father, mother, crane, maiden };

export function resolveFrames(key: string): FrameFactory {
  if (key.startsWith('glb:')) return glbFrames(key.slice(4));
  const f = FRAME_SETS[key];
  if (!f) throw new Error(`Unknown frame set "${key}"`);
  return f;
}
