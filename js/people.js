// Bikes and the riders on them (rider bodies: riders.js; people on foot: walkers.js).
// Static parts sharing a material are baked into one geometry to keep draw calls low.
import * as THREE from "three";
import { mergeGeometries as _merge } from "three/addons/utils/BufferGeometryUtils.js";
import { makeRider, LOOKS } from "./riders.js?v=94";

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];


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

// ---------------------------------------------------------------------------
// Bikes · wheel radius 0.34 m, wheelbase 1.0 m; +z forward, y up, rear axle z=-0.5, front z=+0.5
// ---------------------------------------------------------------------------
const GEOS = {};
function wheelGeo(R) {
  const paint = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  const parts = [
    paint(new THREE.TorusGeometry(R - 0.014, 0.0145, 10, 72), 0x0d0d0e),
    paint(new THREE.TorusGeometry(R - 0.03, 0.0105, 6, 72), 0x6b5a45), // tan side wall
    paint(bake(new THREE.TorusGeometry(R - 0.042, 0.011, 6, 72), [0, 0, 0], [0, 0, 0], [1, 1, 0.75]), 0x2a2c30)
  ];
  const cyl = (r, w, z, c, n = 14) => { const g = new THREE.CylinderGeometry(r, r, w, n); g.rotateX(Math.PI / 2); g.translate(0, 0, z); return paint(g, c); };
  parts.push(cyl(0.014, 0.1, 0, 0x8d9297), cyl(0.026, 0.006, 0.032, 0x9aa1a8), cyl(0.026, 0.006, -0.032, 0x9aa1a8));
  parts.push(paint(bake(new THREE.TorusGeometry(0.066, 0.009, 4, 36), [0, 0, 0.04], [0, 0, 0], [1, 1, 0.12]), 0xa9afb5)); // brake disc
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; parts.push(paint(tube([Math.sin(a) * 0.02, Math.cos(a) * 0.02, 0.04], [Math.sin(a + 0.4) * 0.06, Math.cos(a + 0.4) * 0.06, 0.04], 0.003, 0.003, 4), 0x9aa1a8)); }
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2, side = k % 2 ? 0.032 : -0.032, x = (k % 4 < 2 ? 1 : -1) * 0.55;
    parts.push(paint(tube([Math.sin(a + x) * 0.025, Math.cos(a + x) * 0.025, side], [Math.sin(a) * (R - 0.044), Math.cos(a) * (R - 0.044), 0], 0.0014, 0.0014, 4), 0xb4b9be));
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
      dk.push(...polyTube([[sx * 0.205, 0.915, 0.51], [sx * 0.12, 0.9, 0.53], [sx * 0.03, 0.82, 0.46], [sx * 0.018, 0.72, 0.405]], 0.0028, 5)); // cables
    }
  } else {
    dk.push(tube(headTop, [0, 1.05, 0.315], 0.016), tube([0, 1.05, 0.315], [0, 1.07, 0.385], 0.015));
    dk.push(...polyTube([[-0.3, 1.069, 0.294], [-0.2, 1.08, 0.37], [0.2, 1.08, 0.37], [0.3, 1.069, 0.294]], 0.0115, 10));
    for (const sx of [-1, 1]) {
      dk.push(tube([sx * 0.205, 1.0785, 0.366], [sx * 0.305, 1.0685, 0.29], 0.0165, 0.0175, 12)); // grips
      dk.push(...polyTube([[sx * 0.195, 1.07, 0.385], [sx * 0.23, 1.062, 0.4], [sx * 0.285, 1.055, 0.35]], 0.0045, 6)); // brake levers
      dk.push(...polyTube([[sx * 0.18, 1.075, 0.385], [sx * 0.11, 1.05, 0.46], [sx * 0.03, 0.93, 0.44], [sx * 0.02, 0.8, 0.39]], 0.0028, 5)); // cables
    }
    dk.push(bake(new THREE.SphereGeometry(0.02, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0.14, 1.088, 0.372])); // bell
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


// ---------------------------------------------------------------------------
// Cyclist · style "road" (sport rider, drop bars) or "city" (upright, casual clothes)
// ---------------------------------------------------------------------------

// V26 · a proper vented road / commuter helmet: tapered shell, five vent channels, rear cradle, straps and buckle

// V30: riders wear everyday clothes: a regular-fit T-shirt or light shirt with shorts or chinos, trainers and a helmet
let WHEEL_M = null;
const wheelM = () => (WHEEL_M ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }));
function makeBike(road, frameCol, lampColor, basket) {
  const G = bikeGeos(road ? "road" : "city");
  const darkM = M(0x111215, 0.55, 0.1), steelM = M(0x9aa1a8, 0.3, 0.9);
  const bike = new THREE.Group();
  bike.add(new THREE.Mesh(G.frame, M(frameCol, 0.32, road ? 0.5 : 0.25)), new THREE.Mesh(G.dark, darkM), new THREE.Mesh(G.steel, steelM));
  if (G.basket && basket) bike.add(new THREE.Mesh(G.basket, M(0x8a6a3e, 0.85)));
  if (road) bike.add(new THREE.Mesh(bottleGeo(), M(0xe8e8e4, 0.4)));
  const wF = new THREE.Mesh(G.wheel, wheelM()); wF.position.set(0, G.R, 0.5);
  const wB = new THREE.Mesh(G.wheel, wheelM()); wB.position.set(0, G.R, -0.5);
  bike.add(wF, wB);
  const crank = new THREE.Group(); // two arms + pedals, rotating about the bottom bracket
  crank.position.set(0, G.BB[1], G.BB[2]);
  bike.add(crank);
  const pedals = [];
  for (let k = 0; k < 2; k++) {
    const arm = new THREE.Group(), sx = k ? -1 : 1;
    arm.position.x = sx * 0.066; arm.rotation.x = k * Math.PI;
    const pd = new THREE.Mesh(G.pedal, darkM); pd.position.set(sx * 0.052, 0, 0.17);
    arm.add(new THREE.Mesh(G.crankArm, steelM), pd); crank.add(arm); pedals.push(pd);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: lampColor })); lamp.position.set(0, road ? 0.885 : 1.03, road ? 0.515 : 0.4);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.026, 3, 8), new THREE.MeshBasicMaterial({ color: 0xff2b2b })); tail.position.set(0, road ? 0.8 : 0.8, road ? -0.235 : -0.625);
  bike.add(lamp, tail);
  bike.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return { bike, BB: G.BB, spin(phase) { wF.rotation.x = wB.rotation.x = phase * 2.6; crank.rotation.x = phase; for (let k = 0; k < 2; k++) pedals[k].rotation.x = -(phase + k * Math.PI); } }; // pedals stay level
}
let nRider = 0;
export function makeCyclist(lampColor = 0xffffff) { // riders.js must be loaded first
  const look = LOOKS[nRider++ % LOOKS.length], root = new THREE.Group();
  const b = makeBike(look.v === "road_m", look.bike, lampColor, look.v === "city_f"), rider = makeRider(look, b.BB);
  root.add(b.bike);
  root.add(rider.mesh);
  return {
    group: root, look,
    update(phase, mps = 7, turn = 0) {
      b.spin(phase);
      rider.pose(phase, root.userData.lod?.level ?? 0, turn);
    }
  };
}
const bottleGeo = () => mergeGeometries([bake(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 16), [0, 0.5, -0.115], [-0.26, 0, 0]), bake(new THREE.CylinderGeometry(0.016, 0.03, 0.04, 12), [0, 0.59, -0.139], [-0.26, 0, 0])]);


// V18d · a parked bike (no rider), leaning slightly as if on its kickstand
export function makeParkedBike(style = "city") {
  const root = new THREE.Group(), road = style === "road", b = makeBike(road, pick(road ? [0x15181d, 0xe9ecef, 0xb3262a, 0x1f4fa8] : [0xe9e2d0, 0x2f4a3d, 0x6c8fb0, 0xb0473a, 0xd8c08a]), 0x222222, Math.random() < 0.4);
  b.spin(Math.random() * 6);
  b.bike.rotation.z = (Math.random() < 0.5 ? -1 : 1) * 0.07;
  root.add(b.bike);
  return root;
}
