# Rendering and checking

| Command (in the work folder) | Does |
|---|---|
| `node tools/look.mjs look.png 6 0.5,1.2,3` | finished frames side by side. `6 24` instead of seconds: 24 moments over the whole film. `S=.4` larger |
| `node tools/crop.mjs c.png 1.2@300,900,420,420 ...` | enlarged parts: second@x,y,width,height |
| `node tools/hands.mjs hands.png` | all gestures |
| `DRAFT=1 node tools/render.mjs seg` | half size, quick |
| `CLIP=2.5,4 node tools/render.mjs seg` | only these seconds, as `clip.mp4` |
| `node tools/render.mjs seg` | every shot at full size, one file per shot |
| `node tools/render.mjs seg 3,4` | only shots 3 and 4 |
| `bash tools/join.sh seg film.mp4` | joins the files without a second encoding, and writes a small copy |
| `python3 tools/check.py film.mp4 3.4,6.5` | jumps, flashes, gaps at the edges. The numbers are the cuts |
| `npm test` | after a change in `engine/`: every gesture, grip, join and effect once, and the measured promises (fingers touch, feet stay, frames repeat) |

Size and speed: `film/config.json`, or `SIZE=1920x1080 FPS=24` in front of a command. Upright 1080x1920 is the default. Positions in your shots are pixels, so write them with `W`, `H`, `CX`, `CY` if a film has to work in two shapes.

## Time and memory

About 0.2 to 0.4 s per frame on one core. A film of 60 s is 1800 frames, so 8 to 12 minutes on one core. Start `render.mjs` twice at the same time to use two cores: they share the shots between them. Each worker needs about 2 GB. Do not start a third on a machine with 8 GB.

`hand()` and wide `filter = 'blur()'` cost the most. Blur at half or quarter size and scale up, as `actor()` does.

## Changing a finished film

- One shot: delete `seg/sNN.mp4`, render again, join. A join is stored in the file of the shot **before** it, so if the join changes, delete that one as well.
- New words only: they are part of the frames, so the shots that carry them have to be rendered again.
- Same film, smaller file: encode the finished film again. Draw nothing.
- After a stopped render there may be a `.claim` or `.part.mp4` file. Delete them, then start again.

## Looking

The tools find gaps and jumps. They cannot see taste. Look at a sheet of the **finished** file, not of the draft, and ask:

1. Cover the words. Can a stranger say what happens?
2. Name the three cheapest-looking things. Fix them. Look again.
3. Every hand that holds something: does it touch? Is the wrist in line?
4. Every foot on the ground: does it stay?
5. Is there anything over a face? Does an effect run into the next shot?
6. Do the first and the last frame deserve to be a picture?

For a film that repeats, the last frame should run into the first: same place, same direction of movement, no effect half finished.

## If something is wrong

| You see | Reason |
|---|---|
| flicker between frames | something does not come from `t`: `Math.random()`, a counter, a value kept from the last frame |
| a character vanishes for a frame | a time before 0 or after the last key: joins call a shot a little before it starts and after it ends. Let keys begin at -0.3 |
| everything after one shape is faint | `globalAlpha` was changed and not restored: use `fill(path, colour, alpha)` or `g.save()` |
| a double hand | the second drawing has another scale or light |
| `plate 'x' is not loaded` | add it to `load()` in `film/film.mjs` |
| boxes instead of letters | the font has no such letters: add one to `fonts/` |
