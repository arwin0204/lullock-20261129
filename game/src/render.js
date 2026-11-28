// Lullock — render.js
// Everything the eye sees, drawn on one canvas: the night sky, the Moon
// Dial's three rings with their moon-phase glyphs, the slow dimming veil,
// the breathing circle and the quiet words. All art is drawn in code —
// there are no image files.

import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE } from './config.js';
import { BREATH_PHASES } from './breathing.js';

// Stars are placed by a tiny seeded generator so every run — and every
// screenshot — shows the same sky.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const rand = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rand() * CANVAS_WIDTH,
      y: rand() * CANVAS_HEIGHT * 0.92,
      r: 0.6 + rand() * 1.3,
      twinkle: rand() * Math.PI * 2,
    });
  }
  return stars;
})();

const CENTER_X = CANVAS_WIDTH / 2;
const CENTER_Y = 360;
const PHASE_COUNT = 8;

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

// A moon-phase glyph: a disc lit from one side, the lit share set by the
// phase number (0 = new, 4 = full). Drawn small, in muted tones.
function drawPhaseGlyph(ctx, x, y, size, phase, bright) {
  const lit = 1 - Math.abs(phase - 4) / 4; // 0 at new moon, 1 at full
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fillStyle = bright ? PALETTE.glyphBright : PALETTE.glyph;
  ctx.globalAlpha = bright ? 0.95 : 0.28 + lit * 0.45;
  ctx.fill();
  // The dark bite on the waning side.
  if (lit < 0.98) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#10142c';
    ctx.beginPath();
    ctx.arc(size * (0.55 - lit * 0.55), 0, size * (1 - lit * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRing(ctx, ring, isSelected, timeSec) {
  const { radius, angle, settled, glyphSize } = ring;
  ctx.save();
  // The track the ring turns on.
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = settled ? PALETTE.ringTrackSettled : PALETTE.ringTrack;
  ctx.lineWidth = settled ? 2.5 : 1.5;
  ctx.globalAlpha = settled ? 0.9 : 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // A soft halo on the selected ring so keyboard players can see it.
  if (isSelected && !settled) {
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(214, 222, 248, 0.22)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  // Eight phase glyphs ride the ring; the shard rides at the top when
  // the ring is at its target angle.
  for (let i = 0; i < PHASE_COUNT; i++) {
    const glyphAngle = degToRad(angle + i * (360 / PHASE_COUNT) - 90);
    const x = CENTER_X + Math.cos(glyphAngle) * radius;
    const y = CENTER_Y + Math.sin(glyphAngle) * radius;
    const bright = i === 0; // the shard slot is the brightest glyph
    drawPhaseGlyph(ctx, x, y, glyphSize, i, bright && !settled);
  }

  // The shard: a bright crescent moon at the ring's zeroth slot.
  const shardAngle = degToRad(angle - 90);
  const sx = CENTER_X + Math.cos(shardAngle) * radius;
  const sy = CENTER_Y + Math.sin(shardAngle) * radius;
  const pulse = settled ? 0.9 + 0.1 * Math.sin(timeSec * 1.4) : 1;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.shadowColor = PALETTE.shardGlow;
  ctx.shadowBlur = settled ? 26 : 12;
  ctx.beginPath();
  ctx.arc(0, 0, glyphSize * 1.15 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.shard;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(glyphSize * 0.45, -glyphSize * 0.15, glyphSize * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = settled ? '#2c3560' : '#1a2044';
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawSky(ctx, timeSec) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Stars, twinkling almost too slowly to notice.
  for (const star of STARS) {
    const alpha = 0.35 + 0.3 * Math.sin(timeSec * 0.25 + star.twinkle);
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '300 44px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', CENTER_X, 78);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
  ctx.fillText('the bedtime puzzle that dims you to sleep', CENTER_X, 106);
}

function drawHints(ctx, state) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hint;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  if (state === 'puzzle') {
    ctx.fillText('Drag a ring, or press ← → to turn the glowing ring · Tab to choose a ring', CENTER_X, 668);
    ctx.fillText('Line up the three bright moons at the top — slowly. There is no hurry here.', CENTER_X, 692);
  }
}

function drawSettledMarks(ctx, settledCount) {
  // Three small dots under the title: one lights up per settled ring.
  for (let i = 0; i < 3; i++) {
    const x = CENTER_X - 26 + i * 26;
    ctx.beginPath();
    ctx.arc(x, 128, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < settledCount ? PALETTE.shard : 'rgba(154, 163, 199, 0.35)';
    ctx.fill();
  }
}

function drawBreathing(ctx, cue, timeSec) {
  const swell = cue.swell();
  const maxR = 150;
  const r = 52 + swell * (maxR - 52);
  // A faint outer halo that follows the same swell, a beat behind.
  ctx.save();
  ctx.globalAlpha = 0.10 + 0.10 * swell;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y - 10, r + 26, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.breatheRing;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.55 + 0.4 * swell;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y - 10, r, 0, Math.PI * 2);
  ctx.fillStyle = '#232c52';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.breatheRing;
  ctx.stroke();
  // A small crescent moon resting in the breathing circle.
  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y - 10);
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.shard;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11, -4, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#232c52';
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '300 30px Georgia, "Times New Roman", serif';
  ctx.fillText(cue.cueText(), CENTER_X, CENTER_Y + 218);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 16px Georgia, "Times New Roman", serif';
  const n = cue.breathNumber();
  ctx.fillText(`breath ${n} of 3 — in for four, out for six`, CENTER_X, CENTER_Y + 246);
}

function drawGoodNight(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '300 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Good night.', CENTER_X, CENTER_Y - 30);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 18px Georgia, "Times New Roman", serif';
  ctx.fillText('The moon is full, the room is dark, the day is done.', CENTER_X, CENTER_Y + 8);
  ctx.fillStyle = PALETTE.hint;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('Press any key or click to begin another quiet night', CENTER_X, CENTER_Y + 52);
  // One last full moon, softly glowing.
  ctx.save();
  ctx.shadowColor = PALETTE.shardGlow;
  ctx.shadowBlur = 34;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y - 118, 34, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.shard;
  ctx.fill();
  ctx.restore();
}

// The whole frame. `scene` carries the dial, the dimmer, the cue and the
// current phase ('puzzle' | 'breathing' | 'night'); the dim veil is drawn
// last so it darkens everything evenly, and the words stay on top of it.
export function drawFrame(ctx, scene, timeSec) {
  drawSky(ctx, timeSec);
  if (scene.phase === 'puzzle') {
    drawTitle(ctx);
    drawSettledMarks(ctx, scene.dial.settleCount);
    for (let i = 0; i < scene.dial.rings.length; i++) {
      drawRing(ctx, scene.dial.rings[i], scene.dial.selected === i, timeSec);
    }
    drawHints(ctx, 'puzzle');
  } else if (scene.phase === 'breathing') {
    drawTitle(ctx);
    drawBreathing(ctx, scene.cue, timeSec);
  } else {
    drawGoodNight(ctx);
  }
  // The night veil: darkness rises smoothly as the session settles.
  if (scene.dimmer.darkness > 0.005) {
    ctx.fillStyle = PALETTE.dim;
    ctx.globalAlpha = scene.dimmer.darkness;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.globalAlpha = 1;
  }
  // A whisper of the dim state, kept readable even at full darkness.
  // It sits in the clear band between the dial and the hints, never on
  // top of another line of text.
  if (scene.phase === 'puzzle' && scene.dimmer.darkness > 0.3) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(217, 220, 239, 0.85)';
    ctx.font = 'italic 15px Georgia, "Times New Roman", serif';
    ctx.fillText('the room is getting darker…', CENTER_X, 640);
  }
}
