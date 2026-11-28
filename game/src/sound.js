// Lullock — sound.js
// All sound is made here, live, with WebAudio oscillators — no audio files,
// no network. A soft low pad hums underneath the night; a gentle bell
// chimes when a ring settles. Nothing is ever loud, and nothing startles.

export class NightSound {
  constructor() {
    this.ctx = null;
    this.padGain = null;
    this.started = false;
  }

  // Browsers only allow audio after a user gesture, so the pad is built
  // lazily on the first click or key press and never before.
  ensureStarted() {
    if (this.started) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      // A context created from a gesture can still start suspended in
      // some browsers; resume it so the first note is actually heard.
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      return;
    }
    this.started = true;

    // The pad: two slow detuned triangle waves a fifth apart, through a
    // low-pass filter so the top end never bites, into a quiet master gain.
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.4;

    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0;
    this.padGain.connect(filter);
    filter.connect(this.ctx.destination);

    const notes = [110.0, 164.81, 220.0]; // A2, E3, A3 — a soft open chord
    for (const freq of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() * 6 - 3);
      const voice = this.ctx.createGain();
      voice.gain.value = 0.16;
      osc.connect(voice);
      voice.connect(this.padGain);
      osc.start();
      // A barely-there slow shimmer, one cycle every ~14 seconds.
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain);
      lfoGain.connect(voice.gain);
      lfo.start();
    }
  }

  // The dimmer calls this every frame with the volume it wants right now;
  // the gain glides there over a second, never jumping.
  setPadVolume(level) {
    if (!this.started || !this.padGain) return;
    const now = this.ctx.currentTime;
    this.padGain.gain.cancelScheduledValues(now);
    this.padGain.gain.setValueAtTime(this.padGain.gain.value, now);
    this.padGain.gain.linearRampToValueAtTime(Math.max(0, level), now + 1.2);
  }

  // One soft bell when a ring settles: a sine at a high, quiet pitch with
  // a slow fade, plus its octave a whisper quieter. Never a click.
  chime() {
    if (!this.started) return;
    const now = this.ctx.currentTime;
    const pitches = [880, 1318.5];
    pitches.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      const peak = i === 0 ? 0.10 : 0.035;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 2.5);
    });
  }

  // The night is over: let the pad fade out over a few seconds.
  fadeOut() {
    this.setPadVolume(0);
  }
}
