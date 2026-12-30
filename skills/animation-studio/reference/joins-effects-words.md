# Joins, effects, words, things

## Joins (`engine/joins.mjs`)

`{ at: 6.5, draw: S.bowl, join: 'push', d: .34, c: [566, 1430] }`: the join lies around `at`, `d` seconds long.

| Join | Use it for | d |
|---|---|---|
| `cut` | the same place, a new angle; the most honest join | 0 |
| `whipL` `whipR` `whipU` `whipD` | on to the next thing. Same direction as the movement in the shot | .26 to .30 |
| `push` | look closer: flies into the point `c` | .28 to .34 |
| `flash` | a new time or a big reveal. Once or twice in a film | .30 to .44 |
| `soft` | time passes, calm | .40 to .50 |
| `wipe` | a blade of light: before and after | .34 |
| `portal` | through a round window at `c` | .50 |
| `burn` | light leaks: a memory | .40 |
| `water` | washed clean, a wet scene | .40 |
| `shatter` | the old picture breaks. Draw `crack(t)` from `fx.mjs` just before | .50 |

Change the join when the story of the picture changes, not on every cut. Three or four kinds are enough for a minute.

A new one is a function `(a, b, k, c)`: two finished frames and 0 to 1. Add it to `JOINS`.

## Effects (`engine/fx.mjs`)

`speedLines` `confetti` `popper` `hearts` `dust` `rocket` `petals` `bolt` `lensDrops` `searchlights` `edgePulse` `oldFilm` `glitch` `split` `shake` `crack` `fallingGlass`

Put them into `over(T, shots)` of the film if they lie over a join, otherwise into the shot. In `over` guard each one with the end of its shot:

```js
over(T, shots) {
  const end = i => shots[i + 1]?.at ?? 1e9;
  if (T < end(1)) wave(T - 4.35, 762, 872, 620, '#ffd35c');
}
```

## Words (`engine/text.mjs`)

```js
captions: [{ from: .35, to: 3.0, text: 'Every step / is *planted.*', times: [.4, .7, 1.1, 1.3] }]
```

- `/` starts a new row, `*word*` is golden. `times` gives the second of each word; without it the words are spread evenly.
- At most two rows of three or four words. Shorten the text before you make it smaller.
- `captionStyle: { y: 320, size: 94 }` for all, or `y` and `size` for one.
- On a phone frame of 1080x1920 keep words between y 250 and y 1600: the apps cover the rest with buttons.
- Do not put words over a face, a hand that acts, or the feet of someone who walks. In a busy picture, draw `band(y0, y1)` first.
- `label(text, x, y, size, { gold, shine, fill, ink })` for single words in a scene, `paper(T, from, to, text)` for a note on torn paper.

Fonts: Mukta and Baloo 2, Latin and Devanagari. Another font: put `Name-800.ttf` into `fonts/`, use it as `Name800`. Check that its licence allows it.

## Things (`engine/props.mjs`)

`flame` `lantern` `mug` `coin` `stream` `phone` `toy`. They are small on purpose: draw what the film needs in the same way, from 15 to 40 shapes, with a rim, a seam, a worn edge, a highlight. A flat shape in a hand makes the whole hand look flat.

## The wheel (`engine/spinner.mjs`)

```js
const wheel = makeWheel([{ c: '#f0683a', name: 'Sun', icon() { ... } }, ...]);      // 3 to 16 fields
const [angle, speed] = wheel.turn(t, 2.35, 5, -.6, { d: 2.45, n: 4, p: 2.7 });      // stops on field 5 at second 2.35
wheel.draw(540, 1017, .96, angle, { t, speed, lit });
```

It blurs with its speed, the pointer ticks on every peg, and the light stands still while the disc turns.
