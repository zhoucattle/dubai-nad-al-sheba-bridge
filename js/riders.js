// V31 · Riders modelled as solids in Blender (model/v30/riders.py): body, loose clothes with real folds, hands closed on
// the bars, helmet, trainers. riders.json holds four people in two levels of detail; colours are chosen here.
import * as THREE from "three";

let DATA = null;
export const dec = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export async function loadRiders() {
  if (DATA) return DATA;
  const raw = await (await fetch("./assets/models/riders.json?v=94")).json();
  for (const r of Object.values(raw)) r.lod = r.lod.map((d) => {
    const n = d.n, b = dec(d.b, Uint8Array), w = dec(d.w, Uint8Array), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { si[i * 4] = b[i * 2]; si[i * 4 + 1] = b[i * 2 + 1]; sw[i * 4] = 255 - w[i]; sw[i * 4 + 1] = w[i]; }
    const q = dec(d.p, Int16Array), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (q[i] / 32767) * 2;
    const nq = dec(d.nr, Int8Array);
    return { n, g: d.g, reg: dec(d.r, Uint8Array), ao: dec(d.ao, Uint8Array), pos: new THREE.BufferAttribute(p, 3), nor: new THREE.BufferAttribute(nq, 3, true),
      si: new THREE.BufferAttribute(si, 4), sw: new THREE.BufferAttribute(sw, 4, true), idx: new THREE.BufferAttribute(dec(d.i, Uint16Array), 1) };
  });
  return (DATA = raw);
}

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
let MATS = null;
export const mats = () => (MATS ||= [std({ roughness: 0.88 }), std({ roughness: 0.56 }), std({ roughness: 0.3 }), std({ roughness: 0.06, metalness: 0.75, envMapIntensity: 1.6 })]);

// people: which body, and the colours by region
export const LOOKS = [
  { v: "road_m", skin: 0xb07a55, hair: 0x1c1512, top: 0xdcd9d1, acc: 0x23406b, bot: 0x3a4149, sock: 0xf2f2ee, shoe: 0xe9e7e1, sole: 0xf6f5f1, helm: 0xf1f1ee, bike: 0x15181d },
  { v: "city_f", skin: 0xc99671, hair: 0x2a1a12, top: 0xb0705c, acc: 0xf0e8dc, bot: 0x3a4454, sock: 0xf2f2ee, shoe: 0xf0eee8, sole: 0xffffff, helm: 0xe6e0d2, bike: 0xe9e2d0 },
  { v: "pack_m", skin: 0x8f5e40, hair: 0x120e0c, top: 0x74888f, acc: 0x4b6779, bot: 0xa69576, sock: 0x2a2c30, shoe: 0x2f3338, sole: 0xf0eee8, helm: 0x23272e, pack: 0x39434a, bike: 0x2f4a3d },
  { v: "city_m", skin: 0xc48f69, hair: 0x241a14, top: 0x3b4d60, acc: 0x2a4159, bot: 0x8e8069, sock: 0x2a2c30, shoe: 0xd9d4c8, sole: 0xf4f2ec, helm: 0xb9bfc2, bike: 0x6c8fb0 },
  { v: "road_m", skin: 0xc6936e, hair: 0x35241a, top: 0x3f5f56, acc: 0xe8e2d2, bot: 0x9b8c70, sock: 0xf2f2ee, shoe: 0x30343a, sole: 0xf0eee8, helm: 0x1b1d21, bike: 0xb3262a },
  { v: "city_f", skin: 0x9c6b49, hair: 0x140f0c, top: 0xf0ede5, acc: 0xb9c6cc, bot: 0x6e7d6a, sock: 0xf2f2ee, shoe: 0xf0eee8, sole: 0xffffff, helm: 0x7fa3b5, bike: 0xb0473a },
  { v: "pack_m", skin: 0xd3a27c, hair: 0x4a3324, top: 0xe3dccb, acc: 0xc9bfa9, bot: 0x39424e, sock: 0xf2f2ee, shoe: 0xe9e7e1, sole: 0xffffff, helm: 0xf1f1ee, pack: 0x7b5a3e, bike: 0x1d1f24 },
  { v: "city_m", skin: 0x8a5a3c, hair: 0x100c0a, top: 0xd9d3c5, acc: 0xc4bcaa, bot: 0x2d3540, sock: 0x2a2c30, shoe: 0x5a4a3a, sole: 0xe8e2d6, helm: 0x2b3f58, bike: 0xd8c08a }
];

