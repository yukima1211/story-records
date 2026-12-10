import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { BASE_FPS, DECK_TOP, FRAMES, MAX_LAYERS, READINGS, SLOT_ANGLE, band, readingSlot, wrapFrame } from '../data/player';
import { resolve } from '../data/combinations';
import { RECORDS, RECORD_MAP } from '../data/records';
import type { RecordId } from '../data/types';
import { bottomOf, layersOf, topOf } from '../data/stack';
import { actions, strobeDial } from '../state/actions';
import { store, type AppState, type CameraPreset } from '../state/store';
import { AudioEngine } from './AudioEngine';
import { getKit } from './kit';
import {
  COVER_LIFT,
  DECK_R,
  FLOAT,
  SHELF_SCALE,
  SHELF_TILT,
  CONTROL_THETA,
  controlAnchor,
  controlTop,
  strobeDetentAngle,
  type DeckControl,
  buildPedestals,
  buildPlayer,
  buildRoom,
  shelfAnchor,
  type ControlKind,
  type PlayerParts,
} from './Player';
import { RecordObject } from './RecordObject';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** camera framings (world space; the instrument floats FLOAT above the floor) */
const CAMS: Record<CameraPreset, [THREE.Vector3, THREE.Vector3]> = {
  whole: [V(0, 4.6, 17.2), V(0, 2.5, 0)],
  window: [V(0, 1.02 + FLOAT, 4.6), V(0, 0.8 + FLOAT, 2.4)],
  overview: [V(0, 7.6 + FLOAT, 12.5), V(0, 1.2 + FLOAT, 0)],
  top: [V(0, 13 + FLOAT, 0.6), V(0, 0.6 + FLOAT, 0)],
  side: [V(7.2, 2.2 + FLOAT, 5.4), V(0, 1.1 + FLOAT, 1.2)],
};
/**
 * The scroll wheel is the only way in and out. Zoom u runs from 0 (the whole room)
 * to 1 (eye level at the window, a hand's breadth from the front plate); the point
 * the view turns around slides from the room's centre to the window along the way.
 */
const WHOLE_DIST = CAMS.whole[0].distanceTo(CAMS.whole[1]);
const ZOOM_NEAR_TARGET = V(0, 0.74 + FLOAT, 2.85);
const ZOOM_NEAR_DIST = 0.95;
/** the angle a full zoom in arrives at (straight on, eye level) and a full zoom out returns to */
const NEAR_POLAR = Math.atan2(ZOOM_NEAR_DIST, 0.06);
const FAR_POLAR = Math.acos((CAMS.whole[0].y - CAMS.whole[1].y) / WHOLE_DIST);
const MAX_POLAR = Math.PI * 0.495;
/** where the intro starts: far away in the dark */
const INTRO_CAM = V(0, 7.5, 30);

interface Tween {
  fromPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toPos: THREE.Vector3;
  toTarget: THREE.Vector3;
  t: number;
  dur: number;
  /** heading for the widest view (re-aimed if the window changes shape on the way) */
  whole?: boolean;
}

interface Drag {
  kind: ControlKind;
  x: number;
  y: number;
  moved: number;
  acc: number;
}

const svg = (body: string) => `<svg class="dc-ico" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">${body}</svg>`;
const ICON = {
  // optically centred: a triangle's weight sits left of its box
  play: svg('<path d="M5.6 3.4v9.2c0 .4.4.6.7.4l7-4.6a.5.5 0 0 0 0-.8l-7-4.6c-.3-.2-.7 0-.7.4z" fill="currentColor"/>'),
  pause: svg('<rect x="4.2" y="3.6" width="2.5" height="8.8" rx=".6" fill="currentColor"/><rect x="9.3" y="3.6" width="2.5" height="8.8" rx=".6" fill="currentColor"/>'),
  strobe: (on: boolean) =>
    svg(
      `<circle cx="8" cy="8" r="2.4" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.2"/>` +
        [0, 45, 90, 135, 180, 225, 270, 315]
          .map((a) => {
            const c = Math.cos((a * Math.PI) / 180);
            const n = Math.sin((a * Math.PI) / 180);
            const r1 = a % 90 ? 4.6 : 4.3;
            const r2 = a % 90 ? 5.9 : 6.7;
            return `<line x1="${8 + c * r1}" y1="${8 + n * r1}" x2="${8 + c * r2}" y2="${8 + n * r2}" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity="${on ? 1 : 0.55}"/>`;
          })
          .join(''),
    ),
};

