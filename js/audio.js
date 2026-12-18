/**
 * "Nad Al Sheba Nights": an original Khaleeji / Arabic lounge piece, synthesised live with the Web Audio API.
 * - Maqam Hijaz on D (D Eb F# G A Bb C D), the scale most associated with Gulf and Arabic music
 * - Oud: plucked-string (Karplus-Strong) synthesis, melody and low ostinato
 * - Ney: breathy reed flute with vibrato for the long melodic lines
 * - Qanun: fast tremolo runs at phrase ends
 * - Darbuka (dum / tek / ka) playing the classic maqsum rhythm, plus riq jingles
 * - Low D-A drone and a short hall reverb
 * Composed for this page (no third-party recording), so it is free to publish; works offline.
 */

const BPM = 96;
const EIGHTH = 60 / BPM / 2;

// Maqam Hijaz on D over two octaves: idx 0 = D3 ... 7 = D4 ... 14 = D5
const HIJAZ = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08, 261.63];
const SCALE = [];
for (let o = 0; o < 3; o++) HIJAZ.forEach((f) => SCALE.push(f * Math.pow(2, o)));
SCALE.length = 15;

// [scale index or null for rest, length in eighths]
const OUD_A = [
  [7, 2], [8, 1], [9, 1], [10, 2], [11, 2],
  [12, 1], [11, 1], [10, 1], [9, 1], [10, 2], [9, 1], [8, 1],
  [9, 2], [8, 1], [7, 1], [8, 2], [6, 2],
  [7, 6], [null, 2],
  [11, 2], [12, 1], [13, 1], [14, 3], [13, 1],
  [12, 1], [11, 1], [12, 1], [11, 1], [10, 2], [9, 2],
  [10, 1], [9, 1], [8, 1], [9, 1], [8, 2], [7, 1], [6, 1],
  [7, 8]
];
const NEY_B = [
  [11, 8], [12, 4], [13, 4], [14, 8], [12, 4], [11, 4], [10, 8], [9, 4], [8, 4], [9, 8], [7, 8]
];
const OSTINATO = [[0, 1], [7, 1], [0, 1], [7, 1], [1, 1], [7, 1], [0, 2]];
// maqsum over one bar of 8 eighths: D = dum, T = tek, k = soft ka
const MAQSUM = ["D", "T", "k", "T", "D", "k", "T", "k"];

export class DubaiAmbientAudio {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.timerId = null;
    this.ksCache = new Map();
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = (this.ctx = new AudioCtx());

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    this.masterGain.connect(comp);
    comp.connect(ctx.destination);

