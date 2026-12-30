"""Makes the pictures between the rendered ones. python3 kit/between.py name [folder]

Rendering every second picture and guessing the rest saves half of the time. The guess follows the movement (optical
flow) from both sides, so it stays sharp. Where hands move very fast, render every picture: film(..., fast=[(1.0, 1.4)])."""

import json, os, sys
import cv2
import numpy as np


def read(path):
    a = cv2.imread(path, cv2.IMREAD_UNCHANGED).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255  # colour times cover: clear edges mix without a dark rim
    return a


def write(path, a):
    cover = np.clip(a[..., 3:], 0, 255)
    colour = np.where(cover > 1, a[..., :3] * 255 / np.maximum(cover, 1), 0)
    cv2.imwrite(path, np.clip(np.dstack([colour, cover]), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 3])


def grey(a):
    return np.clip(a[..., :3].mean(2) + a[..., 3] * 0.25, 0, 255).astype(np.uint8)


def moved(a, flow, k):
    h, w = flow.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return cv2.remap(a, x + flow[..., 0] * k, y + flow[..., 1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)


def between(folder):
    info = json.load(open(folder + "/film.json"))
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    done, last = 0, None
    for i, j in zip(info["rendered"], info["rendered"][1:]):
        if j - i < 2:
            last = None
            continue
        a, b = last if last is not None else read(f"{folder}/{i:04d}.png"), read(f"{folder}/{j:04d}.png")
        there, back = flow.calc(grey(a), grey(b), None), flow.calc(grey(b), grey(a), None)
        for n in range(i + 1, j):
            k = (n - i) / (j - i)
            write(f"{folder}/{n:04d}.png", moved(a, back, k) * (1 - k) + moved(b, there, 1 - k) * k)
            done += 1
        last = b
    have = sorted(info["track"], key=int)  # the followed points, for every picture
    names = info["track"][have[0]].keys()
    info["points"] = {
        p: [
            [round(float(np.interp(n, [int(q) for q in have], [info["track"][q][p][c] for q in have])), 5) for c in (0, 1)]
            for n in range(info["n"])
        ]
        for p in names
    }
    json.dump(info, open(folder + "/film.json", "w"))
    print(f"{done} pictures made, {info['n']} in all: {folder}")


if __name__ == "__main__":
    root = os.environ.get("STUDIO3D", os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    between(sys.argv[2] if len(sys.argv) > 2 else f"{root}/frames/{sys.argv[1]}")
