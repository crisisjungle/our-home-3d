"""Cross-check the two selected local corrections on dated stereo data."""

import base64
import hashlib
import json
import zlib

import rasterio as rio
from common import OUT, ROOT, Ground, checked, digest, np, read
from heights import directory, fade, locations, pitch, read_aligned, stats
from scipy import ndimage
from scipy.ndimage import gaussian_filter, label
from scipy.optimize import least_squares
from scipy.spatial import cKDTree


def grids():
    X, Y = locations()
    g = Ground(details=True)
    T = g.height(X, Y)
    with rio.open(directory / "consensus.tif") as f:
        a, c, m, d, h = f.read()
        g0 = (
            (a > 0)
            & (c >= 4)
            & (m <= 0.52)
            & np.isfinite(a)
            & (T > 88)
            & (T < 442)
            & (Y > 850)
            & (Y < 2150)
            & (X > -250)
            & (X < 590)
        )
    return X, Y, T, g0, a, c, m, d, h


def clusters():
    X, Y, T, valid, _a, c, m, d, _h = grids()
    result = []
    for sign in (1, -1):
        mask = valid & (sign * d > 1.30)
        K, _count = label(mask, np.ones((3, 3), "uint8"))
        sizes = np.bincount(K.ravel())
        for k in np.flatnonzero(sizes >= 13):
            if not k:
                continue
            sy, sx = np.where(K == k)
            x = X[sy, sx]
            y = Y[sy, sx]
            z = T[sy, sx]
            near = np.argmin((x - np.median(x)) ** 2 + (y - np.median(y)) ** 2)
            n = len(x)
            side = (
                "north"
                if np.median(y) > 1740
                else ("west" if np.median(x) < 235 else "east")
            )
            H = np.c_[x, y]
            result.append(
                {
                    "id": side[0] + ("+" if sign > 0 else "-") + str(k),
                    "side": side,
                    "n": n,
                    "e": float(x[near]),
                    "north": float(y[near]),
                    "z": float(z[near]),
                    "span": [int(x.min()), int(y.min()), int(x.max()), int(y.max())],
                    "support": float(np.median(c[sy, sx])),
                    "mad": float(np.median(m[sy, sx])),
                    "dh": float(np.median(d[sy, sx])),
                    "points": H.astype("i").tolist(),
                    "historic": {},
                }
            )
    return sorted(result, key=lambda r: -r["n"])


def compare(C):
    g = Ground(details=True)
    files = sorted((OUT / "stereo").glob("h*-h*-*.npz"))
    for f in files:
        if f.stem.split("-")[-1] not in ("ridge", "west", "north", "top"):
            continue
        p = np.load(f)
        xyz = p["xyz"]
        score = p["ncc_raw"]
        hp = p["ncc_highpass"]
        keep = (score > 0.76) & (hp > 0.52) & (p["reverse_px"] < 0.53)
        x, y, z = xyz[keep].T
        dv = z - g.height(x, y)
        present = np.isfinite(dv) & (np.abs(dv) < 22)
        x, y, dv = x[present], y[present], dv[present]
        for obj in C:
            x0, y0, x1, y1 = obj["span"]
            scope = (x >= x0 - 40) & (x <= x1 + 40) & (y >= y0 - 40) & (y <= y1 + 40)
            if scope.sum() < 7:
                continue
            t = cKDTree(obj["points"])
            xy = np.stack([x[scope], y[scope]], -1)
            dist, idx = t.query(xy)
            inner = dist < 1.75
            outer = (dist > 10) & (dist < 28)
            if inner.sum() < 5 or outer.sum() < 12:
                continue
            dh = dv[scope]
            h0 = float(np.median(dh[inner]))
            h1 = float(np.median(dh[outer]))
            obj["historic"][f.stem] = {
                "n": int(inner.sum()),
                "cells": len(np.unique(idx[inner])),
                "med": round(h0, 2),
                "mad": round(float(np.median(abs(dh[inner] - h0))), 2),
                "ring": round(h1, 2),
                "relative": round(h0 - h1, 2),
            }
    return C


