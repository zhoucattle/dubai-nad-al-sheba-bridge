// V9 · Articulated, life-size pedestrians and road cyclists (no external assets).
// Proportions follow an 8-head canon (1.60–1.88 m), with tapered limbs, joints,
// shoes, hair and clothing; walking uses a proper gait cycle (hip/knee/ankle,
// counter-swinging arms, pelvis bob), cycling uses 2-bone leg IK on the crank.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const SKIN = [0x8d5a3b, 0xa86f4c, 0xc28e6a, 0xd8a986, 0xe9c4a3, 0x6e4430, 0xb98060];
const HAIR = [0x1a1410, 0x2b1d14, 0x3b2a1e, 0x0d0d0d, 0x5a4330, 0x8c7a66];
const TOPS = [0xf3f1ec, 0x26303d, 0x6b7f99, 0xc9b79c, 0x8e3b2e, 0x3f5a4b, 0xe7e2d6, 0x1c1c1f, 0x9aa3ad, 0xd6c7a8];
const BOTTOMS = [0x2b3442, 0x1d1f24, 0xbfb39b, 0x4a4f57, 0x6b5a45, 0xe8e3d8];
const JERSEY = [0x101418, 0xf2f2f2, 0x1f5fbf, 0xd7402a, 0x14937a, 0xe9a92c, 0x6a2b8f];

const matCache = new Map();
function M(color, rough = 0.78, metal = 0.0) {
  const k = `${color}_${rough}_${metal}`;
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
  return matCache.get(k);
}

// tapered limb segment hanging down from its pivot (length L, radii r0 top -> r1 bottom)
function limbGeo(L, r0, r1, seg = 10) {
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  g.translate(0, -L / 2, 0);
  return g;
}
function capsuleSeg(L, r) {
  const g = new THREE.CapsuleGeometry(r, Math.max(0.01, L - 2 * r), 4, 10);
  g.translate(0, -L / 2, 0);
  return g;
}

// torso: lathe profile (waist -> chest -> shoulders), slightly flattened front-to-back
function torsoGeo(h, chest, waist) {
  const pts = [
    new THREE.Vector2(waist * 0.92, 0),
    new THREE.Vector2(waist, h * 0.12),
    new THREE.Vector2(waist * 0.96, h * 0.38),
    new THREE.Vector2(chest, h * 0.72),
    new THREE.Vector2(chest * 1.02, h * 0.86),
    new THREE.Vector2(chest * 0.78, h * 0.97),
    new THREE.Vector2(0.06, h)
  ];
  const g = new THREE.LatheGeometry(pts, 14);
  g.scale(1, 1, 0.68);
  return g;
}

function headGroup(skinM, hairM, style) {
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), skinM);
  skull.scale.set(0.86, 1.08, 0.98);
  skull.position.y = 0.11;
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), skinM);
  jaw.scale.set(0.95, 0.75, 0.9);
  jaw.position.set(0, 0.045, 0.025);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.035, 6), skinM);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.1, 0.1);
  head.add(skull, jaw, nose);
  if (style === "ghutra") {
    const cloth = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M(0xf7f6f2, 0.9));
    cloth.position.y = 0.125;
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.15, 0.22, 14, 1, true, Math.PI * 0.25, Math.PI * 1.5), M(0xf7f6f2, 0.9));
    drape.position.set(0, 0.03, -0.01);
    const agal = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 6, 20), M(0x111111, 0.6));
    agal.rotation.x = Math.PI / 2;
    agal.position.y = 0.19;
    head.add(cloth, drape, agal);
  } else if (style === "shayla") {
    const scarf = new THREE.Mesh(new THREE.SphereGeometry(0.122, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.7), M(0x131313, 0.85));
    scarf.position.y = 0.115;
    scarf.scale.set(0.95, 1.08, 1.02);
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.16, 14, 1, true), M(0x131313, 0.85));
    wrap.position.y = -0.01;
    head.add(scarf, wrap);
  } else if (style === "long") {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairM);
    hair.position.y = 0.12;
    const tail = new THREE.Mesh(capsuleSeg(0.2, 0.05), hairM);
    tail.position.set(0, 0.14, -0.08);
    head.add(hair, tail);
  } else if (style !== "helmet") {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), hairM);
    hair.position.y = 0.125;
    hair.rotation.x = -0.25;
    head.add(hair);
  }
  return head;
}

