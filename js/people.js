// V17 · Detailed, life-size pedestrians and cyclists (no external assets).
// Proportions follow an 8-head canon (1.60–1.88 m). Pedestrians have faces (eyes, brows, ears),
// joint caps so limbs never gap, shaped hands and shoes, clothing details (collars, belts, hems,
// watches, bags, phones, sunglasses) and a proper gait cycle. Cyclists ride detailed road bikes
// (drop bars, hoods, 24-spoke wheels, crank arms + pedals, chain, cassette, derailleur, bottle)
// or upright city bikes; legs use 2-bone IK on the pedals and the feet stay flat on them.
// Static parts sharing a material are baked into one geometry to keep draw calls low.
import * as THREE from "three";
import { mergeGeometries as _merge } from "three/addons/utils/BufferGeometryUtils.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const SKIN = [0x8d5a3b, 0xa86f4c, 0xc28e6a, 0xd8a986, 0xe9c4a3, 0x6e4430, 0xb98060];
const HAIR = [0x1a1410, 0x2b1d14, 0x3b2a1e, 0x0d0d0d, 0x5a4330, 0x8c7a66];
const TOPS = [0xf3f1ec, 0x26303d, 0x6b7f99, 0xc9b79c, 0x8e3b2e, 0x3f5a4b, 0xe7e2d6, 0x1c1c1f, 0x9aa3ad, 0xd6c7a8, 0x3c6e91, 0xb5654a];
const BOTTOMS = [0x2b3442, 0x1d1f24, 0xbfb39b, 0x4a4f57, 0x6b5a45, 0xe8e3d8, 0x5d6b7a];
const JERSEY = [0x101418, 0xf2f2f2, 0x1f5fbf, 0xd7402a, 0x14937a, 0xe9a92c, 0x6a2b8f, 0x0f2a4a];
const ACCENT = [0xf2f2f2, 0xe9a92c, 0x28d7ff, 0xd7402a, 0x101418, 0x7fd86a];

const matCache = new Map();
function M(color, rough = 0.78, metal = 0.0) {
  const k = `${color}_${rough}_${metal}`;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return matCache.get(k);
}

function mergeGeometries(list) {
  const g = _merge(list.map((x) => (x.index ? x.toNonIndexed() : x)));
  if (!g) throw new Error("people geometry merge failed");
  return g;
}
// bake position / rotation / scale into a geometry
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function bake(g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  _q.setFromEuler(_e.set(r[0], r[1], r[2]));
  _m.compose(new THREE.Vector3(...p), _q, new THREE.Vector3(...s));
  return g.applyMatrix4(_m);
}
function tube(a, b, r0, r1 = r0, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const L = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  g.translate(0, L / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  g.translate(A.x, A.y, A.z);
  return g;
}
function polyTube(pts, r, seg = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) out.push(tube(pts[i], pts[i + 1], r, r, seg));
  for (let i = 1; i < pts.length - 1; i++) out.push(bake(new THREE.SphereGeometry(r, seg, 6), pts[i]));
  return out;
}

// tapered limb segment hanging down from its pivot (length L, radii r0 top -> r1 bottom), with a joint cap
function limbGeo(L, r0, r1, seg = 12, cap = true) {
  const parts = [bake(new THREE.CylinderGeometry(r1, r0, L, seg, 3), [0, -L / 2, 0])];
  // a gentle muscle bulge in the upper third
  const pos = parts[0].attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = -pos.getY(i) / L;
    const k = 1 + 0.08 * Math.sin(Math.PI * Math.min(1, y * 1.4));
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  parts[0].computeVertexNormals(); // smooth normals on the indexed cylinder, before merging
  if (cap) parts.push(new THREE.SphereGeometry(r0 * 1.02, seg, 8));
  return mergeGeometries(parts);
}
function capsuleSeg(L, r) {
  const g = new THREE.CapsuleGeometry(r, Math.max(0.01, L - 2 * r), 4, 10);
  g.translate(0, -L / 2, 0);
  return g;
}

// torso: lathe profile (waist -> chest -> shoulders), flattened front-to-back, with a chest/back shape
function torsoGeo(h, chest, waist, bust = 0) {
  const pts = [
    new THREE.Vector2(waist * 0.94, 0),
    new THREE.Vector2(waist, h * 0.1),
    new THREE.Vector2(waist * 0.95, h * 0.32),
    new THREE.Vector2(chest * 0.97, h * 0.6),
    new THREE.Vector2(chest, h * 0.74),
    new THREE.Vector2(chest * 1.02, h * 0.86),
    new THREE.Vector2(chest * 0.8, h * 0.96),
    new THREE.Vector2(0.06, h)
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1, 1, 0.66);
  if (bust > 0) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / h, z = p.getZ(i);
      if (z > 0) p.setZ(i, z * (1 + bust * Math.exp(-((y - 0.7) ** 2) / 0.006)));
    }
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Head: skin parts (skull, jaw, nose, ears, neck base) baked into one mesh, + eyes / brows / hair
// ---------------------------------------------------------------------------
// red-and-white checked shemagh cloth, drawn once
let SHEMAGH = null;
function shemaghMat() {
  if (SHEMAGH) return SHEMAGH;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#f4f1ea";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#b3202a";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) g.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  SHEMAGH = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide });
  return SHEMAGH;
}

