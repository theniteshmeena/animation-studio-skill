"""Arms, wrists and fingers on top of any body pose.

A hand looks wrong for three reasons: the wrist bends further than a wrist can, the forearm does not turn with the
hand, or the fingers stop short of the thing (or go through it). So here the elbow moves until the wrist is easy,
the forearm shares the turn, and the fingers are closed joint by joint until each of them touches.
"""

import itertools, math
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

# how far a relaxed wrist goes: back, forward, sideways (degrees)
WRIST = (24, 20, 11)
# hand shapes: bend of the three joints for first .. little finger, and three thumb directions as (forward, little-finger side, palm)
SHAPES = {
    "open": dict(
        curl=((4, 4, 3), (2, 3, 2), (3, 4, 3), (6, 5, 4)),
        thumb=((0.55, -0.72, 0.28), (0.80, -0.50, 0.18), (0.88, -0.40, 0.12)),
        spread=0.07,
    ),
    "flat": dict(
        curl=((3, 3, 2), (2, 3, 2), (3, 3, 2), (4, 4, 3)),
        thumb=((0.62, -0.62, 0.30), (0.86, -0.38, 0.20), (0.93, -0.25, 0.14)),
        spread=0.02,
    ),
    "relax": dict(
        curl=((14, 20, 14), (18, 24, 16), (22, 28, 18), (26, 30, 20)),
        thumb=((0.66, -0.60, 0.36), (0.82, -0.40, 0.32), (0.88, -0.28, 0.32)),
        spread=0.03,
    ),
    "cup": dict(
        curl=((24, 26, 14), (24, 27, 14), (26, 28, 15), (30, 28, 16)),
        thumb=((0.60, -0.62, 0.42), (0.78, -0.42, 0.44), (0.84, -0.26, 0.44)),
        spread=0.0,
    ),
    "point": dict(
        curl=((4, 6, 4), (60, 84, 48), (66, 88, 50), (70, 90, 50)),
        thumb=((0.62, -0.45, 0.62), (0.66, 0.05, 0.72), (0.52, 0.40, 0.70)),
        spread=0.02,
    ),
    "fist": dict(
        curl=((62, 86, 50), (66, 90, 52), (70, 92, 52), (74, 92, 52)),
        thumb=((0.62, -0.45, 0.62), (0.55, 0.25, 0.75), (0.30, 0.62, 0.60)),
        spread=0.02,
    ),
}
MOST = (86, 100, 62)  # the furthest a finger joint bends


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def _to_segment(p, a, b):
    """distance of points p to the segment a-b"""
    ab = b - a
    k = np.clip(((p - a) * ab).sum(-1) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + k[..., None] * ab), axis=-1)


