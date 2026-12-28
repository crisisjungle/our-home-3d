"""Measure the surviving gravel drive above the entrance fan.

Fit the cross-sections on the camera rise. Earlier film only confirms
that a road ran along this slope, not the present edges or carriageway.
"""

import json

import cv2
import numpy as np
from frost import FIT
from rays import ROOT, G, W, camera, image, lookup, project
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from surface import BOUNDS, BOX, STEP, crop
from swales import ramp

IDS = (1197736446, 169284109)
PICKS = np.arange(321.0, 473.0)
RANGE = np.arange(-11.0, 6.01, 0.125)


def reference():
    streets = json.loads((ROOT / "web/iceland/map.json").read_text())["roads"]
    pts = {k: np.array(line) for k, _, line in streets if k in IDS}
    x, n = np.vstack([pts[IDS[0]], pts[IDS[1]][1:]]).T
    return PchipInterpolator(n, x)


def profiles(dz, keys):
    lane = reference()
    x, n = np.meshgrid(RANGE, np.arange(319.0, 475.01, 0.25))
    e = lane(n) + x
    z = G.height(e, n) + map_coordinates(
        dz, [(BOUNDS[1] - n) / STEP, (e - BOUNDS[0]) / STEP], order=1
    )
    xyz = np.stack((e, n, z), -1)
    scores = []
    for k in keys:
        m, im = image("C" + str(k))
        b, g, r = lookup(im, project(m, xyz)).astype("f").transpose(2, 0, 1)
        y = 0.211 * r + 0.715 * g + 0.074 * b
        outside = (abs(x + 2.7) > 5) & (b > 3.0) & (b < 65.0)
        total = gaussian_filter1d(outside.sum(1).astype("f"), 19)[:, None]
        avg = gaussian_filter1d((outside * b).sum(1), 19)[:, None] / np.maximum(
            1.0, total
        )
        dark = ramp(-0.5, 10.0, b - avg)
        frost = ramp(-22.0, 2.0, b - r)
        tone = ramp(24.0, 48.0, y)
        hit = dark * tone * (1.0 - frost)
        score = gaussian_filter(hit, (4.1, 1.8))[8:-8:4]
        scores.append(score)
    return np.median(scores, axis=0)


def midpoints(a):
    # Jointly score the compacted centre and the falloff on both edges.
    lane = reference()
    r = RANGE
    x = np.arange(-6.0, 4.01, 0.1)[:, None]
    dr = np.arange(1.78, 2.63, 0.08)
    scale = np.hypot(1.0, lane(PICKS, 1))
    raw = []
    for y, profile, k in zip(PICKS, a, scale):

        def f(d, profile=profile):
            return np.interp(d, r, profile)

        w = dr[None, :] * k
        A = x - w
        B = x + w
        edge = f(A + 0.56) + f(B - 0.56) - f(A - 0.56) - f(B + 0.56)
        inner = f(x) + 0.61 * (f(x - 0.55 * w) + f(x + 0.55 * w))
        outer = f(A - 1.13) + f(B + 1.13)
        score = edge + 0.63 * inner - 0.263 * outer - 0.49 * (2.21 - w / k) ** 2
        i, j = np.unravel_index(score.argmax(), score.shape)
        raw.append([y, x[i, 0], dr[j], score[i, j]])
    return np.asarray(raw)


def fit(points):
    _n, x, w, q = points.T
    stable = ramp(0.81, 1.96, q)

    def smooth(v, prior, weight):
        return least_squares(
            lambda a: np.r_[
                stable * (v - a),
                np.diff(a) * weight,
                np.diff(a, n=2) * weight * 6.0,
                (a - prior) * 0.09,
            ],
            np.full_like(v, prior),
            loss="soft_l1",
            f_scale=0.51,
        ).x

    return smooth(x, 0.0, 5.8), smooth(w, 2.24, 7.2)


def survey(dz):
    p = profiles(dz, FIT)
    raw = midpoints(p)
    dx, w = fit(raw)
    check = midpoints(profiles(dz, [2, 7]))
    n, x, _width, score = check.T
    use = (score > 1.28) & (n > 331) & (n < 459)
    print("cross sections checked", use.sum())
    for model in [np.zeros_like(dx), dx]:
        print(
            "cross shift", np.percentile(abs(x - model)[use], [25, 50, 75, 90]).round(2)
        )
    f = reference()
    np.savetxt(
        W / "lane.csv",
        np.c_[PICKS, f(PICKS), dx, w * 2, raw[:, 1:], check[:, 1:]],
        fmt="%.3f",
        delimiter=",",
        header="north east dx width train_dx train_halfwidth train_score check_dx check_halfwidth check_score",
    )
    print("N, east on map, correction, width, confidence")
    print(np.c_[n, f(n), dx, w * 2, raw[:, 3]][::24].round(2))
    return n, f(n) + dx, w


