// Lullock — shots.js
// Deterministic states for screenshots: ?shot=start shows the puzzle
// bright at the beginning of a night, ?shot=dim shows it two rings in
// and already darkened, ?shot=breathe shows the closing breathing cue.
// Each one sets the exact state directly — no waiting, no randomness —
// so a screenshot always renders the same frame.

export function applyShot(scene, shot) {
  const { dial, dimmer, cue } = scene;
  if (shot === 'start') {
    dial.reset(0);
    dimmer.setProgress(0);
    dimmer.darkness = 0.10;
    scene.phase = 'puzzle';
    return true;
  }
  if (shot === 'dim') {
    // Two rings settled, the third close to the top: two-thirds through
    // the night, the room already well darkened.
    dial.reset(0);
    dial.rings[0].angle = 0;
    dial.rings[0].settled = true;
    dial.rings[1].angle = 0;
    dial.rings[1].settled = true;
    dial.rings[2].angle = 18;
    dial.rings[2].dragTarget = 18;
    dial.settleCount = 2;
    dimmer.setProgress(2 / 3);
    dimmer.darkness = 0.10 + (0.62 - 0.10) * (2 / 3);
    dimmer.volume = 0.42 + (0.07 - 0.42) * (2 / 3);
    scene.phase = 'puzzle';
    return true;
  }
  if (shot === 'breathe') {
    dial.reset(0);
    dial.rings.forEach((ring) => {
      ring.angle = 0;
      ring.settled = true;
    });
    dial.settleCount = 3;
    dimmer.settleToEnd();
    // Mid-inhale of the second breath: the circle is wide open.
    cue.setElapsed(4 + 6 + 2);
    scene.phase = 'breathing';
    return true;
  }
  return false;
}

// The shot parameter, if any: ?shot=start | dim | breathe.
export function readShotParam() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}
