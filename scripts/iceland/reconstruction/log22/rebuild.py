"""Check the north-slope adjustments without overwriting the web application."""

import argparse
import ast
import inspect
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

import cv2
import numpy as np
import rasterio as rio
from scipy.interpolate import RegularGridInterpolator
from scipy.ndimage import median_filter

HERE = Path(__file__).resolve().parent
B = HERE.parent
sys.path.insert(0, str(B))
sys.dont_write_bytecode = True
from municipal import params, shot
from natt import rebuild as r
import north_walk
from geo import ROOT

WEB = ROOT / "web/iceland"

cv2.setNumThreads(1)
q = np.asarray(params["solution"])


def initial_surface():
    # Only remove this increment from the base. Sampling the revised mesh
    # directly would feed the correction back into its own observations.
    grade = north_walk.backslope
    with TemporaryDirectory() as tmp:
        before = Path(tmp) / "before.json"
        binary = Path(tmp) / "grid.bin"
        try:
            north_walk.backslope = lambda e, n: 0.0
            before.write_text(json.dumps(north_walk.generate()))
        finally:
            north_walk.backslope = grade
        subprocess.run(["node", HERE / "surface.cjs", ROOT, before, binary], check=True)
        return np.fromfile(binary, "<f4").reshape(561, 301, 3)


def frame(k):
    f = Path(f"refs/field13/municipal/DJI-0{k}-000.jpg")
    gray = cv2.imread(str(f), 0)
    if gray is None:
        raise FileNotFoundError(f)
    return gray


def ortho(cache, offline):
    # Verify the original BigTIFF header *and* all six selected row spans.
    # No full-file copy and no georeferenced images in the game package.
    layer = json.loads((HERE / "selection.json").read_text())
    src = r.OUT
    cache.mkdir(exist_ok=True, parents=True)
    header = r.SOURCE["header"]["file"]
    if not (cache / header).exists() and (src / header).exists():
        (cache / header).symlink_to((src / header).resolve())
    try:
        r.OUT = cache
        raw, t, crs, _ = r.native(layer, offline)
    finally:
        r.OUT = src
    pixels = np.zeros((4, 950, 650), np.uint8)
    rio.warp.reproject(
        raw,
        pixels,
        src_transform=t,
        src_crs=crs,
        dst_transform=rio.transform.from_origin(0, 50, 0.02, 0.02),
        dst_crs=r.LOCAL,
        src_alpha=4,
        dst_alpha=4,
        resampling=rio.enums.Resampling.bilinear,
    )
    assert np.all(pixels[3] > 240)
    return pixels[:3][::-1].transpose(1, 2, 0)


def remap(k, grid, img):
    uv = (
        shot(q, k, grid.reshape(-1, 3)).reshape(grid.shape[:2] + (2,)).astype("f") - 0.5
    )
    return cv2.remap(img, uv, None, cv2.INTER_LINEAR).astype("f")


def ncc(a, b, s):
    def box(x):
        return cv2.boxFilter(x, -1, (s, s))

    m = box(a)
    n = box(b)
    aa = box(a * a) - m * m
    bb = box(b * b) - n * n
    ab = box(a * b) - m * n
    return ab / np.sqrt((aa + 25) * (bb + 25))


def match(gs):
    G = gs[35:510, 36:272]
    a, b = [frame(k) for k in (806, 809)]
    z = np.arange(-2.6, -0.265, 0.025, dtype="f")
    scores = []
    for dz in z:
        pts = G + np.array([0.0, 0.0, dz])
        x = remap(806, pts, a)
        y = remap(809, pts, b)
        scores.append(0.3 * ncc(x, y, 9) + 0.41 * ncc(x, y, 15) + 0.29 * ncc(x, y, 23))
    scores = np.asarray(scores)
    indices = scores.argmax(0)
    hi = scores.max(0)
    other = scores.copy()
    for k in range(len(z)):
        other[k][np.abs(indices - k) < 6] = -10.0
    margin = hi - other.max(0)
    mask = (hi > 0.56) & (margin > 0.07) & (indices > 2) & (indices < len(z) - 2)
    fit = z[indices]
    bias = np.median(fit[mask])
    print("absolute dh", bias)
    fit -= bias
    g, H, c, Q = G, fit, mask, hi
    height = RegularGridInterpolator((gs[:, 0, 1], gs[0, :, 0]), gs[:, :, 2])
    # The NCC peak in four 15.8 m north strips is at dx {-3,-2,-2,-2},dy {-18,-18,-16,-15} 8cm cells.
    e, n, z = g.transpose(2, 0, 1)
    x = e + 0.165
    y = n - (1.19 + (n - 23) * 0.0077)
    fit = H + z - height((y, x))
    good = c & (np.abs(H - median_filter(H, 5)) < 0.14) & (Q > 0.6)
    return x, y, fit, good


