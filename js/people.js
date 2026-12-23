// V17 · Detailed, life-size pedestrians and cyclists (no external assets).
// Proportions follow an 8-head canon (1.60–1.88 m). Pedestrians have faces (eyes, brows, ears),
// joint caps so limbs never gap, shaped hands and shoes, clothing details (collars, belts, hems,
// watches, bags, phones, sunglasses) and a proper gait cycle. Cyclists ride detailed road bikes
// (drop bars, hoods, 24-spoke wheels, crank arms + pedals, chain, cassette, derailleur, bottle)
// or upright city bikes; legs use 2-bone IK on the pedals and the feet stay flat on them.
// Static parts sharing a material are baked into one geometry to keep draw calls low.
import * as THREE from "three";
import { mergeGeometries as _merge } from "three/addons/utils/BufferGeometryUtils.js";
import { buildHuman, solveArmIK } from "./humans.js?v=86";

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
  const skinC = pick(SKIN);
  const skinM = M(skinC, 0.62);
  const hairM = M(pick(HAIR), 0.55);
  const arab = opts.arab ?? 0.3; // share of people in traditional Emirati / Gulf dress
  const r = Math.random();
  const kind = r < arab * 0.55 ? "kandura" : r < arab ? "abaya" : r < arab + (1 - arab) * 0.5 ? "casual" : r < arab + (1 - arab) * 0.78 ? "business" : "sport";
  const female = kind === "abaya" || (kind !== "kandura" && Math.random() < 0.45);
  const robed = kind === "kandura" || kind === "abaya";
  const topCol = kind === "kandura" ? (Math.random() < 0.8 ? 0xf4f3ef : pick([0xd9cfbd, 0xb9b2a6, 0xc8d3dc, 0x8b8f93])) : kind === "abaya" ? 0x121212 : kind === "business" ? pick([0xf3f1ec, 0xd9e1ea, 0x2a3240, 0x8b98a8]) : pick(TOPS);
  const botCol = kind === "business" ? pick([0x23272e, 0x3a3f47, 0x1b1d22]) : kind === "sport" ? 0x1c1d21 : pick(BOTTOMS);
  const shoeCol = kind === "kandura" ? 0x6b4a2e : kind === "abaya" ? 0x151515 : kind === "sport" ? pick([0xf2f2f2, 0x3a7bd5, 0xe24b3a]) : pick([0x1a1a1a, 0x4b3524, 0xe9e5dc]);
  const skirt = female && kind === "casual" && Math.random() < 0.45 ? rnd(0.42, 0.62) : 0;
  const sleeve = kind === "business" || robed ? "long" : (kind === "casual" || kind === "sport") && Math.random() < 0.6 ? "short" : "long";
  const legwear = robed ? "long" : kind === "sport" && Math.random() < 0.6 ? "shorts" : "long";

  // V26: one continuous skinned body
  const hb = buildHuman({
    s, female, build: Math.random(), robe: robed ? kind : null, skirt, sleeve, legwear,
    neckline: kind !== "business",
    colors: { skin: skinC, top: topCol, bottom: botCol, shoe: shoeCol, belt: !robed && !skirt ? 0x2a1d14 : null, sock: kind === "sport" ? 0xf2f2f2 : botCol, sockTop: kind === "sport" ? 0.2 : 0, legs: skinC }
  });
  const B = hb.bones;
  const root = new THREE.Group();
  root.add(hb.mesh);
  const chestY = 1.27 * s; // the chest bone height; details below are given in old torso coords (origin ~1.03 s)
  const onChest = (mesh, dy = 0, dz = 0) => { mesh.position.set(0, (1.03 * s - chestY) + dy, dz); B.chest.add(mesh); return mesh; };

  // clothing details
  if (kind === "business" || (kind === "casual" && !female && Math.random() < 0.4)) {
    const collar = [-1, 1].map((sx) => bake(new THREE.BoxGeometry(0.06 * s, 0.04 * s, 0.008 * s), [sx * 0.035 * s, 0.445 * s, 0.1 * s], [0.45, sx * 0.4, sx * 0.55]));
    onChest(new THREE.Mesh(mergeGeometries(collar), M(topCol === 0xf3f1ec ? 0xffffff : topCol, 0.8)));
    const btn = [];
    for (let i = 0; i < 4; i++) btn.push(bake(new THREE.SphereGeometry(0.006 * s, 6, 4), [0, (0.1 + i * 0.085) * s, 0.122 * s]));
    onChest(new THREE.Mesh(mergeGeometries(btn), M(0xdedad2, 0.4)));
  }
  if (kind === "business" && Math.random() < 0.5) {
    onChest(new THREE.Mesh(bake(new THREE.BoxGeometry(0.034 * s, 0.34 * s, 0.006 * s), [0, 0.27 * s, 0.124 * s], [0.08, 0, 0]), M(pick([0x7a1f24, 0x1f3a6b, 0x2b2b2b]), 0.5)));
  }
  if (kind === "kandura") {
    onChest(new THREE.Mesh(capsuleSeg(0.2 * s, 0.008 * s).translate(0, 0.46 * s, 0.118 * s), M(topCol, 0.8))); // tarboosh tassel
  }
  if (kind === "abaya" && Math.random() < 0.6) {
    const tc = pick([0xc9a24a, 0xb8bcc2, 0x8a6a3e]);
    onChest(new THREE.Mesh(bake(new THREE.BoxGeometry(0.03 * s, 0.42 * s, 0.006 * s), [0, 0.2 * s, 0.126 * s]), M(tc, 0.4, 0.6)));
  }
  if (kind === "kandura" && Math.random() < 0.3) {
    // bisht: the open ceremonial cloak with gold trim along the opening
    const bc = pick([0x1a1714, 0x4a3524, 0x8a7356, 0xd9cdb4, 0x2a2420]);
    const L = 1.1 * s;
    const bm = M(bc, 0.88);
    bm.side = THREE.DoubleSide;
    const cl = new THREE.Mesh(bake(new THREE.CylinderGeometry(0.215 * s, 0.34 * s, L, 24, 1, true, 0.42, Math.PI * 2 - 0.84), [0, -L / 2 + 0.17 * s, -0.01 * s], [0, 0, 0], [1, 1, 0.78]), bm);
    B.chest.add(cl);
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
  head.position.y = -0.015 * s;
  B.head.add(head);

  const phone = !robed && Math.random() < 0.22;
  if (phone) {
    const ph = new THREE.Mesh(bake(new THREE.BoxGeometry(0.07 * s, 0.14 * s, 0.009 * s), [0, -0.09 * s, 0.035 * s], [0.3, 0, 0]), M(0x0d0f12, 0.2, 0.5));
    B.handL.add(ph);
  }
  if (!robed && Math.random() < 0.6) {
    const w = new THREE.Mesh(bake(new THREE.TorusGeometry(0.03 * s, 0.007 * s, 6, 16), [0, 0.02 * s, 0], [Math.PI / 2, 0, 0], [1, 1, 0.75]), M(pick([0x1a1a1a, 0xc9a86a, 0xb8bcc2]), 0.3, 0.7));
    B.handR.add(w);
  }
  if (Math.random() < 0.3) {
    const bagCol = pick([0x2b2b2b, 0x6b4a2e, 0x3d4a5c, 0xb89b72]);
    if (female && Math.random() < 0.6) {
      const bg = [bake(new THREE.BoxGeometry(0.24 * s, 0.18 * s, 0.08 * s), [0.22 * s, -0.02 * s, 0], [0, 0, 0.05]),
                  bake(new THREE.TorusGeometry(0.27 * s, 0.006 * s, 4, 24, Math.PI * 0.75), [0.04 * s, 0.28 * s, 0], [0, Math.PI / 2, -0.35])];
      onChest(new THREE.Mesh(mergeGeometries(bg), M(bagCol, 0.55)));
    } else {
      const bg = [bake(new THREE.BoxGeometry(0.28 * s, 0.37 * s, 0.13 * s), [0, 0.3 * s, -0.19 * s]),
                  bake(new THREE.BoxGeometry(0.2 * s, 0.14 * s, 0.04 * s), [0, 0.2 * s, -0.27 * s])];
      onChest(new THREE.Mesh(mergeGeometries(bg), M(bagCol, 0.7)));
    }
  }
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  const stride = rnd(0.85, 1.05) * (robed ? 0.6 : 1.0);
  const legs = [{ hip: B.thighL, kn: B.shinL, an: B.footL }, { hip: B.thighR, kn: B.shinR, an: B.footR }];
  const arms = [{ sh: B.upperArmL, el: B.foreArmL }, { sh: B.upperArmR, el: B.foreArmR }];
  const phoneArm = phone ? arms[0] : null;
  const hipY = hb.dims.yHip;
  // relaxed arms: hang close to the body
  arms[0].sh.rotation.z = 0.06; arms[1].sh.rotation.z = -0.06;
  return {
    group: root,
    height: H,
    update(phase, speed = 1.3) {
      const a = Math.min(1.2, speed / 1.3) * stride;
      B.hips.position.x = 0;
      B.spine.rotation.z = 0; B.chest.rotation.x = 0; B.chest.rotation.z = 0;
      for (let k = 0; k < 2; k++) {
        legs[k].hip.rotation.y = legs[k].hip.rotation.z = 0;
        const p = phase + k * Math.PI;
        const sw = Math.sin(p);
        legs[k].hip.rotation.x = -sw * 0.38 * a;
        legs[k].kn.rotation.x = Math.max(0, Math.cos(p + 0.6)) * 0.8 * a;
        legs[k].an.rotation.x = -Math.max(0, -Math.sin(p - 0.4)) * 0.3 * a + Math.max(0, Math.sin(p + 0.3)) * 0.14 * a;
        if (arms[k] === phoneArm) {
          arms[k].sh.rotation.x = -0.3;
          arms[k].el.rotation.x = -1.35;
        } else {
          arms[k].sh.rotation.x = sw * 0.34 * a;
          arms[k].el.rotation.x = -(0.18 + Math.max(0, sw) * 0.32) * a;
        }
      }
      B.hips.position.y = hipY + Math.abs(Math.cos(phase)) * 0.022 * a - 0.014;
      B.hips.rotation.y = Math.sin(phase) * 0.06 * a;
      B.hips.rotation.z = Math.sin(phase) * 0.022 * a;
      B.spine.rotation.y = -Math.sin(phase) * 0.05 * a;
      B.chest.rotation.y = -Math.sin(phase) * 0.07 * a;
      B.spine.rotation.x = 0.03;
      B.head.rotation.y = Math.sin(phase) * 0.05 * a;
      B.head.rotation.x = phoneArm ? 0.38 : 0;
    },
    // V26: standing idle — breathing, weight shifting from foot to foot, glancing around, talking with the hands
    idle(t, seed = 0, talk = 0.5) {
      const w = Math.sin(t * 0.45 + seed * 2.1);
      B.hips.position.y = hipY - 0.012 - Math.abs(w) * 0.008;
      B.hips.position.x = w * 0.025;
      B.hips.rotation.set(0, Math.sin(t * 0.2 + seed) * 0.08, -w * 0.035);
      B.spine.rotation.set(0.02 + Math.sin(t * 1.6 + seed) * 0.012, 0, w * 0.03);
      B.chest.rotation.set(Math.sin(t * 1.6 + seed) * 0.015, Math.sin(t * 0.3 + seed * 3) * 0.06, w * 0.015);
      for (let k = 0; k < 2; k++) {
        const load = k === 0 ? Math.max(0, w) : Math.max(0, -w); // the unloaded leg relaxes its knee
        legs[k].hip.rotation.set(-0.04 * (1 - load), 0, (k ? -1 : 1) * 0.03 - w * 0.035);
        legs[k].kn.rotation.x = 0.12 * (1 - load);
        legs[k].an.rotation.x = -0.06 * (1 - load);
        const gst = talk * Math.max(0, Math.sin(t * 1.3 + seed * 5 + k * 2.2)) ** 4;
        if (arms[k] === phoneArm) { arms[k].sh.rotation.x = -0.3; arms[k].el.rotation.x = -1.35; }
        else {
          arms[k].sh.rotation.x = -0.05 - gst * 0.55 + Math.sin(t * 0.7 + seed + k) * 0.03;
          arms[k].el.rotation.x = -0.2 - gst * 0.9;
        }
      }
      B.head.rotation.y = Math.sin(t * 0.37 + seed * 1.7) * 0.45 * (0.6 + 0.4 * Math.sin(t * 0.11 + seed));
      B.head.rotation.x = phoneArm ? 0.38 : Math.sin(t * 2.1 + seed * 4) * 0.03 * talk;
    },
    // seated on a step edge (pelvis on the tread, shins hanging over the nosing), chatting.
    sit(t, look = 0, talk = 0.5, seed = 0) {
      const lean = 0.12 + 0.05 * Math.sin(seed * 3.1);
      B.hips.position.y = 0.14 * s;
      B.hips.position.z = -0.02 * s;
      B.hips.rotation.set(0, 0, 0);
      B.spine.rotation.set(lean * 0.6, look * 0.15, 0);
      B.chest.rotation.set(lean * 0.4, look * 0.2, 0);
      for (let k = 0; k < 2; k++) {
        const spread = (k ? -1 : 1) * (0.07 + 0.04 * Math.sin(seed + k));
        legs[k].hip.rotation.set(-1.5 - 0.08 * Math.sin(seed * 2 + k), 0, spread);
        legs[k].kn.rotation.x = 1.42 + 0.16 * Math.sin(seed * 5 + k * 2.3);
        legs[k].an.rotation.x = -0.1;
        const g = talk * Math.max(0, Math.sin(t * 1.7 + seed * 4 + k)) ** 3;
        if (arms[k] === phoneArm) {
          arms[k].sh.rotation.x = -0.6;
          arms[k].el.rotation.x = -1.3;
        } else {
          // forearms resting on the thighs, one hand now and then lifting as they talk
          arms[k].sh.rotation.x = -0.45 - g * 0.5;
          arms[k].el.rotation.x = -0.85 - g * 0.6;
        }
      }
      B.head.rotation.y = look * 0.6 + Math.sin(t * 0.6 + seed) * 0.12;
      B.head.rotation.x = phoneArm ? 0.42 : -0.05 + Math.sin(t * 2.3 + seed * 7) * 0.04 * talk;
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

// V26 · a proper vented road / commuter helmet: tapered shell, five vent channels, rear cradle, straps and buckle
function makeHelmet(road, col) {
  const g = new THREE.Group();
  const shell = new THREE.SphereGeometry(0.13, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const hp = shell.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    // elongate and taper towards the back, flatten the crown a little, sharpen the brow
    if (z < 0) { z *= road ? 1.38 : 1.2; y -= (road ? 0.028 : 0.012) * (-z / 0.17) ** 2; x *= 1 - 0.18 * (-z / 0.17); }
    else z *= 1.08;
    y *= 0.86;
    // vent channels: five grooves running front to back on top
    const top = y / 0.11;
    if (top > 0.35) {
      const k = Math.abs(Math.sin((x / 0.13) * Math.PI * 2.5));
      if (k < 0.3) { x *= 0.95; y *= 0.95; z *= 0.97; }
    }
    hp.setXYZ(i, x * 0.93, y, z);
  }
  shell.computeVertexNormals();
  g.add(new THREE.Mesh(bake(shell, [0, 0.112, -0.012]), M(col, 0.32, 0.05)));
  // dark inner liner visible at the rim + the rear cradle
  const rim = new THREE.TorusGeometry(0.122, 0.009, 6, 32);
  const rp = rim.attributes.position;
  for (let i = 0; i < rp.count; i++) { const z = rp.getY(i); rp.setY(i, 0); rp.setZ(i, z < 0 ? z * (road ? 1.36 : 1.18) : z * 1.08); }
  rim.rotateX(-Math.PI / 2);
  const dark = [bake(rim, [0, 0.112, -0.012], [0.08, 0, 0], [0.93, 1, 1]),
    bake(new THREE.TorusGeometry(0.085, 0.006, 4, 16, Math.PI), [0, 0.065, -0.11], [0.2, 0, Math.PI], [1, 0.6, 1])];
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 0.042;
    dark.push(bake(new THREE.CapsuleGeometry(0.008, road ? 0.1 : 0.07, 3, 6), [x * 0.93, 0.205 - Math.abs(x) * 0.5, -0.02], [Math.PI / 2 - 0.15, 0, 0]));
  }
  for (const sx of [-1, 1]) {
    dark.push(tube([sx * 0.105, 0.1, 0.035], [sx * 0.07, 0.0, 0.035], 0.004, 0.004, 4));
    dark.push(tube([sx * 0.108, 0.095, -0.06], [sx * 0.07, 0.0, 0.035], 0.004, 0.004, 4));
  }
  dark.push(bake(new THREE.BoxGeometry(0.03, 0.016, 0.012), [0, -0.035, 0.065]));
  g.add(new THREE.Mesh(mergeGeometries(dark), M(0x141518, 0.6)));
  if (road) {
    // wrap sport glasses
    const lens = new THREE.CylinderGeometry(0.104, 0.104, 0.036, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8);
    g.add(new THREE.Mesh(bake(lens, [0, 0.05, 0.003], [0, 0, 0], [0.9, 1, 1.0]), M(pick([0x0a0c10, 0x1a3a5a, 0x5a2a0a, 0x2a4a2a]), 0.05, 0.9)));
  } else {
    // short visor on commuter helmets
    g.add(new THREE.Mesh(bake(new THREE.CylinderGeometry(0.12, 0.12, 0.006, 20, 1, false, -0.9, 1.8), [0, 0.12, 0.012], [0.25, 0, 0], [0.93, 1, 1.1]), M(col, 0.4)));
  }
  return g;
}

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

  // rider · V26: one skinned body posed on the bike (IK legs on the pedals, arms on the hoods / grips)
  const hipP = new THREE.Vector3(0, road ? 0.98 : 1.0, road ? -0.27 : -0.25);
  const female = Math.random() < 0.35;
  const skinC = pick(SKIN);
  const jerseyC = road ? jerseyCol : pick(TOPS);
  const hb = buildHuman({
    s: 1, female, build: Math.random(), sleeve: road ? "short" : Math.random() < 0.5 ? "short" : "long",
    legwear: road ? "shorts" : Math.random() < 0.4 ? "shorts" : "long", neckline: !road,
    colors: { skin: skinC, top: jerseyC, bottom: road ? 0x111317 : pick(BOTTOMS), shoe: road ? pick([0xf0f0f0, 0x111111, 0xe9a92c]) : pick([0xe9e5dc, 0x1a1a1a, 0x3a7bd5, 0x4b3524]),
      belt: null, sock: road ? pick([0xf2f2f2, 0x111111, accent]) : 0xf2f2f2, sockTop: road ? 0.21 : 0.16,
      sleeve: road && Math.random() < 0.6 ? accent : undefined, cuff: road ? 0xf2f2f2 : undefined, side: road ? accent : undefined }
  });
  const B = hb.bones;
  root.add(hb.mesh);
  B.hips.position.copy(hipP);
  // spread the forward lean over the spine (road: back ~45° to the ground, city: upright-ish)
  const pelvis = road ? 0.45 : 0.16;
  B.hips.rotation.x = pelvis;
  B.spine.rotation.x = road ? 0.36 : 0.1;
  B.chest.rotation.x = road ? 0.16 : 0.06;
  B.neck.rotation.x = road ? -0.48 : -0.14;
  B.head.rotation.x = road ? -0.42 : -0.14;
  if (!road && Math.random() < 0.4) {
    B.chest.add(new THREE.Mesh(bake(new THREE.BoxGeometry(0.27, 0.34, 0.12), [0, 0.02, -0.18]), M(pick([0x2b2b2b, 0x3d4a5c, 0x6b4a2e]), 0.7)));
  }
  const riderSkinM = M(skinC, 0.62);
  const helmeted = road || Math.random() < 0.55;
  const head = headGroup(riderSkinM, M(pick(HAIR)), helmeted ? "helmet" : female ? pick(["long", "bun"]) : "short", { sunglasses: !road && Math.random() < 0.3 });
  head.position.y = -0.015;
  if (helmeted) head.add(makeHelmet(road, road ? pick([0xf2f2f2, 0x111111, jerseyCol, accent]) : pick([0xf2f2f2, 0x111111, 0xd7402a, 0x1f5fbf, 0xe9a92c, 0x6d8f86])));
  B.head.add(head);
  if (road) {
    // fingerless gloves
    for (const h of [B.handL, B.handR]) h.add(new THREE.Mesh(bake(new THREE.SphereGeometry(0.036, 10, 8), [0, -0.06, 0.004], [0, 0, 0], [1.08, 1.25, 0.6]), gloveM));
  }
  root.traverse((m) => { if (m.isMesh) m.castShadow = true; });

  // arms: two-bone IK onto the brake hoods / grips, elbows slightly out and down
  root.updateMatrixWorld(true);
  const armIK = [];
  for (const [S, sx] of [["L", 1], ["R", -1]]) {
    const t = road ? new THREE.Vector3(sx * 0.2, 0.95, 0.555) : new THREE.Vector3(sx * 0.255, 1.0, 0.33);
    const p = road ? new THREE.Vector3(sx * 0.55, 0.6, 0.1) : new THREE.Vector3(sx * 0.6, 0.6, 0.0);
    solveArmIK(B, S, root.localToWorld(t.clone()), root.localToWorld(p.clone()), 0.06);
    const r = new THREE.Euler(road ? 0.9 : 1.2, 0, sx * -0.2);
    B["hand" + S].rotation.copy(r);
    armIK.push({ S, t, p, r });
  }
  const legs = [{ hip: B.thighL, kn: B.shinL, an: B.footL }, { hip: B.thighR, kn: B.shinR, an: B.footR }];
  const L1 = B.shinL.position.length(), L2 = B.footL.position.length();
  const hipJ = new THREE.Vector3(0, hipP.y + B.thighL.position.y, hipP.z + B.thighL.position.z);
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
        const sol = solve2Bone(hipJ, foot, L1, L2, 1);
        legs[k].hip.rotation.x = -sol.hip - pelvis; // (relative to the pitched pelvis) three.js: +x rotation swings a hanging limb backwards
        legs[k].kn.rotation.x = -sol.knee;
        // keep the foot flat on the pedal, with a little natural ankling
        legs[k].an.rotation.x = -(legs[k].hip.rotation.x + pelvis + legs[k].kn.rotation.x) + Math.sin(a) * 0.12;
      }
      B.hips.position.y = hipP.y + Math.sin(phase * 2) * 0.005;
      B.hips.rotation.z = Math.sin(phase) * 0.025;
      if (B.hips.rotation.z !== 0) {
        // keep the hands on the bars while the pelvis rocks
        root.updateMatrixWorld(true);
        for (const ik of armIK) solveArmIK(B, ik.S, root.localToWorld(ik.t.clone()), root.localToWorld(ik.p.clone()), 0.06), B["hand" + ik.S].rotation.copy(ik.r);
      }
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
