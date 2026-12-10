import { READINGS, wrapDelta } from '../data/player';
import { bottomOf, isCore, normalise, topOf } from '../data/stack';
import type { GeometryParams, RecordId } from '../data/types';
import { getEngine } from '../engine/instance';
import { defaultGeometry, defaultOffsets, store, type CameraPreset } from './store';


/** the STROBE dial's detent: 0 = off, then one per reading */
export const strobeDial = (s: { strobe: boolean; reading: (typeof READINGS)[number] }) =>
  s.strobe ? READINGS.indexOf(s.reading) + 1 : 0;

export const actions = {
  start(stack: RecordId[] = []) {
    store.set(() => ({ started: true, stack: normalise(stack), selected: stack[0] ?? null }));
    getEngine()?.audio.start();
  },

  toggleLid(v?: boolean) {
    store.set((s) => ({ lidOpen: v ?? !s.lidOpen }));
  },

  togglePanel(side: 'left' | 'right', v?: boolean) {
    store.set((s) =>
      side === 'left' ? { panelLeft: v ?? !s.panelLeft } : { panelRight: v ?? !s.panelRight },
    );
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
      const offsets = isCore(id) ? { ...s.offsets, [id]: 0 } : s.offsets; // the bottom is the reference
      // a record can only reach the platter through an open cover
      return { stack: normalise(next.filter(Boolean) as RecordId[]), selected: id, offsets, lidOpen: true };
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
    store.set(() => ({ stack: normalise(ids), selected: ids[0] ?? store.get().selected }));
  },

  clearStack() {
    store.set(() => ({ stack: [] }));
  },

  /** shift how a record is stacked, in whole frames */
  nudgeOffset(id: RecordId, d: number) {
    store.set((s) => ({ offsets: { ...s.offsets, [id]: wrapDelta(s.offsets[id] + d) } }));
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
  setSpeed(v: number) {
    store.set(() => ({ speed: Math.max(0, Math.min(3, v)) }));
  },
  setDirection(direction: 1 | -1) {
    store.set(() => ({ direction }));
  },
  toggleDirection() {
    store.set((s) => ({ direction: s.direction === 1 ? -1 : 1 }));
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
  toggleHelp(v?: boolean) {
    store.set((s) => ({ help: v ?? !s.help }));
  },
  clearDiscovery() {
    store.set(() => ({ lastDiscovery: null }));
  },
};