def test_motion(pts, X, Y, T, mask, delta):
    sy, sx = np.gradient(T, pitch)
    sy *= -1
    a, b = pts.min(axis=0)
    c, d = pts.max(axis=0)
    sl = (X >= a - 40) & (X <= c + 40) & (Y >= b - 40) & (Y <= d + 40) & mask
    points = np.stack((X[sl], Y[sl]), axis=-1)
    dist, _idx = cKDTree(pts).query(points)
    obs = dist < 0.1
    ring = (dist > 10) & (dist < 31)
    gr = np.c_[sx[sl], sy[sl], np.ones(len(points))]
    if ring.sum() < 40:
        return {"valid": False, "ring": int(ring.sum())}

    def loss(t):
        return np.r_[(gr[ring] @ t - delta[sl][ring]), t / np.array([1.0, 1.0, 0.45])]

    v = least_squares(
        loss,
        np.zeros(3),
        loss="soft_l1",
        f_scale=0.48,
        bounds=([-2, -2, -1], [2, 2, 1]),
    ).x
    estimated = gr @ v
    rem = delta[sl] - estimated
    return {
        "valid": True,
        "ring": int(ring.sum()),
        "shift": v.round(3).tolist(),
        "prediction": stats(estimated[obs]),
        "observed": stats(delta[sl][obs]),
        "corrected": stats(rem[obs]),
        "model_abs_error_on_ring": stats(rem[ring]),
    }


names = ["w-33", "n-34"]
limits = [0.74, 0.65]