/** the bezel drawn around the STROBE tag's face: one pip per detent of the dial */
const RING_R = 15;
const ringAt = (a: number, r = RING_R) => `${(17 + r * Math.sin(a)).toFixed(2)} ${(17 - r * Math.cos(a)).toFixed(2)}`;
const ring = (body: string) => `<svg class="dc-ring" viewBox="0 0 34 34" width="34" height="34" aria-hidden="true">${body}</svg>`;
const RING = {

  /** the strobe dial's detents: off (a hollow pip), then one per reading */
  strobe: (detent: number) => {
    let b = '';
    for (let i = 0; i <= READINGS.length; i++) {
      const [x, y] = ringAt(strobeDetentAngle(i)).split(' ');
      b += `<circle class="${i === detent ? 'r-mark' : i === 0 ? 'r-off' : 'r-pip'}" cx="${x}" cy="${y}" r="${i === detent ? 1.8 : 1.1}"/>`;
    }
    return ring(b);
  },

};

const smooth = (t: number) => t * t * (3 - 2 * t);
const lerpAngle = (a: number, b: number, t: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
};

/**
 * One record player. One spindle, one rotor, at most two stacked records.
 * All six records rest on pedestals around it; choosing one flies it onto
 * the platter. PLAY and the STROBE dial are the only controls; speed, direction and how
 * the records are stacked (always on the ring) are fixed.
 */
export class Engine {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  readonly audio = new AudioEngine();

  private composer: EffectComposer;
  private afterimage: AfterimagePass;
  private bloom: UnrealBloomPass;
  private labels: CSS2DRenderer;
  private container: HTMLElement;
  private rotor = new THREE.Group();
  private parts: PlayerParts;
  private records = new Map<RecordId, RecordObject>();
  private pedestals: Map<string, THREE.Group>;
  private shelfLabels = new Map<RecordId, HTMLDivElement>();
  private hint!: { obj: CSS2DObject; el: HTMLDivElement };
  /** a readable name tag in front of each deck control: icon/value always, name when near or pointed at */
  private chips = new Map<DeckControl, { obj: CSS2DObject; el: HTMLDivElement; face: HTMLSpanElement }>();
  private chipNear = false;
  private chipHover: ControlKind | null = null;
  private layerLabels: { obj: CSS2DObject; el: HTMLDivElement }[] = [];
  private flashGlow = 0;
  private cover = 0; // 0 closed .. 1 open (eased in tick)
  private clock = new THREE.Clock();
  private raf = 0;
  private tween: Tween | null = null;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDirty = false;
  private downAt: { x: number; y: number } | null = null;
  private drag: Drag | null = null;
  private hoverControl: ControlKind | null = null;
  private interacting = false;
  private unsub: () => void;
  private ro: ResizeObserver;
  private prev: AppState;
  private elapsed = 0;
  /** zoom: 0 the whole room … 1 at the window (u eases towards uGoal, which the wheel sets) */
  private u = 0;
  /** the widest view, fitted to the screen: both racks of records and the player fill it */
  private farTarget = V(0, 2.5, 0);
  private farDist = WHOLE_DIST;
  private uGoal = 0;

  /** rotor position in flash units */
  private pos = 0;
  private lastFlash = 0;
  /** the slot last standing at the window (for the readings that sing what they show) */
  private lastSeen = 0;
  private layers = 1;
  /** which layers hold a record ([0], [1] or [0, 1]): the strobe visits only these */
  private layerSet: number[] = [0];

