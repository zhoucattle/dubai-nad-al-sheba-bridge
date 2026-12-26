// V33 · People on foot, modelled as solids in Blender (model/v30/walkers.py): Emirati men in white kandura with ghutra and agal
// or a wrapped hamdaniya, women in abaya and shayla, smart-casual visitors, a jogger. Bodies and heads combine freely.
import * as THREE from "three";
import { dec, mats } from "./riders.js?v=94";

let DATA = null;
export async function loadWalkers() {
  if (DATA) return DATA;
  const raw = await (await fetch("./assets/models/walkers.json?v=94")).json();
  for (const r of Object.values(raw)) r.lod = r.lod.map((d) => {
    const n = d.n, q = dec(d.p, Int16Array), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = (q[i] / 32767) * 2;
    const at = (s, norm) => new THREE.BufferAttribute(dec(s, Uint8Array), 4, norm), o = { n, g: d.g, reg: dec(d.r, Uint8Array), ao: dec(d.ao, Uint8Array), pos: new THREE.BufferAttribute(p, 3), nor: new THREE.BufferAttribute(dec(d.nr, Int8Array), 3, true),
      si: at(d.b), sw: at(d.w, true), idx: new THREE.BufferAttribute(dec(d.i, Uint16Array), 1) };
    if (d.b2) { o.si2 = at(d.b2); o.sw2 = at(d.w2, true); }
    return o;
  });
  return (DATA = raw);
}

const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const GULF = [0xb98058, 0xa87049, 0xc48d64, 0x96603e], ANY = [0xb07a55, 0xc99671, 0x8f5e40, 0xd3a27c, 0x7a4c33, 0xdcb08c];
const WHITE = [0xdbd8d1, 0xdedbd5, 0xd8d4ca];
// who walks here: a fixed order, so every visit shows Emirati dress next to visitors' clothes
const CAST = [
  () => ({ body: "kandura", head: "m_ghutra", top: pick(WHITE), cloth: 0xe2e0da, shoe: 0x6b4a2e, skin: pick(GULF) }),
  () => ({ body: "tee_m", head: "m_beard", top: pick([0x5f7f93, 0xe3dccb, 0x4c5f52, 0x2d3b4e]), bot: pick([0xa69576, 0x39424e, 0x7b7466]), shoe: 0xe9e7e1, skin: pick(ANY) }),
  () => ({ body: "abaya", head: "f_shayla", top: 0x1b1a1d, acc: pick([0x8d744a, 0x2b2a2e, 0x6d6a72]), cloth: 0x1d1c1f, shoe: 0x1a1a1c, skin: pick(GULF) }),
  () => ({ body: "shirt_m", head: "m_short", top: pick([0xdfe6ec, 0xeeebe4, 0x8fa6bb]), acc: 0xc9c4b8, bot: pick([0x2f3742, 0x4a463f, 0x6e6552]), shoe: 0x3a281c, skin: pick(ANY) }),
  () => ({ body: "blouse_f", head: "f_long", top: pick([0xe9e2d4, 0xb0705c, 0x7f98a0]), bot: pick([0x3a4454, 0xc9bda4, 0x55604f]), shoe: 0xf0eee8, skin: pick(ANY) }),
  () => ({ body: "kandura", head: "m_hamd", top: pick([...WHITE, 0xd6cbb6]), cloth: pick([0xe2e0da, 0xd9d2c3]), shoe: 0x4a3322, skin: pick(GULF) }),
  () => ({ body: "dress_f", head: "f_shayla", top: pick([0xcabfae, 0x9aa79c]), bot: pick([0x8a6f5c, 0x5c6a78]), cloth: pick([0xd9cfc0, 0xb7a89a]), shoe: 0xe9e4da, skin: pick(GULF) }),
  () => ({ body: "tee_m", head: "m_short", top: pick([0xdcd9d1, 0x8a4f42, 0x6d7f6f]), bot: pick([0x2d3540, 0x8e8069]), shoe: 0x30343a, skin: pick(ANY), glasses: true }),
  () => ({ body: "abaya", head: "f_shayla", top: pick([0x26232a, 0x2a2f3d]), acc: 0x9c8656, cloth: pick([0x1f1e22, 0x3b3a42]), shoe: 0x1a1a1c, skin: pick(GULF), glasses: Math.random() < 0.4 }),
  () => ({ body: "dress_f", head: "f_bun", top: pick([0xeae6dc, 0x33506e]), bot: pick([0x8e7f68, 0x566270]), shoe: 0xe9e4da, skin: pick(ANY) })
];
const JOGGER = () => ({ body: "sport_m", head: "m_short", top: pick([0x2f6f8f, 0xc9503a, 0xdedbd3]), bot: 0x24272d, sock: 0xf0f0ec, shoe: 0xe9e7e1, skin: pick(ANY) });
let turn = 0;

