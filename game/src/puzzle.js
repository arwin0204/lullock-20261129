// Lullock — puzzle.js
// The Moon Dial itself: three rings that turn slowly, settle one by one,
// and report how far the session has gone. No score, no timer, no fail.

import {
  RINGS,
  SETTLE_TOLERANCE_DEG,
  MAX_TURN_DEG_PER_SEC,
  SNAP_SPEED_DEG_PER_SEC,
  START_ANGLES_DEG,
} from './config.js';

const FULL_CIRCLE = 360;

function wrapDeg(deg) {
  let d = deg % FULL_CIRCLE;
  if (d < 0) d += FULL_CIRCLE;
  return d;
}

// Shortest signed distance from `from` to `to`, in degrees (-180..180).
function signedGap(from, to) {
  let gap = wrapDeg(to - from);
  if (gap > 180) gap -= FULL_CIRCLE;
  return gap;
}

export class MoonDial {
  constructor() {
    this.rings = RINGS.map((def, i) => ({
      ...def,
      angle: START_ANGLES_DEG[i],
      settled: false,
      // A ring the player is dragging follows the pointer; otherwise it
      // eases toward the drag target so motion is always slow and smooth.
      dragTarget: START_ANGLES_DEG[i],
      dragging: false,
    }));
    this.selected = 0;
    this.settleCount = 0;
    this.onSettle = null; // called with the ring index when a ring settles
    this.onComplete = null; // called once when the third ring settles
  }

  // A fresh night: rings drift back to their starting angles, unsettled.
  reset(jitterDeg = 0) {
    this.rings.forEach((ring, i) => {
      const jitter = jitterDeg === 0 ? 0 : (Math.random() * 2 - 1) * jitterDeg;
      ring.angle = wrapDeg(START_ANGLES_DEG[i] + jitter);
      ring.dragTarget = ring.angle;
      ring.settled = false;
      ring.dragging = false;
    });
    this.settleCount = 0;
    this.selected = 0;
  }

  // How far the session has gone: settled rings over all rings, 0..1.
  progress() {
    return this.settleCount / this.rings.length;
  }

  isComplete() {
    return this.settleCount >= this.rings.length;
  }

  // Turn a ring toward an angle, never faster than the slow-turn limit.
  turnToward(index, targetDeg, dtSec) {
    const ring = this.rings[index];
    if (ring.settled || ring.dragging) return;
    const gap = signedGap(ring.angle, targetDeg);
    const step = Math.max(-MAX_TURN_DEG_PER_SEC, Math.min(MAX_TURN_DEG_PER_SEC, gap / Math.max(dtSec, 0.001)));
    ring.angle = wrapDeg(ring.angle + step * dtSec);
    this.checkSettle(index);
  }

  // Keyboard turning: nudge the selected ring a little each frame.
  turnSelected(direction, dtSec) {
    const ring = this.rings[this.selected];
    if (ring.settled) return;
    const step = direction * MAX_TURN_DEG_PER_SEC * 0.75 * dtSec;
    ring.angle = wrapDeg(ring.angle + step);
    ring.dragTarget = ring.angle;
    this.checkSettle(this.selected);
  }

  // The player grabbed a ring: the ring follows the pointer from here on.
  beginDrag(index) {
    const ring = this.rings[index];
    if (ring.settled) return false;
    ring.dragging = true;
    this.selected = index;
    return true;
  }

  // While dragging, ease the ring toward the pointer angle at the slow limit.
  dragTo(index, pointerDeg, dtSec) {
    const ring = this.rings[index];
    if (!ring.dragging || ring.settled) return;
    const gap = signedGap(ring.angle, pointerDeg);
    const maxStep = MAX_TURN_DEG_PER_SEC * dtSec;
    const step = Math.max(-maxStep, Math.min(maxStep, gap));
    ring.angle = wrapDeg(ring.angle + step);
    ring.dragTarget = ring.angle;
    this.checkSettle(index);
  }

  endDrag(index) {
    this.rings[index].dragging = false;
  }

  select(index) {
    if (index >= 0 && index < this.rings.length) this.selected = index;
  }

  cycleSelection(step) {
    this.selected = (this.selected + step + this.rings.length) % this.rings.length;
  }

  // A ring settles when its shard rests near the top; then it eases the
  // last degrees home on its own and stays put for the rest of the night.
  checkSettle(index) {
    const ring = this.rings[index];
    if (ring.settled) return;
    if (Math.abs(signedGap(ring.angle, ring.target)) <= SETTLE_TOLERANCE_DEG) {
      ring.settled = true;
      ring.dragging = false;
      ring.dragTarget = ring.target;
      this.settleCount += 1;
      if (this.onSettle) this.onSettle(index);
      if (this.isComplete() && this.onComplete) this.onComplete();
    }
  }

  // Each frame: settled rings drift gently onto their exact target.
  update(dtSec) {
    for (const ring of this.rings) {
      if (!ring.settled) continue;
      const gap = signedGap(ring.angle, ring.target);
      if (Math.abs(gap) < 0.05) {
        ring.angle = ring.target;
        continue;
      }
      const step = Math.max(-SNAP_SPEED_DEG_PER_SEC, Math.min(SNAP_SPEED_DEG_PER_SEC, gap / Math.max(dtSec, 0.001)));
      ring.angle = wrapDeg(ring.angle + step * dtSec);
    }
  }
}
