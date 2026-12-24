import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { makePedestrian, makeCyclist, makeParkedBike } from "./people.js?v=88";
import { ARCH_PIVOT, CAMERA_PRESETS, MOOD_PRESETS, MATERIAL_THEMES } from "./data.js?v=88";
import { BridgeUI } from "./ui.js?v=88";
import { buildTraffic } from "./vehicles.js?v=88";
import { DubaiAmbientAudio } from "./audio.js?v=88";
import { AdaptiveResolution, PeopleLOD, rigDue, freeze } from "./perf.js?v=88";

const C41 = Math.cos((41 * Math.PI) / 180);
const S41 = Math.sin((41 * Math.PI) / 180);
function rotLocalVec(lx, ly, lz) {
  return new THREE.Vector3(lx * C41 + ly * S41, lz, lx * S41 - ly * C41);
}


// ---- polyline lane paths (real E44 alignment) ----
const _tmpDir = new THREE.Vector3();
function makeLanePath(pts) {
  const P = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  return { P, cum, len: cum[cum.length - 1] };
}
function samplePath(path, s, out, outDir) {
  const { P, cum } = path;
  s = Math.max(0, Math.min(path.len, s));
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (cum[m] <= s) lo = m; else hi = m;
  }
  const t = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
  out.lerpVectors(P[lo], P[hi], t);
  if (outDir) outDir.subVectors(P[hi], P[lo]).normalize();
  return out;
}

class SundialBridgeApp {
  constructor() {
    this.container = document.getElementById("canvas-container");
    this.autoRotate = true;
    this.currentMoodId = "night";
    this.currentMaterialId = "uhpc";

    this.clock = new THREE.Clock();
    this.flyAnim = null;
    this.audio = new DubaiAmbientAudio();

    this.groups = {
      shell: [],
      canopyWest: [],
      canopyEast: [],
      steel: [],
      cycle: [],
      sidewalk: [],
      timber: [],
      ledCyan: [],
      ledGold: [],
      ledArch: [],
      interior: [],
      skyline: [],
      villas: [],
      canalGlow: [],
      canalWater: [],
      parkGrass: [],
      foliage: [],
      highway: [],
      ground: [],
      heroRoad: [],
      streetLamps: [],
      pathLights: [],
      cityLinks: [],
      ledLines: []
    };
    this.originalMatProps = new Map();

    this.trafficAgents = [];
    this.cyclistAgents = [];
    this.walkerAgents = [];
    this.trafficMeshes = [];
    this.washLights = [];
    this.people = new PeopleLOD();
    this.frame = 0;

    this.initScene();
    this.initSkyAndStars();
    this.initLights();
    this.initPostProcessing();
    this.initControls();

    this.ui = new BridgeUI(this);
    this.initAutoMusicUnlock();
    this.loadAssets();
    this.bindResize();
    this.animate();
  }

  initAutoMusicUnlock() {
    const btnBgm = document.getElementById("btn-bgm");
    const toast = document.getElementById("bgm-toast");

    // ?mute keeps the page silent (review / testing); the music button still works
    if (new URLSearchParams(location.search).has("mute")) return;
    // Attempt immediate autoplay if browser permits; otherwise arm seamless first-gesture unlock
    this.audio.start().then((started) => {
      if (started) {
        if (btnBgm) btnBgm.classList.add("active");
      } else {
        if (toast) setTimeout(() => toast.classList.add("show"), 1300);
        const unlock = async () => {
          window.removeEventListener("pointerdown", unlock);
          window.removeEventListener("keydown", unlock);
          if (toast) toast.classList.remove("show");
          // Only start if user didn't click the explicit BGM button (which handles its own toggle)
          const ok = await this.audio.start();
          if (ok && btnBgm) btnBgm.classList.add("active");
        };
        window.addEventListener("pointerdown", unlock, { once: true });
        window.addEventListener("keydown", unlock, { once: true });
      }
    });
  }

  initScene() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isMobile = w <= 768;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(MOOD_PRESETS.night.fogColor, MOOD_PRESETS.night.fogDensity);

