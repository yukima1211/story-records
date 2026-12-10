import { HOLD, wrapFrame } from '../data/player';
import { RECORD_MAP } from '../data/records';
import type { RecordId } from '../data/types';

// ───────────────────────────────────────────────────────────
//  One short melody, in two halves.
//
//  Each record holds the temari for half of its loop. While it does, it
//  sings its half of one lullaby (a note every third plate):
//    bottom records — the call   A  D  B  A  F♯ E   (ends open)
//    top records    — the answer F♯ A  B  A  F♯ D   (comes home)
//  Alone, a record sings the call and waits. Stacked at the ring, call and
//  answer follow each other and the melody is whole — and it loops for as
//  long as the platter turns. At the mirror the two halves sound together,
//  and they are written to harmonise.
// ───────────────────────────────────────────────────────────

const N = { D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440, B4: 493.88, D5: 587.33 };
/** one note per three frames of the temari's half-loop (index = j / 3) */
const CALL = [N.A4, N.D5, N.B4, N.A4, N.Fs4, N.E4];
const ANSWER = [N.Fs4, N.A4, N.B4, N.A4, N.Fs4, N.D4];
const STEP = HOLD / CALL.length;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private pad: GainNode | null = null;
  private masterLevel = 0.7;

  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  start() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 2.5;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.gain.setTargetAtTime(this.masterLevel, ctx.currentTime, 1.5);
    this.master.connect(comp).connect(ctx.destination);

    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    // a long, dark hall
    const conv = ctx.createConvolver();
    conv.buffer = this.impulse(4.8);
    const dark = ctx.createBiquadFilter();
    dark.type = 'lowpass';
    dark.frequency.value = 3200;
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.6;
    this.bus.connect(conv).connect(dark).connect(this.wet).connect(this.master);

    const len = Math.floor(ctx.sampleRate * 0.5);
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // the pad: a low open fifth (D2 · A2 · D3), barely there
    const pad = ctx.createGain();
    pad.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.connect(pad).connect(this.bus);
    for (const [f, a] of [
      [73.42, 1],
      [110, 0.55],
      [146.83, 0.3],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = a;
      // slow breathing
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + Math.random() * 0.04;
      const lg = ctx.createGain();
      lg.gain.value = 0.25 * a;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(lp);
      o.start();
      lfo.start();
    }
    this.pad = pad;
  }

  private impulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  setMaster(level: number, muted: boolean) {
    this.masterLevel = muted ? 0 : level;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.masterLevel, this.ctx.currentTime, 0.15);
  }

  /** the low pad breathes in while the platter turns */
  setPad(active: boolean, speed: number) {
    if (!this.ctx || !this.pad) return;
    this.pad.gain.setTargetAtTime(active ? 0.028 * Math.min(1.2, 0.6 + speed * 0.4) : 0, this.ctx.currentTime, 1.4);
  }

  /** plate k of record id passes the window: it sings its note of the melody, if it has one */
  note(id: RecordId, k: number, speed: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const cfg = RECORD_MAP[id];
    const j = wrapFrame(k - cfg.balloon);
    if (j >= HOLD || j % STEP !== 0) return;
    const bottom = cfg.tier === 'core';
    const freq = (bottom ? CALL : ANSWER)[j / STEP];
    const last = j === HOLD - STEP;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const decay = (last ? 2.2 : 1.4) / Math.sqrt(Math.max(0.4, speed));

    const out = ctx.createGain();
    out.gain.value = bottom ? 0.07 : 0.06;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = bottom ? 3000 : 2200;
    lp.connect(out).connect(this.bus);
    // bottom: a music box. top: a small bowl — the same melody, two voices
    const partials: [number, number][] = bottom
      ? [
          [1, 1],
          [2, 0.22],
          [3, 0.05],
        ]
      : [
          [1, 1],
          [2.01, 0.12],
          [2.76, 0.06],
        ];
    partials.forEach(([m, a], i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * m;
      const g = ctx.createGain();
      const atk = bottom ? 0.006 : 0.03;
      const len = decay / (1 + i * 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(a, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + atk + len);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + atk + len + 0.05);
    });
  }

  /** a low bell when the two halves meet */
  chime(intensity = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.05;
    [146.83, 220, 293.66].forEach((f, i) => {
      const t = t0 + i * 0.18;
      [1, 2.4].forEach((m, k) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * m;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime((k ? 0.012 : 0.05) * intensity, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 4 / (k + 1));
        o.connect(g).connect(this.bus);
        o.start(t);
        o.stop(t + 4.2);
      });
    });
  }

  /** the weight of the glass cover moving */
  thud(intensity = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12 * intensity, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 1.7);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 500;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.05 * intensity, t + 0.3);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    src.connect(f).connect(ng).connect(this.bus);
    src.start(t, 0, 0.5);
  }

  /** a small, dry mechanical click for the deck controls */
  click() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600;
    bp.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.3, 0.06);
  }

  dispose() {
    void this.ctx?.close();
    this.ctx = null;
  }
}
