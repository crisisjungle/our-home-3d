"""Same-day stereo film Gaussian trial. The last camera does not enter training."""

import json
from pathlib import Path

import fit
import numpy as np
from depth import frontal
from scipy.ndimage import distance_transform_edt

from field18 import Ground, blur, source


def train(held=7655, dense=False):
    if held not in (7654, 7655, 7656):
        raise ValueError(held)
    order = [k for k in (7654, 7655, 7656) if k != held] + [held]
    label, pitch, steps = ("test", 0.44, 30) if dense else ("film", 0.6, 40)
    g = Ground(True)
    g.details([json.loads(Path("runout.json").read_bytes())])
    G = g.points(-102.0, 51.0, 1510.0, 1836.0, pitch)[::-1].copy().astype("f")
    N = frontal(G)
    keys = list(order)
    use = np.ones(G.shape[:2], dtype=bool)
    use[:10] = False
    use[-10:] = False
    use[:, :10] = False
    use[:, -10:] = False

    def load(k, hi):
        P, im = source(k, G)
        f = np.log(im + np.float32(40.0))
        signal = 0.5 + 0.64 * (f - blur(f, 12.0))
        im = np.clip(signal * 255.0, 12.0, 243.0)
        return P, im.astype("f")

    previous = fit.read_view
    try:
        fit.read_view = load
        views = [fit.crop_view(key, G, N, use, True) for key in keys]
    finally:
        fit.read_view = previous
    total = sum(v["weight"] for v in views[:-1])
    shade = sum(v["weight"] * v["grey"] for v in views[:-1]) / np.maximum(total, 0.01)
    empty = total < 0.02
    shade[empty] = shade[
        tuple(
            distance_transform_edt(empty, return_distances=False, return_indices=True)[
                :, empty
            ]
        )
    ]
    data = fit.cloud(G, N, use, shade[use, None], pitch, views)
    fit.fit(f"west-{label}-{held}-hp", steps, setup=data)