    // short warm hall
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * 2.4);
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * 0.4;
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    this.reverb.connect(wet);
    wet.connect(this.masterGain);

    this.noise = ctx.createBuffer(1, rate, rate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;
  }

  // a fresh bus per play session, so notes scheduled before a stop never leak into the next start
  _newBus() {
    if (this.bus) {
      try {
        this.bus.disconnect();
      } catch {}
    }
    this.bus = this.ctx.createGain();
    this.bus.connect(this.masterGain);
    this.bus.connect(this.reverb);
  }

  _out(node, pan = 0) {
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      node.connect(p);
      p.connect(this.bus);
    } else node.connect(this.bus);
  }

  // Karplus-Strong plucked string, cached per pitch and damping
  _ksBuffer(freq, dur, damp) {
    const key = freq.toFixed(2) + "|" + dur + "|" + damp;
    if (this.ksCache.has(key)) return this.ksCache.get(key);
    const sr = this.ctx.sampleRate;
    const n = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, n, sr);
    const y = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / freq));
    for (let i = 0; i < N; i++) y[i] = Math.random() * 2 - 1;
    for (let i = N; i < n; i++) y[i] = damp * 0.5 * (y[i - N] + y[i - N + 1]);
    this.ksCache.set(key, buf);
    return buf;
  }

  _pluck(t, freq, vol, { dur = 1.8, damp = 0.994, tone = 2600, pan = 0 } = {}) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._ksBuffer(freq, dur, damp);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = tone;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(lp);
    lp.connect(g);
    this._out(g, pan);
    src.start(t);
    src.stop(t + dur);
  }

  _ney(t, freq, len, vol = 0.085) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(freq * 0.006, t + Math.min(0.9, len * 0.6));
    vib.connect(vg);
    vg.connect(o.frequency);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.14);
    g.gain.setValueAtTime(vol * 0.9, t + len - 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
    o.connect(lp);
    lp.connect(g);
    // breath noise
    const br = ctx.createBufferSource();
    br.buffer = this.noise;
    br.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq * 2;
    bp.Q.value = 6;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.08);
    bg.gain.exponentialRampToValueAtTime(vol * 0.12, t + 0.4);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.2);
    br.connect(bp);
    bp.connect(bg);
    this._out(g, -0.25);
    this._out(bg, -0.25);
    [o, vib, br].forEach((s) => {
      s.start(t);
      s.stop(t + len + 0.35);
    });
  }

  _drum(t, kind, vol = 1) {
    const ctx = this.ctx;
    if (kind === "D") {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42 * vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      o.connect(g);
      this._out(g, 0.05);
      o.start(t);
      o.stop(t + 0.45);
      return;
    }
    // tek / ka: bright slap on the rim
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = kind === "T" ? 3200 : 2400;
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    const v = (kind === "T" ? 0.3 : 0.12) * vol;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "T" ? 0.09 : 0.06));
    n.connect(bp);
    bp.connect(g);
    this._out(g, 0.15);
    n.start(t, Math.random() * 0.5);
    n.stop(t + 0.12);
  }

  _riq(t, vol) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noise;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    n.connect(hp);
    hp.connect(g);
    this._out(g, 0.35);
    n.start(t, Math.random() * 0.5);
    n.stop(t + 0.13);
  }

  _drone(t, len) {
    [73.42, 110.0, 146.83].forEach((f, i) => {
      const o = this.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = i === 1 ? 4 : -3;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      const g = this.ctx.createGain();
      const v = [0.05, 0.03, 0.015][i];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 2.5);
      g.gain.setValueAtTime(v, t + len - 2.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(lp);
      lp.connect(g);
      this._out(g, 0);
      o.start(t);
      o.stop(t + len + 0.1);
    });
  }

  _qanunRun(t) {
    // rising then falling tremolo run over the upper octave
    const idx = [7, 8, 9, 10, 11, 12, 13, 14, 13, 12, 11, 10, 9, 8, 7];
    idx.forEach((k, j) => {
      for (let r = 0; r < 2; r++)
        this._pluck(t + j * EIGHTH * 0.25 + r * EIGHTH * 0.125, SCALE[k] * 2, 0.06, { dur: 0.9, damp: 0.99, tone: 6000, pan: 0.45 });
    });
  }

  // one bar of the 32-bar form: 0-7 oud intro, 8-15 ney + full rhythm, 16-23 oud full, 24-31 ney soft
  _scheduleBar(bar, t) {
    const sec = Math.floor(bar / 8) % 4;
    const inSec = bar % 8;
    if (inSec === 0) this._drone(t, 8 * 8 * EIGHTH + 1.5);

    if (inSec === 0) {
      let tt = t;
      if (sec === 0 || sec === 2) {
        OUD_A.forEach(([k, l]) => {
          if (k !== null) {
            this._pluck(tt, SCALE[k], 0.34, { dur: 1.6 });
            // oud tremolo (risha) on the long notes
            if (l >= 3) for (let r = 1; r < l * 2; r++) this._pluck(tt + r * EIGHTH * 0.5, SCALE[k], 0.11, { dur: 0.6 });
          }
          tt += l * EIGHTH;
        });
      } else {
        NEY_B.forEach(([k, l]) => {
          this._ney(tt, SCALE[k], l * EIGHTH * 0.96, sec === 1 ? 0.09 : 0.07);
          tt += l * EIGHTH;
        });
      }
    }
    if (sec === 1 || sec === 3) {
      let tt = t;
      OSTINATO.forEach(([k, l]) => {
        this._pluck(tt, SCALE[k], 0.16, { dur: 1.0, tone: 1600, pan: 0.2 });
        tt += l * EIGHTH;
      });
    }
    const full = sec === 1 || sec === 2;
    MAQSUM.forEach((hit, i) => {
      const tt = t + i * EIGHTH;
      if (sec === 0) {
        if (inSec >= 2 && hit === "D") this._drum(tt, "D", 0.7);
        if (inSec >= 4 && hit === "T") this._drum(tt, "T", 0.5);
      } else if (sec === 3) {
        if (hit !== "k") this._drum(tt, hit, 0.6);
      } else {
        this._drum(tt, hit, 1.0);
      }
      if (full) {
        this._riq(tt, i % 2 ? 0.03 : 0.05);
        this._riq(tt + EIGHTH * 0.5, 0.022);
      }
    });
    if (inSec === 7 && (sec === 1 || sec === 3)) this._qanunRun(t + 4 * EIGHTH);
  }

  _pump() {
    if (!this.isPlaying) return;
    const ahead = this.ctx.currentTime + 0.3;
    while (this.nextBarTime < ahead) {
      this._scheduleBar(this.bar, this.nextBarTime);
      this.bar = (this.bar + 1) % 32;
      this.nextBarTime += 8 * EIGHTH;
    }
  }

  async start() {
    this._initContext();
    if (!this.ctx) return false;
    if (this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    if (this.ctx.state !== "running") return false;
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this._newBus();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.85, now + 1.2);
    this.bar = 0;
    this.nextBarTime = now + 0.1;
    this._pump();
    this.timerId = setInterval(() => this._pump(), 60);
    return true;
  }

  stop() {
    if (!this.ctx || !this.isPlaying) return;
    this.isPlaying = false;
    clearInterval(this.timerId);
    this.timerId = null;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return await this.start();
  }
}