function headGroup(skinM, hairM, style, opts = {}) {
  const head = new THREE.Group();
  const skin = [
    bake(new THREE.SphereGeometry(0.105, 20, 14), [0, 0.11, 0], [0, 0, 0], [0.86, 1.08, 0.98]),
    bake(new THREE.SphereGeometry(0.07, 14, 10), [0, 0.045, 0.028], [0, 0, 0], [0.95, 0.75, 0.9]),
    bake(new THREE.ConeGeometry(0.015, 0.04, 8), [0, 0.098, 0.102], [Math.PI / 2 + 0.25, 0, 0]),
    bake(new THREE.SphereGeometry(0.02, 8, 6), [0.093, 0.105, -0.005], [0, 0, 0], [0.45, 1.25, 0.9]),
    bake(new THREE.SphereGeometry(0.02, 8, 6), [-0.093, 0.105, -0.005], [0, 0, 0], [0.45, 1.25, 0.9]),
    bake(new THREE.SphereGeometry(0.03, 8, 6), [0, 0.02, 0.07], [0, 0, 0], [1.1, 0.55, 0.6]) // chin
  ];
  head.add(new THREE.Mesh(mergeGeometries(skin), skinM));
  // eyes + brows (one dark mesh); lips
  const dark = [
    bake(new THREE.SphereGeometry(0.011, 8, 6), [0.034, 0.125, 0.088], [0, 0, 0], [1.2, 0.8, 0.6]),
    bake(new THREE.SphereGeometry(0.011, 8, 6), [-0.034, 0.125, 0.088], [0, 0, 0], [1.2, 0.8, 0.6])
  ];
  if (!opts.noBrows) {
    dark.push(bake(new THREE.BoxGeometry(0.03, 0.006, 0.008), [0.035, 0.145, 0.09], [0, 0, -0.12]));
    dark.push(bake(new THREE.BoxGeometry(0.03, 0.006, 0.008), [-0.035, 0.145, 0.09], [0, 0, 0.12]));
  }
  head.add(new THREE.Mesh(mergeGeometries(dark), M(0x1a1612, 0.4)));
  head.add(new THREE.Mesh(bake(new THREE.SphereGeometry(0.016, 8, 4), [0, 0.06, 0.092], [0, 0, 0], [1.4, 0.35, 0.5]), M(0x8a4f45, 0.6)));
  if (opts.beard) {
    head.add(new THREE.Mesh(bake(new THREE.SphereGeometry(0.068, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), [0, 0.07, 0.03], [0, 0, 0], [0.98, 0.95, 0.95]), hairM));
  }
  if (opts.sunglasses) {
    const sg = [
      bake(new THREE.BoxGeometry(0.042, 0.022, 0.006), [0.033, 0.122, 0.098]),
      bake(new THREE.BoxGeometry(0.042, 0.022, 0.006), [-0.033, 0.122, 0.098]),
      bake(new THREE.BoxGeometry(0.03, 0.005, 0.005), [0, 0.128, 0.1]),
      bake(new THREE.BoxGeometry(0.004, 0.006, 0.1), [0.08, 0.125, 0.05]),
      bake(new THREE.BoxGeometry(0.004, 0.006, 0.1), [-0.08, 0.125, 0.05])
    ];
    head.add(new THREE.Mesh(mergeGeometries(sg), M(0x050608, 0.08, 0.7)));
  }
  if (style === "ghutra" || style === "shemagh") {
    // ghutra (white) or shemagh (red check): crown, a drape over the neck and back, and two front flaps
    const clothM = style === "shemagh" ? shemaghMat() : M(0xf7f6f2, 0.92);
    clothM.side = THREE.DoubleSide;
    const cloth = [
      bake(new THREE.SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), [0, 0.125, 0]),
      bake(new THREE.CylinderGeometry(0.117, 0.175, 0.3, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4), [0, 0.0, -0.014]),
      bake(new THREE.BoxGeometry(0.075, 0.3, 0.012), [0.1, -0.05, 0.06], [0.15, 0.5, -0.12]),
      bake(new THREE.BoxGeometry(0.075, 0.26, 0.012), [-0.1, -0.03, 0.06], [0.1, -0.5, 0.12])
    ];
    head.add(new THREE.Mesh(mergeGeometries(cloth), clothM));
    const agal = [bake(new THREE.TorusGeometry(0.1, 0.011, 6, 24), [0, 0.19, -0.004], [Math.PI / 2, 0, 0]),
                  bake(new THREE.TorusGeometry(0.1, 0.011, 6, 24), [0, 0.168, -0.004], [Math.PI / 2, 0, 0])];
    head.add(new THREE.Mesh(mergeGeometries(agal), M(0x111111, 0.6)));
  } else if (style === "kumma") {
    // embroidered Omani-style kumma / taqiyah cap
    head.add(new THREE.Mesh(mergeGeometries([bake(new THREE.CylinderGeometry(0.098, 0.106, 0.075, 20, 1), [0, 0.19, -0.006], [-0.12, 0, 0]),
      bake(new THREE.SphereGeometry(0.1, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.25), [0, 0.2, -0.008], [-0.12, 0, 0], [1, 0.5, 1])]), M(0xf2efe6, 0.85)));
    head.add(new THREE.Mesh(bake(new THREE.TorusGeometry(0.104, 0.006, 4, 24), [0, 0.178, -0.004], [Math.PI / 2 - 0.12, 0, 0]), M(pick([0x8a2a2a, 0x2a4a7a, 0xc9a24a]), 0.7)));
    const parts = [bake(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), [0, 0.12, -0.004], [-0.22, 0, 0])];
    head.add(new THREE.Mesh(mergeGeometries(parts), hairM));
  } else if (style === "shayla") {
    const black = M(opts.shaylaCol || 0x131313, 0.85);
    black.side = THREE.DoubleSide;
    const sc = [
      bake(new THREE.SphereGeometry(0.123, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.7), [0, 0.115, -0.004], [0, 0, 0], [0.96, 1.08, 1.04]),
      bake(new THREE.CylinderGeometry(0.1, 0.15, 0.18, 16, 1, true, Math.PI * 0.3, Math.PI * 1.4), [0, -0.02, -0.006])
    ];
    head.add(new THREE.Mesh(mergeGeometries(sc), black));
    if (opts.niqab) head.add(new THREE.Mesh(bake(new THREE.SphereGeometry(0.082, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), [0, 0.105, 0.03], [0, 0, 0], [1.05, 1.0, 1.2]), M(0x101010, 0.85)));
  } else if (style === "long" || style === "bun" || style === "short") {
    const parts = [bake(new THREE.SphereGeometry(0.112, 16, 12, 0, Math.PI * 2, 0, Math.PI * (style === "short" ? 0.47 : 0.6)), [0, 0.122, -0.004], [style === "short" ? -0.22 : -0.08, 0, 0])];
    if (style === "long") parts.push(bake(new THREE.CapsuleGeometry(0.075, 0.16, 4, 12), [0, 0.06, -0.07], [0.12, 0, 0], [1.05, 1, 0.55]));
    if (style === "bun") parts.push(bake(new THREE.SphereGeometry(0.045, 12, 8), [0, 0.2, -0.07]));
    head.add(new THREE.Mesh(mergeGeometries(parts), hairM));
  }
  return head;
}

