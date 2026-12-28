"""Two-scale aerial matches and robust convergence with the 2 m satellite surfaces."""

import base64
import gc
import hashlib
import json
import os
import warnings
import zlib
from functools import lru_cache
from pathlib import Path
from unittest.mock import patch

import cv2
import film_stereo as st
import numpy as np
from field19 import blur, step
from peak23.chart import G as baseline
from scipy import ndimage
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from tide19 import samples

B = Path(os.environ["B"])
stereo_pairs = [(3639, 3638), (7655, 7656), (7726, 7725), (7654, 7655)]
pairs = [first for first, _ in stereo_pairs]
cv2.setNumThreads(2)


def pgc():
    x, y = np.meshgrid(
        np.arange(204, 723, 2, dtype="f"), np.arange(1980, 798, -2, dtype="f")
    )
    z, c, m, t = samples(x, y)
    np.savez_compressed("pgc31.npz", x=x, y=y, z=z, c=c, m=m, t=t)


def expand():
    dataset = np.load("pgc31.npz")
    x, y, z, c, m, t = [dataset[k] for k in "xyzcmt"]
    h = baseline.height(x, y)
    return x, y, h, z, c, m, t


def read(k):
    K = Path(os.environ["K"])
    if k < 7600:
        rec = next(
            c
            for c in json.loads((B / "northern-cameras.json").read_bytes())
            if c["plate"] == k
        )
        M = np.array(rec["M"])
        fn = K / "refs/air10" / rec["full_local"]
    else:
        rec = json.loads((B / "north17/cameras.json").read_bytes())[str(k)]
        M = np.array(rec.get("crop_projection", rec["native_projection"]))
        fn = (
            Path(os.environ["A"]) / f"film/{k}-chip.tif"
            if "crop_projection" in rec
            else K / f"refs/field13/originals/{k}.tif"
        )
    im = cv2.imread(str(fn), cv2.IMREAD_GRAYSCALE)
    if im is None:
        raise FileNotFoundError(fn)
    return M, im


@lru_cache(maxsize=2)
def photo(n):
    M, img = read(int(n[1:]))
    thumb = cv2.resize(img, None, fx=0.125, fy=0.125, interpolation=cv2.INTER_AREA)
    inv = np.diag([thumb.shape[1] / img.shape[1], thumb.shape[0] / img.shape[0], 1.0])
    valid = ((thumb < 251) & (thumb > 7)).astype("u1") * 255
    return thumb, valid, inv @ M, img, M


def run(i, j):
    region = (285, 651, 1034, 1920, 64, 285)
    pitch1, pitch2 = 0.56, 0.81
    a, b = "h" + str(i), "h" + str(j)
    L, lf = st.solve(a, b, pitch1, region)
    C, cf = st.solve(a, b, pitch2, region)
    dist = cKDTree(C[:, :3]).query(L[:, :3], distance_upper_bound=1.26)[0]
    keep = (dist < 1.26) & (L[:, 4] > 0.665) & (L[:, 3] > 0.48) & (L[:, 5] < 0.61)
    XYZ = L[keep, :3].astype("f")
    scores = np.uint8(np.rint(L[keep, 3:5].clip(0, 1) * 255))
    print(i, j, len(XYZ), flush=True)
    np.savez_compressed(f"pair{i}.npz", xyz=XYZ, scores=scores)
    Path(f"pair{i}.json").write_text(
        json.dumps(
            {"i": i, "j": j, "first": lf, "second": cf, "kept": len(XYZ)}, indent=1
        )
        + "\n"
    )
    photo.cache_clear()
    gc.collect()


def subset(t, h):
    with warnings.catch_warnings():
        warnings.filterwarnings("ignore", message="All-NaN slice encountered")
        med = np.nanmedian(t, axis=0)
        agree = abs(t - med) < 1.12
        n = agree.sum(0)
        selected = np.where(agree, t, np.nan)
        z = np.nanmedian(selected, axis=0)
        dev = np.nanmedian(abs(selected - z), axis=0)
        good = (n >= 3) & (dev < 0.52) & (n * 2 > np.isfinite(t).sum(0))
    return np.where(good, z - h, 0).astype("f"), good.astype("f"), n, dev


