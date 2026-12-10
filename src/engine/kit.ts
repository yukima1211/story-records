import * as THREE from 'three';

// Shared geometries & materials. Created once, reused by every plate,
// so changing plate counts never allocates per-mesh geometry.

function gearGeometry(teeth: number, rOuter: number, rRoot: number, rHole: number, depth: number) {
  const shape = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const k = i % 4;
    const r = k === 1 || k === 2 ? rOuter : rRoot;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, rHole, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function grooveTexture(): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c0c0e';
  ctx.fillRect(0, 0, size, size);
  const cx = size / 2;
  for (let r = 60; r < size / 2; r += 2.2) {
    const a = 0.05 + 0.06 * Math.abs(Math.sin(r * 0.37)) + (Math.random() * 0.03);
    ctx.strokeStyle = `rgba(150,150,155,${a})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cx, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // a few wide "track gaps"
  for (const r of [180, 280, 380, 460]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cx, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function brushedTexture(): THREE.CanvasTexture {
  const w = 256;
  const c = document.createElement('canvas');
  c.width = c.height = w;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, w);
  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * w;
    const v = 110 + Math.random() * 40;
    ctx.strokeStyle = `rgba(${v},${v},${v},0.25)`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export interface Kit {
  geo: {
    box: THREE.BoxGeometry;
    sphere: THREE.SphereGeometry;
    cyl: THREE.CylinderGeometry;
    taper: THREE.CylinderGeometry;
    cone: THREE.ConeGeometry;
    cone4: THREE.ConeGeometry;
    torus: THREE.TorusGeometry;
    gear: THREE.ExtrudeGeometry;
    bigGear: THREE.ExtrudeGeometry;
    beam: THREE.ConeGeometry;
    bell: THREE.LatheGeometry;
  };
  mat: {
    plate: THREE.MeshStandardMaterial;
    stage: THREE.MeshStandardMaterial;
    platter: THREE.MeshStandardMaterial;
    gunmetal: THREE.MeshStandardMaterial;
    plinth: THREE.MeshStandardMaterial;
    dark: THREE.MeshStandardMaterial;
    brass: THREE.MeshStandardMaterial;
    bronze: THREE.MeshStandardMaterial;
    glow: THREE.MeshBasicMaterial;
    glowCool: THREE.MeshBasicMaterial;
    ghost: THREE.MeshBasicMaterial;
    beam: THREE.MeshBasicMaterial;
    sea: THREE.MeshStandardMaterial;
    rain: THREE.MeshBasicMaterial;
    ringFx: THREE.MeshBasicMaterial;
    paper: THREE.MeshStandardMaterial;
    red: THREE.MeshStandardMaterial;
    cloud: THREE.MeshStandardMaterial;
    cloudDark: THREE.MeshStandardMaterial;
  };
}

let kit: Kit | null = null;

export function getKit(): Kit {
  if (kit) return kit;
  const brushed = brushedTexture();
  brushed.repeat.set(1, 4);
  const groove = grooveTexture();

  const bellPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    bellPts.push(new THREE.Vector2(0.15 + 0.85 * Math.pow(t, 2.2), 1 - t));
  }

  kit = {
    geo: {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(1, 16, 12),
      cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
      taper: new THREE.CylinderGeometry(0.32, 0.5, 1, 16),
      cone: new THREE.ConeGeometry(0.5, 1, 16),
      cone4: new THREE.ConeGeometry(0.5, 1, 4),
      torus: new THREE.TorusGeometry(1, 0.08, 8, 40),
      gear: gearGeometry(10, 1, 0.78, 0.3, 0.35),
      bigGear: gearGeometry(18, 1, 0.88, 0.7, 0.12),
      beam: (() => {
        const g = new THREE.ConeGeometry(0.5, 1, 16, 1, true);
        g.translate(0, -0.5, 0);
        g.rotateZ(Math.PI / 2); // point +x
        return g;
      })(),
      bell: new THREE.LatheGeometry(bellPts, 20),
    },
    mat: {
      // plates: satin black lacquer, so the plaster figures and the red balloon carry the image
      plate: new THREE.MeshStandardMaterial({ color: '#0d0e10', metalness: 0.35, roughness: 0.48 }),
      stage: new THREE.MeshStandardMaterial({ color: '#0f1012', metalness: 0.4, roughness: 0.85 }),
      platter: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: groove,
        metalness: 0.75,
        roughness: 0.38,
      }),
      gunmetal: new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: 0.92, roughness: 0.35 }),
      plinth: new THREE.MeshStandardMaterial({
        color: '#17181b',
        metalness: 0.85,
        roughness: 0.5,
        roughnessMap: brushed,
      }),
      dark: new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.6, roughness: 0.55 }),
      brass: new THREE.MeshStandardMaterial({
        color: '#b6823f',
        metalness: 1,
        roughness: 0.32,
        emissive: '#3b2208',
        emissiveIntensity: 0.6,
      }),
      bronze: new THREE.MeshStandardMaterial({ color: '#7d5634', metalness: 1, roughness: 0.4 }),
      glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.45, 0.62), toneMapped: false }),
      glowCool: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.35), toneMapped: false }),
      ghost: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.6, 0.95, 0.4),
        wireframe: true,
        transparent: true,
        opacity: 0.55,
        toneMapped: false,
      }),
      beam: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.0, 0.8, 0.5),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      sea: new THREE.MeshStandardMaterial({ color: '#1b2229', metalness: 0.8, roughness: 0.3 }),
      rain: new THREE.MeshBasicMaterial({ color: '#7c8790', transparent: true, opacity: 0.5 }),
      ringFx: new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.6, 1.1, 0.55),
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        toneMapped: false,
      }),
      paper: new THREE.MeshStandardMaterial({ color: '#8a7a62', metalness: 0.1, roughness: 0.85 }),
      red: new THREE.MeshStandardMaterial({
        color: '#9e2a22',
        metalness: 0.35,
        roughness: 0.32,
        emissive: '#5a0d08',
        emissiveIntensity: 0.55,
      }),
      cloud: new THREE.MeshStandardMaterial({ color: '#5b6066', metalness: 0.4, roughness: 0.7 }),
      cloudDark: new THREE.MeshStandardMaterial({ color: '#2c3035', metalness: 0.5, roughness: 0.6 }),
    },
  };
  return kit;
}