// rounded shoe: sole + upper + toe cap, pointing +z, heel at z=0
function shoeGeo(s, sport) {
  const parts = [
    bake(new THREE.BoxGeometry(0.1, 0.022, 0.27), [0, 0.011, 0.07]),
    bake(new THREE.CapsuleGeometry(0.045, 0.16, 4, 10), [0, 0.05, 0.07], [Math.PI / 2, 0, 0], [1.05, 1, 0.72]),
    bake(new THREE.SphereGeometry(0.05, 10, 8), [0, 0.035, 0.18], [0, 0, 0], [1, 0.62, 1.05])
  ];
  const g = mergeGeometries(parts);
  g.scale(s, s, s);
  return g;
}
function handGeo(s) {
  const parts = [
    bake(new THREE.SphereGeometry(0.04, 10, 8), [0, -0.03, 0], [0, 0, 0], [0.6, 1.0, 1.0]),
    bake(new THREE.CapsuleGeometry(0.015, 0.05, 3, 6), [0, -0.085, 0.01], [0.15, 0, 0], [0.9, 1, 1.6]),
    bake(new THREE.CapsuleGeometry(0.011, 0.03, 3, 6), [0.008, -0.04, 0.035], [0.7, 0, 0])
  ];
  const g = mergeGeometries(parts);
  g.scale(s, s, s);
  return g;
}

