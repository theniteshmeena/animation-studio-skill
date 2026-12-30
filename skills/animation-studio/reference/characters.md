# Characters

The mannequin is a stand-in. Use it for tests and explainers, and build the user's characters from the same parts. Ask what they look like, draw one still, and let the user approve it before the full render.

## The figure's own units

Origin at the base of the neck, y down, viewer's left is -x. Shoulders at (±104, 62), elbows about 150 further, wrists about 138 further, hips at y 432, feet at y 905. The middle of the head is at y -128 and about 200 high. Draw it with `s` as the size on screen: at `s: 0.86` the figure is about 960 px tall.

```js
mannequin({ x, y, s, t, by: 12, rot: 0, L, R, head: { yaw, pitch, roll, ex }, scarf: CLOTH.teal, top: CLOTH.navy, bottom: CLOTH.cream })
```

- `by` turns the body, -30 to 30 degrees. `L` and `R` are arm specs for the viewer's left and right.
- `behind: 1` in an arm spec draws that arm behind the body, `over: true` in front of the head and of whatever `between()` draws.
- `part: 'arms'` draws only the arms again, to lay a hand over a prop.
- `scarf: null` removes the scarf. `pos: t => [x, y]` tells the loose cloth how the figure moves.
- `walker({...})` is the same figure in side view, see `movement.md`.

## Building your own

Order of layers, from back to front: far arm, loose cloth behind, legs, neck, body, near arm, head, things held between the hands, arms marked `over`.

| Part | Call |
|---|---|
| arm with a sleeve | `arm(shoulder, spec, side, skin, tones, { cut, sw, ew, cw, w, sd })`. `cut` sleeve length 0 to 1, `sw/ew/cw` its width at shoulder, elbow, cuff |
| bare arm | the same with `null` for the tones |
| any two-bone limb | `ikTo(root, target, a, b, pref, side)` gives `{ E, W }`: joint and end |
| leg | `leg(hip, knee, foot, pitch, dir, skin, joint, sd, tones, front)` |
| garment | `cloth(path, tones, { span, y, folds, pat, inner })`. Folds are points from where the cloth hangs to its hem |
| tapered shapes | `tube([[x, y, radius], ...])` |
| head | `head({ sk, yaw, pitch, roll, ex, over })`. `over(on)` draws hair, glasses, a hat: `on(az, el)` gives the place of any point on the turned head |

Colours: `SKINS` has clay, light, tan, brown, deep. `tones(base)` makes shade, light and line for any cloth colour.

## Faces people like

- Big, calm eyes, set at half the height of the head or a little lower. Two highlights, the larger one toward the light.
- The face turns with the head: place eyes, nose and mouth with `on(az, el)`, never as a flat sticker.
- A smile lives in the cheeks and the lower lids too. Mouth alone looks painted on. `smile` 0.6 to 0.9 with `brow` 0.2 reads as friendly; an open mouth above 0.8 while the eyes stay wide open looks like shouting.
- Mirror nothing exactly. A brow 2 px higher and a head rolled by 2 to 4 degrees make a person.
- Blinks last about five frames. Eyes move first, the head follows 0.1 s later, then the shoulders.

`ex` takes `open`, `look: [x, y]`, `smile`, `o` (mouth open), `brow`, `worry`, `happy` (closed smiling eyes), `blush`.

## Line and shade

- Ink outside, fill on top: `stroke(path, ink, 6); fill(path, colour)`.
- Shade only inside the shape: `clip(path, () => softLine(...))`. A wide soft shade on one edge, a thin light on the other, always from the same side (`sd: 1` = light from the left).
- Where two parts meet (arm and body, hand and forearm) there is no line: `strokeEx` leaves a gap.
- Dark colour in the line, never pure black.

## Loose cloth and hair

`trail()` and `strip()`, see `movement.md`. Two strips with different seeds, the back one darker, look like one scarf with thickness.
