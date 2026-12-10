import * as THREE from 'three';
import { FLY } from '../../data/player';
import type { Kit } from '../kit';
import { mesh } from '../primitives';
import {
  GROUND,
  STAND_X,
  ballPhase,
  buildStage,
  flight,
  fold,
  since,
  temari,
  track,
  type FrameFactory,
} from './common';

// ─── V  渡り — a red-crowned crane ───
// With the temari: takes it on its back between raised wings and dances,
// neck up to the sky. Without it: folds its wings, draws one leg up and
// tucks its head into its back to sleep standing.

interface CranePose {
  neck1?: number;
  neck2?: number;
  head?: number;
  /** 0 folded … 1 raised */
  wing?: number;
  /** 0 standing on both legs … 1 one leg drawn up */
  tuck?: number;
  lift?: number;
  pitch?: number;
}

const KEYS: Record<number, CranePose> = {
  0: { neck1: -0.35, neck2: 0.25, head: 0.3, wing: 0.3 },
  2: { neck1: -0.5, neck2: 0.3, head: 0.3, wing: 0.65 },
  4: { neck1: -0.3, neck2: 0.2, head: 0.2, wing: 0.9, pitch: 0.08 },
  5: { neck1: 0.05, neck2: -0.15, head: 0, wing: 0.35 },
  6: { neck1: 0.15, neck2: -0.1, head: -0.5, wing: 1 },
  7: { neck1: 0.1, neck2: -0.1, head: -0.3, wing: 0.55 },
  8: { neck1: 0.25, neck2: -0.1, head: -0.7, wing: 1, lift: 0.02 },
  18: { neck1: -0.35, neck2: 0.25, head: 0.3, wing: 0.3 },
  20: { neck1: -0.1, neck2: 0.4, head: 0.3, wing: 0.05 },
  22: { neck1: -0.9, neck2: 1.4, head: 0.6, wing: 0, tuck: 1 },
  24: { neck1: 0.3, neck2: 1.8, head: 1.2, wing: 0, tuck: 1 },
  26: { neck1: 0.5, neck2: 2.2, head: 1.4, wing: 0, tuck: 1 },
};

interface Crane {
  root: THREE.Group;
  body: THREE.Group;
  neck1: THREE.Group;
  neck2: THREE.Group;
  head: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  legR: THREE.Group;
  back: THREE.Object3D;
}

function buildCrane(kit: Kit, white: THREE.Material): Crane {
  const { geo, mat } = kit;
  const black = mat.dark;
  const root = new THREE.Group();
  const HIP = 0.16;
  // legs, a little apart so both read in three-quarter view (the near one can be drawn up)
  const legL = new THREE.Group();
  legL.position.set(-0.01, HIP, -0.008);
  legL.add(mesh(geo.box, black, 0.005, HIP, 0.005, 0, -HIP / 2, 0));
  const legR = new THREE.Group();
  legR.position.set(0.01, HIP, 0.01);
  legR.add(mesh(geo.box, black, 0.005, HIP, 0.005, 0, -HIP / 2, 0));
  root.add(legL, legR);

  // a long, slightly raised body
  const body = new THREE.Group();
  body.position.set(0, HIP + 0.028, 0);
  root.add(body);
  const torso = mesh(geo.sphere, white, 0.08, 0.036, 0.036);
  torso.rotation.z = 0.12;
  body.add(torso);
  // the dark tail plumes hang over the back end
  const tail = mesh(geo.cone, black, 0.05, 0.07, 0.04, -0.075, -0.012, 0);
  tail.rotation.z = Math.PI / 2 + 0.35;
  body.add(tail);

  // wings: a white blade with dark tips, hinged at the shoulder
  const wing = (side: 1 | -1) => {
    const w = new THREE.Group();
    w.position.set(0.01, 0.018, side * 0.03);
    const blade = new THREE.Group();
    blade.add(mesh(geo.box, white, 0.12, 0.004, 0.075, -0.02, 0, side * 0.036));
    blade.add(mesh(geo.box, black, 0.05, 0.005, 0.03, -0.065, 0, side * 0.062)); // dark flight feathers
    w.add(blade);
    body.add(w);
    return w;
  };
  const wingL = wing(-1);
  const wingR = wing(1);

  // an S-shaped neck: white below, black above, red crown on the head
  const neck1 = new THREE.Group();
  neck1.position.set(0.066, 0.016, 0);
  neck1.add(mesh(geo.cyl, white, 0.016, 0.085, 0.016, 0, 0.042, 0));
  body.add(neck1);
  const neck2 = new THREE.Group();
  neck2.position.set(0, 0.085, 0);
  neck2.add(mesh(geo.cyl, black, 0.013, 0.07, 0.013, 0, 0.035, 0));
  neck1.add(neck2);
  const head = new THREE.Group();
  head.position.set(0, 0.072, 0);
  head.add(mesh(geo.sphere, black, 0.016, 0.015, 0.014));
  head.add(mesh(geo.sphere, white, 0.012, 0.012, 0.0145, -0.006, 0, 0)); // white nape
  head.add(mesh(geo.sphere, mat.red, 0.009, 0.006, 0.009, 0.003, 0.012, 0)); // the red crown
  const beak = mesh(geo.cone, mat.bronze, 0.008, 0.05, 0.008, 0.036, -0.002, 0);
  beak.rotation.z = -Math.PI / 2;
  head.add(beak);
  neck2.add(head);

  const back = new THREE.Object3D();
  back.position.set(-0.005, 0.052, 0);
  body.add(back);
  return { root, body, neck1, neck2, head, wingL, wingR, legR, back };
}

function poseCrane(c: Crane, p: CranePose) {
  c.root.position.set(STAND_X - 0.005, GROUND + (p.lift ?? 0), 0.09);
  c.root.rotation.y = -0.45; // three-quarter: facing the gate, a little towards us
  c.body.rotation.z = -(p.pitch ?? 0);
  c.neck1.rotation.z = p.neck1 ?? 0;
  c.neck2.rotation.z = p.neck2 ?? 0;
  c.head.rotation.z = p.head ?? 0;
  // folded: the blades lie down along the flanks; raised: they open up and out
  const w = p.wing ?? 0;
  const a = -1.25 + 2.25 * w;
  c.wingL.rotation.set(a, 0, w * 0.3);
  c.wingR.rotation.set(-a, 0, w * 0.3);
  const t = p.tuck ?? 0;
  c.legR.rotation.z = t * 1.9;
  c.legR.scale.y = 1 - t * 0.45;
}

const backOf = (g: THREE.Object3D, c: Crane) => {
  g.updateMatrixWorld(true);
  return g.worldToLocal(c.back.getWorldPosition(new THREE.Vector3()));
};

export const crane: FrameFactory = (k, { kit, figureMat, enter }) => {
  const j = since(k, enter);
  const fj = fold(j);
  const g = new THREE.Group();
  g.add(buildStage(kit));
  const c = buildCrane(kit, figureMat);
  poseCrane(c, track(KEYS, fj));
  g.add(c.root);

  const ph = ballPhase(j);
  if (ph.kind === 'held') {
    g.add(temari(kit, backOf(g, c), 1, j * 0.55));
  } else if (ph.kind === 'fly') {
    const tg = new THREE.Group();
    const tc = buildCrane(kit, figureMat);
    poseCrane(tc, track(KEYS, FLY));
    tg.add(tc.root);
    const { p, scale } = flight(backOf(tg, tc), ph.s);
    g.add(temari(kit, p, scale, j * 0.55));
  }
  return g;
};