// ---------------------------------------------------------------------------
// Pedestrian
// ---------------------------------------------------------------------------
export function makePedestrian(opts = {}) {
  const H = rnd(1.6, 1.88);
  const s = H / 1.75;
  const skinM = M(pick(SKIN), 0.62);
  const hairM = M(pick(HAIR), 0.55);
  const arab = opts.arab ?? 0.3; // share of people in traditional Emirati / Gulf dress
  const r = Math.random();
  const kind = r < arab * 0.55 ? "kandura" : r < arab ? "abaya" : r < arab + (1 - arab) * 0.5 ? "casual" : r < arab + (1 - arab) * 0.78 ? "business" : "sport";
  const female = kind === "abaya" || (kind !== "kandura" && Math.random() < 0.45);
  const robed = kind === "kandura" || kind === "abaya";
  const topCol = kind === "kandura" ? (Math.random() < 0.8 ? 0xf4f3ef : pick([0xd9cfbd, 0xb9b2a6, 0xc8d3dc, 0x8b8f93])) : kind === "abaya" ? 0x121212 : kind === "business" ? pick([0xf3f1ec, 0xd9e1ea, 0x2a3240, 0x8b98a8]) : pick(TOPS);
  const topM = M(topCol, 0.82);
  const botM = M(kind === "business" ? pick([0x23272e, 0x3a3f47, 0x1b1d22]) : kind === "sport" ? 0x1c1d21 : pick(BOTTOMS), 0.82);
  const shoeM = kind === "kandura" ? M(0x6b4a2e, 0.6) : kind === "abaya" ? M(0x151515, 0.5) : M(kind === "sport" ? pick([0xf2f2f2, 0x3a7bd5, 0xe24b3a]) : pick([0x1a1a1a, 0x4b3524, 0xe9e5dc]), 0.5);
  const skirt = female && kind === "casual" && Math.random() < 0.45;

  const root = new THREE.Group();
  const body = new THREE.Group(); // bobbing pelvis
  root.add(body);
  const legL = 0.47 * s, legU = 0.45 * s;
  const hipY = legU + legL + 0.08 * s;
  body.position.y = hipY;

  const pelvis = new THREE.Mesh(bake(new THREE.SphereGeometry(0.15 * s, 16, 12), [0, 0, 0], [0, 0, 0], [female ? 1.05 : 1.0, 0.64, 0.72]), robed ? topM : botM);
  body.add(pelvis);

  const chestW = (female ? 0.158 : 0.178) * s;
  const torso = new THREE.Group();
  torso.position.y = 0.03 * s;
  body.add(torso);
  torso.add(new THREE.Mesh(torsoGeo(0.52 * s, chestW, (female ? 0.122 : 0.135) * s, female && !robed ? 0.12 : 0), topM));
  // shoulder caps so the sleeves join the torso
  torso.add(new THREE.Mesh(mergeGeometries([-1, 1].map((sx) => bake(new THREE.SphereGeometry(0.058 * s, 12, 8), [sx * (chestW + 0.005 * s), 0.465 * s, 0], [0, 0, 0], [1, 0.9, 0.9]))), topM));
  const neck = new THREE.Mesh(limbGeo(0.09 * s, 0.045 * s, 0.052 * s, 12, false), skinM);
  neck.position.y = 0.61 * s;
  torso.add(neck);
  // clothing details
  if (kind === "business" || (kind === "casual" && !female && Math.random() < 0.4)) {
    const collar = [-1, 1].map((sx) => bake(new THREE.BoxGeometry(0.05 * s, 0.035 * s, 0.006 * s), [sx * 0.03 * s, 0.53 * s, 0.075 * s], [0.5, sx * 0.4, sx * 0.5]));
    torso.add(new THREE.Mesh(mergeGeometries(collar), topM));
    const btn = [];
    for (let i = 0; i < 4; i++) btn.push(bake(new THREE.SphereGeometry(0.006 * s, 6, 4), [0, (0.18 + i * 0.09) * s, 0.098 * s]));
    torso.add(new THREE.Mesh(mergeGeometries(btn), M(0xdedad2, 0.4)));
  }
  if (kind === "business" && Math.random() < 0.5) {
    torso.add(new THREE.Mesh(bake(new THREE.BoxGeometry(0.03 * s, 0.32 * s, 0.006 * s), [0, 0.35 * s, 0.1 * s], [0.06, 0, 0]), M(pick([0x7a1f24, 0x1f3a6b, 0x2b2b2b]), 0.5)));
  }
  if (!robed && !skirt) {
    body.add(new THREE.Mesh(bake(new THREE.TorusGeometry(0.135 * s, 0.012 * s, 6, 24), [0, 0.04 * s, 0], [Math.PI / 2, 0, 0], [1, 0.7, 1]), M(0x2a1d14, 0.45, 0.2)));
  }
  if (kind === "kandura") {
    // the tarboosh tassel at the collar
    torso.add(new THREE.Mesh(capsuleSeg(0.18 * s, 0.008 * s).translate(0, 0.57 * s, 0.095 * s), topM));
  }

  const hr = Math.random();
  const style = kind === "kandura" ? (hr < 0.62 ? "ghutra" : hr < 0.85 ? "shemagh" : "kumma") : kind === "abaya" ? "shayla" : female ? pick(["long", "bun", "long"]) : "short";
  const head = headGroup(skinM, hairM, style, {
    beard: kind === "kandura" && Math.random() < 0.7,
    sunglasses: kind !== "abaya" && Math.random() < 0.28,
    niqab: kind === "abaya" && Math.random() < 0.3,
    shaylaCol: kind === "abaya" && Math.random() < 0.2 ? pick([0x1f2a44, 0x4a1e26, 0x3a3a3a]) : 0x131313
  });
  head.scale.setScalar(s);
  head.position.y = 0.6 * s;
  torso.add(head);

  // arms
  const arms = [];
  const sleeveShort = (kind === "casual" || kind === "sport") && Math.random() < 0.55;
  const phone = !robed && Math.random() < 0.22;
  const watchSide = Math.random() < 0.5 ? -1 : 1;
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sx * (chestW + 0.018 * s), 0.465 * s, 0);
    torso.add(sh);
    const up = new THREE.Mesh(limbGeo(0.29 * s, 0.052 * s, 0.043 * s), robed ? topM : topM);
    sh.add(up);
    const el = new THREE.Group();
    el.position.y = -0.29 * s;
    sh.add(el);
    const fo = new THREE.Mesh(limbGeo(0.26 * s, 0.042 * s, 0.031 * s), sleeveShort ? skinM : topM);
    el.add(fo);
    if (sleeveShort) sh.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.05 * s, 0.054 * s, 0.05 * s, 12, 1, true), [0, -0.13 * s, 0]), topM));
    else el.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.034 * s, 0.035 * s, 0.03 * s, 12, 1), [0, -0.245 * s, 0]), topM)); // cuff
    const hand = new THREE.Mesh(handGeo(s), skinM);
    hand.position.y = -0.255 * s;
    el.add(hand);
    if (sx === watchSide && !robed) el.add(new THREE.Mesh(bake(new THREE.TorusGeometry(0.031 * s, 0.007 * s, 6, 16), [0, -0.225 * s, 0], [Math.PI / 2, 0, 0]), M(pick([0x1a1a1a, 0xc9a86a, 0xb8bcc2]), 0.3, 0.7)));
    if (phone && sx === 1) {
      const ph = new THREE.Mesh(bake(new THREE.BoxGeometry(0.07 * s, 0.14 * s, 0.009 * s), [0, -0.33 * s, 0.03 * s], [0.3, 0, 0]), M(0x0d0f12, 0.2, 0.5));
      el.add(ph);
    }
    sh.rotation.z = sx * 0.07;
    arms.push({ sh, el });
  }

  // legs
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.088 * s, -0.03 * s, 0);
    body.add(hip);
    const th = new THREE.Mesh(limbGeo(legU, 0.08 * s, 0.056 * s), robed ? topM : skirt ? skinM : botM);
    hip.add(th);
    const kn = new THREE.Group();
    kn.position.y = -legU;
    hip.add(kn);
    const bareShin = skirt || (kind === "sport" && Math.random() < 0.6);
    const shin = new THREE.Mesh(limbGeo(legL, 0.056 * s, 0.036 * s), robed ? topM : bareShin ? skinM : botM);
    kn.add(shin);
    if (!robed && !bareShin) kn.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.046 * s, 0.05 * s, 0.035 * s, 12, 1, true), [0, -legL + 0.025 * s, 0]), botM)); // trouser hem
    if (kind === "sport") kn.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.036 * s, 0.038 * s, 0.06 * s, 10, 1), [0, -legL + 0.03 * s, 0]), M(0xf2f2f2, 0.8)));
    const an = new THREE.Group();
    an.position.y = -legL;
    kn.add(an);
    const shoe = new THREE.Mesh(shoeGeo(s, kind === "sport"), shoeM);
    shoe.position.set(0, -0.065 * s, -0.045 * s);
    an.add(shoe);
    if (kind === "sport" || kind === "casual") an.add(new THREE.Mesh(bake(new THREE.BoxGeometry(0.102 * s, 0.014 * s, 0.272 * s), [0, -0.058 * s, 0.025 * s]), M(0xf4f4f0, 0.6)));
    legs.push({ hip, kn, an });
  }
  if (skirt) {
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.24 * s, 0.42 * s, 18, 1, true), M(pick([0x2b3442, 0xc9b79c, 0x8e3b2e, 0x3f5a4b, 0xe7e2d6]), 0.85));
    sk.material.side = THREE.DoubleSide;
    sk.position.y = -0.17 * s;
    sk.scale.z = 0.82;
    body.add(sk);
  }

  // long robes (kandura / abaya) hang from the shoulders and hide the legs' upper part
  if (robed) {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.28 * s, hipY + 0.08 * s, 20, 2, true), topM);
    robe.material.side = THREE.DoubleSide;
    robe.position.y = -(hipY + 0.08 * s) / 2 + 0.33 * s;
    robe.scale.z = 0.8;
    body.add(robe);
    if (kind === "abaya" && Math.random() < 0.6) {
      // embroidered trim down the front and round the hem
      const tc = pick([0xc9a24a, 0xb8bcc2, 0x8a6a3e]);
      const tr = [bake(new THREE.BoxGeometry(0.035 * s, hipY + 0.5 * s, 0.006 * s), [0, -(hipY + 0.08 * s) / 2 + 0.55 * s, 0.205 * s], [-0.05, 0, 0]),
                  bake(new THREE.TorusGeometry(0.277 * s, 0.01 * s, 4, 28), [0, -hipY + 0.06 * s, 0], [Math.PI / 2, 0, 0], [1, 0.8, 1])];
      body.add(new THREE.Mesh(mergeGeometries(tr), M(tc, 0.4, 0.6)));
    }
    if (kind === "kandura" && style !== "kumma" && Math.random() < 0.35) {
      // bisht: the open ceremonial cloak with gold trim along the opening
      const bc = pick([0x1a1714, 0x4a3524, 0x8a7356, 0xd9cdb4, 0x2a2420]);
      const L = 1.08 * s;
      const cloak = new THREE.CylinderGeometry(0.205 * s, 0.33 * s, L, 22, 1, true, 0.42, Math.PI * 2 - 0.84);
      const bm = M(bc, 0.88);
      bm.side = THREE.DoubleSide;
      const cl = new THREE.Mesh(bake(cloak, [0, 0.5 * s - L / 2, -0.005 * s], [0, 0, 0], [1, 1, 0.82]), bm);
      torso.add(cl);
      const edge = (th) => [Math.sin(th), Math.cos(th)];
      const [ex, ez] = edge(0.42), [fx, fz] = edge(Math.PI * 2 - 0.42);
      const gold = [
        tube([ex * 0.205 * s, 0.5 * s, ez * 0.205 * s * 0.82], [ex * 0.33 * s, 0.5 * s - L, ez * 0.33 * s * 0.82], 0.011 * s),
        tube([fx * 0.205 * s, 0.5 * s, fz * 0.205 * s * 0.82], [fx * 0.33 * s, 0.5 * s - L, fz * 0.33 * s * 0.82], 0.011 * s),
        bake(new THREE.TorusGeometry(0.2 * s, 0.012 * s, 4, 24, Math.PI * 2 - 0.84), [0, 0.5 * s, -0.005 * s], [Math.PI / 2, 0, Math.PI / 2 + 0.42], [1, 0.82, 1])
      ];
      torso.add(new THREE.Mesh(mergeGeometries(gold), M(0xd2a64a, 0.35, 0.8)));
    }
  }
  if (Math.random() < 0.32) {
    const bagCol = pick([0x2b2b2b, 0x6b4a2e, 0x3d4a5c, 0xb89b72]);
    if (female && Math.random() < 0.6) {
      // shoulder bag + strap
      const bg = [bake(new THREE.BoxGeometry(0.24 * s, 0.18 * s, 0.08 * s), [0.2 * s, 0.07 * s, 0], [0, 0, 0.05]),
                  bake(new THREE.TorusGeometry(0.26 * s, 0.006 * s, 4, 24, Math.PI * 0.75), [0.03 * s, 0.36 * s, 0], [0, Math.PI / 2, -0.35])];
      torso.add(new THREE.Mesh(mergeGeometries(bg), M(bagCol, 0.55)));
    } else {
      const bg = [bake(new THREE.BoxGeometry(0.27 * s, 0.36 * s, 0.13 * s), [0, 0.33 * s, -0.17 * s]),
                  bake(new THREE.BoxGeometry(0.2 * s, 0.14 * s, 0.04 * s), [0, 0.23 * s, -0.25 * s])];
      torso.add(new THREE.Mesh(mergeGeometries(bg), M(bagCol, 0.7)));
    }
  }

  const stride = rnd(0.85, 1.05) * (robed ? 0.55 : 1.0);
  const phoneArm = phone ? arms[1] : null;
  return {
    group: root,
    height: H,
    update(phase, speed = 1.3) {
      // gait: phase in radians; amplitude grows with speed
      const a = Math.min(1.2, speed / 1.3) * stride;
      for (let k = 0; k < 2; k++) {
        const p = phase + k * Math.PI;
        const sw = Math.sin(p);
        legs[k].hip.rotation.x = -sw * 0.36 * a;
        legs[k].kn.rotation.x = Math.max(0, Math.cos(p + 0.6)) * 0.75 * a;
        legs[k].an.rotation.x = -Math.max(0, -Math.sin(p - 0.4)) * 0.28 * a + Math.max(0, Math.sin(p + 0.3)) * 0.12 * a;
        if (arms[k] === phoneArm) {
          arms[k].sh.rotation.x = -0.25;
          arms[k].el.rotation.x = -1.35; // looking at the phone
        } else {
          arms[k].sh.rotation.x = sw * 0.38 * a;
          arms[k].el.rotation.x = -(0.2 + Math.max(0, sw) * 0.35) * a;
        }
      }
      body.position.y = hipY + Math.abs(Math.cos(phase)) * 0.025 * a - 0.012;
      body.rotation.z = Math.sin(phase) * 0.025 * a;
      torso.rotation.y = Math.sin(phase) * 0.08 * a;
      torso.rotation.x = 0.04;
      head.rotation.y = -Math.sin(phase) * 0.06 * a;
      head.rotation.x = phoneArm ? 0.35 : 0;
    },
    // V20: seated on a step edge (pelvis on the tread, shins hanging over the nosing), chatting.
    // t = seconds; look = head yaw towards the person they talk to; talk = 0..1 gesture amount
    sit(t, look = 0, talk = 0.5, seed = 0) {
      const lean = 0.12 + 0.05 * Math.sin(seed * 3.1);
      body.position.y = 0.12 * s;
      body.rotation.z = 0;
      torso.rotation.x = lean;
      torso.rotation.y = look * 0.35;
      for (let k = 0; k < 2; k++) {
        const spread = (k ? 1 : -1) * (0.06 + 0.04 * Math.sin(seed + k));
        legs[k].hip.rotation.set(-1.45 - 0.08 * Math.sin(seed * 2 + k), 0, spread);
        legs[k].kn.rotation.x = 1.38 + 0.18 * Math.sin(seed * 5 + k * 2.3);
        legs[k].an.rotation.x = -0.15;
        const g = talk * Math.max(0, Math.sin(t * 1.7 + seed * 4 + k)) ** 3;
        if (arms[k] === phoneArm) {
          arms[k].sh.rotation.x = -0.55;
          arms[k].el.rotation.x = -1.3;
        } else {
          // forearms resting on the thighs, one hand now and then lifting as they talk
          arms[k].sh.rotation.x = -0.55 - g * 0.5;
          arms[k].el.rotation.x = -0.75 - g * 0.65;
        }
      }
      head.rotation.y = look * 0.65 + Math.sin(t * 0.6 + seed) * 0.12;
      head.rotation.x = phoneArm ? 0.4 : -0.05 + Math.sin(t * 2.3 + seed * 7) * 0.04 * talk;
    }
  };
}

