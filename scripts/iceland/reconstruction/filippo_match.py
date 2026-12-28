"""Cross-season ties for the camera above the near Kirkjufellsfoss cascade.

This Pexels clip provides measurements for quality control only. Do not
copy its pixels to the running game. Coordinates are on frame 30 (30 fps).
The translation check uses two overlapping crops of the same island.
"""

import argparse
import json
from pathlib import Path

import cv2
from alcove_match import check, model, save
from tooth_views import IMAGES

DIR = Path("work/upper17")
CLIP = Path("refs/air14/clips/Filippo-32153148.mp4")
SHA = "f3788e84247cb99c2394c65667b3126ebb3ebb5a6f2421754fda8bad74b1b853"
CROPS = {
    "island": (0, 1037, 574, 1501),
    "arch": (33, 1062, 486, 1444),
}


def pairs():
    groups = json.loads(Path(__file__).with_name("tooth-control.json").read_text())
    for label, crop in CROPS.items():
        for k in (32, 36, 99, 76, 24, 106, 84, 83):
            if str(k) in groups[label]:
                yield k, label, crop, groups[label][str(k)], DIR / f"{label}-{k}.npz"


def video_frame():
    dst = DIR / "f30.png"
    v = cv2.VideoCapture(str(check(CLIP, SHA)))
    for _ in range(31):
        ok, frame = v.read()
    v.release()
    assert ok and frame.shape[:2] == (1920, 1440)
    if not cv2.imwrite(str(dst), frame):
        raise OSError(dst)
    return dst


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    args = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    clip = video_frame()
    net = model(args.device, size=(560, 560), up=(784, 784))
    for i, _, u, v, f in pairs():
        if not f.exists():
            save(net, f, clip, check(*IMAGES[i]), u, v)