const geoCache = new Map();
function geometry(id, lod, sit, C, key, glasses) {
  const k = [id, lod, sit, key, glasses].join("|"); if (geoCache.has(k)) return geoCache.get(k);
  const R = DATA[id], d = R.lod[lod], g = new THREE.BufferGeometry(), col = new Uint8Array(d.n * 3), t = new THREE.Color();
  for (let i = 0; i < d.n; i++) {
    const r = d.reg[i], a = d.ao[i] / 255; t.copy(C[r] || C[0]).multiplyScalar(0.3 + 0.7 * Math.pow(a, 0.8)); if (r < 2) t.r = Math.min(1, t.r * (1 + 0.16 * (1 - a)));
    col[i * 3] = Math.min(255, t.r * 255); col[i * 3 + 1] = Math.min(255, t.g * 255); col[i * 3 + 2] = Math.min(255, t.b * 255);
  }
  const soft = !sit && d.si2;
  g.setAttribute("position", d.pos); g.setAttribute("normal", d.nor); g.setAttribute("skinIndex", soft ? d.si2 : d.si); g.setAttribute("skinWeight", soft ? d.sw2 : d.sw); g.setAttribute("color", new THREE.BufferAttribute(col, 3, true)); g.setIndex(d.idx);
  d.g.forEach(([s, n], m) => n && (m < 3 || glasses) && g.addGroup(s, n, m));
  geoCache.set(k, g); return g;
}

const ORDER = ["hips", "spine", "chest", "neck", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];
function skeleton(F, alpha) {
  const B = {}, sx = F ? 0.150 : 0.168, hx = F ? 0.095 : 0.09, abs = {};
  const mk = (n, p, x, y, z) => { const b = (B[n] = new THREE.Bone()); b.name = n; abs[n] = [x, y, z]; if (p) { B[p].add(b); b.position.set(x - abs[p][0], y - abs[p][1], z - abs[p][2]); } else b.position.set(x, y, z); };
  mk("hips", null, 0, 0.93, 0); mk("spine", "hips", 0, 1.06, 0); mk("chest", "spine", 0, 1.27, 0); mk("neck", "chest", 0, 1.47, -0.006); mk("head", "neck", 0, 1.585, 0);
  for (const [s, S] of [[1, "L"], [-1, "R"]]) {
    mk("upperArm" + S, "chest", s * (sx + 0.015), 1.41, 0); mk("foreArm" + S, "upperArm" + S, s * (sx + 0.035), 1.155, -0.01); mk("hand" + S, "foreArm" + S, s * (sx + 0.045), 0.9, 0.02);
    mk("thigh" + S, "hips", s * hx, 0.91, 0); mk("shin" + S, "thigh" + S, s * 0.085, 0.5, 0.004); mk("foot" + S, "shin" + S, s * 0.083, 0.0985, 0);
  }
  B.upperArmL.rotation.z = alpha; B.upperArmR.rotation.z = -alpha; // the pose they were modelled in; bound here, lowered by the animation
  B.hips.updateMatrixWorld(true);
  return B;
}