// ---------------------------------------------------------------------------
// Pedestrian
// ---------------------------------------------------------------------------
export function makePedestrian() {
  const H = rnd(1.6, 1.88);
  const s = H / 1.75;
  const skinM = M(pick(SKIN), 0.62);
  const hairM = M(pick(HAIR), 0.55);
  const r = Math.random();
  const kind = r < 0.16 ? "kandura" : r < 0.3 ? "abaya" : r < 0.62 ? "casual" : r < 0.82 ? "business" : "sport";
  const topM = M(kind === "kandura" ? 0xf4f3ef : kind === "abaya" ? 0x121212 : kind === "business" ? pick([0xf3f1ec, 0xd9e1ea, 0x2a3240]) : pick(TOPS), 0.82);
  const botM = M(kind === "business" ? pick([0x23272e, 0x3a3f47, 0x1b1d22]) : kind === "sport" ? 0x1c1d21 : pick(BOTTOMS), 0.82);
  const shoeM = kind === "kandura" ? M(0x6b4a2e, 0.6) : kind === "abaya" ? M(0x151515, 0.5) : M(kind === "sport" ? pick([0xf2f2f2, 0x3a7bd5, 0xe24b3a]) : pick([0x1a1a1a, 0x4b3524, 0xe9e5dc]), 0.5);

  const root = new THREE.Group();
  const body = new THREE.Group(); // bobbing pelvis
  root.add(body);
  const legL = 0.47 * s, legU = 0.45 * s;
  const hipY = legU + legL + 0.07 * s;
  body.position.y = hipY;

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.15 * s, 14, 10), botM);
  pelvis.scale.set(1.0, 0.62, 0.7);
  body.add(pelvis);

  const chestW = (kind === "abaya" ? 0.16 : 0.175) * s;
  const torso = new THREE.Group();
  torso.position.y = 0.03 * s;
  body.add(torso);
  const tor = new THREE.Mesh(torsoGeo(0.52 * s, chestW, 0.135 * s), topM);
  torso.add(tor);
  const neck = new THREE.Mesh(limbGeo(0.08 * s, 0.045 * s, 0.05 * s), skinM);
  neck.position.y = 0.6 * s;
  torso.add(neck);
  const style = kind === "kandura" ? "ghutra" : kind === "abaya" ? "shayla" : Math.random() < 0.35 ? "long" : "short";
  const head = headGroup(skinM, hairM, style);
  head.scale.setScalar(s);
  head.position.y = 0.58 * s;
  torso.add(head);

  // arms
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sx * (chestW + 0.02 * s), 0.47 * s, 0);
    torso.add(sh);
    const sleeveM = kind === "casual" && Math.random() < 0.5 ? skinM : topM;
    const up = new THREE.Mesh(limbGeo(0.29 * s, 0.05 * s, 0.042 * s), topM);
    sh.add(up);
    const el = new THREE.Group();
    el.position.y = -0.29 * s;
    sh.add(el);
    const fo = new THREE.Mesh(limbGeo(0.26 * s, 0.04 * s, 0.032 * s), sleeveM);
    el.add(fo);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04 * s, 8, 6), skinM);
    hand.scale.set(0.7, 1.25, 1.0);
    hand.position.y = -0.29 * s;
    el.add(hand);
    sh.rotation.z = sx * 0.06;
    arms.push({ sh, el });
  }

  // legs
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.09 * s, -0.03 * s, 0);
    body.add(hip);
    const robedLeg = kind === "kandura" || kind === "abaya";
    const th = new THREE.Mesh(limbGeo(legU, 0.078 * s, 0.056 * s), robedLeg ? topM : botM);
    hip.add(th);
    const kn = new THREE.Group();
    kn.position.y = -legU;
    hip.add(kn);
    const shin = new THREE.Mesh(limbGeo(legL, 0.054 * s, 0.038 * s), robedLeg ? topM : kind === "sport" && Math.random() < 0.6 ? skinM : botM);
    kn.add(shin);
    const an = new THREE.Group();
    an.position.y = -legL;
    kn.add(an);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095 * s, 0.07 * s, 0.26 * s), shoeM);
    shoe.position.set(0, -0.035 * s, 0.06 * s);
    an.add(shoe);
    legs.push({ hip, kn, an });
  }

  // long robes (kandura / abaya) hang from the shoulders and hide the legs' upper part
  if (kind === "kandura" || kind === "abaya") {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.27 * s, hipY + 0.08 * s, 16, 1, true), topM);
    robe.material.side = THREE.DoubleSide;
    robe.position.y = -(hipY + 0.08 * s) / 2 + 0.33 * s;
    robe.scale.z = 0.8;
    body.add(robe);
  }
  const bag = Math.random() < 0.3;
  if (bag) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.34 * s, 0.12 * s), M(pick([0x2b2b2b, 0x6b4a2e, 0x3d4a5c]), 0.7));
    b.position.set(0, 0.34 * s, -0.2 * s);
    torso.add(b);
  }

  const robed = kind === "kandura" || kind === "abaya";
  const stride = rnd(0.85, 1.05) * (robed ? 0.55 : 1.0);
  return {
    group: root,
    height: H,
    update(phase, speed = 1.3) {
      // gait: phase in radians; amplitude grows with speed
      const a = Math.min(1.2, speed / 1.3) * stride;
      for (let k = 0; k < 2; k++) {
        const p = phase + k * Math.PI;
        const sw = Math.sin(p);
        legs[k].hip.rotation.x = -sw * 0.34 * a;
        legs[k].kn.rotation.x = Math.max(0, Math.cos(p + 0.6)) * 0.7 * a;
        legs[k].an.rotation.x = -Math.max(0, -Math.sin(p - 0.4)) * 0.25 * a;
        arms[k].sh.rotation.x = sw * 0.38 * a;
        arms[k].el.rotation.x = -(0.18 + Math.max(0, sw) * 0.35) * a;
      }
      body.position.y = hipY + Math.abs(Math.cos(phase)) * 0.025 * a - 0.012;
      torso.rotation.y = Math.sin(phase) * 0.08 * a;
      torso.rotation.x = 0.04;
    }
  };
}

