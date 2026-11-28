// Lullock — input.js
// Mouse and keyboard, kept gentle: dragging a ring turns it slowly,
// arrow keys turn the selected ring, Tab or 1–3 chooses a ring. There is
// no fast input in this game — even a flick of the mouse is capped.

import { RINGS } from './config.js';

const CENTER_X = 640;
const CENTER_Y = 360;

function pointerAngle(clientX, clientY, rect) {
  const scaleX = 1280 / rect.width;
  const x = (clientX - rect.left) * scaleX - CENTER_X;
  const y = (clientY - rect.top) * (720 / rect.height) - CENTER_Y;
  return (Math.atan2(y, x) * 180) / Math.PI + 90;
}

function pointerRadius(clientX, clientY, rect) {
  const x = (clientX - rect.left) * (1280 / rect.width) - CENTER_X;
  const y = (clientY - rect.top) * (720 / rect.height) - CENTER_Y;
  return Math.hypot(x, y);
}

// The ring whose track the pointer is nearest to (within 34 px of it).
function ringAtRadius(radius) {
  let best = -1;
  let bestGap = 34;
  RINGS.forEach((ring, i) => {
    const gap = Math.abs(radius - ring.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  });
  return best;
}

export function attachInput(canvas, dial, hooks) {
  let dragRing = -1;
  let lastPointerDeg = 0;

  function onPointerDown(event) {
    hooks.onFirstGesture();
    const rect = canvas.getBoundingClientRect();
    const radius = pointerRadius(event.clientX, event.clientY, rect);
    const index = ringAtRadius(radius);
    if (index >= 0 && dial.beginDrag(index)) {
      dragRing = index;
      lastPointerDeg = pointerAngle(event.clientX, event.clientY, rect);
      canvas.setPointerCapture(event.pointerId);
    } else {
      hooks.onTapElsewhere();
    }
  }

  function onPointerMove(event) {
    if (dragRing < 0) return;
    const rect = canvas.getBoundingClientRect();
    // Feed the pointer angle to the main loop; the dial itself caps the
    // speed, so a fast flick still turns the ring slowly.
    lastPointerDeg = pointerAngle(event.clientX, event.clientY, rect);
  }

  function onPointerUp() {
    if (dragRing >= 0) {
      dial.endDrag(dragRing);
      dragRing = -1;
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  window.addEventListener('keydown', (event) => {
    hooks.onFirstGesture();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      hooks.holdKey(event.key === 'ArrowRight' ? 1 : -1, true);
      event.preventDefault();
    } else if (event.key === 'Tab') {
      dial.cycleSelection(event.shiftKey ? -1 : 1);
      event.preventDefault();
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      dial.select(Number(event.key) - 1);
    } else {
      hooks.onTapElsewhere();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      hooks.holdKey(0, false);
    }
  });

  // The drag target is re-applied every frame by the main loop, so a held
  // pointer keeps the ring turning at the slow cap even without movement.
  return {
    dragState() {
      return { ring: dragRing, targetDeg: lastPointerDeg };
    },
  };
}
