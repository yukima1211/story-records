import * as THREE from 'three';
import { FRAMES, PLATTER_TOP, SLOT_ANGLE, TAU, band, slotOf, vignetteScale } from '../data/player';
import type { GeometryParams, RecordConfig, RecordId } from '../data/types';
import type { Kit } from './kit';
import { resolveFrames } from './frames';

function labelTexture(cfg: RecordConfig): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const cx = s / 2;
  g.fillStyle = '#121214';
  g.beginPath();
  g.arc(cx, cx, cx, 0, TAU);
  g.fill();
  g.strokeStyle = cfg.accent;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(cx, cx, cx - 24, 0, TAU);
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(cx, cx, cx - 40, 0, TAU);
  g.stroke();
  g.fillStyle = cfg.accent;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '500 150px "Cormorant Garamond", Georgia, serif';
  g.fillText(cfg.numeral, cx, cx - 50);
  g.font = '500 38px "IBM Plex Mono", monospace';
  g.fillStyle = '#d8d2c6';
  g.fillText(cfg.name.split('').join(' '), cx, cx + 70);
  g.font = '400 22px "IBM Plex Mono", monospace';
  g.fillStyle = '#7a7770';
  g.fillText(cfg.tier === 'core' ? 'CORE RECORD' : 'OVERLAY RECORD', cx, cx + 125);
  g.font = '400 20px "IBM Plex Mono", monospace';
  g.fillStyle = '#5d5a55';
  const txt = ` STORY RECORDS · ${cfg.numeral} · ${cfg.name} · ${FRAMES} FRAMES · `.repeat(2);
  for (let i = 0; i < txt.length; i++) {
    const a = (i / txt.length) * TAU - Math.PI / 2;
    g.save();
    g.translate(cx + Math.cos(a) * (cx - 62), cx + Math.sin(a) * (cx - 62));
    g.rotate(a + Math.PI / 2);
    g.fillText(txt[i], 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * One record = FRAMES plates (one frame each) + its mount (standing rail or hanger ring).
 * It never rotates on its own: it is placed on the player's single rotor.
 */
export class RecordObject {
  readonly id: RecordId;
  readonly cfg: RecordConfig;
  readonly root = new THREE.Group();
  readonly pickables: THREE.Object3D[] = [];

  layer = 0;
  offset = 0;
  presence = 0;
  target = 0;
  geometry: GeometryParams;

  private kit: Kit;
  private plates: THREE.Group[] = [];
  private mount = new THREE.Group();
  private plateRoot = new THREE.Group();
  private figureMat: THREE.MeshStandardMaterial;
  private accentMat: THREE.MeshStandardMaterial;
  private labelTex: THREE.CanvasTexture;
  private labelMat: THREE.MeshStandardMaterial;
  private highlightMat: THREE.MeshBasicMaterial;
  private highlight: THREE.Mesh;
  private ownGeo: THREE.BufferGeometry[] = [];
  private hullGeo: THREE.BufferGeometry | null = null;
  /** balloon centre on each plate, in that plate's own space (null = no balloon on this plate) */
  private balloonLocal: (THREE.Vector3 | null)[] = [];

  constructor(cfg: RecordConfig, kit: Kit, geometry: GeometryParams) {
    this.id = cfg.id;
    this.cfg = cfg;
    this.kit = kit;
    this.geometry = geometry;
    // figures are matte plaster: they read as small sculptures under the key light
    this.figureMat = new THREE.MeshStandardMaterial({ color: cfg.tint, metalness: 0.02, roughness: 0.78 });
    this.accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accent,
      metalness: 1,
      roughness: 0.35,
      emissive: cfg.accent,
      emissiveIntensity: 0.08,
    });
    this.labelTex = labelTexture(cfg);
    this.labelMat = new THREE.MeshStandardMaterial({ map: this.labelTex, metalness: 0.3, roughness: 0.6 });
    this.highlightMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(cfg.accent).multiplyScalar(0.7),
      transparent: true,
      opacity: 0,
      toneMapped: false,
      depthWrite: false,
    });
    this.highlight = new THREE.Mesh(new THREE.TorusGeometry(1, 0.01, 6, 160), this.highlightMat);
    this.highlight.rotation.x = Math.PI / 2;
    this.root.add(this.mount, this.plateRoot, this.highlight);
    this.build(geometry);
  }

  /** build the frame plates (only on geometry change) */
  build(geometry: GeometryParams) {
    this.geometry = geometry;
    const g = geometry;
    const { geo, mat } = this.kit;
    this.plateRoot.clear();
    this.plates = [];
    this.pickables.length = 0;
    const factory = resolveFrames(this.cfg.frames);
    const vs = vignetteScale(g);

    for (let k = 0; k < FRAMES; k++) {
      const pg = new THREE.Group();
      const slab = new THREE.Mesh(geo.box, mat.plate);
      slab.scale.set(g.plateWidth, g.plateHeight, g.plateThickness);
      slab.castShadow = true;
      slab.receiveShadow = true;
      slab.userData.recordId = this.id;
      this.pickables.push(slab);
      pg.add(slab);
      // accent edge identifies the record inside the interleaved ring (sits proud of the slab)
      const tab = new THREE.Mesh(geo.box, this.accentMat);
      tab.scale.set(g.plateWidth + 0.006, 0.01, g.plateThickness + 0.008);
      pg.add(tab);
      tab.userData.edge = true;
      const content = factory(k, {
        kit: this.kit,
        figureMat: this.figureMat,
        accentMat: this.accentMat,
        enter: this.cfg.balloon,
      });
      content.position.z = g.plateThickness / 2 + 0.006;
      // the top records are the other side of the gate: drawn the same way, mirrored
      content.scale.set(this.cfg.tier === 'overlay' ? -vs : vs, vs, vs);
      pg.add(content);
      pg.userData.frame = k;
      this.plateRoot.add(pg);
      this.plates.push(pg);
      // where the temari sits on this plate, in the plate's own space
      let b: THREE.Object3D | null = null;
      content.traverse((o) => {
        if (!b && o.userData.balloon) b = o;
      });
      if (b) {
        pg.updateMatrixWorld(true);
        const w = (b as THREE.Object3D).getWorldPosition(new THREE.Vector3());
        this.balloonLocal[k] = pg.worldToLocal(w);
      } else this.balloonLocal[k] = null;
    }
    // an invisible hull so the whole record is easy to point at (also when it is small on its pedestal)
    const b = band(g);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(g.radius + 0.12, g.radius + 0.12, b.top - b.bottom + 0.3, 32), mat.dark);
    hull.position.y = (b.top + b.bottom) / 2;
    hull.visible = false;
    hull.userData.recordId = this.id;
    this.hullGeo?.dispose();
    this.hullGeo = hull.geometry;
    this.plateRoot.add(hull);
    this.pickables.push(hull);
    this.place(this.layer, this.offset, true);
  }

  /** put the record on layer L (0 = standing on the platter, 1/2 = hanging from above) */
  place(layer: number, offset: number, force = false) {
    if (!force && layer === this.layer && offset === this.offset) return;
    const layerChanged = force || layer !== this.layer;
    this.layer = layer;
    this.offset = offset;
    const g = this.geometry;
    const b = band(g);
    const hanging = layer > 0;
    const cy = (b.top + b.bottom) / 2;

    for (let k = 0; k < FRAMES; k++) {
      const s = slotOf(layer, k, offset);
      const a = s * SLOT_ANGLE;
      const pg = this.plates[k];
      pg.position.set(Math.sin(a) * g.radius, cy, Math.cos(a) * g.radius);
      pg.rotation.y = a;
      const tab = pg.children.find((c) => c.userData.edge)!;
      tab.position.y = hanging ? g.plateHeight / 2 : -g.plateHeight / 2;
    }

    if (layerChanged) this.buildMount(layer);
    else this.positionDrops();
  }

  private ringY() {
    return band(this.geometry).top + 0.2 + 0.17 * (this.layer - 1);
  }

  private buildMount(layer: number) {
    const { geo, mat } = this.kit;
    const g = this.geometry;
    this.mount.clear();
    this.ownGeo.forEach((x) => x.dispose());
    this.ownGeo = [];
    const b = band(g);

    if (layer === 0) {
      // standing: a rail on the platter that the plates stand in
      const railGeo = new THREE.TorusGeometry(g.radius, 0.014, 6, 200);
      this.ownGeo.push(railGeo);
      // both rails stay below the floor line drawn on the plates, so they never cross a figure
      for (const dy of [0.01, 0.032]) {
        const rail = new THREE.Mesh(railGeo, mat.brass);
        rail.rotation.x = Math.PI / 2;
        rail.position.y = b.bottom + dy;
        this.mount.add(rail);
      }
      const disc = new THREE.Mesh(geo.cyl, [mat.gunmetal, this.labelMat, mat.gunmetal]);
      disc.scale.set(1.4, 0.014, 1.4);
      disc.position.y = PLATTER_TOP + 0.007 + g.elevation;
      this.mount.add(disc);
      this.highlight.scale.setScalar(g.radius + 0.28);
      this.highlight.position.y = PLATTER_TOP + 0.01;
    } else {
      // hanging: hub on the spindle + spokes + hanger ring + a drop rod per plate
      const y = this.ringY();
      const ringGeo = new THREE.TorusGeometry(g.radius, 0.016, 8, 200);
      this.ownGeo.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, mat.gunmetal);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      ring.userData.recordId = this.id;
      this.pickables.push(ring);
      this.mount.add(ring);
      const ring2 = new THREE.Mesh(ringGeo, mat.bronze); // quiet: the accent lives on the plate edges
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = y + 0.03;
      ring2.scale.setScalar(0.985);
      this.mount.add(ring2);
      const hub = new THREE.Mesh(geo.cyl, [mat.gunmetal, this.labelMat, mat.gunmetal]);
      hub.scale.set(0.9, 0.05, 0.9);
      hub.position.y = y;
      hub.userData.recordId = this.id;
      this.pickables.push(hub);
      this.mount.add(hub);
      const spokes = 4;
      for (let i = 0; i < spokes; i++) {
        const a = (i / spokes) * TAU + this.layer * 0.4;
        const sp = new THREE.Mesh(geo.box, mat.gunmetal);
        sp.scale.set(0.022, 0.018, g.radius - 0.4);
        sp.position.set(Math.sin(a) * (g.radius / 2 + 0.2), y, Math.cos(a) * (g.radius / 2 + 0.2));
        sp.rotation.y = a;
        this.mount.add(sp);
      }
      const drops = new THREE.Group();
      drops.name = 'drops';
      this.mount.add(drops);
      this.positionDrops();
      this.highlight.scale.setScalar(g.radius + 0.12);
      this.highlight.position.y = y + 0.05;
    }
  }

  private positionDrops() {
    const drops = this.mount.getObjectByName('drops') as THREE.Group | undefined;
    if (!drops) return;
    drops.clear();
    const { geo, mat } = this.kit;
    const b = band(this.geometry);
    const y = this.ringY();
    const len = y - b.top;
    for (const pg of this.plates) {
      const rod = new THREE.Mesh(geo.box, mat.gunmetal);
      rod.scale.set(0.012, len, 0.012);
      rod.position.set(pg.position.x, b.top + len / 2, pg.position.z);
      drops.add(rod);
    }
  }

  /** world position of the balloon on plate k, or null */
  balloonWorld(k: number): THREE.Vector3 | null {
    const l = this.balloonLocal[k];
    if (!l) return null;
    const pg = this.plates[k];
    pg.updateWorldMatrix(true, false);
    return pg.localToWorld(l.clone());
  }

  setTarget(on: boolean) {
    this.target = on ? 1 : 0;
  }

  /**
   * presence: 0 = resting on its pedestal, 1 = on the turntable.
   * The engine moves the record between the two; this only eases the value.
   */
  update(dt: number, selected: boolean, hovered: boolean, time: number) {
    const k = 1 - Math.exp(-dt * 2.2);
    this.presence += (this.target - this.presence) * k;
    if (Math.abs(this.presence - this.target) < 0.002) this.presence = this.target;
    // only a faint ring under the pointer: selection itself stays quiet
    void selected;
    void time;
    const sel = hovered ? 0.35 : 0;
    this.highlightMat.opacity += (sel - this.highlightMat.opacity) * Math.min(1, dt * 8);
    this.highlight.visible = this.highlightMat.opacity > 0.01;
  }

  dispose() {
    this.hullGeo?.dispose();
    this.ownGeo.forEach((g) => g.dispose());
    this.highlight.geometry.dispose();
    this.highlightMat.dispose();
    this.figureMat.dispose();
    this.accentMat.dispose();
    this.labelTex.dispose();
    this.labelMat.dispose();
  }
}
