# People in 3D

`studio3d/` poses realistic people in Blender and renders them on a clear background. The 2D studio then puts them in front of its painted places, with its light, joins and captions. Use it when the user wants real-looking people, a talking-head size face, or hands in real light. For a drawn look stay with the 2D figure: it takes 0.3 s per picture instead of 25.

## Set up

```bash
bash <this skill's folder>/studio3d/setup.sh ~/my-people
cd ~/my-people
python3 demo.py look 0,1.2,3.3
```

It copies the kit, fetches one person and one movement, and `demo.py` draws three stills. It needs `git` and Blender as a Python module: `pip install bpy numpy opencv-python-headless`. That is a download of some hundred MB, and every version of `bpy` works with exactly one version of Python (bpy 5.3 with Python 3.13), so tell the user before you install it.

People and movements come from the Microsoft Rocketbox library, which is free for any use (MIT): 115 people, 471 clips.

```bash
python3 get.py --list figures                # and --list clips
python3 get.py Male_Adult_07                 # about 90 MB with its textures
python3 get.py --clip m_idle_breathe_01 f_walk_neutral
```

They are ready-made strangers. Change skin tone and clothes with `Figure(name, tone=(saturation, brightness, gamma), tint=(r, g, b))`, and show the user a still before you render a film. Do not build the likeness of a real person from them.

## A shot

```python
new_scene()
hero = Figure("Business_Female_01")
lights("dusk", around=(0, 0, 1.45))                      # day, room, dawn, dusk, night
camera((0.1, -3.3, 1.42), (0.1, 0, 1.28), 88)            # place, target, lens: 50 calm, 85 for faces

def pose(t):                                             # everything comes from t, as in the 2D studio
    hero.play("f_idle_breathe_01", t)                    # 1. body, from motion capture
    hero.face(smile=ease(t, 1, 2)).look((0, -3, 1.45), head=0.4).blink(blinks(t, 2))      # 2. face
    middle, axis = hero.hold("L", "rod", 0.0095, arc(t, [...]), fingers=(0, -1, 0.3), palm=(0, 0, -1))   # 3. arms
    return {"lamp": middle}                              # points that the 2D studio should follow

film("lantern", 4.2, pose, 1080, 1920, every=2, samples=14, fast=[(0.7, 1.5)])
```

z is up, the figure looks along -y, one unit is a metre. "L" and "R" are the figure's own sides. Always in this order: body, face, arms, fingers, things.

`demo.py` is a complete example. Copy it and change it.

Body: `play(clip, t)` keeps the figure in its place, `play("f_walk_neutral", t, stay=False)` walks over the ground with the recorded steps, about 1.3 m a second along -y. `mix=(other clip, its second, 0..1)` goes from one movement into the next, half a second is enough. `at` and `turn` of the figure place it. Clips that begin with f_ and m_ fit women and men, and both work on everybody.

## Hands

| Call | Does |
|---|---|
| `reach(side, point, elbow)` | brings the wrist to a point. `elbow` is the direction it points to |
| `hand(side, fingers, palm)` | where the fingers point and where the palm looks. Without `fingers` the hand goes straight on |
| `fingers(side, "relax")` | open, flat, relax, cup, point, fist. `mix=("fist", k)` goes from one to the other |
| `hold(side, kind, r, point, fingers, palm, close=k)` | brings a thing to a point and closes the hand round it. Returns where it lies and its axis |

`kind` is `rod` (handle, stick), `ball` (fruit, ball, cup) or `pinch` (seed, coin, thread; `r` is half of its thickness). Each finger is bent until its skin touches, the thumb looks for its own place, and the result is corrected on the real skin of the figure (half a second, once for every thing). Put the thing at the returned middle and axis, not at the point you asked for: the wrist may have needed a little room.

What keeps hands natural, and why you should not fight it:

- The wrist stays within 24 degrees back, 20 forward, 11 sideways. If the result points elsewhere, the arm is in the wrong place: move the point or the elbow, do not raise `limit`.
- The elbow swings by itself until the wrist is easy, and the forearm takes half of the turn.
- During a lift turn `fingers` and `palm` early. A hand that still points down at chest height pushes the elbow up like a wing.
- What hangs stays upright: take only the direction of the axis from `hold`, and add the swing with `settle()`.

`python3 test3d.py` measures all this on the skin of the figure you use.

## Faces

`face(smile=.8)` with calm, smile, joy, wonder, worry, think, rest. Mix them, and add single shapes by name (`JawOpen=.1`). `smile` keeps the lips closed and is the friendliest; `joy` shows teeth. Stay between .5 and .9: more looks forced, and a forced smile frightens. Eyes go first, the head follows 0.1 to 0.2 s later: give `look` a point that moves, and `head=.3` to `.5`.

Light makes the face. One soft key from the side of the lamp, a weak fill, an edge from behind. Lamps that are seen need a `bulb()` inside them, and their glass must not throw a shadow (`visible_shadow = False`).

## From 3D to the film

```bash
python3 kit/between.py lantern                 # makes the pictures between the rendered ones
mkdir -p ~/my-film/frames && cp -R frames/lantern ~/my-film/frames/      # into the work folder of the 2D studio
```

```js
import { actor } from '../engine/core.mjs';
import { lampLit } from '../engine/stage.mjs';
import { glow, motes } from '../engine/light.mjs';
import { person, follow } from '../engine/people.mjs';

export function lamp(t) {
  const [x, y] = follow('lantern', 'lamp', t);                         // where the flame is on the screen
  const C = { x: 600, y: 1010, z: 1.28, r: 0 };
  lampLit('street', C, 1, '#4e4c9c', x, y, 950, { blur: 9 });          // the wall wakes up where the lamp is
  glow(x, y, 640, '#ffa640', 0.4);
  motes(t, 26, { a: 0.6 });                                            // behind the person: nothing drifts over a face
  actor(() => person('lantern', t), { shadow: [14, 10, 40, 0.4] });    // light is already on the person: no amb, no key
  glow(x, y, 210, '#ffb84a', 0.35);
}
```

A real camera has little depth of field near a face, so a background behind a 3D person looks right with `blur` 6 to 12.

`person(name, t, { x, y, s, a, loop })` draws the picture of second t. For a close-up render a second film with the camera nearer. Do not enlarge a picture by more than 1.3.

## Time

On two cores with `samples=12`: about 6 s per picture at 540x960, about 25 s at 1080x1920. A shot of 4 s with `every=2` is 60 to 80 pictures, so 8 minutes small and half an hour large. Look at stills first, then render small, then large. Tell the user how long it takes. Pictures that exist are kept, so a stopped film goes on where it was: delete `frames/<name>` after a change.

| You see | Reason |
|---|---|
| double edges, smeared bars in fast moves | `between.py` had to guess too much: name these seconds in `fast` |
| the arm swings when the head turns | `look` was called after the arms of the next picture: keep the order above |
| a white ball in a lamp | the bulb is seen: use `bulb()`, it hides itself |
| a hand that floats beside the thing | the thing was drawn at the wish and not at the returned middle |
| `No module named mathutils` | `import bpy` has to come first |
