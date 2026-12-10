import { useSyncExternalStore } from 'react';
import { RECORDS, RECORD_IDS } from '../data/records';
import { allDiscoveryKeys, resolve } from '../data/combinations';
import type { GeometryParams, RecordId } from '../data/types';
import type { Reading } from '../data/player';

// ───────────────────────────────────────────────────────────
//  UI state. The engine reads it every frame; React subscribes.
//  The rotor position lives in the engine (never re-renders React).
// ───────────────────────────────────────────────────────────

export type CameraPreset = 'window' | 'overview' | 'top' | 'side' | 'whole';

export interface AppState {
  started: boolean;
  /** the opening move has finished: until then nothing can be touched */
  ready: boolean;
  /** records on the spindle, bottom-first: at most one core (bottom) and one overlay (top); either may be absent */
  stack: RecordId[];
  /** frame offset each record is stacked with (−17..18) */
  offsets: Record<RecordId, number>;
  playing: boolean;
  /** ×1 = 8 frames per second per record */
  speed: number; // fixed at ×1: the strobe, not the speed, changes the piece
  /** 1 = clockwise (story forward), −1 = counter-clockwise (story backward) */
  direction: 1 | -1; // fixed at 1 (forward): only the strobe changes the piece
  /** strobe on = zoetrope animation; off = see the physical rotation */
  strobe: boolean;
  /** how the strobe reads the ring (see READINGS): the STROBE dial's position when it is on */
  reading: Reading;
  /** afterimage (persistence of vision) amount 0..1 */
  persistence: number;
  geometry: Record<RecordId, GeometryParams>;
  selected: RecordId | null;
  hovered: RecordId | null;
  master: number;
  muted: boolean;
  autoOrbit: boolean;
  discovered: string[];
  lastDiscovery: string | null;
  /** the glass cover over the turntable */
  lidOpen: boolean;
}

type Listener = () => void;
const DISCOVERY_KEY = 'story-records.discovered.v7';

function loadDiscovered(): string[] {
  try {
    const arr = JSON.parse(localStorage.getItem(DISCOVERY_KEY) || '[]');
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
function saveDiscovered(ids: string[]) {
  try {
    localStorage.setItem(DISCOVERY_KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
}

export const defaultOffsets = () =>
  Object.fromEntries(RECORD_IDS.map((id) => [id, 0])) as Record<RecordId, number>;
export const defaultGeometry = () =>
  Object.fromEntries(RECORDS.map((r) => [r.id, { ...r.geometry }])) as Record<RecordId, GeometryParams>;

function initialState(): AppState {
  return {
    started: false,
    ready: false,
    stack: [],
    offsets: defaultOffsets(),
    playing: true,
    speed: 1,
    direction: 1,
    strobe: true,
    reading: 'gate',
    persistence: 0.6,
    geometry: defaultGeometry(),
    selected: 'I',
    hovered: null,
    master: 0.7,
    muted: false,
    autoOrbit: false,
    discovered: loadDiscovered(),
    lastDiscovery: null,
    lidOpen: false,
  };
}

class Store {
  private state: AppState = initialState();
  private listeners = new Set<Listener>();
  get = (): AppState => this.state;
  set = (fn: (s: AppState) => Partial<AppState>) => {
    this.state = { ...this.state, ...fn(this.state) };
    this.listeners.forEach((l) => l());
  };
  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
}

export const store = new Store();

export function useApp<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()));
}

export const TOTAL_DISCOVERIES = allDiscoveryKeys().length;

// ─── discovery tracking: every rule / timing case you have seen once ───
let lastKey = '';
store.subscribe(() => {
  const s = store.get();
  if (!s.started) return;
  const key = s.stack.join(',') + '|' + s.stack.map((id) => s.offsets[id]).join(',');
  if (key === lastKey) return;
  lastKey = key;
  const { synthesis, variant } = resolve(s.stack, s.offsets);
  const found: string[] = [];
  if (synthesis) found.push(synthesis.id);
  if (synthesis && variant) found.push(`${synthesis.id}#${variant.key}`);
  const fresh = [...new Set(found)].filter((k) => !s.discovered.includes(k));
  if (fresh.length) {
    const discovered = [...s.discovered, ...fresh];
    saveDiscovered(discovered);
    store.set(() => ({ discovered, lastDiscovery: fresh[fresh.length - 1] }));
  }
});
