"""Fit only the upper intertidal surface supported by summer satellite and direct terrain observations."""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np

from field19 import Ground, I, ortho, out, rio, sample, step


def read(Q, date):
    with rio.open(I / f"ortho/{date}_visual.tif") as f:
        u = (Q[:, :, 0] - f.bounds.left) / f.res[0] - 0.5
        v = (f.bounds.top - Q[:, :, 1]) / f.res[1] - 0.5
        return sample(f.read([1, 2, 3]).transpose(1, 2, 0), u, v).astype("f")


def tide():
    raw = np.load("maritime.npz")
    x, y, h, z, c, m = [raw[k] for k in ("x", "y", "h", "z", "c", "m")]
    Q = np.stack([x, y, h], 2)
    jul = ortho(Q, "2023")[:, :, 0]
    aug = read(Q, "20230813")[:, :, 0]
    o = ortho(Q, "1991")
    # Ground surface above the locally high tide photographed in July,
    # below the contemporary dry grass. Do not transfer offshore returns.
    valid = ((c >= 4) & (m < 0.46)).astype("f")

    def low(v, s):
        return cv2.GaussianBlur(np.float32(v), (0, 0), s / 2.0)

    mass = low(valid, 4.3)
    guide = low(z * valid, 4.3) / np.maximum(mass, 0.001)
    area = step(-560.0, -512.0, x) * step(88.0, 5.0, x)
    area *= step(2160.0, 2236.0, y) * step(2796.0, 2768.0, y)
    strength = area * step(0.08, 0.41, mass) * step(5.9, 3.5, h)
    sand = step(40.0, 84.0, jul) * step(42.0, 77.0, aug)
    bright = step(76.0, 153.0, low(o, 6.0))
    confidence = step(0.078, 0.72, sand * (0.75 + 0.25 * bright))
    # The summer water level is estimated inside the intertidal
    # column, not extrapolated over open sea or used as a height datum.
    exposed = step(0.72, 1.48, guide) * confidence
    front = guide - 0.97 * step(4.35, 1.42, guide)
    front = front + (0.19 * exposed - 0.22 * (1.0 - confidence)) * step(
        2.2, 1.14, guide
    )
    front = np.maximum(-0.65, front)
    # Retain the deep inlet wherever both summer dates lack evidence
    # of an exposed surface. The observed pale arc is bounded to land
    # above the partial-tide threshold on the 2 m stereo grid.
    dry = (guide > 1.01) & (jul >= 51.0) & (aug >= 48.0)
    front = np.where(dry, front, np.minimum(-0.16, front))
    front = low(front, 3.2)
    reach = step(0.062, 0.43, low(exposed, 11.0))
    reach = np.maximum(step(-2.8, -0.3, h), reach)
    Z = h + strength * reach * (front - h)
    # Reject residual sub-cell puddles in sand, without filling channels
    # connected to the sea.
    for wet in (True, False):
        on = np.uint8((Z < 0.0) == wet)
        _, labels, stats, _ = cv2.connectedComponentsWithStats(on, connectivity=4)
        keep = (stats[:, 4] < 88)[labels] & (labels != 0) & (area > 0.93)
        Z[keep] = (
            np.maximum(0.13, low(Z, 8.0))[keep]
            if wet
            else np.minimum(-0.12, low(Z, 8.0))[keep]
        )
    # Fade the asymmetric toe where the previous upper-shore estimate
    # meets the corrected flat.
    soften = (
        step(2.0, 0.65, abs(Z))
        * step(0.02, 0.7, area)
        * step(0.08, 0.49, low(valid, 8.0))
    )
    Z += 0.62 * soften * (low(Z, 3.5) - Z)
    # The project surface is sampled on 4 metre vertices. Every value is
    # relative to the same grid so all adjoining seams stay unchanged.
    e, n, nx, ny = -580, 2796, 185, 161
    gy, gx = np.mgrid[n : n - ny * 4 : -4, e : e + nx * 4 : 4]
    j, i = (2800 - gy) // 2, (gx + 640) // 2
    prev = h[j, i]
    change = np.clip((Z - h)[j, i], -2.2, 6.3)
    delta = np.rint(change / 0.05).astype("i1")
    level = prev + 0.05 * delta
    _count, labels, stats, _ = cv2.connectedComponentsWithStats(
        np.uint8(level >= 0.0), connectivity=4
    )
    detached = (stats[:, 4] < 180)[labels] & (labels != 0) & (gy > 2310) & (gx < -46.0)
    detached &= (gy < 2788) & (gx > -556.0)
    delta[detached] = np.floor((-0.15 - prev[detached]) / 0.05).astype("i1")
    assert not any(v.any() for v in (delta[0], delta[-1], delta[:, 0], delta[:, -1]))
    patch = {
        "kind": "northern-shingle",
        "parent": 2,
        "e": e,
        "n": n,
        "pitch": 4,
        "nx": nx,
        "ny": ny,
        "unit": 0.05,
        "offsets": base64.b64encode(zlib.compress(delta.tobytes(), 9)).decode(),
    }
    g = Ground(True)
    before = g.height(gx, gy)
    assert np.max(abs(before - prev)) < 0.0001
    g.details([patch])
    T = g.height(gx, gy)
    assert np.max(abs(T - prev - delta * 0.05)) < 1e-5
    raised = (T > 0) & (prev <= 0)
    lowered = (T <= 0) & (prev > 0)
    a = g.height(x, y)
    out(np.where(a < 0, 0, 28 + np.sqrt(np.clip(a, 0, 20)) * 46), "coastnew")
    out(np.where(h < 0, 0, 28 + np.sqrt(np.clip(h, 0, 20)) * 46), "coastold")
    out(
        np.dstack(
            [
                np.maximum(a - h, 0.0) * 45,
                np.maximum(a, 0.0) * 26,
                np.maximum(h - a, 0.0) * 86,
            ]
        ),
        "coastdelta",
    )
    print(
        "changed",
        np.count_nonzero(delta),
        delta.min(),
        delta.max(),
        "raised",
        raised.sum(),
        "lowered",
        lowered.sum(),
    )
    for label, f in [("raised", raised), ("lowered", lowered)]:
        if f.sum() > 0:
            print(
                label,
                [
                    (name, np.percentile(t[j, i][f], [0.5, 5, 50, 95]).round(2))
                    for name, t in (
                        ("alt", z),
                        ("support", c),
                        ("mad", m),
                        ("jul", jul),
                        ("aug", aug),
                        ("91", o),
                    )
                ],
            )
    Path("tidepatch.json").write_text(json.dumps(patch, separators=(",", ":")))
    return patch


if __name__ == "__main__":
    tide()