class Posing:
    # ----- bones -----
    def joint(self, name):
        """where a joint is, for example joint('R Hand')"""
        return self.rig.matrix_world @ self.rig.pose.bones["Bip01 " + name].head

    def turning(self, name):
        return (self.rig.matrix_world @ self.rig.pose.bones["Bip01 " + name].matrix).to_quaternion().to_matrix()

    def turn_bone(self, name, R):
        """give a bone the turn R in the world; its root stays where its parent holds it"""
        pb = self.rig.pose.bones["Bip01 " + name]
        want = self.rig.matrix_world.to_quaternion().to_matrix().inverted() @ R
        up, rest = pb.parent, pb.bone.matrix_local.to_3x3()
        base = up.matrix.to_quaternion().to_matrix() @ up.bone.matrix_local.to_3x3().inverted() @ rest if up else rest
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (base.inverted() @ want).to_quaternion()
        bpy.context.view_layer.update()

    def aim(self, name, child, direction):
        now = (self.joint(child) - self.joint(name)).normalized()
        self.turn_bone(name, now.rotation_difference(Vector(direction).normalized()).to_matrix() @ self.turning(name))

    # ----- arm -----
    def reach(self, side, point, elbow=None, keep=False):
        """bring the wrist to a point. elbow: the direction the elbow points, by default down, out and a little back"""
        up, fore, hand = side + " UpperArm", side + " Forearm", side + " Hand"
        out = (self.joint("L UpperArm") - self.joint("R UpperArm")).normalized() * (1 if side == "L" else -1)
        pole = Vector(elbow) if elbow else out * 0.55 + Vector((0, 0, -1)) + self._back() * 0.25
        S, T = self.joint(up), Vector(point)
        a, b = (self.joint(fore) - S).length, (self.joint(hand) - self.joint(fore)).length
        d = T - S
        L = min(d.length, (a + b) * 0.999)
        d.normalize()
        x = (a * a - b * b + L * L) / (2 * L)
        h = math.sqrt(max(0, a * a - x * x))
        p = (pole - d * pole.dot(d)).normalized()
        if not keep:
            self._last[side] = (T.copy(), pole.normalized(), S.copy(), a, b)
        self.aim(up, fore, d * x + p * h)
        self.aim(fore, hand, S + d * L - self.joint(fore))
        return self

    def _back(self):
        out = self.joint("L UpperArm") - self.joint("R UpperArm")
        return Vector((0, 0, 1)).cross(out).normalized() * -1

    # ----- hand -----
    def _learn_hands(self):
        """measure this figure's hands once, in hand space: forward (to the fingers), side (to the little finger), palm"""
        self._last, self._hand, self._grips = {}, {}, {}
        me, bones = self.mesh.data, self.rig.data.bones
        n = len(me.vertices)
        edges = np.empty(len(me.edges) * 2, int)
        me.edges.foreach_get("vertices", edges)
        edges = edges.reshape(-1, 2)
        co = np.empty(n * 3)
        (me.shape_keys.key_blocks[0].data if me.shape_keys else me.vertices).foreach_get("co", co)
        M = np.array(self.rig.matrix_world.inverted() @ self.mesh.matrix_world)
        P = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]  # skin in the space of the rig
        size = self.rig.matrix_world.to_scale()[0]
        names, main = [g.name for g in self.mesh.vertex_groups], np.full(n, -1)
        for v in me.vertices:
            if v.groups:
                g = max(v.groups, key=lambda q: q.weight)
                main[v.index] = g.group if g.weight > 0.5 else -1
        for s in "LR":
            h = bones[f"Bip01 {s} Hand"].matrix_local
            at = lambda b: np.array((h.inverted() @ bones[f"Bip01 {s} {b}"].matrix_local).translation)
            K = [at(f"Finger{i}") for i in range(1, 5)]
            f = unit(sum(K))
            sd = K[3] - K[0]
            sd = unit(sd - f * (sd @ f))
            nr = unit(np.cross(f, sd))
            if (at("Finger22") - at("Finger2")) @ nr < 0:  # fingers curl toward the palm
                nr = -nr
            F = np.stack([f, sd, nr])  # rows: hand space axes in the space of the hand bone
            skin = (P - np.array(h.translation)) @ np.array(h.to_3x3()) @ F.T * size
            chains, flesh = [], []
            for i in range(5):
                J = [F @ at(f"Finger{i}{e}") * size for e in ("", "1", "2")]
                last = names.index(f"Bip01 {s} Finger{i}2")
                d = unit(J[2] - J[1])
                own = skin[main == last]
                J.append(J[2] + d * (((own - J[2]) @ d).max() - 0.006))
                r = []
                for j, e in enumerate(("", "1", "2")):  # from the bone to the skin: inward and to the side
                    a, b = J[j], J[j + 1]
                    v = skin[main == names.index(f"Bip01 {s} Finger{i}{e}")]
                    u = unit(b - a)
                    k = (v - a) @ u / np.linalg.norm(b - a)
                    v = v[(k > 0.15) & (k < 0.85)]
                    o = v - a - ((v - a) @ u)[:, None] * u
                    inner = unit(np.array([0, 0, 1.0]) - u * u[2])
                    wide = np.cross(u, inner)
                    if i == 0:  # the pad of the thumb looks sideways: take its mean thickness for both
                        r.append((float(np.clip(np.median(np.linalg.norm(o, axis=1)) * 0.92, 0.005, 0.012)),) * 2)
                    else:
                        r.append(tuple(float(np.clip(x, 0.0045, 0.012)) for x in ((o @ inner).max(), np.abs(o @ wide).max())))
                chains.append(np.array(J))
                flesh.append(r)
            own = [[names.index(f"Bip01 {s} Finger{i}{e}") for e in "12"] for i in range(5)]
            pads = [edges[np.isin(main[edges], b).all(1)] for b in own]  # the skin of the last two joints of each finger
            mine = skin[main == names.index(f"Bip01 {s} Hand")]
            reach = np.linalg.norm(np.mean([c[0] for c in chains[1:]], 0))
            near = mine[
                (np.abs(mine[:, 0] - reach * 0.86) < 0.016) & (np.abs(mine[:, 1] - np.mean([c[0][1] for c in chains[1:]])) < 0.022)
            ]
            palm = float(near[:, 2].max()) if len(near) else 0.016
            middle = float(np.mean([c[0][1] for c in chains[1:]]))
            self._hand[s] = dict(F=F, chains=chains, flesh=flesh, reach=reach, palm=palm, mid=middle, pads=pads)

    def skin(self):
        """every point of the skin as it is posed now"""
        smooth = [m for m in self.mesh.modifiers if m.type == "SUBSURF" and m.show_viewport]
        for m in smooth:
            m.show_viewport = False
        self.mesh.hide_viewport = False
        bpy.context.view_layer.update()
        shown = self.mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me, M = shown.to_mesh(), np.array(shown.matrix_world)
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", co)
        shown.to_mesh_clear()
        self.mesh.hide_viewport = True
        for m in smooth:
            m.show_viewport = True
        return co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]

    def _axes(self, side):
        """forward, little-finger side and palm direction of the hand, now, in the world"""
        R = self.turning(side + " Hand")
        return [R @ Vector(v) for v in self._hand[side]["F"]]

    def _mirror(self, side):
        f, s, n = self._hand[side]["F"]
        return 1 if np.cross(f, n) @ s > 0 else -1

    def wrist(self, side):
        """how far the wrist is bent now: (back, sideways) in degrees"""
        fore = (self.joint(side + " Hand") - self.joint(side + " Forearm")).normalized()
        f, s, n = self._axes(side)
        return self._bend(fore, f, s, n)

    @staticmethod
    def _bend(fore, f, s, n):
        c = fore.dot(f)
        return math.degrees(math.atan2(fore.dot(n), c)), math.degrees(math.atan2(-fore.dot(s), c))

    def _swing_elbow(self, side, f, n, free=95):
        """turn the elbow round the line from shoulder to wrist until the forearm runs into the hand"""
        if side not in self._last:
            return
        T, pole, S, a, b = self._last[side]
        d = T - S
        L = min(d.length, (a + b) * 0.999)
        d.normalize()
        x = (a * a - b * b + L * L) / (2 * L)
        h = math.sqrt(max(0, a * a - x * x))
        p = (pole - d * pole.dot(d)).normalized()
        q, C, W = d.cross(p), S + d * x, S + d * L
        s, chest, best = f.cross(n) * self._mirror(side), self.joint("Spine1"), None
        for i in range(-free, free + 1, 5):
            r = math.radians(i)
            way = p * math.cos(r) + q * math.sin(r)
            E = C + way * h
            fore = (W - E).normalized()
            e, v = self._bend(fore, f, s, n)
            cost = (max(0, abs(e) - 12) / 18) ** 2 + (max(0, abs(v) - 6) / 11) ** 2 + (i / 80) ** 2 * 0.5
            cost += max(0, (E.z - S.z + 0.05) / 0.05) ** 2 * 3  # an elbow above the shoulder looks strained
            if E.z < S.z:  # and it does not go through the body
                o = E - chest
                cost += max(0, 1 - (o.x / 0.235) ** 2 - (o.y / 0.17) ** 2) * 8
            if fore.dot(f) <= 0:
                cost += 30
            if best is None or cost < best[0]:
                best = (cost, way)
        self.reach(side, T, best[1], keep=True)

    def _tame(self, side, f, n, limit):
        """bring the wanted direction of the hand inside the range of a real wrist"""
        back, fold, dev = limit
        fore = (self.joint(side + " Hand") - self.joint(side + " Forearm")).normalized()

        def nearer(axis, deg):
            a, b = Quaternion(axis, math.radians(deg)) @ f, Quaternion(axis, -math.radians(deg)) @ f
            return a if fore.angle(a) < fore.angle(b) else b

        for _ in range(4):
            s = f.cross(n) * self._mirror(side)
            e, v = self._bend(fore, f, s, n)
            e2, v2 = max(-fold, min(back, e)), max(-dev, min(dev, v))
            if abs(e - e2) < 0.5 and abs(v - v2) < 0.5:
                break
            if abs(e - e2) >= 0.5:
                f = nearer(s, e - e2)
                n = (n - f * n.dot(f)).normalized()
            s = f.cross(n) * self._mirror(side)
            v = self._bend(fore, f, s, n)[1]
            v2 = max(-dev, min(dev, v))
            if abs(v - v2) >= 0.5:
                f = nearer(n, v - v2)
        return f.normalized(), n

    def _share_turn(self, side, part=0.58):
        """the forearm takes its part of the hand's roll, the way the two bones of a real one do: no wrung wrist"""
        bones, F, H = self.rig.data.bones, side + " Forearm", side + " Hand"
        bf, bh = bones["Bip01 " + F].matrix_local, bones["Bip01 " + H].matrix_local
        rest = (bf.to_3x3().inverted() @ bh.to_3x3()).to_quaternion()
        qf, RH = self.turning(F).to_quaternion(), self.turning(H)
        q = (qf.inverted() @ RH.to_quaternion()) @ rest.inverted()
        axis = (bf.inverted() @ bh).translation.normalized()
        a = 2 * math.atan2(Vector((q.x, q.y, q.z)).dot(axis), q.w)
        a = (a + math.pi) % (2 * math.pi) - math.pi
        self.turn_bone(F, (qf @ Quaternion(axis, a * part)).to_matrix())
        self.turn_bone(H, RH)

    def hand(self, side, fingers=None, palm=(0, 0, -1), limit=WRIST, swing=True):
        """fingers: where they point; palm: where the palm looks. Without fingers the hand goes straight on from the forearm."""
        fore = (self.joint(side + " Hand") - self.joint(side + " Forearm")).normalized()
        f = Vector(fingers).normalized() if fingers is not None else fore
        n = Vector(palm)
        n = (n - f * n.dot(f)).normalized()
        if fingers is not None and swing:
            self._swing_elbow(side, f, n)
        f, n = self._tame(side, f, n, limit)
        a, s, b = (Vector(v) for v in self._hand[side]["F"])
        A = Matrix((a, b, a.cross(b))).transposed()
        B = Matrix((f, n, f.cross(n))).transposed()
        self.turn_bone(side + " Hand", B @ A.inverted())
        self._share_turn(side)
        return self

    # ----- fingers -----
    def _directions(self, side, curl, thumb, spread):
        """bone directions of all fingers in hand space, thumb first"""
        out = [unit(thumb)]
        for i, c in enumerate(curl):
            ax, tot, d = unit([1, self._aside(spread, i), 0]), 0, []
            for deg in c:
                tot += math.radians(deg)
                d.append(ax * math.cos(tot) + np.array([0, 0, 1.0]) * math.sin(tot))
            out.append(np.array(d))
        return out

    @staticmethod
    def _aside(spread, i):
        """how far finger i leans to the side: one number spreads all like a fan, a list names each"""
        return (i - 1.5) * spread if np.isscalar(spread) else spread[i]

    def fingers(self, side, shape="relax", mix=None):
        """a shape by name, or a dict like the ones in SHAPES. mix=(other shape, 0..1) goes from one to the other"""
        g = self._shape(shape)
        if mix:
            o, k = self._shape(mix[0]), mix[1]
            g = dict(
                curl=np.array(g["curl"], float) * (1 - k) + np.array(o["curl"], float) * k,
                thumb=unit(np.array(g["thumb"]) * (1 - k) + np.array(o["thumb"]) * k),
                spread=[self._aside(g["spread"], i) * (1 - k) + self._aside(o["spread"], i) * k for i in range(4)],
            )
        for i in range(5):  # start from the straight hand: the result must not depend on the pose before
            for e in ("", "1", "2"):
                pb = self.rig.pose.bones[f"Bip01 {side} Finger{i}{e}"]
                pb.rotation_mode, pb.rotation_quaternion = "QUATERNION", (1, 0, 0, 0)
        bpy.context.view_layer.update()
        axes = np.array([list(v) for v in self._axes(side)])
        for i, D in enumerate(self._directions(side, g["curl"], g["thumb"], g["spread"])):
            names = [f"{side} Finger{i}{e}" for e in ("", "1", "2")]
            for j, d in enumerate(D):
                w = Vector(d @ axes)
                if j < 2:
                    self.aim(names[j], names[j + 1], w)
                else:  # the last bone has no child: it goes on in the direction of the one before
                    bones = self.rig.data.bones
                    way = (bones["Bip01 " + names[1]].matrix_local.inverted() @ bones["Bip01 " + names[2]].matrix_local).translation
                    now = self.turning(names[2]) @ way.normalized()
                    self.turn_bone(names[2], now.rotation_difference(w).to_matrix() @ self.turning(names[2]))
        return self

    @staticmethod
    def _shape(s):
        return SHAPES[s] if isinstance(s, str) else s

    # ----- holding -----
    def _close_on(self, side, kind, r):
        """close the hand round a ball, a rod (axis across the palm) or something small between thumb and first finger
        (pinch), r in metres. Returns the shape with `at`, the middle of the thing in hand space."""
        H = self._hand[side]
        if kind == "pinch":
            best, spread = None, 0.02
            for a, b in ((44, 46), (50, 48), (54, 54), (46, 58)):  # how far the first finger bends to meet the thumb
                q = [(a, b, b * 0.45), (a - 6, b - 8, 20), (a - 4, b, 22), (a, b, 24)]
                tip = self._chain(side, 1, q[0], 0.02)[-1]
                d = self._directions(side, q, SHAPES["relax"]["thumb"], 0.02)[1][2]
                inner = unit(np.array([-d[2], 0, d[0]]))  # from the pad of the finger to the thumb
                m = tip - d * 0.009 + inner * (H["flesh"][1][2][0] + r)
                th, cost = self._oppose(
                    side, q, lambda p: np.linalg.norm(p - m, axis=-1) - r, m, m + inner * (r + H["flesh"][0][2][0])
                )
                if best is None or cost < best[0]:
                    best = (cost, q, m, th, inner)
            _, curl, c, thumb, press = best
        else:
            c = np.array(
                [H["reach"] * (0.90 if kind == "rod" else 0.86) + (0.10 * r if kind == "ball" else 0), H["mid"], H["palm"] + r]
            )
            if kind == "rod":
                dist = lambda p: np.hypot(p[..., 0] - c[0], p[..., 2] - c[2]) - r
            else:
                dist = lambda p: np.linalg.norm(p - c, axis=-1) - r
            curl, spread = zip(*(self._close(side, i, dist, c, kind) for i in range(1, 5)))
            thumb, press = self._oppose(side, curl, dist, c, spread=spread, rod=kind == "rod")[0], np.array([0, 1.0, 0])
        # axis: a rod lies across the palm; something flat lies between two pads, across the line they press along
        return dict(curl=curl, thumb=thumb, spread=spread, at=c, axis=press, kind=kind, r=r)

    def _gaps(self, side, g):
        """how far each finger really is from the thing (minus: inside), measured on the skin"""
        P, A, out = self.skin(), np.array([list(v) for v in self._axes(side)]), []
        o = np.array(self.joint(side + " Hand"))
        for pads in self._hand[side]["pads"]:
            a, b = P[pads[:, 0]], P[pads[:, 1]]
            q = (np.concatenate([a + (b - a) * k for k in (0, 0.25, 0.5, 0.75, 1)]) - o) @ A.T - g["at"]
            out.append(float((np.hypot(q[:, 0], q[:, 2]) if g["kind"] == "rod" else np.linalg.norm(q, axis=1)).min() - g["r"]))
        return out

    def grip(self, side, kind, r):
        """like _close_on(), then corrected twice on the real skin of this figure. Worked out once for every thing."""
        k = (side, kind, round(r, 4))
        if k in self._grips:
            return self._grips[k]
        H, used = self._hand[side], range(2 if kind == "pinch" else 5)
        learned, best = H["flesh"], None
        for turn in range(3):
            g = self._close_on(side, kind, r)
            self.fingers(side, g)
            gaps = self._gaps(side, g)
            worst = max(abs(gaps[i]) for i in used)
            if best is None or worst < best[0]:
                best = (worst, g)
            if worst < 0.001 or turn == 2:
                break
            fix = [-gaps[i] if i in used and abs(gaps[i]) < 0.012 else 0 for i in range(5)]
            H["flesh"] = [[tuple(max(0.003, x + fix[i]) for x in j) for j in f] for i, f in enumerate(H["flesh"])]
        H["flesh"] = learned
        self._grips[k] = best[1]
        return best[1]

    def _chain(self, side, i, curl, spread):
        """the joints of a finger, bent by curl = three angles in degrees; many bends at once give many chains"""
        J, q = self._hand[side]["chains"][i], np.cumsum(np.radians(np.atleast_2d(curl)), 1)
        lean = np.broadcast_to(self._aside(spread, i - 1) if np.isscalar(spread) or len(spread) == 4 else spread, len(q))
        ax = unit(np.stack([np.ones(len(q)), lean, np.zeros(len(q))], 1))[:, None]
        step = (ax * np.cos(q)[..., None] + np.array([0, 0, 1.0]) * np.sin(q)[..., None]) * np.linalg.norm(J[1:] - J[:-1], axis=1)[
            None, :, None
        ]
        P = J[0] + np.concatenate([np.zeros((len(q), 1, 3)), np.cumsum(step, 1)], 1)
        return P[0] if np.ndim(curl) == 1 else P

    def _close(self, side, i, dist, c, kind):
        """bend one finger round the thing: of all easy bends the one that touches with most of the finger and goes through nothing"""
        flesh = self._hand[side]["flesh"][i]

        def cost(Q, lean):
            P = self._chain(side, i, Q, lean)
            q = (
                0.10 * ((Q[:, 2] - 0.45 * Q[:, 1]) / 18) ** 2
                + 0.04 * ((Q[:, 0] - 0.8 * Q[:, 1]) / 40) ** 2
                + 0.12 * (lean / 0.12) ** 2
            )
            for j, touch in enumerate((60, 170, 400)):
                a, d = P[:, j], P[:, j + 1] - P[:, j]
                line = a[:, None] + d[:, None] * np.linspace(0.3 if j == 0 else 0.1, 1, 6)[None, :, None]
                thick = np.full(line.shape[:2], flesh[j][0])
                if kind == "ball":  # a finger is wider than it is deep, and it meets a ball partly with its side
                    u = unit(d)[:, None]
                    w = c - line
                    aside = np.abs(unit(w - (w * u).sum(-1, keepdims=True) * u)[..., 1])
                    thick = flesh[j][0] * (1 - aside) + flesh[j][1] * aside
                gap = dist(line) - thick
                q += (np.clip(-gap, 0, None).max(1) * 900) ** 2 + (np.clip(gap, 0, None).min(1) * touch) ** 2
            return q

        A, B, C, L = np.meshgrid(
            np.arange(0, MOST[0] * 0.92, 5),
            np.arange(4, MOST[1], 6),
            (0.25, 0.45, 0.65),
            np.linspace(-0.2, 0.2, 5) if kind == "ball" else [(i - 2.5) * 0.02],
        )
        Q, lean = np.stack([A, B, np.minimum(B * C, MOST[2])], -1).reshape(-1, 3), L.ravel()
        q = cost(Q, lean)
        k = q.argmin()
        best, low = (Q[k], lean[k]), q[k]
        rng = np.random.default_rng(5)
        for step in (5, 2.5, 1.2):
            Q = np.clip(best[0] + rng.normal(0, step, (300, 3)), 0, MOST)
            lean = best[1] + rng.normal(0, step / 90 if kind == "ball" else 0, 300)
            q = cost(Q, lean)
            k = q.argmin()
            if q[k] < low:
                best, low = (Q[k], lean[k]), q[k]
        return tuple(best[0]), float(best[1])

    def _oppose(self, side, curl, dist, c, pad=None, spread=0.02, rod=False):
        """the thumb: of all its easy positions, the one whose pad touches the thing and that runs through nothing.
        pad: the place where the pad should arrive, for a pinch. Returns (directions, cost)."""
        H = self._hand[side]
        J, fl = H["chains"][0], [t[0] for t in H["flesh"][0]]
        length = np.linalg.norm(J[1:] - J[:-1], axis=1)
        others = [self._chain(side, i, curl[i - 1], spread) for i in range(1, 5)]

        def cost(D):  # for many thumbs at once: D[n, joint] = direction
            P = J[0] + np.concatenate([np.zeros((len(D), 1, 3)), np.cumsum(D * length[None, :, None], 1)], 1)
            bend = lambda a, b: np.degrees(np.arccos(np.clip((D[:, a] * D[:, b]).sum(-1), -1, 1)))
            q = (np.clip(bend(0, 1) - 38, 0, None) / 12) ** 2 + (np.clip(bend(1, 2) - 48, 0, None) / 12) ** 2
            q += 0.02 * (bend(0, 1) / 20) ** 2 + 0.02 * (bend(1, 2) / 20) ** 2
            for j in (1, 2):
                line = P[:, j, None] + (P[:, j + 1] - P[:, j])[:, None] * np.linspace(0.2, 1, 5)[None, :, None]
                gap = dist(line) - fl[j]
                q += (np.clip(-gap, 0, None).max(1) * 900) ** 2  # through the thing
                for i, o in enumerate(others, 1):
                    for k in range(3):
                        near = _to_segment(line, o[k], o[k + 1]) - (fl[j] + H["flesh"][i][k][0]) * 0.92
                        q += (np.clip(-near, 0, None).max(1) * 700) ** 2  # through a finger
                if j == 2 and pad is None:
                    q += (np.clip(gap, 0, None)[:, 2:].min(1) * 400) ** 2  # the pad should touch
                    q += (np.clip(gap[:, -1] - 0.004, 0, None) * 110) ** 2  # and the tip should not stick out
            if pad is not None:
                q += (np.linalg.norm(P[:, 3] - D[:, 2] * 0.009 - pad, axis=1) * 400) ** 2
            elif rod:  # round a handle the thumb closes the ring: it comes back to the first two fingers, not out along the bar
                q += (np.clip(others[0][0][1] - 0.004 - P[:, 3, 1], 0, None) * 150) ** 2
            return q

        a, b = np.array(SHAPES["open"]["thumb"]), np.array(SHAPES["fist"]["thumb"])
        across = unit([(0.66, -0.34, 0.67), (0.74, -0.02, 0.67), (0.80, 0.10, 0.59)])  # opposite the first finger
        k = np.array(
            [q for q in itertools.product(np.linspace(0, 1.12, 9), repeat=3) if abs(q[1] - q[0]) < 0.6 and abs(q[2] - q[1]) < 0.6]
        )
        D = np.concatenate(
            [unit(unit(a * (1 - m) + across * m)[None] * (1 - k[..., None]) + b[None] * k[..., None]) for m in (0, 0.35, 0.7, 1)]
        )
        q = cost(D)
        best, low = D[q.argmin()], q.min()
        rng = np.random.default_rng(3)
        for step in (0.16, 0.10, 0.06, 0.03, 0.015):  # and from there a little to every side
            D = unit(best[None] + rng.normal(0, step, (500, 3, 3)))
            q = cost(D)
            if q.min() < low:
                best, low = D[q.argmin()], q.min()
        return best, float(low)

    def hold(self, side, kind, r, point, fingers, palm, elbow=None, close=1.0, limit=WRIST, wait="relax"):
        """The thing leads, the wrist follows: the middle of the thing comes to `point`, the hand lies round it.
        close 0..1 closes the fingers from the shape `wait`. Returns (middle, axis) of the thing as it really lies in the hand."""
        g = self.grip(side, kind, r)
        f, n = Vector(fingers).normalized(), Vector(palm)
        n = (n - f * n.dot(f)).normalized()
        axes = [f, f.cross(n) * self._mirror(side), n]
        world = lambda v: sum((a * float(x) for a, x in zip(axes, v)), Vector())
        for _ in range(7):  # the wrist may not allow the wanted direction: then the place is worked out again
            self.reach(side, Vector(point) - world(g["at"]), elbow)
            self.hand(side, fingers, palm, limit)
            axes = self._axes(side)
            middle = self.joint(side + " Hand") + world(g["at"])
            if (middle - Vector(point)).length < 0.0015:
                break
        self.fingers(side, wait, mix=(g, close))
        return middle, world(g["axis"]).normalized()
