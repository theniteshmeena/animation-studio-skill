"""Light, camera and rendering. The pictures have a clear background, so they can go into a 2D shot, a page or a cut."""

import json, os, time
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

ROOT = os.environ.get("STUDIO3D", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# every set: colour of the room, then lamps as (place from the figure's face, size, power, colour).
# One key light, a weak fill from the other side, one or two from behind that draw the bright edge.
SETS = {
    "day": (
        (0.42, 0.46, 0.50),
        [
            ((-1.7, -2.2, 1.7), 1.5, 150, (1, 0.93, 0.82)),
            ((1.9, -1.8, 0.4), 2.0, 34, (0.86, 0.93, 1)),
            ((1.2, 1.6, 1.5), 0.9, 130, (1, 0.90, 0.70)),
        ],
    ),
    "room": (
        (0.30, 0.24, 0.19),
        [
            ((-1.8, -1.9, 1.0), 1.4, 105, (1, 0.92, 0.80)),
            ((1.7, -1.8, 0.4), 1.8, 30, (1, 0.84, 0.66)),
            ((1.1, 1.5, 1.2), 0.8, 80, (1, 0.80, 0.52)),
        ],
    ),
    "dawn": (
        (0.42, 0.30, 0.22),
        [
            ((-1.6, -2.1, 1.0), 1.5, 105, (1, 0.88, 0.74)),
            ((1.8, -1.7, 0.5), 1.8, 36, (1, 0.80, 0.66)),
            ((0.6, 1.7, 0.8), 0.9, 150, (1, 0.68, 0.36)),
            ((-1.2, 1.5, 0.9), 0.8, 70, (1, 0.74, 0.44)),
        ],
    ),
    "dusk": (
        (0.10, 0.11, 0.22),
        [
            ((-1.6, -1.9, 1.2), 1.7, 46, (0.58, 0.64, 1)),
            ((1.2, 1.5, 1.2), 0.8, 95, (0.62, 0.62, 1)),
            ((-1.2, 1.4, 0.8), 0.8, 80, (1, 0.62, 0.42)),
        ],
    ),
    "night": (
        (0.035, 0.065, 0.14),
        [
            ((-1.3, -1.9, 0.9), 1.2, 62, (1, 0.80, 0.52)),
            ((1.7, -1.4, 0.5), 1.6, 30, (0.50, 0.70, 1)),
            ((0.9, 1.4, 1.1), 0.8, 95, (0.55, 0.76, 1)),
        ],
    ),
}


def lights(name="room", around=(0, 0, 1.5), power=1.0):
    colour, lamps = SETS[name]
    w = bpy.data.worlds.new("room")
    bpy.context.scene.world = w
    w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    b.inputs[0].default_value, b.inputs[1].default_value = (*colour, 1), 1
    c = Vector(around)
    for place, size, watt, tint in lamps:
        d = bpy.data.lights.new("lamp", "AREA")
        d.energy, d.color, d.size = watt * power, tint, size
        o = bpy.data.objects.new("lamp", d)
        bpy.context.collection.objects.link(o)
        o.location = c + Vector(place)
        o.rotation_euler = (-Vector(place)).to_track_quat("-Z", "Y").to_euler()


def bulb(colour=(1, 0.62, 0.25), power=12.0, size=0.03):
    """a small lamp inside a thing; move it with .location"""
    d = bpy.data.lights.new("bulb", "POINT")
    d.energy, d.color, d.shadow_soft_size = power, colour, size
    o = bpy.data.objects.new("bulb", d)
    o.visible_camera = o.visible_transmission = o.visible_glossy = False  # it gives light but is not seen itself
    bpy.context.collection.objects.link(o)
    return o


def camera(place, target, lens=70, focus=None, fstop=2.8):
    """35 wide, 50 calm, 70 to 85 for faces. focus: a point that is sharp, everything else softens"""
    cam = bpy.context.scene.camera
    if cam is None:
        d = bpy.data.cameras.new("camera")
        cam = bpy.data.objects.new("camera", d)
        bpy.context.collection.objects.link(cam)
        bpy.context.scene.camera = cam
        d.sensor_width, d.clip_start = 36, 0.01
        d.sensor_fit = "VERTICAL"
        d.sensor_height = 36
    cam.data.lens = lens
    cam.location = place
    cam.rotation_euler = (Vector(target) - Vector(place)).to_track_quat("-Z", "Y").to_euler()
    if focus:
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = (Vector(focus) - Vector(place)).length
        cam.data.dof.aperture_fstop = fstop
    return cam


def settings(width, height, samples):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.seed = "CPU", samples, False, 7
    c.use_denoising, c.denoiser, c.denoising_quality = True, "OPENIMAGEDENOISE", "BALANCED" if samples < 40 else "HIGH"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 4, 1, 2, 10
    c.transmission_bounces, c.caustics_reflective, c.caustics_refractive = 3, False, False
    c.sample_clamp_indirect, c.sample_clamp_direct = 2, 8  # no fireflies: a single white dot flickers in a film
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage, r.film_transparent = width, height, 100, True
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.compression = "PNG", "RGBA", 15
    r.use_persistent_data = True
    v = sc.view_settings
    v.view_transform, v.look, v.exposure = "AgX", "AgX - Medium High Contrast", 0.25


def on_screen(point):
    """a point of the world as (x, y) from 0 to 1, y down"""
    q = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(point))
    return [round(q[0], 5), round(1 - q[1], 5)]


def still(path, width=1080, height=1920, samples=48):
    settings(width, height, samples)
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = os.path.abspath(path)
    bpy.ops.render.render(write_still=True)


def film(name, seconds, pose, width=1080, height=1920, fps=30, every=2, samples=12, fast=(), folder=None):
    """pose(t) poses everything for second t and may return points to follow: {'lamp': (x, y, z)}.
    Only every n-th picture is rendered, kit/between.py makes the others. fast: [(from, to)], seconds in which every
    picture is rendered, because hands move too quickly to guess. Pictures that exist already are kept."""
    out = folder or f"{ROOT}/frames/{name}"
    os.makedirs(out, exist_ok=True)
    settings(width, height, samples)
    n = max(1, round(seconds * fps))
    want = sorted(
        set(range(0, n, every)) | {n - 1} | {i for a, b in fast for i in range(max(0, int(a * fps)), min(n, int(b * fps) + 1))}
    )
    track, start, made = {}, time.time(), 0
    for i in want:
        points = pose(i / fps) or {}
        bpy.context.view_layer.update()
        track[i] = {k: on_screen(p) for k, p in points.items()}
        path = f"{out}/{i:04d}.png"
        if os.path.exists(path):
            continue
        bpy.context.scene.render.filepath = f"{out}/part.png"
        bpy.ops.render.render(write_still=True)
        os.replace(f"{out}/part.png", path)
        made += 1
        if made in (1, 5) or made % 20 == 0:
            each = (time.time() - start) / made
            print(
                f"{name}: {made} pictures, {each:.1f} s each, about {each * (len(want) - want.index(i) - 1) / 60:.1f} min left",
                flush=True,
            )
    json.dump(dict(name=name, n=n, fps=fps, width=width, height=height, rendered=want, track=track), open(f"{out}/film.json", "w"))
    print(f"{name}: {len(want)} of {n} pictures in {out}. Next:  python3 kit/between.py {name}", flush=True)
