---
name: animation-studio
description: Builds animated videos in code with film-quality movement, drawn in 2D or with realistic 3D people. Posed hands that really grip, walks whose feet stay planted, arms on arcs, a moving camera with depth, lamp light, 12 kinds of transitions, effects, animated captions and detailed relief-lit backgrounds, rendered with Node canvas, ffmpeg and (for 3D people) Blender to 1080x1920 or any size. Use it for any animated video, reel, short, explainer, character animation, 3D character, hand pose, walk cycle, motion graphic, spinner, transition or animated scene, and for fixing stiff movement, wrong hands or sliding feet, even if the user only says "make a video of" or "animate this". Pictures only, no sound.
license: MIT
compatibility: Node.js 20+, ffmpeg. New backgrounds need Python 3 with numpy, scipy, pillow and opencv. 3D people need git and Blender as a Python module (bpy).
---

# Animation studio

A small film studio in code. You write each shot as a function of time, `draw(t)`, and the studio gives you the parts that are hard to get right: hands, limbs, walking, light, depth, joins. The result is a silent mp4.

Do not start a new engine for a film. Copy this one and write shots.

## Set up

```bash
bash <this skill's folder>/studio/setup.sh ~/my-film
cd ~/my-film
```

It copies the studio, installs one package and draws `check.png`: five moments of the demo film. Look at it. If the five pictures are there, everything works. All commands below run inside that folder.

## Order of work

Every full render costs minutes, and most mistakes show in a single still. So:

1. **Motion sheet.** Before any code, one table for the film: time, movement, light, camera. One row per shot. If a cell says "nothing", decide something. See `reference/movement.md`.
2. **Shots.** Replace `film/shots.mjs` and the list in `film/film.mjs`. Put the backgrounds in `plates/`.
3. **Stills.** `node tools/look.mjs look.png 6 0.5,1.2,3` draws finished frames side by side. Look at the start, the middle and the end of every move.
4. **Close-ups.** `node tools/crop.mjs hand.png 1.2@300,900,420,420` enlarges one area. Do this for every hand that touches something and for every face. This step finds more errors than any other.
5. **Draft.** `DRAFT=1 node tools/render.mjs seg`, then `bash tools/join.sh seg draft.mp4` and `python3 tools/check.py draft.mp4 3.4,6.5` (the numbers are the cuts). Fix what it reports.
6. **One full render.** Delete `seg/`, run `node tools/render.mjs seg` in two terminals at once, join, check, and look at a sheet made from the finished file.

Show the user a still of every new character before the full render. A character is quick to change in a still and slow to change in a film.

## Drawn or real?

The 2D figure is the normal way: drawn, quick, 0.3 s per picture. For people who should look real there is `studio3d/`: it renders posed 3D people on a clear background, and the 2D studio puts them into its places with its light, joins and captions. It costs about 25 s per full-size picture on two cores and a large download, so use it when the user wants realistic people. Read `reference/people-3d.md` first.

## A shot

```js
import { actor, W, H } from '../engine/core.mjs';
import { plate, cam, world } from '../engine/stage.mjs';
import { mannequin } from '../engine/body.mjs';
import { arms, calm } from '../engine/act.mjs';

export function hello(t) {                                   // t = seconds since the cut
  const C = cam(t, [[0, 540, 960, 1.0], [2, 540, 900, 1.12]]);   // [second, x, y, zoom]: one slow push in
  plate('street', C, 0.9);                                   // background, a little deeper than the hero
  const R = arms(t, [[0.4, [142, 334], 'rest', 1.54], [1.0, [206, -112], 'wave', -1.4]], { pk: [0.4, 0.9, 'o', 'r'] });
  actor(() => world(C, 1, () => mannequin({ x: 540, y: 800, s: 0.9, t, R, head: calm(t, 4) })),
    { amb: '#ffe8d0', key: [300, 500, 900, '#ffd08a', 0.8], rim: [6, -4, '#8ab0ff', 0.7, 8], shadow: [10, 24, 30, 0.35] });
}
```

In `film/film.mjs`: `{ at: 0, draw: S.hello }, { at: 2.6, draw: S.next, join: 'whipL', d: 0.28 }`.

Everything must come from `t`. No `Math.random()`, no counters: use `hash(n)`, `noise(t, seed)` and `rng(seed)`. Shots are drawn in any order by several workers, and a frame that depends on the frame before it will flicker.

## What makes it look real

Each line is a mistake that viewers notice at once.

- **Hands.** The wrist continues the forearm; a bend of more than about 30 degrees looks broken. Fingers close until they touch the thing: use a `grip`, never a bare fist next to an object. `reference/hands.md`
- **Arcs.** A hand travels on a curve and round a face, never across it. The fingers arrive a little after the wrist.
- **Feet.** A foot that carries weight does not move on the ground. Use `walkPlan` and `walker`, and keep hero and floor at the same depth.
- **Weight.** A small step back before a big move, a hard stop, then the loose parts go on: scarf, hair, lamp, liquid.
- **Nothing starts or stops together.** Related parts are 0.05 to 0.15 s apart.
- **Light has a source.** One brightest spot per frame, on what matters. If a lamp moves, its light on the hero and on the wall moves with it.
- **Camera.** One reason per move: closer to feel, wider to understand. It eases, and it arrives just after the action.
- **Faces stay free.** No spark, coin, caption or logo over a face.
- **Effects belong to one shot.** End each one before the cut, or it spills into the next picture.
- **Flashes.** At most two bright flashes in one second. More is unpleasant, and unsafe for some viewers.

## Where things are

| Path in `studio/` | What it gives you | Read |
|---|---|---|
| `engine/act.mjs`, `walk.mjs` | timing, arcs, blinks, wind-up, walks | `reference/movement.md` |
| `engine/hand.mjs` | 19 gestures, 4 grips, joined and cupped hands | `reference/hands.md` |
| `engine/body.mjs` | arms, sleeves, legs, head, cloth, loose scarf, mannequin | `reference/characters.md` |
| `engine/core.mjs`, `stage.mjs`, `light.mjs` | drawing, `actor()` relighting, plates, camera, glow, rays, sparks | `reference/light-and-camera.md` |
| `engine/joins.mjs`, `fx.mjs`, `text.mjs`, `props.mjs`, `spinner.mjs` | transitions, effects, captions, things to hold, the wheel | `reference/joins-effects-words.md` |
| `bg/` | painter for carved, sunlit backgrounds; six ready scenes | `reference/backgrounds.md` |
| `tools/` | look, crop, hands, render, join, check | `reference/render-and-check.md` |
| `../studio3d/`, `engine/people.mjs` | realistic 3D people: arms, hands that hold, faces, light; and the bridge into 2D shots | `reference/people-3d.md` |
| `film/` | the film itself; now a 16 s demo that shows one principle per shot | |

`node tools/hands.mjs hands.png` draws every gesture on one sheet. Choose from it instead of guessing. `npm test` draws every part once and measures the promises: contact of the fingers, planted feet, repeatable frames. Run it after you change something in `engine/`.

Read the reference file before you use that part for the first time. The engine files are commented and can be changed, but most films need only new shots.

## Not included

Sound of any kind, lip sync, scripts and finished characters. The clay mannequin is a stand-in that shows how the rig works: build the user's own characters from the same parts. The 3D people are strangers from a free library, fetched when needed.
