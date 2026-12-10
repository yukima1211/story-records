import * as THREE from 'three';
import { DECK_TOP, FRAMES, PLATTER_H, PLATTER_TOP, READINGS } from '../data/player';
import type { Kit } from './kit';

// ───────────────────────────────────────────────────────────
//  The instrument: a heavy black drum floating above the floor,
//  a glass cover, and the controls built into the deck itself.
//  Every surface sits a few millimetres away from its neighbour —
//  no two faces share a plane, so nothing z-fights.
// ───────────────────────────────────────────────────────────

/** how high the whole instrument floats above the floor */
export const FLOAT = 1.15;
export const DECK_R = 4.3;
const DECK_BOTTOM = 0.06;
/** controls sit together at the front of the deck ring, between the platter (r 3.3) and the edge */
const CTRL_R = 3.9;

export const COVER_R = 4.0;
export const COVER_H = 3.4;
/** how far the cover rises when it is opened */
export const COVER_LIFT = 6.4;

export type ControlKind = 'speed' | 'play' | 'strobe' | 'direction' | 'phase' | 'cover';

export interface Controls {
  speedKnob: THREE.Group;
  playCap: THREE.Mesh;
  playRing: THREE.Mesh;
  strobeGem: THREE.Mesh;
  /** the collar around the gem: it turns to the strobe dial's detent */
  strobeCollar: THREE.Group;
  /** one pip per detent (0 = off), lit at the current one */
  strobePips: THREE.Mesh[];
  lever: THREE.Group;
  phaseDial: THREE.Group;
  /** meshes the pointer can grab, tagged with userData.control */
  hit: THREE.Object3D[];
}

export interface PlayerParts {
  stand: THREE.Group;
  cover: THREE.Group;
  controls: Controls;
  strobeLamp: THREE.Mesh;
  strobeLight: THREE.PointLight;
  /** front-of-deck position for the "open the cover" hint */
  coverHintAt: THREE.Vector3;
}

/** angle θ around the deck, 0 = front (+z), positive = towards +x */
const onRing = (theta: number, r = CTRL_R) => new THREE.Vector3(Math.sin(theta) * r, 0, Math.cos(theta) * r);
const deg = (d: number) => (d * Math.PI) / 180;

/** where each deck control sits around the front of the ring (the cover is not one of these) */
export type DeckControl = Exclude<ControlKind, 'cover'>;
export const CONTROL_THETA: Record<DeckControl, number> = {
  phase: deg(-22),
  direction: deg(-11),
  play: 0,
  strobe: deg(11),
  speed: deg(22),
};
/** a point just outside the deck edge, in front of a control: where its name hangs (stand space) */
export const controlAnchor = (k: DeckControl) => onRing(CONTROL_THETA[k], DECK_R + 0.32).setY(DECK_TOP - 0.06);
/** a point floating just above a control: where its name hangs once you have come close (stand space) */
/** the STROBE dial's detents: 0 = off, then one per reading, swept over ±108° */
export const STROBE_SWEEP = Math.PI * 0.6;
export const strobeDetentAngle = (i: number) => -STROBE_SWEEP + (i / READINGS.length) * 2 * STROBE_SWEEP;
export const controlTop = (k: DeckControl) => onRing(CONTROL_THETA[k], CTRL_R + 0.05).setY(DECK_TOP + 0.42);


