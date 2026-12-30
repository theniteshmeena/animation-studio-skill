<p align="center">
  <img src="docs/banner.jpg" alt="Animation Studio, a film studio in code for Claude. A clay figure with an orange scarf holds a shining star between thumb and first finger." width="100%">
</p>

<h1 align="center">Animation Studio</h1>

<p align="center">
  <b>A Claude skill that makes animated videos entirely in code, drawn in 2D or with realistic 3D people.</b><br>
  You say what should happen. Claude plans the shots, draws every frame, checks the hands and renders the film.
</p>

<p align="center">
  <a href="https://github.com/theniteshmeena/animation-studio-skill/actions/workflows/test.yml"><img alt="Tests" src="https://github.com/theniteshmeena/animation-studio-skill/actions/workflows/test.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-f2a93b"></a>
  <a href="#install"><img alt="Claude skill and plugin" src="https://img.shields.io/badge/Claude-skill%20%2B%20plugin-d97757"></a>
  <img alt="Node.js 20 or newer" src="https://img.shields.io/badge/Node.js-20%2B-3f8f4f">
  <img alt="No GPU needed" src="https://img.shields.io/badge/GPU-not%20needed-5b5bd6">
  <img alt="Output: mp4, any size" src="https://img.shields.io/badge/output-mp4%2C%20any%20size-2a9d9d">
</p>

<p align="center">
  <img src="docs/loop-walk.gif" width="32%" alt="A clay figure walks through a street at dusk with a lantern. Its light moves along the shops.">
  <img src="docs/loop-hold.gif" width="32%" alt="The figure reaches up and takes a star out of the sky with thumb and first finger.">
  <img src="docs/loop-3d.gif" width="32%" alt="A realistic 3D woman lifts a lantern in a painted street at dusk, looks at it and smiles. The light moves over her face and over the wall.">
</p>

<p align="center">
  <b><a href="docs/demo.mp4">Watch the 16 second demo film</a></b><br>
  <sub>No image generator, no stock footage, no drawing tablet. Every picture on this page was made with the code in this repository.</sub>
</p>

---

## Say it, get a film

> Make a 12 second reel: a boy in a yellow raincoat plants a glowing seed, and a tree of light grows.

> Animate two hands opening an old letter. Close-up, warm lamp from the left.

> A realistic woman lifts a lantern in a dark street and smiles at the camera. 5 seconds.

> Turn these five steps into a 30 second explainer, 1920x1080, with animated captions.

> The person in my animation slides over the floor and the hands look broken. Fix it.

Claude writes a short motion sheet, draws a few stills, enlarges the hands and faces to check them, corrects what is wrong and only then renders the video.

## Why it does not look generated

Cheap animation gives itself away in the same few places. The studio has a real mechanism for each of them, so the result does not depend on a lucky prompt.

| What usually goes wrong | What happens here |
|---|---|
| Hands like gloves, things floating beside the fingers | A 3D hand with 25 joints is posed for every frame and inked like a drawing. The fingers close until they **touch**. |
| Feet that slide | The step is worked out from the ground up. The foot that carries the weight **does not move**. |
| Characters that look pasted on | The colour of the room, the lamp and the bright edge are painted onto the character, **from the same lamp** you see in the picture. |
| Robot movement | Hands travel on arcs, big moves have a wind-up, and scarves, hair and lamps **swing on after the stop**. |
| Flat, empty backgrounds | Buildings are **carved as relief** and lit by one sun: every bead, arch and stone throws its own shadow. |
| A hard cut every two seconds | **12 joins** that carry the movement over: whip, push, portal, wipe, water, shatter and more. |

### Hands that hold

<p align="center"><img src="docs/hands.jpg" width="92%" alt="A sheet of 24 hands: relax, rest, reach, tap, offer, pour, scoop, cup, tray, grab, press, hug, open, stop, wave, fist, point, thumbs up, pinch, holding a ball, a rod and a coin, joined hands, cupped hands."></p>

19 gestures, 4 grips, joined and cupped hands. Give a grip the size of the thing, and each finger finds its own angle. What lies behind the thing is hidden, what lies in front covers it.

### Feet that stay

<p align="center"><img src="docs/walk.png" width="92%" alt="Eight moments of one walk cycle, side by side, with a scarf that trails behind."></p>

Heel, flat, toe, swing. The steps get shorter when the figure slows down, the hips sink with the weight, and the arms answer the legs.

### Speed with weight

