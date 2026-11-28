# Lullock — the bedtime puzzle that dims you to sleep

One slow rotating puzzle for winding down. Turn the three rings of the
Moon Dial until their bright moons line up at the top. As each ring
settles, the room grows darker and the soft pad grows quieter. When all
three moons are home, a short breathing cue — in for four, out for six,
three breaths — closes the night with a quiet "Good night."

No score, no timer, no fail state, no fast action. Keyboard and mouse.
Sound is generated live with WebAudio and starts on your first click or
key press (browsers require a gesture before audio may play).

## How to open it

Serve the `game/` folder with any static server, then open `index.html`
in desktop Chrome. No install, no network.

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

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
