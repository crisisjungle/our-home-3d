"""Check the decoded scene geometry and all three water stages.
No photographs or pre-generated measurement products are needed.
"""

import json
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from landing19.check import planes
from scipy.ndimage import distance_transform_edt

from scarp import BASE, HERE, cast, read_scene


def edges(f):
    v, i = np.unique(f.reshape(-1, 3), axis=0, return_inverse=True)
    i = i.reshape(-1, 3)
    q = np.sort(np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]), axis=1)
    b, c = np.unique(q, axis=0, return_counts=True)
    return v[b[c == 1]], c


def pitch(f, p, e0=5.25, t0=6.4, slope=1.9, offset=11.0, dx=0.068, dt=0.088, nx=315, ny=384):
    q = f.reshape(-1, 3)
    y = (q[:, 1] + slope * (q[:, 2] - offset) - t0) / dt
    x = (q[:, 0] - e0) / dx
    h = np.full((ny, nx), -500.0, "f")
    h[np.rint(y).astype("i"), np.rint(x).astype("i")] = q[:, 2]
    a, b, z = p.T
    u = (a - e0) / dx
    v = (b + slope * (z - offset) - t0) / dt
    i = np.clip(np.floor(u).astype("i"), 0, nx - 2)
    j = np.clip(np.floor(v).astype("i"), 0, ny - 2)
    u -= i
    v -= j
    valid = (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)
    s = np.where(
        u + v <= 1.0,
        h[j, i] * (1.0 - u - v) + h[j, i + 1] * u + h[j + 1, i] * v,
        h[j + 1, i + 1] * (u + v - 1) + h[j, i + 1] * (1.0 - v) + h[j + 1, i] * (1.0 - u),
    )
    return np.where(valid, s, -500.0)


