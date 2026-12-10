import { READINGS, ringDelta, wrapDelta } from '../data/player';
import { RECORD_MAP } from '../data/records';
import { bottomOf, isCore, normalise, topOf } from '../data/stack';
import type { GeometryParams, RecordId } from '../data/types';
import { getEngine } from '../engine/instance';
import { defaultGeometry, defaultOffsets, store, type CameraPreset } from './store';


/** the STROBE dial's detent: 0 = off, then one per reading */
export const strobeDial = (s: { strobe: boolean; reading: (typeof READINGS)[number] }) =>
  s.strobe ? READINGS.indexOf(s.reading) + 1 : 0;

/** the two records always meet on the ring: the top one is hung where it closes the temari's loop */
function onRing(stack: RecordId[], offsets: Record<RecordId, number>) {
  const bottom = bottomOf(stack);
  const top = topOf(stack);
  if (!bottom || !top) return offsets;
  return { ...offsets, [bottom]: 0, [top]: ringDelta(RECORD_MAP[bottom].balloon, RECORD_MAP[top].balloon) };
}

export const actions = {
  start(stack: RecordId[] = []) {
    // the cover lifts on its own as the view comes in
    store.set(() => ({ started: true, lidOpen: true, stack: normalise(stack), selected: stack[0] ?? null }));
    getEngine()?.audio.start();
  },

  toggleLid(v?: boolean) {
    store.set((s) => ({ lidOpen: v ?? !s.lidOpen }));
  },


  select(id: RecordId | null) {
    store.set(() => ({ selected: id }));
  },

  setHovered(id: RecordId | null) {
    if (store.get().hovered !== id) store.set(() => ({ hovered: id }));
  },

  /** can this record be put on the spindle right now? returns a reason when not */
  loadBlocker(_id: RecordId): string | null {
    return null; // any record may go on alone: a bottom one, a top one, or both
  },

  /** put a record on: a bottom record replaces the bottom, a top record replaces the top */
  load(id: RecordId) {
    if (actions.loadBlocker(id)) return;
    store.set((s) => {
      const bottom = bottomOf(s.stack);
      const top = topOf(s.stack);
      const next = isCore(id) ? [id, top] : [bottom, id];
      const stack = normalise(next.filter(Boolean) as RecordId[]);
      // a record can only reach the platter through an open cover
      return { stack, selected: id, offsets: onRing(stack, s.offsets), lidOpen: true };
    });
  },

  /** take a record off the spindle: it flies back to its pedestal */
  eject(id: RecordId) {
    store.set((s) => ({
      stack: normalise(s.stack.filter((x) => x !== id)),
      selected: s.selected === id ? null : s.selected,
    }));
  },

  toggleLoad(id: RecordId) {
    const s = store.get();
    if (s.stack.includes(id)) actions.eject(id);
    else actions.load(id);
  },

  setStack(ids: RecordId[]) {
    store.set((s) => {
      const stack = normalise(ids);
      return { stack, selected: ids[0] ?? s.selected, offsets: onRing(stack, s.offsets) };
    });
  },

  clearStack() {
    store.set(() => ({ stack: [] }));
  },

  setOffset(id: RecordId, v: number) {
    store.set((s) => ({ offsets: { ...s.offsets, [id]: wrapDelta(v) } }));
  },

  togglePlay() {
    store.set((s) => ({ playing: !s.playing }));
  },
  play() {
    store.set(() => ({ playing: true }));
  },
  stop() {
    store.set(() => ({ playing: false }));
  },
  toggleStrobe() {
    store.set((s) => ({ strobe: !s.strobe }));
  },
  /** the STROBE dial: 0 = off, 1… = the readings in order */
  setStrobeDial(i: number) {
    const n = READINGS.length + 1;
    const k = ((Math.round(i) % n) + n) % n;
    store.set((s) => (k === 0 ? { strobe: false } : { strobe: true, reading: READINGS[k - 1] ?? s.reading }));
  },
  stepStrobeDial(d: number) {
    actions.setStrobeDial(strobeDial(store.get()) + d);
  },
  setPersistence(v: number) {
    store.set(() => ({ persistence: Math.max(0, Math.min(0.9, v)) }));
  },

  /** step the rotor one frame (all records advance one frame) */
  step(d: number) {
    store.set(() => ({ playing: false }));
    getEngine()?.stepFrames(d);
  },

  scrub(frame: number) {
    getEngine()?.setFrame(frame);
  },

  reset() {
    store.set(() => ({
      speed: 1,
      direction: 1,
      playing: true,
      strobe: true,
      reading: 'gate',
      persistence: 0.6,
      offsets: defaultOffsets(),
      geometry: defaultGeometry(),
    }));
    getEngine()?.setFrame(0);
    getEngine()?.cameraPreset('whole');
  },

  setGeometry(id: RecordId, patch: Partial<GeometryParams>) {
    store.set((s) => ({ geometry: { ...s.geometry, [id]: { ...s.geometry[id], ...patch } } }));
  },

  camera(p: CameraPreset) {
    getEngine()?.cameraPreset(p);
  },

  setMaster(v: number) {
    store.set(() => ({ master: Math.max(0, Math.min(1, v)) }));
  },
  toggleMute() {
    store.set((s) => ({ muted: !s.muted }));
  },
  toggleAutoOrbit() {
    store.set((s) => ({ autoOrbit: !s.autoOrbit }));
  },
  clearDiscovery() {
    store.set(() => ({ lastDiscovery: null }));
  },
};
