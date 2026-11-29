# lullock-20261129

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/arwin0204/lullock-20261129/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/arwin0204/lullock-20261129/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock: Moon Dial — a slow bedtime puzzle that dims you to sleep. Turn the three rings of the Moon Dial until their bright moons line up at the top. As each ring settles, the room grows darker and the soft pad grows quieter. When all three moons are home, a short breathing cue — in for four, out for six, three breaths — closes the night with a quiet "Good night." No score, no timer, no fail state. Keyboard and mouse. Sound is generated live with WebAudio and starts on your first click or key press (browsers require a gesture before audio may play).

## Run it

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=bosowa123&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

## How to play

- **Drag a ring** with the mouse, or press **← / →** to turn the glowing
  ring slowly. **Tab** (or **1–3**) chooses a ring.
- Line up the three bright moons at the top. A ring settles with a soft
  chime when its moon rests near the top, and the scene dims a little.
- After the third ring settles, follow the breathing circle, then sleep.

## Screenshots

Deterministic states for the screenshots live behind a query parameter:

- `?shot=start` — the puzzle bright at the start of a night
- `?shot=dim` — two rings settled, the room already darkened
- `?shot=breathe` — the closing breathing cue, mid-inhale

## Files

- `game/index.html` — the page, one canvas
- `game/src/main.js` — the frame loop and the night's state machine
- `game/src/puzzle.js` — the Moon Dial: rings, slow turning, settling
- `game/src/render.js` — everything drawn on the canvas
- `game/src/dimming.js` — darkness and volume easing toward the night
- `game/src/sound.js` — the soft pad and settle chime, made with WebAudio
- `game/src/breathing.js` — the three-breath closing cue
- `game/src/input.js` — mouse drag and keyboard
- `game/src/config.js` — palette, rings, timings
- `game/src/shots.js` — deterministic screenshot states
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` (Node 22, standard library only)
