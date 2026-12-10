import { RECORD_MAP } from './records';
import type { RecordId } from './types';

// A stack is what is on the spindle: at most one bottom record (I–III, standing)
// and one top record (IV–VI, hanging). Either may be missing. It is always
// stored bottom-first, so the order of the array is the order of the layers.

export const isCore = (id: RecordId) => RECORD_MAP[id].tier === 'core';
/** 0 = stands on the platter, 1 = hangs from above */
export const layerOf = (id: RecordId) => (isCore(id) ? 0 : 1);
export const bottomOf = (stack: readonly RecordId[]): RecordId | null => stack.find(isCore) ?? null;
export const topOf = (stack: readonly RecordId[]): RecordId | null => stack.find((id) => !isCore(id)) ?? null;
/** the layers that hold a record, ascending */
export const layersOf = (stack: readonly RecordId[]): number[] => stack.map(layerOf);

export function normalise(stack: readonly RecordId[]): RecordId[] {
  const b = bottomOf(stack);
  const t = topOf(stack);
  return [b, t].filter(Boolean) as RecordId[];
}
