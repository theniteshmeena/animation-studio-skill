"""Measures the promises of the kit on the real skin of a figure:  python3 test3d.py [figure]"""

import os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "kit"))
import bpy  # noqa: F401  first, because it brings mathutils with it
import numpy as np
from mathutils import Vector
from figure import Figure, new_scene

new_scene()
hero = Figure(sys.argv[1] if len(sys.argv) > 1 else "Business_Female_01", smooth=0)
bad = 0


def say(ok, what, note):
    global bad
    bad += not ok
    print(("ok    " if ok else "FAIL  ") + what + f"  ({note})", flush=True)


edges = np.empty(len(hero.mesh.data.edges) * 2, int)
hero.mesh.data.edges.foreach_get("vertices", edges)


def skin():
    """points all over the skin as it is posed now"""
    P = hero.skin()
    a, b = P[edges.reshape(-1, 2)].transpose(1, 0, 2)
    return np.concatenate([P] + [a + (b - a) * k for k in (0.25, 0.5, 0.75)])


def distance(P, kind, r, c, axis):
    q = P - np.array(c)
    if kind == "rod":
        a = np.array(axis)
        along = q @ a
        return np.where(np.abs(along) < 0.06, np.linalg.norm(q - along[:, None] * a, axis=1) - r, 9)
    return np.linalg.norm(q, axis=1) - r


deep, gap, off, wrist = 0, 0, 0, 0
for side, m in (("R", -1), ("L", 1)):
    for kind, r in (
        ("rod", 0.008),
        ("rod", 0.011),
        ("rod", 0.018),
        ("ball", 0.025),
        ("ball", 0.034),
        ("pinch", 0.004),
        ("pinch", 0.010),
    ):
        hero.play("f_idle_breathe_01", 0.5)
        want = Vector((0.14 * m, -0.42, 1.32))
        fingers, palm = {
            "rod": ((-0.1 * m, -0.95, 0.15), (0, -0.1, -1)),
            "ball": ((-0.15 * m, -0.55, 0.8), (-0.25 * m, -0.95, 0)),
            "pinch": ((-0.25 * m, -0.75, 0.35), (-0.5 * m, -0.2, -0.6)),
        }[kind]
        c, axis = hero.hold(side, kind, r, want, fingers, palm)
        P = skin()
        d = distance(P, kind, r, c, axis)
        deep = max(deep, -d.min())
        for i in (1, 2) if kind != "pinch" else (0, 1):
            near = np.linalg.norm(P - np.array(hero.joint(f"{side} Finger{i}2")), axis=1) < 0.03
            gap = max(gap, d[near].min())
        off = max(off, (c - want).length)
        back, dev = hero.wrist(side)
        wrist = max(wrist, abs(back) - 24, abs(dev) - 11)
say(gap < 0.003, "the fingers touch what they hold", f"largest gap {max(0, gap) * 1000:.1f} mm")
say(deep < 0.003, "and do not go through it", f"deepest {deep * 1000:.1f} mm")
say(off < 0.004, "the thing is where you put it", f"{off * 1000:.1f} mm off at most")
say(wrist < 1.5, "no wrist bends further than a wrist can", "limits 24 back, 20 forward, 11 sideways, in degrees")

hero.play("f_idle_breathe_01", 0.5)
hero.reach("R", (-0.2, -0.4, 1.3)).hand("R", (0.1, -1, 0.2), (0, 0, -1))
before = hero.joint("R Finger1").copy()
hero.look((2, -2, 1.8), head=0.6)
move = (hero.joint("R Finger1") - before).length
say(move < 0.001, "the arms stay when the head turns", f"{move * 1000:.2f} mm")
one = [hero.play("f_idle_breathe_01", 1.234).joint("Head").copy() for _ in range(2)]
say((one[0] - one[1]).length < 1e-6, "the same second gives the same pose", "0.00 mm apart")
print("all good" if not bad else f"{bad} to fix")
sys.exit(bad > 0)
