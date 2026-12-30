"""A rigged figure with film-style skin, eyes, hair and cloth.

    fig = Figure("Business_Female_01")        # a folder inside figures/, fetched with get.py
    fig.play("f_idle_breathe_01", t)          # the body from motion capture
    fig.reach("R", (0.2, -0.35, 1.3)); ...    # arms and hands on top, see pose.py
    fig.face(smile=0.8); fig.look((0, -3, 1.5)); fig.blink(0.3)

Made for the figures of the Microsoft Rocketbox library (MIT licence).
z is up, the figure looks along -y, one unit is one metre. "L" and "R" are the figure's own left and right.
"""

import glob, math, os
import bpy
from mathutils import Matrix, Quaternion, Vector
from motion import Clip, blend
from pose import Posing

ROOT = os.environ.get("STUDIO3D", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def new_scene():
    """An empty scene. Call it once, before the first figure."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try:
        bpy.ops.preferences.addon_enable(module="io_scene_fbx")
    except Exception:
        pass


def update():
    bpy.context.view_layer.update()


# ---------- materials ----------
class Nodes:
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.tree.nodes.clear()
        self.p = self.add("ShaderNodeBsdfPrincipled")
        self.link(self.p.outputs[0], self.add("ShaderNodeOutputMaterial").inputs[0])

    def add(self, kind, **values):
        n = self.tree.nodes.new(kind)
        for k, v in values.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.tree.links.new(a, b)

    def set(self, **values):
        for k, v in values.items():
            self.p.inputs[k.replace("_", " ")].default_value = v
        return self

    def picture(self, path, data=False):
        n = self.add("ShaderNodeTexImage", interpolation="Cubic")
        n.image = bpy.data.images.load(path, check_existing=True)
        n.image.colorspace_settings.name = "Non-Color" if data else "sRGB"
        return n

    def colour(self, path, saturation=1.0, value=1.0, gamma=1.0):
        """a picture as base colour, with a little grading"""
        pic, g, h = self.picture(path), self.add("ShaderNodeGamma"), self.add("ShaderNodeHueSaturation")
        g.inputs[1].default_value = gamma
        h.inputs["Saturation"].default_value = saturation
        h.inputs["Value"].default_value = value
        self.link(pic.outputs[0], g.inputs[0])
        self.link(g.outputs[0], h.inputs["Color"])
        self.link(h.outputs[0], self.p.inputs["Base Color"])
        return pic

    def bumps(self, path, strength=1.0):
        pic, n = self.picture(path, True), self.add("ShaderNodeNormalMap")
        n.inputs[0].default_value = strength
        self.link(pic.outputs[0], n.inputs[1])
        self.link(n.outputs[0], self.p.inputs["Normal"])
        return n


def matter(name, colour, rough=0.5, metal=0.0, glow=0.0, clear=0.0):
    """a plain material for props: matter('brass', (.9, .6, .2), .3, metal=1)"""
    m = Nodes(name)
    m.p.inputs["Base Color"].default_value = (*colour, 1)
    m.set(Roughness=rough, Metallic=metal, Transmission_Weight=clear)
    if glow:
        m.p.inputs["Emission Color"].default_value = (*colour, 1)
        m.set(Emission_Strength=glow)
    return m.mat


def _skin(name, colour, normal, gloss, tone):
    m = Nodes(name)
    m.colour(colour, *tone)
    # light goes a few millimetres into skin and comes out redder: without this a face looks like clay
    m.set(Subsurface_Weight=0.12, Subsurface_Scale=0.006, Specular_IOR_Level=0.42)
    m.p.inputs["Subsurface Radius"].default_value = (1, 0.35, 0.18)
    pic, r = m.picture(gloss, True), m.add("ShaderNodeMapRange")
    r.inputs[1].default_value, r.inputs[2].default_value = 0, 0.5
    r.inputs[3].default_value, r.inputs[4].default_value = 0.62, 0.40
    m.link(pic.outputs[0], r.inputs[0])
    m.link(r.outputs[0], m.p.inputs["Roughness"])
    n = m.bumps(normal)
    # pores: tiny, but they break up the plastic shine
    uv, v, b = m.add("ShaderNodeTexCoord"), m.add("ShaderNodeTexVoronoi"), m.add("ShaderNodeBump")
    v.inputs["Scale"].default_value = 520
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.06, 0.0004
    m.link(uv.outputs["UV"], v.inputs["Vector"])
    m.link(v.outputs["Distance"], b.inputs["Height"])
    m.link(n.outputs[0], b.inputs["Normal"])
    m.link(b.outputs[0], m.p.inputs["Normal"])
    return m.mat


def _eye(name, colour):
    m = Nodes(name)
    m.colour(colour, 0.85, 1.05)
    m.set(
        Roughness=0.55,
        Specular_IOR_Level=0.2,
        Coat_Weight=0.45,
        Coat_Roughness=0.015,
        Subsurface_Weight=0.05,
        Subsurface_Scale=0.002,
    )
    return m.mat


def _cloth(name, colour, normal, tint):
    m = Nodes(name)
    m.colour(colour)
    if tint:
        mx = m.add("ShaderNodeMix", data_type="RGBA", blend_type="MULTIPLY")
        mx.inputs[0].default_value = 1
        m.link(m.p.inputs["Base Color"].links[0].from_socket, mx.inputs[6])
        mx.inputs[7].default_value = (*tint, 1)
        m.link(mx.outputs[2], m.p.inputs["Base Color"])
    m.set(Roughness=0.8, Sheen_Weight=0.25, Sheen_Roughness=0.4)
    if normal:
        m.bumps(normal)
    return m.mat


def _hair(name, colour):
    m = Nodes(name)
    pic = m.colour(colour, 0.9, 0.85)
    m.link(pic.outputs[1], m.p.inputs["Alpha"])
    m.set(Roughness=0.5, Specular_IOR_Level=0.25)
    return m.mat


# ---------- the figure ----------
class Figure(Posing):
    def __init__(self, name, at=(0, 0), turn=0.0, tone=(1.0, 1.0, 1.0), tint=None, smooth=1):
        """tone: saturation, brightness, gamma of the skin. tint: a colour multiplied into the clothes."""
        folder = name if os.path.isdir(name) else os.path.join(ROOT, "figures", name)
        fbx = sorted(glob.glob(folder + "/*_facial.fbx")) or sorted(glob.glob(folder + "/*.fbx"))
        if not fbx:
            raise SystemExit(f"No figure in {folder}. Fetch one first:  python3 get.py {os.path.basename(name)}")
        before = set(bpy.data.objects)
        bpy.ops.import_scene.fbx(filepath=fbx[0], automatic_bone_orientation=False)
        new = [o for o in bpy.data.objects if o not in before]
        self.name, self.at, self.turn = name, at, turn
        self.rig = next(o for o in new if o.type == "ARMATURE")
        self.rig.animation_data_clear()
        self.mesh = next(o for o in new if o.type == "MESH")
        self._dress(folder, tone, tint)
        self.mesh.data.shade_smooth()
        if smooth:
            s = self.mesh.modifiers.new("smooth", "SUBSURF")
            s.levels = s.render_levels = smooth
            s.uv_smooth = "PRESERVE_BOUNDARIES"
        update()
        self._root = self.rig.matrix_world.translation.z
        self._size = self.rig.matrix_world.to_scale()[0]
        self._keys = {k.name: k for k in self.mesh.data.shape_keys.key_blocks} if self.mesh.data.shape_keys else {}
        self._faces = {k.split("_", 2)[-1]: v for k, v in self._keys.items() if k.startswith("AK_")}
        for k in self._keys.values():
            k.slider_max = 1.6
        self._learn_hands()
        self.mesh.hide_viewport = True  # posing needs only the bones; the renderer still sees the mesh

    def _dress(self, folder, tone, tint):
        def pic(part, kind):
            f = glob.glob(f"{folder}/*_{part}_{kind}.*")
            return f[0] if f else None

        me = self.mesh.data
        for i, old in enumerate(list(me.materials)):
            n = old.name.lower()
            if "head" in n:
                me.materials[i] = _skin("skin", pic("head", "color"), pic("head", "normal"), pic("head", "specular"), tone)
                head = i
            elif "opac" in n:
                me.materials[i] = _hair("hair", pic("opacity", "color"))
            else:
                part = "body" if "body" in n else n.split("_")[1]
                if pic(part, "color"):
                    me.materials[i] = _cloth("cloth_" + part, pic(part, "color"), pic(part, "normal"), tint)
        # the eyes share the picture of the head: they lie in its lower left corner and get their own wet material
        me.materials.append(_eye("eye", pic("head", "color")))
        uv = me.uv_layers[0].data
        for f in me.polygons:
            if f.material_index == head:
                u = sum((uv[k].uv for k in f.loop_indices), Vector((0, 0))) / len(f.loop_indices)
                if 0.19 < u.x < 0.36 and u.y < 0.175:
                    f.material_index = len(me.materials) - 1

    # ----- body -----
    def play(self, clip, t, mix=None, stay=True, speed=1.0):
        """pose the whole body from a clip at second t. mix=(other clip, its second, 0..1) blends into another one.
        stay=False lets a walk go over the ground with its recorded steps (f_walk_neutral: 1.3 m a second)."""
        s = Clip.get(clip).at(t * speed)
        if stay:
            s["L"] = s["L"] - Clip.get(clip).drift(t * speed)
        if mix:
            s = blend(s, Clip.get(mix[0]).at(mix[1]), mix[2])
        k = self._root / 0.895  # clips were recorded with hips at 0.895 m: keep this figure's own leg length
        z = Matrix.Rotation(self.turn, 4, "Z")
        place = z @ Vector((s["L"][0] * k, s["L"][1] * k, s["L"][2] * k)) + Vector((*self.at, 0))
        self.rig.matrix_world = (
            Matrix.Translation(place) @ z @ Quaternion(s["R"]).to_matrix().to_4x4() @ Matrix.Scale(self._size, 4)
        )
        at, world = {n: i for i, n in enumerate(s["n"])}, {}
        for b in self.rig.data.bones:  # parents come first
            rest, up = b.matrix_local.to_3x3(), b.parent
            base = world[up.name] @ up.matrix_local.to_3x3().inverted() @ rest if up else rest
            key = b.name.split(" ", 1)[-1]
            want = Quaternion(s["Q"][at[key]]).to_matrix() if key in at else base
            world[b.name] = want
            pb = self.rig.pose.bones[b.name]
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = (base.inverted() @ want).to_quaternion()
            pb.location, pb.scale = (0, 0, 0), (1, 1, 1)
        update()
        self._last = {}
        return self

    # ----- face -----
    FACES = {
        "calm": dict(MouthSmile_=0.28, CheekSquint_=0.12, EyeSquint_=0.08),
        # a closed smile that reaches the eyes: cheeks and lower lids do as much as the mouth. joy shows teeth
        "smile": dict(
            MouthSmile_=0.62,
            MouthDimple_=0.2,
            CheekSquint_=0.85,
            EyeSquint_=0.38,
            BrowInnerUp=0.12,
            BrowOuterUp_=0.10,
            AU_12_LipCornerPuller=0.70,
            AU_06_CheekRaiser=0.6,
        ),
        "joy": dict(
            CheekSquint_=0.95,
            EyeSquint_=0.45,
            MouthSmile_=0.4,
            MouthUpperUp_=0.25,
            BrowInnerUp=0.18,
            BrowOuterUp_=0.22,
            HB_07_MouthSmile=0.8,
            AU_12_LipCornerPuller=1.0,
            AU_06_CheekRaiser=0.8,
            AU_25_LipsPart=0.35,
        ),
        "wonder": dict(EyeWide_=0.55, BrowInnerUp=0.6, BrowOuterUp_=0.6, JawOpen=0.16, MouthSmile_=0.3),
        "worry": dict(BrowInnerUp=0.9, BrowDown_=0.25, MouthFrown_=0.5, MouthPress_=0.25),
        "think": dict(
            BrowInnerUp=0.35, BrowOuterUpLeft=0.55, BrowDownRight=0.35, MouthPucker=0.18, MouthLeft=0.25, EyeSquint_=0.15
        ),
        "rest": dict(EyeBlink_=0.98, MouthSmile_=0.35, BrowInnerUp=0.2),
    }

    def face(self, **mix):
        """face(smile=.8, wonder=.2) mixes expressions; single shapes work too: face(JawOpen=.1). Replaces the last face."""
        total = {}
        for n, k in mix.items():
            for shape, v in self.FACES.get(n, {n: 1.0}).items():
                for s in ([shape + "Left", shape + "Right"] if shape.endswith("_") and not shape[:3].isupper() else [shape]):
                    s = s.replace("_Left", "Left").replace("_Right", "Right")
                    total[s] = total.get(s, 0) + v * k
        for k in self._keys.values():
            if k.name != "Basis" and k.value:
                k.value = 0
        for s, v in total.items():
            key = self._faces.get(s) or self._keys.get(s)
            if key:
                key.value = max(0, min(1.5, v))
        return self

    def blink(self, k):
        """0 open, 1 closed; comes on top of the expression"""
        for s in ("EyeBlinkLeft", "EyeBlinkRight"):
            self._faces[s].value = max(self._faces[s].value, min(1, k))
        return self

    def eyes(self):
        return (self.joint("LEye") + self.joint("REye")) / 2

    def forward(self):
        """where the face points; at rest the head bone looks along +x of the rig"""
        rest = self.rig.data.bones["Bip01 Head"].matrix_local.to_3x3()
        return (self.turning("Head") @ (rest.inverted() @ Vector((1, 0, 0)))).normalized()

    def look(self, point, head=0.35, eyes=1.0):
        """eyes go to a point; the head follows part of the way (0..1), shared between neck and head"""
        way = (Vector(point) - self.eyes()).normalized()
        if head:
            q = Quaternion().slerp(self.forward().rotation_difference(way), head)
            # in these rigs the shoulders hang on the neck: hold them still, or the arms would swing with every look
            bones = [self.rig.pose.bones[f"Bip01 {s} Clavicle"] for s in "LR"]
            still = [b.matrix.copy() for b in bones]
            for bone, part in (("Neck", 0.4), ("Head", 0.6)):
                self.turn_bone(bone, Quaternion().slerp(q, part).to_matrix() @ self.turning(bone))
            for b, m in zip(bones, still):
                b.matrix = m
            update()
        f = self.forward()
        way = (Vector(point) - self.eyes()).normalized()
        side = f.cross(Vector((0, 0, 1))).normalized()
        yaw = math.degrees(math.atan2(way.dot(side), way.dot(f))) / 30
        lift = math.degrees(math.asin(max(-1, min(1, way.z))) - math.asin(max(-1, min(1, f.z)))) / 25
        x, y = max(-1, min(1, yaw)) * eyes, max(-1, min(1, lift)) * eyes
        for shape, v in dict(InLeft=x, OutRight=x, OutLeft=-x, InRight=-x, UpLeft=y, UpRight=y, DownLeft=-y, DownRight=-y).items():
            self._faces["EyeLook" + shape].value = max(0, v)
        return self
