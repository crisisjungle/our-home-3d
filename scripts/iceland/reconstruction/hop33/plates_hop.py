"""Sample the 1975 pair in the native, uncropped frames."""

import json
import os
import warnings
from pathlib import Path

import numpy as np
import rasterio
import scipy.ndimage as ndi
from rasterio.windows import Window

base = Path(os.environ["B"])
photos = Path(os.environ["K"]) / "refs/field13/originals"


def plates(e, n):
    shots = json.loads((base / "north17/cameras.json").read_bytes())
    sample = np.stack([e, n, np.full_like(e, 1.4), np.ones_like(e)], axis=-1)
    signals = []
    for key in ["7725", "7726"]:
        view = shots[key]
        p = np.array(view["native_projection"])
        q = sample @ p.T
        x, y = np.moveaxis(q[..., :2] / q[..., 2:], -1, 0)
        i = int(x.min()) - 3
        j = int(y.min()) - 3
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", rasterio.errors.NotGeoreferencedWarning)
            with rasterio.open(photos / (key + ".tif")) as data:
                w = Window(
                    i, j, int(np.ceil(x.max())) - i + 3, int(np.ceil(y.max())) - j + 3
                )
                img = np.float32(data.read(1, window=w))
        signal = ndi.map_coordinates(img, [y - j, x - i], order=1)
        signals.append(signal)
    return np.stack(signals)
