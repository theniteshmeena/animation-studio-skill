# Hands

A 3D hand with 25 joints is posed for every frame, then shaded and inked like a drawing. So a hand can turn, foreshorten and wrap round things and still look hand-drawn.

`node tools/hands.mjs hands.png` draws all gestures. Add an angle in degrees to see them from another direction: `node tools/hands.mjs hands.png 0`.

## On an arm

`arm()`, `mannequin()` and `walker()` take a spec: `{ W: [x, y], pose, ha, pref }`.

- `W` the wrist, in the figure's own units, origin at the base of the neck.
- `ha` where the fingers point: 0 right, PI/2 down, -PI/2 up. Leave it out and the hand goes straight on from the forearm. That is always natural, so start there.
- `pose` a gesture name, or `{ base: 'pinch', P: [...], pitch: .1 }`, or `{ mix: ['reach', 'fist', k] }`, or a full spec with a grip.
- `pref` where the elbow goes: `'d'` down, `'u'` up, `'o'` away from the body, `'i'` toward it, `'l'`, `'r'`.

Gestures: relax, rest, reach, tap, offer, pour, scoop, cup, tray, grab, press, hug, open, stop, wave, fist, point, thumbup, pinch. Two hands: `joined(skin, sd, yaw)`, `cupped(skin, sd, yaw, inside)`.

## Which way the palm looks

A gesture has a rule `k` for the palm:

- `'rig'` turns with the arm, `f` degrees toward the viewer.
- `'up'` looks up, tilted `f` degrees toward the viewer. For offering and carrying.
- `'abs'` keeps the direction `P: [toward the body, down, toward the viewer]`. `[0, 0, 1]` shows the palm, `[0, 0, -1]` the back of the hand.

When a grip is hard to read, turn the palm: `P: [.7, .1, .7]` shows thumb and first finger of a pinch from almost every angle.

## Holding things

```js
const ball = { pose: 'offer', grip: { kind: 'ball', r: 34, k: closed, draw: (x, y) => toy(x, y, 34) } };
```

| `kind` | For | Options |
|---|---|---|
| `ball` | fruit, ball, cup from the side | `r` |
| `rod` | handle, stick, strap | `r`, `x` how far out on the palm; `draw` also gets the angle on screen |
| `pinch` | seed, ring, thread, star | `r` about 6 to 18 |
| `dish` | plate, book, phone lying on the palm | `inside(x, y)`, `c`, `zf` |

`k` from 0 to 1 closes the fingers. They stop when they touch the thing, each one at its own angle. `draw` is called in the middle of the hand: what lies behind it is already drawn, the fingers in front come after. So you never have to cut a hand by hand. If the thing has a thick ink line, `pad` says how far it reaches beyond `r` (3.5 px unless you say otherwise); without it the line would run across the fingers.

**The thing leads, the wrist follows.** Move the object on a good path, then ask where the wrist has to be:

```js
const off = heldOffset(spec, ha, side, scale);       // wrist to object, for exactly this spec and angle
const W = [objX - off[0], objY - off[1]];            // then into the figure's units
```

`scale` is the size of the hand on screen: 0.76 times the size of the figure. Use the same spec for `heldOffset` and for the drawing. If they differ, the object floats beside the fingers.

`tipOffset(spec, ha, side, 'index')` does the same for a fingertip: buttons, screens, bells.

## Rules that came from real corrections

1. **Wrist in line.** If `ha` differs from the forearm by more than about 30 degrees, move the elbow (`pref`, or a different `W`) until it does not. A bent palm is the first thing people see.
2. **Contact.** Fist or pinch, the fingers touch the object. Check with a crop at three moments: before, at, and after the contact.
3. **An object between two hands:** near arm `over: true`, and draw the object in `between()`. Then one hand is behind it and one in front.
4. **A hand on a rim** (pot, wall, table): draw the rim over the arm, then the same hand again on top of the rim, with the same scale and the same light. Any difference shows as a double hand.
5. **A key in a lock** is drawn behind the lock plate. A pen tip touches the paper, not the air above it.
6. **Never a flat copy.** Left and right hands get different seeds, and slightly different angles.
7. **Folded arms and hugs:** the hand lies on the other sleeve, with `hug`, drawn last.
8. **Size.** 0.76 of the body scale for adults, 0.64 for children. A hand is as long as the face from chin to hairline.

## New poses

Finger angles are `[knuckle, middle joint, end joint, spread]` in degrees, thumb `[roll across the palm, away from it, joint, end joint]`. Add to `POSES`, then to `GESTURES`. Let the little finger bend about 5 to 10 degrees more than the first: equal fingers look like a glove. `grasp(base, { c, r, axis })` works the angles out from an object.
