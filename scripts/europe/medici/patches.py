"""Reproject only the attributed local photographs; no page from Annali is baked."""

import hashlib
import json
import sys
from pathlib import Path
from types import SimpleNamespace

import cv2 as cv
import numpy as np

from glass import height, here, render, width

web = here.parents[2] / "web/europe/inside/medici"
src = json.loads((here / "sources.json").read_text())
survey = json.loads((here / "survey.json").read_text())
p = SimpleNamespace(**survey["metres"])


def read(folder, name):
    rec = src[name]
    fn = folder / rec["photo"]
    assert hashlib.sha256(fn.read_bytes()).hexdigest() == rec["sha256"], (
        str(fn) + " changed. Recheck markings."
    )
    img = cv.imread(str(fn))
    assert list(img.shape[:2][::-1]) == rec["frame"]
    return img


def view(key):
    cam = np.array(survey["views"][key]["camera"])
    cam[0], cam[2] = 83.2 - cam[0], 38.4 - cam[2]
    cam[3] += np.pi
    return cam


def grade(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def reference(photo, c, x, y, d):
    px, py, pd = np.broadcast_arrays(x, y, d)
    uv = render(np.c_[px.ravel(), py.ravel(), pd.ravel()], c).astype("f").reshape(*px.shape, 2)
    m = np.minimum.reduce(
        [uv[:, :, 0], uv[:, :, 1], photo.shape[1] - 1 - uv[:, :, 0], photo.shape[0] - 1 - uv[:, :, 1]]
    )
    return cv.remap(photo, uv, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE).astype("f"), m


def window(folder):
    W, H = 768, 4032
    atlas = np.zeros((H, W, 3), np.uint8)
    originals = {key: (read(folder, key), view(key)) for key in ["ja11", "ja8", "ja9", "ja10"]}
    for j in range(0, H, 192):
        r, s = np.indices((min(H - j, 192), W))
        x = p.light + ((s + 0.5) / W - 0.5) * width
        y = (1 - (r + 0.5 + j) / H) * height
        items = {key: reference(img, c, x, p.sill + y, -p.recess) for key, (img, c) in originals.items()}
        main = items["ja8"][0]
        lower = items["ja9"][0]
        upper = items["ja10"][0]
        # Photo 70 looks through the opening above the crest. It contains
        # much more of the first row than the nearer view 181.
        lower = grade(
            lower,
            items["ja11"][0] * 0.772,
            np.minimum.reduce(
                [(1.22 - y) / 0.22, (x - p.light + 1.743) / 0.19, (p.light + 0.064 - x) / 0.145]
            ),
        )
        strip = grade(main, lower, np.minimum((items["ja9"][1] - 4) / 46, (8.48 - y) / 0.45))
        strip = grade(strip, upper, np.minimum((items["ja10"][1] - 4) / 46, (y - 7.971) / 0.36))
        m = np.clip((strip - 5) / 246, 0, 1)
        a = m * (215.0 - 28.0 * np.amax(m, axis=-1, keepdims=True)) + 5.0
        atlas[j : j + len(a)] = np.uint8(a.clip(0, 255))
    high = atlas.astype("f")
    high += 0.213 * (high - cv.GaussianBlur(high, (0, 0), 1.35))
    assert cv.imwrite(str(web / "giacomo.webp"), np.uint8(high.clip(0, 255)), [cv.IMWRITE_WEBP_QUALITY, 91])
    return high


if __name__ == "__main__":
    window(Path(sys.argv[1]))
