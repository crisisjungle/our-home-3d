"""Refit the lower Hálsaból turf trace and optionally measure two same-camera captures."""

import argparse
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2
import numpy as np
from compare import label, reference
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
FIT = ("A001", "A013", "A027")
TEST = ("A007", "A018", "A023", "C001", "C004", "C007", "C009")
OLD = np.array(
    [
        [-80.33, 559.84, 0.79],
        [-77.91, 561.75, 1.21],
        [-75.17, 563.19, 1.39],
        [-72.66, 564.98, 1.06],
        [-70.17, 566.79, 1.31],
        [-67.49, 568.34, 1.34],
        [-64.81, 569.86, 1.18],
        [-62.38, 571.69, 1.41],
        [-60.21, 573.97, 1.06],
        [-57.75, 575.83, 0.98],
        [-56.83, 576.3, 0.52],
    ]
)
STATION = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(OLD[:, :2], axis=0), axis=1))]
LINE = PchipInterpolator(STATION, OLD[:, :2])
S = np.arange(-2.5, STATION[-1] + 3.0, 0.25)
OFFSET = np.arange(-6.0, 4.01, 0.1)


def normals(s):
    tangent = LINE.derivative()(s)
    tangent /= np.linalg.norm(tangent, axis=-1)[..., None]
    return tangent, np.stack([tangent[..., 1], -tangent[..., 0]], axis=-1)


def ground(m, s, d):
    xy = LINE(s) + d[..., None] * normals(s)[1]
    z = m.chart(m.h, xy[..., 0], xy[..., 1])
    return np.concatenate((xy, z[..., None]), axis=-1)


def response(m, k, xyz):
    u, v, _ = m.locate(k, xyz)
    image = m.gray(cv2.GaussianBlur(m.picture(k), (0, 0), 0.65))
    base = np.log(11.0 + m.sample(image, u, v))
    local = gaussian_filter1d(np.percentile(base, 69, axis=1), 9)
    contrast = local[:, None] - base
    return np.float32(
        np.clip(contrast, -0.19, 0.66) * (0.46 + 0.54 * m.step(0.09, 0.57, contrast))
    )


def solve(m):
    """Search a regular grid for one displacement shared by the entire trace."""
    axis = OLD[-1, :2] - OLD[0, :2]
    axis /= np.linalg.norm(axis)
    dx, ds = np.meshgrid(np.arange(-4.35, 0.08, 0.05), np.arange(-2.5, 2.55, 0.05))
    xy = dx[..., None] * np.array([axis[1], -axis[0]]) + ds[..., None] * axis
    s = S[(S > 0.2) & (S < STATION[-1] - 0.2)]
    tangent, norm = normals(s)
    v = s + (xy[..., None, :] * tangent).sum(-1)
    u = (xy[..., None, :] * norm).sum(-1)
    ok = (v >= S[0]) & (v <= S[-1]) & (u >= OFFSET[0]) & (u <= OFFSET[-1])
    weights = ok * m.step(0.0, 1.7, np.minimum(s, STATION[-1] - s))
    grid = np.stack([(u - OFFSET[0]) / 0.1, (v - S[0]) / 0.25], -1)
    points = ground(m, *np.meshgrid(S, OFFSET, indexing="ij"))

    def score(k):
        val = response(m, k, points)

        def sample(distance):
            shifted = grid + [10.0 * distance, 0.0]
            flat = np.float32(shifted.reshape(-1, len(s), 2))
            return cv2.remap(val, flat, None, cv2.INTER_LINEAR).reshape(u.shape)

        core = 0.57 * sample(0.0) + 0.215 * (sample(0.28) + sample(-0.28))
        sides = 0.29 * (sample(1.97) + sample(-1.97)) + 0.21 * (
            sample(1.46) + sample(-1.46)
        )
        strength = ((core - 0.46 * sides) * weights).sum(-1) / np.maximum(
            0.5, weights.sum(-1)
        )
        return strength - 0.09 * (1.0 - ok.mean(-1))

    # Discourage arbitrary sliding along a poorly resolved endpoint.
    score_map = (
        np.mean([score(k) for k in FIT], axis=0) - 0.0064 * ds**2 - 0.00096 * dx**2
    )
    move = xy[np.unravel_index(score_map.argmax(), score_map.shape)]
    snapped = np.round(move * 5.0) / 5.0
    print("fit E,N", move.round(4), "20 cm lattice", snapped)
    return snapped


def width(m, k, images):
    # Half-depth of the mean transverse profile, in plan, relative to the
    # visible grass. Avoid C's shallow look angle, where one flank can be hidden.
    if k[0] != "A":
        return {}
    s, d = np.meshgrid(
        np.arange(1.0, STATION[-1] - 1.0, 0.15),
        np.arange(-7.0, 3.51, 0.05),
        indexing="ij",
    )
    mat = m.matrix(m.camera(k), 1920, 1080)
    xyz = ground(m, s, d)
    x, y, z = (xyz @ mat[:, :3].T + mat[:, 3]).transpose(2, 0, 1)
    cuts = np.stack([m.sample(image, x / z - 0.5, y / z - 0.5) for image in images])
    avg = gaussian_filter1d(cuts.mean(1), 3.8, axis=1)
    out = []
    for section in avg:
        mid = 22 + np.argmin(section[22:186])
        level = 0.5 * (np.percentile(section, 78) + section[mid])
        left = np.flatnonzero(section[:mid] > level)
        right = np.flatnonzero(section[mid:] > level)
        if len(left) == 0 or len(right) == 0:
            out.append(None)
        else:
            out.append(round(0.05 * (mid + int(right[0]) - int(left[-1])), 2))
    return {"apparentWidth": out}


