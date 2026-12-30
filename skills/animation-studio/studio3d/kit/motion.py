"""Motion capture clips, stored as small .npz files (get.py makes them from the FBX files of the library)."""

import math, os
import numpy as np

ROOT = os.environ.get("STUDIO3D", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FPS = 30


def slerp(a, b, k):
    """between two turns (quaternions, one or many) the short way"""
    d = (a * b).sum(-1, keepdims=True)
    b, d = np.where(d < 0, -b, b), np.abs(d).clip(0, 1)
    w = np.arccos(d)
    s = np.sin(w)
    near = s < 1e-4
    p = np.where(near, 1 - k, np.sin((1 - k) * w) / np.where(near, 1, s))
    q = np.where(near, k, np.sin(k * w) / np.where(near, 1, s))
    r = a * p + b * q
    return r / np.linalg.norm(r, axis=-1, keepdims=True)


class Clip:
    """names n, turns Q[frame, bone], place L[frame] and turn R[frame] of the hips"""

    loaded = {}

    @classmethod
    def get(cls, name):
        if name not in cls.loaded:
            path = f"{ROOT}/motion/{name}.npz"
            if not os.path.exists(path):
                raise SystemExit(f"No clip {path}. Fetch it first:  python3 get.py --clip {name}")
            cls.loaded[name] = cls(np.load(path))
        return cls.loaded[name]

    def __init__(self, z):
        self.n = [str(x).split(" ", 1)[-1] for x in z["names"]]
        self.Q, self.L, self.R = z["Q"], z["L"], z["R"]
        self.length = (len(self.Q) - 1) / FPS
        way = self.L[-1] - self.L[0]
        self.way = np.array([way[0], way[1], 0]) if np.hypot(way[0], way[1]) > 0.3 else np.zeros(3)  # a walk goes on and on
        turn = 2 * np.degrees(np.arccos(np.abs((self.Q[0] * self.Q[-1]).sum(-1)).clip(0, 1)))
        self.round = turn.mean() < 4  # the last picture runs into the first by itself

    def _frame(self, f):
        f = max(0, min(len(self.Q) - 1.0001, f))
        i, k = int(f), f - int(f)
        return dict(
            n=self.n,
            Q=slerp(self.Q[i], self.Q[i + 1], k),
            L=self.L[i] * (1 - k) + self.L[i + 1] * k,
            R=slerp(self.R[i], self.R[i + 1], k),
        )

    def at(self, t, soft=0.4):
        """the pose at second t. Longer than the clip: it starts again, and if the ends do not fit, the last `soft` seconds
        blend into the first picture. A walk goes on from where it was."""
        n = math.floor(t / self.length)
        u = t - n * self.length
        s, left = self._frame(u * FPS), self.length - u
        if not self.round and left < soft < self.length / 2:
            k = 1 - left / soft
            s = blend(s, self._frame(0), k * k * (3 - 2 * k))
        s["L"] = s["L"] + n * self.way
        return s

    def drift(self, t):
        """what to take away so that the figure stays in its place: the way of a walk, or the middle of small sways"""
        p = self.L[0] + self.way * (t / self.length) if self.way.any() else self.L.mean(0)
        return np.array([p[0], p[1], 0])


def blend(a, b, k):
    ix = {n: i for i, n in enumerate(b["n"])}
    Q = np.array([slerp(a["Q"][i], b["Q"][ix[n]], k) if n in ix else a["Q"][i] for i, n in enumerate(a["n"])])
    return dict(n=a["n"], Q=Q, L=a["L"] * (1 - k) + b["L"] * k, R=slerp(a["R"], b["R"], k))


# ---------- timing, the same words as in the 2D studio ----------
def ease(t, a, b, kind="io"):
    x = max(0.0, min(1.0, (t - a) / (b - a)))
    return {"io": x * x * (3 - 2 * x), "ios": x * x * x * (x * (6 * x - 15) + 10), "o": 1 - (1 - x) ** 3, "i": x**3}[kind]


def key(t, keys):
    """key(t, [[0, 10], [1, 50, 'o'], ...]): a value, or a tuple of values, from keys"""
    if t <= keys[0][0]:
        return keys[0][1]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            k = ease(t, a[0], b[0], b[2] if len(b) > 2 else "io")
            if isinstance(a[1], (tuple, list)):
                return tuple(p + (q - p) * k for p, q in zip(a[1], b[1]))
            return a[1] + (b[1] - a[1]) * k
    return keys[-1][1]


def arc(t, keys, bow=0.12, out=(0, -1, 0.2)):
    """a point through keys [[second, (x, y, z)], ...] on curved ways: each way bows by `bow` of its length toward `out`"""
    if t <= keys[0][0]:
        return tuple(keys[0][1])
    for a, b in zip(keys, keys[1:]):
        if t < b[0]:
            k, p, q = ease(t, a[0], b[0], b[2] if len(b) > 2 else "ios"), np.array(a[1], float), np.array(b[1], float)
            o = np.array(out, float)
            return tuple(p + (q - p) * k + o / np.linalg.norm(o) * np.linalg.norm(q - p) * bow * math.sin(math.pi * k))
    return tuple(keys[-1][1])


def settle(t, t1, amp, freq=2.2, fade=2.4):
    """the after-swing of something that hangs, round 0"""
    return 0.0 if t < t1 else amp * math.exp(-(t - t1) * fade) * math.sin((t - t1) * freq * 2 * math.pi)


def wander(t, seed=0):
    """a slow drift from -1 to 1 that never repeats soon: breathing, small moves of head and eyes"""
    return (math.sin(t * 1.31 + seed * 1.7) + math.sin(t * 2.17 + seed * 4.1) * 0.6 + math.sin(t * 0.71 + seed * 2.9) * 0.8) / 2.4


def blinks(t, seed=0, every=3.1):
    """0..1 lid closure of natural blinks: about five frames long, never at even distances"""
    i, r = int(t // every), 0.0
    for j in (i - 1, i, i + 1):
        c = (j + 0.5 + 0.32 * math.sin(j * 12.9898 + seed * 78.2)) * every
        r = max(r, 1 - abs(t - c) / 0.09)
    return max(0.0, r)