<p align="center"><img src="docs/loop-wheel.gif" width="32%" alt="A golden wheel spins, slows down peg by peg and stops."></p>

Nothing starts or stops at once. A big move pulls back first, a wheel slows down peg by peg, and what hangs on a figure swings on after the stop.

### Light with a source

<p align="center"><img src="docs/light.jpg" width="92%" alt="The same figure four times: pasted on, with the colour of the room, with the lamp, with a rim light."></p>

One call puts a character into the scene. When the lamp moves, its light moves over the hero and over the wall behind.

<p align="center">
  <img src="docs/loop-light.gif" width="32%" alt="Two cupped hands, lit by the star that floats above them.">
  <img src="docs/loop-dawn.gif" width="32%" alt="A grey night on a bridge turns into a coloured morning, and the figure cheers.">
</p>

### Drawn, or real

<p align="center"><img src="docs/person-3d.jpg" width="92%" alt="A realistic 3D woman in a painted street at dusk holds up a lantern and smiles. The flame lights her face, her sleeve and the shops behind her."></p>

The same studio can use realistic people. `studio3d` poses them in Blender, with motion capture for the body, a wrist that never bends further than a wrist can, and fingers that close until the skin touches. Then they walk into the painted places, with the same light, joins and captions.

<p align="center"><img src="docs/hands-3d.jpg" width="92%" alt="Four realistic hands: on the handle of a lantern, round a ball, with a coin between thumb and first finger, and round a staff."></p>

115 people and 471 movements are one command away. They come from Microsoft's free Rocketbox library and are fetched only when you ask for them.

### Joins that carry the movement

<p align="center"><img src="docs/joins.jpg" width="92%" alt="Twelve transitions caught in the middle: push, four whips, flash, soft, wipe, shatter, burn, portal, water."></p>

### Places with depth

<p align="center"><img src="docs/backgrounds.jpg" width="92%" alt="Seven painted backgrounds: a street, a room, a carved door, a bridge at night and in the morning, a road of stars, a mountain peak."></p>

Six scene scripts, seven backgrounds. Copy the nearest one, change the arches, the colours and the sun, and you have a place nobody else has.

## Install

