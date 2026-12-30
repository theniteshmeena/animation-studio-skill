"""Draws docs/hands-3d.jpg, four hands that hold something, with the 3D kit itself.

STUDIO3D=~/my-people python3 docs/pictures3d.py            # a work folder made by studio3d/setup.sh
STUDIO3D=~/my-people python3 docs/pictures3d.py person     # the demo as one large picture, then: node docs/pictures.mjs person
"""

import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.join(HERE, "../skills/animation-studio")
sys.path.insert(0, SKILL + "/studio3d/kit")
import bpy  # noqa: F401  first, because it brings mathutils with it
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont
from figure import Figure, new_scene
from film import camera, film, lights, still
from things import ball, coin, lantern, rod

if sys.argv[1:] == ["person"]:
    from between import between

    sys.path.insert(0, SKILL + "/studio3d")
    sys.argv = ["demo.py"]
    import demo

    folder = os.path.abspath(SKILL + "/studio/frames/person")
    film("person", 1 / 30, lambda t: demo.pose(3.3), 1080, 1920, every=1, samples=40, folder=folder)
    between(folder)
    sys.exit()

SIZE = 520
new_scene()
hero = Figure("Business_Female_01")
lights("room", around=(0, 0, 1.5))


def put(thing, middle, axis, along="x"):
    """the thing at the place that hold() returned, turned to its axis"""
    a = Vector({"x": (1, 0, 0), "z": (0, 0, 1)}[along])
    thing.matrix_world = Matrix.Translation(middle) @ a.rotation_difference(axis).to_matrix().to_4x4()


# name, kind, r, where, fingers, palm, the thing, its long axis, camera (from the thing), lens
HANDS = [
    (
        "a lantern",
        "rod",
        0.0095,
        (-0.13, -0.42, 1.36),
        (0.10, -0.95, 0.15),
        (0, -0.1, -1),
        lambda: lantern()[0],
        "x",
        (0.42, -0.92, 0.12),
        150,
    ),
    (
        "a ball",
        "ball",
        0.034,
        (-0.13, -0.42, 1.34),
        (0.15, -0.55, 0.8),
        (0.25, -0.95, 0),
        lambda: ball(0.034),
        "z",
        (0.62, -0.75, 0.25),
        205,
    ),
    (
        "a coin",
        "pinch",
        0.0014,
        (-0.10, -0.42, 1.36),
        (0.30, -0.70, 0.60),
        (0.55, 0.10, -0.80),
        lambda: coin(0.0125),
        "z",
        None,
        230,
    ),
    (
        "a staff",
        "rod",
        0.013,
        (-0.14, -0.40, 1.34),
        (0.10, -0.98, 0.10),
        (1, 0.1, 0),
        lambda: rod(0.013, 1.4),
        "x",
        (0.75, -0.72, 0.16),
        190,
    ),
]
cards = []
for i in [int(a) for a in sys.argv[1:]] or range(len(HANDS)):
    name, kind, r, where, fingers, palm, make, along, view, lens = HANDS[i]
    hero.play("f_idle_breathe_01", 0.5).face(smile=0.6)
    middle, axis = hero.hold("R", kind, r, where, fingers, palm)
    thing = make()
    if name == "a lantern":  # it hangs: only the direction of the handle comes from the hand
        axis = Vector((axis.x, axis.y, 0)).normalized()
        axis = axis if axis.x > 0 else -axis
    put(thing, middle, axis, along)
    if view is None:  # along the line of the knuckles, from the side of the thumb: thumb and finger make a ring
        f, s, n = hero._axes("R")
        view = -s * 0.93 + f * 0.30 + n * 0.10
    aim = {"a lantern": -0.045, "a coin": 0.022}.get(name, -0.02)
    camera(middle + Vector(view), middle + Vector((0, 0.02, aim)), lens)
    path = f"{os.environ.get('TMPDIR', '/tmp')}/hand_{i}.png"
    still(path, SIZE, SIZE, 40)
    for o in [thing, *thing.children]:
        o.hide_render = True
    cards.append((name, path))

gap, foot = 16, 74
sheet = Image.new("RGB", (len(cards) * (SIZE + gap) + gap, SIZE + foot + gap), "#1c1838")
font = ImageFont.truetype(SKILL + "/studio/fonts/Mukta-600.ttf", 38)
for i, (name, path) in enumerate(cards):
    x, card = gap + i * (SIZE + gap), Image.new("RGB", (SIZE, SIZE))
    for y in range(SIZE):  # a quiet wall, lighter at the top
        k = y / SIZE
        card.paste(tuple(round(a + (b - a) * k) for a, b in zip((92, 84, 142), (44, 39, 84))), (0, y, SIZE, y + 1))
    pic = Image.open(path)
    card.paste(pic, (0, 0), pic)
    mask = Image.new("L", (SIZE * 2, SIZE * 2))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, SIZE * 2, SIZE * 2), 48, fill=255)
    sheet.paste(card, (x, gap), mask.resize((SIZE, SIZE), Image.LANCZOS))
    ImageDraw.Draw(sheet).text((x + SIZE / 2, SIZE + gap + foot / 2 - 4), name, "#ffffff", font, anchor="mm")
sheet = sheet.resize((1800, round(sheet.height * 1800 / sheet.width)), Image.LANCZOS)
sheet.save(HERE + "/hands-3d.jpg", quality=90)
print("hands-3d.jpg", sheet.size)