// ---------------------------------------------------------------------------
// Bikes · wheel radius 0.34 m, wheelbase 1.0 m; +z forward, y up, rear axle z=-0.5, front z=+0.5
// ---------------------------------------------------------------------------
const GEOS = {};
function wheelGeo(R) {
  const parts = [
    new THREE.TorusGeometry(R - 0.014, 0.0145, 8, 48),             // tyre
    new THREE.TorusGeometry(R - 0.036, 0.008, 4, 48)                 // rim
  ];
  const hub = new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10);
  hub.rotateX(Math.PI / 2);
  parts.push(hub);
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const side = k % 2 ? 0.035 : -0.035;
    const tip = [Math.sin(a) * (R - 0.04), Math.cos(a) * (R - 0.04), 0];
    parts.push(tube([Math.sin(a + 0.25) * 0.02, Math.cos(a + 0.25) * 0.02, side], tip, 0.0018, 0.0018, 3));
  }
  const g = mergeGeometries(parts);
  g.rotateY(Math.PI / 2);
  return g;
}
function bikeGeos(style) {
  if (GEOS[style]) return GEOS[style];
  const R = 0.34;
  const road = style === "road";
  const BB = [0, 0.29, -0.06];
  const seatTop = road ? [0, 0.84, -0.21] : [0, 0.78, -0.2];
  const headTop = road ? [0, 0.83, 0.36] : [0, 0.82, 0.34];
  const headBot = road ? [0, 0.66, 0.4] : [0, 0.6, 0.39];
  const rear = [0, R, -0.5];
  const fr = [
    tube(BB, seatTop, 0.017, 0.016, 10), tube(BB, headBot, 0.023, 0.02, 10), tube(headBot, headTop, 0.024, 0.023, 12),
    tube([0.045, R, -0.5], [0.02, 0.3, -0.08], 0.01), tube([-0.045, R, -0.5], [-0.02, 0.3, -0.08], 0.01),
    tube([0.045, R, -0.5], [0.02, 0.8, -0.2], 0.0085), tube([-0.045, R, -0.5], [-0.02, 0.8, -0.2], 0.0085),
    tube(headBot, [0.045, R, 0.5], 0.013, 0.008), tube(headBot, [-0.045, R, 0.5], 0.013, 0.008)
  ];
  if (road) fr.push(tube(seatTop, headTop, 0.016, 0.018, 10));
  else fr.push(tube([0, 0.52, -0.13], [0, 0.72, 0.37], 0.018, 0.019, 10)); // step-through low top tube
  const frame = mergeGeometries(fr);

  // cockpit (stem, bars, hoods), seatpost and saddle, bottle cage: one dark mesh
  const dk = [];
  if (road) {
    dk.push(tube(headTop, [0, 0.9, 0.4], 0.016), tube([0, 0.9, 0.4], [0, 0.91, 0.49], 0.014));
    dk.push(tube([-0.205, 0.91, 0.49], [0.205, 0.91, 0.49], 0.012, 0.012, 10));
    for (const sx of [-1, 1]) {
      dk.push(...polyTube([[sx * 0.205, 0.91, 0.49], [sx * 0.21, 0.91, 0.56], [sx * 0.21, 0.875, 0.6], [sx * 0.21, 0.83, 0.585], [sx * 0.21, 0.805, 0.54], [sx * 0.21, 0.8, 0.5]], 0.012, 8));
      dk.push(bake(new THREE.CapsuleGeometry(0.017, 0.05, 4, 8), [sx * 0.21, 0.935, 0.565], [Math.PI / 2 - 0.35, 0, 0])); // brake hood
      dk.push(tube([sx * 0.21, 0.93, 0.58], [sx * 0.2, 0.84, 0.6], 0.006)); // brake lever
    }
  } else {
    dk.push(tube(headTop, [0, 0.98, 0.33], 0.016), tube([0, 0.98, 0.33], [0, 0.99, 0.38], 0.015));
    dk.push(...polyTube([[-0.29, 0.99, 0.3], [-0.2, 1.0, 0.37], [0.2, 1.0, 0.37], [0.29, 0.99, 0.3]], 0.012, 8));
    for (const sx of [-1, 1]) dk.push(tube([sx * 0.215, 0.997, 0.355], [sx * 0.29, 0.99, 0.3], 0.018, 0.018, 10)); // grips
  }
  dk.push(tube([0, 0.78, -0.19], [0, road ? 0.92 : 0.95, road ? -0.25 : -0.24], 0.013));
  // saddle: tapered lathe, flattened
  const sd = new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(road ? 0.07 : 0.11, 0.02), new THREE.Vector2(road ? 0.075 : 0.12, 0.09), new THREE.Vector2(0.03, 0.24), new THREE.Vector2(0.001, 0.27)], 12);
  dk.push(bake(sd, [0, road ? 0.935 : 0.965, road ? -0.37 : -0.33], [Math.PI / 2, 0, 0], [1, 1, 0.28]));
  dk.push(bake(new THREE.TorusGeometry(0.04, 0.004, 4, 12, Math.PI * 1.3), [0, 0.5, -0.12], [0.6, Math.PI / 2, 0], [1, 1.6, 1])); // cage
  if (!road) {
    // fenders, kickstand, rear rack
    dk.push(bake(new THREE.TorusGeometry(R + 0.03, 0.022, 4, 24, Math.PI * 0.75), [0, R, 0.5], [0, Math.PI / 2, Math.PI * 0.12], [1, 1, 0.9]));
    dk.push(bake(new THREE.TorusGeometry(R + 0.03, 0.022, 4, 24, Math.PI * 0.85), [0, R, -0.5], [0, Math.PI / 2, Math.PI * 0.45], [1, 1, 0.9]));
    dk.push(tube([0.06, 0.82, -0.6], [0.06, 0.82, -0.3], 0.007), tube([-0.06, 0.82, -0.6], [-0.06, 0.82, -0.3], 0.007));
    dk.push(tube([0.06, 0.82, -0.6], [0.045, R, -0.5], 0.006), tube([-0.06, 0.82, -0.6], [-0.045, R, -0.5], 0.006));
  }
  const dark = mergeGeometries(dk);

  // drivetrain (chainring, cassette, chain, derailleur): one steel mesh
  const st = [
    bake(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 32), [0.055, BB[1], BB[2]], [0, 0, Math.PI / 2]),
    bake(new THREE.CylinderGeometry(0.075, 0.075, 0.006, 28), [0.045, BB[1], BB[2]], [0, 0, Math.PI / 2])
  ];
  for (let i = 0; i < 6; i++) st.push(bake(new THREE.CylinderGeometry(0.03 + i * 0.006, 0.03 + i * 0.006, 0.004, 18), [0.04 + i * 0.005, R, -0.5], [0, 0, Math.PI / 2]));
  st.push(tube([0.056, BB[1] + 0.1, BB[2]], [0.05, R + 0.045, -0.5], 0.004, 0.004, 4)); // chain top run
  st.push(tube([0.056, BB[1] - 0.1, BB[2]], [0.05, R - 0.09, -0.52], 0.004, 0.004, 4)); // chain bottom run
  st.push(bake(new THREE.BoxGeometry(0.02, 0.09, 0.03), [0.07, R - 0.07, -0.5], [0.3, 0, 0])); // derailleur
  const steel = mergeGeometries(st);

  const crankArm = bake(new THREE.BoxGeometry(0.014, 0.024, 0.17), [0, 0, 0.085]);
  const pedal = bake(new THREE.BoxGeometry(0.09, 0.014, 0.065), [0, 0, 0]);
  const basket = road ? null : (() => {
    const b = new THREE.CylinderGeometry(0.17, 0.15, 0.22, 14, 1, true);
    const bot = bake(new THREE.CircleGeometry(0.15, 14), [0, -0.11, 0], [-Math.PI / 2, 0, 0]);
    return bake(mergeGeometries([b, bot]), [0, 0.96, 0.58], [0, 0, 0], [1, 1, 0.8]);
  })();
  GEOS[style] = { frame, dark, steel, wheel: wheelGeo(R), crankArm, pedal, basket, BB, R };
  return GEOS[style];
}

