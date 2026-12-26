import * as THREE from "three";
import {
  BRIDGE_SPECS,
  RENDERS,
  HOTSPOTS,
  CAMERA_PRESETS,
  MOOD_PRESETS,
  MATERIAL_THEMES
} from "./data.js?v=94";
import { LIGHT_SCHEMES } from "./look30.js?v=94";
import { ICONS } from "./icons.js?v=94";

const C41 = Math.cos((41 * Math.PI) / 180);
const S41 = Math.sin((41 * Math.PI) / 180);
function rotLocal(lx, ly, lz) {
  return [+(lx * C41 + ly * S41).toFixed(2), lz, +(lx * S41 - ly * C41).toFixed(2)];
}

const DIM_CALLOUTS = [
  { pos: rotLocal(0, 0, 12.2), htmlZh: "跨 E44 主跨 <strong>208m</strong> · 桥面宽 <strong>~6.6m</strong>", htmlEn: "Main Span <strong>208m</strong> · Width <strong>~6.6m</strong>" },
  { pos: rotLocal(-12, 2, 22.0), htmlZh: "日晷拱顶离地 <strong>~20.5m</strong>", htmlEn: "Sundial Arch <strong>~20.5m</strong> above ground" },
  { pos: rotLocal(78, -10, 14.0), htmlZh: "东侧看台展宽 <strong>~19.7m</strong>", htmlEn: "East Theatre <strong>~19.7m</strong> Wide" },
  { pos: rotLocal(-78, 12, 13.5), htmlZh: "西侧观景台展宽 <strong>~22.9m</strong>", htmlEn: "West Terrace <strong>~22.9m</strong> Wide" },
  { pos: rotLocal(65, -120, 6.5), htmlZh: "Z形中线总长 <strong>~732m</strong>", htmlEn: "Centreline <strong>~732m</strong>" },
  { pos: [250, 845, -2745], htmlZh: "哈利法塔 <strong>828m</strong> · 距桥 2.76km", htmlEn: "Burj Khalifa <strong>828m</strong> · 2.76km NNE" },
  { pos: [400, 35, -1350], htmlZh: "迪拜运河 · 商业湾 (距桥 1.4km)", htmlEn: "Dubai Water Canal (1.4km N)" }
];

