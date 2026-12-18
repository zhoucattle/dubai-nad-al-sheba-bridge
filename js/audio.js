/**
 * "Skyline Drive": an original deep-house / lounge piece in an international, contemporary style,
 * synthesised live with the Web Audio API (no third-party recording, free to publish, works offline).
 * - 118 BPM, A minor: Am9 - Fmaj9 - Cmaj9 - G6/9
 * - four-on-the-floor kick with sidechain "pumping" on the pads, bass and keys
 * - off-beat open hats, soft 16th hats, clap on 2 and 4
 * - warm detuned-saw pad, FM electric-piano stabs, sub + filtered bass
 * - plucked arpeggio lead through a dotted-eighth delay
 * - 32-bar form: intro, groove, full, lead, breakdown, return
 */

const BPM = 118;
const BEAT = 60 / BPM;
const STEP = BEAT / 4; // sixteenth
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// chords (MIDI notes) and bass roots, one per bar, 4-bar loop
const CHORDS = [
  [57, 60, 64, 67, 71], // Am9   A C E G B
  [53, 57, 60, 64, 67], // Fmaj9 F A C E G
  [48, 55, 59, 62, 64], // Cmaj9 C G B D E
  [55, 59, 62, 64, 69] // G6/9  G B D E A
];
const ROOTS = [33, 29, 36, 31]; // A1 F1 C2 G1
// bass rhythm in 16ths: [step, length in steps, octave offset]
const BASS = [[0, 3, 0], [3, 1, 12], [6, 2, 0], [10, 2, 0], [12, 1, 12], [14, 2, 0]];
// e-piano stab rhythm (16th steps)
const KEYS = [2, 7, 10, 15];
// arpeggio over the chord tones (index into chord, +12 for the octave above)
const ARP = [0, 2, 4, 3, 1, 4, 2, 5];