const ik = (hy, hz, ay, az, L1, L2) => { // thigh and shin angle from straight down, + = forward
  const dz = az - hz, dy = ay - hy, d = Math.min(Math.hypot(dz, dy), L1 + L2 - 1e-3), th = Math.atan2(dz, -dy) + Math.acos(Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  return [th, Math.atan2(az - hz - Math.sin(th) * L1, -(ay - hy) - Math.cos(th) * L1)];
};

export function makeRider(look, BB) {
  const R = DATA[look.v], c = (h) => new THREE.Color(h);
  const pal = [c(look.skin), c(look.skin).lerp(c(0x9a3f3a), 0.35).multiplyScalar(0.9), c(look.hair), c(look.top), c(look.bot), c(look.sock), c(look.shoe), c(look.sole), c(look.helm), c(0x17181b), c(0x0b0d12), c(0x1b1c1f), c(0x1d1f23), c(look.acc), c(0xe6e2db), c(0x1c120c), c(look.pack ?? 0x333333)];
  const geos = R.lod.map((d) => {
    const g = new THREE.BufferGeometry(), col = new Uint8Array(d.n * 3), t = new THREE.Color();
    for (let i = 0; i < d.n; i++) {
      const r = d.reg[i], a = d.ao[i] / 255, k = 0.3 + 0.7 * Math.pow(a, 0.8);
      t.copy(pal[r]).multiplyScalar(k); if (r < 2) { t.r = Math.min(1, t.r * (1 + 0.16 * (1 - a))); }
      col[i * 3] = Math.min(255, t.r * 255); col[i * 3 + 1] = Math.min(255, t.g * 255); col[i * 3 + 2] = Math.min(255, t.b * 255);
    }
    g.setAttribute("position", d.pos); g.setAttribute("normal", d.nor); g.setAttribute("skinIndex", d.si); g.setAttribute("skinWeight", d.sw); g.setAttribute("color", new THREE.BufferAttribute(col, 3, true)); g.setIndex(d.idx);
    d.g.forEach(([s, n], k) => n && g.addGroup(s, n, k));
    return g;
  });
  const B = (p, par, off) => { const b = new THREE.Bone(); b.position.set(p[0] - (off?.[0] ?? 0), p[1] - (off?.[1] ?? 0), p[2] - (off?.[2] ?? 0)); par?.add(b); return b; };
  const root = B([0, 0, 0]), head = B(R.neck, root), leg = [];
  for (const s of [1, -1]) { const h = [s * R.hip[0], R.hip[1], R.hip[2]], k = [s * R.knee[0], R.knee[1], R.knee[2]], a = [s * R.ankle[0], R.ankle[1], R.ankle[2]]; const T = B(h, root), S = B(k, T, h), F = B(a, S, k); leg.push([T, S, F]); }
  const mesh = new THREE.SkinnedMesh(geos[0], mats());
  mesh.add(root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([root, head, ...leg[0], ...leg[1]]));
  mesh.frustumCulled = false; mesh.castShadow = true;
  const [t0, s0] = ik(R.hip[1], R.hip[2], R.ankle[1], R.ankle[2], R.TL, R.SL), seed = Math.random() * 9;
  let far = false;
  return {
    mesh, geos,
    pose(phase, lod, turn = 0) {
      if ((lod >= 1) !== far) { far = lod >= 1; mesh.geometry = geos[far ? 1 : 0]; }
      for (let k = 0; k < 2; k++) {
        const a = -phase + k * Math.PI, an = Math.sin(a + 0.5) * 0.16 + 0.03; // ankling: toes drop on the way up
        const oy = 0.105, oz = -0.115, ca = Math.cos(an), sa = Math.sin(an);
        const ay = BB[1] + Math.sin(a) * 0.17 + oy * ca - oz * sa, az = BB[2] + Math.cos(a) * 0.17 + oy * sa + oz * ca;
        const [t, s] = ik(R.hip[1], R.hip[2], ay, az, R.TL, R.SL), L = leg[k];
        L[0].rotation.x = -(t - t0); L[1].rotation.x = -(s - s0) + (t - t0); L[2].rotation.x = s - s0 + an;
      }
      head.rotation.y = 0.1 * Math.sin(phase * 0.043 + seed) + turn * 0.9; head.rotation.x = 0.03 * Math.sin(phase * 0.061 + seed * 2); head.rotation.z = -turn * 0.15;
    }
  };
}
