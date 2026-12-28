"""Recheck the isolated split boulder and flat slabs in the upper pool.

Run from the reconstruction cache after tooth_registration.py and
filippo_local.py. Uses local poses only. Each mark is a sparse manual
measurement. Work in a common 889 x 638 detail view of the source image
with its original radial distortion, not a perspective-corrected crop.
Filippo denotes frame 30 reduced to 600 x 800 for measurements only.

The fitted points, traces of the dry NATT perimeter, visible ridges and
a hidden return informed the hand-fit ENU surface in foreground.js. The
selected crown vertices are an approximation, not a direct stereo depth
map. A weakly constrained image offset per view absorbs residual local
registration errors at pool level. Cross checks refit after dropping
one view. The poses and final mesh already saw these views, so the
reported spread is a sensitivity check and not absolute survey accuracy.

Source identifiers in THIRD-PARTY.txt. Tone probes from Lee Vilenski,
Grundarfjörður waterfall, Iceland.jpg, Wikimedia Commons, CC BY-SA 4.0.
"""

import argparse
import base64
import json
from pathlib import Path

import cv2
import numpy as np
from alcove_match import check
from geo import ROOT
from jets_camera import screen
from scipy.interpolate import LinearNDInterpolator
from scipy.optimize import least_squares
from tooth_registration import calibrated
from tooth_views import IMAGES, lens

VIEWS = ("Filippo", 32, 76, 99, 36, 24)
CENTER = np.array([5.4, 2.41, 11.56])


def cameras():
    views = calibrated().copy()
    views["Filippo"] = np.array(
        json.loads(Path("work/upper17/local.json").read_text())["projection"]
    )
    return views


def project(m, k, pts):
    uv = screen(m[k], np.asarray(pts).reshape(-1, 3))
    return uv if k == "Filippo" else lens(k, uv)


def framing(m, k):
    center, below = project(m, k, [CENTER, CENTER - [0, 0, 1]])
    pitch = 8.54 * np.linalg.norm(below - center) / 889.0
    return center - pitch * np.array([889.0, 638.0]) * 0.5, pitch


def chip(m, k, points):
    origin, pitch = framing(m, k)
    return (project(m, k, points) - origin) / pitch


# Tip, high shoulder, wet side, two peaks, crack, front slab and split stones.
MARKS = {
    "tip": [(568, 195), (669, 238), (612, 208), (622, 222), (630, 183)],
    "crest": [(532, 178), (624, 211), (570, 191), (578, 202), (592, 164)],
    "edge": [(574, 233), (650, 279), (611, 244), (615, 263), (614, 223)],
    "notch": [(470, 189), (564, 194)],
    "left": [(417, 178), (509, 183)],
    "fissure": [(512, 220), (575, 239), (544, 220)],
    "end": [(544, 232), (611, 253), (572, 239)],
    "slab": [(738, 471), (563, 447), None, (624, 421), (594, 387), (726, 378)],
    "base": [(493, 426), (400, 378), (442, 394), (402, 377), (389, 349), (479, 351)],
    "baseL": [(394, 435), (306, 357), (341, 397), (319, 383), (295, 361), (388, 350)],
    "chip": [(417, 356), (425, 345), (424, 354), (414, 343), (419, 316), (424, 342)],
    "chipL": [(356, 310), (372, 273), (369, 294), (358, 286), (354, 258), (355, 293)],
}


PRINT = np.array(
    [
        [4.54, 3.78, 11.72],
        [4.61, 4.34, 11.94],
        [4.77, 4.69, 12.02],
        [5.04, 4.82, 12.075],
        [5.62, 4.69, 12.01],
        [6.11, 4.56, 12.10],
        [6.536, 4.54, 11.965],
        [6.592, 4.14, 11.708],
        [6.574, 3.69, 11.547],
        [6.246, 3.32, 11.41],
        [5.82, 3.23, 11.51],
        [5.165, 3.31, 11.68],
        [4.74, 3.52, 11.716],
        [4.807, 3.95, 12.18],
        [5.06, 4.04, 12.35],
        [5.401, 4.10, 12.29],
        [5.60, 4.08, 12.19],
        [5.925, 4.17, 12.224],
        [6.194, 4.345, 12.19],
        [6.018, 3.76, 12.076],
        [6.294, 3.899, 11.88],
        [6.45, 3.97, 11.831],
        [6.18, 3.449, 11.598],
        [5.59, 3.547, 11.789],
        [5.427, 3.80, 12.10],
        [4.99, 3.59, 11.975],
    ]
)


def readings():
    q = np.full((len(VIEWS), len(MARKS), 2), np.nan)
    for j, obs in enumerate(MARKS.values()):
        for i, p in enumerate(obs):
            if p is not None:
                q[i, j] = p
    return q


