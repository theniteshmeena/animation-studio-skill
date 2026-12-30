"""A snow peak above a sea of clouds at first light."""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from plate import *

W, H = 1400, 2300
b = grad(W, H, [(0, "#142a7a"), (0.24, "#3f6ad0"), (0.46, "#ffb8a0"), (0.60, "#ffe0a0"), (1, "#ffe0a0")])
stars(b, 300, 0.22, 6)
clouds(b, 300, 1100, 33, "#fff4e0", "#ffb8a8", "#6a78c8", 0.55, 320, (0, 0.9), 0.95)
sun(b, 700, 940, 0, "#fff", "#ffcf7a", 1300, 1.0)
rays(b, 700, 900, 2000, 44, "#fff0c0", 0.5, 7)
m = mountain(
    W,
    900,
    14,
    [(0.08, 0.62, 0.46), (0.95, 0.70, 0.5)],
    rock="#6a78b0",
    line=0.30,
    base=0.18,
    sunc="#ffe0c0",
    sky="#8aa8ff",
    si=1.6,
    ski=0.8,
)
over(b, m, 0, 960, 1, "#ffd8c0", 0.38)
m = mountain(
    W,
    1240,
    23,
    [(0.50, 1.0, 0.46), (0.26, 0.60, 0.30), (0.78, 0.62, 0.32)],
    rock="#5a5a8e",
    line=0.24,
    base=0.10,
    S=2,
    sunc="#fff4e0",
    sky="#7a98ff",
    si=2.0,
    ski=0.66,
    rough=0.8,
    cont=1.25,
)
over(b, m, 0, 760)
clouds(
    b,
    1500,
    2300,
    41,
    "#ffffff",
    "#ffe8d8",
    "#a8b8f0",
    0.78,
    300,
    (0, -0.9),
    1.0,
    band=lambda e: np.clip(e / 0.35, 0, 1),
)
fog(b, 1500, 1900, "#ffeede", 0.92)
clouds(
    b,
    1450,
    2300,
    47,
    "#ffffff",
    "#ffe4d4",
    "#a8b4ec",
    0.62,
    260,
    (0, -0.9),
    1.0,
    band=lambda e: np.clip(e / 0.3, 0, 1),
)
b = finish(b)
save(b, "peak")