// Time-of-day stops on the dial, mapped to the mood presets
// short names so materials and night lights fit on one row (the full name is the tooltip)
const MAT_SHORT = { uhpc: ["珍珠白", "Pearl"], titanium: ["钛金属", "Titanium"], sandstone: ["沙漠砂岩", "Sandstone"], plaster: ["纯白模型", "Plaster"] };
const LIGHT_SHORT = { dual: ["黄蓝", "Dual"], star: ["星光", "Star"], white: ["纯白", "White"], blue: ["纯蓝", "Blue"] };
const TIME_STOPS = [
  { mood: "sunrise", hour: 9, clock: "09:00", zh: "晨曦破晓 · 早上", en: "Dawn Mist · Morning", shortZh: "早上", shortEn: "Morning", glow: "rgba(150,196,236,.30)", veil: "rgba(190,214,236,.55)" },
  { mood: "noon", hour: 12.5, clock: "12:30", zh: "晴空正午 · 中午", en: "Clear Noon", shortZh: "中午", shortEn: "Noon", glow: "rgba(120,190,255,.30)", veil: "rgba(225,238,250,.55)" },
  { mood: "sunset", hour: 18.5, clock: "18:30", zh: "日落金辉 · 傍晚", en: "Golden Sunset · Dusk", shortZh: "傍晚", shortEn: "Dusk", glow: "rgba(246,170,96,.32)", veil: "rgba(246,170,96,.5)" },
  { mood: "night", hour: 21, clock: "21:00", zh: "前夜流光 · 夜晚", en: "Blue Hour · Night", shortZh: "夜晚", shortEn: "Night", glow: "rgba(96,126,255,.30)", veil: "rgba(40,60,140,.55)" }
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

    this.timeMood = this.app.currentMoodId || "night";
    this.buildControls();
    this.buildTimeDial();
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
    Object.values(MOOD_PRESETS).filter((m) => !TIME_STOPS.some((t) => t.mood === m.id)).forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (m.id === this.app.currentMoodId ? " active" : "");
      btn.dataset.mood = m.id;
      btn.innerHTML = `<span class="seg-ico mood-ico mood-${m.id}">${ICONS[m.id] || ""}</span><span class="seg-txt">${this.t(m.labelZh, m.labelEn)}</span>`;
      btn.addEventListener("click", () => {
        // toggle: a second press returns to the time of day on the dial
        this.setMood(this.app.currentMoodId === m.id ? this.timeMood || "night" : m.id);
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
      btn.innerHTML = `<span class="swatch" style="background:${mt.swatch}"></span><span>${this.t(MAT_SHORT[mt.id]?.[0], MAT_SHORT[mt.id]?.[1]) || full.split(/\s*\+\s*/)[0]}</span>`;
      btn.addEventListener("click", () => {
        this.setActiveSegment(matWrap, btn);
        this.app.applyMaterialTheme(mt.id);
      });
      matWrap.appendChild(btn);
    });

    // V30: night light schemes; choosing one also switches to night
    const lightWrap = document.getElementById("light-buttons");
    lightWrap.innerHTML = "";
    Object.values(LIGHT_SCHEMES).forEach((ls) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (ls.id === (this.app.look?.scheme || "dual") ? " active" : "");
      btn.dataset.light = ls.id;
      btn.title = this.t(ls.labelZh, ls.labelEn);
      btn.innerHTML = `<span class="swatch" style="background:${ls.dot}"></span><span>${this.t(...LIGHT_SHORT[ls.id])}</span>`;
      btn.addEventListener("click", () => this.app.setLightScheme(ls.id));
      lightWrap.appendChild(btn);
    });

    // V7: sliding gold glider behind the active segment of each group
    [camWrap, moodWrap, matWrap, lightWrap].forEach((wrap) => {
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

  refreshLightButtons() {
    const wrap = document.getElementById("light-buttons");
    if (!wrap) return;
    wrap.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.light === this.app.look.scheme));
    wrap.closest(".light-row").classList.toggle("is-day", this.app.currentMoodId !== "night");
    this.updateGliders();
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

  // ---------------------------------------------------------------------------
  // Time-of-day dial (bottom right): a sundial ring, noon at the top, midnight at
  // the bottom; the stops drive the old mood presets.
  // ---------------------------------------------------------------------------
  setMood(id) {
    this.app.applyMood(id);
    if (TIME_STOPS.some((t) => t.mood === id)) this.timeMood = id;
    const wrap = document.getElementById("mood-buttons");
    wrap.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.mood === id));
    this.refreshLightButtons();
    this.refreshTimeDial(true);
    const veil = document.getElementById("time-veil");
    if (veil) {
      const st = TIME_STOPS.find((t) => t.mood === id);
      veil.style.setProperty("--veil", st ? st.veil : "rgba(235,232,226,0.5)");
      veil.classList.remove("go"); void veil.offsetWidth; veil.classList.add("go");
    }
  }

  buildTimeDial() {
    const host = document.getElementById("time-dial");
    if (!host) return;
    const R = 66, C = 90; // ring radius and centre in a 180 box
    const pt = (h, r) => {
      const a = ((h - 12) / 24) * Math.PI * 2; // 12:00 at the top, clockwise
      return [C + Math.sin(a) * r, C - Math.cos(a) * r];
    };
    let ticks = "";
    for (let i = 0; i < 96; i++) {
      const h = i / 4, major = i % 12 === 0, mid = i % 4 === 0;
      const [x1, y1] = pt(h, R + 9), [x2, y2] = pt(h, R + (major ? 16 : mid ? 13 : 11));
      ticks += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" class="${major ? "tk-maj" : mid ? "tk-mid" : "tk-min"}"/>`;
    }
    let nums = "";
    [0, 6, 12, 18].forEach((h) => {
      const [x, y] = pt(h, R - 12);
      nums += `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" class="td-num">${String(h).padStart(2, "0")}</text>`;
    });
    let stops = "";
    TIME_STOPS.forEach((t) => {
      const [x, y] = pt(t.hour, R);
      stops += `<g class="td-stop" data-mood="${t.mood}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><circle r="11" class="td-hit"/><circle r="3.4" class="td-node"/></g>`;
    });
    host.innerHTML = `
      <svg class="td-svg" viewBox="0 0 180 180" aria-hidden="true">
        <defs>
          <linearGradient id="tdRing" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f6d28f"/><stop offset=".42" stop-color="#e8955a"/>
            <stop offset=".62" stop-color="#5a5fa8"/><stop offset="1" stop-color="#1c2b66"/>
          </linearGradient>
          <radialGradient id="tdFace" cx=".5" cy=".38" r=".7">
            <stop offset="0" stop-color="var(--td-glow, rgba(244,223,176,.18))"/><stop offset="1" stop-color="rgba(6,8,15,0)"/>
          </radialGradient>
          <filter id="tdBlur" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3"/></filter>
        </defs>
        <circle cx="90" cy="90" r="${R + 20}" class="td-bezel"/>
        <circle cx="90" cy="90" r="${R - 2}" fill="url(#tdFace)" class="td-face"/>
        <g class="td-ticks">${ticks}</g>
        <circle cx="90" cy="90" r="${R}" class="td-track"/>
        <circle cx="90" cy="90" r="${R}" class="td-ring" stroke="url(#tdRing)"/>
        <line x1="${C - R - 2}" y1="90" x2="${C - R + 6}" y2="90" class="td-hz"/><line x1="${C + R - 6}" y1="90" x2="${C + R + 2}" y2="90" class="td-hz"/>
        <g class="td-num-g">${nums}</g>
        <path class="td-sweep" d=""/>
        <g class="td-stops">${stops}</g>
        <g class="td-orb"><circle r="10" class="td-orb-halo" filter="url(#tdBlur)"/><circle r="5.6" class="td-orb-core"/><path class="td-moon" d="M1.6 -5.2 A5.4 5.4 0 1 0 5.3 1.9 A4.3 4.3 0 1 1 1.6 -5.2Z"/></g>
      </svg>
      <div class="td-center">
        <div class="td-eyebrow"></div>
        <div class="td-time"></div>
        <div class="td-label"></div>
      </div>
      <div class="td-chips"></div>`;
    this._td = { host, R, C, pt, hour: (TIME_STOPS.find((t) => t.mood === this.timeMood) || TIME_STOPS[TIME_STOPS.length - 1]).hour, raf: 0 };
    host.querySelectorAll(".td-stop").forEach((g) => g.addEventListener("click", (e) => { e.stopPropagation(); this.setMood(g.dataset.mood); }));
    // drag the orb round the ring; release snaps to the nearest stop
    const svg = host.querySelector(".td-svg");
    const hourAt = (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 180 - C, y = ((e.clientY - r.top) / r.height) * 180 - C;
      let h = (Math.atan2(x, -y) / (Math.PI * 2)) * 24 + 12;
      return (h + 24) % 24;
    };
    let drag = false;
    svg.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".td-stop")) return;
      drag = true; svg.setPointerCapture(e.pointerId); host.classList.add("dragging");
      this.drawTimeDial(hourAt(e), true);
    });
    svg.addEventListener("pointermove", (e) => { if (drag) this.drawTimeDial(hourAt(e), true); });
    const end = (e) => {
      if (!drag) return;
      drag = false; host.classList.remove("dragging");
      const h = hourAt(e);
      const d = (a, b) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b));
      const best = TIME_STOPS.reduce((m, t) => (d(t.hour, h) < d(m.hour, h) ? t : m), TIME_STOPS[0]);
      this.setMood(best.mood);
    };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    this.refreshTimeDial();
  }

  drawTimeDial(hour, live = false) {
    const td = this._td; if (!td) return;
    td.shown = hour;
    const [x, y] = td.pt(hour, td.R);
    const orb = td.host.querySelector(".td-orb");
    orb.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    const day = hour > 6.4 && hour < 18.9;
    orb.classList.toggle("is-moon", !day);
    // lit arc from sunrise (06:00) to the orb
    const a0 = 6, a1 = hour >= 6 ? hour : hour + 24;
    const [sx, sy] = td.pt(a0, td.R), large = a1 - a0 > 12 ? 1 : 0;
    td.host.querySelector(".td-sweep").setAttribute("d", `M${sx.toFixed(2)} ${sy.toFixed(2)} A${td.R} ${td.R} 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}`);
    if (live) {
      const hh = Math.floor(hour), mm = Math.round(((hour - hh) * 60) / 5) * 5;
      td.host.querySelector(".td-time").textContent = `${String(hh % 24).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
    }
  }

  refreshTimeDial(animate = false) {
    const td = this._td; if (!td) return;
    const host = td.host;
    const white = !TIME_STOPS.some((t) => t.mood === this.app.currentMoodId);
    const st = TIME_STOPS.find((t) => t.mood === this.timeMood) || TIME_STOPS[TIME_STOPS.length - 1];
    host.classList.toggle("is-white", white);
    host.style.setProperty("--td-glow", st.glow);
    host.dataset.mood = st.mood;
    host.querySelectorAll(".td-stop").forEach((g) => g.classList.toggle("active", !white && g.dataset.mood === st.mood));
    host.querySelector(".td-eyebrow").textContent = this.t("时 刻", "TIME OF DAY");
    host.querySelector(".td-time").textContent = white ? this.t("白模", "MODEL") : st.clock;
    host.querySelector(".td-label").textContent = white ? this.t("建筑推敲模型", "White Massing") : this.t(st.zh, st.en);
    const chips = host.querySelector(".td-chips");
    chips.innerHTML = TIME_STOPS.map((t) => `<button type="button" class="td-chip${!white && t.mood === st.mood ? " active" : ""}" data-mood="${t.mood}"><span class="td-chip-t">${t.clock}</span><span class="td-chip-l">${this.t(t.shortZh, t.shortEn)}</span></button>`).join("");
    chips.querySelectorAll(".td-chip").forEach((b) => b.addEventListener("click", () => this.setMood(b.dataset.mood)));
    const target = st.hour;
    cancelAnimationFrame(td.raf);
    if (!animate || td.shown == null) { this.drawTimeDial(target); return; }
    // time only runs forward: sweep clockwise from where the orb is
    const from = td.shown;
    let delta = (target - from + 24) % 24;
    if (delta === 0) { this.drawTimeDial(target); return; }
    const t0 = performance.now(), dur = 900 + delta * 45;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      this.drawTimeDial((from + delta * e) % 24);
      if (k < 1) td.raf = requestAnimationFrame(step);
    };
    td.raf = requestAnimationFrame(step);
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
        (r) => `<div class="spec-row"><span class="k">${this.t(r.labelZh, r.labelEn)}</span><span class="v">${this.t(r.value, r.valueEn || r.value)}</span></div>`
      )
      .join("");
    prEl.innerHTML = BRIDGE_SPECS.proposed
      .map(
        (r) => `<div class="spec-row"><span class="k">${this.t(r.labelZh, r.labelEn)}</span><span class="v">${this.t(r.value, r.valueEn || r.value)}</span></div>`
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
    if (hs.id === "night-pulse") this.setMood("night");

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
    document.getElementById("detail-render-label").textContent = this.t(renderObj.slide, renderObj.slideEn || renderObj.slide);

    const sw = document.getElementById("render-switcher");
    sw.innerHTML = "";
    hs.renderIds.forEach((rid, i) => {
      const rItem = RENDERS.find((r) => r.id === rid);
      if (!rItem) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "render-mini-btn" + (i === this.activeDetailRenderIdx ? " active" : "");
      b.textContent = this.t(rItem.slide, rItem.slideEn || rItem.slide);
      b.addEventListener("click", () => {
        this.activeDetailRenderIdx = i;
        this.renderDetailCard();
      });
      sw.appendChild(b);
    });
  }

  galleryList() {
    const f = this.galleryFilter || "all";
    return RENDERS.map((r, i) => i).filter((i) => f === "all" || (RENDERS[i].group || "day") === f);
  }

  buildModalThumbs() {
    const strip = document.getElementById("modal-thumbs");
    strip.innerHTML = "";
    RENDERS.forEach((r, idx) => {
      const div = document.createElement("div");
      div.className = "thumb-item";
      div.dataset.group = r.group || "day";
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
      ["day", "日出与白天", "Sunrise & Day"],
      ["dusk", "黄昏", "Dusk"],
      ["night", "夜景灯光", "Night Lighting"],
      ["site", "现状与区位", "Site & Context"]
    ];
    tabs.innerHTML = "";
    cats.forEach(([id, zh, en]) => {
      const n = id === "all" ? RENDERS.length : RENDERS.filter((r) => (r.group || "day") === id).length;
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
    this.buildModalThumbs();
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
    document.getElementById("modal-slide-badge").textContent = `${pos} / ${list.length} · ${this.t(r.slide, r.slideEn || r.slide)}`;
    document.getElementById("modal-title").textContent = this.t(r.titleZh, r.titleEn);
    document.getElementById("modal-desc").textContent = this.t(r.descZh, r.descEn);

    const vb = document.getElementById("modal-view3d");
    vb.style.display = r.view ? "" : "none";
    vb.onclick = () => this.openIn3D(r);

    document.querySelectorAll("#modal-thumbs .thumb-item").forEach((el, i) => {
      el.classList.toggle("active", i === this.modalIndex);
      if (i === this.modalIndex) {
        el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    });
    this.modal.classList.remove("hidden");
  }

  // leave the gallery and stand where the rendering was taken
  openIn3D(r) {
    if (!r?.view) return;
    this.modal.classList.add("hidden");
    this.detailCard.classList.add("closed");
    this.hotspotElements.forEach((item) => item.el.classList.remove("selected"));
    document.querySelectorAll("#camera-buttons .seg-btn").forEach((b) => b.classList.remove("active"));
    this.updateGliders();
    this.app.showRenderView(r.view);
  }

  bindEvents() {
    document.getElementById("detail-view3d").addEventListener("click", (e) => {
      e.stopPropagation();
      const rid = this.activeHotspot?.renderIds[this.activeDetailRenderIdx];
      this.openIn3D(RENDERS.find((r) => r.id === rid));
    });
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
      document.body.classList.toggle("dims-on", this.dimsVisible);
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
    this.refreshLightButtons();
    this.refreshTimeDial();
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