def patch():
    X, Y, T, valid, _a, c, m, d, h = grids()
    C = json.loads((directory / "clusters.json").read_bytes())
    rec = json.loads((directory / "consensus.json").read_bytes())
    g = Ground(details=True)
    assert rec["terrain_sha256"] == digest(ROOT / "web/iceland/relief.json")
    assert rec["details_sha256"] == digest(ROOT / "web/iceland/detail.json")
    # Require the measured baseline, allowing this very patch to have been appended.
    baseline = read("reference-checks.json")
    # Vertical field only, interpolated at the existing metre-grid vertices.
    x0, y0, nx, ny = -40, 1778, 65, 117
    yn, xn = np.mgrid[y0 : y0 - ny : -1, x0 : x0 + nx : 1]
    assert (
        g.layers[5][0] == 1
        and g.layers[5][1] <= x0
        and g.layers[5][2] >= y0
        and g.layers[5][3] >= xn.max()
        and g.layers[5][4] <= yn.min()
    )
    grid = g.height(xn, yn)
    checked(
        hashlib.sha256(grid.astype("<f4").tobytes()).hexdigest(),
        baseline["patch_base_f32"],
        "Patch baseline",
    )
    mix = np.zeros((ny, nx), "f")
    # Require an older AND a 2024 season to agree before changing a cell.
    epochs = [29, 12, 11, 7, 6, 5, 2, 1]
    delta = np.stack([read_aligned(k) - T - h for k in epochs])
    report = {
        "terrain_sha256": rec["terrain_sha256"],
        "details_sha256": rec["details_sha256"],
        "selected": [],
        "retained_epochs": epochs,
        "epoch_counts": [6, 2],
    }
    spec = []
    for j, tag in enumerate(names):
        anchor = [(-22, 1724), (6, 1760)][j]
        obj = next((v for v in C if list(anchor) in v["points"]), None)
        if obj is None:
            raise ValueError(f"No support at {anchor} on this baseline")
        pts = np.array(obj["points"])
        u, v = pts.T
        motion = test_motion(pts, X, Y, T, valid, d)
        ii, jj = (u + 1040) // 2, (2290 - v) // 2
        change = delta[:, jj, ii]
        keep = (
            (np.sum(change[:6] < -0.8, axis=0) >= 3)
            & (np.sum(change[6:] < -0.75, axis=0) >= 1)
            & (d[jj, ii] < -1.3)
            & (c[jj, ii] >= 4)
            & (m[jj, ii] < 0.52)
        )
        mask = np.zeros((ny, nx), "f")
        z = np.zeros_like(mask)
        for e, n, dc, ok in zip(u, v, d[jj, ii], keep):
            if not ok:
                continue
            y = y0 - n
            x = e - x0
            # Width of a measured cell is 2 metres. Its weight is 1.0 at the centre,
            # 0.5 on each side, and 0.25 at corners on the finer game mesh.
            w = np.array([[0.25, 0.5, 0.25], [0.5, 1.0, 0.5], [0.25, 0.5, 0.25]])
            mask[y - 1 : y + 2, x - 1 : x + 2] += w
            z[y - 1 : y + 2, x - 1 : x + 2] += max(0.41 * dc, -limits[j]) * w
        # Smooth the termination only, preserving individually supported cells.
        add = gaussian_filter(z, 1.18, mode="constant")
        add[mask <= 0] = 0
        ramp = ndimage.distance_transform_edt(mask > 0)
        add *= fade(ramp / 2.25)
        mix += gaussian_filter(add, 0.98, mode="constant")
        report["selected"].append(
            {
                "id": tag,
                "span": obj["span"],
                "raw_support": len(pts),
                "stable": int(keep.sum()),
                "cap_m": limits[j],
                "consensus": stats(d[jj, ii]),
                "motion": motion,
                "historic": obj["historic"],
            }
        )
        spec.append((pts[keep], ii[keep], jj[keep], change[:, keep]))
    values = np.rint(mix / 0.01).astype("i1")
    assert values.min() >= -75 and values.max() == 0
    assert (
        not np.any(values[:3])
        and not np.any(values[:, :3])
        and not np.any(values[-3:])
        and not np.any(values[:, -3:])
    )
    area = values < 0
    patch = {
        "kind": "western-gullies",
        "parent": 5,
        "pitch": 1,
        "unit": 0.01,
        "e": x0,
        "n": y0,
        "nx": nx,
        "ny": ny,
        "offsets": base64.b64encode(zlib.compress(values.tobytes(), 9)).decode(),
    }
    # Ground(details=True) drops this optional correction before applying it once.
    I = Ground(details=True)
    I.details([patch])
    corr = I.height(xn, yn) - grid
    assert abs(corr - values * 0.01).max() < 0.00005
    assert I.height(238, 1452) == g.height(238, 1452) == 463.0
    y, x = np.gradient(corr)
    report.update(
        vertices=int(area.sum()),
        max_abs_slope_gradient=float(np.hypot(x, y).max()),
        min=float(corr.min()),
        max=float(corr.max()),
        affected_e_n_height=[
            float(t)
            for t in [
                xn[area].min(),
                xn[area].max(),
                yn[area].min(),
                yn[area].max(),
                grid[area].min(),
                grid[area].max(),
            ]
        ],
    )
    for obj, (pts, ii, jj, change) in zip(report["selected"], spec):
        e, n = pts.T
        dv = I.height(e, n) - g.height(e, n)
        obj["actual_changed"] = int((dv < -0.001).sum())
        obj["vertical_applied"] = stats(dv)
        obj["before_dem"] = stats(d[jj, ii])
        obj["after_dem"] = stats(d[jj, ii] - dv)
        obj["before_2024"] = stats(change[6:].ravel())
        obj["after_2024"] = stats((change[6:] - dv).ravel())
        print(
            obj["id"],
            len(pts),
            obj["actual_changed"],
            obj["before_dem"]["abs50_90"],
            obj["after_dem"]["abs50_90"],
            obj["before_2024"]["abs50_90"],
            obj["after_2024"]["abs50_90"],
        )
        # Report perspective residuals for each aerial pair on unchanged coordinates.
        for source, r in obj["historic"].items():
            p = np.load((OUT / "stereo") / (source + ".npz"))
            pts0 = p["xyz"]
            ok = (
                (p["ncc_raw"] > 0.76)
                & (p["ncc_highpass"] > 0.52)
                & (p["reverse_px"] < 0.53)
            )
            pts0 = pts0[ok]
            cover = (
                (pts0[:, 0] >= e.min() - 2)
                & (pts0[:, 0] <= e.max() + 2)
                & (pts0[:, 1] >= n.min() - 2)
                & (pts0[:, 1] <= n.max() + 2)
            )
            ee, nn, zz = pts0[cover].T
            old = g.height(ee, nn)
            new = I.height(ee, nn)
            sel = (
                (np.abs(zz - old) < 22)
                & (old - new > 0.04)
                & (cKDTree(pts).query(np.stack([ee, nn], axis=1))[0] < 1.75)
            )
            r["before_abs"] = stats((zz - old)[sel]).get("abs50_90")
            r["after_abs"] = stats((zz - new)[sel]).get("abs50_90")
            r["affected_sample_count"] = int(sel.sum())
    print(
        report["vertices"],
        report["min"],
        report["max_abs_slope_gradient"],
        report["affected_e_n_height"],
    )
    (OUT / "advisory.json").write_text(json.dumps(report, ensure_ascii=False, indent=1))
    (OUT / "western-gullies.json").write_text(json.dumps(patch, indent=1))


def propose():
    result = compare(clusters())
    (directory / "clusters.json").write_text(json.dumps(result, indent=1))
    patch()
    trial = json.loads((OUT / "western-gullies.json").read_text())
    known = read("western-gullies.json")

    def values(p):
        return zlib.decompress(base64.b64decode(p["offsets"]))

    checked(values(trial), values(known), "Generated vertical corrections")
