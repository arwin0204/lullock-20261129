// Lullock — main.js
// The night, run frame by frame: the Moon Dial puzzle, the slow dimming,
// the breathing cue, and the good-night screen. One animation loop, one
// calm state machine, no score and no timer anywhere.

import { DIM_AT_START, HUSH_AFTER_SETTLE_SEC, VOLUME_AT_START } from './config.js';
import { MoonDial } from './puzzle.js';
import { Dimmer } from './dimming.js';
import { NightSound } from './sound.js';
import { BreathingCue } from './breathing.js';
import { drawFrame } from './render.js';
import { attachInput } from './input.js';
import { applyShot, readShotParam } from './shots.js';

const canvas = document.getElementById('night');
const ctx = canvas.getContext('2d');

const dial = new MoonDial();
const dimmer = new Dimmer();
const sound = new NightSound();
const cue = new BreathingCue();

const scene = {
  phase: 'puzzle', // 'puzzle' | 'breathing' | 'night'
  dial,
  dimmer,
  cue,
};

let hushTimer = 0;
let heldDirection = 0;
let holdingKey = false;

// A fresh night with a little shuffle, so no two nights start identical.
dial.reset(24);

dial.onSettle = () => {
  sound.chime();
  dimmer.setProgress(dial.progress());
};

dial.onComplete = () => {
  // All three moons are home. A short hush, then the breathing cue.
  hushTimer = HUSH_AFTER_SETTLE_SEC;
};

function startBreathing() {
  scene.phase = 'breathing';
  dimmer.settleToEnd();
  cue.start();
}

function backToPuzzle() {
  scene.phase = 'puzzle';
  hushTimer = 0;
  dial.reset(24);
  dimmer.setProgress(0);
  dimmer.darkness = DIM_AT_START;
  dimmer.volume = VOLUME_AT_START;
  sound.setPadVolume(dimmer.volume);
}

const input = attachInput(canvas, dial, {
  onFirstGesture() {
    sound.ensureStarted();
    sound.setPadVolume(dimmer.volume);
    if (scene.phase === 'night') backToPuzzle();
  },
  onTapElsewhere() {
    if (scene.phase === 'night') backToPuzzle();
  },
  holdKey(direction, held) {
    heldDirection = direction;
    holdingKey = held;
  },
});

// Deterministic screenshot states take over before the first frame.
const shot = readShotParam();
const isShot = shot ? applyShot(scene, shot) : false;

let lastTime = performance.now();

function frame(now) {
  const dtSec = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  const timeSec = now / 1000;

  if (!isShot) {
    if (scene.phase === 'puzzle') {
      // A held arrow key turns the selected ring at the slow cap.
      if (holdingKey && heldDirection !== 0) {
        dial.turnSelected(heldDirection, dtSec);
      }
      // A held pointer drag turns the dragged ring at the slow cap.
      const drag = input.dragState();
      if (drag.ring >= 0) {
        dial.dragTo(drag.ring, drag.targetDeg, dtSec);
      }
      dial.update(dtSec);
      dimmer.update(dtSec);
      sound.setPadVolume(dimmer.volume);
      if (dial.isComplete()) {
        hushTimer -= dtSec;
        if (hushTimer <= 0) startBreathing();
      }
    } else if (scene.phase === 'breathing') {
      cue.update(dtSec);
      dimmer.update(dtSec);
      sound.setPadVolume(dimmer.volume * 0.6);
      if (cue.isDone()) {
        scene.phase = 'night';
        sound.fadeOut();
      }
    }
  }

  drawFrame(ctx, scene, timeSec);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
