import * as THREE from "three";

export interface StudioMaterials {
  marble: THREE.MeshPhysicalMaterial;
  primary: THREE.MeshPhysicalMaterial;
  secondary: THREE.MeshPhysicalMaterial;
  shorts: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  accentMetal: THREE.MeshStandardMaterial;
  guideLine: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createMuscleBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      const shade = 116 + Math.round(Math.sin(y * 0.35) * 18);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

export function createStudioMaterials(theme: "light" | "dark"): StudioMaterials {
  const bumpMap = createMuscleBumpTexture();

  const marble = new THREE.MeshPhysicalMaterial({
    color: theme === "light" ? 0xeef0f4 : 0xd9dde5,
    roughness: 0.45,
    metalness: 0.04,
    sheen: 0.65,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0x93c5fd),
    bumpMap,
    bumpScale: 0.01,
  });

  const primary = new THREE.MeshPhysicalMaterial({
    color: 0xff5a2c,
    emissive: 0xe63917,
    emissiveIntensity: 0.68,
    roughness: 0.32,
    metalness: 0.06,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffb49a),
    bumpMap,
    bumpScale: 0.015,
  });

  const secondary = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.32,
    roughness: 0.38,
    metalness: 0.05,
    bumpMap,
    bumpScale: 0.012,
  });

  const shorts = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.72,
    metalness: 0.05,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: 0x9aa4b2,
    roughness: 0.24,
    metalness: 0.85,
  });

  const rubber = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    roughness: 0.65,
    metalness: 0.1,
  });

  const accentMetal = new THREE.MeshStandardMaterial({
    color: theme === "light" ? 0xe14b32 : 0xf5b942,
    roughness: 0.3,
    metalness: 0.7,
  });

  const guideLine = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.9,
  });

  return {
    marble,
    primary,
    secondary,
    shorts,
    steel,
    rubber,
    accentMetal,
    guideLine,
    dispose: () => {
      bumpMap.dispose();
      marble.dispose();
      primary.dispose();
      secondary.dispose();
      shorts.dispose();
      steel.dispose();
      rubber.dispose();
      accentMetal.dispose();
      guideLine.dispose();
    },
  };
}

export type MuscleMap = Record<string, THREE.MeshStandardMaterial>;

export function resolveMuscleMaterials(
  primaryMuscle: string,
  secondaryMuscles: string[],
  mats: StudioMaterials
): (key: string) => THREE.Material {
  const norm = (s: string) => s.trim().toLowerCase();
  const pNorm = norm(primaryMuscle);
  const sNorms = secondaryMuscles.map(norm);
  return (key: string) => {
    const k = norm(key);
    if (pNorm === k) return mats.primary;
    if (sNorms.includes(k)) return mats.secondary;
    return mats.marble;
  };
}

/**
 * Create a smooth unit-height anatomical LatheGeometry centered at y=0 (from -0.5 to +0.5).
 * `profile` is an array of [yFrac (0..1), radiusScale] pairs.
 */
export function createAnatomicalLimbGeometry(
  profile: Array<[number, number]>,
  segments = 24
): THREE.LatheGeometry {
  const pts = profile.map(
    ([yFrac, r]) => new THREE.Vector2(Math.max(0.01, r), yFrac - 0.5)
  );
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();

/** Position and orient a mesh so its local +Y axis spans from `a` to `b`. */
export function placeBetween(
  mesh: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusX = 1,
  radiusZ = 1,
  lengthScale = 1
) {
  _dir.subVectors(b, a);
  const len = _dir.length();
  if (len < 1e-4) return;
  _mid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  _dir.normalize();
  _quat.setFromUnitVectors(_up, _dir);
  mesh.quaternion.copy(_quat);
  mesh.scale.set(radiusX, len * lengthScale, radiusZ);
}

export function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

export function buildDumbbellGroup(mats: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  const handle = makeMesh(
    new THREE.CylinderGeometry(0.017, 0.017, 0.28, 14),
    mats.steel
  );
  handle.rotation.z = Math.PI * 0.5;
  g.add(handle);

  const plateGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.036, 12);
  for (const x of [-0.135, -0.095, 0.095, 0.135]) {
    const p = makeMesh(plateGeo, mats.rubber);
    p.rotation.z = Math.PI * 0.5;
    p.position.x = x;
    g.add(p);
  }
  const capGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.31, 12);
  const cap = makeMesh(capGeo, mats.steel);
  cap.rotation.z = Math.PI * 0.5;
  g.add(cap);
  return g;
}