def check(folder):
    g, native = read_scene(folder, keys="REKDWJCFA")
    cfg = json.loads((BASE / "web/iceland/scarp.json").read_text())
    # Registered plant canopy high points and buried shell edges.
    seams, c = edges(g["C"])
    t = np.linspace(0, 1, 13)[None, :, None]
    pts = (seams[:, 0, None] * (1.0 - t) + seams[:, 1, None] * t).reshape(-1, 3)
    h = planes(native, pts[:, 0], pts[:, 1])
    pe = pitch(g["E"], pts)
    d = pts[:, 2] - np.maximum(h, pe)
    print(
        "perimeter",
        len(seams),
        "samples",
        len(d),
        "adjoining faces",
        c.max(),
        "max exposure",
        d.max(),
        "open",
        np.sum(d > -0.014),
    )
    assert c.max() == 2 and d.max() < -0.014, "Exposed bank perimeter"
    # Evaluate exact support under each blade. A root is the midpoint
    # between its two bottom vertices, not necessarily a chart vertex.
    roots = (
        np.fromfile(folder / "roots.bin", "f").reshape(-1, 5, 3)[:, :2].mean(1)[:, [0, 2, 1]].copy()
    )
    roots[:, 0] *= -1
    err = []
    k = 0
    import base64
    import zlib

    for b in cfg["banks"]:
        mask = np.frombuffer(zlib.decompress(base64.b64decode(b["clumps"])), "i1")
        count = np.count_nonzero(mask) * 4
        npix = b["nx"] * b["ny"]
        assert len(mask) == npix
        # Match the indexed row-major order of both surveys.
        pars = np.frombuffer(zlib.decompress(base64.b64decode(b["profile"])), "<i2")
        valid = pars.reshape(b["ny"], b["nx"]).cumsum(axis=1).astype("<i2") != -32768
        length = int(np.sum(valid[:-1, :-1] & valid[:-1, 1:] & valid[1:, :-1] & valid[1:, 1:])) * 2
        c = g["C"][:length] if b["tag"] == "bank" else g["C"][-length:]
        pts = roots[k : k + count]
        y = pitch(
            c, pts, b["e"], b["t"], b["slope"], b["offset"], b["dx"], b["dt"], b["nx"], b["ny"]
        )
        err.append(abs(pts[:, 2] - y))
        k += count
    print("blade anchors", k, "max delta", max(map(np.max, err)))
    assert len(roots) == k and max(map(np.max, err)) < 0.0001

    fs = g["F"].reshape(cfg["scree"]["count"], -1, 3, 3)
    # Orthographic depth, at 1.25 cm pitch, for the
    # contact tests. Every loose stone has to bury more than one point.

    closed = 0
    for f in fs:
        edge, counts = edges(f)
        if len(edge) == 0 and (counts == 2).all():
            closed += 1
    a = np.linalg.norm(np.cross(fs[:, :, 1] - fs[:, :, 0], fs[:, :, 2] - fs[:, :, 0]), axis=-1)
    print("closed", closed, "of", len(fs), "min 2x area", a.min(), "degenerate", (a < 1.0e-9).sum())
    assert closed == len(fs) and np.min(a) > 1.0e-9
    pts = fs.reshape(len(fs), -1, 3)
    # Include the existing closed stones and independently measured bank.
    e0, n0 = 4.0, -6.0
    spacing = 0.0125
    args = (e0, n0, spacing, spacing, 2320, 2580)
    sub = cast(g, "TCREK", *args)
    e = np.rint((pts[:, :, 0] - e0) / spacing).astype("i")
    n = np.rint((pts[:, :, 1] - n0) / spacing).astype("i")
    depth = pts[:, :, 2] - sub[n, e]
    above = depth.max(1)
    below = depth.min(1)
    print(
        "exposed crowns",
        np.sum(above > 0.012),
        "buried",
        np.sum(below < -0.004),
        "least contact",
        below.max(),
    )
    assert np.max(below) < -0.004 and np.min(above) > 0.012, (
        "Missing stone contact or fully buried crown"
    )
    # Test signed vertical separation from the unchanged dry path. Test
    # both shore meshes at every flow stage, excluding buried water.
    step = 0.0175
    args = (4.0, -6.0, step, step, 1660, 1840)
    old = cast(g, "TERK", *args)
    new = cast(g, "CFA", *args)
    trail = cast(g, "D", *args)
    overlap = (trail > 0) & (new > 0)
    height = trail[overlap] - new[overlap]
    print("road footprint", len(height), "min height above bank", height.min())
    assert height.min() > 0.02, "Contact with the original footpath"
    for stage in ["", "1", "2"]:
        q = {k: np.fromfile(folder / (k + stage + ".bin"), "f").reshape(-1, 3, 3) for k in "WJ"}
        water = cast(q, "WJ", *args)
        # Only overlap below the surface of the existing soil is allowed.
        region = (water > 0) & (new > 0)
        conflicts = ((water > old - 0.1) & (new > 0)).sum()
        distance = distance_transform_edt(water < old - 0.1) * step
        ys, xs = np.nonzero(new > 0)
        isle = ys * step < 6.0
        print(
            "flow",
            stage or "0",
            "visible conflicts",
            conflicts,
            "old gap",
            np.min((old - water)[region], initial=999.0),
            "dry path distance",
            np.min(distance[ys[isle], xs[isle]]),
        )
        assert conflicts == 0 and np.min(distance[ys[isle], xs[isle]]) > 1.8
        assert np.all(new[region] > water[region]), "New chart intersects buried water"
    print(
        "C,F extents",
        g["C"].min((0, 1)),
        g["C"].max((0, 1)),
        g["F"].min((0, 1)),
        g["F"].max((0, 1)),
    )


if __name__ == "__main__":
    with TemporaryDirectory() as path:
        path = Path(os.environ.get("PREVIEW", path))
        if "PREVIEW" not in os.environ:
            subprocess.run(["node", str(HERE / "probe.cjs"), str(path)], check=True)
        check(path)