def sample(e, n, t, mask):
    X = np.arange(0, 13, 1.0)
    N = np.arange(48.0, 31.0, -2.0)
    C = X.size
    R = N.size
    q = np.full((R, C), np.nan)
    count = q.copy()
    for i, z in enumerate(N):
        for j, x in enumerate(X):
            pick = (np.abs(e - x) < 0.78) & (np.abs(n - z) < 1.14) & mask
            D = t[pick]
            if len(D) >= 26:
                q[i, j] = np.median(D)
            count[i, j] = len(D)
    return X, N, q, count


def classify(raw):
    r, g, b = np.moveaxis(raw[:, :, ::-1].astype("f"), -1, 0)
    # Threshold by color, not darkness. The pale patches in the optical
    # survey cannot be separated reliably into rock, soil or gravel.
    ok = (b < 58) & (r - g < 23) & (g - b > 46)
    z = cv2.GaussianBlur(ok.astype("f"), (0, 0), 4.5)
    z = cv2.resize(z, (65, 95), interpolation=cv2.INTER_AREA)[5:-5, 5:-5]
    i, j = np.mgrid[: z.shape[0], : z.shape[1]]
    d = np.minimum(
        np.minimum(j + 0.5, z.shape[1] - j - 0.5),
        np.minimum(i + 0.5, z.shape[0] - i - 0.5),
    )
    strength = np.clip((z - 0.31) * 1.66, 0, 1) * np.clip(d / 5.0, 0, 1)
    cover = np.rint(9.0 * strength).astype("u1")
    print(
        "clumps",
        np.sum(cover != 0),
        "full",
        np.sum(cover == 9),
        "mean",
        round(float(cover[cover > 0].mean()), 2),
    )
    return {
        "credit": "Derived cover classes from Náttúrufræðistofnun, 20210817_Kirkjufellsfoss_ortho_isn2016, https://creativecommons.org/licenses/by/4.0/. Stem height and colour are inferred.",
        "e": 1,
        "n": 49,
        "step": 0.2,
        "rows": ["".join(map(str, row)) for row in cover],
    }


def remeasure():
    surface = initial_surface()
    E, N, fit, good = match(surface)
    _, _, matrix, count = sample(E, N, fit - np.median(fit[good]), good)
    cm = np.rint(matrix[::-1] * 100).astype(int)
    src = ast.parse(inspect.getsource(north_walk.backslope))
    knots = next(
        x.value.args[0]
        for x in ast.walk(src)
        if isinstance(x, ast.Assign) and getattr(x.targets[0], "id", None) == "cm"
    )
    assert np.isfinite(matrix).all() and count.min() >= 26
    np.testing.assert_array_equal(cm, ast.literal_eval(knots))
    assert north_walk.generate() == json.loads((WEB / "north-walk.json").read_text())
    print(
        f"{good.sum()} accepted samples, {cm.size} identical knots, min support {count.min():.0f}"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=Path("work/log22"))
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--only", choices=["stereo", "cover"])
    args = parser.parse_args()
    if args.only != "cover":
        remeasure()
    if args.only != "stereo":
        layer = classify(ortho(args.cache, args.offline))
        assert layer == json.loads((WEB / "rise-grass.json").read_text())
        print("Identical cover classes")


if __name__ == "__main__":
    main()
