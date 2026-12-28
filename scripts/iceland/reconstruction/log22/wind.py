"""Verify the projected tree line and the relative tone on both drives.

Run from the local reconstruction cache. This reuses the checked flight
frames and eaves corrections of drive-verge.py. No pixels leave the cache.
"""

import argparse
import contextlib
import io
import json
import runpy
import sys
import warnings
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates

HERE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("tables", type=Path, help="directory with drive.bin and map.bin")
parser.add_argument("renders", nargs="+", type=Path, help="survey still directories")
opts = parser.parse_args()
sys.argv = [str(HERE / "drive-verge.py"), str(opts.tables), "--municipal"]
with contextlib.redirect_stdout(io.StringIO()):
    survey = runpy.run_path(sys.argv[0])
views = json.loads((HERE / "wind-views.json").read_text())
height = np.fromfile(opts.tables / "map.bin", "<f4").reshape(841, 721, 4)[:, :, 1]
routes = {
    "west": [[-99.0, 583], [-126.1, 649.5], [-138.4, 674.7]],
    "hill": [
        [-98.6, 581.4],
        [-98.6, 595],
        [-98.17, 601],
        [-97.43, 607.5],
        [-96.27, 613.3],
        [-94.59, 620.2],
        [-93.6, 629.2],
    ],
    "spur": [
        [-93.6, 629.2],
        [-89.7, 629.55],
        [-85.72, 630.46],
        [-81.86, 631.03],
        [-78.3, 631.88],
        [-73.8, 633.91],
    ],
}


def plane(e, n, h=0.0):
    e, n, h = np.broadcast_arrays(e, n, h)
    surface = map_coordinates(
        height, [(n.ravel() - 560) * 4, (e.ravel() + 184) * 4], order=1, mode="nearest"
    ).reshape(n.shape)
    return np.stack([e, n, surface + h, np.ones_like(e)], axis=-1)


def path(name):
    line = np.array(routes[name])
    dist = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
    u = (
        np.arange(3.6, dist[-1] - 2.9, 0.17)
        if name == "spur"
        else np.arange(6.0, dist[-1] - 5.0, 0.21)
    )
    e, n = [np.interp(u, dist, line[:, i]) for i in range(2)]
    angle = np.arctan2(np.gradient(n), np.gradient(e))
    d = np.arange(-8, 8.001, 0.165)
    return plane(
        e[:, None] - np.sin(angle[:, None]) * d, n[:, None] + np.cos(angle[:, None]) * d
    ), d


samples = [path(name) for name in routes]
x = np.arange(-138.0, -64.0, 0.2)
y = np.interp(x, [-137, -101, -84, -65], [685, 692, 703, 701])[None, :]
z = np.arange(-5.0, 12.0, 0.2)
crown = plane(x[None, :], y, z[:, None])
near = plane(x[None, :], y + np.arange(-23, -13)[:, None])
far = plane(x[None, :], y + np.arange(19, 29)[:, None])


def measure(key, folder):
    if folder is None:
        mat = survey["mats"][key]
        image = survey["images"][key]
    else:
        camera = "belt" + key + ("Day" if key.startswith("farm") else "Fall")
        a = views[camera][0]
        image = cv2.imread(str(folder / (camera + ".jpg")))
        if image is None or image.shape[:2] != (632, 1264):
            raise ValueError(camera + " requires a 1264 by 632 survey still.")
        mat = survey["lens"](a, 1264, 632)
        if len(a) == 10:
            mat[:2] += np.array([[a[8] * 1264], [a[9] * 632]]) * mat[2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY).astype(float)

    def tone(points):
        q = survey["project"](mat, points)
        return map_coordinates(
            gray, [q[..., 1], q[..., 0]], order=1, mode="constant", cval=np.nan
        )

    base = gaussian_filter1d(
        np.nanpercentile(np.r_[tone(near), tone(far)], 64, axis=0), 5
    )
    contrast = tone(crown) / base[None, :]
    mask = contrast < 0.681
    density = mask.sum(axis=0) * 0.2
    dark = np.nanpercentile(contrast, 20, axis=0)
    top = np.max(np.where(mask, z[:, None], -3.0), axis=0)
    groups = np.arange(len(x)) // 40
    forest = np.array(
        [
            [np.nanmedian(vec[groups == i]) for vec in (density, dark, top)]
            for i in range(1, 8)
        ]
    )
    road = []
    for pts, d in samples:
        q = survey["project"](mat, pts)
        patch = cv2.remap(
            image.astype(float),
            q.astype("f"),
            None,
            cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
            borderValue=(np.nan,) * 3,
        )
        edge = np.nanmedian(patch[:, (abs(d) > 4.0) & (abs(d) < 7.7)], axis=(0, 1))
        lane = np.nanmedian(patch[:, abs(d) < 1.19], axis=(0, 1))
        road.append(lane.mean() / edge.mean())
    return forest, road


sets = {
    "fit": ["arc01", "arc07", "row13", "row23", "low09"],
    "check": ["row27", "arc18", "low01"],
    "winter": ["farm806", "farm809"],
}
for group, keys in sets.items():
    print(group)
    for folder in [None] + opts.renders:
        # A few foreshortened strips lie outside a crop. Ignore just the
        # empty slices. The final aggregate must be finite.
        with warnings.catch_warnings():
            warnings.filterwarnings(
                "ignore", "All-NaN slice encountered", RuntimeWarning
            )
            rows = [measure(k, folder) for k in keys]
        forest = np.nanmedian([r[0] for r in rows], axis=0)
        roads = np.nanmedian([r[1] for r in rows], axis=0)
        assert np.isfinite(forest).all() and np.isfinite(roads).all()
        if folder is None:
            target = forest
        print(
            str(folder or "reference"),
            "forest MAE",
            np.abs(forest - target).mean(0).round(3),
            "road ratio",
            roads.round(3),
        )
