// V16 traffic: car-shaped low-poly vehicles (sedan, SUV, van, bus) drawn with InstancedMesh,
// so all 350+ vehicles on the 22 E44 lanes cost only ~30 draw calls.
import * as THREE from "three";
import { mergeGeometries as _merge } from "three/addons/utils/BufferGeometryUtils.js";

// ExtrudeGeometry is non-indexed while Box/Cylinder are indexed: normalise before merging
function mergeGeometries(list) {
  const g = _merge(list.map((x) => (x.index ? x.toNonIndexed() : x)));
  if (!g) throw new Error("vehicle geometry merge failed");
  return g;
}

// side silhouette (length along x, height along y) extruded across the width, then turned so +z is forward
function sideExtrude(pts, width, bevel = 0.06) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: width - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 4
  });
  g.translate(0, 0, -(width - 2 * bevel) / 2);
  g.rotateY(-Math.PI / 2);
  return g;
}

function box(w, h, l, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, l);
  g.translate(x, y, z);
  return g;
}

function wheels(xs, zs, r, w) {
  const out = [];
  for (const z of zs) {
    for (const x of xs) {
      const g = new THREE.CylinderGeometry(r, r, w, 14);
      g.rotateZ(Math.PI / 2);
      g.translate(x, r, z);
      out.push(g);
    }
  }
  return mergeGeometries(out);
}

function sedan() {
  const L = 2.3;
  const body = sideExtrude([[-L, 0.32], [L, 0.32], [L, 0.62], [L - 0.12, 0.8], [1.15, 0.92], [-1.45, 0.98], [-L + 0.05, 0.9], [-L, 0.7]], 1.8);
  const glass = sideExtrude([[1.1, 0.9], [0.45, 1.36], [-0.85, 1.38], [-1.42, 0.96]], 1.58, 0.04);
  const roof = sideExtrude([[0.42, 1.36], [-0.83, 1.38], [-0.8, 1.42], [0.38, 1.4]], 1.5, 0.03);
  const trim = mergeGeometries([box(1.82, 0.16, 0.12, 0, 0.36, L + 0.02), box(1.82, 0.16, 0.12, 0, 0.36, -L - 0.02), box(1.84, 0.1, 3.0, 0, 0.36, 0)]);
  return {
    len: L, paint: mergeGeometries([body, roof]), glass, trim, tire: wheels([-0.8, 0.8], [1.38, -1.4], 0.33, 0.24),
    head: mergeGeometries([box(0.42, 0.11, 0.05, -0.6, 0.72, L - 0.02), box(0.42, 0.11, 0.05, 0.6, 0.72, L - 0.02)]),
    tail: box(1.5, 0.1, 0.05, 0, 0.8, -L + 0.01)
  };
}

function suv() {
  const L = 2.45;
  const body = sideExtrude([[-L, 0.42], [L, 0.42], [L, 0.84], [L - 0.15, 1.02], [1.25, 1.1], [-L + 0.05, 1.12], [-L, 0.9]], 1.92);
  const glass = sideExtrude([[1.22, 1.08], [0.68, 1.68], [-2.2, 1.7], [-2.3, 1.1]], 1.72, 0.04);
  const roof = box(1.62, 0.07, 2.9, 0, 1.73, -0.75);
  const trim = mergeGeometries([box(1.94, 0.2, 0.14, 0, 0.48, L + 0.03), box(1.94, 0.2, 0.14, 0, 0.48, -L - 0.03), box(1.96, 0.14, 3.2, 0, 0.48, 0)]);
  return {
    len: L, paint: mergeGeometries([body, roof]), glass, trim, tire: wheels([-0.86, 0.86], [1.5, -1.5], 0.4, 0.28),
    head: mergeGeometries([box(0.44, 0.12, 0.05, -0.64, 0.92, L - 0.02), box(0.44, 0.12, 0.05, 0.64, 0.92, L - 0.02)]),
    tail: mergeGeometries([box(0.3, 0.32, 0.05, -0.78, 1.02, -L + 0.01), box(0.3, 0.32, 0.05, 0.78, 1.02, -L + 0.01)])
  };
}

