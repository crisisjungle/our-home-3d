"""Local registration of the mossy shoulder visible in the 2021 ortho.

The irregular eastern rim is fitted to the last measured cross section.
The spring water level is not estimated from a single image. The top is
a shallow dome with a dry colour mask and a wet film at runtime.
"""

import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from geo import ROOT
from orthomosaic import resample
from scipy.optimize import least_squares

HERE = Path(__file__).parent
RIM = json.loads((HERE / "moss-rim.json").read_text())
TRACES = json.loads((HERE / "tooth-profile.json").read_text())
OUT = Path("work/moss20")


def fit():
    east = np.asarray(RIM["right"])
    _, lo, hi, *depth = TRACES["stations"][-1]
    n = np.linspace(lo, hi, len(depth))
    (x, y), pitch = RIM["top"]

    def residual(q):
        v = (y - n - q[1]) / pitch - 0.5
        e = (np.interp(v, east[:, 1], east[:, 0]) + 0.5) * pitch + x
        return np.r_[
            depth + q[0] - e, 3 * pitch * (v.max() - 291), 3 * pitch * (v.min() - 176)
        ]

    r = least_squares(residual, [1.8, 0.21], loss="soft_l1", f_scale=0.11)
    return r.x, residual(r.x)[:-2]


def paint(atlas):
    OUT.mkdir(parents=True, exist_ok=True)
    q, residual = fit()
    (x, y), pitch = RIM["top"]
    outline = np.vstack([RIM["right"], RIM["left"][::-1]])
    mask = np.zeros((450, 478), "u1")
    cv2.fillPoly(mask, [outline], 1)
    dist = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
    src = resample(mask.shape, ["upper"], x, y, pitch)
    rgb = src[:, :, :3].astype("f") / 255.0
    a = np.clip((dist - 0.42) / 3.3, 0, 1) * (src[:, :, 3] > 245)
    a *= np.clip((rgb[:, :, 1] - rgb[:, :, 2]) * 14.0, 0.0, 1.0)
    blur = cv2.GaussianBlur(rgb, (0, 0), 1.26)
    rgb = np.maximum(0.026, rgb + 0.31 * (rgb - blur)) * [0.854, 1.03, 1.025]
    pad = cv2.GaussianBlur((a[:, :, None] * rgb).astype("f"), (0, 0), 2.5)
    pad /= np.maximum(0.001, cv2.GaussianBlur(a, (0, 0), 2.5))[:, :, None]
    rgb = np.where((a > 0.04)[:, :, None], rgb, pad)
    panel = np.uint8(np.rint(255 * np.clip(np.dstack([rgb[:, :, ::-1], a]), 0, 1)))
    atlas[:, 1894:2324] = panel[22:376, :430]
    west = np.asarray(RIM["left"])
    samples = np.arange(-9.84, -7.19, 0.05)
    east = np.interp((y - q[1] - samples) / pitch - 0.5, west[:, 1], west[:, 0])
    rim = np.round((east + 0.5) * pitch + x - q[0], 3)
    doc = {
        "credit": "Survey of Kirkjufellsfoss 2021-08-17, Náttúrufræðistofnun CC BY 4.0, local control see tooth-profile.json. Dry west contour estimated from mosaic.",
        "n": float(samples[0]),
        "dn": 0.05,
        "west": rim.tolist(),
    }
    (ROOT / "web/iceland/moss-rim.json").write_text(
        json.dumps(doc, separators=(",", ":")) + "\n"
    )
    stats = {
        "translation": q.tolist(),
        "origin": [x - q[0], y - q[1] - 22 * pitch],
        "east_abs_med_m": float(np.median(abs(residual))),
        "east_samples": len(residual),
    }
    (OUT / "survey.json").write_text(json.dumps(stats, indent=1) + "\n")
    cv2.imwrite(str(OUT / "survey.png"), panel)
    print(stats)
    return atlas


@lru_cache(maxsize=1)
def cushion_scan():
    """Read the ambientCG close scan once, including its height residual.

    AmbientCG Moss001, CC0. No colours or positions transferred from
    this other site. The 45 cm scan supplies sub-texel contrast and slopes
    on the live surface. Roll off the brown sticks and extreme highlights.
    """
    from hashlib import sha256
    from io import BytesIO
    from zipfile import ZipFile

    raw = Path("refs/ground20/Moss001_1K-JPG.zip").read_bytes()
    assert sha256(raw).hexdigest() == (
        "9caff8a76c050c551fa45bfba6794fbb9e9182194cc4440a8258badda750ce40"
    )
    with ZipFile(BytesIO(raw)) as z:

        def read(name):
            a = z.read(f"Moss001_1K-JPG_{name}.jpg")
            src = cv2.imdecode(np.frombuffer(a, "u1"), 1)
            return (
                cv2.resize(src, (672, 672), interpolation=cv2.INTER_AREA).astype("f")
                / 255
            )

        b, g, r = cv2.split(read("Color"))
        _, y, x = cv2.split(read("NormalGL"))
        ao = read("AmbientOcclusion")[:, :, 0]
        height = read("Displacement")[:, :, 0]
        green = np.clip(3.6 * (g - r + 0.2), 0.32, 1.0)
        value = 0.53 * g + 0.17 * ao + 0.23 * height + 0.07 * (0.61 * b + 0.39 * r)
        low = cv2.GaussianBlur(np.pad(value, 70, mode="wrap"), (0, 0), 14.0)[
            70:-70, 70:-70
        ]
        detail = (
            0.5 + (value - low) * (0.97 + 0.72 * green) + 0.43 * (low - value.mean())
        )
        tile = np.dstack([detail, y, x, np.ones_like(g)])
        tile = np.uint8(np.rint(np.clip(tile, 0.0, 1.0) * 255.0))
    # Only the broad clumps deform the surface. Fine structure stays
    # in the two normal channels. Remove the mean so the silhouette
    # does not extend past the dry plate on the lip.
    a = cv2.GaussianBlur(np.pad(height, 74, mode="wrap"), (0, 0), 17)[74:-74, 74:-74]
    return tile, np.clip((a - a.mean()) / max(a.std(), 0.01), -2.3, 2.3)


def cushions(atlas):
    tile, _ = cushion_scan()
    pad = np.pad(tile, ((18, 18), (18, 18), (0, 0)), mode="wrap")
    assert atlas.shape == (708, 2360, 4)
    return np.hstack([atlas, pad])


def tufts(p):
    """Small-scale radial relief, with dimensions estimated from the rim."""
    _, broad = cushion_scan()
    x, y, z = p.T
    uv = np.stack([0.57 * x - y, z - 0.43 * x], -1)
    sample = np.mod(uv * 0.69, 1) * 672.0
    sample[:, 1] = 672.0 - sample[:, 1]
    h = cv2.remap(
        broad,
        sample.astype("f")[:, None, :],
        None,
        cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_WRAP,
    )
    return h[:, 0]
