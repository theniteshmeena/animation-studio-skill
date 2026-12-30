# Movement

## The motion sheet

Write this before the code. It takes five minutes and saves a render.

| Time | Movement | Light | Camera |
|---|---|---|---|
| 0.0-0.4 | hero at rest, breathing, one blink | lamp on the left | wide, still |
| 0.4-0.7 | wind-up: pulls the hand back a little | | |
| 0.7-1.2 | the reach, on an arc | star brightens as the hand comes near | starts to move in |
| 1.2-1.5 | fingers close, small knock | light jumps to the face | arrives |
| 1.5-2.4 | scarf and lamp settle, smile grows | | holds |

Give big moves time. A lid or a door needs about a second, a jump half of one. A move that is over in three frames was not seen by anyone.

## Timing helpers (`engine/core.mjs`, `engine/act.mjs`)

| Call | Use |
|---|---|
| `ease(t, a, b, 'io')` | 0 to 1 between second a and b. `io` both ends soft, `ios` gentler, `o` arrives softly, `i` starts softly, `back` small overshoot |
| `key(t, [[0, 10], [1, 50, 'o'], ...])` | value from keys; values may be lists |
| `spline(t, [[t, x, y], ...])` | smooth path; two equal keys give a true stop |
| `windup(t, t0, t1)` | 0, then a small step back, then 1 |
| `settle(t, t1, amp, freq, fade)` | short after-swing round 0 for things that hang on something that just stopped |
| `knock(t, [[t0, pixels, seconds]])` with `shake()` from `fx.mjs` | the camera feels a hit |
| `noise(t, seed)` | slow wander from -1 to 1, for breathing, drift, flicker |
| `blink(t, seed)` | natural blinks; a different seed for each character |
| `calm(t, seed, {yaw, pitch, roll, ex})` | a head that is never frozen |
| `exKey(t, [[t, {smile, open, brow}], ...])` | from one expression to the next |

## Arms on arcs

```js
const R = arms(t, [
  [0.0, [142, 334], 'rest', 1.54],         // second, wrist, gesture, finger angle (radians, 0 = right, PI/2 = down)
  [0.9, [180, -60], 'reach', -1.0],
  [1.2, [180, -60], { base: 'pinch' }, -1.0]
], { pref: 'o', arc: 0.14, seed: 2 });
```

The wrist follows a curve, the hand turns by the short way, the fingers change late. If the hand would pass in front of the face, set `arcS: -1` so that the curve bows to the other side, or add a key beside the head.

When an arm goes from hanging to raised, the elbow has to change sides. Without help it snaps. `pk: [t0, t1, 'o', 'r']` lets it pass softly from "outside" to "right" between two seconds.

## Loose parts

`trail(t, anchor, { n, seg, lag, wind, sway })` gives points for a scarf, a tail, hair or a ribbon. `anchor(t)` returns where its root is at second t. Every link goes where the root was a moment ago, so it lags, overshoots and settles, and still depends on `t` alone. Draw it with `strip(points, width0, width1, tones)`.

For a hanging lamp or a bag: angle = `settle(...)` after a stop, or `0.1 * Math.sin(TAU * ph * 2 - 1.1)` while walking. The delay of about 1.1 is what makes it look heavy.

## Walking

```js
const plan = walkPlan({ t0: 0, t1: 4, cyc: 1.15, S: 330, s: 0.86, v: t => ease(t, 0, .5) * (1 - ease(t, 3.2, 3.9)) });
const p = plan(t);
walker({ x: 100 + p.x, y: 868, s: 0.86, t, ph: p.ph, S: p.S, L: p.L, pos: u => [100 + plan(u).x, 868] });
```

- `cyc` seconds for two steps: 1.15 calm, 0.95 brisk. `S` stride in body units: 330 fits this figure.
- `v` is the speed from 0 to 1. The steps get shorter as it slows, and the figure stands properly at 0.
- `x` must be the plan's `x`. Moving the figure by hand makes the feet slide.
- Hero and ground need the same depth in `world()`, or the camera makes the feet slide.
- `near` and `far` replace the swinging arms, for example when one hand carries something.
- For your own figure use the parts: `gait(ph, S, L)` gives one ankle, `sink(ph)` the fall of the hips, `swing(shoulder, ph, dir)` an arm.

## Common faults

| It looks | Because | Do |
|---|---|---|
| robotic | everything moves at one speed or at the same time | ease both ends, shift related parts by 0.05 to 0.15 s |
| weightless | no wind-up, no settle | `windup`, `settle`, a small `knock` on contact |
| like a puppet | hands go in straight lines, the elbow snaps | `arms` with `arc`, and `pk` for the elbow |
| dead in the pauses | nothing breathes | `calm`, `noise`, loose parts, motes in the air |
| nervous | too much drift or too many camera moves | one camera move per shot, drift of 3 px or less |
