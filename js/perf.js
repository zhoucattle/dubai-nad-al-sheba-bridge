// V28 performance: adaptive resolution, people level of detail, static scene freezing.
import * as THREE from "three";

// ---- 1. adaptive resolution -------------------------------------------------
// The picture is drawn at the highest resolution the graphics card can sustain. Steps are slow and
// one-directional pressure is damped, so the change is not seen as pumping.
export class AdaptiveResolution {
  constructor(app) {
    this.app = app;
    const isMobile = window.innerWidth <= 768;
    const dpr = window.devicePixelRatio || 1;
    this.max = Math.min(dpr, isMobile ? 1.65 : 2);
    this.min = Math.min(0.7, this.max);
    // never start above ~2.6 megapixels: a retina or 4K screen starts there and climbs if there is headroom
    const px = window.innerWidth * window.innerHeight;
    this.ratio = Math.max(this.min, Math.min(this.max, Math.sqrt(2.6e6 / px)));
    this.acc = 0; this.list = []; this.lite = false; this.slow = 0; this.good = 0; this.cool = 0;
    this.ceil = this.max; this.last = 0;
    document.addEventListener("visibilitychange", () => this.reset());
  }
  reset() { this.acc = 0; this.list.length = 0; this.last = 0; this.cool = 1.0; }
  tick(now) {
    const d = now - this.last;
    const first = !this.last;
    this.last = now;
    if (first || document.hidden) return;
    if (this.cool > 0) { this.cool -= d / 1000; return; }
    // the median frame counts, so one-off stalls (tab switch, another program using the card) are ignored
    this.list.push(d); this.acc += d;
    if (this.acc < 900 || (this.list.length < 5 && this.acc < 3000)) return;
    const ms = this.list.sort((a, b) => a - b)[this.list.length >> 1];
    this.list.length = 0; this.acc = 0;
    if (this.ratio <= this.min + 0.01 && ms > 30) this.lite = true; // very weak card: refresh shadows rarely as well
    if (ms > 21.5) { this.slow++; this.good = 0; } else if (ms < 17.6) { this.good++; this.slow = 0; } else { this.slow = 0; this.good = 0; }
    if (this.before && ms > this.before.ms * 0.93 && ms > 21.5 && this.before.n < 3 && this.ratio > this.min + 0.01) {
      // on a 60 Hz screen a 24-32 ms frame shows as 33 ms until it drops under 16.7: take up to three steps before judging
      this.before.n++;
      this.set(this.ratio * 0.84);
      return;
    }
    if (this.before && ms > this.before.ms * 0.93 && ms > 21.5) {
      // lowering the resolution did not help (30 Hz screen, power saving, busy processor): restore it
      const back = this.before.ratio;
      this.before = null; this.hold = now + 30000;
      this.set(back);
      return;
    }
    this.before = null;
    if (now < (this.hold || 0)) return;
    if (this.slow >= 1 && this.ratio > this.min) {
      this.before = { ms, ratio: this.ratio, n: 1 };
      this.ceil = Math.max(this.min, this.ratio * 0.97); // this level was too heavy here: stay below it
      this.set(this.ratio * (ms > 34 ? 0.76 : 0.88));
    } else if (this.good >= 12 && this.ratio < this.ceil - 0.02) {
      this.set(Math.min(this.ceil, this.ratio * 1.06));
    } else if (this.good >= 40 && this.ceil < this.max) {
      this.ceil = this.max; // something else was using the card: allow another try
    }
  }
  set(r) {
    this.ratio = Math.max(this.min, Math.min(this.max, r));
    this.slow = this.good = 0; this.cool = 0.6;
    this.app.applyResolution();
  }
}

// ---- 2. people ---------------------------------------------------------------
// Off-screen people are not drawn or animated; tiny parts (watch, glasses, spokes) are skipped once
// they are smaller than about a pixel; far people cast no shadow.
const _s = new THREE.Sphere(), _f = new THREE.Frustum(), _pv = new THREE.Matrix4(), _v = new THREE.Vector3();
export class PeopleLOD {
  constructor() { this.items = []; }
  add(group) {
    group.updateMatrixWorld(true);
    const parts = [];
    group.traverse((m) => {
      if (!m.isMesh) return;
      if (!m.isSkinnedMesh) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        parts.push({ m, r: m.geometry.boundingSphere.radius, sh: m.castShadow });
      } else parts.push({ m, r: 9, sh: m.castShadow });
    });
    const it = { group, parts, level: -1, on: true };
    const base = group.updateMatrixWorld;
    group.updateMatrixWorld = function (force) { if (it.on) base.call(this, force); };
    group.userData.lod = it;
    this.items.push(it);
  }
  update(camera, heightPx) {
    _f.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const k = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    for (const it of this.items) {
      _v.copy(it.group.position); _v.y += 0.9;
      const d = Math.max(0.5, _v.distanceTo(camera.position));
      _s.center.copy(_v); _s.radius = d < 60 ? 8 : 2.2; // near: keep a margin so shadows of people just outside stay
      it.on = _f.intersectsSphere(_s);
      it.d = d;
      const level = !it.on ? 99 : d < 25 ? 0 : d < 60 ? 1 : d < 120 ? 2 : d < 220 ? 3 : 4;
      if (level === it.level) continue;
      it.level = level;
      const ref = [0, 25, 60, 120, 220][level];
      for (const p of it.parts) {
        p.m.layers.mask = level === 99 || (level > 0 && (p.r * 2 * k) / ref < 2.2) ? 0 : 1;
        p.m.castShadow = p.sh && level < 3;
      }
    }
  }
}
// far people are animated every 2nd / 3rd frame, off-screen ones not at all
export function rigDue(group, frame, i) {
  const it = group.userData.lod;
  if (!it) return true;
  if (!it.on) return false;
  return it.level < 2 || (frame + i) % (it.level === 2 ? 2 : 3) === 0;
}

// ---- 3. static scene ----------------------------------------------------------
export function freeze(root) {
  root.updateMatrixWorld(true);
  root.traverse((o) => { o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; });
}