def profile(m, xyz, across, k, folders):
    mat = m.matrix(m.camera(k), 1920, 1080)
    x, y, z = (xyz @ mat[:, :3].T + mat[:, 3]).transpose(2, 0, 1)
    u, v = x / z - 0.5, y / z - 0.5
    points = np.stack([u, v], axis=-1)
    edge = np.concatenate(
        [points[:, 0], points[-1, 1:], points[-2::-1, -1], points[0, -2:0:-1]]
    )
    mask = np.zeros((1080, 1920), np.uint8)
    cv2.fillPoly(mask, [np.int32(np.rint(edge * 16))], 255, shift=4)
    keep = cv2.erode(mask, np.ones((3, 3), np.uint8)) > 0
    images = [reference(m, k)] + [
        cv2.imread(str(path / (m.key(k) + ".jpg"))) for path in folders
    ]
    if any(a is None or a.shape != (1080, 1920, 3) for a in images):
        raise ValueError(k)
    ys = [m.gray(a) for a in images]
    vals = np.stack([img[keep] for img in ys])
    sampled = np.stack([m.sample(img, u, v) for img in ys])
    line = gaussian_filter1d(sampled.mean(1), 3.6, axis=1)
    trough = across[0, np.argmin(line, axis=1)]
    metrics = {
        "mae": abs(vals[1:] - vals[0]).mean(1),
        "correlation": np.corrcoef(vals)[0, 1:],
        "trough": trough,
        "positionError": abs(trough[1:] - trough[0]),
    }
    return {
        "pixels": int(keep.sum()),
        **width(m, k, ys),
        **{
            key: value.astype(float).round(5).tolist() for key, value in metrics.items()
        },
    }


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--flight-a", type=Path)
    parser.add_argument("--root", type=Path, default=HERE.parents[3])
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--measure", nargs=2, type=Path, metavar=("BEFORE", "AFTER"))
    args = parser.parse_args()
    cache = args.cache.resolve()
    root = args.root.resolve()
    out = args.destination.resolve()
    if root == out or root in out.parents:
        raise SystemExit("Choose a scratch directory outside the source tree")
    out.mkdir(exist_ok=True, parents=True)
    block = cache / "work/bench32"
    records = json.loads((HERE / "sources.json").read_bytes())
    keys = FIT + TEST
    cameras = json.loads((block / "p2-cameras.json").read_bytes())
    views = {label(k): cameras[label(k)] for k in keys}
    (out / "bank-views.json").write_text(json.dumps(views, indent=1) + "\n")
    (out / "bank-names.txt").write_text(",".join(views))
    folders = [p.resolve() for p in args.measure or []]
    for folder in folders:
        meta = json.loads((folder / "survey.json").read_bytes())
        if meta["errors"] or (meta["w"], meta["h"]) != (1920, 1080):
            raise ValueError(folder)
        for key, (pose, _, sky) in views.items():
            report = meta["info"][key]
            if report["start"] != pose or report["sky"] != sky:
                raise ValueError(f"Unexpected pose {key} in {folder}")
    for k in "AC" if folders else "A":
        q = records[k]
        src = cache / q["source"]
        if k == "A" and args.flight_a:
            src = args.flight_a.resolve()
        with src.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != q["sha256"]:
                raise ValueError(f"Unexpected original {src}")
        q["source"] = str(src)
    with TemporaryDirectory(dir=out, prefix="bank-") as scratch:
        subprocess.run(
            ["node", HERE / "surface.cjs", scratch],
            env={**os.environ, "R": str(root)},
            check=True,
        )
        sys.path.insert(0, str(root / "scripts/iceland/reconstruction"))
        os.environ["DEPTH_SO"] = str(Path(scratch) / "depth.so")
        os.environ["FARM_BLOCK"] = str(block)
        before = Path.cwd()
        try:
            os.chdir(scratch)
            Path("sources.json").write_text(json.dumps(records))
            import pasture33 as m

            move = solve(m)
            if args.check:
                target = OLD.copy()
                target[:, :2] += move
                np.testing.assert_allclose(
                    np.asarray(m.cfg["bands"][0]), target, rtol=0, atol=0.001
                )
            if folders:
                s, d = np.meshgrid(
                    np.arange(1.0, STATION[-1] - 0.9, 0.25),
                    np.arange(-6.0, 3.101, 0.1),
                    indexing="ij",
                )
                pts = ground(m, s, d)
                metrics = {k: profile(m, pts, d, k, folders) for k in keys}
                (out / "bank-metrics.json").write_text(
                    json.dumps(metrics, indent=2) + "\n"
                )
                for group in (FIT, TEST, keys):
                    for f in ("mae", "correlation", "positionError"):
                        print(
                            len(group),
                            f,
                            np.mean([metrics[k][f] for k in group], axis=0).round(4),
                        )
        finally:
            os.chdir(before)


if __name__ == "__main__":
    run()