function van() {
  const L = 3.0;
  const body = sideExtrude([[-L, 0.38], [L, 0.38], [L, 0.9], [L - 0.2, 1.15], [2.0, 2.3], [-L, 2.35]], 2.0);
  const glass = mergeGeometries([
    sideExtrude([[2.55, 1.2], [2.05, 2.05], [1.4, 2.08], [1.4, 1.22]], 2.04, 0.02),
    box(2.04, 0.5, 2.6, 0, 1.75, -0.4)
  ]);
  const trim = mergeGeometries([box(2.02, 0.22, 0.14, 0, 0.45, L + 0.03), box(2.02, 0.22, 0.14, 0, 0.45, -L - 0.03)]);
  return {
    len: L, paint: body, glass, trim, tire: wheels([-0.9, 0.9], [2.0, -2.0], 0.38, 0.28),
    head: mergeGeometries([box(0.4, 0.14, 0.05, -0.7, 0.95, L - 0.02), box(0.4, 0.14, 0.05, 0.7, 0.95, L - 0.02)]),
    tail: mergeGeometries([box(0.22, 0.4, 0.05, -0.86, 1.0, -L + 0.01), box(0.22, 0.4, 0.05, 0.86, 1.0, -L + 0.01)])
  };
}

function bus() {
  const L = 5.9;
  const body = sideExtrude([[-L, 0.42], [L, 0.42], [L, 2.95], [L - 0.25, 3.15], [-L + 0.15, 3.15], [-L, 2.95]], 2.55, 0.1);
  const glass = mergeGeometries([box(2.6, 0.95, 10.6, 0, 2.15, -0.35), box(2.3, 1.6, 0.06, 0, 2.0, L + 0.05)]);
  const trim = mergeGeometries([box(2.58, 0.3, 11.9, 0, 0.6, 0)]);
  return {
    len: L, paint: body, glass, trim, tire: wheels([-1.05, 1.05], [3.9, -3.2, -4.4], 0.5, 0.32),
    head: mergeGeometries([box(0.5, 0.16, 0.05, -0.9, 0.85, L + 0.02), box(0.5, 0.16, 0.05, 0.9, 0.85, L + 0.02)]),
    tail: mergeGeometries([box(0.3, 0.5, 0.05, -1.05, 1.1, -L - 0.01), box(0.3, 0.5, 0.05, 1.05, 1.1, -L - 0.01)])
  };
}

// a light streak that is brightest at the car and fades to nothing (vertex colours on an additive material)
function fadeTrail(dir) {
  const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 6), p = g.attributes.position, c = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { const t = Math.pow(Math.max(0, 0.5 + dir * p.getZ(i)), 1.7); c.set([1, 1, 1, t * 0.75], i * 4); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 4));
  return g;
}

export function buildTraffic(scene, count, mats) {
  // count = { sedan, suv, van, bus }
  const kinds = { sedan: sedan(), suv: suv(), van: van(), bus: bus() };
  const fleets = {};
  const paintMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.55 });
  Object.entries(kinds).forEach(([k, g]) => {
    const n = count[k] || 0;
    if (!n) return;
    const parts = [
      new THREE.InstancedMesh(g.paint, paintMat, n),
      new THREE.InstancedMesh(g.glass, mats.glass, n),
      new THREE.InstancedMesh(g.trim, mats.trim, n),
      new THREE.InstancedMesh(g.tire, mats.tire, n),
      new THREE.InstancedMesh(g.head, mats.head, n),
      new THREE.InstancedMesh(g.tail, mats.tail, n)
    ];
    // light streaks (night): baked offsets so one matrix per vehicle drives everything
    const tailTrail = fadeTrail(1);
    tailTrail.scale(k === "bus" ? 1.9 : 0.5, 0.06, 8.0);
    tailTrail.translate(0, 0.75, -g.len - 4.0);
    const headTrail = fadeTrail(-1);
    headTrail.scale(k === "bus" ? 2.0 : 0.38, 0.05, 4.2);
    headTrail.translate(0, 0.55, g.len + 2.6);
    parts.push(new THREE.InstancedMesh(tailTrail, mats.tailTrail, n), new THREE.InstancedMesh(headTrail, mats.headTrail, n));
    parts.forEach((p, i) => {
      p.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      p.frustumCulled = false;
      p.castShadow = i < 4 && k !== "bus" ? false : false;
      p.receiveShadow = false;
      scene.add(p);
    });
    const palette = k === "bus" ? [0xf4f4f2, 0xe9e2d2, 0x9fb4c8] : k === "van" ? [0xf2f2f0, 0xd9d6cf, 0x9aa1aa, 0x2b3a52]
      : [0xf2f2f0, 0x111317, 0x9aa1aa, 0x2b3a52, 0x8f1d1d, 0xd9d6cf, 0x56606b, 0x1f4d3a, 0xe8dcc0, 0x3a3f46];
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      c.setHex(palette[Math.floor(Math.random() * palette.length)]);
      parts[0].setColorAt(i, c);
    }
    parts[0].instanceColor.needsUpdate = true;
    fleets[k] = { parts, n, used: 0, len: g.len };
  });
  return fleets;
}
