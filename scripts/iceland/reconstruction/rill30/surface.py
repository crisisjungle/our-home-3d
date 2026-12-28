"""Sub-metre hillocks and incised drainage under the fence.

Only use intersecting estimates after removing differences in datum and
image position. Preserve the contemporary access road, and the 25 cm
tread calibrated on the uphill photograph. Units east, north, up (m).
"""

import json
from itertools import combinations, pairwise

import cv2
import numpy as np
from rays import ROOT, W, film, lookup, project
from swales import KEYS, blur, ramp, relative_relief
from volume import BOUNDS, STEP, points, sample

# Coarse displacement of scan groups (north-down rows / east-right columns).
# Compare relative relief on the rock band and local tone around the road.
ALIGN = {78: (0, -2), 83: (0, 0), 93: (0, 0)}
BOX = (-60, 548, 64, 320)


def on(year, field, reverse=False):
    a, b = ALIGN[year]
    return np.roll(field, (-a, -b) if reverse else (a, b), axis=(0, 1))


def crop(x):
    w, n, e, s = BOX
    x0, y0 = int((w - BOUNDS[0]) / STEP), int((BOUNDS[1] - n) / STEP)
    return x[y0 : y0 + int((n - s) / STEP) + 1, x0 : x0 + int((e - w) / STEP) + 1]


def lane(x, y):
    data = json.loads((ROOT / "web/iceland/map.json").read_text())
    ans = np.full_like(x, 100)
    for k, _, line in data["roads"]:
        if k not in (169284109, 1197736446):
            continue
        for (a, b), (c, d) in pairwise(line):
            u, v = c - a, d - b
            t = np.clip(((x - a) * u + (y - b) * v) / (u * u + v * v), 0.0, 1.0)
            ans = np.minimum(ans, np.hypot((x - a) - u * t, (y - b) - v * t))
    return ans


def taper(p):
    e, n, _z = p.transpose(2, 0, 1)
    edge = np.minimum.reduce([e - BOX[0], BOX[1] - n, BOX[2] - e, n - BOX[3]])
    tread = np.maximum.reduce([-12.0 - e, n - 516.0, e - 44.0, 428.0 - n])
    roadside = lane(e, n)
    return (
        ramp(0.52, 5.0, edge) * ramp(0.45, 3.3, tread) * ramp(3.5, 7.0, roadside)
    ).astype("f")


def local(p):
    return {y: relative_relief(sample(y, p)) for y in KEYS}


def estimate(sol):
    total, den = np.zeros((2, *sol[83][0].shape), "f")
    corr = {year: [on(year, s) for s in parts[1:]] for year, parts in sol.items()}
    for i, j in combinations(sol, 2):
        a, w = corr[i]
        b, v = corr[j]
        wt = np.sqrt(w * v) * (1.0 - ramp(0.16, 0.55, abs(a - b)))
        delta = 0.5 * (a + b) + 0.20 * (a - b) * ((i == 83) - (j == 83))
        total += wt * np.clip(delta, -0.68, 0.68)
        den += wt
    return blur(total / np.maximum(den, 0.84), 0.65), np.minimum(1.0, den)


def median(a, use):
    return round(float(np.median(a[use])), 5)


def check(p, base, sol):
    """Leave the last 1978 frame out of all measured elevations. Also skip
    1978 entirely and compare to the 1983 and 1993 result alone. Reproject
    each surface at the same smoothed local datum and with the same mask.
    """
    admissible = base > 0.94
    s = sol[78]
    cams = [film(k) for k in KEYS[78]]

    def box(x):
        return cv2.boxFilter(x, cv2.CV_32F, (11, 11))

    def ncc(h):
        pt = p.copy()
        pt[:, :, 2] += s[0] + on(78, h, True)
        stats = []
        for m, frame in cams:
            a = lookup(frame, project(m, pt)).astype("f")
            mean = box(a)
            dev = np.sqrt(np.maximum(2.0, box(a * a) - mean * mean + 2.0))
            ok = box(((a > 18) & (a < 251)).astype("f")) > 0.999
            stats.append((a, mean, dev, ok))
        score = 0
        count = 0
        b, bm, bd, use = stats[-1]
        for a, am, ad, valid in stats[:-1]:
            score = score + (box(a * b) - am * bm) / (ad * bd) * valid
            count = count + valid.astype("f")
        return on(78, score / np.maximum(1.0, count)), on(78, use & (count >= 2.0))

    before, bmask = ncc(0.0 * base)
    report = {}
    for name, flights in [("without_1978", [83, 93]), ("all", [83, 93, 78])]:
        h, w = estimate({y: sol[y] for y in flights})
        after, amask = ncc(base * h)
        use = admissible & amask & bmask & (w > 0.35) & (on(78, s[2]) > 0.38)
        report[name] = {
            "samples": int(use.sum()),
            "ncc": [median(x, use) for x in (before, after)],
            "mean_ncc": [round(float(x[use].mean()), 5) for x in (before, after)],
            "median_abs_dz": [
                median(abs(h0 - on(78, s[1])), use) for h0 in (0.0 * base, h)
            ],
        }
    return report


def ground():
    p = points()
    sol = local(p)
    base = taper(p)
    d, w = estimate(sol)
    return p, base, d * base, w, sol


if __name__ == "__main__":
    p, base, h, w, s = ground()
    j = check(p, base, s)
    print(j)
    kept = (base > 0.5) & (w > 0.35)
    print(int(kept.sum()), np.round(np.percentile(h[kept], [0, 10, 50, 90, 100]), 4))
    print("board height samples")
    for e in (-19, -18, -17):
        print(
            e, np.round(p[394:406:2, (92 + e) * 2, 2] + h[394:406:2, (92 + e) * 2], 2)
        )
    clip = crop(h)
    cv2.imwrite(
        str(W / "dz.png"),
        cv2.applyColorMap(
            np.uint8(np.clip(127.0 + clip * 220, 0, 255)), cv2.COLORMAP_TURBO
        ),
    )
    (W / "holdout.json").write_text(json.dumps(j, indent=2) + "\n")
