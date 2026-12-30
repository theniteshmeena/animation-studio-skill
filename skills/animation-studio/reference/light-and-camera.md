# Light and camera

## `actor()`: put a character into the light of the scene

```js
actor(() => world(C, 1, () => mannequin({...})), {
  amb: '#a79ee6',                              // colour of the room, multiplied in
  key: [x, y, radius, '#ffc04a', 1],           // a lamp near the hero, in frame pixels. A list of them is fine
  rim: [[-6, 5, '#ffd98a', .85, 9], [7, -3, '#9a8cff', .7, 9]],   // bright edges: [dx, dy, colour, strength, softness]
  shadow: [10, 24, 30, .35],                   // [dx, dy, blur, strength]
  aura: [40, '#ffd98a', .5]                    // a soft light round the figure
});
```

- Without `amb` a character looks pasted on. Take the colour from the background, but lighter: `#beb4e4` for a blue evening, `#ffe8d0` for a warm room, `#fff0dc` for sun.
- Rim: warm on the side of the lamp, cool on the other. This one line separates the hero from the background better than any outline.
- Give each actor in a shot its own `id` if they are nested or drawn twice.
- A light held between the fingers: draw the hand, draw the light, then the hand once more with `soft: [x, y, radius]` and `alpha: .6`. The fingertips close over the light without an edge.

## One light that does the work

Decide where the brightest spot is, and let the light go there before the action does. The surroundings are at least twice as dark: `mood(edgeColour, '#ffffff', x, y, r0, r1, strength)`.

`lampLit(plate, C, depth, duskColour, x, y, radius)` paints the background in dusk colours with one pool of its true colours round a lamp. Move x and y with the lamp and the paint wakes up as it passes. A last argument `{ blur: 9 }` puts it out of focus.

A small bright thing (star, flame, screen) is three layers: `glow` large and weak, `glow` small and strong, then the thing. Then it lights the face: `key` at the same place.

## Brushes (`engine/light.mjs`)

`glow` `rays` `star` `sparks` `streaks` `wave` `comet` `orbit` `flare` `sweep` `smoke` `motes` `night`

For those with a `t`, it is the time since the hit: `sparks(t - 1.2, x, y, {...})` draws nothing before 1.2 s. `orbit` is called twice, before and after the thing it circles.

A strong landing is a stack on the same frame: `streaks`, `wave`, `sparks`, a `knock` of 8 to 16 px, and for three frames `split(10)`. Use the full stack once or twice in a film. If every cut has it, none has it.

## Plates and depth

`plate(name, C, depth, { s, ox, oy, blur, a })` draws `plates/name.jpg` under the camera.

| Depth | For |
|---|---|
| 0.3 to 0.5 | sky, mountains |
| 0.7 to 0.9 | houses, walls |
| 1 | the hero and the ground under the feet |
| 1.3 and more | leaves, posts, cloth close to the lens, blurred 10 to 14 px |

The plates are 1400x2300 for a 1080x1920 frame, so the camera has room. If a plate ends inside the frame, `tools/check.py` reports a gap at that edge: make `s` larger or move less.

## Camera

`cam(t, [[second, x, y, zoom, tilt], ...])`. x and y are the point in the middle of the frame, `[540, 960, 1]` is the plain picture.

- A film needs a real change of size: wide, then close, or the other way round.
- The camera arrives 0.1 to 0.2 s after the action. If it arrives first, it gives the surprise away.
- Zoom 1.0 to 1.2 for a calm shot, 1.4 for a look at a hand, 2 only for an extreme close-up. Draw a close-up as its own shot, larger, instead of zooming into a small figure.
- No shaking to add energy. `knock` belongs to a hit and is over after 0.3 s.
- `onScreen(C, depth, x, y)` tells where a point of the world is in the frame: for lamps, effects and `key`.

## The last grade

`film()` finishes every frame with a little contrast, bloom and darker corners. Change it with `grade: { contrast: .16, bloom: .16, corners: .9 }`, or switch it off with `grade: false`. Words are drawn after it and stay sharp.