export class DubaiAmbientAudio {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.isPlaying = false;
    this.timerId = null;
  }

  _initContext() {
    if (this.ctx && this.masterGain) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.2;
    this.masterGain.connect(comp);
    comp.connect(ctx.destination);

    // plate-like reverb
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * 2.8);
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.6) * 0.35;
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.26;
    this.reverb.connect(wet);
    wet.connect(this.masterGain);

    this.noise = ctx.createBuffer(1, rate, rate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < rate; i++) nd[i] = Math.random() * 2 - 1;
  }

  // a fresh bus per play session, so notes scheduled before a stop never leak into the next start
  _newBus() {
    const ctx = this.ctx;
    if (this.bus) {
      try {
        this.bus.disconnect();
        this.duck.disconnect();
      } catch {}
    }
    this.bus = ctx.createGain(); // drums, straight to the mix
    this.bus.connect(this.masterGain);
    this.duck = ctx.createGain(); // sidechained instruments
    this.duck.connect(this.masterGain);
    this.duck.connect(this.reverb);
    // dotted-eighth delay for the lead
    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const dlp = ctx.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 3200;
    this.delay.connect(dlp);
    dlp.connect(fb);
    fb.connect(this.delay);
    const dwet = ctx.createGain();
    dwet.gain.value = 0.3;
    dlp.connect(dwet);
    dwet.connect(this.duck);
  }

  _pan(node, pan, dest) {
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = pan;
      node.connect(p);
      p.connect(dest);
    } else node.connect(dest);
  }

  _pump(t) {
    // sidechain: dip the pads / bass / keys on every kick
    const g = this.duck.gain;
    g.setValueAtTime(0.3, t);
    g.linearRampToValueAtTime(1.0, t + BEAT * 0.62);
  }

  _kick(t, vol = 0.75) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g);
    g.connect(this.bus);
    o.start(t);
    o.stop(t + 0.45);
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 3000;
    const ng = c.createGain();
    ng.gain.setValueAtTime(vol * 0.12, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    n.connect(hp);
    hp.connect(ng);
    ng.connect(this.bus);
    n.start(t, Math.random() * 0.5, 0.02);
  }

  _hat(t, open, vol) {
    const c = this.ctx;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = open ? 7200 : 8800;
    const g = c.createGain();
    const d = open ? 0.16 : 0.035;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    n.connect(hp);
    hp.connect(g);
    this._pan(g, open ? 0.18 : -0.22, this.bus);
    n.start(t, Math.random() * 0.8, d + 0.02);
  }

  _clap(t, vol) {
    const c = this.ctx;
    for (let k = 0; k < 3; k++) {
      const n = c.createBufferSource();
      n.buffer = this.noise;
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1500;
      bp.Q.value = 0.9;
      const g = c.createGain();
      const tk = t + k * 0.011;
      const d = k === 2 ? 0.18 : 0.03;
      g.gain.setValueAtTime(vol, tk);
      g.gain.exponentialRampToValueAtTime(0.001, tk + d);
      n.connect(bp);
      bp.connect(g);
      g.connect(this.bus);
      g.connect(this.reverb);
      n.start(tk, Math.random() * 0.8, d + 0.02);
    }
  }

  _bass(t, note, len, vol = 0.32) {
    const c = this.ctx;
    const f = midi(note);
    const sub = c.createOscillator();
    sub.type = "sine";
    sub.frequency.value = f;
    const saw = c.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = f;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 4;
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + len * 0.8);
    const g = c.createGain();
    const sg = c.createGain();
    sg.gain.value = 0.22;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + len * 0.75);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    sub.connect(g);
    saw.connect(sg);
    sg.connect(lp);
    lp.connect(g);
    g.connect(this.duck);
    sub.start(t);
    saw.start(t);
    sub.stop(t + len + 0.02);
    saw.stop(t + len + 0.02);
  }

  _pad(t, notes, len, vol = 0.05) {
    const c = this.ctx;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(700, t);
    lp.frequency.linearRampToValueAtTime(1900, t + len * 0.5);
    lp.frequency.linearRampToValueAtTime(900, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.35);
    g.gain.setValueAtTime(vol, t + len - 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + len + 0.25);
    lp.connect(g);
    g.connect(this.duck);
    notes.forEach((n, i) => {
      for (const det of [-7, 7]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = midi(n);
        o.detune.value = det + (i % 2 ? 3 : -3);
        const og = c.createGain();
        og.gain.value = 0.5;
        o.connect(og);
        this._pan(og, det > 0 ? 0.35 : -0.35, lp);
        o.start(t);
        o.stop(t + len + 0.3);
      }
    });
  }

  _epiano(t, notes, vol = 0.05) {
    // two-operator FM, a classic electric-piano colour
    const c = this.ctx;
    notes.forEach((n, i) => {
      const f = midi(n);
      const car = c.createOscillator();
      car.frequency.value = f;
      const mod = c.createOscillator();
      mod.frequency.value = f;
      const mg = c.createGain();
      mg.gain.setValueAtTime(f * 1.6, t);
      mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.4);
      mod.connect(mg);
      mg.connect(car.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      car.connect(g);
      this._pan(g, (i - 2) * 0.15, this.duck);
      car.start(t);
      mod.start(t);
      car.stop(t + 0.75);
      mod.stop(t + 0.75);
    });
  }

  _pluck(t, note, vol = 0.07) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = "square";
    o.frequency.value = midi(note);
    const o2 = c.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = midi(note + 12);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 6;
    lp.frequency.setValueAtTime(4200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.22);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    const g2 = c.createGain();
    g2.gain.value = 0.4;
    o.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    this._pan(g, 0.12, this.duck);
    g.connect(this.delay);
    o.start(t);
    o2.start(t);
    o.stop(t + 0.35);
    o2.stop(t + 0.35);
  }

  _riser(t, len) {
    const c = this.ctx;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(7000, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + len * 0.95);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.05);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.bus);
    g.connect(this.reverb);
    n.start(t);
    n.stop(t + len + 0.1);
  }

  _scheduleBar(bar, t) {
    // 0-3 intro (pad, hats) | 4-7 groove (+kick, bass) | 8-15 full (+keys, clap)
    // 16-23 lead (+arp) | 24-27 breakdown (pad + arp, no kick) | 28-31 return (everything)
    const ci = bar % 4;
    const chord = CHORDS[ci];
    const groove = (bar >= 4 && bar < 24) || bar >= 28;
    const full = (bar >= 8 && bar < 24) || bar >= 28;
    const arp = bar >= 16;
    const hats16 = bar >= 8 && bar < 24;
    const intro = bar < 4;
    const breakdown = bar >= 24 && bar < 28;

    this._pad(t, chord, BEAT * 4, intro || breakdown ? 0.06 : 0.045);
    for (let b = 0; b < 4; b++) {
      const tb = t + b * BEAT;
      if (groove) {
        this._kick(tb);
        this._pump(tb);
      }
      if (full && (b === 1 || b === 3)) this._clap(tb, 0.32);
      this._hat(tb + BEAT / 2, true, intro ? 0.05 : 0.085);
      if (hats16) {
        this._hat(tb + STEP, false, 0.03);
        this._hat(tb + 3 * STEP, false, 0.035);
      }
    }
    if (groove) {
      for (const [s, l, oct] of BASS) this._bass(t + s * STEP, ROOTS[ci] + oct, l * STEP * 0.95);
    }
    if (full) {
      for (const s of KEYS) this._epiano(t + s * STEP, chord.slice(1), 0.032);
    }
    if (arp) {
      const tones = chord.concat(chord.map((n) => n + 12));
      for (let s = 0; s < 16; s += 2) {
        const k = ARP[(s / 2) % ARP.length];
        this._pluck(t + s * STEP, tones[k] + 12, breakdown ? 0.06 : 0.05);
      }
    }
    if (bar === 27) this._riser(t, BEAT * 4);
  }

  _tick() {
    if (!this.isPlaying) return;
    const ahead = this.ctx.currentTime + 0.35;
    while (this.nextBarTime < ahead) {
      this._scheduleBar(this.bar, this.nextBarTime);
      this.bar = (this.bar + 1) % 32;
      this.nextBarTime += 4 * BEAT;
    }
  }

  // offline test helper: schedule bars [from, to) starting at time t0
  scheduleRange(from, to, t0 = 0.05) {
    this._initContext();
    this._newBus();
    this.masterGain.gain.value = 0.42;
    for (let b = from; b < to; b++) this._scheduleBar(b % 32, t0 + (b - from) * 4 * BEAT);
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
    this.masterGain.gain.exponentialRampToValueAtTime(0.42, now + 1.5);
    this.bar = 0;
    this.nextBarTime = now + 0.1;
    this._tick();
    this.timerId = setInterval(() => this._tick(), 60);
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