def smooth(val, wt, s=2):
    m = blur(np.float32(wt), s)
    v = blur(np.float32(val * wt), s)
    return v / np.maximum(0.002, m), m


def pgcgrid():
    _e, _n, h, z, _c, _m, t = expand()
    v, keep, _n, dev = subset(t[:6], h)
    z = v + h
    confidence = keep * (dev < 0.46)
    return (2, 204, 1980, 722, 800, z), (2, 204, 1980, 722, 800, confidence.astype("f"))


def align(k, grid):
    g = baseline
    file = np.load(f"pair{k}.npz")
    X, Y, H = file["xyz"].T.astype(float)
    score = file["scores"].mean(-1)
    z, ok = grid
    sample = g._at
    good = (H < 193) & (H > 84) & (X > 332) & (sample(ok, X, Y) > 0.9999)
    good &= (abs(H - sample(z, X, Y)) < 8.7) & (score > 162)
    for xx, yy in [(1.81, 0), (-1.81, 0), (0, 1.81), (0, -1.81)]:
        good &= sample(ok, X + xx, Y + yy) > 0.96
    valid = (((X // 43 + 3 * (Y // 53)) % 4) == 2) & good
    train = good & ~valid

    def stats(arr):
        return np.percentile(arr, [10, 50, 90]).round(3).tolist()

    def f(p, idx=train):
        dx, dy, dz = p
        return H[idx] + dz - sample(z, X[idx] + dx, Y[idx] + dy)

    def fit(i):
        return least_squares(
            lambda p: np.r_[
                f(p, i), np.tile(np.array([p[0], p[1]]) * 0.19, int(i.sum()) // 2)
            ],
            np.zeros(3),
            loss="soft_l1",
            f_scale=0.61,
            bounds=([-2.2, -2.2, -5.4], [2.2, 2.2, 5.4]),
        ).x

    p = fit(train)
    print(
        k,
        "k/min",
        train.sum(),
        valid.sum(),
        "xyz",
        p.round(2),
        "pctl",
        stats(f(p, valid)),
        "mae95",
        round(float(np.percentile(abs(f(p, valid)), 95)), 3),
    )
    records = {
        "plate": k,
        "train": int(train.sum()),
        "check": int(valid.sum()),
        "xyz": p.round(5).tolist(),
        "pCheck": stats(f(p, valid)),
        "pRaw": stats(f(np.zeros(3), valid)),
    }
    X += p[0]
    Y += p[1]
    H += p[2]
    err = H - g.height(X, Y)
    np.savez_compressed(
        f"xyz{k}.npz",
        x=X.astype("f"),
        y=Y.astype("f"),
        h=H.astype("f"),
        d=err.astype("f"),
        q=score.astype("f"),
    )
    return records


def film_data(k, x, y):
    d = np.load(f"xyz{k}.npz")
    u, v, _h, r, q = [d[k] for k in "xyhdq"]
    ix = ((u - 204) / 2).round().astype("i")
    iy = ((1980 - v) / 2).round().astype("i")
    good = (abs(r) < 7.0) & (q > 152)
    samp = np.zeros_like(x)
    weight = np.zeros_like(x)
    np.add.at(samp, (iy[good], ix[good]), r[good] * step(152, 225, q[good]))
    np.add.at(weight, (iy[good], ix[good]), step(152, 225, q[good]))
    value = samp / np.maximum(0.001, weight)
    bg, _cnt = smooth(value, weight, 14)
    loc, wt = smooth(value - bg, weight, 1.33)
    return loc, wt


def evidence():
    x, y, h, _z, _c, _m, t = expand()
    err, good, _n, dev = subset(t[:6], h)
    background, conf = smooth(err, good, 10)
    res = err - good * background
    dv, keep = smooth(res, good, 0.849)
    film = [film_data(k, x, y) for k in pairs]
    v, w = np.stack(film).transpose(1, 0, 2, 3)
    di, dx = np.gradient(blur(h, 1.2), 2)
    # robust low-frequency check
    box = (
        (x > 336)
        & (x < 600)
        & (y > 1124)
        & (y < 1860)
        & (h > 91)
        & (h < 231)
        & (dx < -0.3)
        & (dx > -1.35)
        & (abs(di) < 0.92)
    )
    return x, y, h, t, err, good, background, conf, dv, keep, box, v, w, dev


def save(name, x):
    Path(name + ".json").write_text(json.dumps(x, separators=(",", ":")) + "\n")


def anchors():
    x, y, h, t, err, good, _background, _conf, dv, keep, box, v, w, dev = evidence()
    direction = np.sign(dv)
    pair = (w > 0.136) & (direction * v > 0.242)
    # 7654–55 and 7655–56 share a frame. Both form one corroborating vote.
    paired = pair[0].astype("i") + pair[2] + np.any(pair[[1, 3]], axis=0)
    count = ((t[:6] - h) * direction > 0.262).sum(0)
    impact = (
        box
        & (good > 0.5)
        & (keep > 0.461)
        & (abs(dv) > 0.312)
        & (count >= 3)
        & (direction * err > 0.328)
    )
    impact &= (paired >= 1) & (h > 99) & (h < 213) & (y > 1203) & (y < 1754)
    impact &= pair[2] | pair[1] | pair[3]
    labels, _ = ndimage.label(impact, np.ones((3, 3)))
    size = np.bincount(labels.reshape(-1))
    support = impact & (size[labels] >= 10)
    control = good * step(0.84, 0.46, dev) * np.maximum(0.25, keep)
    control = np.nan_to_num(control)
    targets = []
    for sign in [1, -1]:
        seed = support & (direction == sign)
        wt = seed * (0.56 + 0.44 * (paired >= 2)) * step(0.26, 0.69, abs(dv))
        near = ndimage.distance_transform_edt(~seed)
        # Stabilise individual differences relative to the ten metre surroundings.
        per = np.clip(
            np.minimum(sign * err, np.maximum(0.0, sign * dv + 0.19)) - 0.072, 0.0, 1.11
        )
        smooth_target, den = smooth(per, wt, 1.52)
        allow = step(0.004, 0.457, den) * step(3.86, 0.4, near) * step(0.23, 0.61, keep)
        hold = (sign * err < 0.072) & (control > 0.35)
        hold |= ~box
        edge = step(0.0, 1.76, ndimage.distance_transform_edt(~hold))
        targets.append(0.891 * smooth_target * allow * edge)
    raw = np.float32(targets[0] - targets[1])
    return x, y, h, t, raw, support, good, err


def convert(x, y, h, t, raw, support, good, err):
    ys, xs = np.where(abs(raw) > 0.001)
    w, s, e, n = (
        int(x[ys, xs].min() - 7),
        int(y[ys, xs].min() - 7),
        int(x[ys, xs].max() + 7),
        int(y[ys, xs].max() + 7),
    )
    w -= w % 2
    s -= s % 2
    e += e % 2
    n += n % 2
    assert w >= 314 and e <= 608 and s >= 1121 and n <= 1875
    u, v = np.meshgrid(np.arange(w, e + 0.25, 0.5), np.arange(n, s - 0.25, -0.5))

    def read(a, method=cv2.INTER_CUBIC):
        return cv2.remap(
            np.float32(a), np.float32((u - 204) / 2), np.float32((1980 - v) / 2), method
        )

    dz = read(raw)
    dist = read(ndimage.distance_transform_edt(~support))
    dz *= step(3.97, 1.38, dist)
    # Limit the local rise to 0.16 m per metre along either index.
    for sign in [1.0, -1.0]:
        a = np.maximum(0.0, sign * dz)
        for i in range(18):
            a = np.minimum(a, ndimage.minimum_filter(a, size=3) + 0.077)
        if sign == 1.0:
            result = a
        else:
            result -= a
    dz = blur(np.float32(result), 1.78)
    unit = 0.012
    off = np.where(
        abs(dz) < unit, 0, np.sign(dz) * np.floor(abs(dz) / unit + 0.00001)
    ).astype("i1")
    corrected = off.astype("f") * unit
    localh = baseline.height(u, v)
    assert (
        abs(corrected).max() < 1.05
        and np.all(off[[0, -1]] == 0)
        and np.all(off[:, [0, -1]] == 0)
    )
    assert np.max(abs(corrected[(localh < 91) | (localh > 229)]), initial=0) == 0
    row = {
        "kind": "eastern-gullies",
        "parent": 7,
        "e": w,
        "n": n,
        "pitch": 0.5,
        "nx": len(u[0]),
        "ny": len(v),
        "unit": unit,
        "offsets": base64.b64encode(zlib.compress(off.tobytes(), 9)).decode(),
    }
    save("eastern-gullies", row)
    k = off != 0
    print(
        "extent",
        (w, e, s, n),
        "nonzero",
        k.sum(),
        np.percentile(corrected[k], [0, 5, 50, 95, 100]).round(3),
        len(row["offsets"]),
    )
    cut = baseline._at((0.5, w, n, e, s, corrected), x, y)
    change = abs(cut) > 0.001
    check = t[6:] - h

    def p(a):
        q = np.asarray(a)
        return np.round(np.nanpercentile(q, [10, 50, 90]), 4).tolist()

    def stat(idx):
        rec = []
        for name, d in zip(["2019-23", "2024-09-11", "2024-09-12"], [err, *check]):
            mask = idx & np.isfinite(d) & (good > 0.5 if name == "2019-23" else True)
            a, b = abs(d[mask]), abs(d[mask] - cut[mask])
            if not a.size:
                continue
            rec.append(
                {
                    "name": name,
                    "n": int(a.size),
                    "before": p(a),
                    "after": p(b),
                    "mae": [round(float(a.mean()), 4), round(float(b.mean()), 4)],
                    "better": round(float((a > b).mean()), 4),
                }
            )
        return rec

    def box(x0, x1, y0, y1):
        return (x > x0) & (x < x1) & (y > y0) & (y < y1)

    records = {
        key: stat(mask)
        for key, mask in {
            "changed": change,
            "seed": support,
            "edge": change & ~support,
            "large": abs(cut) > 0.137,
            "south": change & box(477, 599, 1372, 1410),
            "lower": change & box(477, 599, 1546, 1576),
            "north": change & box(478, 596, 1577, 1611),
        }.items()
    }
    for rowcheck in records["changed"]:
        print(rowcheck)
    summary = {
        "stats": records,
        "nFine": int(k.sum()),
        "nSeeds": int(support.sum()),
        "nGridChanged": int(change.sum()),
        "nAdded": int((corrected > 0).sum()),
        "dMax": float(corrected.max()),
        "dMin": float(corrected.min()),
        "slope": float(np.max(np.hypot(*np.gradient(corrected, 0.5)))),
        "height": p(localh[k]),
        "hMinMax": [float(np.min(localh[k])), float(np.max(localh[k]))],
        "en": [w, e, s, n],
        "netM3": float(corrected.sum() * 0.25),
        "sha": hashlib.sha256(off.tobytes()).hexdigest(),
    }
    save("geometry", summary)
    return row


def reconstruct():
    # Use the pinholes solved for the full plates even if the image is a chip.
    # Restore the shared film loader and its cameras on exit.
    cameras = {
        str(r["plate"]): {"native_projection": r["M"]}
        for r in json.loads((B / "northern-cameras.json").read_bytes())
        if r["plate"] in (3638, 3639)
    }
    with patch.dict(st.cams, cameras), patch.object(st, "photo", photo):
        for i, j in stereo_pairs:
            run(i, j)
    pgc()
    grid = pgcgrid()
    save("align", [align(k, grid) for k in pairs])
    convert(*anchors())