def fit(m, omit=None, correct=True):
    obs = readings()
    ks = np.array([k != omit for k in VIEWS])
    # Do not infer a point from one ray when dropping the other camera.
    ix = np.sum(np.isfinite(obs[ks, :, 0]), axis=0) >= 2
    valid = ks[:, None] & np.isfinite(obs[:, ix, 0])
    n = ix.sum()
    q = obs[:, ix]
    sigma = np.array(
        [[5.0, 4.0], [10.0, 13.0], [4.0, 4.0], [7.0, 7.0], [21.0, 35.0], [5.0, 5.0]]
    )

    def decode(v):
        offsets = v[3 * n :].reshape(len(VIEWS), 2) if correct else np.zeros_like(sigma)
        return v[: 3 * n].reshape(n, 3), offsets

    def residual(v):
        x, d = decode(v)
        return np.stack([chip(m, k, x) for k in VIEWS]) - q - d[:, None, :]

    def cost(v):
        points = residual(v)[valid].ravel()
        if not correct:
            return points
        return np.r_[points, (3.4 * decode(v)[1] / sigma).ravel()]

    initial = np.tile([5.6, 3.85, 11.9], n)
    if correct:
        initial = np.r_[initial, np.zeros(len(VIEWS) * 2)]
    # Keep trial steps in this neighbourhood so that the inverse radial
    # model is never extrapolated outside the supported image.
    lower = np.tile([2.0, -2.0, 10.0], n)
    upper = np.tile([10.0, 7.0, 14.0], n)
    if correct:
        lower = np.r_[lower, -np.full(len(VIEWS) * 2, 90.0)]
        upper = np.r_[upper, np.full(len(VIEWS) * 2, 90.0)]
    sol = least_squares(
        cost,
        initial,
        loss="soft_l1",
        f_scale=4.0,
        bounds=(lower, upper),
        x_scale="jac",
        max_nfev=90,
    )
    if not sol.success:
        raise RuntimeError(sol.message)
    xyz = np.full((len(ix), 3), np.nan)
    xyz[ix], d = decode(sol.x)
    e = np.full_like(obs, np.nan)
    e[:, ix] = residual(sol.x)
    return xyz, d, e


def probes(m):
    # Fixed reconstruction before the 25 mm final rounding of the right tip.
    # Erode a dry mask inside the rock outline before reading luminance.
    border = np.array(
        [
            [448, 273],
            [458, 226],
            [474, 201],
            [505, 187],
            [536, 193],
            [546, 190],
            [558, 192],
            [570, 202],
            [602, 207],
            [622, 212],
            [661, 235],
            [664, 246],
            [647, 284],
            [627, 304],
            [562, 301],
            [527, 291],
            [492, 274],
        ],
        np.float32,
    )
    h, w = 31, 45
    n, e = np.indices((h, w)) * 0.048
    n += 3.262
    e += 4.505
    z = LinearNDInterpolator(PRINT[:, :2], PRINT[:, 2])(e, n)
    p = np.stack([e, n, z], -1).reshape(-1, 3)
    xy = chip(m, 32, p) - [-11.4, 7.5]
    origin, pitch = framing(m, 32)
    native = origin + xy * pitch
    valid = np.array(
        [
            np.isfinite(x).all() and cv2.pointPolygonTest(border, tuple(x), True) > 3.2
            for x in xy
        ]
    )
    a = cv2.imread(str(check(*IMAGES[32])))
    gray = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
    samples = cv2.remap(
        gray, (native.astype("f") - 0.5).reshape(h, w, 2), None, cv2.INTER_LINEAR
    ).ravel()
    values = np.where(valid, np.clip(samples, 20, 231), 100).astype("u1")
    return base64.b64encode(values).decode(), int(valid.sum())


def measure(m):
    xyz, d, err = fit(m)
    fixed = fit(m, correct=False)[0]
    checks = [fit(m, omit=k) for k in VIEWS]
    leave = np.stack([a[0] for a in checks])

    def stats(v):
        q = np.linalg.norm(v, axis=-1)
        ok = q[np.isfinite(q)]
        return {"n": len(ok), "q50_q90": np.percentile(ok, [50, 90]).round(4).tolist()}

    result = {
        "frame": [889, 638],
        "observations": stats(err),
        "views": {},
        "landmarks": {},
    }
    for i, k in enumerate(VIEWS):
        refit = checks[i][2][i]
        scale = framing(m, k)[1]
        result["views"][str(k)] = {
            "pixel_space": "600x800" if k == "Filippo" else "native",
            "local_offset": (d[i] * scale).round(4).tolist(),
            "joint": stats(err[i] * scale),
            "omitted_transfer_no_offset": stats(refit * scale),
        }
    for i, label in enumerate(MARKS):
        subset = leave[:, i]
        spread = np.nanmax(subset, axis=0) - np.nanmin(subset, axis=0)
        result["landmarks"][label] = {
            "fit_enu_m": xyz[i].round(5).tolist(),
            "fixed_enu_m": fixed[i].round(5).tolist(),
            "valid_refits": int(np.isfinite(subset[:, 0]).sum()),
            "range_enu_m": spread.round(5).tolist(),
        }
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mesh", type=Path, default=ROOT / "web/iceland/foreground.js")
    parser.add_argument("--print-tones", action="store_true")
    args = parser.parse_args()
    m = cameras()
    signature, used = probes(m)
    if args.print_tones:
        print(signature)
    else:
        if signature not in args.mesh.read_text():
            raise ValueError("Mineral probes differ from foreground.js")
        result = measure(m)
        result["dry_luma_probes"] = used
        print(json.dumps(result, indent=2, allow_nan=False))
