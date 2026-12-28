"""Measure the relative crest residual on held-out video frames. No game camera writes."""

import json
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from chart import G, full, normals, poses
from depth import backproject, centre, depth


def read(k):
    return json.loads(Path(k).read_bytes())


def source_frames(cache):
    cams = json.loads((cache / "work/sfm/metric.json").read_text())["views"]
    for fname in ("c20.json", "c24.json"):
        cams.extend(json.loads((cache / "refs/air14/data" / fname).read_text()))
    return cams


@lru_cache
def mesh():
    return G.points(-105, 654, 645, 1790, 0.5)[::-1].copy().astype("f")


def plane(M, p):
    z = p @ M[:, :3].T + M[:, 3]
    return np.concatenate(
        [z[:, :, :2] / z[:, :, 2:] - 0.5, z[:, :, 2:]], axis=-1
    ).astype("f")


@lru_cache
def plate(k, cache):
    P = full(k)
    h = cv2.imread(str(cache / poses[k]["source"]), 0)
    # Half sensor resolution is sufficient to reject silhouettes.
    d = depth(mesh(), np.diag([0.5, 0.5, 1.0]) @ P, h.shape[1] // 2, h.shape[0] // 2)
    return P, d, h


def refit(p, nrm, key, cache):
    P, d, h = plate(key, cache)
    uv = plane(P.astype("f"), p)
    dz = cv2.remap(d, (uv[:, :, :2] - 0.5) * 0.5, None, cv2.INTER_LINEAR)
    view = centre(P).astype("f") - p
    view /= np.linalg.norm(view, axis=-1, keepdims=True)
    incidence = np.sum(view * nrm, axis=-1)
    keep = (np.abs(dz - uv[:, :, 2]) < 1.56) & (incidence > 0.14)
    gray = cv2.remap(h, uv[:, :, :2], None, cv2.INTER_CUBIC)
    gray = cv2.GaussianBlur(gray, (3, 3), 0.66)
    return np.log(gray.astype("f") + 28), keep


def detail(x):
    return cv2.GaussianBlur(x, (0, 0), 1.52) - cv2.GaussianBlur(x, (0, 0), 5.5)


def ncc(a, b, mask, d=13):
    j, i = np.where(mask)
    if len(i) < 240:
        return None
    y = slice(max(j.min(), d), min(j.max() + 1, mask.shape[0] - d))
    x = slice(max(i.min(), d), min(i.max() + 1, mask.shape[1] - d))
    if x.stop <= x.start or y.stop <= y.start:
        return None
    ref = a[y.start - d : y.stop + d, x.start - d : x.stop + d].astype("f")
    w = mask[y, x].astype("f")
    obs = b[y, x].astype("f")
    mean = (obs * w).sum() / w.sum()
    w_obs = (obs - mean) * w

    def sum1(src, k):
        return cv2.matchTemplate(src, k, cv2.TM_CCORR)

    cov = sum1(ref, w_obs)
    norm2 = sum1(ref * ref, w) - sum1(ref, w) ** 2 / max(0.0001, w.sum())
    corr = cov / np.sqrt(np.maximum(norm2 * np.sum(w_obs**2), 0.000001))
    r, c = np.unravel_index(np.argmax(corr), corr.shape)

    def parabola(v, k):
        if k == 0 or k == v.shape[0] - 1:
            return 0.0
        return float(
            np.clip(
                0.5
                * (v[k + 1] - v[k - 1])
                / max(0.00001, 2 * v[k] - v[k - 1] - v[k + 1]),
                -0.5,
                0.5,
            )
        )

    dx = c + parabola(corr[r, :], c) - d
    dy = r + parabola(corr[:, c], r) - d
    return {
        "count": int(mask.sum()),
        "x": round(float(dx), 3),
        "y": round(float(dy), 3),
        "zero": round(float(corr[d, d]), 3),
        "peak": round(float(corr[r, c]), 3),
    }


def run(row, cache):
    P = np.array(row["M"])
    im = cv2.imread(str(cache / row["file"]), 0)
    assert im.shape == (1350, 2400), str(im.shape)
    q = P @ np.array([217.0, 1350.0, 303.0, 1.0])
    cx, cy = np.rint(q[:2] / q[2]).astype(int)
    l = max(0, cx - 500)
    t = max(0, cy - 495)
    im = im[t : cy + 525, l : cx + 500]
    P[:2] -= P[2] * np.array([[l], [t]])
    dep = depth(mesh(), P, *im.shape[::-1])
    land = dep < 7100
    dep[~land] = 1.0
    pts = backproject(P, dep).astype("f")
    e, n, h = pts.transpose(2, 0, 1)
    nr = normals(e, n, 1.8).astype("f")
    ray = centre(P).astype("f") - pts
    ray /= np.linalg.norm(ray, axis=-1, keepdims=True)
    valid = (
        land
        & (e > 80)
        & (e < 380)
        & (n > 717)
        & (n < 1690)
        & ((ray * nr).sum(axis=-1) > 0.172)
    )
    valid &= (
        cv2.dilate(dep, np.ones((3, 3), "u1")) - cv2.erode(dep, np.ones((3, 3), "u1"))
    ) < 11.0
    source = detail(np.log(im.astype("f") + 26.0))
    result = {}
    for k in ["south82", "south99", "south98"]:
        ref, ok = refit(pts, nr, k, cache)
        mask = cv2.erode((valid & ok).astype("u1"), np.ones((8, 8), "u1")) > 0
        pred = detail(ref)
        result[k] = {}
        for low, high in (
            (153, 217),
            (217, 272),
            (272, 330),
            (330, 369),
            (369, 416),
            (416, 459),
            (335, 456),
        ):
            zone = mask & (h >= low) & (h < high)
            value = ncc(source, pred, zone)
            if value:
                ix = np.where(zone)
                value["sourceXYH"] = [
                    round(float(np.median(a)), 2)
                    for a in (ix[1] + l, ix[0] + t, h[zone])
                ]
                result[k][str(low)] = value
    return result


def measurements():
    table = read("frame-align.json")

    def sample(groups, refs=("south82", "south99"), bin="335"):
        return np.array(
            [
                [row[k][bin][f] for f in ("x", "y", "zero", "peak")]
                for key, row in table.items()
                if key.split("_")[0] in groups
                for k in refs
                if bin in row[k]
            ]
        )

    train = sample(("caio", "caio2"))
    held = sample(("caio20", "caio24"), ("south98",))
    shift = np.median(train[:, :2], axis=0)
    print("train", len(train), "held", len(held), shift)
    print(
        "held error",
        np.median(np.linalg.norm(held[:, :2], axis=1)),
        np.median(np.linalg.norm(held[:, :2] - shift, axis=1)),
    )
    report = {"train": len(train), "held": len(held), "delta": shift.tolist()}
    for clip in ("caio", "caio2", "caio20", "caio24"):
        report[clip] = {}
        for h in (153, 217, 272, 330, 369, 416, 335):
            q = sample([clip], ["south98"], str(h))
            report[clip][h] = {
                "n": len(q),
                "median": np.median(q, axis=0).round(4).tolist(),
                "corrected": np.percentile(
                    np.linalg.norm(q[:, :2] - shift, axis=1), [50, 95]
                )
                .round(4)
                .tolist(),
            }
    Path("aerial-stats.json").write_text(json.dumps(report, indent=1))
    return shift


def replay(cache):
    frames = source_frames(cache)
    assert len(frames) == 66
    table = {}
    for row in frames:
        k = Path(row["name"]).stem
        table[k] = run(row, cache)
        print(k, table[k]["south99"].get("335"), flush=True)
    Path("frame-align.json").write_text(json.dumps(table, indent=1))
    shift = measurements()
    expected = read(Path(__file__).resolve().parent / "aerial-stats.json")["delta"]
    assert np.allclose(shift, expected, atol=0.03), shift
