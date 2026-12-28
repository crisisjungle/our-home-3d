"""Fit first-order view dependence on the new bank splats.

DC colour, axis scales, centres and alpha are initialized by the 3DGS
solver. Freeze its geometry, and optimize a low-order directional
brightness term jointly with a small correction to each DC colour. The
real SH degree-1 basis is proportional to normalized x, y and z; the
constant is included in the fitted coefficients. Use a single, common
luminance change, limiting hue shifts due to white balance differences.
Never include the last sensor (#24) in a gradient. This optional second
fit uses the same masks and the same visibility as the DC reconstruction.
"""

import base64
import json
import zlib

import numpy as np
from bank_field import normalize, write_field
from banks import smooth
from depth import centre
from facet_splats import MODEL, init
from facet_views import DIR
from fit import score, solve


def train(density=6, steps=180):
    cfg = init(density)
    views = cfg[4]
    s = np.load(MODEL / "layer.npz")["splats"]
    if len(cfg[0]) != len(s):
        raise ValueError("Density mismatch")
    rgb = s[:, 3:6].copy()
    tone = rgb @ np.array([0.23, 0.66, 0.11], "f")
    response = np.clip(0.72 * tone + 0.039, 0.048, 0.41)
    c = np.zeros((len(s), 6), "f")
    m = np.zeros_like(c)
    v = np.zeros_like(c)
    basis = []
    for view in views:
        direction = normalize(centre(view["M"]) - s[:, :3])
        basis.append(direction.astype("f") * response[:, None])
    rng = np.random.default_rng(992)
    rate = np.array([0.0052, 0.0052, 0.0052, 0.051, 0.051, 0.034], "f")
    prior = np.array([0.23, 0.23, 0.23, 0.0049, 0.0049, 0.009], "f")
    grad = np.empty_like(c)
    original = [score(s, x, None) for x in views]

    def apply(j):
        s[:, 3:6] = np.clip(
            rgb + c[:, :3] + np.sum(c[:, 3:] * basis[j], 1, keepdims=True), 0.006, 0.99
        )

    size = len(views) - 1
    for it in range(steps):
        if it % size == 0:
            order = rng.permutation(size)
        j = order[it % size]
        apply(j)
        _, g = solve(s, views[j], True)
        grad[:, :3] = g[:, 3:6]
        grad[:, 3:] = np.sum(grad[:, :3], axis=1, keepdims=True) * basis[j]
        grad += prior * c
        m *= 0.9
        m += 0.1 * grad
        v *= 0.99
        v += 0.01 * grad**2
        r = (
            rate
            * (0.09 + 0.91 * (1.0 - it / steps) ** 1.43)
            * np.sqrt(1.0 - 0.99 ** (it + 1))
            / (1.0 - 0.9 ** (it + 1))
        )
        c -= r * m / (np.sqrt(v) + 1.0e-7)
        np.clip(c[:, :3], -0.097, 0.097, out=c[:, :3])
        np.clip(c[:, 3:], -0.745, 0.745, out=c[:, 3:])
        if it % 30 == 29:
            print("angular", it + 1, flush=True)
    result = []
    for i, old in enumerate(original):
        apply(i)
        obj = score(s, views[i], MODEL / "view.png" if i == size else None)
        print(
            old["photo"],
            old["psnr"],
            obj["psnr"],
            old.get("detailCorrelation"),
            obj.get("detailCorrelation"),
        )
        result.append({"key": old["photo"], "dc": old, "fitted": obj})
    if not np.all(np.isfinite(c)):
        raise ValueError("unbounded directional coefficients")
    (DIR / "angle.json").write_text(json.dumps(result, indent=1) + "\n")
    np.save(DIR / "angle.npy", c)


def save():
    s = np.load(MODEL / "layer.npz")["splats"]
    v = np.load(DIR / "sample.npz")
    c = np.load(DIR / "angle.npy")
    if len(c) != len(s):
        raise ValueError("Expected matching splat counts")
    base = json.loads((DIR / "elbow-field.json").read_text())
    sigma = np.clip(
        (s[:, 3:6] @ np.array([0.23, 0.66, 0.11], "f")) * 0.72 + 0.039, 0.048, 0.41
    )
    s[:, 3:6] = np.clip(s[:, 3:6] + c[:, :3], 0.006, 0.99)
    normal = v["n"]
    trust = v["visibility"]
    keep = np.isfinite(s).all(1) & (trust > 1.038)
    n, h = s[:, 1], s[:, 2]
    alpha = s[:, 6] * smooth(-17.9, -17.06, n) * smooth(-11.75, -12.41, n)
    alpha *= (
        smooth(13.71, 14.22, h) * smooth(20.54, 19.94, h) * smooth(0.86, 1.81, trust)
    )
    dest = DIR / "angular.json"
    write_field(s, normal, alpha, keep, [0.0, -22.0, 10.0], base["credit"], dest)
    pack = json.loads(dest.read_text())
    selected = keep & (alpha > 0.059)
    if selected.sum() != pack["count"]:
        raise ValueError("Wrong packing order")
    data = np.rint(c[:, 3:] * sigma[:, None] * 384).clip(-127, 127).astype("i1")
    raw = data[selected].T.copy().tobytes()
    pack["luma1"] = base64.b64encode(zlib.compress(raw, 9)).decode()
    dest.write_text(json.dumps(pack, separators=(",", ":")) + "\n")
    print("combined", dest.stat().st_size)


if __name__ == "__main__":
    import sys

    if "pack" not in sys.argv:
        train()
    save()
