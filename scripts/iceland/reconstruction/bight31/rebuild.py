"""Reproject the surveyed bay lip on the engine's local ENU triangles.

The base sea level remains fixed. The old 4 m cell staircase is filtered
within its positional uncertainty at the waterline. Only
ground elevations with repeated support above both summer water levels
are used. On the lower edge, dark wet grit, open shingle, cut turf and
grass have separate masks. 1975 and oblique photographs check the result.
"""

import base64
import hashlib
import itertools
import json
import os
import zlib
from pathlib import Path

import cv2
import numpy as np
from field19 import step
from geo import ROOT
from scipy.ndimage import (
    distance_transform_edt,
    gaussian_filter,
    label,
    map_coordinates,
)
from scipy.stats import spearmanr

from profile31 import B, Ground, film, survey


def smooth(x, s):
    return gaussian_filter(np.float32(x), s, mode="nearest")


def enc(x):
    return base64.b64encode(
        zlib.compress(np.ascontiguousarray(x).tobytes(), 9)
    ).decode()


def avg(a, ok, s):
    return smooth(np.where(ok, a, 0), s) / np.maximum(smooth(ok, s), 0.0003)


def pack(p):
    name = Path("runtime/bight.json")
    name.parent.mkdir(exist_ok=True)
    name.write_text(json.dumps(p, separators=(",", ":")) + "\n")
    return hashlib.sha256(name.read_bytes()).hexdigest()