def centreline(p, dz):
    n, e, w = survey(dz)
    # Preserve the approach join with the measured highway apron and
    # hand over to the existing gravel atlas where the mesh ends.
    knots = np.arange(321, 454, 3)
    path = np.round(np.c_[np.interp(knots, n, e), np.interp(knots, n, w)], 3)
    x, y, _z = p.transpose(2, 0, 1)
    mid = np.interp(y, knots, path[:, 0])
    slope = np.interp(y, knots, np.gradient(path[:, 0], 3.0))
    hw = np.interp(y, knots, path[:, 1])
    road = (x - mid) / np.hypot(1.0, slope)
    live = ramp(320.0, 326.0, y) * (1.0 - ramp(432.0, 439.0, y))
    return road, hw, live, path.tolist()


def _shoulder_pairs(a, b):
    """Independent forward and backward tracks on the two withheld images."""
    fit, check = [camera(f"C{i}")[0] for i in (a, b)]
    x, n = np.meshgrid(np.arange(-35, 32, 0.5), np.arange(320, 412, 0.5))
    pt = np.c_[x.ravel(), n.ravel(), G.height(x, n).ravel()]
    ui, vi = [project(m, pt) - 0.5 for m in (fit, check)]
    u, v = np.meshgrid(np.arange(1470, 2190, 5), np.arange(1300, 1640, 5) + 40 * a)
    grid = np.c_[u.ravel(), v.ravel()].astype("f")
    d, idx = cKDTree(ui).query(grid)
    start = grid[d < 8]
    j = idx[d < 8]
    guess = vi[j] + start - ui[j]
    options = {
        "winSize": (27, 27),
        "maxLevel": 2,
        "criteria": (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 19, 0.025),
        "flags": cv2.OPTFLOW_USE_INITIAL_FLOW,
    }
    left, right = [cv2.cvtColor(image(f"C{i}")[1], cv2.COLOR_BGR2GRAY) for i in (a, b)]
    end, ok, err = cv2.calcOpticalFlowPyrLK(
        left, right, start, guess.astype("f"), **options
    )
    back, valid, _ = cv2.calcOpticalFlowPyrLK(right, left, end, start.copy(), **options)
    use = (
        (ok & valid).ravel().astype(bool)
        & (np.linalg.norm(back - start, axis=1) < 0.72)
        & (err.ravel() < 9.8)
        & (np.linalg.norm(guess - end, axis=1) < 23.0)
    )
    return fit, check, start[use] + 0.5, end[use] + 0.5


def _bank_rays(matrix, samples, surface):
    """Find the first visible crossing, not the back of the next ridge."""
    centre = -np.linalg.solve(matrix[:, :3], matrix[:, 3])
    ray = np.c_[samples, np.ones(len(samples))] @ np.linalg.inv(matrix[:, :3]).T
    ray /= ray[:, 1, None]
    t = np.full(len(samples), 110.0)

    def above():
        x, n, h = (centre + t[:, None] * ray).T
        return h > G._at(surface, x, n)

    alive = np.ones(len(t), bool)
    for _ in range(460):
        t[alive] += 0.26
        alive &= above()
        if not alive.any():
            break
    for j in range(11):
        t += np.where(above(), 1.0, -1.0) * (0.13 * 0.5**j)
    return centre + t[:, None] * ray


def check_shoulder(prior, current, drive, unit):
    """Measure both surfaces on one fixed visibility mask outside the road."""
    w, n, e, s = BOX
    x, y = np.meshgrid(np.arange(w, e + STEP, STEP), np.arange(n, s - STEP, -STEP))
    base = G.height(x, y)

    def survey(z):
        # Reproduce the signed height channel and the game's triangle split.
        offset = np.rint(crop(z) / unit).astype("f") * unit
        return STEP, w, n, e, s, (base + offset).astype("f")

    surfaces = survey(prior), survey(current)
    path, half = np.asarray(drive).T
    stations = 321.0 + 3 * np.arange(len(path))
    for a, b in ((2, 7), (7, 2)):
        assert a not in FIT and b not in FIT
        m, target, start, end = _shoulder_pairs(a, b)
        before, after = [_bank_rays(m, start, q) for q in surfaces]
        x, y, _z = before.T
        mid = np.interp(y, stations, path)
        slope = np.interp(y, stations, np.gradient(path, 3.0))
        bank = (x - mid) / np.hypot(1.0, slope) - np.interp(y, stations, half)
        keep = (y >= 325) & (y < 388) & (x > -28) & (x < 23) & (bank > 3) & (bank < 27)
        if keep.sum() < 500:
            raise ValueError("Insufficient visible shoulder tracks")
        errors = [
            np.linalg.norm(end[keep] - project(target, xyz[keep]), axis=1)
            for xyz in (before, after)
        ]
        print(
            f"shoulder C{a} to C{b}",
            keep.sum(),
            "image error [median,p90] px",
            np.percentile(errors, [50, 90], axis=1).T.round(3).tolist(),
        )


if __name__ == "__main__":
    from frost import local_pad
    from surface import ground

    p, base, h, w, s = ground()
    survey(h + local_pad(p))
