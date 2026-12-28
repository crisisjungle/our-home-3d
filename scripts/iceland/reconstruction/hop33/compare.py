"""Coverage proxies from existing summit cameras, for comparison only."""

import base64
import json
import os
import zlib
from pathlib import Path

import cv2
import numpy as np
import scipy.ndimage as ndi

from bake import original


def regions(e, n):
    cams = json.loads((Path(os.environ["B"]) / "meadow33/controls.json").read_bytes())
    regions = []
    for vp in ["Bei", "Vac"]:
        item = cams[vp]
        p = np.array(item["P"])
        q = np.dstack([e, n, np.full_like(e, 1.4), np.ones_like(e)]) @ p.T
        x, y = np.moveaxis(q[..., :2] / q[..., 2:], -1, 0)
        img = cv2.imread(str(Path(os.environ["K"]) / item["f"]))[..., ::-1].astype("f")
        s = np.stack(
            [ndi.map_coordinates(f, [y, x], order=1) for f in np.moveaxis(img, -1, 0)],
            axis=-1,
        )
        R, G, B = np.moveaxis(s, -1, 0)
        if vp == "Bei":
            water = (B - G > 7) & (B > 76) & (B - R > 23)
        else:
            water = (R > 194) & (G > 191) & (B > 196) & (np.abs(B - G) < 30)
        regions.append(water)
    return np.stack(regions)


a = original()
obj = json.loads(Path("runtime/hop.json").read_text())


def undata(key):
    return np.frombuffer(zlib.decompress(base64.b64decode(obj[key])), "uint8")


low = undata("chart")[::2].reshape(a["e"].shape)
high = low + undata("flood").reshape(low.shape)
mask = a["inside"] & (np.abs(a["g"] - 1.4) < 0.001)
e = a["e"]
n = a["n"]
photos = regions(e, n)
for name, image in [("Bei", photos[0]), ("Vac", photos[1])]:
    obs = image & mask
    print(name, "photo", obs.sum())
    for d in [low, high]:
        hit = obs & (d > 128)
        joint = obs | (d > 128)
        print(
            hit.sum(),
            f"coverage {hit.sum() / obs.sum():.3f} precision {hit.sum() / (d > 128).sum():.3f} IoU {hit.sum() / joint.sum():.3f}",
        )
