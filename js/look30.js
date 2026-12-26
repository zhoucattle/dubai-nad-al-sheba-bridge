// V30 · materials, light-line wash, night light schemes, pierced panels and planting for the 2.0 model.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const C41 = Math.cos((41 * Math.PI) / 180), S41 = Math.sin((41 * Math.PI) / 180);

// ---- night light schemes -------------------------------------------------------
// in* = deck lines (foot, rail, rim), out* = outer edge and soffit lines; W / E = either side of the arch, M = at the arch
export const LIGHT_SCHEMES = {
  dual:  { id: "dual", labelZh: "黄蓝双色", labelEn: "Blue + Gold", dot: "linear-gradient(90deg,#1fb4ff 48%,#ffa63a 52%)",
           inW: 0x4cc0ff, inE: 0xffb45c, inM: 0xffe3bd, outW: 0x08a0ff, outE: 0xff9a34, outM: 0x8fd0ff, step: 0xffb46a, stars: 0 },
  star:  { id: "star", labelZh: "星光色", labelEn: "Starlight", dot: "radial-gradient(circle at 35% 35%,#fff 0 14%,transparent 18%),radial-gradient(circle at 68% 62%,#cfe2ff 0 10%,transparent 14%),#27365f",
           inW: 0xffdcae, inE: 0xffdcae, inM: 0xffe6c4, outW: 0xa9d0ff, outE: 0xc4dcff, outM: 0xdbe8ff, step: 0xffd29a, stars: 1 },
  white: { id: "white", labelZh: "纯白色", labelEn: "Pure White", dot: "#f7f8ff",
           inW: 0xf4f5ff, inE: 0xf4f5ff, inM: 0xf8f8ff, outW: 0xe9f0ff, outE: 0xe9f0ff, outM: 0xf4f6ff, step: 0xfaf4ea, stars: 0 },
  blue:  { id: "blue", labelZh: "纯蓝色", labelEn: "Pure Blue", dot: "#1f74ff",
           inW: 0x2f86ff, inE: 0x2f86ff, inM: 0x4a98ff, outW: 0x0f62ff, outE: 0x0f62ff, outM: 0x2f7dff, step: 0x4d95ff, stars: 0 }
};
const TEX = {
  concrete: "./assets/textures/v30_concrete.jpg", brick: "./assets/textures/v30_brick.jpg", brickN: "./assets/textures/v30_brick_n.jpg",
  gravel: "./assets/textures/v30_gravel.jpg", gravelN: "./assets/textures/v30_gravel_n.jpg", timber: "./assets/textures/v30_timber.jpg",
  track: "./assets/textures/v30_track.jpg", trackN: "./assets/textures/v30_track_n.jpg", sand: "./assets/textures/v30_sand.jpg",
  grass: "./assets/textures/v30_grass.jpg", lattice: "./assets/textures/v30_lattice.png"
};
const KEYS = ["inW", "inE", "inM", "outW", "outE", "outM", "step"];

const OUTER = ["outer_W", "outer_E", "terrace", "soffit_W", "soffit_E"];
const LINES = [["foot_W", 1.0], ["foot_E", 1.0], ["rail_W", 0.35], ["rail_E", 0.35], ["arch_under", 0.8], ["rim", 0.55],
  ["outer_W", 2.0], ["outer_E", 2.0], ["terrace", 0.7], ["soffit_W", 0.8], ["soffit_E", 0.8], [null, 0]];

