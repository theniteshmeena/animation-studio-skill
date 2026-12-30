"""Things to hold and set down, built from simple turned parts. Every maker returns one object; move it with .matrix_world"""

import math
import bpy, bmesh
import numpy as np
from mathutils import Vector
from figure import matter


def turned(name, profile, material, segments=48):
    """a shape turned round z: profile [(radius, z), ...] from the bottom up"""
    a = np.linspace(0, 2 * math.pi, segments, endpoint=False)
    V = [(r * math.cos(q), r * math.sin(q), z) for r, z in profile for q in a]
    F = [
        (i * segments + j, i * segments + (j + 1) % segments, (i + 1) * segments + (j + 1) % segments, (i + 1) * segments + j)
        for i in range(len(profile) - 1)
        for j in range(segments)
    ]
    return _mesh(name, V, F, material)


def tube(name, points, r, material, segments=14, closed=False):
    """a round bar along points"""
    P, V, F = [Vector(p) for p in points], [], []
    n = len(P)
    side = None
    for i, p in enumerate(P):
        d = (P[(i + 1) % n] - P[i - 1]) if closed or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])
        d.normalize()
        side = (side - d * side.dot(d)).normalized() if side else d.orthogonal().normalized()
        up = d.cross(side)
        V += [tuple(p + (side * math.cos(q) + up * math.sin(q)) * r) for q in np.linspace(0, 2 * math.pi, segments, endpoint=False)]
    for i in range(n if closed else n - 1):
        for j in range(segments):
            k, m = (i + 1) % n, (j + 1) % segments
            F.append((i * segments + j, i * segments + m, k * segments + m, k * segments + j))
    if not closed:
        F += [tuple(range(segments))[::-1], tuple((n - 1) * segments + j for j in range(segments))]
    return _mesh(name, V, F, material)


def _mesh(name, V, F, material):
    me = bpy.data.meshes.new(name)
    me.from_pydata(V, [], F)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
    me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def join(name, parts):
    """one empty that carries all parts"""
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    for p in parts:
        p.parent = e
    return e


def ball(r, colour=(0.85, 0.16, 0.06)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24)
    o = bpy.context.object
    o.data.materials.append(matter("ball", colour, 0.32))
    o.data.shade_smooth()
    return o


def rod(r, length=0.5, colour=(0.36, 0.17, 0.07)):
    """a stick along x"""
    return tube("rod", [(-length / 2 + length * i / 8, 0, 0) for i in range(9)], r, matter("wood", colour, 0.55), 32)


def coin(r=0.012):
    o = turned(
        "coin",
        [(0, -0.0011), (r * 0.94, -0.0011), (r, -0.0006), (r, 0.0006), (r * 0.94, 0.0011), (r * 0.84, 0.0007), (0, 0.0007)],
        matter("gold", (0.95, 0.62, 0.18), 0.24, metal=1),
        64,
    )
    return o


def lantern(r=0.0075, size=1.0):
    """hangs from the middle of its handle, which lies along x at the origin. Returns (object, place of the flame)."""
    brass, dark = matter("brass", (0.80, 0.50, 0.16), 0.28, metal=1), matter("iron", (0.09, 0.07, 0.06), 0.45, metal=1)
    glass, fire = matter("glass", (1, 0.86, 0.62), 0.04, clear=0.96), matter("flame", (1, 0.50, 0.13), 0.5, glow=11)
    s, top = size, -0.115 * size
    half, foot = 0.052 * s, top - 0.040 * s  # the bow: up from the rim on both sides, round at the top
    side = [(half, 0, foot + (-0.034 * s - foot) * i / 5) for i in range(5)]
    arch = (
        [(-x, y, z) for x, y, z in side]
        + [(-half * math.cos(q), 0, -0.034 * s + 0.034 * s * math.sin(q)) for q in np.linspace(0, math.pi, 15)]
        + side[::-1]
    )
    P = [
        tube("handle", arch, r * 0.62, dark, 12),
        tube("grip", [(-0.045 * s + 0.090 * s * i / 8, 0, 0) for i in range(9)], r, matter("wood", (0.30, 0.13, 0.05), 0.5), 24),
    ]
    z = lambda v: top - v * s
    R = lambda v: v * s
    P.append(
        turned(
            "cap",
            [
                (0, z(0.0)),
                (R(0.012), z(0.0)),
                (R(0.016), z(0.006)),
                (R(0.013), z(0.013)),
                (R(0.030), z(0.022)),
                (R(0.052), z(0.036)),
                (R(0.055), z(0.041)),
                (R(0.050), z(0.045)),
                (0, z(0.045)),
            ][::-1],
            brass,
        )
    )
    P.append(
        turned(
            "glass",
            [(R(0.040), z(0.150)), (R(0.047), z(0.128)), (R(0.049), z(0.100)), (R(0.045), z(0.070)), (R(0.040), z(0.046))],
            glass,
        )
    )
    P.append(
        turned(
            "base",
            [
                (0, z(0.186)),
                (R(0.050), z(0.186)),
                (R(0.054), z(0.180)),
                (R(0.054), z(0.172)),
                (R(0.047), z(0.166)),
                (R(0.050), z(0.156)),
                (R(0.046), z(0.150)),
                (0, z(0.150)),
            ],
            brass,
        )
    )
    for q in np.linspace(0, 2 * math.pi, 5)[:4] + math.pi / 4:
        c, d = math.cos(q), math.sin(q)
        P.append(
            tube(
                "bar",
                [
                    (c * R(v), d * R(v), z(h))
                    for v, h in ((0.050, 0.043), (0.054, 0.075), (0.056, 0.105), (0.054, 0.135), (0.051, 0.156))
                ],
                R(0.0026),
                brass,
                10,
            )
        )
    P.append(
        turned(
            "flame",
            [
                (0, z(0.140)),
                (R(0.005), z(0.137)),
                (R(0.0085), z(0.129)),
                (R(0.0085), z(0.121)),
                (R(0.0060), z(0.109)),
                (R(0.0028), z(0.095)),
                (0, z(0.080)),
            ],
            fire,
            24,
        )
    )
    P.append(turned("wick", [(0, z(0.150)), (R(0.006), z(0.150)), (R(0.005), z(0.137)), (0, z(0.136))], dark, 16))
    for p in P:
        if p.name.startswith(("glass", "flame")):
            p.visible_shadow = False  # the bulb sits inside: its light has to get out
    return join("lantern", P), Vector((0, 0, z(0.115)))