export function makePedestrian(opts = {}) {
  const L = opts.kind === "sport" ? JOGGER() : CAST[(opts.cast ?? turn++) % CAST.length](), sit = !!opts.sit, body = DATA[L.body], F = !!body.F, robed = L.body === "kandura" || L.body === "abaya";
  const s = (F ? rnd(1.58, 1.7) : rnd(1.7, 1.86)) / 1.75, c = (h) => new THREE.Color(h), hairC = pick([0x14100d, 0x1f1712, 0x2b1d14]);
  const lip = c(L.skin).lerp(c(F ? 0xa8433f : 0x9a4a42), F ? 0.5 : 0.3).multiplyScalar(0.92), beard = c(L.skin).lerp(c(hairC), 0.8);
  const C = [c(L.skin), lip, c(hairC), c(L.top), c(L.bot ?? L.top), c(L.sock ?? 0xe8e6e0), c(L.shoe), c(0xf2f0ea), c(L.cloth ?? 0xffffff), c(0x101012), c(0x0b0d12), c(0x3a2a1e), c(0), c(L.acc ?? c(L.top).multiplyScalar(0.86).getHex()), c(0xcfc8be), c(0x150d09), c(0), beard];
  const key = C.map((q) => q.getHexString()).join(""), glasses = !!L.glasses && !robed;
  const B = skeleton(F, body.alpha), skel = new THREE.Skeleton(ORDER.map((n) => B[n])), inner = new THREE.Group(), root = new THREE.Group();
  inner.scale.setScalar(s); root.add(inner);
  const meshes = [L.body, L.head].map((id) => { const m = new THREE.SkinnedMesh(geometry(id, 0, sit, C, key, glasses), mats()); m.frustumCulled = false; m.castShadow = true; m.userData.id = id; return m; });
  meshes[0].add(B.hips); meshes.forEach((m) => { m.bind(skel, new THREE.Matrix4()); inner.add(m); });
  let far = false;
  const detail = () => { const f = (root.userData.lod?.level ?? 0) >= 1; if (f !== far) { far = f; meshes.forEach((m) => (m.geometry = geometry(m.userData.id, f ? 1 : 0, sit, C, key, glasses))); } };

  const stride = rnd(0.88, 1.04) * (robed ? 0.66 : L.body === "dress_f" ? 0.62 : 1), hang = robed ? 0.13 : 0.09, tw = rnd(0.8, 1.2);
  const legs = [["thighL", "shinL", "footL"], ["thighR", "shinR", "footR"]].map((q) => q.map((n) => B[n])), arms = [["upperArmL", "foreArmL", "handL"], ["upperArmR", "foreArmR", "handR"]].map((q) => q.map((n) => B[n]));
  const armPose = (k, x, el, z = hang) => { const sg = k ? -1 : 1; arms[k][0].rotation.set(x, 0, sg * z); arms[k][1].rotation.set(el, 0, sg * -0.04); };
  return {
    group: root, look: L,
    update(phase, speed = 1.3) {
      detail();
      const a = Math.min(1.35, speed / 1.3) * stride, run = speed > 2;
      for (let k = 0; k < 2; k++) {
        const p = phase + k * Math.PI, sw = Math.sin(p), [h, n, f] = legs[k];
        const hip = -sw * 0.4 * a - (run ? 0.12 : 0.03), kn = 0.07 + Math.max(0, Math.cos(p + 0.45)) ** 1.4 * (run ? 1.25 : 0.88) * a + Math.max(0, Math.sin(p + 1.9)) * 0.03;
        h.rotation.set(hip, 0, 0); n.rotation.x = kn;
        f.rotation.x = -Math.max(0, Math.sin(p - 0.1)) * 0.2 * a + Math.max(0, -Math.sin(p + 0.35)) * 0.32 * a - (hip + kn) * 0.35; // heel strike, then push off the toes
        armPose(k, sw * (run ? 0.55 : 0.36) * a * tw + 0.02, -(run ? 1.35 : 0.2 + Math.max(0, -sw) * 0.3 * a));
      }
      B.hips.position.set(Math.sin(phase) * 0.012 * a, 0.93 - 0.016 + Math.abs(Math.cos(phase)) * 0.024 * a, 0);
      B.hips.rotation.set(0, Math.sin(phase) * 0.08 * a, Math.sin(phase) * 0.025 * a);
      B.spine.rotation.set(run ? 0.1 : 0.025, -Math.sin(phase) * 0.06 * a, -Math.sin(phase) * 0.02 * a);
      B.chest.rotation.set(0, -Math.sin(phase) * 0.09 * a, 0);
      B.neck.rotation.x = run ? -0.05 : 0; B.head.rotation.set(0, Math.sin(phase) * 0.05 * a + Math.sin(phase * 0.07 + tw * 9) * 0.16, 0);
    },
    // standing: breathing, weight shifting from foot to foot, glancing around, talking with the hands
    idle(t, seed = 0, talk = 0.5) {
      detail();
      const w = Math.sin(t * 0.45 + seed * 2.1);
      B.hips.position.set(w * 0.025, 0.918 - Math.abs(w) * 0.008, 0); B.hips.rotation.set(0, Math.sin(t * 0.2 + seed) * 0.08, -w * 0.035);
      B.spine.rotation.set(0.02 + Math.sin(t * 1.6 + seed) * 0.012, 0, w * 0.03); B.chest.rotation.set(Math.sin(t * 1.6 + seed) * 0.015, Math.sin(t * 0.3 + seed * 3) * 0.06, w * 0.015);
      for (let k = 0; k < 2; k++) {
        const load = Math.max(0, k ? -w : w), [h, n, f] = legs[k], gst = talk * Math.max(0, Math.sin(t * 1.3 + seed * 5 + k * 2.2)) ** 4;
        h.rotation.set(-0.06 * (1 - load), 0, (k ? -1 : 1) * 0.03 - w * 0.035); n.rotation.x = 0.13 * (1 - load); f.rotation.x = -0.07 * (1 - load);
        armPose(k, -0.05 - gst * 0.55 + Math.sin(t * 0.7 + seed + k) * 0.03, -0.2 - gst * 0.95);
      }
      B.head.rotation.set(Math.sin(t * 2.1 + seed * 4) * 0.03 * talk, Math.sin(t * 0.37 + seed * 1.7) * 0.45 * (0.6 + 0.4 * Math.sin(t * 0.11 + seed)), 0);
    },
    // seated on a step edge or a stool, forearms on the thighs, chatting (made with { sit: true } so a robe drapes over the lap)
    sit(t, look = 0, talk = 0.5, seed = 0) {
      detail();
      const lean = 0.12 + 0.05 * Math.sin(seed * 3.1);
      B.hips.position.set(0, 0.125, -0.02); B.hips.rotation.set(-0.06, 0, 0); B.spine.rotation.set(lean * 0.8, look * 0.15, 0); B.chest.rotation.set(lean * 0.5, look * 0.2, 0);
      for (let k = 0; k < 2; k++) {
        const g = talk * Math.max(0, Math.sin(t * 1.7 + seed * 4 + k)) ** 3, [h, n, f] = legs[k], v = robed ? 0.4 : 1;
        h.rotation.set(-1.44 - 0.08 * v * Math.sin(seed * 2 + k), 0, (k ? -1 : 1) * (0.07 + 0.04 * v * Math.sin(seed + k))); n.rotation.x = 1.42 + 0.16 * v * Math.sin(seed * 5 + k * 2.3); f.rotation.x = -0.06;
        armPose(k, -0.3 - g * 0.5, -0.52 - g * 0.95, 0.07);
      }
      B.head.rotation.set(-0.05 + Math.sin(t * 2.3 + seed * 7) * 0.04 * talk, look * 0.6 + Math.sin(t * 0.6 + seed) * 0.12, 0);
    }
  };
}
