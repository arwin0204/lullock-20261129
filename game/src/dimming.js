// Lullock — dimming.js
// The night deepens as the puzzle settles: darkness and quiet both move
// toward their end values slowly, never in a jump, so the player only
// notices the room has gone darker when they look up.

import { DIM_AT_START, DIM_AT_END, VOLUME_AT_START, VOLUME_AT_END } from './config.js';

// How quickly the scene catches up with its target (per second); a low
// rate is the whole point — the dimming should feel like dusk, not a switch.
const EASE_RATE_PER_SEC = 0.55;

export class Dimmer {
  constructor() {
    this.darkness = DIM_AT_START;
    this.volume = VOLUME_AT_START;
    this.targetDarkness = DIM_AT_START;
    this.targetVolume = VOLUME_AT_START;
  }

  // Called whenever the puzzle's progress changes.
  setProgress(progress) {
    const p = Math.max(0, Math.min(1, progress));
    this.targetDarkness = DIM_AT_START + (DIM_AT_END - DIM_AT_START) * p;
    this.targetVolume = VOLUME_AT_START + (VOLUME_AT_END - VOLUME_AT_START) * p;
  }

  // Jump straight to the end of the night (used by the breathing cue and
  // by deterministic screenshots, where no slow fade is wanted).
  settleToEnd() {
    this.darkness = DIM_AT_END;
    this.volume = VOLUME_AT_END;
    this.targetDarkness = DIM_AT_END;
    this.targetVolume = VOLUME_AT_END;
  }

  // Each frame: drift the current values a little toward their targets.
  // The exponential step keeps the motion smooth at any frame rate and
  // makes the last stretch of the fade the slowest, like real dusk.
  update(dtSec) {
    const k = 1 - Math.exp(-EASE_RATE_PER_SEC * dtSec);
    this.darkness += (this.targetDarkness - this.darkness) * k;
    this.volume += (this.targetVolume - this.volume) * k;
  }
}
