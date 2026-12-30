# Contributing

Ideas, fixes and new parts are welcome: a gesture, a join, a background, a clearer sentence in a guide.

## Try your change

```bash
git clone https://github.com/theniteshmeena/animation-studio-skill
cd animation-studio-skill/skills/animation-studio/studio
npm install
npm test                                   # draws everything once and measures the promises
node tools/look.mjs look.png 6 24          # 24 moments of the demo film
```

Open `look.png` before and after. The tests find broken contact and sliding feet, but they cannot see taste.

For a change in `studio3d/`, make a work folder with `bash studio3d/setup.sh ~/my-people` and run `python3 test3d.py` in it.

## Rules that keep the studio working

- **Everything comes from `t`.** No `Math.random()`, no counters, nothing kept from the frame before. Use `hash`, `noise` and `rng`.
- **Hands touch what they hold.** Add an enlarged picture of every new grip to the pull request (`node tools/crop.mjs`).
- **No more than two bright flashes in a second.**
- **Only your own work, or work with a free licence.** Name the source in `skills/animation-studio/THIRD_PARTY.md`. No known characters, no logos, no pictures of real people.
- If a part is new, say in the matching file under `reference/` when to use it, in one or two sentences. Claude reads those files, so short and exact beats long.
- After a change under `skills/`, run `bash docs/pack.sh`. It packs the zip that people upload in the Claude app.
- The pictures of the README are drawn by `docs/pictures.mjs`. If your change alters them, draw them again.

## Report a fault

Say what you saw, what you expected, and the second of the film. A picture from `node tools/look.mjs` or a crop helps more than any description.
