#!/usr/bin/env python3
"""Checks a finished film: jumps that no cut explains, flashes that come too fast, and gaps at the edge of a background.
python3 tools/check.py film.mp4 [seconds of the cuts, e.g. 3.2,5,8.4]"""

import subprocess, sys
import numpy as np

f = sys.argv[1]
cuts = [float(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else []
w, h, r = (
    subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v",
            "-show_entries",
            "stream=width,height,r_frame_rate",
            "-of",
            "csv=p=0",
            f,
        ],
        capture_output=True,
        text=True,
    )
    .stdout.strip()
    .split(",")[:3]
)
fps = eval(r)
w, h = int(w), int(h)
W = 136
H = round(W * h / w / 2) * 2
raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    capture_output=True,
).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
print(f"{f}: {w}x{h}, {len(a)} frames, {len(a) / fps:.2f} s")

# 1. one frame that differs far more than its neighbours do
d = np.abs(np.diff(a, axis=0)).mean((1, 2))
near = lambda t: any(abs(t - c) < 0.4 for c in cuts)
jumps = []
for i in range(3, len(d) - 3):
    m = np.median(np.r_[d[i - 3 : i], d[i + 1 : i + 4]])
    t = (i + 1) / fps
    if d[i] > m * 2.6 + 1.5 and not near(t):
        jumps.append(f"{t:.2f}")
print("jumps away from the cuts:", ", ".join(jumps) or "none", "(hits and pops you meant are fine)")

# 2. pairs of opposite changes of brightness of 10 percent or more; three in one second is the limit for safe viewing
L = a.mean((1, 2)) / 255
turn = [0] + [i for i in range(1, len(L) - 1) if (L[i] - L[i - 1]) * (L[i + 1] - L[i]) < 0] + [len(L) - 1]
steps = []
last = 0
for i in turn[1:]:
    if abs(L[i] - L[last]) >= 0.10:
        steps.append(i / fps)
        last = i
worst = max((sum(1 for u in steps if t <= u < t + 1) for t in steps), default=0) // 2
print("flashes in the busiest second:", worst, "- too many, soften them" if worst > 2 else "- fine")

# 3. an almost black strip at an edge while the picture inside is bright: a background that does not reach
bad = {}
for i in range(0, len(a), max(1, round(fps / 6))):
    x = a[i]
    mid = x[H // 5 : H * 4 // 5, W // 8 : W * 7 // 8].mean()
    for k, q in dict(top=x[:1], bottom=x[-1:], left=x[H // 6 :, :1], right=x[H // 6 :, -1:]).items():
        if q.mean() < 7 and mid > 45:
            bad.setdefault(k, []).append(i / fps)
print("gaps at the edges:", "; ".join(f"{k} at {v[0]:.2f}-{v[-1]:.2f} s" for k, v in bad.items()) or "none")
