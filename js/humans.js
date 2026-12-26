// V26 · Skinned human bodies (no external assets).
// One continuous body mesh per person (torso, limbs, hands, shoes) lofted from anatomical cross-sections,
// skinned to a 15-bone skeleton with automatic distance weights, so shoulders, elbows, hips and knees bend
// smoothly instead of showing rigid segments. Clothing is painted as vertex colours (top / bottom / skin /
// shoes / belt, sleeve and hem lengths), robes and skirts are extra skinned panels. One draw call per body.
import * as THREE from "three";

const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();

// shared material: all bodies use vertex colours
let BODY_MAT = null;
export function bodyMaterial() {
  if (!BODY_MAT) BODY_MAT = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.0 });
  return BODY_MAT;
}

const BONES = ["hips", "spine", "chest", "neck", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR",
  "thighL", "shinL", "footL", "thighR", "shinR", "footR"];

function segDist(p, a, b) {
  _a.subVectors(b, a); _b.subVectors(p, a);
  const t = Math.max(0, Math.min(1, _b.dot(_a) / Math.max(1e-9, _a.lengthSq())));
  return _v.copy(a).addScaledVector(_a, t).distanceTo(p);
}

// a ring loft along a polyline of {p, rx, rz, roll?}; rx across the body (x), rz front-to-back
function loft(out, pts, seg, part, capStart = true, capEnd = true) {
  const base = out.pos.length / 3;
  const up = new THREE.Vector3();
  let inv = false;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i].p;
    const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, pts.length - 1)].p, pts[Math.max(i - 1, 0)].p).normalize();
    // ring frame: X stays as close to world x as possible
    let X = new THREE.Vector3(1, 0, 0);
    if (Math.abs(t.x) > 0.9) X.set(0, 0, 1);
    X.addScaledVector(t, -X.dot(t)).normalize();
    const Z = new THREE.Vector3().crossVectors(X, t).normalize();
    if (pts[0].fwd) { Z.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); X.crossVectors(Z, t).normalize(); } // sleeves: no frame flip over the shoulder
    else if (Z.z < 0 && Math.abs(t.y) > 0.5) Z.negate(); // keep +Z the front for vertical parts
    if (i === 0) inv = new THREE.Vector3().crossVectors(t, Z).dot(X) < 0; // winding so normals face out
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      let c = Math.cos(a), s = Math.sin(a);
      const sq = pts[i].sq;
      if (sq) { c = Math.sign(c) * Math.abs(c) ** sq; s = Math.sign(s) * Math.abs(s) ** sq; }
      const fz = pts[i].fz ?? 1; // extra front fullness (chest, calves at the back...)
      const rz = pts[i].rz * (s > 0 ? fz : (pts[i].bz ?? 1));
      up.copy(p).addScaledVector(X, c * pts[i].rx).addScaledVector(Z, s * rz);
      out.pos.push(up.x, up.y, up.z);
      out.part.push(part);
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = base + i * seg + k, b = base + i * seg + ((k + 1) % seg);
      const c = a + seg, d = b + seg;
      if (inv) out.idx.push(a, b, c, b, d, c); else out.idx.push(a, c, b, b, c, d);
    }
  }
  const cap = (ring, flip) => {
    const ci = out.pos.length / 3;
    out.pos.push(pts[ring].p.x, pts[ring].p.y, pts[ring].p.z);
    out.part.push(part);
    for (let k = 0; k < seg; k++) {
      const a = base + ring * seg + k, b = base + ring * seg + ((k + 1) % seg);
      if (flip !== inv) out.idx.push(ci, b, a); else out.idx.push(ci, a, b);
    }
  };
  if (capStart) cap(0, false);
  if (capEnd) cap(pts.length - 1, true);
}

const P = (x, y, z, rx, rz, extra = {}) => ({ p: new THREE.Vector3(x, y, z), rx, rz, ...extra });

/**
 * buildHuman({ s, female, colors:{skin, top, bottom, shoe, belt, sock}, sleeve:"long"|"short"|"none",
 *              legwear:"long"|"shorts"|"bare", robe:null|"kandura"|"abaya", skirt:false|len, build:0..1 })
 * returns { mesh, bones, dims }
 */
