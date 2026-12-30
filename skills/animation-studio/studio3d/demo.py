"""The demo: somebody lifts a lantern and looks round. Every part of the kit is used once.

python3 demo.py look 0,1.2,3        three small stills
python3 demo.py film                all pictures, then:  python3 kit/between.py lantern
"""

import os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "kit"))
import bpy  # noqa: F401  first, because it brings mathutils with it
from mathutils import Matrix, Vector
from film import bulb, camera, film, lights, still
from figure import Figure, new_scene
from motion import arc, blinks, ease, key, settle, wander
from things import lantern

new_scene()
hero = Figure("Business_Female_01")
lamp, flame = lantern()
light = bulb((1, 0.60, 0.26), 12)
lights("dusk", around=(0, 0, 1.45))
camera((0.10, -3.3, 1.42), (0.10, 0, 1.28), 88)


def pose(t):
    hero.play("f_idle_breathe_01", t)  # 1. the body breathes: motion capture
    up = ease(t, 0.55, 1.65, "ios")
    # 2. face and eyes, before the arms: first to the lamp, then to the viewer
    hero.face(calm=1 - up, smile=0.25 * up + 0.7 * ease(t, 2.1, 2.9))
    seen = key(
        t,
        [
            [0.0, (0.5, -3.0, 1.45)],
            [0.45, (0.5, -3.0, 1.45)],
            [0.95, (0.42, -0.62, 1.40)],
            [1.95, (0.42, -0.62, 1.44)],
            [2.45, (0.10, -3.3, 1.46)],
        ],
    )
    hero.look(seen, head=0.42).blink(blinks(t, 2))
    # 3. the lamp leads: its handle runs along an arc, the hand follows and turns with it
    handle = arc(t, [[0.55, (0.245, -0.06, 0.815)], [1.65, (0.315, -0.47, 1.60)]], bow=0.16, out=(0.6, -1, 0))
    handle = (handle[0] + 0.004 * wander(t, 3), handle[1], handle[2] + 0.006 * wander(t, 5))
    fingers = key(t, [[0.55, (0.05, -0.18, -1.0)], [1.05, (-0.08, -0.95, -0.35)], [1.6, (-0.25, -0.92, 0.30)]])
    palm = key(t, [[0.55, (-1.0, 0.0, 0.0)], [1.05, (-0.85, 0.0, -0.5)], [1.6, (-0.25, -0.15, -1.0)]])
    middle, along = hero.hold("L", "rod", 0.0095, handle, fingers, palm, elbow=(0.55, 0.25, -0.9))
    # 4. what hangs follows late and settles: a swing round the handle, a small one across it
    swing = 0.20 * (ease(t, 0.55, 1.2) - ease(t, 1.1, 1.75)) + settle(t, 1.6, 0.13, 1.25, 1.5) + 0.012 * wander(t, 1)
    x = Vector((along.x, along.y, 0)).normalized()
    x = x if x.x + x.y * 0.2 > 0 else -x
    turn = Matrix((x, Vector((0, 0, 1)).cross(x), Vector((0, 0, 1)))).transposed()
    lamp.matrix_world = (
        Matrix.Translation(middle)
        @ turn.to_4x4()
        @ Matrix.Rotation(-swing, 4, "X")
        @ Matrix.Rotation(settle(t, 1.5, 0.05, 1.6, 1.6), 4, "Y")
    )
    fire = lamp.matrix_world @ flame
    light.location = fire
    light.data.energy = 12 * (1 + 0.10 * wander(t * 7, 4))  # a flame is never quite still
    # 5. the other arm hangs, with easy fingers
    hero.fingers("R", "relax")
    return {"lamp": fire, "hand": middle, "eyes": hero.eyes()}


if __name__ == "__main__":
    if sys.argv[1:2] == ["film"]:
        size = [int(v) for v in (sys.argv[2] if len(sys.argv) > 2 else "1080x1920").split("x")]
        film("lantern", 4.2, pose, *size, every=2, samples=12, fast=[(0.7, 1.5)])
    else:
        for i, s in enumerate((sys.argv[2] if len(sys.argv) > 2 else "0,1.2,3").split(",")):
            pose(float(s))
            still(f"look_{i}.png", 432, 768, 16)