function radialGlow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255, 214, 160, 0.55)');
  grd.addColorStop(0.45, 'rgba(255, 190, 120, 0.16)');
  grd.addColorStop(1, 'rgba(255, 180, 110, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildRoom(scene: THREE.Scene) {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(60, 96),
    new THREE.MeshStandardMaterial({ color: '#08090a', metalness: 0.35, roughness: 0.42 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // the warm pool of light the instrument floats over
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 13),
    new THREE.MeshBasicMaterial({
      map: radialGlow(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      opacity: 0.55,
    }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.01;
  scene.add(glow);

  scene.add(new THREE.HemisphereLight('#7d8290', '#030303', 0.16));
  // one light from high above, like a chapel window
  const key = new THREE.SpotLight('#ffe3c0', 1250, 46, 0.42, 0.85, 2);
  key.position.set(0.8, 15, 5);
  key.target.position.set(0, 1.6, 0.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0003;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#8fa4bb', 0.75);
  rim.position.set(-8, 6, -9);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#d8d2c8', 0.22);
  fill.position.set(-5, 3, 9);
  scene.add(fill);
}

export function buildPlayer(kit: Kit, rotor: THREE.Group): PlayerParts {
  const { geo, mat } = kit;
  const stand = new THREE.Group();
  stand.position.y = FLOAT;

  // ── the drum ──
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(DECK_R, DECK_R * 0.97, DECK_TOP - DECK_BOTTOM, 120), mat.plinth);
  drum.position.y = (DECK_TOP + DECK_BOTTOM) / 2;
  drum.castShadow = drum.receiveShadow = true;
  stand.add(drum);
  // a recessed base under it makes the float read as weight, not lightness
  const base = new THREE.Mesh(new THREE.CylinderGeometry(DECK_R * 0.78, DECK_R * 0.7, 0.22, 96), mat.dark);
  base.position.y = DECK_BOTTOM - 0.11 - 0.004;
  base.castShadow = true;
  stand.add(base);
  // bronze inlays — raised above the deck face, never coplanar
  for (const [r, y] of [
    [3.56, DECK_TOP + 0.008],
    [DECK_R - 0.06, DECK_TOP + 0.008],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 200), mat.bronze);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    stand.add(ring);
  }
  const edge = new THREE.Mesh(new THREE.TorusGeometry(DECK_R + 0.004, 0.012, 6, 200), mat.bronze);
  edge.rotation.x = Math.PI / 2;
  edge.position.y = DECK_TOP - 0.03;
  stand.add(edge);

  // ── the rotor: platter + spindle (the records join it when they are lowered on) ──
  stand.add(rotor);
  const GAP = 0.008;
  const platter = new THREE.Mesh(geo.cyl, [mat.gunmetal, mat.platter, mat.gunmetal]);
  platter.scale.set(6.6, PLATTER_H - GAP, 6.6);
  platter.position.y = DECK_TOP + GAP + (PLATTER_H - GAP) / 2;
  platter.castShadow = platter.receiveShadow = true;
  rotor.add(platter);
  const spindle = new THREE.Mesh(geo.cyl, mat.brass);
  spindle.scale.set(0.07, 2.2, 0.07);
  spindle.position.y = PLATTER_TOP + 1.1;
  rotor.add(spindle);
  const cap = new THREE.Mesh(geo.sphere, mat.brass);
  cap.scale.setScalar(0.05);
  cap.position.y = PLATTER_TOP + 2.2;
  rotor.add(cap);

  // ── window marker (front) ──
  const mark = new THREE.Mesh(geo.box, kit.mat.glow);
  mark.scale.set(0.34, 0.006, 0.02);
  mark.position.copy(onRing(0, 3.62)).setY(DECK_TOP + 0.006);
  stand.add(mark);

  // ── strobe lamp on a slim arm, aimed at the window ──
  const arm = new THREE.Group();
  arm.position.copy(onRing(deg(52), 3.98)).setY(DECK_TOP);
  const post = new THREE.Mesh(geo.cyl, mat.gunmetal);
  post.scale.set(0.06, 1.25, 0.06);
  post.position.y = 0.625;
  arm.add(post);
  const head = new THREE.Mesh(geo.box, mat.gunmetal);
  head.scale.set(0.15, 0.11, 0.2);
  head.position.y = 1.25;
  arm.add(head);
  const strobeLamp = new THREE.Mesh(geo.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.3, 0.2), toneMapped: false }));
  strobeLamp.scale.set(0.11, 0.02, 0.11);
  strobeLamp.rotation.x = Math.PI / 2;
  strobeLamp.position.set(0, 1.25, -0.105);
  arm.add(strobeLamp);
  {
    // the lamp face (local −z) points at the window
    const d = new THREE.Vector3(0, 0, 2.85).sub(arm.position);
    arm.rotation.y = Math.atan2(-d.x, -d.z);
  }
  stand.add(arm);
  const strobeLight = new THREE.PointLight('#ffd8a8', 0, 6, 1.6);
  strobeLight.position.copy(onRing(deg(30), 3.7)).setY(DECK_TOP + 1.25);
  stand.add(strobeLight);

  // ── controls ──
  const hit: THREE.Object3D[] = [];
  const proxyMat = new THREE.MeshBasicMaterial();
  const tag = (o: THREE.Object3D, kind: ControlKind, proxy?: [number, number]) => {
    if (proxy) {
      // an invisible, generous grab volume: small parts are easy to hit
      const [r, h] = proxy;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), proxyMat);
      p.position.y = h / 2;
      p.visible = false;
      o.add(p);
    }
    o.traverse((c) => (c.userData.control = kind));
    hit.push(o);
  };
  const place = (o: THREE.Object3D, theta: number, r = CTRL_R) => {
    o.position.copy(onRing(theta, r)).setY(DECK_TOP);
    o.rotation.y = theta;
    stand.add(o);
  };

  // SPEED — a heavy knurled brass knob
  const speedKnob = new THREE.Group();
  const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 48), mat.brass);
  knobBody.position.y = 0.08 + 0.004;
  knobBody.castShadow = true;
  speedKnob.add(knobBody);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const ridge = new THREE.Mesh(geo.box, mat.bronze);
    ridge.scale.set(0.012, 0.14, 0.02);
    ridge.position.set(Math.sin(a) * 0.255, 0.084, Math.cos(a) * 0.255);
    ridge.rotation.y = a;
    speedKnob.add(ridge);
  }
  const pointer = new THREE.Mesh(geo.box, kit.mat.glow);
  pointer.scale.set(0.018, 0.006, 0.16);
  pointer.position.set(0, 0.167, 0.1);
  speedKnob.add(pointer);
  const speedHolder = new THREE.Group();
  speedHolder.add(speedKnob);
  place(speedHolder, CONTROL_THETA.speed);
  tag(speedHolder, 'speed', [0.36, 0.3]);
  // a scale of ticks around the knob
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI * 0.8 + (i / 12) * Math.PI * 1.6;
    const t = new THREE.Mesh(geo.box, mat.bronze);
    t.scale.set(0.008, 0.004, 0.05);
    t.position.set(Math.sin(a) * 0.33, 0.004, Math.cos(a) * 0.33);
    t.rotation.y = a;
    speedHolder.add(t);
  }

  // PLAY — a stone button that sinks while the turntable runs
  const playHolder = new THREE.Group();
  const playBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 40), mat.gunmetal);
  playBase.position.y = 0.015 + 0.004;
  playHolder.add(playBase);
  const playCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.08, 40), mat.dark);
  playCap.position.y = 0.07;
  playCap.castShadow = true;
  playHolder.add(playCap);
  const playRing = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.006, 6, 48), kit.mat.glow.clone());
  playRing.rotation.x = Math.PI / 2;
  playRing.position.y = 0.036;
  playHolder.add(playRing);
  place(playHolder, CONTROL_THETA.play);
  tag(playHolder, 'play', [0.26, 0.22]);

  // STROBE — a lamp-gem set in a turning collar: off, then one detent per way of reading the ring
  const strobeHolder = new THREE.Group();
  const gemBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.03, 48), mat.gunmetal);
  gemBase.position.y = 0.015 + 0.004;
  strobeHolder.add(gemBase);
  const strobeCollar = new THREE.Group();
  const collarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.07, 48, 1, true), mat.gunmetal);
  collarBody.position.y = 0.034 + 0.035;
  collarBody.castShadow = true;
  strobeCollar.add(collarBody);
  const collarTop = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.145, 48), mat.dark);
  collarTop.rotation.x = -Math.PI / 2;
  collarTop.position.y = 0.105;
  strobeCollar.add(collarTop);
  // grip ridges on the collar
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const ridge = new THREE.Mesh(geo.box, mat.bronze);
    ridge.scale.set(0.008, 0.06, 0.012);
    ridge.position.set(Math.sin(a) * 0.152, 0.069, Math.cos(a) * 0.152);
    ridge.rotation.y = a;
    strobeCollar.add(ridge);
  }
  const collarMark = new THREE.Mesh(geo.box, kit.mat.glow);
  collarMark.scale.set(0.014, 0.004, 0.05);
  collarMark.position.set(0, 0.108, 0.118);
  strobeCollar.add(collarMark);
  strobeHolder.add(strobeCollar);
  const strobeGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.2, 0.1), toneMapped: false }),
  );
  strobeGem.position.y = 0.1;
  strobeGem.scale.y = 0.7;
  strobeHolder.add(strobeGem);
  // detent pips on the base, around the collar
  const strobePips: THREE.Mesh[] = [];
  for (let i = 0; i <= READINGS.length; i++) {
    const a = strobeDetentAngle(i);
    const pip = new THREE.Mesh(
      i === 0 ? new THREE.TorusGeometry(0.011, 0.003, 6, 16) : new THREE.CylinderGeometry(0.011, 0.011, 0.004, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.22, 0.14), toneMapped: false }),
    );
    if (i === 0) pip.rotation.x = Math.PI / 2;
    pip.position.set(Math.sin(a) * 0.185, 0.036, Math.cos(a) * 0.185);
    strobeHolder.add(pip);
    strobePips.push(pip);
  }
  place(strobeHolder, CONTROL_THETA.strobe);
  tag(strobeHolder, 'strobe', [0.26, 0.2]);

  // DIRECTION — a lever that leans to the side the platter turns
  const dirHolder = new THREE.Group();
  const slot = new THREE.Mesh(geo.box, mat.dark);
  slot.scale.set(0.36, 0.02, 0.09);
  slot.position.y = 0.01 + 0.004;
  dirHolder.add(slot);
  const lever = new THREE.Group();
  lever.position.y = 0.024;
  const stick = new THREE.Mesh(geo.cyl, mat.brass);
  stick.scale.set(0.035, 0.32, 0.035);
  stick.position.y = 0.16;
  lever.add(stick);
  const knobTop = new THREE.Mesh(geo.sphere, mat.dark);
  knobTop.scale.setScalar(0.055);
  knobTop.position.y = 0.33;
  lever.add(knobTop);
  dirHolder.add(lever);
  place(dirHolder, CONTROL_THETA.direction);
  tag(dirHolder, 'direction', [0.28, 0.45]);

  // PHASE — a notched dial: turning it rehangs the top record one plate along
  const phaseHolder = new THREE.Group();
  const phaseDial = new THREE.Group();
  const dialBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.07, 48), mat.gunmetal);
  dialBody.position.y = 0.035 + 0.004;
  dialBody.castShadow = true;
  phaseDial.add(dialBody);
  for (let i = 0; i < FRAMES; i++) {
    const a = (i / FRAMES) * Math.PI * 2;
    const notch = new THREE.Mesh(geo.box, i === 0 ? kit.mat.glow : mat.brass);
    notch.scale.set(0.012, 0.006, i === 0 ? 0.1 : 0.05);
    notch.position.set(Math.sin(a) * 0.2, 0.077, Math.cos(a) * 0.2);
    notch.rotation.y = a;
    phaseDial.add(notch);
  }
  phaseHolder.add(phaseDial);
  const phaseIndex = new THREE.Mesh(geo.box, kit.mat.glow);
  phaseIndex.scale.set(0.012, 0.004, 0.06);
  phaseIndex.position.set(0, 0.004, 0.33);
  phaseHolder.add(phaseIndex);
  place(phaseHolder, CONTROL_THETA.phase);
  tag(phaseHolder, 'phase', [0.36, 0.2]);

  // ── the glass cover ──
  const cover = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: '#aab4bf',
    metalness: 0.6,
    roughness: 0.22,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(COVER_R, COVER_R, COVER_H, 120, 1, true), glass);
  wall.position.y = COVER_H / 2;
  wall.renderOrder = 3;
  cover.add(wall);
  const lidTop = new THREE.Mesh(
    new THREE.CircleGeometry(COVER_R, 120),
    new THREE.MeshStandardMaterial({ color: '#0b0c0e', metalness: 0.8, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  lidTop.rotation.x = -Math.PI / 2;
  lidTop.position.y = COVER_H;
  lidTop.renderOrder = 3;
  cover.add(lidTop);
  for (const y of [0.02, COVER_H]) {
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(COVER_R, 0.03, 8, 160), mat.bronze);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = y;
    cover.add(rimRing);
  }
  cover.position.y = DECK_TOP + 0.012;
  cover.userData.closedY = cover.position.y;
  stand.add(cover);
  tag(cover, 'cover');

  const coverHintAt = onRing(0, COVER_R + 0.2).setY(DECK_TOP + COVER_H * 0.55);

  return {
    stand,
    cover,
    controls: { speedKnob, playCap, playRing, strobeGem, strobeCollar, strobePips, lever, phaseDial, hit },
    strobeLamp,
    strobeLight,
    coverHintAt,
  };
}

/** where each record rests when it is not on the turntable (stand space) */
export const SHELF_SCALE = 0.34;
/** resting records lean towards the viewer so they read as rings, not as lines */
export const SHELF_TILT = 0.32;
export function shelfAnchor(id: string): THREE.Vector3 {
  const col: Record<string, [number, number]> = {
    I: [-1, 0],
    II: [-1, 1],
    III: [-1, 2],
    IV: [1, 0],
    V: [1, 1],
    VI: [1, 2],
  };
  const [side, row] = col[id];
  return new THREE.Vector3(side * 5.8, 3.0 - row * 1.55, -0.6);
}

export function buildPedestals(kit: Kit, stand: THREE.Group, ids: string[]) {
  const { mat } = kit;
  const out = new Map<string, THREE.Group>();
  for (const id of ids) {
    const a = shelfAnchor(id);
    const g = new THREE.Group();
    g.position.copy(a);
    g.rotation.x = SHELF_TILT;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.06, 0.06, 64), mat.plinth);
    disc.position.y = SHELF_SCALE * 0.6 - 0.04;
    disc.receiveShadow = true;
    g.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.006, 6, 96), mat.bronze);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = disc.position.y + 0.031;
    g.add(rim);
    stand.add(g);
    out.set(id, g);
  }
  return out;
}