export function buildHuman(o = {}) {
  const s = o.s ?? 1;
  const F = !!o.female;
  const bw = o.build ?? 0.5; // slim .. sturdy
  const C = o.colors;
  const out = { pos: [], idx: [], part: [] };
  const g = (v) => v * s;

  // key heights (1.75 m canon)
  const yAnk = g(0.085), yKnee = g(0.5), yHip = g(0.93), yWaist = g(1.06), yChest = g(1.27), ySh = g(1.44), yNeck = g(1.5), yHead = g(1.585);
  const hipX = g(F ? 0.095 : 0.09);
  const shX = g(F ? 0.17 : 0.19);
  const wB = 1 + (bw - 0.5) * 0.18;

  // ---- torso + pelvis (one loft, bottom to neck base)
  const hipR = (F ? 0.168 : 0.158) * wB, waistR = (F ? 0.122 : 0.138) * wB, chestR = (F ? 0.152 : 0.172) * wB;
  loft(out, [
    P(0, g(0.82), g(-0.005), g(hipR * 0.55), g(0.07)),
    P(0, g(0.87), 0, g(hipR * 0.92), g(0.1), { bz: 1.12 }),
    P(0, yHip, 0, g(hipR), g(0.112), { bz: 1.18 }),
    P(0, g(1.0), 0, g(hipR * 0.93), g(0.106), { bz: 1.05 }),
    P(0, yWaist, g(0.004), g(waistR), g(0.098)),
    P(0, g(1.16), g(0.006), g(chestR * 0.93), g(0.104), { fz: F ? 1.12 : 1.04 }),
    P(0, yChest, g(0.004), g(chestR), g(0.112), { fz: F ? 1.28 : 1.06 }),
    P(0, g(1.36), 0, g(chestR * 1.03), g(0.104), { fz: F ? 1.1 : 1.0 }),
    P(0, g(1.42), g(-0.006), g(chestR * 0.96), g(0.088)),
    P(0, g(1.465), g(-0.01), g(chestR * 0.62), g(0.07)),
    P(0, yNeck, g(-0.008), g(0.058), g(0.056))
  ], 22, 0, true, false);
  // neck
  loft(out, [P(0, g(1.47), g(-0.006), g(0.05), g(0.052)), P(0, g(1.53), g(-0.002), g(0.046), g(0.05)), P(0, g(1.6), g(0.004), g(0.045), g(0.048))], 12, 1, false, false);
  // deltoid caps join arms to the torso
  const sleeved = o.loose != null && !o.robe && o.sleeve !== "none"; // sleeves form the shoulder themselves
  if (!sleeved) for (const sx of [-1, 1]) {
    loft(out, [P(sx * g(0.11), g(1.445), g(-0.004), g(0.03), g(0.05)), P(sx * g(0.165), g(1.44), 0, g(0.06), g(0.058)),
      P(sx * (shX + g(0.012)), g(1.405), 0, g(0.058), g(0.056)), P(sx * (shX + g(0.02)), g(1.35), 0, g(0.05), g(0.05))], 12, 2, true, true);
  }

  // ---- arms (slight A-pose), hands with a thumb
  const elbow = (sx) => new THREE.Vector3(sx * (shX + g(0.035)), g(1.155), g(-0.01));
  const wrist = (sx) => new THREE.Vector3(sx * (shX + g(0.045)), g(0.9), g(0.02));
  for (const sx of [-1, 1]) {
    const sh = new THREE.Vector3(sx * (shX + g(0.015)), g(1.41), 0);
    const e = elbow(sx), w = wrist(sx);
    const lerp = (a, b, t) => new THREE.Vector3().lerpVectors(a, b, t);
    loft(out, [
      P(...sh.toArray(), g(0.052), g(0.055)), P(...lerp(sh, e, 0.35).toArray(), g(0.049), g(0.053), { fz: 1.05 }),
      P(...lerp(sh, e, 0.75).toArray(), g(0.041), g(0.045)), P(...e.toArray(), g(0.037), g(0.04), { bz: 1.1 }),
      P(...lerp(e, w, 0.25).toArray(), g(0.04), g(0.042)), P(...lerp(e, w, 0.6).toArray(), g(0.033), g(0.032)),
      P(...w.toArray(), g(0.026), g(0.02))
    ], 12, 3 + (sx > 0 ? 0 : 0), true, false);
    // hand: palm + fingers block, thumb
    const tip = new THREE.Vector3(sx * (shX + g(0.05)), g(0.72), g(0.03));
    if (o.grip) { // riders: the fingers curl round the handlebar grip
      const v0 = out.pos.length / 3, R = g(0.019), y0 = lerp(w, tip, 0.48).y, zc = lerp(w, tip, 0.48).z, ring = (t, rx, rz) => P(...lerp(w, tip, t).toArray(), g(rx), g(rz));
      loft(out, [ring(0, 0.026, 0.019), ring(0.25, 0.038, 0.018), ring(0.48, 0.042, 0.015), ring(0.56, 0.042, 0.013), ring(0.64, 0.041, 0.0125), ring(0.72, 0.04, 0.012), ring(0.8, 0.039, 0.0115), ring(0.88, 0.037, 0.011), ring(0.96, 0.034, 0.01)], 12, 4, false, true);
      for (let v = v0; v < out.pos.length / 3; v++) {
        const y = out.pos[v * 3 + 1], z = out.pos[v * 3 + 2]; if (y >= y0) continue;
        const th = Math.min((y0 - y) / (R + g(0.008)), 4.2), rr = R + g(0.012) + (z - zc);
        out.pos[v * 3 + 1] = y0 - rr * Math.sin(th); out.pos[v * 3 + 2] = zc - R - g(0.012) + rr * Math.cos(th);
      }
    } else
    loft(out, [P(...w.toArray(), g(0.026), g(0.019)), P(...lerp(w, tip, 0.3).toArray(), g(0.04), g(0.017)),
      P(...lerp(w, tip, 0.62).toArray(), g(0.042), g(0.015)), P(...lerp(w, tip, 0.88).toArray(), g(0.036), g(0.013)), P(...tip.toArray(), g(0.016), g(0.009))], 10, 4, false, true);
    const tb = lerp(w, tip, 0.2).add(new THREE.Vector3(0, 0, g(0.02)));
    const tt = tb.clone().add(o.grip ? new THREE.Vector3(-sx * g(0.03), g(-0.05), g(-0.03)) : new THREE.Vector3(-sx * g(0.004), g(-0.06), g(0.028)));
    loft(out, [P(...tb.toArray(), g(0.012), g(0.012)), P(...tt.toArray(), g(0.009), g(0.009))], 8, 4, true, true);
  }

  // ---- legs + shoes
  for (const sx of [-1, 1]) {
    const hx = sx * hipX;
    loft(out, [
      P(hx, g(0.97), g(-0.005), g(0.095), g(0.1)), P(hx, g(0.9), g(0.004), g(0.088), g(0.094), { fz: 1.06 }),
      P(sx * g(0.088), g(0.75), g(0.006), g(0.074), g(0.078), { fz: 1.06 }), P(sx * g(0.086), g(0.6), g(0.002), g(0.06), g(0.062)),
      P(sx * g(0.085), yKnee, g(0.004), g(0.052), g(0.056)), P(sx * g(0.084), g(0.43), g(-0.004), g(0.054), g(0.058), { bz: 1.18 }),
      P(sx * g(0.083), g(0.35), g(-0.006), g(0.056), g(0.058), { bz: 1.26 }), P(sx * g(0.082), g(0.22), g(-0.004), g(0.04), g(0.042)),
      P(sx * g(0.081), g(0.12), 0, g(0.032), g(0.034)), P(sx * g(0.081), yAnk, 0, g(0.032), g(0.034))
    ], 14, 5, false, false);
    // shoe: heel -> toe, flat sole
    const fy = g(0.045);
    loft(out, [
      P(sx * g(0.081), g(0.115), g(-0.01), g(0.036), g(0.04)),
      P(sx * g(0.081), fy + g(0.02), g(-0.045), g(0.042), g(0.045)),
      P(sx * g(0.082), fy, g(-0.02), g(0.046), g(0.05)),
      P(sx * g(0.084), fy - g(0.006), g(0.06), g(0.05), g(0.045)),
      P(sx * g(0.086), fy - g(0.012), g(0.14), g(0.048), g(0.034)),
      P(sx * g(0.087), fy - g(0.018), g(0.195), g(0.036), g(0.024)),
      P(sx * g(0.087), fy - g(0.022), g(0.215), g(0.014), g(0.01))
    ], 12, 6, true, true);
  }

  // ---- robe (kandura / abaya) or skirt: open panels hanging from the waist / shoulders
  if (o.robe) {
    const top = o.robe === "abaya" ? g(1.2) : g(1.12);
    loft(out, [
      P(0, top, 0, g(chestR * 1.02), g(0.11), { fz: 1.05 }), P(0, g(0.98), 0, g(0.19), g(0.13), { bz: 1.1 }),
      P(0, g(0.7), 0, g(0.21), g(0.15)), P(0, g(0.4), g(0.005), g(0.235), g(0.17)), P(0, g(0.06), g(0.01), g(0.265), g(0.2))
    ], 26, 7, false, false);
  } else if (o.skirt) {
    loft(out, [P(0, g(1.04), 0, g(waistR + 0.012), g(0.106)), P(0, g(0.88), 0, g(0.185), g(0.13)), P(0, g(1.04 - o.skirt), g(0.005), g(0.235), g(0.17))], 22, 8, false, false);
  }

  // ---- V30 garments: separate cloth layers with ease over the body (o.loose 0 = regular fit .. 1 = relaxed)
  const loose = o.robe ? null : o.loose;
  if (loose != null) {
    const e = loose, sk = o.skirt ? 0.03 : 0, hem = o.tuck ? 0.99 : 0.872 + sk;
    const T = [
      P(0, g(hem), g(0.002), g(hipR + 0.014 + 0.026 * e), g(0.13 + 0.024 * e), { bz: 1.12, sq: 0.74 }),
      P(0, g(0.945 + sk * 0.6), 0, g(hipR + 0.014 + 0.02 * e), g(0.128 + 0.018 * e), { bz: 1.14, sq: 0.78 }),
      P(0, g(1.01), g(0.002), g(hipR * 0.95 + 0.016 + 0.016 * e), g(0.12 + 0.014 * e), { bz: 1.06, sq: 0.86 }),
      P(0, yWaist, g(0.004), g(waistR + 0.02 + 0.018 * e), g(0.112 + 0.014 * e), { fz: F ? 1.06 : 1.02 }),
      P(0, g(1.16), g(0.006), g(chestR * 0.95 + 0.014 + 0.012 * e), g(0.115 + 0.009 * e), { fz: F ? 1.12 : 1.04 }),
      P(0, yChest, g(0.004), g(chestR + 0.011 + 0.006 * e), g(0.122 + 0.005 * e), { fz: F ? 1.26 : 1.06 }),
      P(0, g(1.36), 0, g(chestR * 1.03 + 0.01), g(0.113), { fz: F ? 1.09 : 1.0 }), P(0, g(1.424), g(-0.006), g(chestR * 0.96 + 0.008), g(0.096)),
      P(0, g(1.468), g(-0.01), g(chestR * 0.6 + 0.012), g(0.077)), P(0, g(1.492), g(-0.009), g(0.069), g(0.066)), P(0, g(1.486), g(-0.009), g(0.06), g(0.058))
    ];
    loft(out, o.tuck ? T.slice(3) : T, 26, 9, false, false);
    for (const sx of [-1, 1]) {
      const sh = new THREE.Vector3(sx * (shX + g(0.012)), g(1.41), 0), el = elbow(sx), w = wrist(sx), L = (a, b, t) => new THREE.Vector3().lerpVectors(a, b, t).toArray();
      const S0 = [P(sx * g(0.1), g(1.392), g(-0.004), g(0.04), g(0.058), { fwd: 1 }), P(sx * (shX - g(0.045)), g(1.396), g(-0.003), g(0.048), g(0.064)), P(sx * (shX - g(0.015)), g(1.385), g(-0.002), g(0.054), g(0.066)), P(sx * (shX + g(0.004)), g(1.358), g(-0.002), g(0.058), g(0.066 + 0.002 * e)), P(...L(sh, el, 0.38), g(0.059 + 0.007 * e), g(0.064 + 0.008 * e))];
      if (o.sleeve === "long") S0.push(P(...L(sh, el, 0.8), g(0.052 + 0.008 * e), g(0.056 + 0.008 * e)), P(...L(el, w, 0.05), g(0.05 + 0.007 * e), g(0.053 + 0.007 * e)), P(...L(el, w, 0.5), g(0.045 + 0.006 * e), g(0.046 + 0.006 * e)), P(...L(el, w, 0.93), g(0.036 + 0.004 * e), g(0.033 + 0.004 * e)));
      else if (o.sleeve !== "none") S0.push(P(...L(sh, el, 0.62 + 0.08 * e), g(0.062 + 0.012 * e), g(0.067 + 0.013 * e)));
      if (o.sleeve !== "none") loft(out, S0, 14, 10, false, false);
      if (o.skirt || o.legwear === "bare") continue;
      const hx = sx * hipX, B0 = [P(hx * 0.85, g(0.98), g(-0.006), g(0.078), g(0.084), { bz: 1.1 }), P(hx * 0.97, g(0.9), g(0), g(0.086), g(0.094), { bz: 1.12 }), P(sx * g(0.09), g(0.84), g(0.003), g(0.09 + 0.006 * e), g(0.1 + 0.006 * e)), P(sx * g(0.093), g(0.76), g(0.005), g(0.088 + 0.012 * e), g(0.096 + 0.012 * e))];
      if (o.legwear === "shorts") B0.push(P(sx * g(0.092), g(0.65), g(0.004), g(0.082 + 0.016 * e), g(0.088 + 0.016 * e)), P(sx * g(0.092), g(0.565), g(0.004), g(0.08 + 0.02 * e), g(0.086 + 0.02 * e)));
      else B0.push(P(sx * g(0.09), g(0.6), g(0.004), g(0.075 + 0.014 * e), g(0.08 + 0.014 * e)), P(sx * g(0.088), yKnee, g(0.004), g(0.068 + 0.014 * e), g(0.073 + 0.014 * e)), P(sx * g(0.086), g(0.33), g(-0.004), g(0.062 + 0.014 * e), g(0.068 + 0.014 * e), { bz: 1.08 }), P(sx * g(0.084), g(0.18), 0, g(0.053 + 0.013 * e), g(0.058 + 0.014 * e)), P(sx * g(0.083), g(0.098), g(0.006), g(0.05 + 0.013 * e), g(0.06 + 0.014 * e)));
      loft(out, B0, 16, 11, false, false);
    }
  }

  // ---------------------------------------------------------------- skeleton
  const B = {};
  const mk = (name, parent, x, y, z) => {
    const b = new THREE.Bone(); b.name = name;
    B[name] = b;
    b.userData.abs = new THREE.Vector3(x, y, z);
    if (parent) { parent.add(b); b.position.copy(b.userData.abs).sub(parent.userData.abs); } else b.position.set(x, y, z);
    return b;
  };
  mk("hips", null, 0, yHip, 0);
  mk("spine", B.hips, 0, yWaist, 0);
  mk("chest", B.spine, 0, yChest, 0);
  mk("neck", B.chest, 0, g(1.47), g(-0.006));
  mk("head", B.neck, 0, yHead, 0);
  for (const [sx, S] of [[1, "L"], [-1, "R"]]) {
    const sh = new THREE.Vector3(sx * (shX + g(0.015)), g(1.41), 0);
    mk("upperArm" + S, B.chest, ...sh.toArray());
    mk("foreArm" + S, B["upperArm" + S], ...elbow(sx).toArray());
    mk("hand" + S, B["foreArm" + S], ...wrist(sx).toArray());
    mk("thigh" + S, B.hips, sx * hipX, g(0.91), 0);
    mk("shin" + S, B["thigh" + S], sx * g(0.085), yKnee, g(0.004));
    mk("foot" + S, B["shin" + S], sx * g(0.081), yAnk, 0);
  }
  const bones = BONES.map((n) => B[n]);
  const bi = Object.fromEntries(BONES.map((n, i) => [n, i]));
  // bone segments (rest) for the distance weights
  const A = (n) => B[n].userData.abs;
  const tipOf = {
    hips: new THREE.Vector3(0, g(0.98), 0), spine: A("chest"), chest: new THREE.Vector3(0, g(1.44), 0), neck: A("head"),
    head: new THREE.Vector3(0, g(1.8), 0)
  };
  for (const [sx, S] of [[1, "L"], [-1, "R"]]) {
    tipOf["upperArm" + S] = A("foreArm" + S); tipOf["foreArm" + S] = A("hand" + S);
    tipOf["hand" + S] = new THREE.Vector3(sx * (shX + g(0.05)), g(0.72), g(0.03));
    tipOf["thigh" + S] = A("shin" + S); tipOf["shin" + S] = A("foot" + S);
    tipOf["foot" + S] = new THREE.Vector3(sx * g(0.087), g(0.03), g(0.2));
  }
  const startOf = { hips: new THREE.Vector3(0, g(0.84), 0) };

  // candidate bones per part (side resolved by x sign)
  const side = (x) => (x >= 0 ? "L" : "R");
  const CAND = {
    0: (p) => ["hips", "spine", "chest", "neck", "thigh" + side(p.x), "upperArm" + side(p.x)],
    1: () => ["chest", "neck", "head"],
    2: (p) => ["chest", "upperArm" + side(p.x)],
    3: (p) => ["chest", "upperArm" + side(p.x), "foreArm" + side(p.x), "hand" + side(p.x)],
    4: (p) => ["foreArm" + side(p.x), "hand" + side(p.x)],
    5: (p) => ["hips", "thigh" + side(p.x), "shin" + side(p.x), "foot" + side(p.x)],
    6: (p) => ["shin" + side(p.x), "foot" + side(p.x)],
    9: (p) => ["hips", "spine", "chest", "neck", "thigh" + side(p.x), "upperArm" + side(p.x)],
    10: (p) => ["chest", "upperArm" + side(p.x), "foreArm" + side(p.x)],
    11: (p) => ["hips", "thigh" + side(p.x), "shin" + side(p.x)],
    7: () => ["hips", "spine", "chest", "thighL", "thighR"],
    8: () => ["hips", "thighL", "thighR"]
  };
  const n = out.pos.length / 3;
  const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
  const colors = new Float32Array(n * 3);
  const p = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    p.set(out.pos[i * 3], out.pos[i * 3 + 1], out.pos[i * 3 + 2]);
    const part = out.part[i];
    let names = CAND[part](p);
    let ws;
    if (part === 7 || part === 8) {
      // robes / skirts: mostly the pelvis, a little of each thigh lower down so the hem moves with the stride
      const depth = Math.max(0, Math.min(1, (g(1.0) - p.y) / g(0.9)));
      const k = depth * (part === 7 ? 0.35 : 0.5);
      const kl = p.x >= 0 ? 0.7 : 0.3;
      names = ["hips", "thighL", "thighR", "spine"];
      ws = [1 - k - (p.y > g(1.02) ? 0.3 : 0), k * kl, k * (1 - kl), p.y > g(1.02) ? 0.3 : 0];
    } else {
      ws = names.map((nm) => {
        const d = segDist(p, startOf[nm] || A(nm), tipOf[nm]);
        let w = 1 / Math.pow(d + g(0.012), 4);
        // torso skin follows the arm only right at the top of the shoulder, so a raised arm doesn't drag the chest
        if ((part === 0 || part === 9) && nm.startsWith("upperArm")) {
          const ty = Math.max(0, Math.min(1, (p.y - g(1.35)) / g(0.08)));
          const tx = Math.max(0, Math.min(1, (Math.abs(p.x) - g(0.12)) / g(0.06)));
          w *= ty * tx * 0.5;
        }
        if (part === 0 && nm.startsWith("thigh") && p.y > g(0.95)) w *= 0.2;
        if ((part === 9 || part === 11) && nm.startsWith("thigh")) w *= p.y > g(0.98) ? 0.1 : p.y > g(0.91) ? 0.45 : 0.8;
        return w;
      });
      if (part === 2) {
        // deltoid cap: a smooth blend chest -> upper arm across the shoulder
        const t = Math.max(0, Math.min(1, (Math.abs(p.x) - g(0.11)) / (shX - g(0.09))));
        const tt = t * t * (3 - 2 * t);
        ws = [1 - tt, tt];
      }
    }
    const order = ws.map((w, k) => [w, k]).sort((a, b) => b[0] - a[0]).slice(0, 4);
    const sum = order.reduce((t, x) => t + x[0], 0) || 1;
    order.forEach(([w, k], j) => { skinIndex[i * 4 + j] = bi[names[k]]; skinWeight[i * 4 + j] = w / sum; });

    // ---- clothing colours
    const y = p.y / s;
    let c = C.top;
    if (part === 1) c = C.skin;
    else if (part === 4) c = C.skin;
    else if (part === 6) c = C.shoe;
    else if (part === 7) c = C.top;
    else if (part === 8) c = C.bottom;
    else if (part === 9) c = y > 1.484 && C.collar != null ? C.collar : C.stripe != null && y > 1.2 && y < 1.275 ? C.stripe : C.top;
    else if (part === 10) c = C.sleeve ?? C.top;
    else if (part === 11) c = C.bottom;
    else if (part === 3) {
      const t = (g(1.41) - p.y) / g(0.51); // 0 shoulder -> 1 wrist
      const sl = C.sleeve ?? C.top;
      c = o.sleeve === "none" ? C.skin : o.sleeve === "short" ? (t > 0.36 ? C.skin : t > 0.3 ? (C.cuff ?? sl) : sl) : t > 0.96 ? C.skin : sl;
    } else if (part === 5) {
      const lw = o.legwear || "long";
      c = lw === "bare" ? C.skin : lw === "shorts" ? (y < 0.62 ? (y < (C.sockTop ?? 0) ? C.sock : C.skin) : C.bottom) : (y < 0.125 ? C.sock || C.bottom : C.bottom);
      if (o.robe) c = y < 0.1 ? C.skin : C.top;
      if (o.skirt) c = y < 1.04 - o.skirt / s - 0.02 ? (C.legs || C.skin) : C.bottom;
    } else if (part === 0) {
      if (y < 1.005) c = C.bottom;
      if (y > 0.985 && y < 1.02 && C.belt != null && !o.robe) c = C.belt;
      if (o.robe) c = C.top;
      // open neckline
      if (y > 1.455 && !o.robe && o.neckline !== false) c = C.skin;
    } else if (part === 2) c = o.sleeve === "none" ? C.skin : (C.sleeve ?? C.top);
    // side panels (cycling jerseys): a band of a second colour down both flanks
    if (C.side != null && (part === 0) && y > 1.0 && y < 1.42 && Math.abs(p.x) > g(0.12) && Math.abs(p.z) < g(0.07)) c = C.side;
    col.set(c);
    // a little ambient occlusion: darker under the arms, at the crotch and toward the soles
    let ao = 1;
    if (part === 0) ao *= 0.92 + 0.08 * Math.min(1, Math.abs(p.x) / g(0.12));
    if (part === 5) ao *= 0.9 + 0.1 * Math.min(1, y / 0.5);
    if (part >= 9) { // soft folds: at the waist, the inside of the elbows, crotch and knees
      const a = Math.atan2(p.z, part === 9 ? p.x : p.x - Math.sign(p.x) * g(part === 11 ? 0.09 : 0.21));
      ao *= 0.94 + 0.06 * Math.sin(a * 5 + y * 46 + Math.sin(y * 21) * 2);
      if (part === 11) ao *= 0.88 + 0.12 * Math.min(1, Math.abs(p.x) / g(0.1));
      if (part === 9) ao *= 0.9 + 0.1 * Math.min(1, Math.abs(p.x) / g(0.1) + (p.z > 0 ? 0.6 : 0));
    }
    ao *= 0.97 + Math.random() * 0.03;
    colors[i * 3] = col.r * ao; colors[i * 3 + 1] = col.g * ao; colors[i * 3 + 2] = col.b * ao;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(out.pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  geo.setIndex(out.idx);
  if (loose != null) { // drop the body surface that is completely covered by cloth, so it can never show through a fold
    const src = geo.index.array, ps = geo.attributes.position, keep = [];
    const legs = !o.skirt && o.legwear !== "bare", legY = g(o.legwear === "shorts" ? 0.66 : 0.16), armY = g(o.sleeve === "long" ? 0.96 : 1.3);
    const hid = (i) => { const q = out.part[i], y = ps.getY(i); return q === 0 ? y > g(o.tuck ? 1.08 : 0.9) && y < g(1.43) : q === 3 ? o.sleeve !== "none" && y > armY : q === 11 ? !o.tuck && y > g(0.915) : q === 5 ? legs && y > legY && y < g(0.97) : false; };
    for (let i = 0; i < src.length; i += 3) if (!(hid(src[i]) && hid(src[i + 1]) && hid(src[i + 2]))) keep.push(src[i], src[i + 1], src[i + 2]);
    geo.setIndex(keep);
  }
  geo.computeVertexNormals();
  const mat = o.robe || o.skirt || loose != null ? bodyMaterialDS() : bodyMaterial();
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(B.hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  return { mesh, bones: B, dims: { s, yHip, yKnee, yAnk, legU: yHip - g(0.02) - yKnee, legL: yKnee - yAnk, shX } };
}

let BODY_MAT_DS = null;
function bodyMaterialDS() {
  if (!BODY_MAT_DS) BODY_MAT_DS = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  return BODY_MAT_DS;
}

// Two-bone IK for an arm (upperArm -> foreArm -> hand) toward a target in world space, elbow bending toward `pole`.
// All bones are built with identity rest rotations, so each bone is simply aimed at its child's new position.
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
function aimBone(bone, child, targetW) {
  bone.quaternion.identity();
  bone.updateMatrixWorld(true);
  const parentInv = _m.copy(bone.parent.matrixWorld).invert();
  const tl = targetW.clone().applyMatrix4(parentInv).sub(bone.position).normalize();
  const rest = child.position.clone().normalize();
  bone.quaternion.copy(_q.setFromUnitVectors(rest, tl));
  bone.updateMatrixWorld(true);
}
export function solveArmIK(B, S, targetW, poleW, handExtra = 0.07) {
  const ua = B["upperArm" + S], fa = B["foreArm" + S], hd = B["hand" + S];
  ua.updateMatrixWorld(true);
  const sh = ua.getWorldPosition(new THREE.Vector3());
  const sc = new THREE.Vector3(); ua.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), sc);
  const L1 = fa.position.length() * sc.x, L2 = (hd.position.length() + handExtra) * sc.x;
  const d = new THREE.Vector3().subVectors(targetW, sh);
  const D = Math.min(L1 + L2 - 1e-3, d.length());
  d.normalize();
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const pv = new THREE.Vector3().subVectors(poleW, sh); pv.addScaledVector(d, -pv.dot(d)).normalize();
  const elbow = sh.clone().addScaledVector(d, a).addScaledVector(pv, h);
  aimBone(ua, fa, elbow);
  const hand = sh.clone().addScaledVector(d, D);
  // the hand bone's own length counts in L2: aim the forearm so the palm ends on the target
  aimBone(fa, hd, hand);
  return { elbow, hand };
}