export class Look30 {
  constructor(app) {
    this.app = app;
    this.scheme = "dual";
    this.night = 0;
    this.near = []; this.far = [];
    this.cells = [];
    this.mats = {};
    const U = (this.U = { uLineTex: { value: null }, uLineN: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 } });
    const s = LIGHT_SCHEMES.dual;
    this.cur = {}; this.goal = {};
    KEYS.forEach((k) => { U["u_" + k] = { value: new THREE.Color(s[k]) }; this.goal[k] = new THREE.Color(s[k]); });
    this.uStars = { value: 0 }; this.starGoal = 0;
    this.ready = fetch("./assets/models/light_lines.json?v=89").then((r) => r.json()).then((d) => this.buildLineTable(d)).catch((e) => console.warn("light lines", e));
  }

  // station table: row 0 guide point, row 1 tangent, rows 2.. two lines each (offset, height, offset, height)
  buildLineTable(d) {
    const n = d.G.length, rows = 2 + LINES.length / 2, a = new Float32Array(n * rows * 4);
    for (let i = 0; i < n; i++) {
      a.set([...d.G[i], 0], i * 4);
      a.set([d.T[i][0], d.T[i][1], 0, 0], (n + i) * 4);
      LINES.forEach(([nm], k) => {
        const r = nm && d.lines[nm][i], o = ((2 + (k >> 1)) * n + i) * 4 + (k % 2) * 2;
        a[o] = r && r[2] ? r[0] : 999; a[o + 1] = r && r[2] ? r[1] : 999;
      });
    }
    const t = new THREE.DataTexture(a, n, rows, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    this.U.uLineTex.value = t; this.U.uLineN.value = n;
  }

  setScheme(id, instant = false) {
    const s = LIGHT_SCHEMES[id] || LIGHT_SCHEMES.dual;
    this.scheme = s.id;
    KEYS.forEach((k) => this.goal[k].set(s[k]));
    this.starGoal = s.stars;
    if (instant) { KEYS.forEach((k) => this.U["u_" + k].value.copy(this.goal[k])); }
    this.tintPools();
  }

  tintPools() {
    (this.app.lightPools || []).forEach((p) => {
      if (!p.side) return;
      const s = LIGHT_SCHEMES[this.scheme];
      p.mat.color.set(p.side === "W" ? s.outW : s.outE);
    });
  }

  // ---- shader pieces ------------------------------------------------------------
  schemeGLSL() {
    return `
uniform vec3 u_inW, u_inE, u_inM, u_outW, u_outE, u_outM, u_step;
vec3 schemeCol(vec3 wp, float outer) {
  float lx = wp.x * ${C41.toFixed(5)} + wp.z * ${S41.toFixed(5)};
  float t = smoothstep(-28.0, -4.0, lx), m = 1.0 - smoothstep(2.0, 15.0, abs(lx + 16.0));
  vec3 a = mix(mix(u_inW, u_inE, t), u_inM, m * 0.8), b = mix(mix(u_outW, u_outE, t), u_outM, m * 0.6);
  return mix(a, b, outer);
}`;
  }

  // wash from the light lines, computed per pixel in the cross-section plane of the bridge, plus baked sky openness
  addWash(mat, { gain = 1, twoSided = false, dots = 0, joints = 0, ao = 0.85, spill = 0, macro = 0 } = {}) {
    const U = this.U, prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\nvarying vec3 vW30; varying vec2 vSt30; varying vec2 vM30;")
        .replace("#include <fog_vertex>", "#include <fog_vertex>\nvW30 = (modelMatrix * vec4(transformed, 1.0)).xyz; vSt30 = vec2(uv1.x, 1.0 - uv1.y); vM30 = vec2(uv.x, 1.0 - uv.y);");
      const w = LINES.map((l) => l[1].toFixed(3));
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec3 vW30; varying vec2 vSt30; varying vec2 vM30;
uniform highp sampler2D uLineTex; uniform float uLineN; uniform float uGlow; uniform float uTime;
${this.schemeGLSL()}
vec4 lt(float x, int row) {
  float f = clamp(x, 0.0, uLineN - 1.001); int i = int(f);
  vec4 a = texelFetch(uLineTex, ivec2(i, row), 0), b = texelFetch(uLineTex, ivec2(i + 1, row), 0);
  vec4 m = mix(a, b, f - float(i));
  if (row > 1) { if (max(a.x, b.x) > 900.0) m.xy = vec2(999.0); if (max(a.z, b.z) > 900.0) m.zw = vec2(999.0); }
  return m;
}
float lineE(vec2 p, vec2 q, vec2 n) {
  vec2 d = q - p; float r2 = dot(d, d); if (r2 > 81.0) return 0.0;
  float r = sqrt(r2) + 1e-4, c = dot(d, n) / r, k = 1.0 - r2 / 81.0;
  ${twoSided ? "c = 0.35 + 0.65 * abs(c);" : "c = max(c, 0.0);"}
  return c * k * k / (r + 0.16);
}
vec3 washLight(vec3 nw) {
  if (uGlow < 0.001 || uLineN < 2.0) return vec3(0.0);
  vec3 b = vec3(vW30.x, -vW30.z, vW30.y), nb = vec3(nw.x, -nw.z, nw.y);
  ${spill ? `{ // soft pool of coloured light on the road and sand under the main span and beside the wings
    vec2 o = b.xy - vec2(-18.6, 16.4); float al = dot(o, vec2(-0.829, 0.559)), ac = dot(o, vec2(0.559, 0.829));
    float k = exp(-ac * ac / 190.0) * smoothstep(-74.0, -30.0, al) * (1.0 - smoothstep(30.0, 66.0, al));
    vec2 q = b.xy - vec2(-78.0, 58.0); k += 1.1 * exp(-dot(q, q) / 900.0); q = b.xy - vec2(62.0, -30.0); k += 0.35 * exp(-dot(q, q) / 1500.0);
    return schemeCol(vW30, 1.0) * k * uGlow * (1.0 - 0.55 * min(u_outW.r, u_outW.b)) * max(nb.z, 0.0);
  }` : ""}
  float s = vSt30.x; vec3 g = lt(s, 0).xyz; vec2 t = normalize(lt(s, 1).xy);
  for (int k = 0; k < 2; k++) { s += clamp(dot(b.xy - g.xy, t), -6.0, 6.0); g = lt(s, 0).xyz; t = normalize(lt(s, 1).xy); }
  vec2 side = vec2(-t.y, t.x), p = vec2(dot(b.xy - g.xy, side), b.z - g.z), n = vec2(dot(nb.xy, side), nb.z);
  if (abs(p.x) > 40.0) return vec3(0.0);
  vec4 a0 = lt(s, 2), a1 = lt(s, 3), a2 = lt(s, 4), a3 = lt(s, 5), a4 = lt(s, 6), a5 = lt(s, 7);
  float ei = lineE(p, a0.xy, n) * ${w[0]} + lineE(p, a0.zw, n) * ${w[1]} + lineE(p, a1.xy, n) * ${w[2]} + lineE(p, a1.zw, n) * ${w[3]} + lineE(p, a2.xy, n) * ${w[4]} + lineE(p, a2.zw, n) * ${w[5]};
  float eo = lineE(p, a3.xy, n) * ${w[6]} + lineE(p, a3.zw, n) * ${w[7]} + lineE(p, a4.xy, n) * ${w[8]} + lineE(p, a4.zw, n) * ${w[9]} + lineE(p, a5.xy, n) * ${w[10]};
  float ends = smoothstep(0.0, 4.0, s) * (1.0 - smoothstep(uLineN - 5.0, uLineN - 1.0, s));
  return (schemeCol(vW30, 0.0) * ei + schemeCol(vW30, 1.0) * eo) * uGlow * ends;
}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
${dots ? `{
  // round perforations, staggered; their size drifts slowly along the panel, and they average out far away
  vec2 q = vM30 / vec2(0.082, 0.071); q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 c = fract(q) - 0.5; vec2 id = floor(q);
  float big = 0.5 + 0.5 * sin(id.x * 0.21 + 2.1 * sin(id.y * 0.33 + id.x * 0.045));
  float rad = mix(0.08, 0.33, big * big), aa = clamp(fwidth(vM30.x + vM30.y) / 0.071, 0.02, 1.0);
  float hole = (1.0 - smoothstep(rad - aa * 0.6, rad + aa * 0.6, length(c)));
  hole = mix(hole, 3.14159 * rad * rad, smoothstep(0.5, 1.0, aa));
  diffuseColor.rgb *= 1.0 - ${dots.toFixed(2)} * hole;
}` : ""}
${joints ? `{
  float j = abs(fract(vM30.x / ${joints.toFixed(2)}) - 0.5) * ${joints.toFixed(2)}, fw = max(fwidth(vM30.x), 1e-4);
  float line = 1.0 - smoothstep(0.008, 0.008 + fw * 1.2, ${joints.toFixed(2)} * 0.5 - j);
  diffuseColor.rgb *= 1.0 - 0.45 * line * min(1.0, 0.02 / fw) * step(abs(normalize(cross(dFdx(vW30), dFdy(vW30))).y), 0.6);
}` : ""}`)
        .replace("#include <emissivemap_fragment>", `${macro ? `{ // large-scale variation; the small tile fades to its mean with distance
  vec2 q = vW30.xz; float n1 = sin(q.x * 0.031 + 2.0 * sin(q.y * 0.017)) * sin(q.y * 0.027 + 1.7 * sin(q.x * 0.013)), n2 = sin(q.x * 0.0061 + 1.3) * sin(q.y * 0.0073 + 0.7);
  float far30 = smoothstep(0.02, 0.35, fwidth(q.x) + fwidth(q.y)); float lum = dot(diffuseColor.rgb, vec3(0.333)), ml = dot(diffuse, vec3(0.333)) * 0.55;
  diffuseColor.rgb *= mix(1.0, ml / max(lum, 0.02), far30 * 0.8);
  diffuseColor.rgb *= 1.0 + 0.10 * n1 + 0.10 * n2; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.86, 0.66), smoothstep(-0.1, 0.7, n1 * 0.6 + n2) * ${macro.toFixed(2)});
}` : ""}
#include <emissivemap_fragment>
totalEmissiveRadiance += ${spill ? `vec3(${spill.toFixed(3)}) * (0.75 + 0.25 * clamp(dot(diffuseColor.rgb, vec3(0.333)) / max(dot(diffuse, vec3(0.333)), 1e-3), 0.0, 2.0))` : "diffuseColor.rgb"} * washLight(inverseTransformDirection(normal, viewMatrix)) * ${gain.toFixed(3)};`)
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>
${ao ? `{ float ao30 = mix(1.0, clamp(vSt30.y * 1.15, 0.0, 1.0), ${ao.toFixed(2)}); reflectedLight.indirectDiffuse *= ao30; reflectedLight.indirectSpecular *= ao30 * ao30; }` : ""}`);
    };
    const pk = mat.customProgramCacheKey.bind(mat), key = `|w30-${gain}-${twoSided}-${dots}-${joints}-${ao}-${spill}-${macro}`;
    const base = Object.prototype.hasOwnProperty.call(mat, "customProgramCacheKey") ? pk : () => "";
    mat.customProgramCacheKey = () => base() + key;
    mat.needsUpdate = true;
  }

  ledMaterial(src, role) {
    const m = src.clone(), U = this.U, inten = { value: 0 };
    m.color.set(0x000000); m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 1; m.roughness = 1; m.metalness = 0;
    m.side = THREE.FrontSide;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uLedI = inten;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW30;")
        .replace("#include <fog_vertex>", "#include <fog_vertex>\nvW30 = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vW30; uniform float uLedI;${this.schemeGLSL()}`)
        .replace("#include <emissivemap_fragment>", `vec3 led30 = ${role === "step" ? "u_step" : `schemeCol(vW30, ${role === "outer" ? "1.0" : "0.0"})`};
totalEmissiveRadiance = mix(led30, vec3(max(led30.r, max(led30.g, led30.b))), 0.12) * uLedI;`);
    };
    m.customProgramCacheKey = () => "led30-" + role;
    m.userData.inten = inten; m.userData.role = role;
    return m;
  }

  // ---- bind one mesh of the new model; returns true when it was handled --------------
  bind(obj, tex, groups) {
    const mn = obj.material?.name || "";
    if (!mn.startsWith("M30_")) return false;
    const key = mn.slice(4), name = obj.name;
    if (key === "LED" || key === "LEDStep") {
      const role = key === "LEDStep" ? "step" : OUTER.some((n) => name === "LED_" + n) ? "outer" : "inner";
      obj.material = this.mats["led_" + role] || (this.mats["led_" + role] = this.ledMaterial(obj.material, role));
      obj.castShadow = obj.receiveShadow = false;
      return true;
    }
    if (key === "Lattice") {
      const far = /Far/.test(name);
      obj.material = this.mats[far ? "latFar" : "latNear"] || (this.mats[far ? "latFar" : "latNear"] = this.latticeMaterial(obj.material, tex, far, groups));
      obj.geometry.computeBoundingSphere();
      const e = { o: obj, c: obj.geometry.boundingSphere.center.clone(), id: name.replace(/Near|Far/, "") };
      (far ? this.far : this.near).push(e);
      if (far) obj.visible = false;
      if (!far) obj.receiveShadow = false; // the layers shade each other in the shader; the coarse sun map would only blur that
      return true;
    }
    let m = this.mats[key];
    if (!m) { m = this.mats[key] = obj.material; m = this.setup(key, m, tex, groups) || m; }
    obj.material = m;
    if (["Asphalt", "LocalRoad", "Paving", "Sand", "Lawn", "RoadMark", "Mark", "Cycle", "Brick", "Gravel", "Glass", "Mesh", "Interior"].includes(key)) obj.castShadow = false;
    if (key === "Glass" || key === "Mesh") { obj.renderOrder = 3; obj.receiveShadow = false; }
    return true;
  }

  latticeMaterial(src, tex, far, groups) {
    const m = src.clone();
    m.color.set(0xf1ede4); m.roughness = 0.5; m.metalness = 0.05; m.side = far ? THREE.DoubleSide : THREE.FrontSide;
    if (far) {
      m.alphaMap = tex(TEX.lattice, 1, false); m.alphaTest = 0.3; m.alphaToCoverage = true;
      const T = 10.6;
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_fragment>",
          `{ vec2 q = vec2(vM30.x / ${T}, (0.7 - vM30.y) / ${T}); diffuseColor.a *= clamp(texture2D(alphaMap, q).g, 0.0, 1.0); }`);
      };
      m.customProgramCacheKey = () => "latfar";
    }
    this.addWash(m, { gain: 1.25, twoSided: true, ao: false });
    // V30 double skin: two pierced layers 0.25 m apart. The flag in uv1.y is 1 on the outside faces and 0 inside the cavity.
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    if (!far) m.flatShading = true;
    const lat = tex(TEX.lattice, 1, false);
    m.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      sh.uniforms.uLat = { value: lat };
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uLat; float cav30 = 0.0;")
        .replace("#include <color_fragment>", `#include <color_fragment>
{ ${far ? `{ vec3 fn = normalize(cross(dFdx(vW30), dFdy(vW30))); vec3 toG = texelFetch(uLineTex, ivec2(int(clamp(vSt30.x, 0.0, uLineN - 1.0)), 0), 0).xyz; toG = vec3(toG.x, vW30.y, -toG.y) - vW30;
  bool fromDeck = dot(cameraPosition - vW30, fn) * dot(toG, fn) > 0.0; bool inner = vM30.y > 50.0; cav30 = inner == fromDeck ? 0.0 : 1.0;
  diffuseColor.rgb *= mix(0.9, 0.5, cav30); }` : `vec2 ux = dFdx(vM30), uy = dFdy(vM30); float au = abs(ux.x * uy.y - ux.y * uy.x), aw = length(cross(dFdx(vW30), dFdy(vW30)));
  cav30 = clamp(1.0 - vSt30.y, 0.0, 1.0);
  diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(0.15, 0.6, au / max(aw, 1e-9))) * mix(1.0, 0.62, cav30);`} }`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
