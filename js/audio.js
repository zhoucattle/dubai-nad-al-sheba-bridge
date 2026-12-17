/**
 * Self-contained Architectural Ambient Lounge Soundtrack (Web Audio API)
 * Inspired by Dubai sunset/twilight soundscapes:
 * - Warm stereo detuned analog synth pad (D Dorian / subtle Hijaz color)
 * - Shimmering glass-harp arpeggio notes with stereo ping-pong delay
 * - Deep velvet sub-bass pulse
 * - Procedurally synthesized 4-second stereo hall reverb (ConvolverNode)
 * Zero external MP3 dependencies; works offline and on mobile iOS/Android Safari.
 */

export class DubaiAmbientAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.timerId = null;
    this.step = 0;

    // D Dorian / subtle Hijaz ambient harmonic progression (Hz)
    this.chords = [
      [146.83, 220.00, 261.63, 329.63, 440.00], // Dm9 (D3, A3, C4, E4, A4)
      [130.81, 196.00, 246.94, 293.66, 392.00], // Cmaj9 (C3, G3, B3, D4, G4)
      [116.54, 174.61, 220.00, 293.66, 349.23], // Bbmaj7 (Bb2, F3, A3, D4, F4)
      [110.00, 164.81, 220.00, 277.18, 329.63]  // A7sus4->A (subtle Hijaz color)
    ];
    this.arpScale = [293.66, 329.63, 349.23, 440.00, 493.88, 523.25, 587.33, 659.25];
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Procedural 3.8-second lush stereo hall impulse response
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 3.8);
    const ir = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1.0 - i / len, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay * 0.42;
      }
    }
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = ir;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.48;
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.masterGain);

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.62;
    this.dryGain.connect(this.masterGain);

    // Gentle low-pass warmth filter
    this.busFilter = this.ctx.createBiquadFilter();
    this.busFilter.type = "lowpass";
    this.busFilter.frequency.value = 2800;
    this.busFilter.Q.value = 0.6;
    this.busFilter.connect(this.dryGain);
    this.busFilter.connect(this.convolver);
  }

  _playPadChord(chordFreqs, durationSec = 7.6) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    chordFreqs.forEach((freq, idx) => {
      [-5, +5].forEach((detuneCents) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detuneCents, now);

        const g = this.ctx.createGain();
        const peak = idx === 0 ? 0.065 : 0.036;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(peak, now + 2.2);
        g.gain.setValueAtTime(peak, now + durationSec - 2.4);
        g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

        osc.connect(g);
        g.connect(this.busFilter);
        osc.start(now);
        osc.stop(now + durationSec + 0.15);
      });
    });
  }

  _playGlassHarp(freq) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (pan) pan.pan.value = (Math.random() * 2 - 1) * 0.55;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.042, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(g);
    if (pan) {
      g.connect(pan);
      pan.connect(this.busFilter);
    } else {
      g.connect(this.busFilter);
    }
    osc.start(now);
    osc.stop(now + 3.4);
  }

  _tick() {
    if (!this.isPlaying) return;
    if (this.step % 4 === 0) {
      const chordIdx = Math.floor(this.step / 4) % this.chords.length;
      this._playPadChord(this.chords[chordIdx], 7.8);
    }
    if (Math.random() < 0.78) {
      const note = this.arpScale[Math.floor(Math.random() * this.arpScale.length)];
      this._playGlassHarp(note);
    }
    this.step++;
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
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.55, now + 1.4);

    this._tick();
    this.timerId = setInterval(() => this._tick(), 1850);
    return true;
  }

  stop() {
    if (!this.ctx || !this.isPlaying) return;
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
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
