import * as THREE from "three";
import {
  BRIDGE_SPECS,
  RENDERS,
  HOTSPOTS,
  CAMERA_PRESETS,
  MOOD_PRESETS,
  MATERIAL_THEMES
} from "./data.js?v=39";
import { ICONS } from "./icons.js?v=39";

const C41 = Math.cos((41 * Math.PI) / 180);
const S41 = Math.sin((41 * Math.PI) / 180);
function rotLocal(lx, ly, lz) {
  return [+(lx * C41 + ly * S41).toFixed(2), lz, +(lx * S41 - ly * C41).toFixed(2)];
}

const DIM_CALLOUTS = [
  { pos: rotLocal(0, 0, 12.2), htmlZh: "主跨 <strong>208m</strong> · 改造宽 <strong>10.0m</strong>（现状 6.0m）", htmlEn: "Main Span <strong>208m</strong> · Width <strong>10.0m</strong> (Existing 6.0m)" },
  { pos: rotLocal(-12, 2, 22.0), htmlZh: "日晷拱顶高 <strong>~20m</strong>（跨 31m · 23根拉索·锚于两侧护板）", htmlEn: "Sundial Arch <strong>~20m</strong> (Span 31m · 23 Cables on Parapets)" },
  { pos: rotLocal(78, -10, 14.0), htmlZh: "东侧看台展宽 <strong>~25m</strong>", htmlEn: "East Plaza <strong>~25m</strong> Wide" },
  { pos: rotLocal(-78, 12, 13.5), htmlZh: "西侧日落角展宽 <strong>~24m</strong>", htmlEn: "West Prow <strong>~24m</strong> Wide" },
  { pos: rotLocal(65, -120, 6.5), htmlZh: "Z形总长 <strong>~612m</strong>", htmlEn: "Total Length <strong>~612m</strong>" },
  { pos: [250, 845, -2745], htmlZh: "哈利法塔 <strong>828m</strong> · 距桥 2.76km", htmlEn: "Burj Khalifa <strong>828m</strong> · 2.76km NNE" },
  { pos: [400, 35, -1350], htmlZh: "迪拜运河 · 商业湾 (距桥 1.4km)", htmlEn: "Dubai Water Canal (1.4km N)" }
];

export class BridgeUI {
  constructor(app) {
    this.app = app;
    this.lang = "zh";
    this.hotspotsVisible = true;
    this.dimsVisible = false;
    this.activeHotspot = null;
    this.activeDetailRenderIdx = 0;
    this.modalIndex = 0;

    this.hotspotsLayer = document.getElementById("hotspots-layer");
    this.dimsLayer = document.getElementById("dim-callouts-layer");
    this.detailCard = document.getElementById("detail-card");
    this.specsDrawer = document.getElementById("specs-drawer");
    this.modal = document.getElementById("renders-modal");

    this.hotspotElements = [];
    this.dimElements = [];
    this._projVec = new THREE.Vector3();

    this.buildControls();
    this.buildHotspots();
    this.buildDimCallouts();
    this.buildSpecs();
    this.buildModalThumbs();
    this.bindEvents();
    this.showGestureHint();
  }

  t(zh, en) {
    return this.lang === "zh" ? zh : en;
  }

