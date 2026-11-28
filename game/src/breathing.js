// Lullock — breathing.js
// The closing cue: three slow breaths after the puzzle is done. In for
// four seconds, out for six, the circle swelling and shrinking with the
// breath. No counting, no score — just a rhythm to follow into sleep.

import { BREATH_IN_SEC, BREATH_OUT_SEC, BREATH_COUNT } from './config.js';

export const BREATH_PHASES = { IN: 'in', OUT: 'out', DONE: 'done' };

// Ease a 0..1 value so motion starts and ends gently (smoothstep).
function ease(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export class BreathingCue {
  constructor() {
    this.active = false;
    this.elapsed = 0;
    this.totalSec = BREATH_COUNT * (BREATH_IN_SEC + BREATH_OUT_SEC);
  }

  start() {
    this.active = true;
    this.elapsed = 0;
  }

  // For deterministic screenshots: place the cue at a fixed moment.
  setElapsed(seconds) {
    this.active = true;
    this.elapsed = Math.max(0, Math.min(this.totalSec, seconds));
  }

  update(dtSec) {
    if (!this.active) return;
    this.elapsed += dtSec;
    if (this.elapsed >= this.totalSec) {
      this.elapsed = this.totalSec;
      this.active = false;
    }
  }

  isDone() {
    return !this.active && this.elapsed >= this.totalSec;
  }

  // Which breath the player is on (1-based), and where inside it.
  breathNumber() {
    const per = BREATH_IN_SEC + BREATH_OUT_SEC;
    return Math.min(BREATH_COUNT, Math.floor(this.elapsed / per) + 1);
  }

  phase() {
    if (this.elapsed >= this.totalSec) return BREATH_PHASES.DONE;
    const per = BREATH_IN_SEC + BREATH_OUT_SEC;
    const inside = this.elapsed % per;
    return inside < BREATH_IN_SEC ? BREATH_PHASES.IN : BREATH_PHASES.OUT;
  }

  // Circle size as a fraction of its full swell, 0.35 (resting) to 1.
  // It grows while breathing in and shrinks while breathing out. Once the
  // cue is done the circle rests small again.
  swell() {
    if (this.elapsed >= this.totalSec) return 0.35;
    const per = BREATH_IN_SEC + BREATH_OUT_SEC;
    const inside = this.elapsed % per;
    if (inside < BREATH_IN_SEC) {
      return 0.35 + 0.65 * ease(inside / BREATH_IN_SEC);
    }
    return 1 - 0.65 * ease((inside - BREATH_IN_SEC) / BREATH_OUT_SEC);
  }

  // The words under the circle, kept to two short lines.
  cueText() {
    if (this.phase() === BREATH_PHASES.DONE) return 'Good night.';
    return this.phase() === BREATH_PHASES.IN ? 'Breathe in…' : 'Breathe out…';
  }
}