// ---------------------------------------------------------------------------
// Road cyclist (bike + rider) · wheel radius 0.34 m, wheelbase 1.0 m
// ---------------------------------------------------------------------------
let BIKE_GEOS = null;
function bikeGeos() {
  if (BIKE_GEOS) return BIKE_GEOS;
  const R = 0.34;
  const tube = (a, b, r) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    const g = new THREE.CylinderGeometry(r, r, L, 6);
    g.translate(0, L / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    g.applyQuaternion(q);
    g.translate(A.x, A.y, A.z);
    return g;
  };
  // frame in bike space: +z forward, y up, rear axle at z=-0.5, front at +0.5
  const BB = [0, 0.29, -0.06], seatTop = [0, 0.86, -0.22], headTop = [0, 0.84, 0.36], headBot = [0, 0.66, 0.4];
  const rear = [0, R, -0.5], front = [0, R, 0.5];
  const frame = mergeGeometries([
    tube(BB, seatTop, 0.017), tube(seatTop, headTop, 0.016), tube(BB, headBot, 0.02), tube(headBot, headTop, 0.022),
    tube(BB, [0.04, R, -0.5], 0.01), tube([0, 0.29, -0.06], [-0.04, R, -0.5], 0.01),
    tube([0.035, 0.8, -0.21], [0.04, R, -0.5], 0.009), tube([-0.035, 0.8, -0.21], [-0.04, R, -0.5], 0.009),
    tube(headBot, [0.035, R, 0.5], 0.011), tube(headBot, [-0.035, R, 0.5], 0.011),
    tube(headTop, [0, 0.94, 0.4], 0.014), tube([0, 0.94, 0.4], [0, 0.93, 0.48], 0.013)
  ]);
  const bars = mergeGeometries([
    tube([-0.21, 0.93, 0.48], [0.21, 0.93, 0.48], 0.012),
    tube([-0.21, 0.93, 0.48], [-0.21, 0.83, 0.55], 0.012), tube([0.21, 0.93, 0.48], [0.21, 0.83, 0.55], 0.012),
    tube([0, 0.86, -0.22], [0, 0.92, -0.26], 0.012)
  ]);
  const saddle = new THREE.BoxGeometry(0.13, 0.04, 0.27);
  saddle.translate(0, 0.94, -0.27);
  // wheel: tyre + rim + hub + 16 spokes, merged
  const parts = [new THREE.TorusGeometry(R - 0.012, 0.014, 6, 32), new THREE.TorusGeometry(R - 0.035, 0.009, 4, 32)];
  const hub = new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8);
  hub.rotateX(Math.PI / 2);
  parts.push(hub);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.0025, 0.0025, R - 0.04, 3);
    g.translate(0, (R - 0.04) / 2, 0);
    g.rotateZ(a);
    parts.push(g);
  }
  const wheel = mergeGeometries(parts.map((g) => g.toNonIndexed ? g.toNonIndexed() : g));
  wheel.rotateY(Math.PI / 2);
  const crank = mergeGeometries([new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20).rotateZ(Math.PI / 2)]);
  BIKE_GEOS = { frame, bars, saddle, wheel, crank, BB, R };
  return BIKE_GEOS;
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