You need [Node.js](https://nodejs.org) 20 or newer and [ffmpeg](https://ffmpeg.org). Python 3 is only needed to paint new backgrounds, and [Blender as a Python module](https://pypi.org/project/bpy/) only for the 3D people. Choose one way.

**Claude Code, as a plugin** (easy to update)

```text
/plugin marketplace add theniteshmeena/animation-studio-skill
/plugin install animation-studio@animation-studio-skill
```

**Claude Code, as a folder**

```bash
git clone https://github.com/theniteshmeena/animation-studio-skill
mkdir -p ~/.claude/skills
cp -R animation-studio-skill/skills/animation-studio ~/.claude/skills/
```

For one project only, copy it into `.claude/skills/` of that project. That way it also works in cloud sessions, for everybody who opens the project.

**The Claude app** (web, desktop, phone)

1. Download [animation-studio.zip](https://github.com/theniteshmeena/animation-studio-skill/raw/main/download/animation-studio.zip).
2. Open [claude.ai/plugins](https://claude.ai/plugins), press **Add**, then **Upload plugin**, and choose the file. Code execution has to be switched on.

**Other agents that read `SKILL.md`** (Codex, Cursor, OpenCode and more)

```bash
npx skills add theniteshmeena/animation-studio-skill
```

The skill is made for Claude and tested with Claude. In other agents it should work the same way, because everything it runs is plain Node, Python and ffmpeg.

Then simply ask for a video. Or call it by name: `/animation-studio` (as a plugin: `/animation-studio:animation-studio`).

## Use it without any AI

It is an ordinary Node project with one dependency.

```bash
bash animation-studio-skill/skills/animation-studio/studio/setup.sh ~/my-film
cd ~/my-film
node tools/look.mjs look.png 6 0.5,2,4.4,7.6,11.4,14.6     # six finished frames side by side
node tools/render.mjs seg && bash tools/join.sh seg film.mp4
```

A shot is a function of time. This one lets somebody stand in the street and wave:

```js
export function hello(t) {                                            // t = seconds since the cut
  const C = cam(t, [[0, 540, 960, 1.0], [2, 540, 900, 1.12]]);        // one slow push in
  plate('street', C, 0.9);                                            // a painted place, a little further away
  const R = arms(t, [[0.4, [142, 334], 'rest', 1.54], [1.0, [206, -112], 'wave', -1.4]]);
  actor(() => world(C, 1, () => mannequin({ x: 540, y: 800, s: 0.9, t, R, head: calm(t, 4) })),
    { amb: '#ffe8d0', key: [300, 500, 900, '#ffd08a', 0.8], rim: [6, -4, '#8ab0ff', 0.7, 8] });
}
```

Every frame depends on `t` alone. So you can draw second 11.4 without drawing the ones before it, change one shot without touching the others, and render on two cores at once.

## What is inside

```text
skills/animation-studio/
  SKILL.md            what Claude reads first: order of work, rules, map
  reference/          eight short guides: movement, hands, characters, light and camera,
                      joins and effects and words, backgrounds, people in 3D, rendering and checking
  studio/
    engine/           hands, body, walk, camera, light, 12 joins, effects, captions, props, wheel
    bg/               the background painter and six scenes
    film/             the demo film: five shots, one principle each
    tools/            look, crop, hands, render, join, check, self-test
  studio3d/           realistic people: posing, faces, light, rendering, and the frames in between
```

The guides are written for Claude, but they are good reading for anyone who animates in code: how to time a move, why a wrist looks broken, where the brightest spot belongs.

## Measured, not promised

`npm test` draws every part once and measures what this page claims:

```text
ok    19 gestures, joined and cupped hands draw
ok    thumb and first finger touch a small thing  (largest error 3.0 mm)
ok    a planted foot does not slide  (0.00 px while the body moves 91 px)
ok    12 joins and the cut
ok    37 light, effect and prop brushes
ok    the same second gives the same picture
ok    5 shots of the film survive their joins
```

`python3 test3d.py` does the same on the real skin of a 3D person:

```text
ok    the fingers touch what they hold  (largest gap 0.7 mm)
ok    and do not go through it  (deepest 2.4 mm)
ok    no wrist bends further than a wrist can  (limits 24 back, 20 forward, 11 sideways, in degrees)
ok    the arms stay when the head turns  (0.00 mm)
```

And `tools/check.py` watches the finished video for jumps, gaps at the edges and flashes. More than two bright flashes in a second are reported, because they can harm people with epilepsy.

## Questions

**Does it need a graphics card?** No. It draws on the processor. The demo film (480 frames in 1080x1920) takes about two minutes on two cores. 3D people need more patience: about 6 seconds per picture in 540x960, about 25 in 1080x1920.

**Reels, Shorts, YouTube, square?** All of them. 1080x1920 at 30 fps is the default, and `film/config.json` changes it. Say the shape first, so the shots are laid out for it.

**Which languages can the captions use?** Latin and Devanagari are included (English, Hindi, Marathi, Spanish, German and many more). For another script, put a font into `fonts/`.

**Does it make sound?** No, pictures only. Lay your own voice and music under the finished video.

**Are there ready characters?** In 2D only the clay mannequin, as a stand-in: you describe your own hero, and Claude builds it from the same arms, legs, hands and cloth. In 3D you can choose one of 115 people.

**May I earn money with the films?** Yes. The licence is MIT, and what you make is yours.

## Made by

**Nitesh Kumar Meena** ([@theniteshmeena](https://github.com/theniteshmeena))<br>
Creator and Software Engineer (Frontend Developer)

I tell stories with animation. Come and watch:

<p>
  <a href="https://www.youtube.com/@ashishstorywala"><img alt="YouTube: AshishStoryWala" src="https://img.shields.io/badge/YouTube-%40AshishStoryWala-ff0033?style=for-the-badge&logo=youtube&logoColor=white"></a>
  <a href="https://www.instagram.com/panchangalert"><img alt="Instagram: PanchangAlert" src="https://img.shields.io/badge/Instagram-%40PanchangAlert-d6336c?style=for-the-badge&logo=instagram&logoColor=white"></a>
  <a href="https://www.facebook.com/ashishstorywala"><img alt="Facebook: AshishStoryWala" src="https://img.shields.io/badge/Facebook-%40AshishStoryWala-0866ff?style=for-the-badge&logo=facebook&logoColor=white"></a>
</p>

Made something with it? Show it in the [issues](https://github.com/theniteshmeena/animation-studio-skill/issues). If it saved you a day of work, a star helps other people find it.

## Licence

[MIT](LICENSE). The hand mesh, the fonts and the 3D people come from others and keep their own free licences: see [THIRD_PARTY.md](skills/animation-studio/THIRD_PARTY.md).
