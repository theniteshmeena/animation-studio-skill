# Backgrounds

`bg/` paints detailed places without any picture from the internet. A building is a relief: every bead, arch and stone has a real height, one sun lights it, hollows get shade and ledges throw shadows. That is why it looks carved and not drawn.

```bash
python3 bg/scenes/street.py        # 15 to 30 s, writes plates/street.jpg
```

Ready scenes: `street`, `room`, `door`, `bridge` (a foggy night and a coloured morning from one drawing), `starroad`, `peak`. Copy the nearest one and change it. An ordinary picture in `plates/` works as well, if the user has the right to use it.

## How a scene is made

```python
import sys, os; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *
W, H = 1400, 2300                                          # larger than the frame, so that the camera can move
b = grad(W, H, [(0, '#3f8fe8'), (.5, '#fff0d8'), (1, '#fff0d8')])       # sky
clouds(b, 60, 560, 8, '#ffffff', '#fff4ec', '#a8c0ec')
s = Rel(W, 2000, 2, 9)                                     # a relief: width, height, supersampling, seed
s.box(0, 300, W, 1560, 20, 2, '#f8e0b8')                   # x0, y0, x1, y1, height z, bevel, colour
arch(s, 700, 900, 220, 90, 1300, 24, '#e07a4a', 7)         # an opening with seven cusps
pillar(s, 520, 700, 1500, 60, 30, '#c8583a')
s.weather(.09, .35, .26, 3)                                # stains, roughness, tears under the ledges
s.shade(sun=(-.58, -.58, .58), sunc='#fff0d0', si=2.1, sky='#a0c8ff', ski=.68, shl=90, lamps=[(700, 1240, 60, 560, '#ffcf7a', 1.8)])
over(b, s.img(1.03, 1.03, 1.08), 0, 90)                    # lay it on the sky
floor(tiles(10, '#d8c0a0', '#b89878', '#8a6a58'), W, 1690, H, b)         # tiles in perspective from y 1690
b = finish(b); save(b, 'myplace')
```

| File | Holds |
|---|---|
| `relief.py` | `Rel`: `box`, `tor`, `cove`, `lathe`, `bead`, `cap`, `ring`, `disc`, `poly`, `mask`; rows of `petals`, `dentils`, `beads`, `gavs`, `scroll`, `diamonds`, `jaali`; `courses` for stone blocks, `weather`, `shade`, `img` |
| `arch.py` | `arch`, `pillar`, `eave`, `plinth`, `niche`, `dome`, `chhatri`, `spire`, `phams`, `steps`, `stonewheel`, `elephant`, `lion`, `fig` |
| `plate.py` | `grad`, `sun`, `rays`, `stars`, `clouds`, `mountain`, `fog`, `water`, `floor`, `tiles`, `leafy`, `limb`, `garland`, `over`, `screen`, `finish`, `save` |

## What makes a background rich but calm

- **Three planes:** something far (sky, hills), the place itself, something near at an edge. Fog or a lighter tint between them.
- **Detail in rows, rest in between.** A carved cornice needs a plain wall under it. Detail everywhere is noise.
- **One sun.** The same direction for relief, clouds, water and for the hero's `rim`.
- **Leave a stage.** The middle, from about y 700 to y 1700, stays simple and a little darker or lighter than the hero.
- **The ground reaches the bottom edge**, and its perspective fits the camera height: far edge at y 1650 to 1750 for a standing figure.
- **Signs of life:** worn steps, lamps, jars on shelves, washing, birds. Three are enough.
- Colours: two main hues and one accent. Look at it at the size of a stamp: is the hero's place clear?

To change the light of a finished plate use `tinted()` or `lampLit()` in the film. To change the time of day, draw it twice from one script with the same seeds, as in `bridge.py`: then the two pictures match and one can open inside the other.

Landscape or square films: set W and H in the script to about 1.3 times the frame.