    // Near plane 2.0m for rock-solid depth buffer precision across 4km 1:1 Dubai GIS region
    this.camera = new THREE.PerspectiveCamera(44, w / h, 2.0, 14000);
    const p0 = CAMERA_PRESETS[0];
    this.camera.position.set(...p0.pos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance"
    });
    this.renderer.setSize(w, h);
    this.adaptive = new AdaptiveResolution(this);
    this.renderer.setPixelRatio(this.adaptive.ratio);
    // V27: after a lost GPU context the baked environment and canvas textures are gone (dark bridge, no sun): reload once
    this.renderer.domElement.addEventListener("webglcontextrestored", () => {
      const last = Number(sessionStorage.getItem("ctxReload") || 0);
      if (Date.now() - last < 60000) return;
      sessionStorage.setItem("ctxReload", String(Date.now()));
      location.reload();
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = MOOD_PRESETS.night.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // V28: refreshed on a schedule in animate()

    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = MOOD_PRESETS.night.envIntensity;
    pmrem.dispose();
  }

  initSkyAndStars() {
    const mood = MOOD_PRESETS.night;
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(mood.skyTop) },
      uMidColor: { value: new THREE.Color(mood.skyMid) },
      uHorizonColor: { value: new THREE.Color(mood.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...mood.sunPos).normalize() },
      uSunGlow: { value: 0.14 },
      uDiscDir: { value: new THREE.Vector3(0, 0.05, -1) },
      uDisc: { value: 0.0 },
      uCityGlow: { value: 1.0 }
    };

    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform float uSunGlow;
        uniform float uCityGlow;
        uniform vec3 uDiscDir;
        uniform float uDisc;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
          col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
          float northArc = smoothstep(0.25, -0.85, dir.z);
          float lowBand = exp(-h * 22.0);
          col += vec3(0.95, 0.56, 0.24) * northArc * lowBand * uCityGlow * 0.26;
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += vec3(1.0, 0.68, 0.35) * pow(sunDot, 26.0) * uSunGlow;
          col += vec3(1.0, 0.85, 0.65) * pow(sunDot, 200.0) * uSunGlow * 0.5;
          // V22: small, soft sun disc (sunset / dawn), framed inside the arch from the drive view
          float ang = acos(clamp(dot(dir, normalize(uDiscDir)), -1.0, 1.0));
          float disc = 1.0 - smoothstep(0.0085, 0.0115, ang);
          col = mix(col, vec3(1.0, 0.84, 0.6) * 1.18, disc * uDisc);
          col += vec3(1.0, 0.6, 0.3) * exp(-ang * 55.0) * 0.32 * uDisc;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(8500, 32, 24), skyMat);
    this.scene.add(this.skyDome);

    const starCount = 750;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 5200;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 120;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xdbe8ff,
      size: 11.0,
      transparent: true,
      opacity: mood.starOpacity,
      depthWrite: false
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);
  }

  initLights() {
    const mood = MOOD_PRESETS.night;
    this.hemiLight = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(mood.sunColor, mood.sunIntensity);
    this.sunLight.position.set(...mood.sunPos);
    this.sunLight.castShadow = true;
    const isMobile = window.innerWidth <= 768;
    const sRes = isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(sRes, sRes);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 950;
    this.sunLight.shadow.camera.left = -240;
    this.sunLight.shadow.camera.right = 240;
    this.sunLight.shadow.camera.top = 240;
    this.sunLight.shadow.camera.bottom = -240;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Half-Cyan (West) / Half-Gold (East) Blue-Hour Colored PointLight Bounce Washes (matching image71/72)
    // V27: the two gold washes were removed, they burnt white patches into the gold lattice; the LED lines carry the light
    const addWash = (lx, ly, lz, color, baseIntensity, distance) => {
      const pt = new THREE.PointLight(color, baseIntensity, distance, 1.45);
      pt.position.copy(rotLocalVec(lx, ly, lz));
      this.scene.add(pt);
      this.washLights.push({ light: pt, base: baseIntensity });
    };
    addWash(88, -37, 7.5, 0xffc890, 70, 40);     // warm lamp glow over the DXBIKE lawn, out of reach of the lattice
    // V19: coloured spill from under the main span onto the E44, cyan west of the arch, amber east
    // V19: coloured light spilling onto the ground is drawn as soft additive pools (point lights
    // made hard specular hot spots on the glossy asphalt)
    const poolTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const g = c.getContext("2d"); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.55)");
      gr.addColorStop(0.7, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    this.lightPools = [];
    const addPool = (lx, ly, y, w, h, color, op) => {
      const m = new THREE.MeshBasicMaterial({ map: poolTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: false });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = -(41 * Math.PI) / 180;
      p.position.copy(rotLocalVec(lx, ly, y));
      p.renderOrder = 2;
      this.scene.add(p);
      this.lightPools.push({ mat: m, base: op });
    };
    addPool(-84, 10, -0.1, 80, 50, 0x0a7dff, 0.55);   // under the west prow
    addPool(-32, -2, -0.15, 50, 34, 0x0a86ff, 0.6);  // under the west half of the span
    addPool(2, 2, -0.15, 56, 34, 0xff7a12, 0.6);     // under the east half of the span
    addPool(88, -37, 0.72, 50, 44, 0xffb878, 0.2);     // DXBIKE lawn
    addPool(62, -6, 0.3, 70, 40, 0xff7a12, 0.25);     // east wing over the park edge
  }

  initPostProcessing() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // V20: multisampled render target. Without it the composer drops the canvas MSAA, so the thin
    // light lines (sub-pixel at distance) shimmer and flash as the camera moves in the drive view.
    const pr = this.renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(Math.floor(w * pr), Math.floor(h * pr), { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      MOOD_PRESETS.night.bloomStrength,
      0.32,
      MOOD_PRESETS.night.bloomThreshold
    );
    this.bloomPass.highPassUniforms.smoothWidth.value = 0.15; // V29: glow fades in gradually, no on / off blinking at the threshold
    // V28: the glow is computed at a fixed size, so it looks the same whatever resolution the scene is drawn at
    // V29: the glow source is averaged over its whole footprint (16 taps). With a single tap per glow pixel, thin lines
    // fell between the samples and the glow broke into evenly spaced dashes that crawled as the camera moved.
    const hp = this.bloomPass.materialHighPassFilter;
    hp.uniforms.uFoot = { value: new THREE.Vector2(1 / 1000, 1 / 600) };
    hp.fragmentShader = `
      uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform float smoothWidth; uniform vec2 uFoot; varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0);
        for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
          vec3 c = texture2D(tDiffuse, vUv + (vec2(float(x), float(y)) - 1.5) * 0.3 * uFoot).rgb;
          sum += c * smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, dot(c, vec3(0.299, 0.587, 0.114)));
        }
        gl_FragColor = vec4(sum / 16.0, 1.0);
      }`;
    hp.needsUpdate = true;
    const bloomSize = this.bloomPass.setSize.bind(this.bloomPass);
    this.bloomPass.setSize = () => {
      const a = this.adaptive, H = Math.min(window.innerHeight * 2, a.ratio < 1.1 ? 1000 : 1400);
      bloomSize(Math.round((H * window.innerWidth) / window.innerHeight), Math.round(H));
      hp.uniforms.uFoot.value.set((2 * window.innerHeight) / (H * window.innerWidth), 2 / H);
    };
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS[0].target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.8;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 3200;
    this.controls.maxPolarAngle = Math.PI * 0.484;
    // pivot is locked on the arch: no panning away from it
    this.controls.enablePan = false;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };

    this.controls.addEventListener("start", () => {
      this.flyAnim = null;
      this.stopFollow();
      this.controls.autoRotate = false; // pause while the user drags
    });
    this.controls.addEventListener("end", () => {
      clearTimeout(this._resumeRot);
      this._resumeRot = setTimeout(() => {
        if (this.autoRotate && !this.follow) this.controls.autoRotate = true;
      }, 2500);
    });
  }

  setAutoRotate(enabled, silent = false) {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
    const btn = document.getElementById("btn-orbit");
    if (btn) btn.classList.toggle("active", enabled);
    if (enabled && !silent) {
      this.stopFollow();
      // always spin around the arch
      this.recentreOnArch();
    }
  }

  // Soft warm pools of streetlight on the carriageway, one per 58 m pole pitch, never blown out
  makeRoadPoolTexture() {
    if (this._roadPool) return this._roadPool;
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0.0, "rgb(52,52,52)");
    grd.addColorStop(0.5, "rgb(255,255,255)");
    grd.addColorStop(1.0, "rgb(52,52,52)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 24 / 58);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    this._roadPool = t;
    return t;
  }

  // Re-aim the orbit pivot at the arch, keeping the current viewing distance.
  recentreOnArch() {
    const pivot = new THREE.Vector3(...ARCH_PIVOT);
    if (this.controls.target.distanceTo(pivot) < 0.5) return;
    const dir = this.camera.position.clone().sub(this.controls.target);
    let dist = THREE.MathUtils.clamp(dir.length(), 60, 2400);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(0.6, 0, 1);
    dir.normalize();
    const h = Math.max(this.camera.position.y, 26);
    const pos = pivot.clone().addScaledVector(dir, dist * 0.92);
    pos.y = h;
    this.flyTo(pos.toArray(), ARCH_PIVOT);
  }

  flyTo(posArr, targetArr) {
    this.stopFollow();
    this.flyAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...targetArr),
      t: 0,
      duration: 1.15
    };
  }

  loadAssets() {
    const texLoader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const loadTex = (url, isColor = true) => {
      const tex = texLoader.load(url);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.flipY = false;
      tex.anisotropy = maxAniso;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const textures = {
      mashAlpha: loadTex("./assets/textures/mashrabiya_alpha.png", false),
      mashColor: loadTex("./assets/textures/mashrabiya_color.png", true),
      mashNormal: loadTex("./assets/textures/mashrabiya_normal.png", false),
      cycleColor: loadTex("./assets/textures/cycle_asphalt_color.jpg", true),
      cycleRough: loadTex("./assets/textures/cycle_asphalt_roughness.jpg", false),
      sideColor: loadTex("./assets/textures/sidewalk_color.jpg", true),
      sideRough: loadTex("./assets/textures/sidewalk_roughness.jpg", false),
      timberColor: loadTex("./assets/textures/timber_color.jpg", true),
      timberRough: loadTex("./assets/textures/timber_roughness.jpg", false),
      highwayColor: loadTex("./assets/textures/highway_color.jpg", true),
      highwayRough: loadTex("./assets/textures/highway_roughness.jpg", false),
      cityWin: loadTex("./assets/textures/city_windows_emissive.png", true),
      cityDay: loadTex("./assets/textures/city_facade_day.jpg", true),
      villaWin: loadTex("./assets/textures/villa_windows_emissive.png", true),
      parkFoliage: loadTex("./assets/textures/park_foliage_color.jpg", true)
    };

    const bar = document.getElementById("loader-bar");
    const status = document.getElementById("loader-status");

    fetch("./assets/models/bridge_paths.json?v=88")
      .then((r) => r.json())
      .then((paths) => this.initDynamicAgents(paths))
      .catch((err) => console.warn("Paths load warning:", err));

    const gltfLoader = new GLTFLoader();
    const onModel = (gltf) => {
        bar.style.width = "100%";
        const root = gltf.scene;
        this.bindModelMaterials(root, textures);
        this.scene.add(root);
        freeze(root);
        try { this.initStepSitters(root); } catch (e) { console.warn("step sitters", e); }
        try { this.widenDistantBands(root); } catch (e) { console.warn("band widen", e); }
        this.applyMood(this.currentMoodId);
        this.applyMaterialTheme(this.currentMaterialId);

        setTimeout(() => {
          document.getElementById("loader-overlay").classList.add("hidden");
        }, 320);
      };
    const packed = document.getElementById("offline-model"); // single-file offline edition: the model is inside the page
    if (packed) {
      setTimeout(() => {
        const b = atob(packed.textContent.trim()), n = b.length, u = new Uint8Array(n);
        for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i);
        packed.remove();
        gltfLoader.parse(u.buffer, "", onModel, (err) => { console.error("GLB Load Error:", err); status.textContent = "模型加载失败，请换用最新版 Chrome 或 Edge 打开"; });
      }, 60);
      return;
    }
    gltfLoader.load(
      "./assets/models/sundial_bridge.glb?v=88",
      onModel,
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 90) + 8);
          bar.style.width = pct + "%";
        }
      },
      (err) => {
        console.error("GLB Load Error:", err);
        status.textContent = "模型加载失败，请通过本地 HTTP 服务打开网页 (preview_local.bat)";
      }
    );
  }

  applyTriplanar(mat, scale) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.triScale = { value: scale };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTriPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvTriNrm = normalize(mat3(modelMatrix) * objectNormal);");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