export function makeCyclist(lampColor = 0xffffff) {
  const G = bikeGeos();
  const frameM = M(pick([0x15181d, 0xe9ecef, 0xb3262a, 0x1f4fa8, 0x2b2f36, 0x0f6b5c]), 0.35, 0.6);
  const darkM = M(0x111215, 0.6, 0.1);
  const steelM = M(0x9aa1a8, 0.3, 0.9);
  const jerseyM = M(pick(JERSEY), 0.6);
  const shortsM = M(0x111317, 0.7);
  const skinM = M(pick(SKIN), 0.62);

  const root = new THREE.Group();
  const bike = new THREE.Group();
  root.add(bike);
  bike.add(new THREE.Mesh(G.frame, frameM));
  bike.add(new THREE.Mesh(G.bars, darkM));
  bike.add(new THREE.Mesh(G.saddle, darkM));
  const wF = new THREE.Mesh(G.wheel, darkM); wF.position.set(0, G.R, 0.5);
  const wB = new THREE.Mesh(G.wheel, darkM); wB.position.set(0, G.R, -0.5);
  bike.add(wF, wB);
  const chainring = new THREE.Mesh(G.crank, steelM);
  chainring.position.set(0.05, G.BB[1], G.BB[2]);
  bike.add(chainring);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: lampColor }));
  lamp.position.set(0, 0.88, 0.5);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: 0xff2b2b }));
  tail.position.set(0, 0.84, -0.34);
  bike.add(lamp, tail);

  // rider
  const hipP = new THREE.Vector3(0, 0.98, -0.25);
  const L1 = 0.44, L2 = 0.46;
  const torso = new THREE.Group();
  torso.position.copy(hipP);
  torso.rotation.x = 0.95; // lean forward
  root.add(torso);
  const pel = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 8), shortsM);
  pel.scale.set(1, 0.7, 0.8);
  torso.add(pel);
  const tor = new THREE.Mesh(torsoGeo(0.5, 0.165, 0.13), jerseyM);
  torso.add(tor);
  const head = headGroup(skinM, M(0x1a1410), "helmet");
  head.position.y = 0.57;
  head.rotation.x = -0.85; // look ahead
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), M(pick([0xf2f2f2, 0x111111, 0xd7402a, 0x1f5fbf]), 0.4));
  helmet.scale.set(0.9, 0.95, 1.2);
  helmet.position.y = 0.14;
  const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.02), M(0x050505, 0.1, 0.8));
  glasses.position.set(0, 0.12, 0.095);
  head.add(helmet, glasses);
  torso.add(head);
  // arms reach the hoods
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(sx * 0.18, 0.46, 0);
    torso.add(sh);
    sh.rotation.x = -1.62; // reach forward to the brake hoods (torso is leaned 54 deg)
    sh.rotation.z = sx * 0.05;
    sh.add(new THREE.Mesh(limbGeo(0.29, 0.05, 0.042), jerseyM));
    const el = new THREE.Group();
    el.position.y = -0.29;
    el.rotation.x = -0.3;
    sh.add(el);
    el.add(new THREE.Mesh(limbGeo(0.26, 0.04, 0.032), skinM));
  }
  const legs = [];
  for (const sx of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.09, hipP.y, hipP.z);
    root.add(hip);
    hip.add(new THREE.Mesh(limbGeo(L1, 0.075, 0.055), shortsM));
    const kn = new THREE.Group();
    kn.position.y = -L1;
    hip.add(kn);
    kn.add(new THREE.Mesh(limbGeo(L2, 0.052, 0.036), skinM));
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.25), M(0xf0f0f0, 0.4));
    shoe.position.set(0, -L2 - 0.02, 0.05);
    kn.add(shoe);
    legs.push({ hip, kn });
  }
  const bb = new THREE.Vector3(0, G.BB[1], G.BB[2]);
  return {
    group: root,
    update(phase, mps = 7) {
      wF.rotation.x = wB.rotation.x = -phase * 2.6;
      chainring.rotation.x = -phase;
      for (let k = 0; k < 2; k++) {
        const a = -phase + k * Math.PI;
        const foot = new THREE.Vector3(0, bb.y + Math.sin(a) * 0.17, bb.z + Math.cos(a) * 0.17);
        const sol = solve2Bone(hipP, foot, L1, L2, 1);
        legs[k].hip.rotation.x = -sol.hip; // three.js: +x rotation swings a hanging limb backwards
        legs[k].kn.rotation.x = -sol.knee;
      }
      torso.position.y = hipP.y + Math.sin(phase * 2) * 0.006;
    }
  };
}