  constructor(container: HTMLElement) {
    this.container = container;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'viewport-canvas';
    container.appendChild(this.renderer.domElement);

    this.labels = new CSS2DRenderer();
    this.labels.setSize(w, h);
    this.labels.domElement.className = 'viewport-labels';
    container.appendChild(this.labels.domElement);

    this.scene.background = new THREE.Color('#050506');
    this.scene.fog = new THREE.FogExp2('#050506', 0.026);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.26;

    this.camera = new THREE.PerspectiveCamera(32, w / h, 0.05, 140);
    const s0 = store.get();
    const [p0, t0] = CAMS.whole;
    this.camera.position.copy(s0.started ? p0 : INTRO_CAM);
    if (s0.started && !s0.ready) store.set(() => ({ ready: true }));
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(t0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    // grab to turn and tilt — nothing else: no panning, and the wheel is ours (see onWheel)
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.minDistance = 0.3;
    this.controls.maxDistance = 40;
    this.controls.maxPolarAngle = MAX_POLAR;
    this.controls.addEventListener('start', () => {
      this.tween = null;
      this.interacting = true;
    });
    this.controls.addEventListener('end', () => (this.interacting = false));

    const kit = getKit();
    buildRoom(this.scene);
    this.parts = buildPlayer(kit, this.rotor);
    this.scene.add(this.parts.stand);
    this.pedestals = buildPedestals(kit, this.parts.stand, RECORDS.map((r) => r.id));

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.afterimage = new AfterimagePass(0);
    this.composer.addPass(this.afterimage);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.45, 0.55, 0.9);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    for (const cfg of RECORDS) {
      const rec = new RecordObject(cfg, kit, s0.geometry[cfg.id]);
      rec.place(cfg.tier === 'core' ? 0 : 1, s0.offsets[cfg.id]);
      this.records.set(cfg.id, rec);
      this.parts.stand.add(rec.root);
    }
    this.buildLabels();

    const el = this.renderer.domElement;
    el.addEventListener('pointermove', this.onPointerMove);
    el.addEventListener('wheel', this.onWheel, { passive: false });
    // capture on the container so a grabbed control can switch the orbit off before it reacts
    container.addEventListener('pointerdown', this.onPointerDown, { capture: true });
    window.addEventListener('pointermove', this.onDragMove);
    window.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('pointerleave', () => {
      actions.setHovered(null);
      this.hoverControl = null;
    });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();

    this.prev = store.get();
    this.unsub = store.subscribe(() => this.onState(store.get()));
    this.onState(this.prev, true);
    this.loop();
  }