${`#if NUM_DIR_LIGHTS > 0
if (cav30 > 0.01) { // sunlight reaches this face only through the holes of the other layer
  vec3 Lw = inverseTransformDirection(directionalLights[0].direction, viewMatrix), nw = inverseTransformDirection(normal, viewMatrix);
  float nl = max(dot(nw, Lw), 0.06); vec3 d = (Lw / nl - nw) * 0.20; // where the ray crosses the other layer, in this face's plane
  vec3 px = dFdx(vW30), py = dFdy(vW30); float a = dot(px, px), b2 = dot(px, py), c = dot(py, py), e = dot(d, px), f = dot(d, py), det = max(a * c - b2 * b2, 1e-12);
  vec2 duv = dFdx(vM30) * (e * c - f * b2) / det + dFdy(vM30) * (f * a - e * b2) / det;
  vec2 q = vM30 + clamp(duv, vec2(-3.0), vec2(3.0)) + vec2(3.1, 1.9) * (vM30.y > 50.0 ? 1.0 : -1.0);
  float solid = texture2D(uLat, vec2(q.x / 10.6, (0.7 - q.y) / 10.6)).g;
  reflectedLight.directDiffuse *= mix(1.0, 1.0 - 0.92 * smoothstep(0.3, 0.7, solid), cav30);
}
#endif
reflectedLight.indirectDiffuse *= mix(1.0, 0.5, cav30); reflectedLight.indirectSpecular *= 1.0 - 0.8 * cav30;`}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * schemeCol(vW30, 0.0) * cav30 * uGlow * 1.6;`);
    };
    m.customProgramCacheKey = () => key + (far ? "|lat2far" : "|lat2near");
    groups.canopyWest.push(m);
    return m;
  }

  setup(key, m, tex, G) {
    const map = (t, sx, n, ns = 0.6) => {
      m.map = tex(TEX[t], sx, true);
      if (n) { m.normalMap = tex(TEX[n], sx, false); m.normalScale = new THREE.Vector2(ns, ns); }
    };
    m.metalness = 0; m.envMapIntensity = 0.55;
    const deck = (g) => g.push(m);
    switch (key) {
      case "Shell": m.color.set(0xf2f0eb); m.roughness = 0.42; map("concrete", 4); this.addWash(m, { gain: 1.0, ao: 0.5 }); G.shell.push(m); break;
      case "Concrete": m.color.set(0xe9e6df); m.roughness = 0.62; map("concrete", 4); this.addWash(m, { gain: 1.0, joints: 3, ao: 0.45 }); G.shell.push(m); break;
      case "Perf": m.color.set(0xefece5); m.roughness = 0.5; this.addWash(m, { gain: 1.0, dots: 0.82, joints: 2.3 }); G.shell.push(m); break;
      case "Wall": m.color.set(0xeae7e0); m.roughness = 0.6; map("concrete", 4); this.addWash(m, { gain: 1.0, joints: 3, ao: 0.4 }); G.shell.push(m); break;
      case "Steel": m.color.set(0xd9dde2); m.metalness = 0.75; m.roughness = 0.32; this.addWash(m, { gain: 0.9 }); G.steel.push(m); break;
      case "Cycle": m.color.set(0x5164e6); m.roughness = 0.82; map("track", 2, "trackN", 0.35); this.addWash(m, { gain: 1.5 }); deck(G.cycle); break;
      case "Brick": m.color.set(0xffffff); m.roughness = 0.85; map("brick", 1.6, "brickN", 0.8); this.addWash(m, { gain: 1.2 }); deck(G.sidewalk); break;
      case "Gravel": m.color.set(0xffffff); m.roughness = 0.92; map("gravel", 1.5, "gravelN", 0.6); this.addWash(m, { gain: 1.1 }); deck(G.sidewalk); break;
      case "Terrazzo": m.color.set(0xf3ece0); m.roughness = 0.8; map("gravel", 1.1, "gravelN", 0.3); this.addWash(m, { gain: 1.1 }); deck(G.sidewalk); break;
      case "Timber": m.color.set(0xffffff); m.roughness = 0.62; map("timber", 2.24); this.addWash(m, { gain: 1.2 }); deck(G.timber); break;
      case "Stair": m.color.set(0x9a958c); m.roughness = 0.8; map("concrete", 4); this.addWash(m, { gain: 1.1 }); deck(G.timber); break;
      case "Mark": m.color.set(0xf4f3ee); m.roughness = 0.7; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; this.addWash(m, { gain: 1.1, ao: false }); deck(G.sidewalk); break;
      case "RoadMark": m.color.set(0xcfcdc6); m.roughness = 0.8; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; G.highway.push(m); break;
      case "Asphalt": m.color.set(0x37383c); m.roughness = 0.8; map("track", 5); this.addWash(m, { gain: 1.0, ao: false, spill: 0.12 }); G.highway.push(m); break;
      case "LocalRoad": m.color.set(0x3f4044); m.roughness = 0.85; map("track", 5); this.addWash(m, { gain: 0.9 }); G.highway.push(m); break;
      case "Paving": m.color.set(0x9b958b); m.roughness = 0.88; map("concrete", 5); this.addWash(m, { gain: 1.0, spill: 0.15 }); G.ground.push(m); break;
      case "Sand": m.color.set(0xa9a6a2); m.roughness = 0.98; map("sand", 9); this.addWash(m, { gain: 1.0, spill: 0.15, macro: 0.55, ao: 0.25 }); G.ground.push(m); break;
      case "Lawn": m.color.set(0xb7ad8a); m.roughness = 0.95; map("grass", 5); this.addWash(m, { gain: 0.8 }); G.parkGrass.push(m); break;
      case "Planting": m.color.set(0x9c9a8c); m.roughness = 0.98; map("sand", 7); this.addWash(m, { gain: 0.8, macro: 0.9 }); G.parkGrass.push(m); break;
      case "Glass": m.color.set(0x9fb6bd); m.roughness = 0.06; m.metalness = 0.35; m.transparent = true; m.opacity = 0.16; m.side = THREE.DoubleSide; m.depthWrite = false; m.envMapIntensity = 1.2; break;
      case "Interior": this.interior = m = this.mats[key] = roomMaterial(this.U); return m;
      case "Mesh": m.color.set(0xc9ced2); m.metalness = 0.6; m.roughness = 0.4; m.transparent = true; m.opacity = 0.32; m.side = THREE.DoubleSide; m.depthWrite = false; break;
      case "BikeFrame": m.color.set(0xc08a2e); m.metalness = 0.75; m.roughness = 0.35; break;
      case "Dark": m.color.set(0x17181a); m.roughness = 0.6; m.metalness = 0.2; break;
    }
    m.side = m.side || THREE.FrontSide;
    if (!m.transparent && !["Sand", "Asphalt", "LocalRoad", "RoadMark", "Paving"].includes(key)) m.side = THREE.DoubleSide;
    m.needsUpdate = true;
  }

  applyMood(id) {
    const night = id === "night", dusk = id === "sunset";
    this.night = night ? 1 : dusk ? 0.4 : 0;
    this.U.uGlow.value = night ? 1.5 : dusk ? 0.12 : 0;
    const I = { inner: night ? 1.45 : dusk ? 1.0 : 0, outer: night ? 2.1 : dusk ? 0.95 : 0, step: night ? 1.3 : dusk ? 0.7 : 0 };
    for (const r of ["inner", "outer", "step"]) if (this.mats["led_" + r]) this.mats["led_" + r].userData.inten.value = I[r] || 0;
    // by day the unlit lines are pale diffusers, not black strips
    for (const r of ["inner", "outer", "step"]) if (this.mats["led_" + r]) this.mats["led_" + r].color.set(night || dusk ? 0x000000 : 0xe9e6de);
    if (this.interior) this.interior.uniforms.uI.value = night ? 1.15 : dusk ? 0.95 : id === "maquette" ? 0.6 : id === "noon" ? 0.5 : 0.7;
    (this.plantMats || []).forEach((m) => { const w = id === "maquette"; if (m.vertexColors === w) { m.vertexColors = !w; m.needsUpdate = true; } m.color.setScalar(night ? 0.3 : 1); if (w) m.color.set(0xd3dad2); else m.color.multiply(m.userData.base); });
    if (this.starPts) this.starPts.visible = night;
    this.isNight = night;
  }

  // ---- starlight scheme: small twinkling points on the lattice, shell, arch and the DXBIKE lawn -----
  buildStars(list, scene) {
    const n = list.length, p = new Float32Array(n * 3), a = new Float32Array(n * 3);
    list.forEach((s, i) => { p.set([s[0], s[1], s[2]], i * 3); a.set([s[3], (i * 0.618034) % 1, s[4]], i * 3); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("aS", new THREE.BufferAttribute(a, 3));
    this.starPx = { value: 800 };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: this.U.uTime, uK: this.uStars, uPx: this.starPx },
      vertexShader: `attribute vec3 aS; uniform float uT, uK, uPx; varying float vA; varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  float tw = 0.62 + 0.38 * sin(uT * (0.7 + aS.y * 1.3) + aS.y * 40.0);
  float px = aS.x * 0.30 * uPx / -mv.z, mn = 2.6 + aS.x * 1.5;
  gl_PointSize = clamp(max(px, mn), 0.0, 11.0) * step(0.004, uK);
  vA = uK * tw * mix(1.0, clamp(px / mn + 0.35, 0.0, 1.0), 0.7) * (0.55 + 0.5 * aS.x);
  vC = mix(vec3(0.55, 0.74, 1.0), vec3(0.95, 0.96, 1.0), fract(aS.y * 7.3) * 0.75);
}`,
      fragmentShader: `varying float vA; varying vec3 vC;