  buildControls() {
    // Camera presets
    const camWrap = document.getElementById("camera-buttons");
    camWrap.innerHTML = "";
    CAMERA_PRESETS.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (idx === 0 ? " active" : "") + (p.follow ? " follow" : "");
      btn.dataset.cam = p.id;
      btn.title = this.t(p.labelZh, p.labelEn);
      btn.innerHTML = `<span class="seg-ico">${ICONS[p.id] || ""}</span><span class="seg-txt">${this.t(p.labelZh, p.labelEn)}</span>`;
      btn.addEventListener("click", () => {
        this.setActiveSegment(camWrap, btn);
        if (p.follow) this.app.startFollow(p.follow);
        else this.app.flyTo(p.pos, p.target);
      });
      camWrap.appendChild(btn);
    });

    // Mood presets
    const moodWrap = document.getElementById("mood-buttons");
    moodWrap.innerHTML = "";
    Object.values(MOOD_PRESETS).forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (m.id === "night" ? " active" : "");
      btn.dataset.mood = m.id;
      btn.innerHTML = `<span class="seg-ico mood-ico mood-${m.id}">${ICONS[m.id] || ""}</span><span class="seg-txt">${this.t(m.labelZh, m.labelEn)}</span>`;
      btn.addEventListener("click", () => {
        this.setActiveSegment(moodWrap, btn);
        this.app.applyMood(m.id);
      });
      moodWrap.appendChild(btn);
    });

    // Material finish presets
    const matWrap = document.getElementById("material-buttons");
    matWrap.innerHTML = "";
    Object.values(MATERIAL_THEMES).forEach((mt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (mt.id === "uhpc" ? " active" : "");
      btn.dataset.mat = mt.id;
      const full = this.t(mt.labelZh, mt.labelEn);
      btn.title = full;
      btn.innerHTML = `<span class="swatch" style="background:${mt.swatch}"></span><span>${full.split(/\s*\+\s*/)[0]}</span>`;
      btn.addEventListener("click", () => {
        this.setActiveSegment(matWrap, btn);
        this.app.applyMaterialTheme(mt.id);
      });
      matWrap.appendChild(btn);
    });

    // V7: sliding gold glider behind the active segment of each group
    [camWrap, moodWrap, matWrap].forEach((wrap) => {
      wrap.classList.add("seg-group");
      const g = document.createElement("span");
      g.className = "seg-glider";
      wrap.prepend(g);
    });
    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = ICONS[el.dataset.icon] || "";
    });
    if (!this._gliderBound) {
      this._gliderBound = true;
      window.addEventListener("resize", () => this.updateGliders());
      document.querySelectorAll(".dock-row").forEach((r) => r.addEventListener("scroll", () => this.updateGliders(), { passive: true }));
    }
    requestAnimationFrame(() => this.updateGliders(true));
    setTimeout(() => this.updateGliders(true), 400);
  }

  updateGliders(instant = false) {
    document.querySelectorAll(".seg-group").forEach((wrap) => {
      const g = wrap.querySelector(".seg-glider");
      const a = wrap.querySelector(".seg-btn.active");
      if (!g) return;
      if (!a) { g.style.opacity = "0"; return; }
      if (instant) g.style.transition = "none";
      g.style.opacity = "1";
      g.style.width = a.offsetWidth + "px";
      g.style.height = a.offsetHeight + "px";
      g.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
      if (instant) requestAnimationFrame(() => (g.style.transition = ""));
    });
  }

  setActiveSegment(container, activeBtn) {
    container.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
    activeBtn.classList.add("active");
    this.updateGliders();
  }

  buildHotspots() {
    this.hotspotsLayer.innerHTML = "";
    this.hotspotElements = HOTSPOTS.map((hs) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hotspot-pin";
      btn.innerHTML = `<span class="hotspot-num">${hs.num}</span><span class="hotspot-label">${this.t(hs.titleZh.split(" · ")[0], hs.titleEn.split(" · ")[0])}</span>`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectHotspot(hs);
      });
      this.hotspotsLayer.appendChild(btn);
      return { hs, el: btn, world: new THREE.Vector3(...hs.pos) };
    });
  }

  buildDimCallouts() {
    this.dimsLayer.innerHTML = "";
    this.dimElements = DIM_CALLOUTS.map((d) => {
      const div = document.createElement("div");
      div.className = "dim-badge";
      div.innerHTML = this.t(d.htmlZh, d.htmlEn);
      this.dimsLayer.appendChild(div);
      return { d, el: div, world: new THREE.Vector3(...d.pos) };
    });
  }

  buildSpecs() {
    const exEl = document.getElementById("specs-existing");
    const prEl = document.getElementById("specs-proposed");
    exEl.innerHTML = BRIDGE_SPECS.existing
      .map(
        (r) => `<div class="spec-row"><span class="k">${this.t(r.labelZh, r.labelEn)}</span><span class="v">${r.value}</span></div>`
      )
      .join("");
    prEl.innerHTML = BRIDGE_SPECS.proposed
      .map(
        (r) => `<div class="spec-row"><span class="k">${this.t(r.labelZh, r.labelEn)}</span><span class="v">${r.value}</span></div>`
      )
      .join("");
  }

  selectHotspot(hs) {
    this.activeHotspot = hs;
    this.activeDetailRenderIdx = 0;

    this.hotspotElements.forEach((item) => {
      item.el.classList.toggle("selected", item.hs.id === hs.id);
    });

    // Fly camera cleanly to hotspot viewpoint
    this.app.flyTo(hs.camPos, hs.camTarget);
    if (hs.id === "night-pulse") {
      this.app.applyMood("night");
      const btn = document.querySelector('#mood-buttons .seg-btn[data-mood="night"]');
      if (btn) this.setActiveSegment(document.getElementById("mood-buttons"), btn);
    }

    this.renderDetailCard();
    this.detailCard.classList.remove("closed");
    if (window.innerWidth <= 768) {
      this.specsDrawer.classList.add("closed");
    }
  }

  renderDetailCard() {
    const hs = this.activeHotspot;
    if (!hs) return;
    document.getElementById("detail-tag").textContent = hs.tagZh;
    document.getElementById("detail-title").textContent = this.t(hs.titleZh, hs.titleEn);
    document.getElementById("detail-desc").textContent = this.t(hs.descZh, hs.descEn);

    const rId = hs.renderIds[this.activeDetailRenderIdx] || hs.renderIds[0];
    const renderObj = RENDERS.find((r) => r.id === rId) || RENDERS[0];

    document.getElementById("detail-render-img").src = renderObj.file;
    document.getElementById("detail-render-label").textContent = renderObj.slide;

    const sw = document.getElementById("render-switcher");
    sw.innerHTML = "";
    hs.renderIds.forEach((rid, i) => {
      const rItem = RENDERS.find((r) => r.id === rid);
      if (!rItem) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "render-mini-btn" + (i === this.activeDetailRenderIdx ? " active" : "");
      b.textContent = rItem.slide;
      b.addEventListener("click", () => {
        this.activeDetailRenderIdx = i;
        this.renderDetailCard();
      });
      sw.appendChild(b);
    });
  }

  galleryList() {
    const f = this.galleryFilter || "all";
    return RENDERS.map((r, i) => i).filter((i) => f === "all" || (RENDERS[i].group || "ppt") === f);
  }

  buildModalThumbs() {
    const strip = document.getElementById("modal-thumbs");
    strip.innerHTML = "";
    RENDERS.forEach((r, idx) => {
      const div = document.createElement("div");
      div.className = "thumb-item";
      div.dataset.group = r.group || "ppt";
      div.innerHTML = `<img src="${r.thumb}" alt="${r.titleEn}" loading="lazy" />`;
      div.addEventListener("click", () => this.openModalAt(idx, true));
      strip.appendChild(div);
    });
    // category tabs
    let tabs = document.getElementById("gallery-tabs");
    if (!tabs) {
      tabs = document.createElement("div");
      tabs.id = "gallery-tabs";
      tabs.className = "gallery-tabs";
      document.querySelector(".modal-topbar > div").appendChild(tabs);
    }
    const cats = [
      ["all", "全部", "All"],
      ["ppt", "PPT 方案效果图", "Bid Renderings"],
      ["blender", "Blender 渲染", "Blender Renders"],
      ["site", "现状与区位", "Site & Context"]
    ];
    tabs.innerHTML = "";
    cats.forEach(([id, zh, en]) => {
      const n = id === "all" ? RENDERS.length : RENDERS.filter((r) => (r.group || "ppt") === id).length;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "gallery-tab" + ((this.galleryFilter || "all") === id ? " active" : "");
      b.textContent = `${this.t(zh, en)} ${n}`;
      b.addEventListener("click", () => {
        this.galleryFilter = id;
        this.buildModalThumbs();
        const list = this.galleryList();
        this.openModalAt(list[0], true);
      });
      tabs.appendChild(b);
    });
    this.applyGalleryFilter();
  }

  applyGalleryFilter() {
    const f = this.galleryFilter || "all";
    document.querySelectorAll("#modal-thumbs .thumb-item").forEach((el) => {
      el.style.display = f === "all" || el.dataset.group === f ? "" : "none";
    });
  }

  openModalById(renderId) {
    this.galleryFilter = "all";
    this.applyGalleryFilter();
    const idx = Math.max(0, RENDERS.findIndex((r) => r.id === renderId));
    this.openModalAt(idx, true);
  }

  openModalAt(idx, absolute = false) {
    const list = this.galleryList();
    if (!absolute) {
      // idx is relative step from current: map through filtered list
      const cur = list.indexOf(this.modalIndex ?? list[0]);
      const step = idx - (this.modalIndex ?? 0);
      const k = ((cur < 0 ? 0 : cur) + step + list.length) % list.length;
      idx = list[k];
    }
    this.modalIndex = (idx + RENDERS.length) % RENDERS.length;
    const r = RENDERS[this.modalIndex];
    const pos = list.indexOf(this.modalIndex) + 1;
    document.getElementById("modal-img").src = r.file;
    document.getElementById("modal-slide-badge").textContent = `${pos} / ${list.length} · ${r.slide}`;
    document.getElementById("modal-title").textContent = this.t(r.titleZh, r.titleEn);
    document.getElementById("modal-desc").textContent = this.t(r.descZh, r.descEn);

    document.querySelectorAll("#modal-thumbs .thumb-item").forEach((el, i) => {
      el.classList.toggle("active", i === this.modalIndex);
      if (i === this.modalIndex) {
        el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
    this.modal.classList.remove("hidden");
  }

  bindEvents() {
    document.getElementById("btn-close-detail").addEventListener("click", () => {
      this.detailCard.classList.add("closed");
      this.hotspotElements.forEach((item) => item.el.classList.remove("selected"));
    });

    document.getElementById("render-preview-wrap").addEventListener("click", () => {
      if (!this.activeHotspot) return;
      const rid = this.activeHotspot.renderIds[this.activeDetailRenderIdx] || this.activeHotspot.renderIds[0];
      this.openModalById(rid);
    });

    const btnSpecs = document.getElementById("btn-specs");
    btnSpecs.addEventListener("click", () => {
      const isClosed = this.specsDrawer.classList.toggle("closed");
      btnSpecs.classList.toggle("active", !isClosed);
      if (!isClosed && window.innerWidth <= 768) {
        this.detailCard.classList.add("closed");
      }
    });
    document.getElementById("btn-close-specs").addEventListener("click", () => {
      this.specsDrawer.classList.add("closed");
      btnSpecs.classList.remove("active");
    });

    const btnDim3d = document.getElementById("btn-dim-3d");
    btnDim3d.addEventListener("click", () => {
      this.dimsVisible = !this.dimsVisible;
      btnDim3d.classList.toggle("active", this.dimsVisible);
      this.dimsLayer.style.display = this.dimsVisible ? "block" : "none";
    });

    document.getElementById("btn-gallery").addEventListener("click", () => {
      this.galleryFilter = "all";
      this.buildModalThumbs();
      this.openModalAt(0, true);
    });

    const btnHotspots = document.getElementById("btn-hotspots");
    btnHotspots.addEventListener("click", () => {
      this.hotspotsVisible = !this.hotspotsVisible;
      btnHotspots.classList.toggle("active", this.hotspotsVisible);
      this.hotspotsLayer.style.display = this.hotspotsVisible ? "block" : "none";
    });

    const btnOrbit = document.getElementById("btn-orbit");
    btnOrbit.addEventListener("click", () => {
      const next = !this.app.autoRotate;
      this.app.setAutoRotate(next);
    });

    const btnBgm = document.getElementById("btn-bgm");
    if (btnBgm && this.app.audio) {
      btnBgm.addEventListener("click", async (e) => {
        e.stopPropagation();
        const playing = await this.app.audio.toggle();
        btnBgm.classList.toggle("active", playing);
        const toast = document.getElementById("bgm-toast");
        if (toast) toast.classList.remove("show");
      });
    }

    document.getElementById("btn-lang").addEventListener("click", () => {
      this.lang = this.lang === "zh" ? "en" : "zh";
      document.getElementById("btn-lang").classList.toggle("is-en", this.lang === "en");
      document.documentElement.lang = this.lang === "zh" ? "zh-CN" : "en";
      this.applyLanguage();
    });

    // Modal controls
    document.getElementById("btn-close-modal").addEventListener("click", () => {
      this.modal.classList.add("hidden");
    });
    document.getElementById("modal-prev").addEventListener("click", () => {
      this.openModalAt(this.modalIndex - 1);
    });
    document.getElementById("modal-next").addEventListener("click", () => {
      this.openModalAt(this.modalIndex + 1);
    });
    this.modal.addEventListener("click", (e) => {
      if (e.target === this.modal) this.modal.classList.add("hidden");
    });

    window.addEventListener("keydown", (e) => {
      if (this.modal.classList.contains("hidden")) return;
      if (e.key === "Escape") this.modal.classList.add("hidden");
      if (e.key === "ArrowLeft") this.openModalAt(this.modalIndex - 1);
      if (e.key === "ArrowRight") this.openModalAt(this.modalIndex + 1);
    });

    // Swipe navigation in modal on mobile
    let touchStartX = 0;
    this.modal.addEventListener("touchstart", (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    this.modal.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 50) {
        this.openModalAt(this.modalIndex + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  }

  applyLanguage() {
    document.querySelectorAll("[data-zh]").forEach((el) => {
      el.textContent = this.lang === "zh" ? el.dataset.zh : el.dataset.en;
    });
    const activeCam = document.querySelector("#camera-buttons .seg-btn.active")?.dataset.cam;
    const activeMood = document.querySelector("#mood-buttons .seg-btn.active")?.dataset.mood;
    const activeMat = document.querySelector("#material-buttons .seg-btn.active")?.dataset.mat;
    this.buildControls();
    if (activeCam) {
      const b = document.querySelector(`#camera-buttons .seg-btn[data-cam="${activeCam}"]`);
      if (b) this.setActiveSegment(document.getElementById("camera-buttons"), b);
    }
    if (activeMood) {
      const b = document.querySelector(`#mood-buttons .seg-btn[data-mood="${activeMood}"]`);
      if (b) this.setActiveSegment(document.getElementById("mood-buttons"), b);
    }
    if (activeMat) {
      const b = document.querySelector(`#material-buttons .seg-btn[data-mat="${activeMat}"]`);
      if (b) this.setActiveSegment(document.getElementById("material-buttons"), b);
    }
    this.buildHotspots();
    this.buildDimCallouts();
    this.buildSpecs();
    if (this.activeHotspot) this.renderDetailCard();
    this.buildModalThumbs();
    if (!this.modal.classList.contains("hidden")) this.openModalAt(this.modalIndex, true);
  }

  showGestureHint() {
    const hint = document.getElementById("gesture-hint");
    setTimeout(() => hint.classList.add("show"), 900);
    setTimeout(() => hint.classList.remove("show"), 4600);
  }

  updateProjections(camera, width, height) {
    if (this.hotspotsVisible) {
      for (const item of this.hotspotElements) {
        this._projVec.copy(item.world).project(camera);
        if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        const x = (this._projVec.x * 0.5 + 0.5) * width;
        const y = (-this._projVec.y * 0.5 + 0.5) * height;
        const marginX = width <= 768 ? 22 : 78;
        const inBounds = x > marginX && x < width - marginX && y > 48 && y < height - 64;
        item.el.style.left = `${x.toFixed(1)}px`;
        item.el.style.top = `${y.toFixed(1)}px`;
        item.el.style.opacity = inBounds ? "1" : "0";
        item.el.style.pointerEvents = inBounds ? "auto" : "none";
      }
    }

    if (this.dimsVisible) {
      for (const item of this.dimElements) {
        this._projVec.copy(item.world).project(camera);
        if (this._projVec.z > 1.0 || this._projVec.z < -1.0) {
          item.el.style.opacity = "0";
          continue;
        }
        const x = (this._projVec.x * 0.5 + 0.5) * width;
        const y = (-this._projVec.y * 0.5 + 0.5) * height;
        item.el.style.left = `${x.toFixed(1)}px`;
        item.el.style.top = `${y.toFixed(1)}px`;
        item.el.style.opacity = x > 10 && x < width - 10 && y > 10 && y < height - 10 ? "1" : "0";
      }
    }
  }
}