  // ───────────────────────── labels ─────────────────────────
  private buildLabels() {
    for (let L = 0; L < MAX_LAYERS; L++) {
      const el = document.createElement('div');
      el.className = 'rec-label';
      el.addEventListener('click', () => {
        const id = el.dataset.id as RecordId | undefined;
        if (id) actions.select(id);
      });
      const obj = new CSS2DObject(el);
      this.parts.stand.add(obj);
      this.layerLabels.push({ obj, el });
    }
    // a quiet name under every pedestal
    for (const cfg of RECORDS) {
      const el = document.createElement('div');
      el.className = 'shelf-label';
      el.innerHTML = `<span class="sl-num">${cfg.numeral}</span>`;
      el.addEventListener('click', () => {
        if (store.get().ready) actions.load(cfg.id);
      });
      const obj = new CSS2DObject(el);
      obj.position.copy(shelfAnchor(cfg.id)).add(V(0, -0.5, 1.25));
      this.parts.stand.add(obj);
      this.shelfLabels.set(cfg.id, el);
    }
    // the deck controls' tags: click to press, drag sideways to turn the strobe dial
    for (const k of Object.keys(CONTROL_THETA) as DeckControl[]) {
      const el = document.createElement('div');
      el.className = `deck-chip k-${k}`;
      const face = document.createElement('span');
      face.className = 'dc-face';
      el.append(face);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!store.get().ready) return;
        this.controls.enabled = false;
        this.drag = { kind: k, x: e.clientX, y: e.clientY, moved: 0, acc: 0 };
      });
      const obj = new CSS2DObject(el);
      obj.position.copy(controlAnchor(k));
      this.parts.stand.add(obj);
      this.chips.set(k, { obj, el, face });
    }
    const hintEl = document.createElement('div');
    hintEl.className = 'scene-hint';
    const hintObj = new CSS2DObject(hintEl);
    this.parts.stand.add(hintObj);
    this.hint = { obj: hintObj, el: hintEl };
  }

  private updateLabels(s: AppState) {
    this.layerLabels.forEach(({ obj, el }, L) => {
      const id = L === 0 ? bottomOf(s.stack) : topOf(s.stack);
      // CSS2DRenderer owns style.display (it re-sets it every frame): hide through the object
      obj.visible = !!id;
      if (!id) {
        el.dataset.id = '';
        return;
      }
      const cfg = RECORD_MAP[id];
      const g = s.geometry[id];
      const b = band(g);
      el.dataset.id = id;
      el.className = `rec-label ${cfg.tier} ${s.selected === id ? 'active' : ''} ${s.hovered === id ? 'hover' : ''}`;
      el.innerHTML = `<span class="rl-num">${cfg.numeral}</span>`;
      const y = L === 0 ? b.bottom + 0.1 : b.top + 0.2 + 0.17 * (L - 1);
      obj.position.set(-(g.radius + 0.55), y, 0.9);
    });
    for (const [id, el] of this.shelfLabels) {
      const on = s.stack.includes(id);
      const blocked = !on && !!actions.loadBlocker(id);
      el.className = `shelf-label ${on ? 'away' : ''} ${blocked ? 'blocked' : ''} ${s.hovered === id ? 'hover' : ''}`;
    }
    // the deck tags show the state as well as the name
    const faces: Record<DeckControl, [string, boolean, boolean]> = {
      // [face html, lit, available]
      play: [s.playing ? ICON.pause : ICON.play, s.playing, true],
      // no words: the lamp, and a lit pip for where the dial stands
      strobe: [
        RING.strobe(strobeDial(s)) + ICON.strobe(s.strobe),
        s.strobe,
        true,
      ],
    };
    for (const [k, c] of this.chips) {
      const [html, lit, ok] = faces[k];
      if (c.face.innerHTML !== html) c.face.innerHTML = html;
      c.el.classList.toggle('lit', lit);
      c.el.classList.toggle('na', !ok);
    }
    // one hint at a time, only while it is needed
    let text = '';
    let at = this.parts.coverHintAt;
    if (!s.ready) text = '';
    else if (!s.lidOpen) text = '蓋に触れる';
    else if (s.stack.length === 0) {
      text = '下に置くレコードを選ぶ';
      at = shelfAnchor('I').add(V(0, 1.15, 0));
    } else if (s.stack.length === 1) {
      text = 'stack';
      at = shelfAnchor(bottomOf(s.stack) ? 'IV' : 'I').add(V(0, 1.15, 0));
    }
    // no words in the scene: the hint is a breathing point of light, nothing more
    this.hint.el.textContent = '';
    this.hint.obj.visible = !!text;
    this.hint.obj.position.copy(at);
  }

  // ───────────────────────── state sync ─────────────────────────
  private onState(s: AppState, initial = false) {
    const p = this.prev;
    if (initial || s.geometry !== p.geometry) {
      for (const [id, rec] of this.records) if (initial || s.geometry[id] !== p.geometry[id]) rec.build(s.geometry[id]);
    }
    if (initial || s.stack !== p.stack || s.offsets !== p.offsets || s.started !== p.started) {
      const frameNow = this.pos / this.layers;
      const n = Math.max(1, s.stack.length);
      if (n !== this.layers) {
        this.pos = frameNow * n;
        this.lastFlash = Math.floor(this.pos);
        this.layers = n;
      }
      this.layerSet = s.stack.length ? layersOf(s.stack) : [0];
      for (const [id, rec] of this.records) {
        rec.place(rec.cfg.tier === 'core' ? 0 : 1, s.offsets[id]);
        rec.setTarget(s.started && s.stack.includes(id));
      }
    }
    if (initial || s.stack !== p.stack || s.playing !== p.playing || s.speed !== p.speed || s.direction !== p.direction || s.started !== p.started) {
      this.audio.setPad(s.started && s.playing && s.stack.length > 0, s.speed);
    }
    if (initial || s.master !== p.master || s.muted !== p.muted) this.audio.setMaster(s.master, s.muted);
    if (s.started && !p.started) this.cameraPreset('whole', 3.2);
    // nothing can be grabbed or turned until the view has come all the way in
    if (initial || s.ready !== p.ready) this.controls.enabled = s.ready;
    if (s.lidOpen !== p.lidOpen && !initial) this.audio.thud(s.lidOpen ? 0.9 : 0.7);
    if (s.stack !== p.stack || s.offsets !== p.offsets) {
      // a soft cadence when the two halves meet
      const before = resolve(p.stack, p.offsets).variant?.key;
      const now = resolve(s.stack, s.offsets).variant?.key;
      if (now && now !== before) this.audio.chime(now === 'ring' ? 1 : 0.45);
    }
    this.updateLabels(s);
    this.prev = s;
  }

  // ───────────────────────── commands ─────────────────────────
  /** frame of the bottom record currently at the window (0..23) */
  getFrame(): number {
    return wrapFrame(Math.floor(Math.floor(this.pos) / this.layers));
  }
  /** continuous progress through the loop (0..1) */
  getProgress(): number {
    const f = this.pos / this.layers / FRAMES;
    return f - Math.floor(f);
  }
  /** which stacked layer the window is showing at this flash */
  getLayerAtWindow(): number {
    const f = Math.floor(this.pos);
    return this.layerSet[((f % this.layers) + this.layers) % this.layers] ?? 0;
  }
  setFrame(k: number) {
    this.pos = k * this.layers;
    this.lastFlash = Math.floor(this.pos);
  }
  stepFrames(d: number) {
    this.setFrame(Math.floor(this.pos / this.layers) + d);
  }

  /** the corners of what the widest view must hold: the two racks of pedestals and the player */
  private static FIT_POINTS: THREE.Vector3[] = (() => {
    const pts: THREE.Vector3[] = [];
    // the outer rims of the pedestal discs (left and right), top and bottom of each rack
    for (const x of [-7.3, 7.3]) for (const y of [0.8, 4.9]) pts.push(V(x, y, -0.55));
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      for (const y of [FLOAT + 0.06, DECK_TOP + FLOAT]) pts.push(V(Math.sin(a) * DECK_R, y, Math.cos(a) * DECK_R));
    }
    return pts;
  })();

  /**
   * Fit the widest view to the screen: come as close as the screen's shape allows
   * while every pedestal and the player stay in frame, and centre them.
   */
  private fitWhole() {
    const cam = new THREE.PerspectiveCamera(this.camera.fov, this.camera.aspect, 0.05, 140);
    const dir = new THREE.Vector3(0, Math.cos(FAR_POLAR), Math.sin(FAR_POLAR));
    const target = V(0, 2.85, 0.4);
    const p = new THREE.Vector3();
    const extent = (d: number) => {
      cam.position.copy(target).addScaledVector(dir, d);
      cam.lookAt(target);
      cam.updateMatrixWorld();
      let x = 0, y0 = Infinity, y1 = -Infinity;
      for (const q of Engine.FIT_POINTS) {
        p.copy(q).project(cam);
        x = Math.max(x, Math.abs(p.x));
        y0 = Math.min(y0, p.y);
        y1 = Math.max(y1, p.y);
      }
      return { x, y0, y1 };
    };
    let d = WHOLE_DIST;
    for (let pass = 0; pass < 3; pass++) {
      let lo = 2, hi = 80;
      for (let i = 0; i < 40; i++) {
        d = (lo + hi) / 2;
        const e = extent(d);
        if (e.x <= 0.97 && e.y1 - e.y0 <= 1.9) hi = d;
        else lo = d;
      }
      d = hi;
      // centre the picture vertically
      const e = extent(d);
      const mid = (e.y0 + e.y1) / 2;
      target.y += mid * d * Math.tan(((cam.fov / 2) * Math.PI) / 180);
    }
    this.farTarget.copy(target);
    this.farDist = d;
    // keep the widest view filled when the window changes shape
    if (this.tween && this.tween.whole) {
      const [pos, tgt] = this.wholePose();
      this.tween.toPos.copy(pos);
      this.tween.toTarget.copy(tgt);
    } else if (!this.tween && this.u === 0 && store.get().started) {
      const sph = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
      sph.radius = this.farDist;
      this.controls.target.copy(this.farTarget);
      this.camera.position.setFromSpherical(sph).add(this.farTarget);
    }
  }
  private wholePose(): [THREE.Vector3, THREE.Vector3] {
    const dir = new THREE.Vector3(0, Math.cos(FAR_POLAR), Math.sin(FAR_POLAR));
    return [this.farTarget.clone().addScaledVector(dir, this.farDist), this.farTarget.clone()];
  }

  cameraPreset(p: CameraPreset, dur = 1.5) {
    const [pos, target] = p === 'whole' ? this.wholePose() : CAMS[p];
    this.tween = { fromPos: this.camera.position.clone(), fromTarget: this.controls.target.clone(), toPos: pos.clone(), toTarget: target.clone(), t: 0, dur, whole: p === 'whole' };
    this.u = this.uGoal = 0;
  }
  getZoom() {
    return this.u;
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    if (!store.get().ready) return;
    // lines/pages → pixels; a trackpad pinch arrives as a wheel with ctrlKey and small deltas
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 4 : 1);
    this.uGoal = Math.min(1, Math.max(0, this.uGoal - px * 0.0011));
    this.tween = null;
  };

  /**
   * Move along the zoom path, keeping the angle the view was turned to. Going in, the
   * angle is drawn round to face the window at eye level (fully so at u = 1); coming
   * out, the tilt eases back to the room's own.
   */
  private applyZoom(dt: number) {
    const prev = this.u;
    this.u += (this.uGoal - this.u) * (1 - Math.exp(-dt * 7));
    if (Math.abs(this.uGoal - this.u) < 1e-4) this.u = this.uGoal;
    const du = this.u - prev;
    if (du === 0) return;
    const sph = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    if (du > 0) {
      const k = Math.min(1, du / Math.max(1e-6, 1 - prev));
      sph.phi += (NEAR_POLAR - sph.phi) * k;
      sph.theta += Math.atan2(Math.sin(-sph.theta), Math.cos(-sph.theta)) * k;
    } else {
      const k = Math.min(1, -du / Math.max(1e-6, prev));
      sph.phi += (FAR_POLAR - sph.phi) * k;
    }
    const e = smooth(this.u);
    this.controls.target.lerpVectors(this.farTarget, ZOOM_NEAR_TARGET, e);
    sph.radius = this.farDist * Math.pow(ZOOM_NEAR_DIST / this.farDist, this.u);
    this.camera.position.setFromSpherical(sph).add(this.controls.target);
  }

  // ───────────────────────── pointer ─────────────────────────
  private setPointer(e: PointerEvent) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  private onPointerMove = (e: PointerEvent) => {
    this.setPointer(e);
    this.pointerDirty = true;
  };
  private pickControl(): ControlKind | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.parts.controls.hit, true);
    for (const h of hits) {
      const k = h.object.userData.control as ControlKind | undefined;
      // the open cover floats far above: only grab it where it is
      if (k) return k;
    }
    return null;
  }
  private onPointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement) return;
    this.setPointer(e);
    this.downAt = { x: e.clientX, y: e.clientY };
    const k = store.get().ready ? this.pickControl() : null;
    if (k) {
      this.controls.enabled = false;
      this.drag = { kind: k, x: e.clientX, y: e.clientY, moved: 0, acc: 0 };
    }
  };
  private onDragMove = (e: PointerEvent) => {
    const d = this.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (d.kind === 'strobe') {
      // turn through the detents (no wrap while dragging)
      const steps = Math.trunc((dx - dy) / 26) - d.acc;
      if (steps !== 0) {
        const from = strobeDial(store.get());
        const to = Math.max(0, Math.min(READINGS.length, from + steps));
        if (to !== from) {
          actions.setStrobeDial(to);
          this.audio.click();
        }
      }
      d.acc += steps;
    }
  };
  private onPointerUp = (e: PointerEvent) => {
    const d = this.drag;
    if (d) {
      this.drag = null;
      this.controls.enabled = true;
      if (d.moved < 6) this.pressControl(d.kind);
      this.downAt = null;
      return;
    }
    if (!this.downAt || !store.get().ready) return;
    const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
    this.downAt = null;
    if (moved > 5 || e.target !== this.renderer.domElement) return;
    this.setPointer(e);
    const hit = this.pick();
    if (!hit) return;
    const s = store.get();
    // a record on the player goes back to its pedestal; any other goes on
    if (s.stack.includes(hit)) actions.eject(hit);
    else actions.load(hit);
  };
  private pressControl(k: ControlKind) {
    this.audio.click();
    if (k === 'play') actions.togglePlay();
    else if (k === 'strobe') actions.stepStrobeDial(1);
    else if (k === 'cover') actions.toggleLid();
  }
  private pick(): RecordId | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const objs: THREE.Object3D[] = [];
    for (const r of this.records.values()) objs.push(...r.pickables);
    const hits = this.raycaster.intersectObjects(objs, false);
    return hits.length ? (hits[0].object.userData.recordId as RecordId) : null;
  }

  // ───────────────────────── loop ─────────────────────────
  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    const minH = (50 * Math.PI) / 180;
    const vForH = (2 * Math.atan(Math.tan(minH / 2) / this.camera.aspect) * 180) / Math.PI;
    this.camera.fov = Math.min(64, Math.max(32, vForH));
    this.camera.updateProjectionMatrix();
    this.fitWhole();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.labels.setSize(w, h);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.tick(dt);
    this.composer.render();
    this.labels.render(this.scene, this.camera);
  };

  /** advance the simulation by dt seconds (exposed for debugging/headless checks) */
  tick(dt: number) {
    this.elapsed += dt;
    const s = store.get();
    const n = this.layers;
    let moving = false;
    for (const id of s.stack) {
      const r = this.records.get(id)!;
      if (r.presence < 1) moving = true;
    }
    for (const r of this.records.values()) if (r.presence > 0 && r.presence < 1) moving = true;
    // the platter turns only once its records have landed
    const running = s.started && s.playing && s.stack.length > 0 && !moving;
    if (running) this.pos += s.direction * s.speed * BASE_FPS * n * dt;

    const f = Math.floor(this.pos);
    // rotor angle: with the strobe on, the plate each flash catches depends on how it reads the ring
    const slots = s.strobe ? readingSlot(s.reading, this.pos, this.layerSet) : (MAX_LAYERS * this.pos) / n + this.layerSet[0];
    this.rotor.rotation.y = -slots * SLOT_ANGLE;

    const reads = s.strobe && s.reading !== 'gate';
    if (f !== this.lastFlash) {
      const steps = Math.min(Math.abs(f - this.lastFlash), 4);
      this.lastFlash = f;
      if (running && steps > 0) {
        if (s.strobe) this.flashGlow = 1;
        // the melody keeps one even beat: both records sing on the bottom record's flash
        const L = ((f % n) + n) % n;
        if (!reads && L === 0) {
          const base = Math.floor(f / n);
          for (const id of s.stack) this.audio.note(id, wrapFrame(base + s.offsets[id]), s.speed);
        }
      }
    }
    // any other reading sings what it shows: the plate standing at the window
    const seen = Math.floor(slots + 1e-6);
    if (seen !== this.lastSeen) {
      this.lastSeen = seen;
      if (running && reads) {
        const layer = ((seen % MAX_LAYERS) + MAX_LAYERS) % MAX_LAYERS;
        const id = layer === 0 ? bottomOf(s.stack) : topOf(s.stack);
        if (id) this.audio.note(id, wrapFrame((seen - layer) / MAX_LAYERS + s.offsets[id]), s.speed);
      }
    }

    // records: on their pedestals, in flight, or on the platter
    for (const [id, rec] of this.records) {
      rec.update(dt, s.selected === id, s.hovered === id, this.elapsed);
      const e = smooth(rec.presence);
      const a = shelfAnchor(id);
      const spin = this.elapsed * 0.12 + RECORDS.findIndex((r) => r.id === id) * 1.3;
      rec.root.position.set(a.x * (1 - e), a.y * (1 - e) + Math.sin(Math.PI * e) * 2.4, a.z * (1 - e));
      rec.root.scale.setScalar(SHELF_SCALE + (1 - SHELF_SCALE) * e);
      rec.root.rotation.y = e >= 1 ? this.rotor.rotation.y : lerpAngle(spin, this.rotor.rotation.y, e);
      rec.root.rotation.x = SHELF_TILT * (1 - e);
    }
    for (const [id, ped] of this.pedestals) {
      const r = this.records.get(id as RecordId)!;
      ped.visible = true;
      (ped.children[1] as THREE.Mesh).scale.setScalar(1 + 0.02 * r.presence);
    }

    // persistence of vision — only while the image is steady
    // the double exposure needs the eye to hold one flash until the next
    const hold = s.reading === 'double' ? Math.max(s.persistence, 0.86) : s.persistence;
    const persist = s.strobe && running && !this.interacting && !this.tween ? hold : 0;
    this.afterimage.uniforms['damp'].value = persist;

    // strobe lamp (the light it casts stays steady: a pulsing light would make the deck flicker)
    this.flashGlow = Math.max(0, this.flashGlow - dt * 14);
    const lampOn = s.strobe ? (running ? 0.5 + this.flashGlow * 0.35 : 0.3) : 0.12;
    (this.parts.strobeLamp.material as THREE.MeshBasicMaterial).color.setRGB(2.2 * lampOn, 1.55 * lampOn, 0.85 * lampOn);
    this.parts.strobeLight.intensity = s.strobe && running ? 1.6 : 0;

    // cover
    const coverTarget = s.lidOpen ? 1 : 0;
    this.cover += (coverTarget - this.cover) * (1 - Math.exp(-dt * 1.4));
    if (Math.abs(this.cover - coverTarget) < 0.001) this.cover = coverTarget;
    const cv = this.parts.cover;
    cv.position.y = cv.userData.closedY + smooth(this.cover) * COVER_LIFT;
    cv.rotation.y = smooth(this.cover) * 0.35;

    // deck controls follow the state
    const c = this.parts.controls;
    c.playCap.position.y = s.playing ? 0.05 : 0.075;
    (c.playRing.material as THREE.MeshBasicMaterial).color.setRGB(s.playing ? 2.2 : 0.35, s.playing ? 1.4 : 0.25, s.playing ? 0.6 : 0.15);
    const gem = s.strobe ? 0.62 + 0.18 * this.flashGlow * (running ? 1 : 0) : 0.12;
    (c.strobeGem.material as THREE.MeshBasicMaterial).color.setRGB(2.6 * gem, 1.75 * gem, 0.9 * gem);
    const detent = strobeDial(s);
    c.strobeCollar.rotation.y += (strobeDetentAngle(detent) - c.strobeCollar.rotation.y) * Math.min(1, dt * 12);
    c.strobePips.forEach((p, i) => {
      const on = i === detent;
      (p.material as THREE.MeshBasicMaterial).color.setRGB(on ? 2.4 : 0.2, on ? 1.6 : 0.14, on ? 0.8 : 0.08);
    });
    if (this.pointerDirty && !this.drag) {
      this.pointerDirty = false;
      this.hoverControl = s.ready ? this.pickControl() : null;
      actions.setHovered(s.ready && !this.hoverControl ? this.pick() : null);
    }
    const cursor = !s.ready ? 'default' : this.drag || this.interacting ? 'grabbing' : this.hoverControl || s.hovered ? 'pointer' : 'grab';
    if (this.renderer.domElement.style.cursor !== cursor) this.renderer.domElement.style.cursor = cursor;

    this.updateChips(s);

    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = tw.t < 0.5 ? 4 * tw.t ** 3 : 1 - Math.pow(-2 * tw.t + 2, 3) / 2;
      this.camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
      this.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
      if (tw.t >= 1) this.tween = null;
    } else if (s.started && !s.ready) {
      // the opening move is over: now everything may be touched
      store.set(() => ({ ready: true }));
    } else {
      this.applyZoom(dt);
    }
    this.controls.update();
  }

  /** tags turn away with their controls, and name themselves once you are close enough to read */
  private updateChips(s: AppState) {
    const near = this.u > 0.16;
    const hot = this.drag?.kind ?? this.hoverControl;
    const toCam = new THREE.Vector3();
    // far off the tags sit along the deck's front edge; coming close they rise to float over their controls
    const lift = smooth(Math.min(1, Math.max(0, (this.u - 0.06) / 0.2)));
    for (const [k, c] of this.chips) {
      const th = CONTROL_THETA[k];
      c.obj.position.lerpVectors(controlAnchor(k), controlTop(k), lift);
      c.obj.getWorldPosition(toCam);
      toCam.subVectors(this.camera.position, toCam);
      c.obj.visible = s.ready && Math.sin(th) * toCam.x + Math.cos(th) * toCam.z > 0.4;
      if (near !== this.chipNear || hot !== this.chipHover) c.el.classList.toggle('hot', hot === k);
    }
    if (near !== this.chipNear) for (const c of this.chips.values()) c.el.classList.toggle('near', near);
    this.chipNear = near;
    this.chipHover = hot;
  }

  /** render once without waiting for rAF (debug) */
  renderNow() {
    this.composer.render();
    this.labels.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.unsub();
    this.ro.disconnect();
    this.controls.dispose();
    this.container.removeEventListener('pointerdown', this.onPointerDown, { capture: true });
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    for (const r of this.records.values()) r.dispose();
    this.audio.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labels.domElement.remove();
  }
}