function solve2Bone(hip, foot, L1, L2, bendSign = 1) {
  // returns hip angle (from straight down, + = forward) and knee angle, in the y-z plane
  const dz = foot.z - hip.z, dy = foot.y - hip.y;
  let d = Math.hypot(dz, dy);
  d = Math.min(d, L1 + L2 - 1e-3);
  const base = Math.atan2(dz, -dy);
  const cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d);
  const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const cosK = (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2);
  const k = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosK)));
  return { hip: base + a * bendSign, knee: -k * bendSign };
}

// ---------------------------------------------------------------------------
// Cyclist · style "road" (sport rider, drop bars) or "city" (upright, casual clothes)
// ---------------------------------------------------------------------------
export function makeCyclist(lampColor = 0xffffff, style = "road") {
  const road = style !== "city";
  const G = bikeGeos(road ? "road" : "city");
  const frameM = M(road ? pick([0x15181d, 0xe9ecef, 0xb3262a, 0x1f4fa8, 0x2b2f36, 0x0f6b5c]) : pick([0xe9e2d0, 0x2f4a3d, 0x6c8fb0, 0xb0473a, 0x1d1f24, 0xd8c08a]), 0.35, road ? 0.6 : 0.3);
  const darkM = M(0x111215, 0.6, 0.1);
  const steelM = M(0x9aa1a8, 0.3, 0.9);
  const tyreM = M(0x0c0c0d, 0.85, 0.0);
  const skinM = M(pick(SKIN), 0.62);
  const jerseyCol = pick(JERSEY);
  const accent = pick(ACCENT.filter((c) => c !== jerseyCol));
  const jerseyM = road ? M(jerseyCol, 0.55) : M(pick(TOPS), 0.82);
  const accentM = M(accent, 0.5);
  const shortsM = road ? M(0x111317, 0.65) : M(pick(BOTTOMS), 0.82);
  const gloveM = M(0x16181b, 0.7);

  const root = new THREE.Group();
  const bike = new THREE.Group();
  root.add(bike);
  bike.add(new THREE.Mesh(G.frame, frameM));
  bike.add(new THREE.Mesh(G.dark, darkM));
  bike.add(new THREE.Mesh(G.steel, steelM));
  if (G.basket && Math.random() < 0.5) bike.add(new THREE.Mesh(G.basket, M(0x8a6a3e, 0.85)));
  if (road && Math.random() < 0.7) bike.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.035, 0.035, 0.19, 12), [0, 0.5, -0.12], [-0.6, 0, 0]), M(pick([0xf2f2f2, 0x28d7ff, 0x111111, 0xe9a92c]), 0.4)));
  const wF = new THREE.Mesh(G.wheel, tyreM); wF.position.set(0, G.R, 0.5);
  const wB = new THREE.Mesh(G.wheel, tyreM); wB.position.set(0, G.R, -0.5);
  bike.add(wF, wB);
  // crank: two arms + pedals, rotating about the bottom bracket
  const crank = new THREE.Group();
  crank.position.set(0, G.BB[1], G.BB[2]);
  bike.add(crank);
  const pedals = [];
  for (let k = 0; k < 2; k++) {
    const arm = new THREE.Group();
    arm.position.x = k ? -0.075 : 0.075;
    crank.add(arm);
    arm.add(new THREE.Mesh(G.crankArm, darkM));
    const pd = new THREE.Mesh(G.pedal, darkM);
    pd.position.set(k ? -0.04 : 0.04, 0, 0.17);
    arm.add(pd);
    pedals.push({ arm, pd });
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: lampColor }));
  lamp.position.set(0, road ? 0.89 : 0.95, road ? 0.52 : 0.42);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
  tail.position.set(0, road ? 0.84 : 0.82, road ? -0.32 : -0.62);
  bike.add(lamp, tail);

  // rider
  const hipP = new THREE.Vector3(0, road ? 0.98 : 1.0, road ? -0.27 : -0.25);
  const L1 = 0.44, L2 = 0.45;
  const lean = road ? 0.95 : 0.3;
  const torso = new THREE.Group();
  torso.position.copy(hipP);
  torso.rotation.x = lean;
  root.add(torso);
  torso.add(new THREE.Mesh(bake(new THREE.SphereGeometry(0.135, 14, 10), [0, 0, 0], [0, 0, 0], [1, 0.7, 0.82]), shortsM));
  const chest = road ? 0.162 : 0.17;
  torso.add(new THREE.Mesh(torsoGeo(0.5, chest, 0.128), jerseyM));
  torso.add(new THREE.Mesh(mergeGeometries([-1, 1].map((sx) => bake(new THREE.SphereGeometry(0.055, 12, 8), [sx * (chest + 0.01), 0.455, 0], [0, 0, 0], [1, 0.9, 0.9]))), jerseyM));
  if (road) {
    // jersey side panels + chest band, back pockets
    const deco = [
      bake(new THREE.TorusGeometry(chest * 0.985, 0.02, 6, 32), [0, 0.36, 0], [Math.PI / 2, 0, 0], [1, 0.665, 1]).scale(1, 1, 1),
      bake(new THREE.BoxGeometry(0.012, 0.34, 0.06), [chest * 0.96, 0.25, 0]),
      bake(new THREE.BoxGeometry(0.012, 0.34, 0.06), [-chest * 0.96, 0.25, 0])
    ];
    torso.add(new THREE.Mesh(mergeGeometries(deco), accentM));
    const pk = [-0.07, 0, 0.07].map((x) => bake(new THREE.BoxGeometry(0.065, 0.09, 0.025), [x, 0.12, -0.085]));
    torso.add(new THREE.Mesh(mergeGeometries(pk), jerseyM));
  } else if (Math.random() < 0.4) {
    torso.add(new THREE.Mesh(mergeGeometries([bake(new THREE.BoxGeometry(0.26, 0.33, 0.12), [0, 0.3, -0.15])]), M(pick([0x2b2b2b, 0x3d4a5c, 0x6b4a2e]), 0.7)));
  }
  const neck = new THREE.Mesh(limbGeo(0.09, 0.044, 0.05, 12, false), skinM);
  neck.position.y = 0.6;
  neck.rotation.x = road ? -0.55 : -0.15;
  torso.add(neck);
  const helmeted = road || Math.random() < 0.55;
  const head = headGroup(skinM, M(pick(HAIR)), helmeted ? "helmet" : pick(["short", "long", "bun"]), { sunglasses: !road && Math.random() < 0.3 });
  head.position.set(0, 0.585, road ? 0.02 : 0.0);
  head.rotation.x = -lean + (road ? 0.12 : 0.05); // look ahead
  if (helmeted) {
    const hc = pick([0xf2f2f2, 0x111111, 0xd7402a, 0x1f5fbf, 0xe9a92c]);
    const shell = new THREE.SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const hp = shell.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      // aero tail at the back, vents as grooves along the top
      const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
      const groove = Math.abs(Math.sin(x * 38)) < 0.25 && y > 0.06 ? 0.93 : 1;
      hp.setXYZ(i, x * groove, y * groove, z < 0 ? z * 1.22 : z * 1.05);
    }
    shell.computeVertexNormals();
    head.add(new THREE.Mesh(bake(shell, [0, 0.112, -0.012], [0, 0, 0], [0.92, 0.9, 1.0]), M(hc, 0.35)));
    head.add(new THREE.Mesh(bake(new THREE.TorusGeometry(0.117, 0.006, 4, 28), [0, 0.114, -0.012], [Math.PI / 2, 0, 0], [0.92, 1.12, 1]), M(0x111111, 0.5)));
    head.add(new THREE.Mesh(mergeGeometries([-1, 1].map((sx) => tube([sx * 0.09, 0.13, 0.0], [sx * 0.06, 0.03, 0.04], 0.004, 0.004, 4))), M(0x111111, 0.6))); // straps
    if (road) {
      // wrap sunglasses: curved lens band
      const lens = new THREE.CylinderGeometry(0.106, 0.106, 0.038, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
      head.add(new THREE.Mesh(bake(lens, [0, 0.122, -0.008], [0, 0, 0], [0.92, 1, 1.0]), M(pick([0x0a0c10, 0x1a3a5a, 0x3a1a0a]), 0.05, 0.9)));
    }
  }
  torso.add(head);

  // arms reach the hoods / grips
  const grip = road ? new THREE.Vector3(0, 0.95, 0.56) : new THREE.Vector3(0, 1.0, 0.33);
  const shWorld = new THREE.Vector3(0, hipP.y + 0.455 * Math.cos(lean), hipP.z + 0.455 * Math.sin(lean));
  const dy = grip.y - shWorld.y, dz = grip.z - shWorld.z;
  const reach = Math.hypot(dy, dz);
  const A1 = 0.29, A2 = 0.27;
  const elbowBend = Math.acos(Math.max(-1, Math.min(1, (A1 * A1 + A2 * A2 - reach * reach) / (2 * A1 * A2))));
  const ang = Math.atan2(dz, -dy);
  const off = Math.asin(Math.min(1, (A2 * Math.sin(Math.PI - elbowBend)) / reach));
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sx * (chest + 0.015), 0.455, 0);
    torso.add(sh);
    sh.rotation.x = -(ang - off) - lean;
    sh.rotation.z = sx * (road ? 0.04 : 0.12);
    sh.add(new THREE.Mesh(limbGeo(A1, 0.05, 0.042), jerseyM));
    if (road) sh.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.047, 0.05, 0.035, 12, 1, true), [0, -0.16, 0]), accentM)); // sleeve band
    const el = new THREE.Group();
    el.position.y = -A1;
    el.rotation.x = -(Math.PI - elbowBend);
    sh.add(el);
    el.add(new THREE.Mesh(limbGeo(A2 - 0.02, 0.04, 0.031), road ? skinM : Math.random() < 0.5 ? skinM : jerseyM));
    const hand = new THREE.Mesh(handGeo(1), road ? gloveM : skinM);
    hand.position.y = -A2 + 0.02;
    hand.rotation.x = 0.6;
    el.add(hand);
  }
  const legs = [];
  const shoeM = road ? M(pick([0xf0f0f0, 0x111111, 0xe9a92c]), 0.35) : M(pick([0xe9e5dc, 0x1a1a1a, 0x3a7bd5, 0x4b3524]), 0.5);
  const sockM = M(road ? pick([0xf2f2f2, 0x111111, accent]) : 0xf2f2f2, 0.8);
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.09, hipP.y, hipP.z);
    root.add(hip);
    hip.add(new THREE.Mesh(limbGeo(L1, 0.078, 0.055), shortsM));
    if (road) hip.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.057, 0.059, 0.03, 12, 1, true), [0, -L1 * 0.62, 0]), M(0x050505, 0.5))); // shorts gripper
    const kn = new THREE.Group();
    kn.position.y = -L1;
    hip.add(kn);
    kn.add(new THREE.Mesh(limbGeo(L2, 0.054, 0.035), road ? skinM : shortsM));
    kn.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.037, 0.039, road ? 0.11 : 0.05, 10, 1), [0, -L2 + 0.06, 0]), sockM));
    const an = new THREE.Group();
    an.position.y = -L2;
    kn.add(an);
    const shoe = new THREE.Mesh(shoeGeo(0.94, true), shoeM);
    shoe.position.set(0, -0.045, -0.08);
    an.add(shoe);
    legs.push({ hip, kn, an });
  }
  const bb = new THREE.Vector3(0, G.BB[1], G.BB[2]);
  const foot = new THREE.Vector3();
  return {
    group: root,
    update(phase, mps = 7) {
      wF.rotation.x = wB.rotation.x = -phase * 2.6;
      crank.rotation.x = phase;
      for (let k = 0; k < 2; k++) {
        const a = -phase + k * Math.PI;
        // pedal axle position (the arm points along +z and is rotated by `phase + k*pi`)
        pedals[k].arm.rotation.x = k * Math.PI;
        pedals[k].pd.rotation.x = -(phase + k * Math.PI); // pedal stays level
        foot.set(0, bb.y + Math.sin(a) * 0.17 + 0.055, bb.z + Math.cos(a) * 0.17 - 0.04);
        const sol = solve2Bone(hipP, foot, L1, L2, 1);
        legs[k].hip.rotation.x = -sol.hip; // three.js: +x rotation swings a hanging limb backwards
        legs[k].kn.rotation.x = -sol.knee;
        // keep the foot flat on the pedal, with a little natural ankling
        legs[k].an.rotation.x = -(legs[k].hip.rotation.x + legs[k].kn.rotation.x) + Math.sin(a) * 0.12;
      }
      torso.position.y = hipP.y + Math.sin(phase * 2) * 0.006;
      torso.rotation.z = Math.sin(phase) * 0.02;
    }
  };
}


// V18d · a parked bike (no rider), leaning slightly as if on its kickstand
export function makeParkedBike(style = "city") {
  const c = makeCyclist(0x222222, style);
  const root = c.group;
  const bike = root.children[0];
  root.children.slice(1).forEach((ch) => root.remove(ch));
  c.update(Math.random() * 6, 0);
  bike.rotation.z = (Math.random() < 0.5 ? -1 : 1) * 0.07;
  return root;
}
