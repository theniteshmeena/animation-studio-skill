"""Fetches people and movements from the Microsoft Rocketbox library (MIT licence, 115 figures, 400 clips).

    python3 get.py --list figures                      names of all people (--list clips: all movements)
    python3 get.py Business_Female_01                  one person with textures, about 90 MB
    python3 get.py --clip f_idle_breathe_01 f_walk_neutral

Only what you ask for is downloaded. Needs git. Read the licence once: library/LICENSE.md
"""

import os, re, shutil, subprocess, sys

HERE = os.environ.get("STUDIO3D", os.path.dirname(os.path.abspath(__file__)))
LIB, SOURCE = HERE + "/library", "https://github.com/microsoft/Microsoft-Rocketbox"


def git(*a, quiet=False):
    return subprocess.run(["git", "-C", LIB, *a], check=True, text=True, capture_output=quiet).stdout


def library():
    if not os.path.isdir(LIB + "/.git"):
        subprocess.run(["git", "clone", "--filter=blob:none", "--no-checkout", "--depth", "1", SOURCE, LIB], check=True)
    return git("ls-tree", "-r", "--name-only", "HEAD", quiet=True).splitlines()


def fetch(paths):
    git("checkout", "HEAD", "--", "LICENSE.md", *paths)


def figure(name, files):
    mine = [
        f
        for f in files
        if re.search(rf"/{re.escape(name)}/", f)
        and (f.endswith(name + "_facial.fbx") or re.search(r"/Textures/.*(color|normal|specular)\.\w+$", f))
    ]
    if not any(f.endswith(".fbx") for f in mine):
        near = sorted(
            {
                f.split("/")[3]
                for f in files
                if f.startswith("Assets/Avatars/") and name.split("_")[0].lower() in f.lower() and f.count("/") > 3
            }
        )
        raise SystemExit(f"There is no figure {name}. Near it: {', '.join(near) or 'python3 get.py --list figures'}")
    fetch(mine)
    to = f"{HERE}/figures/{name}"
    os.makedirs(to, exist_ok=True)
    for f in mine:
        shutil.copy(f"{LIB}/{f}", to)
    print(name, "is in", to)


def clip(name, files):
    """the movement as bone turns per picture: an FBX of some MB becomes a file of some hundred KB"""
    mine = [f for f in files if f.startswith("Assets/Animations/") and os.path.basename(f) in (name + ".max.fbx", name + ".fbx")]
    if not mine:
        raise SystemExit(f"There is no clip {name}. All names: python3 get.py --list clips")
    fetch(mine[:1])
    import bpy
    import numpy as np

    sys.path.insert(0, HERE + "/kit")
    from figure import new_scene

    new_scene()
    bpy.ops.import_scene.fbx(filepath=f"{LIB}/{mine[0]}")
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    a, b = (int(x) for x in rig.animation_data.action.frame_range)
    names = [p.name for p in rig.pose.bones if "Nub" not in p.name]
    Q, L, R = [], [], []
    for i in range(a, b + 1):
        bpy.context.scene.frame_set(i)
        Q.append([list(rig.pose.bones[n].matrix.to_quaternion()) for n in names])
        L.append(list(rig.matrix_world.translation))
        R.append(list(rig.matrix_world.to_quaternion()))
    os.makedirs(HERE + "/motion", exist_ok=True)
    np.savez_compressed(f"{HERE}/motion/{name}.npz", names=names, Q=np.float32(Q), L=np.float32(L), R=np.float32(R))
    print(f"{name}: {len(Q) / 30:.1f} seconds, in motion/{name}.npz")


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        raise SystemExit(__doc__)
    files = library()
    if args[0] == "--list":
        if args[1:] == ["clips"]:
            print(
                "\n".join(
                    sorted(
                        {
                            re.sub(r"(\.max)?\.fbx$", "", os.path.basename(f))
                            for f in files
                            if f.startswith("Assets/Animations/") and f.endswith(".fbx")
                        }
                    )
                )
            )
        else:
            print("\n".join(sorted({f.split("/")[3] for f in files if f.startswith("Assets/Avatars/") and f.count("/") > 3})))
    elif args[0] == "--clip":
        for n in args[1:]:
            clip(n, files)
    else:
        for n in args:
            figure(n, files)