export function buildBarbellGroup(
  mats: StudioMaterials,
  plateRadius = 0.185,
  span = 1.24
): THREE.Group {
  const g = new THREE.Group();
  const bar = makeMesh(
    new THREE.CylinderGeometry(0.016, 0.016, span + 0.34, 16),
    mats.steel
  );
  bar.rotation.z = Math.PI * 0.5;
  g.add(bar);

  const half = span * 0.5;
  const plateGeo = new THREE.CylinderGeometry(plateRadius, plateRadius, 0.045, 24);
  const innerPlateGeo = new THREE.CylinderGeometry(
    plateRadius * 0.78,
    plateRadius * 0.78,
    0.035,
    24
  );
  for (const sign of [-1, 1]) {
    const p1 = makeMesh(plateGeo, mats.rubber);
    p1.rotation.z = Math.PI * 0.5;
    p1.position.x = sign * half;
    g.add(p1);

    const p2 = makeMesh(innerPlateGeo, mats.rubber);
    p2.rotation.z = Math.PI * 0.5;
    p2.position.x = sign * (half + 0.045);
    g.add(p2);

    const collar = makeMesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.04, 14),
      mats.steel
    );
    collar.rotation.z = Math.PI * 0.5;
    collar.position.x = sign * (half - 0.04);
    g.add(collar);
  }
  return g;
}

export function buildBenchGroup(
  mats: StudioMaterials,
  zStart: number,
  zEnd: number,
  yTop: number
): THREE.Group {
  const g = new THREE.Group();
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) * 0.5;

  const pad = makeMesh(
    new THREE.BoxGeometry(0.30, 0.075, len),
    mats.rubber
  );
  pad.position.set(0, yTop - 0.037, zMid);
  g.add(pad);

  const spine = makeMesh(
    new THREE.BoxGeometry(0.07, 0.05, len - 0.12),
    mats.steel
  );
  spine.position.set(0, yTop - 0.095, zMid);
  g.add(spine);

  for (const zLeg of [zStart + 0.16, zEnd - 0.16]) {
    const post = makeMesh(
      new THREE.BoxGeometry(0.055, yTop - 0.07, 0.055),
      mats.steel
    );
    post.position.set(0, (yTop - 0.07) * 0.5 + 0.025, zLeg);
    g.add(post);

    const base = makeMesh(
      new THREE.BoxGeometry(0.46, 0.04, 0.065),
      mats.steel
    );
    base.position.set(0, 0.025, zLeg);
    g.add(base);

    for (const xFoot of [-0.22, 0.22]) {
      const cap = makeMesh(
        new THREE.BoxGeometry(0.05, 0.05, 0.075),
        mats.rubber
      );
      cap.position.set(xFoot, 0.025, zLeg);
      g.add(cap);
    }
  }
  return g;
}

export function buildStudioBackdrop(mats: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Subtle background power rack silhouette to give authentic gym depth
  const uprightGeo = new THREE.BoxGeometry(0.065, 2.25, 0.065);
  for (const x of [-0.95, 0.95]) {
    for (const z of [-1.25, -0.75]) {
      const u = makeMesh(uprightGeo, mats.rubber, false, false);
      u.position.set(x, 1.125, z);
      g.add(u);
    }
    const topBar = makeMesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.56),
      mats.rubber,
      false,
      false
    );
    topBar.position.set(x, 2.22, -1.0);
    g.add(topBar);
  }
  const cross = makeMesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1.96, 12),
    mats.steel,
    false,
    false
  );
  cross.rotation.z = Math.PI * 0.5;
  cross.position.set(0, 2.2, -0.75);
  g.add(cross);
  return g;
}