def main():
    v = (
        dict(np.load("observations.npz"))
        if Path("observations.npz").exists()
        else survey()
    )
    E0, N0 = 380, 948
    n, e = np.mgrid[N0:303:-1, E0:791:1].astype("f")
    g = Ground(True)
    h = g.height(e, n)
    coords = np.stack([(1032.0 - n) / 2, (e - 376.0) / 2])

    def m(a):
        return map_coordinates(a.astype("f"), coords, order=1, mode="nearest")

    jul, aug = m(v["jul"][:, :, 0]), m(v["aug"][:, :, 0])
    dry = (jul > 45) & (aug > 47)
    quality = (v["c"] >= 4) & (v["d"] < 0.46)
    # The RGB threshold is only for gravel. Uphill, a dark meadow may also
    # be a valid support. Reject ambiguous cells on both sides of the sea.
    use = quality & (
        (v["h"] > 3.2) | ((v["jul"][:, :, 0] > 45) & (v["aug"][:, :, 0] > 47))
    )
    use &= (v["m"] > 0.68) & (v["h"] > 0.32)
    agreement = m(use)
    diff = m(np.where(use, v["m"] - v["h"], 0)) / np.maximum(0.01, agreement)
    strong = (agreement > 0.98) & ((h > 3.2) | dry) & (h > 0.32)
    # A supporting group on each 2 m node contributes at most 0.88 m.
    # Do not project a modern datum onto the low-tide exposure of a 1991 photograph.
    residual = np.clip(diff, -0.88, 0.88)
    support = step(0.19, 0.84, smooth(strong, 1.24))
    proposed = avg(residual, strong, 1.24) * support
    land = h > 0
    distance = distance_transform_edt(land) - distance_transform_edt(~land)
    extent = (
        step(380.0, 399.0, e)
        * step(790.0, 774.0, e)
        * step(326.0, 350.0, n)
        * step(940.0, 899.0, n)
    )
    extent *= step(18.0, 12.0, h) * step(-1.0, -0.45, h) * step(36.0, 22.0, distance)
    proposed *= extent * step(0.14, 1.33, h) * step(12.0, 6.0, h)
    pos = np.stack([e, n, h + proposed], axis=2)
    f1, f2, independent = [film(pos, k).astype("f") for k in (7654, 7655, 7726)]
    # Local high-pass signals are relative luminance, not a colour texture.
    # 7655 is a brighter scan, so centre each flight footprint separately.
    a = f1 - 185
    b = f2 - 205
    fine1 = a - smooth(a, 4.1)
    fine2 = b - smooth(b, 4.1)
    blend = step(41.0, 9.0, abs(fine1 - fine2))
    signal = np.clip((fine1 + fine2) / 55.0, -1.0, 1.0) * blend
    common = smooth(0.5 * (a + b), 1.85)
    side = step(2.0, 35.0, common)
    # The abrupt landward edge above the bright mineral strip coincides with
    # detached scarps on the two air negatives. Exclude the waterside edge.
    ny, nx = np.gradient(smooth(h + proposed, 1.05))
    incline = np.hypot(nx, ny)
    fy, fx = np.gradient(common)
    front = np.maximum(0.0, -(nx * fx + ny * fy) / np.maximum(0.06, incline))
    fresh = step(1.0, 3.15, h) * step(9.8, 5.45, h) * step(22.0, 11.0, distance)
    cut = (
        fresh
        * step(0.12, 0.42, incline + 0.09 * step(1.5, 11.0, front))
        * (0.36 + 0.64 * step(-16.0, 23.0, common + 14.0 * signal + 2.9 * front))
    )
    scarp = smooth(cut, 0.71) * extent
    # Slightly sharpen the existing lip without moving the grass track.
    # Only a supported slope discontinuity gets this sub-metre sharpening.
    z = h + proposed
    sharp = step(0.4, 0.82, support) * step(1.05, 2.1, h) * step(13.0, 6.0, h) * extent
    proposed += sharp * np.clip(0.83 * (z - smooth(z, 2.8)), -0.31, 0.31)
    # The old 4 m signed mask has a one-post sawtooth along the diagonal
    # shore. Fair this contour inside the two summer envelopes, not the
    # water elevations in the DEM. A one-metre apparent shift in this zone
    # may simply result from a tide. Retain the existing local datum.
    fair = smooth(distance, 2.65)
    low = step(-1.0, -0.39, h) * step(1.68, 0.49, h) * extent
    low *= step(34.0, 53.0, jul) * step(36.0, 56.0, aug)
    beach = 0.243 * fair + 0.044 * signal
    proposed = proposed * (1.0 - low) + low * np.clip(beach - h, -0.59, 0.59)
    # Patches of bright grit on the two scans break the lip at intervals.
    # Sharpen only where nearby repeated elevations agree.
    cusp = step(2.0, 18.0, front) * step(0.12, 0.27, incline)
    localFront = smooth(cusp * step(0.29, 0.78, support), 0.95)
    reliefCut = step(0.7, 1.5, z) * step(7.8, 5.1, z)
    proposed += np.clip(-0.44 * signal * localFront, -0.32, 0.32) * extent * reliefCut
    # Offset the stylised cut from the mapped 1.26 m hiking trail. The
    # trail renderer spans up to 3.35 m between samples. A compact C1
    # relaxation avoids one-metre ridges crossing the walking surface.
    path = next(
        p
        for i, w, p in json.loads((ROOT / "web/iceland/map.json").read_bytes())["roads"]
        if i == 174192948
    )
    near = np.full_like(h, 40.0)
    for (x, y), (X, Y) in itertools.pairwise(path):
        if max(y, Y) < 300 or min(y, Y) > 965 or max(x, X) < 370:
            continue
        dx, dy = X - x, Y - y
        t = np.clip(
            ((e - x) * dx + (n - y) * dy) / max(0.01, dx * dx + dy * dy), 0.0, 1.0
        )
        near = np.minimum(near, np.hypot(e - x - dx * t, n - y - dy * t))
    track = step(4.35, 0.99, near) * extent * step(1.0, 2.0, h)
    relax = smooth(h + proposed, 1.8) - h
    proposed += track * np.clip(relax - proposed, -0.36, 0.36)
    # Fair any one-post shoulder where dry repeat data gives way to the
    # tide-referenced shingle. Preserve the measured relief inland.
    soft = step(-1.0, -0.27, h) * step(2.7, 1.6, h) * extent
    proposed += (
        0.64 * soft * np.clip(smooth(h + proposed, 1.13) - h - proposed, -0.39, 0.39)
    )
    scarp *= 0.58 + 0.59 * step(-0.14, 0.3, signal + 0.74 * localFront)
    scarp = np.maximum(scarp, 1.16 * localFront * fresh * extent) * (1.0 - 0.92 * track)
    distance = fair
    # The exposed pebble line changes width on the two dates. Avoid the
    # brushier inland surfaces even where the film has high local contrast.
    mineral = (
        step(0.01, 1.7, h)
        * step(5.18, 2.37, h + 0.29 * signal)
        * step(21.0, 9.0, distance)
    )
    band = step(53.0, 76.0, 0.54 * jul + 0.46 * aug)
    gravel = extent * np.maximum(
        0.87 * step(3.05, 1.36, h) * step(13.0, 7.0, distance),
        mineral * (0.34 + 0.36 * side + 0.34 * band),
    )
    gravel = np.maximum(gravel, extent * scarp * (0.28 + 0.24 * side)) * (
        1.0 - 0.92 * track
    )
    # On both surveys the lowest meadow above the shingle is darker than
    # the face of the cut. Keep this as a separate signal so the daylight
    # can reach the shingle without bleaching the grassy lip above it.
    slab = extent * step(1.8, 4.0, h) * step(15.0, 7.0, h) * step(35.0, 19.0, distance)
    slab *= 0.43 + 0.31 * step(0.144, 0.34, incline) + 0.23 * step(5.0, -27.0, common)
    # The cut backs up against the verge in irregular pockets, not along
    # the full edge. Small slope breaks at the crest project onto the two
    # 1991 negatives. Retain only their supported crest/trough direction.
    rim = signal - smooth(signal, 2.76)
    supportRim = step(0.16, 0.59, scarp) * step(0.48, 0.86, support) * (1.0 - track)
    proposed -= supportRim * np.clip(0.71 * rim, -0.25, 0.25)
    proposed = np.clip(proposed, -1.33, 1.33)
    # The solar side of a low dry beach is paler. Under shadow this is
    # deliberately reduced by the runtime lighting rather than baked in.
    relief = np.clip(
        (
            0.42 * signal
            + 0.13 * step(14.0, 20.0, common)
            - 0.12 * step(-9.0, -34.0, common)
        ),
        -0.5,
        0.5,
    )
    data = np.stack(
        [
            np.clip(gravel, 0, 1),
            np.clip(1.26 * scarp, 0, 1),
            np.clip(slab, 0, 1),
            relief + 0.5,
        ],
        -1,
    )
    data = np.rint(31 * data).astype("u1")
    data[(data[:, :, :3].max(2) == 0), 3] = 16
    data[:, :, :3][data[:, :, :3] < 2] = 0
    # Keep two narrow rectangular grids independent of the summit and toe
    # grids. The longitudinal join retains both the position and slope.
    mask1 = step(524.0, 534.0, e) * step(428.0, 446.0, n) * step(748.0, 736.0, n)
    mask2 = step(788.0, 778.0, e) * step(608.0, 620.0, n) * step(944.0, 928.0, n)
    cross = step(680.0, 688.0, e)
    alpha = mask1 * (1.0 - cross) + mask2 * cross
    # At the corner of the pair, enforce zero increments on every external edge.
    alpha *= np.where(n <= 608, step(684.0, 678.0, e), 1.0)
    alpha *= np.where(n >= 748, step(684.0, 690.0, e), 1.0)
    alpha *= np.where(e <= 684, step(748.0, 738.0, n), step(608.0, 620.0, n))
    # The common segment does not overlap the measured shore at either end.
    alpha *= step(18.0, 15.0, h)
    ticks = np.rint(proposed * alpha / 0.0125)
    assert abs(ticks).max() <= 127
    dh = ticks.astype("i1")
    afterH = h + dh * 0.0125
    assert (h[dh != 0] >= -1.0).all() and (h[dh != 0] <= 18.0).all()
    assert label(h > 0)[1] == label(afterH > 0)[1]
    assert label(h <= 0)[1] == label(afterH <= 0)[1]
    tideChange = (h > 0) != (afterH > 0)
    tiles = []
    for x, y, nx1, ny1 in [(524, 748, 161, 321), (684, 944, 105, 337)]:
        arr = dh[N0 - y : N0 - y + ny1, x - E0 : x - E0 + nx1]
        assert arr.shape == (ny1, nx1)
        assert not (arr[0].any() or arr[-1].any())
        if x == 524:
            assert not (arr[:, 0].any() or arr[141:, -1].any())
        if x == 684:
            assert not (arr[:197, 0].any() or arr[:, -1].any())
        tiles.append(
            {
                "kind": "bight",
                "e": x,
                "n": y,
                "nx": nx1,
                "ny": ny1,
                "pitch": 1,
                "parent": 2,
                "offsets": enc(arr),
                "unit": 0.0125,
            }
        )
    # Verify the seam explicitly. N608..748 is the overlap.
    left = np.frombuffer(
        zlib.decompress(base64.b64decode(tiles[0]["offsets"])), dtype="i1"
    ).reshape(321, 161)
    right = np.frombuffer(
        zlib.decompress(base64.b64decode(tiles[1]["offsets"])), dtype="i1"
    ).reshape(337, 105)
    assert np.array_equal(left[:141, -1], right[196:, 0])
    assert not (left[141:, -1].any() or right[:196, 0].any())
    affected = dh != 0
    # For all rows including the pre-existing half-metre southern terrain,
    # the mineral and cliff traces are stored only over the surveyed coastal belt.
    compact = np.where(data[:, :, :3].max(2, keepdims=True) > 0, data, 0).astype("u1")
    d = {
        "tiles": tiles,
        "field": {
            "e": E0,
            "n": N0,
            "nx": e.shape[1],
            "ny": e.shape[0],
            "cells": enc(compact),
        },
    }
    runtime = pack(d)
    belt = (h > 0.22) & (h < 9.3) & (distance < 19) & (e > 525) & (e < 782) & (n < 903)
    seamcheck = (e >= 684) & (n >= 608) | (e >= 524) & (n >= 428) & (n <= 748)
    eligible = belt & seamcheck & strong
    # Descriptive in-sample error. Other seasons are checked separately.
    before = np.abs(diff[eligible])
    after = np.abs((diff - 0.0125 * dh)[eligible])
    idx = (distance > 0) & (distance < 25) & (extent > 0.6)

    def stats(a):
        return {
            "p50": round(float(np.median(a)), 4),
            "mae": round(float(np.mean(a)), 4),
            "p90": round(float(np.percentile(a, 90)), 4),
        }

    def corr(a, b):
        return round(float(spearmanr(a[idx], b[idx]).statistic), 4)

    report = {
        "tidal_nodes_switched": int(tideChange.sum()),
        "epochs": json.loads((B / "north17/survey.json").read_bytes())["dem_ids"],
        "strong_nodes": int(use.sum()),
        "area_nodes": int(use.size),
        "fit_nodes": int(eligible.sum()),
        "changed": int(affected.sum()),
        "delta_m": [float(dh.min() * 0.0125), float(dh.max() * 0.0125)],
        "fitted_m_before": stats(before),
        "fitted_m_after": stats(after),
        "intensity_rank_correlation": {
            "pair": corr(f1, f2),
            "other_year": corr(0.5 * (a + b), independent),
        },
        "cells": int(idx.sum()),
        "cover": int((compact[:, :, 0] > 8).sum()),
        "scarp": int((compact[:, :, 1] > 8).sum()),
        "runtime_sha256": runtime,
        "bytes": Path("runtime/bight.json").stat().st_size,
    }
    print(json.dumps(report, indent=1))
    Path("survey.json").write_text(json.dumps(report, indent=1) + "\n")
    if os.getenv("INSPECT"):
        Path("verify").mkdir(exist_ok=True)
        for name, preview in [
            ("sand", np.dstack([gravel, scarp, slab])),
            (
                "elevation",
                np.dstack(
                    [
                        np.maximum(0, proposed),
                        0.2 * np.maximum(0, h),
                        np.maximum(0, -proposed),
                    ]
                ),
            ),
        ]:
            cv2.imwrite(
                "verify/" + name + ".png", np.uint8(np.clip(preview * 239.0, 0, 255))
            )


if __name__ == "__main__":
    main()
