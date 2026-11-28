// Lullock — config.js
// One place for every tunable number: the palette, the three rings, the
// slow-turn limits and the breathing pace. Nothing here touches the DOM.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// Calm, low-contrast night palette. Cream moonlight on deep indigo;
// nothing bright, nothing saturated, so the scene stays readable as it dims.
export const PALETTE = {
  skyTop: '#1c2340',
  skyBottom: '#0d1126',
  star: '#cfd6f2',
  ringTrack: '#3a4470',
  ringTrackSettled: '#8f9cc9',
  glyph: '#aab4dd',
  glyphBright: '#f2e9c9',
  shard: '#f6ead0',
  shardGlow: 'rgba(246, 234, 208, 0.35)',
  text: '#d9dcef',
  textSoft: '#9aa3c7',
  hint: '#7e88b0',
  dim: '#05060f',
  breatheRing: '#e9dfc0',
};

// The three rings of the Moon Dial, outside in. Each ring carries eight
// moon-phase glyphs and one bright shard; turning a ring until its shard
// rests at the top (12 o'clock) settles it.
export const RINGS = [
  { radius: 235, target: 0,   label: 'outer ring', glyphSize: 17 },
  { radius: 178, target: 0,   label: 'middle ring', glyphSize: 15 },
  { radius: 121, target: 0,   label: 'inner ring', glyphSize: 13 },
];

// How far a shard may sit from the top and still count as settled.
export const SETTLE_TOLERANCE_DEG = 5;

// Slow turning only: dragging or holding a key never turns a ring faster
// than this, and a settled ring eases the last degrees home even slower.
export const MAX_TURN_DEG_PER_SEC = 38;
export const SNAP_SPEED_DEG_PER_SEC = 14;

// Dimming and quieting: progress 0 -> 1 moves the night overlay from a
// faint veil to deep night and the pad from soft to barely there.
export const DIM_AT_START = 0.10;
export const DIM_AT_END = 0.62;
export const VOLUME_AT_START = 0.42;
export const VOLUME_AT_END = 0.07;

// Breathing cue: three slow breaths, in for 4 seconds, out for 6.
export const BREATH_IN_SEC = 4;
export const BREATH_OUT_SEC = 6;
export const BREATH_COUNT = 3;

// A short hush between the last ring settling and the breathing cue.
export const HUSH_AFTER_SETTLE_SEC = 1.6;

// Fixed starting angles for a fresh session (used by ?shot=start too);
// normal play shuffles them a little so no two nights look identical.
// The three shards start far from the top, so the player always has
// real turning to do before the first ring can settle.
export const START_ANGLES_DEG = [132, 248, 61];
