"""Bridge the 4 m and 20 m tide grids using the repeated edges on three years of film."""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np

from coast19 import read
from field19 import Ground, data, ortho, out, sample, step


def photo(Q, k):
    P, image = data(Q, k)
    pix = Q @ P[:, :3].T + P[:, 3]
    u, v, d = pix.transpose(2, 0, 1)
    return sample(image, u / d - 0.5, v / d - 0.5, cv2.INTER_LINEAR).astype("f")


def cape():
    g = Ground(True)
    g.details([json.loads(Path("tidepatch.json").read_text())])
    e, n, r, b = 60, 2920, 640, 2420
    Q = g.points(e, r + 1, b, n + 1, 2.0)[::-1].copy()
    x, y, h = Q.transpose(2, 0, 1)
    ny, nx = h.shape

    def low(v, s):
        return cv2.GaussianBlur(np.float32(v), (0, 0), s / 2.0)

    jul = ortho(Q, "2023")[:, :, 0]
    aug = read(Q, "20230813")[:, :, 0]
    old = ortho(Q, "1991")
    a = photo(Q, 5631)
    c = photo(Q, 3638)
    # Use repeated luminance boundaries, not individual waves or the
    # inverted tone of a deep shadow, to refine the partially wet lip.
    pale = step(42.0, 97.0, low(old, 1.75))
    first = step(88.0, 158.0, low(a, 2.25))
    other = step(98.0, 149.0, low(c, 2.25))
    fresh = 0.53 * step(14.0, 36.0, jul) + 0.47 * step(15.0, 43.0, aug)
    bright = 0.43 * pale + 0.17 * first + 0.17 * other + 0.23 * fresh
    support = step(1.5, 0.25, abs(h))
    form = low(h, 4.7)
    fade = step(2.0, 24.0, np.minimum.reduce([x - e, r - x, n - y, y - b]))
    near = step(14.0, 6.0, h) * step(-2.4, -0.66, h)
    lip = step(1.8, 0.2, h) * step(-1.8, -0.38, h)
    shingle = step(2.7, 1.22, h)
    grade = np.hypot(*np.gradient(h, 2.0))
    wall = step(0.081, 0.415, grade)
    # Blend out the 20 m corners at the northern tip, constrained by
    # the independently lit 1991 beach and both 1950s exposures.
    smooth = np.clip(form - h, -0.58, 0.65)
    level = h + (0.659 + 0.09 * support) * smooth * shingle
    level += lip * 1.48 * (bright - 0.43)

    # Variance visible on multiple dates modulates the displacement.
    # These low, sub-metre estimates do not identify individual rocks.
    def signal(v, offset):
        value = np.log(low(v, 0.83) + offset)
        high = value - low(value, 3.8)
        return high, low(abs(high), 2.6)

    hf1, t1 = signal(a, 42.0)
    hf2, t2 = signal(c, 42.0)
    hf3, t3 = signal(old, 56.0)
    rough = step(0.012, 0.098, np.minimum(0.91 * t1 + 0.67 * t2, 1.5 * t3))
    p = 0.41 * hf1 + 0.58 * hf2 + 0.43 * hf3
    wet = step(0.098, 0.79, np.minimum(pale, 0.48 * first + 0.52 * other))
    strength = np.maximum(wall, 0.82 * shingle) * (0.47 + 0.53 * wet)
    bulge = np.tanh(7.48 * low(p, 0.94))
    relief = (0.35 + 0.56 * rough) * strength
    level += bulge * relief
    level += 0.29 * wall * np.clip(h - low(h, 4.0), -0.59, 0.71)
    # The surrounding dry heights and the seabed are immutable.
    modify = fade * near * np.maximum(step(2.9, 0.9, h), wall)
    delta = np.rint(np.clip(modify * (level - h), -1.17, 1.17) / 0.02).astype("i1")
    height = h + delta * 0.02
    for wet in (False, True):
        on = np.uint8((height <= 0.0) == wet)
        _, labels, stats, _ = cv2.connectedComponentsWithStats(on, connectivity=4)
        reject = (stats[:, 4] < 11)[labels] & (labels != 0) & (fade > 0.7)
        target = np.where(wet, 0.069, -0.069)
        change = np.rint(np.clip(target - h, -1.19, 1.19) / 0.02).astype("i1")
        delta[reject] = change[reject]
    assert not any(v.any() for v in (delta[0], delta[-1], delta[:, 0], delta[:, -1]))
    patch = {
        "kind": "northern-cape",
        "parent": 1,
        "insets": [2],
        "e": e,
        "n": n,
        "pitch": 2,
        "nx": nx,
        "ny": ny,
        "unit": 0.02,
        "offsets": base64.b64encode(zlib.compress(delta.tobytes(), 9)).decode(),
    }
    g.details([patch])
    T = g.height(x, y)
    assert np.max(abs(T - h - delta * 0.02)) < 2e-6
    raised = (T > 0) & (h <= 0)
    lowered = (T <= 0) & (h > 0)
    print(
        "changed",
        np.count_nonzero(delta),
        "raised",
        raised.sum(),
        "lowered",
        lowered.sum(),
        "range",
        np.round(np.percentile(T - h, [0, 0.5, 5, 95, 99.5, 100]), 2),
    )
    for v, idx in [("raised", raised), ("lowered", lowered)]:
        for name, f in [("jul", jul), ("aug", aug), ("old", old), ("57", a), ("59", c)]:
            print(v, name, np.percentile(f[idx], [10, 50, 90]).round(1))
    for name, H in [("capeold", h), ("capenew", T)]:
        out(
            np.where(H < 0.0, 0.0, 44.0 + 92.0 * np.sqrt(np.clip(H, 0.0, 3.0))),
            name,
            582,
        )
    out(
        np.dstack(
            [
                np.maximum(T - h, 0.0) * 198,
                np.maximum(T, 0.0) * 47,
                np.maximum(h - T, 0.0) * 212,
            ]
        ),
        "capedelta",
        582,
    )
    Path("capepatch.json").write_text(json.dumps(patch, separators=(",", ":")))
    return patch


if __name__ == "__main__":
    cape()