uniform float triScale;
varying vec3 vTriPos;
varying vec3 vTriNrm;
vec4 triSample(sampler2D t) {
  vec3 w = pow(abs(normalize(vTriNrm)), vec3(4.0));
  w /= (w.x + w.y + w.z);
  return texture2D(t, vTriPos.zy * triScale) * w.x + texture2D(t, vTriPos.xz * triScale) * w.y + texture2D(t, vTriPos.xy * triScale) * w.z;
}`)
        .replace("#include <map_fragment>", "diffuseColor *= triSample(map);")
        .replace("#include <alphamap_fragment>", "diffuseColor.a *= triSample(alphaMap).g;");
    };
    mat.customProgramCacheKey = () => "triplanar" + scale;
    mat.needsUpdate = true;
  }

  // V23c: the east panel's bottom edge is scalloped, which read as broken. Below a smooth line (the upper
  // envelope of that edge, baked in east_rim.json) the panel is drawn as a solid white parapet, like the
  // hull rim that hides the west panel's bottom.
  applyEastRim(mat) {
    const U = { uRimTex: { value: null }, uRimBox: { value: new THREE.Vector4(0, 0, 1, 0) }, uRimN: { value: new THREE.Vector2(1, 1) },
      uRimCol: { value: new THREE.Color(0x9d9c98) }, uRimMR: { value: new THREE.Vector2(0.08, 0.26) } };
    this.eastRimU = U;
    fetch("./assets/models/east_rim.json?v=88").then((r) => r.json()).then((g) => {
      const t = new THREE.DataTexture(new Float32Array(g.z), g.nx, g.ny, THREE.RedFormat, THREE.FloatType);
      t.needsUpdate = true;
      U.uRimTex.value = t;
      U.uRimBox.value.set(g.x0, g.y0, g.cell, 1);
      U.uRimN.value.set(g.nx, g.ny);
    }).catch(() => {});
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, U);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
uniform sampler2D uRimTex; uniform vec4 uRimBox; uniform vec2 uRimN; uniform vec3 uRimCol; uniform vec2 uRimMR;
float rimZ(vec2 b) {
  vec2 g = (b - uRimBox.xy) / uRimBox.z;
  vec2 i0 = clamp(floor(g), vec2(0.0), uRimN - 2.0);
  vec2 f = clamp(g - i0, 0.0, 1.0);
  float a = texelFetch(uRimTex, ivec2(i0), 0).r, c = texelFetch(uRimTex, ivec2(i0) + ivec2(1, 0), 0).r;
  float d = texelFetch(uRimTex, ivec2(i0) + ivec2(0, 1), 0).r, e = texelFetch(uRimTex, ivec2(i0) + ivec2(1, 1), 0).r;
  if (min(min(a, c), min(d, e)) < -900.0) return -999.0;
  return mix(mix(a, c, f.x), mix(d, e, f.x), f.y);
}`)
        .replace("#include <alphatest_fragment>", `float rimSolid = 0.0;
if (uRimBox.w > 0.5) {
  vec2 bxy = vec2(vTriPos.x, -vTriPos.z);
  if (vTriPos.y < rimZ(bxy)) rimSolid = 1.0;
}
if (rimSolid > 0.5) { diffuseColor = vec4(uRimCol, 1.0); }
#include <alphatest_fragment>`)
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nif (rimSolid > 0.5) metalnessFactor = uRimMR.x;")
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (rimSolid > 0.5) roughnessFactor = uRimMR.y;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (rimSolid > 0.5) totalEmissiveRadiance *= 0.0;");
    };
    const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => "";
    mat.customProgramCacheKey = () => pk() + "|eastrim";
  }

  // V19 · night side-lighting like the renderings: everything west of the arch reads cyan,
  // everything east reads amber, with a short cool-white band at the arch.
  // mode "add": shell/deck surfaces get a coloured glow added; mode "tint": emissive is recoloured.
  applySideGlow(mat, mode, k = 1.0) {
    if (!this.sideGlowU) {
      this.sideGlowU = {
        uSideK: { value: 0.0 },
        uSideCyan: { value: new THREE.Color(0x00a4ff) },
        uSideAmber: { value: new THREE.Color(0xff6a08) },
        uSideWhite: { value: new THREE.Color(0xcfe6ff) },
        uSideArch: { value: -16.0 },
        uSideMix: { value: 1.0 }
      };
    }
    if (mat.userData.sideGlow) return;
    mat.userData.sideGlow = mode;
    const U = this.sideGlowU;
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, U);
      if (!sh.vertexShader.includes("vSideW")) {
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vSideW;")
          .replace("#include <fog_vertex>", "#include <fog_vertex>\nvSideW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      }
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
varying vec3 vSideW;
uniform float uSideK; uniform vec3 uSideCyan; uniform vec3 uSideAmber; uniform vec3 uSideWhite; uniform float uSideArch; uniform float uSideMix;
vec3 sideColor() {
  float lx = vSideW.x * ${C41.toFixed(5)} + vSideW.z * ${S41.toFixed(5)};
  vec3 c = mix(uSideCyan, uSideAmber, smoothstep(uSideArch - 7.0, uSideArch + 7.0, lx));
  float w = 1.0 - smoothstep(3.0, 10.0, abs(lx - uSideArch));
  return mix(c, uSideWhite, w * 0.85);
}
float sideReach() {
  float lx = vSideW.x * ${C41.toFixed(5)} + vSideW.z * ${S41.toFixed(5)};
  float ly = vSideW.x * ${S41.toFixed(5)} - vSideW.z * ${C41.toFixed(5)};
  return (1.0 - smoothstep(115.0, 145.0, abs(lx - uSideArch))) * (1.0 - smoothstep(70.0, 110.0, abs(ly)));
}`)
        .replace("#include <emissivemap_fragment>", mode === "tint"
          ? "#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, totalEmissiveRadiance * sideColor() * 1.6, uSideMix);"
          : `#include <emissivemap_fragment>\ntotalEmissiveRadiance += sideColor() * uSideK * ${k.toFixed(3)} * smoothstep(3.0, 6.0, vSideW.y) * sideReach();`);
    };
    const pk = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => "";
    mat.customProgramCacheKey = () => pk() + "|side-" + mode + k;
    mat.needsUpdate = true;
  }

  // V27: every LED line is one long tube (radius in uv.x). Far away a 6-11 cm tube drops below one pixel and
  // breaks into dashes, so each tube is grown along its normals to stay at least ~1.6 px thick on screen, with
  // only a slight dimming. Up close it keeps its real size.
  widenDistantBands(root) {
    this.bandPix = { value: 0.001 };
    const done = new Set();
    root.traverse((o) => {
      if (!o.isMesh || !/LED_(Lines|Soffit)/.test(o.name) || done.has(o.material)) return;
      const m = o.material;
      done.add(m);
      const prev = m.onBeforeCompile;
      const U = this.bandPix;
      // V29: soft-edged light lines. The tube is never thinner than about 3 pixels and its edge fades over ~1.6 pixels,
      // so far away it is a smooth stroke instead of a staircase of bright pixels that the glow turned into flashing dashes.
      m.transparent = true;
      m.depthWrite = false;
      m.onBeforeCompile = (sh, r) => {
        if (prev) prev(sh, r);
        sh.uniforms.uBandPix = U;
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", `#include <common>
attribute vec2 aLed; attribute vec3 aTan;
uniform float uBandPix;
varying float vBandK; varying float vBandPx; varying vec3 vBandN; varying vec3 vBandV; varying vec3 vBandT;`)
          .replace("#include <begin_vertex>", `#include <begin_vertex>
float bandD, bandW;
{
  vec3 wpB = (modelMatrix * vec4(transformed, 1.0)).xyz;
  bandD = length(cameraPosition - wpB);
  bandW = max(aLed.x, bandD * uBandPix * 1.5);
  transformed += normal * (bandW - aLed.x);
  vBandK = pow(aLed.x / bandW, 0.17);
  vBandPx = bandW / (bandD * uBandPix);
  vBandN = mat3(modelMatrix) * normal; vBandT = mat3(modelMatrix) * aTan; vBandV = cameraPosition - wpB;
}`)
          .replace("#include <project_vertex>", `#include <project_vertex>
{ // the widened tube must not sink into the rail or kerb it sits on: test its depth a little nearer the viewer
  float pull = (bandW - aLed.x) * 1.5 + 0.5 * smoothstep(60.0, 220.0, bandD);
  vec4 q = projectionMatrix * vec4(mvPosition.xyz * (1.0 - min(0.2, pull / bandD)), 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
}`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vBandK; varying float vBandPx; varying vec3 vBandN; varying vec3 vBandV; varying vec3 vBandT;")
          .replace("#include <opaque_fragment>", `#include <opaque_fragment>
{
  vec3 bt = normalize(vBandT), bv = vBandV - bt * dot(vBandV, bt);
  float c = clamp(dot(normalize(vBandN - bt * dot(vBandN, bt)), normalize(bv)), 0.0, 1.0);
  float edge = (1.0 - sqrt(1.0 - c * c)) * vBandPx;
  gl_FragColor.rgb *= vBandK;
  gl_FragColor.a = smoothstep(0.0, 1.6, edge);
}`);
      };
      const pk = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => "";
      m.customProgramCacheKey = () => pk() + "|ledtube2";
      m.needsUpdate = true;
    });
    root.traverse((o) => {
      if (!o.isMesh || !done.has(o.material)) return;
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, ix = g.index;
      g.setAttribute("aLed", g.attributes.uv);
      // direction of the line at each vertex: the triangle edge joining two points with the same normal runs along the tube
      const T = new Float32Array(P.count * 3), e = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), n2 = new THREE.Vector3();
      for (let i = 0; i < ix.count; i += 3) {
        let best = -2, A = 0, B = 0;
        for (let k = 0; k < 3; k++) {
          const a = ix.getX(i + k), b = ix.getX(i + ((k + 1) % 3));
          const d = n.fromBufferAttribute(N, a).dot(n2.fromBufferAttribute(N, b));
          if (d > best) { best = d; A = a; B = b; }
        }
        e.fromBufferAttribute(P, B).sub(t.fromBufferAttribute(P, A)).normalize();
        for (const v of [A, B]) {
          const s = T[v * 3] * e.x + T[v * 3 + 1] * e.y + T[v * 3 + 2] * e.z < 0 ? -1 : 1;
          T[v * 3] += e.x * s; T[v * 3 + 1] += e.y * s; T[v * 3 + 2] += e.z * s;
        }
      }
      // one consistent sign along the whole tube, so interpolation between rings never cancels out
      const up = new THREE.Vector3(C41, 0, S41);
      for (let v = 0; v < P.count; v++) {
        t.fromArray(T, v * 3).normalize();
        if (t.lengthSq() < 0.5) t.copy(up);
        t.toArray(T, v * 3);
      }
      for (let i = 0; i < ix.count; i += 3) for (let k = 1; k < 3; k++) {
        const a = ix.getX(i), b = ix.getX(i + k);
        if (T[a * 3] * T[b * 3] + T[a * 3 + 1] * T[b * 3 + 1] + T[a * 3 + 2] * T[b * 3 + 2] < 0) { T[b * 3] *= -1; T[b * 3 + 1] *= -1; T[b * 3 + 2] *= -1; }
      }
      g.setAttribute("aTan", new THREE.BufferAttribute(T, 3));
    });
  }

  // V20: people sitting on the seating steps under the mashrabiya canopies, chatting in small groups
  initStepSitters(root) {
    let led = null;
    root.traverse((o) => { if (o.name === "V16_Step_Lights") led = o; });
    if (!led) return;
    root.updateMatrixWorld(true);
    const pos = led.geometry.attributes.position;
    const v = new THREE.Vector3();
    const levels = new Map(); // nosing height -> points
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(led.matrixWorld);
      const key = Math.round(v.y * 100);
      if (![872, 917, 962, 1007].includes(key)) continue;
      if (!levels.has(key)) levels.set(key, []);
      levels.get(key).push(v.clone());
    }
    const nearest = (arr, p) => {
      let best = null, bd = 1e9;
      for (const q of arr) { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; best = q; } }
      return [best, Math.sqrt(bd)];
    };
    const rc = new THREE.Raycaster();
    const keys = [872, 917, 962];
    this.stepSitters = [];
    const taken = [];
    // west steps sit under the west canopy; the east grandstand faces the park
    const zones = [
      { lx0: 66, lx1: 118, n: 6 } // V26: fewer people, the user found the bridge crowded
    ];
    for (const z of zones) {
      let tries = 0, placed = 0;
      while (placed < z.n && tries++ < 900) {
        const key = keys[Math.floor(Math.random() * keys.length)];
        const arr = levels.get(key); const up = levels.get(key + 45);
        if (!arr || !up) continue;
        const p = arr[Math.floor(Math.random() * arr.length)];
        const lx = p.x * C41 + p.z * S41;
        if (lx < z.lx0 || lx > z.lx1) continue;
        const [q, dq] = nearest(up, p);
        if (!q || dq < 0.25 || dq > 1.6) continue;
        const dir = new THREE.Vector3(q.x - p.x, 0, q.z - p.z).normalize(); // towards the higher step
        const seat = p.clone().addScaledVector(dir, 0.32);
        if (taken.some((t) => t.distanceTo(seat) < 0.75)) continue;
        rc.set(new THREE.Vector3(seat.x, p.y + 0.4, seat.z), new THREE.Vector3(0, -1, 0));
        rc.far = 0.8;
        const hit = rc.intersectObject(root, true).find((h) => !/LED/.test(h.object.material?.name || ""));
        if (!hit || hit.point.y < p.y - 0.05) continue;
        // a small group: 1-3 people side by side along the step
        const side = new THREE.Vector3(-dir.z, 0, dir.x);
        const g = Math.random() < 0.25 ? 1 : Math.random() < 0.6 ? 2 : 3;
        for (let j = 0; j < g && placed < z.n; j++) {
          const sp = new THREE.Vector3(seat.x, hit.point.y, seat.z).addScaledVector(side, (j - (g - 1) / 2) * 0.62);
          if (taken.some((t) => t.distanceTo(sp) < 0.55)) continue;
          taken.push(sp);
          const rig = makePedestrian({ arab: z.lx0 < 0 ? 0.6 : 0.45 });
          rig.group.position.copy(sp);
          rig.group.lookAt(sp.x - dir.x, sp.y, sp.z - dir.z); // face down the steps
          this.scene.add(rig.group); this.people.add(rig.group);
          const look = g === 1 ? 0 : j === 0 ? 1 : j === g - 1 ? -1 : (Math.random() < 0.5 ? -1 : 1);
          this.stepSitters.push({ rig, look, talk: g > 1 ? 0.6 + Math.random() * 0.4 : 0.15, seed: Math.random() * 10 });
          placed++;
        }
      }
    }
    this.stepSitters.forEach((st) => st.rig.sit(0, st.look, st.talk, st.seed));
  }

  bindModelMaterials(root, tex) {
    root.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      const name = obj.name || "";
      let mat = obj.material;
      const mName = mat?.name || "";
      const pName = obj.parent?.name || "";

      // V11: steady warm light sources get their own material (not the pulsing bridge LEDs)
      if (mName.includes("Mat_LED_Gold") && (/Streetlights_Lamps|Park_Bollards/.test(name + pName))) {
        mat = obj.material = mat.clone();
        const isLamp = /Streetlights_Lamps/.test(name + pName);
        mat.color.set(0xffe2b0);
        mat.emissive = new THREE.Color(isLamp ? 0xffc27a : 0xffb661);
        mat.emissiveIntensity = isLamp ? 2.2 : 1.6;
        (isLamp ? this.groups.streetLamps : this.groups.pathLights).push(mat);
        obj.castShadow = false;
        return;
      }

      // V16 warm step lights under every seating-step nosing
      if (mName.includes("Mat_LED_Step")) {
        mat.color.set(0xffe2b8);
        mat.emissive = new THREE.Color(0xffb46a);
        mat.emissiveIntensity = 1.6;
        mat.side = THREE.DoubleSide;
        this.groups.pathLights.push(mat);
        obj.castShadow = false;
        obj.receiveShadow = false;
        return;
      }

      if (mName.includes("Mat_Shell_White") || mName.includes("Mat_OBJ_Arch")) {
        this.groups.shell.push(mat);
        this.applySideGlow(mat, "add");
      } else if (mName.includes("Mat_Glass_Pavilion")) {
        mat.transparent = true;
        mat.opacity = 0.42;
        mat.roughness = 0.08;
        mat.metalness = 0.25;
        mat.side = THREE.DoubleSide;
        mat.needsUpdate = true;
      } else if (mName.includes("Mat_Canopy_West")) {
        // V16 mashrabiya on the curved aluminium end panels: world-space (triplanar) pattern, no UV seams
        mat.map = tex.mashColor;
        mat.alphaMap = tex.mashAlpha;
        mat.metalness = 0.55;
        mat.roughness = 0.38;
        this.applyTriplanar(mat, 1 / 3.3);
        mat.alphaTest = 0.42;
        mat.alphaToCoverage = true; // V21: soft MSAA edges on the perforations, no sparkle at distance
        mat.transparent = false;
        mat.side = THREE.DoubleSide;
        mat.emissive = new THREE.Color(0x1f86ff);
        mat.emissiveIntensity = 0.52;
        mat.needsUpdate = true;
        this.groups.canopyWest.push(mat);
      } else if (mName.includes("Mat_Canopy_East")) {
        // V16 mashrabiya on the curved aluminium end panels: world-space (triplanar) pattern, no UV seams
        mat.map = tex.mashColor;
        mat.alphaMap = tex.mashAlpha;
        mat.metalness = 0.55;
        mat.roughness = 0.38;
        this.applyTriplanar(mat, 1 / 3.3);
        mat.alphaTest = 0.42;
        mat.alphaToCoverage = true; // V21: soft MSAA edges on the perforations, no sparkle at distance
        mat.transparent = false;
        mat.side = THREE.DoubleSide;
        mat.emissive = new THREE.Color(0xff8420);
        mat.emissiveIntensity = 0.52;
        // V23f: the user wants mashrabiya all the way down to the straight line, so no solid rim band
        mat.needsUpdate = true;
        this.groups.canopyEast.push(mat);
      } else if (mName.includes("Mat_Brushed_Steel")) {
        this.groups.steel.push(mat);
      } else if (mName.includes("Mat_CycleTrack_Red")) {
        // Dubai RTA red cycle-track asphalt
        mat.color.set(0xa23a2a); mat.roughness = 0.88; mat.metalness = 0.0;
        mat.emissive = new THREE.Color(0xff9a5a); mat.emissiveIntensity = 0;
        this.groups.cityLinks.push(mat);
      } else if (mName.includes("Mat_Sidewalk_Paver")) {
        mat.color.set(0xcbbfa9); mat.roughness = 0.92; mat.metalness = 0.0;
        mat.emissive = new THREE.Color(0xffc98e); mat.emissiveIntensity = 0;
        this.groups.cityLinks.push(mat);
      } else if (mName.includes("Mat_Kerb_Concrete")) {
        mat.color.set(0xdedad2); mat.roughness = 0.85; mat.metalness = 0.0;
        this.applySideGlow(mat, "add", 1.8);
        this.groups.highway.push(mat);
      } else if (mName.includes("Mat_Cycle_Track")) {
        mat.map = tex.cycleColor;
        mat.roughnessMap = tex.cycleRough;
        mat.needsUpdate = true;
        this.groups.cycle.push(mat);
        this.applySideGlow(mat, "add", 1.35);
      } else if (mName.includes("Mat_Sidewalk_Amber")) {
        mat.map = tex.sideColor;
        mat.roughnessMap = tex.sideRough;
        mat.needsUpdate = true;
        this.groups.sidewalk.push(mat);
        this.applySideGlow(mat, "add", 2.8);
      } else if (mName.includes("Mat_Timber_Teak")) {
        mat.map = tex.timberColor;
        mat.roughnessMap = tex.timberRough;
        mat.needsUpdate = true;
        this.groups.timber.push(mat);
        this.applySideGlow(mat, "add", 2.2);
      } else if (/Mat_LED_Strip\d/.test(mName)) {
        // V12 linear light lines along the deck: cyan (west) -> white (arch) -> gold (east), steady
        const k = parseInt(mName.match(/Mat_LED_Strip(\d)/)[1], 10);
        // V16b: like the renderings, the west half reads clearly cyan and the east half gold, white only at the arch
        const LED_PAL = [0x12b8ff, 0x1fc8ff, 0x7fdcff, 0xeef4ff, 0xffc57a, 0xffa23c, 0xff8a1e];
        const c = new THREE.Color(LED_PAL[k]);
        mat.color.copy(c).multiplyScalar(0.6);
        mat.emissive = new THREE.Color(0xffffff);
        this.applySideGlow(mat, "tint");
        mat.emissiveIntensity = 2.6;
        mat.side = THREE.DoubleSide;
        // V20: the lines sit flush on the shell; pull them forward in depth so they never z-fight (flicker)
        mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
        obj.castShadow = false;
        obj.receiveShadow = false;
        this.groups.ledLines.push(mat);
      } else if (mName.includes("Mat_LED_Letter_White")) {
        // V21: white outline on the DXBIKE letters
        mat.color.set(0xffffff);
        mat.emissive = new THREE.Color(0xeef6ff);
        mat.emissiveIntensity = 1.7;
        mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
        obj.castShadow = false;
        obj.receiveShadow = false;
      } else if (mName.includes("Mat_LED_Cyan")) {
        mat.color.set(0x38e8ff);
        mat.emissive = new THREE.Color(0x24d4ff);
        mat.emissiveIntensity = 3.1;
        obj.castShadow = false;
        this.groups.ledCyan.push(mat);
      } else if (mName.includes("Mat_LED_Gold")) {
        mat.color.set(0xffbe4d);
        mat.emissive = new THREE.Color(0xff9e2c);
        mat.emissiveIntensity = 3.1;
        this.groups.ledGold.push(mat);
      } else if (mName.includes("Mat_LED_Arch")) {
        mat.color.set(0xe4f0ff);
        mat.emissive = new THREE.Color(0xcce4ff);
        mat.emissiveIntensity = 2.5;
        mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4;
        obj.castShadow = false;
        this.groups.ledArch.push(mat);
      } else if (mName.includes("Mat_Warm_Interior")) {
        mat.emissive = new THREE.Color(0xffb454);
        mat.emissiveIntensity = 2.6;
        this.groups.interior.push(mat);
      } else if (mName.includes("Mat_Highway_Hero")) {
        // streetlight pools every 58 m along the E44 (UV v = metres / 24)
        mat.emissiveMap = this.makeRoadPoolTexture();
        mat.emissive = new THREE.Color(0xffb36b);
        mat.emissiveIntensity = 0.0;
        this.groups.heroRoad.push(mat);
        mat.roughnessMap = tex.highwayRough;
        mat.roughness = 0.34;
        mat.metalness = 0.14;
        mat.needsUpdate = true;
        obj.castShadow = false;
        // own dim env map: the studio RoomEnvironment's light panels must not mirror on the asphalt
        mat.envMap = this.envRT.texture;
        mat.envMapIntensity = 0.12;
        this.groups.highway.push(mat);
      } else if (mName.includes("Mat_Highway_Asphalt") || mName.includes("Mat_Local_Road")) {
        if (mName.includes("Mat_Local_Road")) this.applySideGlow(mat, "add", 1.6);
        if (mName.includes("Mat_Highway_Asphalt")) {
          mat.map = tex.highwayColor;
          mat.roughnessMap = tex.highwayRough;
          mat.roughness = 0.36;
          mat.metalness = 0.14;
          mat.needsUpdate = true;
        }
        obj.castShadow = false;
        // own dim env map: the studio RoomEnvironment's light panels must not mirror on the asphalt
        mat.envMap = this.envRT.texture;
        mat.envMapIntensity = 0.12;
        this.groups.highway.push(mat);
      } else if (mName.includes("Mat_Road_Mark_") || mName.includes("Mat_Concrete_Barrier")) {
        obj.castShadow = false;
        if (mName.includes("Mat_Road_Mark_")) this.groups.highway.push(mat);
      } else if (mName.includes("Mat_Median_Sand")) {
        obj.castShadow = false;
        this.groups.ground.push(mat);
      } else if (mName.includes("Mat_Context_Highrise") || mName.includes("Mat_Context_Midrise") || mName.includes("Mat_Context_Burj")) {
        mat.emissive = new THREE.Color(0xffe8c8);
        mat.emissiveMap = tex.cityWin;
        mat.map = tex.cityDay;
        mat.color.set(0xffffff);
        mat.roughness = 0.32;
        mat.metalness = 0.35;
        mat.emissiveIntensity = mName.includes("Midrise") ? 0.95 : 1.35;
        mat.needsUpdate = true;
        obj.castShadow = false;
        this.groups.skyline.push(mat);
      } else if (mName.includes("Mat_Context_Villa")) {
        mat.emissive = new THREE.Color(0xffcf96); // warm residential light
        mat.emissiveMap = tex.villaWin;
        mat.emissiveIntensity = 1.05;
        mat.needsUpdate = true;
        obj.castShadow = false;
        this.groups.villas.push(mat);
      } else if (mName.includes("Mat_Canal_Glow")) {
        mat.emissive = new THREE.Color(0x28c8ff);
        mat.emissiveIntensity = 2.6;
        obj.castShadow = false;
        this.groups.canalGlow.push(mat);
      } else if (mName.includes("Mat_Canal_Water")) {
        mat.side = THREE.DoubleSide;
        obj.castShadow = false;
        this.groups.canalWater.push(mat);
      } else if (mName.includes("Mat_Foliage_")) {
        this.groups.foliage.push(mat);
      } else if (mName.includes("Mat_Park_Grass")) {
        mat.map = tex.parkFoliage || mat.map;
        this.groups.parkGrass.push(mat);
      } else if (mName.includes("Mat_Ground_Dark")) {
        obj.castShadow = false;
        this.groups.ground.push(mat);
      } else if (name.startsWith("Context_")) {
        obj.castShadow = false;
      }

      if (mat && !this.originalMatProps.has(mat)) {
        this.originalMatProps.set(mat, {
          color: mat.color.clone(),
          roughness: mat.roughness,
          metalness: mat.metalness,
          map: mat.map
        });
      }
    });
  }

  initDynamicAgents(paths) {
    this.paths = paths;
    const rnd = (a, b) => a + Math.random() * (b - a);

    // 1. Highway traffic on all 22 satellite-verified E44 lanes (V16: car-shaped instanced vehicles)
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c131b, roughness: 0.06, metalness: 0.6 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x16181b, roughness: 0.6, metalness: 0.2 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.9, metalness: 0.0 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d6, emissiveIntensity: 2.0 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff2030, emissiveIntensity: 2.0 });
    this.carLampMats = [headMat, tailMat];
    const headTrailMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const tailTrailMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    this.trafficMeshes.push(headTrailMat, tailTrailMat);

    const lanes = paths.highwayLanes || [];
    // V25: the drive-view camera rides lane 3 of each direction (see driveLane); keep that lane clear so no
    // faster vehicle drives through the camera
    const egoLane = new Set();
    [true, false].forEach((nb) => {
      const ids = lanes.map((l, i) => (l.isNorthbound === nb ? i : -1)).filter((i) => i >= 0);
      if (ids.length) egoLane.add(ids[Math.min(3, ids.length - 1)]);
    });
    const perLane = 16; // ~1 vehicle / 190 m per lane over the 3.1 km corridor
    const total = (lanes.length - egoLane.size) * perLane;
    const want = { sedan: Math.round(total * 0.6), suv: Math.round(total * 0.25), van: Math.round(total * 0.09) };
    want.bus = Math.max(0, total - want.sedan - want.suv - want.van);
    this.fleets = buildTraffic(this.scene, want, { glass: glassMat, trim: trimMat, tire: tireMat, head: headMat, tail: tailMat, tailTrail: tailTrailMat, headTrail: headTrailMat });
    const pool = [];
    Object.entries(want).forEach(([k, n]) => { for (let i = 0; i < n; i++) pool.push(k); });
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }

    this.highwayLanes = [];
    let q = 0;
    lanes.forEach((lane, li) => {
      // V9: each lane is a polyline that follows the E44 alignment (V25: the team's region model)
      const path = makeLanePath(lane.pts);
      const laneSpeed = rnd(22, 31);
      this.highwayLanes.push({ path, northbound: lane.isNorthbound, speed: laneSpeed });
      for (let i = 0; i < (egoLane.has(li) ? 0 : perLane); i++) {
        const kind = pool[q++] || "sedan";
        const fleet = this.fleets[kind];
        const idx = fleet.used++;
        const s0 = ((i + rnd(0.05, 0.6)) / perLane) * path.len;
        const sp = kind === "bus" ? Math.min(laneSpeed, 24) : laneSpeed;
        this.trafficAgents.push({ fleet, idx, path, s: s0, speed: sp * rnd(0.96, 1.04), pos: new THREE.Vector3() });
      }
    });

    // 2. Cyclists on the Z-shaped fast-current track (both directions)
    const buildCurve = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const curves = [
      { curve: buildCurve(paths.cyclePathEastbound), color: 0x38e8ff },
      { curve: buildCurve(paths.cyclePathWestbound), color: 0xffbe4d }
    ];
    this.cycleCurves = curves.map((c) => c.curve);
    // V9: articulated road cyclists (spoked wheels, IK legs on the cranks)
    curves.forEach(({ curve, color }) => {
      const n = 3; // V26: calmer still (was 4)
      for (let i = 0; i < n; i++) {
        const rig = makeCyclist(color);
        this.scene.add(rig.group); this.people.add(rig.group);
        this.cyclistAgents.push({ mesh: rig.group, rig, curve, u: (i + Math.random() * 0.4) / n, mps: rnd(5.5, 8.5), phase: Math.random() * 6 });
      }
    });

    // 3. Pedestrians on the main-span sidewalk + strollers on the DXBIKE ramp
    const makePerson = (arab = 0.3) => {
      const rig = makePedestrian({ arab });
      this.scene.add(rig.group); this.people.add(rig.group);
      rig.group.userData.rig = rig;
      return rig.group;
    };
    const df = paths.deckFrame;
    if (df) {
      const o = new THREE.Vector3(...df.origin);
      const ax = new THREE.Vector3(...df.axis).normalize();
      const lat = new THREE.Vector3(...df.lateral).normalize();
      for (let i = 0; i < 3; i++) { // V26: 3 deck walkers (was 6)
        const side = i % 2 === 0 ? df.nLeft + 0.75 : df.nLeft + 1.45;
        const dir = i % 3 === 0 ? -1 : 1;
        this.walkerAgents.push({
          mesh: makePerson(0.75), kind: "deck", o, ax, lat, n: side + rnd(-0.15, 0.15), y: df.deckY,
          t: rnd(-40, 3), tMin: -41, tMax: 3.5, dir, mps: rnd(0.9, 1.4), phase: Math.random() * 6
        });
      }
    }
    if (paths.branchRampPath && paths.branchRampPath.length > 3) {
      const rampCurve = buildCurve(paths.branchRampPath);
      for (let i = 0; i < 2; i++) {
        this.walkerAgents.push({ mesh: makePerson(), kind: "curve", curve: rampCurve, u: i / 2, dir: i % 2 === 0 ? 1 : -1, speed: rnd(0.008, 0.012), phase: Math.random() * 6 });
      }
    }

    // V9: city cycle track + sidewalk continuing from both ramps (traced from satellite imagery)
    Object.values(paths.cityLinks || {}).forEach((link) => {
      if (!link.track || link.track.length < 3) return;
      const tc = buildCurve(link.track);
      const wc = buildCurve(link.walk);
      for (let i = 0; i < 2; i++) {
        const rig = makeCyclist(0xffffff, Math.random() < 0.6 ? "city" : "road");
        this.scene.add(rig.group); this.people.add(rig.group);
        // two-way track: alternate directions, keep to the right-hand half
        this.cyclistAgents.push({ mesh: rig.group, rig, curve: tc, u: Math.random(), mps: rnd(4.5, 7.5) * (i % 2 ? -1 : 1), lane: i % 2 ? -0.75 : 0.75, phase: Math.random() * 6 });
      }
      for (let i = 0; i < 2; i++) {
        const len = wc.getLength();
        this.walkerAgents.push({ mesh: makePerson(), kind: "curve", curve: wc, u: Math.random(), dir: i % 2 ? -1 : 1, speed: rnd(1.0, 1.45) / len, mps: 1.2, phase: Math.random() * 6 });
      }
    });

    // 4. DXBIKE sunken court: people on the oval lawn + bikes parked along the curved glass facade
    const COURT_Y = 0.17, LC = new THREE.Vector2(40, 82), LRX = 10.5, LRZ = 19.5;
    const inLawn = () => {
      const r = Math.sqrt(Math.random()) * 0.92, t = Math.random() * Math.PI * 2;
      return new THREE.Vector3(LC.x + Math.cos(t) * LRX * r, COURT_Y, LC.y + Math.sin(t) * LRZ * r);
    };
    this.plazaAgents = [];
    // a few standing / chatting groups
    for (let g = 0; g < 2; g++) {
      const c = inLawn(), n = 2 + Math.floor(Math.random() * 2);
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + Math.random() * 0.4;
        const m = makePerson(0.5);
        m.position.set(c.x + Math.cos(ang) * 0.75, COURT_Y, c.z + Math.sin(ang) * 0.75);
        m.lookAt(c.x, COURT_Y, c.z);
        this.plazaAgents.push({ mesh: m, idle: Infinity, phase: Math.random() * 6 });
      }
    }
    // strollers that wander between points on the lawn and pause
    for (let i = 0; i < 4; i++) {
      const m = makePerson(0.5);
      m.position.copy(inLawn());
      this.plazaAgents.push({ mesh: m, target: inLawn(), mps: rnd(0.7, 1.15), idle: rnd(0, 4), phase: Math.random() * 6 });
    }
    // V26: no bikes along the curved glass facade any more (they blocked the DXBIKE entrance).
    // Instead the lawn gets small round stools around low round tables, in loose clusters, as instanced meshes.
    {
      const clusters = [];
      let tries = 0;
      while (clusters.length < 7 && tries++ < 400) {
        const t = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.78;
        const c = new THREE.Vector2(LC.x + Math.cos(t) * LRX * r, LC.y + Math.sin(t) * LRZ * r);
        if (clusters.some((q) => q.distanceTo(c) < 4.2)) continue;
        clusters.push(c);
      }
      const stoolGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.42, 20);
      stoolGeo.translate(0, 0.21, 0);
      const cushGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.035, 20);
      cushGeo.translate(0, 0.437, 0);
      const tabGeo = new THREE.CylinderGeometry(0.42, 0.34, 0.48, 28);
      tabGeo.translate(0, 0.24, 0);
      const stoolCols = [0xf1ede4, 0xd8c3a0, 0xc96f4a, 0x6d8f86, 0xe4b04a];
      const nStools = clusters.length * 4;
      const stoolM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
      const cushM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
      const tabM = new THREE.MeshStandardMaterial({ color: 0xece7dc, roughness: 0.5 });
      const stools = new THREE.InstancedMesh(stoolGeo, stoolM, nStools);
      const cush = new THREE.InstancedMesh(cushGeo, cushM, nStools);
      const tabs = new THREE.InstancedMesh(tabGeo, tabM, clusters.length);
      const mtx = new THREE.Matrix4(), col = new THREE.Color();
      let k = 0;
      clusters.forEach((c, ci) => {
        mtx.makeTranslation(c.x, COURT_Y, c.y);
        tabs.setMatrixAt(ci, mtx);
        const n = 3 + (ci % 2);
        const a0 = Math.random() * Math.PI;
        c.seat = a0;
        for (let j = 0; j < 4; j++) {
          const a = a0 + (j / n) * Math.PI * 2 + (j ? rnd(-0.15, 0.15) : 0);
          const rr = j < n ? 0.85 : 0; // a 3-stool table hides its fourth instance under the table
          mtx.makeTranslation(c.x + Math.cos(a) * rr, j < n ? COURT_Y : COURT_Y - 1, c.y + Math.sin(a) * rr);
          stools.setMatrixAt(k, mtx);
          cush.setMatrixAt(k, mtx);
          col.set(stoolCols[(ci + j) % stoolCols.length]);
          cush.setColorAt(k, col);
          stools.setColorAt(k, col.set(0xeeebe4));
          k++;
        }
      });
      for (const im of [stools, cush, tabs]) { im.castShadow = true; im.receiveShadow = true; this.scene.add(im); }
      this.lawnClusters = clusters;
      // a few people sitting on the stools
      clusters.slice(0, 3).forEach((c, ci) => {
        const rig = makePedestrian({ arab: 0.4 });
        const a = c.seat;
        rig.group.position.set(c.x + Math.cos(a) * 0.85, COURT_Y + 0.455, c.y + Math.sin(a) * 0.85);
        rig.group.lookAt(c.x, rig.group.position.y, c.y);
        rig.sit(0, 0, 0.6, ci * 3.3);
        this.scene.add(rig.group); this.people.add(rig.group);
        (this.lawnSitters ||= []).push({ rig, look: 0, talk: 0.7, seed: ci * 3.3 });
      });
    }
  }

  // ---------------------------------------------------------------------------
  // First-person follow cameras: drive along E44, ride on the deck, walk the sidewalk
  // ---------------------------------------------------------------------------
  startFollow(kind) {
    this.stopFollow();
    this.flyAnim = null;
    this.setAutoRotate(false, true);
    if (kind === "drive" && this.highwayLanes?.length) {
      const lane = this.driveLane(this.currentMoodId);
      // V22: start further back so the whole bridge reads, loop the approach
      this.follow = { kind, lane, s: lane.path.len / 2 - 215, speed: 17, s0: lane.path.len / 2 - 235, s1: lane.path.len / 2 + 160 };
    } else if (kind === "ride" && this.cyclistAgents.length) {
      this.follow = { kind, agent: this.cyclistAgents[1] };
    } else if (kind === "walk") {
      const w = this.walkerAgents.find((a) => a.kind === "deck");
      if (!w) return;
      w.dir = 1; w.t = -40;
      w.mesh.visible = false;
      this.follow = { kind, agent: w };
    } else {
      return;
    }
    document.getElementById("hotspots-layer").style.visibility = "hidden";
    this.camera.near = 0.3;
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
  }

  // V22: sunset looks the other way down the E44 (towards the setting sun); other moods northbound
  driveLane(moodId) {
    const want = moodId !== "sunset";
    const ls = this.highwayLanes.filter((l) => l.northbound === want);
    return ls[Math.min(3, ls.length - 1)];
  }

  // direction from an early point of the drive to the middle of the arch's raised hump
  sunFrameDir(moodId) {
    if (!this.highwayLanes?.length) return null;
    const lane = this.driveLane(moodId);
    const P = lane.path;
    const cam = samplePath(P, P.len / 2 - 175, new THREE.Vector3());
    cam.y += 1.35;
    const hump = new THREE.Vector3(-13.3, moodId === "sunset" ? 14.6 : 15.4, -11.0);
    return hump.sub(cam).normalize();
  }

  // V22: in the drive view the sun is a soft billboard placed just behind the arch, on the line from the
  // driver to the middle of the raised hump, so it stays framed inside the arch in front of the skyline
  updateDriveSun() {
    const on = this.follow?.kind === "drive" && (this.currentMoodId === "sunset" || this.currentMoodId === "sunrise");
    if (this.skyUniforms) this.skyUniforms.uDisc.value = on ? 0 : this.skyDiscBase || 0;
    if (!on) {
      if (this.driveSun) this.driveSun.visible = this.driveHalo.visible = false;
      return;
    }
    if (!this.driveSun) {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d");
      const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0.0, "rgba(255,250,236,1)");
      gr.addColorStop(0.13, "rgba(255,240,205,1)");
      gr.addColorStop(0.17, "rgba(255,196,120,0.55)");
      gr.addColorStop(0.34, "rgba(255,150,70,0.16)");
      gr.addColorStop(1.0, "rgba(255,120,40,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      this.driveSun = new THREE.Sprite(mat);
      this.driveSun.renderOrder = -1;
      this.scene.add(this.driveSun);
      // V27: wide warm halo that washes over the skyline behind the arch, so the disc reads as the real sun
      const hc = document.createElement("canvas");
      hc.width = hc.height = 256;
      const hx = hc.getContext("2d");
      const hg = hx.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (let i = 0; i <= 12; i++) hg.addColorStop(i / 12, `rgba(255,${Math.round(214 - i * 5)},${Math.round(150 - i * 6)},${(0.75 * Math.pow(1 - i / 12, 2.6)).toFixed(3)})`);
      hx.fillStyle = hg;
      hx.fillRect(0, 0, 256, 256);
      const ht = new THREE.CanvasTexture(hc);
      ht.colorSpace = THREE.SRGBColorSpace;
      this.driveHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      this.driveHalo.renderOrder = -2;
      this.scene.add(this.driveHalo);
    }
    // V27: the sun is kept on the live line of sight through the arch opening (sunrise: upper half of the opening),
    // at a constant apparent size. Close to the bridge the direction is frozen so the car drives past it naturally.
    const sunset = this.currentMoodId === "sunset";
    const cam = this.camera.position;
    const aim = (this._sunAim ||= new THREE.Vector3()).set(-13.3, sunset ? 14.6 : 16.6, -11.0).sub(cam);
    const flat = Math.hypot(aim.x, aim.z);
    const ahead = this.follow.s < this.follow.lane.path.len / 2;
    this._sunDir ||= new THREE.Vector3();
    if (ahead && flat > 42) { this._sunDir.copy(aim).normalize(); this._sunDist = aim.length() + 140; }
    this.driveSun.position.copy(cam).addScaledVector(this._sunDir, this._sunDist || 340);
    this.driveSun.scale.setScalar((this._sunDist || 340) * (sunset ? 0.13 : 0.15));
    this.driveSun.material.color.set(sunset ? 0xffc9a0 : 0xfff0dc);
    this.driveSun.material.opacity = sunset ? 0.95 : 1.0;
    this.driveHalo.position.copy(this.driveSun.position);
    this.driveHalo.scale.setScalar((this._sunDist || 340) * 0.5);
    this.driveHalo.visible = !sunset;
    this.driveSun.visible = true;
  }

  stopFollow() {
    if (!this.follow) return;
    if (this.follow.kind === "walk") this.follow.agent.mesh.visible = true;
    this.follow = null;
    document.getElementById("hotspots-layer").style.visibility = "";
    this.camera.near = 2.0;
    this.camera.fov = 44;
    this.camera.updateProjectionMatrix();
    // hand the orbit pivot back to the arch
    this.recentreOnArch();
  }

  updateFollow(dt) {
    const f = this.follow;
    const up = new THREE.Vector3(0, 1, 0);
    let pos, look;
    if (f.kind === "drive") {
      f.s += f.speed * dt;
      const P = f.lane.path;
      if (f.s1 && f.s > f.s1) f.s = f.s0; // loop the approach so the bridge stays the subject
      if (f.s > P.len - 70) f.s = 60;
      pos = samplePath(P, f.s, new THREE.Vector3()).addScaledVector(up, 1.35);
      look = samplePath(P, f.s + 60, new THREE.Vector3()).addScaledVector(up, 4.5);
    } else if (f.kind === "ride") {
      const a = f.agent;
      const len = a.len || a.curve.getLength();
      const back = a.curve.getPointAt((a.u - 3.8 / len + 1) % 1);
      const ahead = a.curve.getPointAt((a.u + 16 / len) % 1);
      pos = back.addScaledVector(up, 2.05);
      look = ahead.addScaledVector(up, 1.4);
    } else {
      const a = f.agent;
      pos = a.mesh.position.clone().addScaledVector(up, 1.62);
      look = pos.clone().addScaledVector(a.ax, 20 * a.dir).addScaledVector(up, 0.8);
    }
    this.camera.position.lerp(pos, Math.min(1, dt * 8));
    this.controls.target.lerp(look, Math.min(1, dt * 8));
    this.camera.lookAt(this.controls.target);
  }

  applyMood(moodId) {
    this.currentMoodId = moodId;
    const m = MOOD_PRESETS[moodId] || MOOD_PRESETS.night;

    this.skyUniforms.uTopColor.value.set(m.skyTop);
    this.skyUniforms.uMidColor.value.set(m.skyMid);
    this.skyUniforms.uHorizonColor.value.set(m.skyHorizon);
    this.skyUniforms.uSunDir.value.set(...m.sunPos).normalize();
    this.skyUniforms.uDisc.value = 0;
    this.skyDiscBase = 0;
    if (moodId === "sunset" || moodId === "sunrise") {
      const d = this.sunFrameDir(moodId);
      if (d) {
        this.skyUniforms.uDiscDir.value.copy(d);
        this.skyUniforms.uSunDir.value.copy(d);
        this.skyUniforms.uDisc.value = 1;
        this.skyDiscBase = 1;
      }
    }
    if (this.follow?.kind === "drive" && this.follow.lane !== this.driveLane(moodId)) {
      requestAnimationFrame(() => this.startFollow("drive"));
    }
    this.skyUniforms.uSunGlow.value = moodId === "night" || moodId === "maquette" ? 0.14 : 0.88;
    if (this.skyDiscBase) this.skyUniforms.uSunGlow.value = 0.34; // V22: soft glow only, the sun itself stays small
    this.skyUniforms.uCityGlow.value = moodId === "night" ? 1.0 : 0.0;

    this.scene.fog.color.set(m.fogColor);
    this.scene.fog.density = m.fogDensity;

    this.sunLight.color.set(m.sunColor);
    this.sunLight.intensity = m.sunIntensity;
    this.sunLight.position.set(...m.sunPos);

    this.hemiLight.color.set(m.hemiSky);
    this.hemiLight.groundColor.set(m.hemiGround);
    this.hemiLight.intensity = m.hemiIntensity;

    this.scene.environmentIntensity = m.envIntensity;
    this.renderer.toneMappingExposure = m.exposure;
    this.bloomPass.strength = m.bloomStrength;
    this.bloomPass.threshold = m.bloomThreshold;
    this.bloomPass.radius = m.bloomRadius ?? 0.32;

    this.starMat.opacity = m.starOpacity;

    this.groups.ledCyan.forEach((mat) => (mat.emissiveIntensity = m.ledIntensity));
    this.groups.ledGold.forEach((mat) => (mat.emissiveIntensity = m.ledIntensity));
    this.groups.ledArch.forEach((mat) => (mat.emissiveIntensity = m.ledIntensity * 0.82));
    this.groups.canopyWest.forEach((mat) => (mat.emissiveIntensity = m.canopyGlow));
    this.groups.canopyEast.forEach((mat) => (mat.emissiveIntensity = m.canopyGlow));
    [...this.groups.canopyWest, ...this.groups.canopyEast].forEach((mat) => {
      if (mat.userData.themeColor) mat.color.copy(mat.userData.themeColor).multiplyScalar(moodId === "night" ? 0.3 : 1.0);
    });
    this.groups.interior.forEach((mat) => (mat.emissiveIntensity = m.ledIntensity * 0.85));
    this.groups.skyline.forEach((mat) => (mat.emissiveIntensity = m.cityWinGlow));
    this.groups.villas.forEach((mat) => (mat.emissiveIntensity = m.cityWinGlow * 0.62));
    this.groups.canalGlow.forEach((mat) => (mat.emissiveIntensity = m.canalGlow));

    this.washLights.forEach((w) => {
      w.light.intensity = w.base * m.pointWash;
    });

    this.trafficMeshes.forEach((tm) => {
      tm.opacity = moodId === "night" ? m.trafficGlow * 0.72 : 0;
      tm.visible = moodId === "night";
    });
    const lampI = moodId === "night" ? 2.4 : 0.7;
    (this.carLampMats || []).forEach((lm) => (lm.emissiveIntensity = lampI));

    // V11 even architectural lighting: road pools, steady street/path lights, soft shell uplight
    const night = moodId === "night";
    const dusk = moodId === "sunset";
    this.groups.heroRoad.forEach((r) => {
      r.emissiveIntensity = night ? 0.05 : dusk ? 0.035 : 0.0;
    });
    this.groups.streetLamps.forEach((l) => (l.emissiveIntensity = night ? 1.6 : dusk ? 1.0 : 0.15));
    this.groups.pathLights.forEach((l) => (l.emissiveIntensity = night ? 1.7 : dusk ? 0.8 : 0.1));
    this.groups.cityLinks.forEach((l) => (l.emissiveIntensity = night ? 0.1 : 0.0));
    this.groups.ledLines.forEach((l) => (l.emissiveIntensity = night ? 2.3 : dusk ? 1.3 : 0.0));
    if (this.sideGlowU) this.sideGlowU.uSideK.value = night ? (m.shellSideGlow ?? 0.0) : 0.0;
    (this.lightPools || []).forEach((lp) => { lp.mat.opacity = night ? lp.base : 0; lp.mat.visible = night; });
    this.groups.shell.forEach((sm) => {
      if (!sm.emissive) return;
      sm.emissive.set(night ? 0x8fa9d6 : 0xffe2c2);
      sm.emissiveIntensity = night ? 0.0 : dusk ? 0.035 : 0.0;
      // V16b: at night the white shell steps back so the cyan / gold light lines read, as in the renderings
      if (!sm.userData.dayColor) sm.userData.dayColor = sm.color.clone();
      if (moodId !== "maquette") sm.color.copy(sm.userData.dayColor).multiplyScalar(night ? 0.38 : 1.0);
      sm.envMapIntensity = night ? 0.3 : 0.45;
    });

    if (moodId === "maquette") {
      // Crisp Museum Architectural White Model Mode (matching image60.jpg!)
      this.groups.skyline.forEach((m2) => { m2.color.set(0xe9edf3); m2.map = null; m2.needsUpdate = true; });
      this.groups.villas.forEach((m2) => m2.color.set(0xe3e7ee));
      this.groups.highway.forEach((m2) => {
        m2.color.set(0xc8cfd9);
        m2.roughness = 0.78;
      });
      this.groups.ground.forEach((m2) => m2.color.set(0xdde2ea));
      this.groups.canalWater.forEach((m2) => {
        m2.color.set(0x1f5ca8);
        m2.emissive.set(0x133e75);
        m2.emissiveIntensity = 0.25;
      });
      this.groups.parkGrass.forEach((m2) => m2.color.set(0xcbd4c7));
      this.groups.foliage.forEach((m2) => m2.color.set(0xb8c4b4));
    } else {
      [...this.groups.skyline, ...this.groups.villas, ...this.groups.highway, ...this.groups.ground, ...this.groups.canalWater, ...this.groups.parkGrass, ...this.groups.foliage].forEach((m2) => {
        const orig = this.originalMatProps.get(m2);
        if (orig) {
          m2.color.copy(orig.color);
          if (m2.map !== orig.map) { m2.map = orig.map; m2.needsUpdate = true; }
        }
      });
      if (moodId === "sunset") {
        this.groups.ground.forEach((m2) => m2.color.set(0x8a7766));
        this.groups.highway.forEach((m2) => (m2.roughness = 0.72));
      } else if (moodId === "sunrise") {
        this.groups.ground.forEach((m2) => m2.color.set(0x5b524a));
        this.groups.highway.forEach((m2) => (m2.roughness = 2.6)); // V27: no glaring sun patch in the morning (multiplies the roughness map)
      } else {
        this.groups.highway.forEach((m2) => (m2.roughness = 0.78));
        // V19: deep night like the renderings: dark massing so only the bridge light reads
        const dim = (arr, f) => arr.forEach((m2) => m2.color.multiplyScalar(f));
        dim(this.groups.skyline, 0.3);
        dim(this.groups.villas, 0.42);
        dim(this.groups.highway, 0.55);
        dim(this.groups.ground, 0.45);
        dim(this.groups.parkGrass, 0.42);
        dim(this.groups.foliage, 0.45);
      }
      [...this.groups.cycle, ...this.groups.sidewalk, ...this.groups.timber].forEach((m2) => {
        const base = m2.userData.themeColor || this.originalMatProps.get(m2)?.color;
        if (base) m2.color.copy(base).multiplyScalar(moodId === "night" ? 0.42 : 1.0);
      });
      this.groups.canalWater.forEach((m2) => {
        m2.emissive.set(0x051833);
        m2.emissiveIntensity = 0.45;
      });
    }
  }

  applyMaterialTheme(themeId) {
    this.currentMaterialId = themeId;
    const theme = MATERIAL_THEMES[themeId] || MATERIAL_THEMES.uhpc;

    this.groups.shell.forEach((mat) => {
      mat.color.set(theme.shellColor);
      mat.metalness = theme.shellMetal;
      mat.roughness = theme.shellRough;
      mat.userData.dayColor = mat.color.clone();
      if (this.currentMoodId === "night") mat.color.multiplyScalar(0.38);
    });

    [...this.groups.canopyWest, ...this.groups.canopyEast].forEach((mat) => {
      mat.color.set(theme.canopyColor);
      mat.metalness = theme.canopyMetal;
      mat.roughness = theme.canopyRough;
      mat.userData.themeColor = mat.color.clone();
      if (this.currentMoodId === "night") mat.color.multiplyScalar(0.3);
    });

    this.groups.steel.forEach((mat) => {
      mat.color.set(theme.steelColor);
    });

    const deckMats = [...this.groups.cycle, ...this.groups.sidewalk, ...this.groups.timber];
    deckMats.forEach((mat) => {
      const orig = this.originalMatProps.get(mat);
      if (!orig) return;
      if (theme.clayOverride) {
        mat.map = null;
        mat.color.set(0xe8eaef);
        mat.roughness = 0.72;
      } else {
        mat.map = orig.map;
        mat.color.copy(orig.color);
        mat.roughness = orig.roughness;
      }
      mat.userData.themeColor = mat.color.clone();
      if (this.currentMoodId === "night") mat.color.multiplyScalar(0.42);
      mat.needsUpdate = true;
    });
  }

  bindResize() {
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });
  }

  applyResolution() {
    this.renderer.setPixelRatio(this.adaptive.ratio);
    this.composer.setPixelRatio(this.adaptive.ratio);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    this.adaptive.tick(performance.now());
    const F = ++this.frame;
    this.people.update(this.camera, this.renderer.domElement.height);
    // V28: sun shadows every 2nd frame by day, every 6th at night when they are barely visible
    if (F % (this.adaptive.lite ? 30 : this.currentMoodId === "night" ? 6 : 2) === 0 || F < 5) this.renderer.shadowMap.needsUpdate = true;
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.flyAnim) {
      this.flyAnim.t += dt / this.flyAnim.duration;
      const raw = Math.min(1.0, this.flyAnim.t);
      const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(this.flyAnim.startPos, this.flyAnim.endPos, ease);
      this.controls.target.lerpVectors(this.flyAnim.startTarget, this.flyAnim.endTarget, ease);
      if (raw >= 1.0) this.flyAnim = null;
    }

    // Highway traffic
    const _m4 = this._m4 || (this._m4 = new THREE.Matrix4());
    const _q = this._q || (this._q = new THREE.Quaternion());
    const _yAxis = this._yAxis || (this._yAxis = new THREE.Vector3(0, 1, 0));
    const _one = this._one || (this._one = new THREE.Vector3(1, 1, 1));
    for (const car of this.trafficAgents) {
      car.s += car.speed * dt;
      if (car.s > car.path.len) car.s -= car.path.len;
      samplePath(car.path, car.s, car.pos, _tmpDir);
      _q.setFromAxisAngle(_yAxis, Math.atan2(_tmpDir.x, _tmpDir.z));
      _m4.compose(car.pos, _q, _one);
      for (const part of car.fleet.parts) part.setMatrixAt(car.idx, _m4);
    }
    if (this.fleets) Object.values(this.fleets).forEach((f) => f.parts.forEach((p) => (p.instanceMatrix.needsUpdate = true)));

    // Cyclists: constant metres-per-second along each curve, pedalling legs
    let pi = 0;
    for (const cyc of this.cyclistAgents) {
      if (!cyc.len) cyc.len = cyc.curve.getLength();
      cyc.u = (((cyc.u + (cyc.mps * dt) / cyc.len) % 1.0) + 1.0) % 1.0;
      const pt = cyc.curve.getPointAt(cyc.u);
      const tan = cyc.curve.getTangentAt(cyc.u);
      if (cyc.mps < 0) tan.negate();
      if (cyc.lane) pt.add(new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(-cyc.lane));
      cyc.mesh.position.copy(pt);
      cyc.mesh.lookAt(pt.x + tan.x, pt.y + tan.y, pt.z + tan.z);
      // cadence ~85 rpm at 7 m/s
      cyc.crank = (cyc.crank || cyc.phase) + dt * Math.abs(cyc.mps) * 1.27;
      if (rigDue(cyc.mesh, F, pi++)) cyc.rig.update(cyc.crank, Math.abs(cyc.mps));
    }

    // Pedestrians
    for (const wk of this.walkerAgents) {
      if (wk.kind === "deck") {
        wk.t += wk.dir * wk.mps * dt;
        if (wk.t > wk.tMax) { wk.t = wk.tMax; wk.dir = -1; }
        if (wk.t < wk.tMin) { wk.t = wk.tMin; wk.dir = 1; }
        const p = wk.o.clone().addScaledVector(wk.ax, wk.t).addScaledVector(wk.lat, wk.n);
        p.y = wk.y;
        wk.mesh.position.copy(p);
        const fwd = wk.ax.clone().multiplyScalar(wk.dir);
        wk.mesh.lookAt(p.x + fwd.x, p.y, p.z + fwd.z);
        if (rigDue(wk.mesh, F, pi++)) wk.mesh.userData.rig?.update(elapsed * wk.mps * 4.6 + wk.phase, wk.mps);
      } else {
        wk.u += wk.dir * wk.speed * dt;
        if (wk.u >= 1.0) { wk.u = 1.0; wk.dir = -1; }
        else if (wk.u <= 0.0) { wk.u = 0.0; wk.dir = 1; }
        const pt = wk.curve.getPointAt(wk.u);
        const tn = wk.curve.getTangentAt(wk.u).multiplyScalar(wk.dir);
        wk.mesh.position.copy(pt);
        wk.mesh.lookAt(pt.x + tn.x, pt.y, pt.z + tn.z);
        if (rigDue(wk.mesh, F, pi++)) wk.mesh.userData.rig?.update(elapsed * (wk.mps || 1.2) * 4.6 + wk.phase, wk.mps || 1.2);
      }
    }

    for (const st of this.stepSitters || []) if (rigDue(st.rig.group, F, pi++)) st.rig.sit(elapsed, st.look, st.talk, st.seed);
    for (const st of this.lawnSitters || []) if (rigDue(st.rig.group, F, pi++)) st.rig.sit(elapsed, st.look, st.talk, st.seed);

    // DXBIKE court strollers
    for (const pa of this.plazaAgents || []) {
      if (pa.idle > 0) {
        if (pa.idle !== Infinity) pa.idle -= dt;
        if (rigDue(pa.mesh, F, pi++)) pa.mesh.userData.rig?.idle?.(elapsed, pa.seed ?? (pa.seed = Math.random() * 10), pa.idle === Infinity ? 0.8 : 0.2);
        continue;
      }
      const d = new THREE.Vector3().subVectors(pa.target, pa.mesh.position);
      d.y = 0;
      const L = d.length();
      if (L < 0.3) {
        pa.idle = 2 + Math.random() * 7;
        pa.target = new THREE.Vector3(40 + (Math.random() * 2 - 1) * 9.5, 0.17, 82 + (Math.random() * 2 - 1) * 17);
        continue;
      }
      d.multiplyScalar(1 / L);
      pa.mesh.position.addScaledVector(d, pa.mps * dt);
      pa.mesh.lookAt(pa.mesh.position.x + d.x, pa.mesh.position.y, pa.mesh.position.z + d.z);
      pa.phase += dt * pa.mps * 4.6;
      if (rigDue(pa.mesh, F, pi++)) pa.mesh.userData.rig?.update(pa.phase, pa.mps);
    }

    // Blue-Hour Breathing Night Pulse Glow
    if (this.currentMoodId === "night") {
      const base = MOOD_PRESETS.night.ledIntensity;
      // V21: steady light (the breathing pulse read as flicker from the drive view)
      const waveA = base;
      const waveB = base;
      this.groups.ledCyan.forEach((m) => (m.emissiveIntensity = waveA));
      this.groups.ledGold.forEach((m) => (m.emissiveIntensity = waveB));
      this.groups.ledArch.forEach((m) => (m.emissiveIntensity = (waveA + waveB) * 0.42));
    }

    if (this.follow) this.updateFollow(dt);
    else this.controls.update();
    this.updateDriveSun();
    if (this.eastRimU && this.groups.shell[0]) {
      const sm = this.groups.shell[0];
      this.eastRimU.uRimCol.value.copy(sm.color);
      this.eastRimU.uRimMR.value.set(sm.metalness, sm.roughness);
    }
    if (this.bandPix) {
      const hpx = this.renderer.domElement.height || 1;
      this.bandPix.value = (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) / hpx;
    }
    this.ui.updateProjections(this.camera, window.innerWidth, window.innerHeight);
    this.composer.render();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  if (!document.createElement("canvas").getContext("webgl2")) {
    document.getElementById("loader-status").textContent = "这台电脑的浏览器没有开启三维显示，请用最新版 Chrome 或 Edge，并在设置里打开“使用图形加速”";
    return;
  }
  window.__bridgeApp = new SundialBridgeApp();
});