void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); float a = exp(-r * r * 9.0) + 0.35 * exp(-r * r * 2.6) * (1.0 - r);
  float cr = max(0.0, 1.0 - abs(q.x) * 14.0) + max(0.0, 1.0 - abs(q.y) * 14.0); a += cr * 0.16 * (1.0 - r); if (r > 1.0) discard;
  gl_FragColor = vec4(vC * a * vA * 1.1, 1.0); }`
    });
    this.starPts = new THREE.Points(g, m);
    this.starPts.frustumCulled = false; this.starPts.renderOrder = 5; this.starPts.visible = !!this.isNight;
    scene.add(this.starPts);
  }

  // ---- planting: agaves, grasses, desert shrubs and round trees, instanced in 45 m cells with a light far version ----
  buildPlants(d, scene) {
    const mk = (c, rough = 0.9) => { const m = new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: rough, side: THREE.DoubleSide }); m.userData.base = new THREE.Color(c); return m; };
    const leaf = mk(0xffffff), tree = mk(0xffffff, 0.95);
    this.plantMats = [leaf, tree];
    const near = [agaveGeo(), grassGeo(), shrubGeo()], far = [blobGeo(0x4a5c36, 0.8), blobGeo(0x776d3e, 0.8), blobGeo(0x46532c, 0.72)];
    const cells = new Map(), C = 45;
    d.plants.forEach((L, k) => L.forEach((p) => {
      const id = Math.floor(p[0] / C) + "," + Math.floor(p[2] / C);
      if (!cells.has(id)) cells.set(id, [[], [], []]);
      cells.get(id)[k].push(p);
    }));
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), col = new THREE.Color();
    const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
    for (const lists of cells.values()) {
      const c = new THREE.Vector3(); let n = 0;
      lists.forEach((L) => L.forEach((p) => { c.x += p[0]; c.y += p[1]; c.z += p[2]; n++; })); c.multiplyScalar(1 / n);
      const cell = { c, near: [], far: [] };
      lists.forEach((L, k) => {
        if (!L.length) return;
        for (const [arr, g] of [[cell.near, near[k]], [cell.far, far[k]]]) {
          const im = new THREE.InstancedMesh(g, leaf, L.length);
          L.forEach((p, i) => {
            const h = hash(p[0], p[2]), h2 = hash(p[2], p[0]);
            q.setFromAxisAngle(Y, h * 6.283); const s = p[3] * (0.85 + 0.35 * h2); sc.set(s, s * (0.85 + 0.3 * h), s);
            im.setMatrixAt(i, M.compose(new THREE.Vector3(p[0], p[1] - 0.03, p[2]), q, sc));
            im.setColorAt(i, col.setRGB(0.82 + 0.3 * h, 0.84 + 0.24 * h2, 0.74 + 0.28 * h));
          });
          im.castShadow = arr === cell.near; im.receiveShadow = true; im.visible = false;
          im.computeBoundingSphere(); im.matrixAutoUpdate = false; scene.add(im); arr.push(im);
        }
      });
      this.cells.push(cell);
    }
    const tg = treeGeo(), T = new THREE.InstancedMesh(tg, tree, d.trees.length);
    d.trees.forEach((t, i) => {
      const h = hash(t[0], t[2]), H = t[3], R = t[4];
      q.setFromAxisAngle(Y, h * 6.283); sc.set(R, H, R * (0.92 + 0.16 * h));
      T.setMatrixAt(i, M.compose(new THREE.Vector3(t[0], t[1], t[2]), q, sc)); T.setColorAt(i, col.setRGB(0.85 + 0.25 * h, 0.9 + 0.2 * h, 0.8 + 0.2 * h));
    });
    T.castShadow = true; T.receiveShadow = true; T.frustumCulled = false; T.matrixAutoUpdate = false; scene.add(T);
    this.applyMood(this.app.currentMoodId);
  }

  update(dt, t, camera, heightPx) {
    this.U.uTime.value = t;
    const k = 1 - Math.exp(-dt * 4.5);
    KEYS.forEach((n) => this.U["u_" + n].value.lerp(this.goal[n], k));
    this.uStars.value += (this.starGoal - this.uStars.value) * k;
    if (this.starPx) this.starPx.value = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    // real pierced panels near the camera, the averaged sheet further out (with hysteresis so nothing flips back and forth)
    const px = heightPx / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)), lim = Math.min(260, Math.max(90, px * 0.13));
    for (let i = 0; i < this.near.length; i++) {
      const n = this.near[i]; n.mate ||= this.far.find((f) => f.id === n.id);
      const d = n.c.distanceTo(camera.position), on = n.o.visible ? d < lim * 1.06 : d < lim * 0.94;
      n.o.visible = on; if (n.mate) n.mate.o.visible = !on;
    }
    for (const c of this.cells) {
      const d = c.c.distanceTo(camera.position), near = c.on ? d < 88 : d < 78;
      c.on = near; const f = !near && d < 620;
      c.near.forEach((m) => (m.visible = near)); c.far.forEach((m) => (m.visible = f));
    }
  }
}

// ---- small procedural geometries -------------------------------------------------
function paint(g, fn) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(col, p.getX(i), p.getY(i), p.getZ(i)); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv");
  return g;
}
let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// a blade: strip bending outwards from the root, `n` segments, coloured dark at the root and pale at the tip
function blades(count, { len, w, lean, droop, n = 3, root, tip, keel = 0 }) {
  const pos = [], nor = [], col = [], idx = [], a = new THREE.Color(root), b = new THREE.Color(tip), c = new THREE.Color();
  for (let k = 0; k < count; k++) {
    const an = k * 2.39996 + R() * 0.4, f = (k + 0.5) / count, L = len * (0.7 + 0.45 * R()), le = lean[0] + (lean[1] - lean[0]) * f, ca = Math.cos(an), sa = Math.sin(an), base = pos.length / 3, tone = 0.8 + 0.35 * R();
    let r = 0.03, y = 0, th = le;
    for (let i = 0; i <= n; i++) {
      const t = i / n, ww = w * (keel ? Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75)) : 1 - t * 0.92);
      for (const s of [-1, 1]) { pos.push(ca * r - sa * ww * s, y, sa * r + ca * ww * s); nor.push(-ca * Math.cos(th) * 0.5, 0.8, -sa * Math.cos(th) * 0.5); c.lerpColors(a, b, t).multiplyScalar(tone * (0.55 + 0.45 * t)); col.push(c.r, c.g, c.b); }
      r += Math.sin(th) * L / n; y += Math.cos(th) * L / n; th += droop / n;
      if (i < n) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
const agaveGeo = () => blades(20, { len: 0.95, w: 0.075, lean: [0.12, 1.2], droop: 0.25, n: 3, root: 0x33452a, tip: 0x7f9068, keel: 1 });
const grassGeo = () => blades(26, { len: 0.95, w: 0.016, lean: [0.05, 0.75], droop: 0.85, n: 3, root: 0x4f4c28, tip: 0xb8a067 });
function shrubGeo() { // a dome of small leaves on short stems
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
  for (let k = 0; k < 95; k++) {
    const u = R(), an = R() * 6.283, el = Math.acos(1 - u * 0.98), rr = 0.36 + 0.16 * R(), d = new THREE.Vector3(Math.sin(el) * Math.cos(an), Math.cos(el) * 0.92, Math.sin(el) * Math.sin(an)), p = d.clone().multiplyScalar(rr); p.y += 0.06;
    const t = new THREE.Vector3(R() - 0.5, R() * 0.9, R() - 0.5).normalize(), b = new THREE.Vector3().crossVectors(d, t).normalize(), L = 0.1 + 0.09 * R(), W = 0.032 + 0.02 * R(), o = pos.length / 3, tone = (0.5 + 0.6 * (p.y / 0.55)) * (0.75 + 0.45 * R());
    const q = d.clone().multiplyScalar(0.6).add(t).normalize();
    for (const [s, l] of [[-1, 0], [1, 0], [0, 1]]) { pos.push(p.x + b.x * W * s + q.x * L * l, Math.max(0, p.y + b.y * W * s + q.y * L * l), p.z + b.z * W * s + q.z * L * l); nor.push(d.x, d.y * 0.7 + 0.4, d.z); c.set(R() < 0.3 ? 0x767b4d : 0x46562e).multiplyScalar(tone); col.push(c.r, c.g, c.b); }
    idx.push(o, o + 1, o + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return mergeGeometries([g, blobGeo(0x3d4a26, 0.62)]);
}
function blobGeo(c, k) {
  let g = new THREE.IcosahedronGeometry(0.5 * k, 1); g.scale(1, 0.85, 1); g.translate(0, 0.33 * k, 0);
  const C = new THREE.Color(c); paint(g, (o, x, y, z) => o.copy(C).multiplyScalar(0.55 + 0.75 * Math.max(0, y) / 0.6));
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  return g;
}
function treeGeo() { // unit tree: height 1, crown radius 1
  const parts = [];
  for (const [x, y, z, r, d] of [[0, 0.63, 0, 0.92, 2], [0.42, 0.5, 0.2, 0.55, 1], [-0.36, 0.52, -0.32, 0.56, 1], [-0.1, 0.76, 0.3, 0.5, 1]]) {
    const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), n = 1 + 0.09 * Math.sin(a * 9 + b * 5) * Math.sin(c * 8 - b * 6) + 0.05 * Math.sin(a * 21 + c * 17);
      p.setXYZ(i, x + a * r * n, y + b * r * 0.36 * n, z + c * r * n);
    }
    g.computeVertexNormals();
    const N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i) - x, (p.getY(i) - y) * 2.6, p.getZ(i) - z).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    paint(g, (o, a, b, c) => { const n = 0.5 + 0.5 * Math.sin(a * 31 + c * 27) * Math.sin(b * 60 + a * 13); o.set(0x3a4822).multiplyScalar((0.45 + 0.85 * Math.max(0, (b - 0.3) / 0.65)) * (0.75 + 0.4 * n)); });
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  const t = new THREE.CylinderGeometry(0.045, 0.075, 0.42, 7); t.translate(0, 0.2, 0); paint(t, (o) => o.set(0x5c4632)); parts.push(t.toNonIndexed());
  return mergeGeometries(parts);
}
// a real-looking room behind the glass without extra geometry: each pixel follows the view ray into a 7 m deep room
function roomMaterial(U) {
  const t = interiorTexture(); t.repeat.set(1, 1);
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uMap: { value: t }, uI: { value: 1 } },
    vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform sampler2D uMap; uniform float uI;
void main() {
  vec3 V = normalize(vW - cameraPosition), n = normalize(cross(dFdx(vW), dFdy(vW))); n.y = 0.0; n = normalize(n); if (dot(n, V) > 0.0) n = -n;
  vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), n));
  vec2 c = vW.xz - vec2(40.0, 82.0); float u = atan(c.y, c.x) * 25.0; // metres along the curved front
  T *= sign(dot(T.xz, vec2(-c.y, c.x)) + 1e-5);
  vec3 d = vec3(dot(V, T), V.y, max(-dot(V, n), 0.02));
  const float F = 0.15, H = 4.6, D = 7.0; float y = vW.y;
  float tb = D / d.z, tf = d.y < 0.0 ? (F - y) / d.y : 1e4, tc = d.y > 0.0 ? max(H - y, 0.0) / d.y : 1e4, t = min(tb, min(max(tf, 0.0), tc));
  float x = u + d.x * t, yy = y + d.y * t, z = d.z * t; vec3 col;
  if (t == tb) { // timber back wall with shelves
    col = texture2D(uMap, vec2(x / 16.0, (yy - F) / (H - F))).rgb * (0.55 + 0.5 * exp(-(H - yy) * 0.7));
  } else if (t == tc) { // slatted timber ceiling with light lines
    float sl = smoothstep(0.35, 0.45, abs(fract(x / 0.32) - 0.5)); col = mix(vec3(0.52, 0.31, 0.15), vec3(0.16, 0.08, 0.04), sl);
    float L = abs(fract(z / 2.3) - 0.5) * 2.3; col += vec3(1.0, 0.78, 0.5) * (1.6 * (1.0 - smoothstep(0.03, 0.09, L)) + 0.35 * exp(-L * 3.0));
  } else { // pale floor with soft reflections, counters
    col = vec3(0.50, 0.36, 0.23) * (0.6 + 0.4 * exp(-abs(z - 3.0) * 0.5)); }
  // freestanding columns / counters at 3.2 m depth
  float t2 = 3.2 / d.z; if (t2 < t) { float x2 = u + d.x * t2, y2 = y + d.y * t2, k = abs(fract(x2 / 7.4) - 0.5) * 7.4;
    if (k < 1.35 && y2 < 1.2) col = mix(vec3(0.60, 0.38, 0.20), vec3(0.95, 0.80, 0.58), step(1.08, y2)) * (0.75 + 0.25 * y2);
    float k2 = abs(fract(x2 / 7.4 + 0.5) - 0.5) * 7.4; if (k2 < 0.13) col = vec3(0.78, 0.66, 0.50); }
  col *= 1.0 - 0.45 * smoothstep(0.0, D, z) * 0.6; float sc = dot(col, vec3(0.33));
  gl_FragColor = vec4(col * col * 1.9 * uI, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
  });
  m.color = new THREE.Color(0xffffff); // the page's colour bookkeeping expects one
  return m;
}
function interiorTexture() { // warm timber-lined room with shelves, seen through the DXBIKE glass
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffdca4"); gr.addColorStop(0.5, "#d9924a"); gr.addColorStop(1, "#7a4520"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1024; i += 8) { g.fillStyle = `rgba(60,28,8,${0.05 + 0.12 * R()})`; g.fillRect(i, 0, 3 + 4 * R(), 256); }
  for (let i = 0; i < 9; i++) { const x = 20 + i * 113 + R() * 20, w = 60 + R() * 30; g.fillStyle = "rgba(70,34,12,.55)"; g.fillRect(x, 70, w, 120); g.fillStyle = "rgba(255,214,150,.75)"; for (let r = 0; r < 4; r++) g.fillRect(x + 3, 74 + r * 30, w - 6, 5); for (let r = 0; r < 16; r++) { g.fillStyle = ["#e9d3ab", "#a8532f", "#3e5a63", "#d9b25f"][(R() * 4) | 0]; g.fillRect(x + 5 + R() * (w - 16), 84 + ((R() * 4) | 0) * 30, 5 + R() * 8, 13); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 16, 1 / 4); t.colorSpace = THREE.SRGBColorSpace; return t;
}
