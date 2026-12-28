"""Stereo surface of the basalt divider below the footbridge.

The camera stations are not a simultaneous survey. The rock is rigid
across observations, the split into several curtains is seasonal. Fit
east as a function of (north, elevation), including the undercut. Keep
the cap, lip and unobserved chamber in brink.js as separate geometry.
"""

import json
from itertools import combinations

import cv2
import numpy as np
from banks import smooth
from elbow import WEB
from nose_match import CAMERAS, CROPS
from nose_views import ACTIVE, DIR, W, cap, correct, cross, matrices, obs, prior, sam
from scipy.ndimage import gaussian_filter, map_coordinates

LOW, BOTTOM, PITCH, NX, NY = -3.55, 11.42, 0.035, 269, 253
UNIT = 0.002
CREDIT = (
    "Kirkjufellsfoss upper island. Derivative CC BY-SA 4.0. Jeremy Bishop, "
    "Koushik C and Joe deSousa (CC0), Eric Kilby (CC BY-SA 2.0), "
    "registration and estimated sections as documented in THIRD-PARTY.txt."
)

# Normalised outlines in the 'bench' crop, 572 units across. Leave out
# moving strands, long exposures of spray, railings and nearer boulders.
DRY = {
    24: [
        [
            (207, 61),
            (236, 67),
            (253, 76),
            (278, 80),
            (312, 95),
            (325, 105),
            (351, 110),
            (366, 116),
            (374, 139),
            (385, 210),
            (391, 309),
            (403, 339),
            (380, 373),
            (357, 368),
            (336, 320),
            (320, 298),
            (301, 235),
            (280, 206),
            (252, 140),
        ],
        [
            (134, 3),
            (174, 3),
            (197, 49),
            (205, 99),
            (222, 147),
            (216, 181),
            (196, 205),
            (199, 267),
            (178, 208),
            (157, 153),
            (146, 104),
        ],
    ],
    76: [
        [
            (231, 53),
            (261, 58),
            (297, 61),
            (308, 70),
            (329, 153),
            (338, 185),
            (351, 228),
            (366, 303),
            (377, 342),
            (355, 358),
            (333, 358),
            (315, 324),
            (291, 299),
            (277, 259),
            (252, 207),
            (242, 135),
        ],
        [
            (333, 59),
            (351, 56),
            (362, 71),
            (377, 117),
            (393, 161),
            (414, 206),
            (420, 260),
            (434, 286),
            (417, 306),
            (403, 309),
            (384, 244),
            (370, 181),
            (345, 105),
        ],
    ],
    83: [
        [(184, 95), (193, 90), (193, 168), (182, 174), (176, 168)],
        [
            (224, 84),
            (240, 82),
            (261, 86),
            (261, 143),
            (257, 207),
            (257, 236),
            (215, 245),
            (216, 150),
        ],
        [
            (309, 89),
            (347, 89),
            (357, 99),
            (367, 142),
            (377, 227),
            (340, 232),
            (327, 242),
            (284, 238),
            (286, 163),
            (295, 105),
        ],
        [(400, 111), (407, 110), (419, 164), (415, 202), (405, 207)],
    ],
    84: [
        [(183, 103), (196, 90), (189, 162), (175, 157)],
        [(226, 78), (259, 79), (259, 126), (249, 192), (216, 174), (219, 130)],
        [
            (300, 81),
            (322, 76),
            (351, 80),
            (364, 160),
            (365, 249),
            (333, 245),
            (309, 229),
            (293, 219),
            (271, 205),
            (287, 108),
        ],
        [(399, 108), (406, 105), (416, 164), (412, 185), (398, 222), (393, 190)],
    ],
    106: [
        [
            (167, 93),
            (188, 81),
            (229, 73),
            (272, 85),
            (312, 76),
            (357, 78),
            (403, 88),
            (426, 92),
            (433, 115),
            (453, 128),
            (427, 166),
            (408, 246),
            (385, 258),
            (365, 264),
            (333, 254),
            (328, 238),
            (305, 233),
            (264, 217),
            (252, 202),
            (227, 194),
            (212, 184),
            (158, 175),
        ],
        [(115, 112), (128, 91), (151, 91), (139, 156), (114, 159)],
    ],
    35: [
        [
            (161, 101),
            (190, 91),
            (246, 84),
            (261, 91),
            (267, 158),
            (266, 192),
            (207, 189),
            (177, 203),
            (165, 174),
            (151, 169),
        ],
        [
            (295, 94),
            (335, 87),
            (354, 90),
            (360, 136),
            (346, 146),
            (345, 183),
            (285, 177),
            (284, 121),
        ],
    ],
    68: [
        [
            (161, 98),
            (203, 84),
            (311, 79),
            (365, 85),
            (404, 94),
            (405, 182),
            (366, 165),
            (309, 145),
            (218, 149),
            (154, 160),
        ]
    ],
    23: [
        [
            (128, 96),
            (151, 90),
            (177, 94),
            (227, 77),
            (257, 78),
            (283, 94),
            (332, 79),
            (378, 90),
            (422, 103),
            (452, 141),
            (430, 166),
            (411, 229),
            (379, 228),
            (332, 240),
            (308, 212),
            (269, 213),
            (250, 191),
            (215, 179),
            (157, 154),
            (127, 131),
        ]
    ],
}


def borders(k):
    l, t, r, _ = CROPS["bench"][str(k)]
    return [np.asarray(poly) * ((r - l) / 572) + [l, t] for poly in DRY[k]]


def inside(k, p, margin=0):
    l, t, r, b = CROPS["bench"][str(k)]
    edge = 44
    loc = np.array([l - edge, t - edge])
    mask = np.zeros((b - t + 2 * edge, r - l + 2 * edge), np.uint8)
    for ring in borders(k):
        cv2.fillPoly(mask, [np.rint(ring - loc).astype("i4")], 1)
    if margin > 0:
        m = cv2.distanceTransform(1 - mask, cv2.DIST_L2, 5)
        threshold = margin * (r - l) / 572
        mask = m <= threshold
    elif margin < 0:
        m = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
        mask = m >= -margin * (r - l) / 572
    x, y = np.rint(correct(k, p) - loc).astype(int).T
    return mask[y.clip(0, mask.shape[0] - 1), x.clip(0, mask.shape[1] - 1)] > 0


def raw(margin=3.5):
    cam = matrices()
    data = obs()
    for a, b in combinations(CAMERAS, 2):
        if (a, b) not in data:
            continue
        q = data[a, b]
        epi = abs(sam(q, cam[a], cam[b]))
        z = cross(q, cam[a], cam[b])
        _, n, h = z.T
        keep = (
            (epi < 0.82)
            & (q[:, 4] > 0.34)
            & (q[:, 5] < 0.97)
            & (n > -3.39)
            & (n < 5.51)
            & (h > 11.49)
            & (h < cap(n) + 0.14)
        )
        keep &= inside(a, q[:, :2], margin) & inside(b, q[:, 2:4], margin)
        if keep.sum() < 10:
            continue
        q = q[keep]
        z = z[keep]
        weight = q[:, 4] / (1 + (epi[keep] / 0.57) ** 2 + (q[:, 5] / 0.75) ** 2)
        # Approximate range sensitivity in metres per paired pixel.
        j = []
        for k in (a, b):
            u = z @ cam[k][:, :3].T + cam[k][:, 3]
            j.append(
                (cam[k][:2, :3] - (u[:, :2] / u[:, 2:])[:, :, None] * cam[k][2, :3])
                / u[:, 2:, None]
            )
        j = np.concatenate(j, 1)
        error = np.sqrt(np.linalg.inv(j.transpose(0, 2, 1) @ j)[:, 0, 0])
        yield a, b, z, weight, error


def samples(series):
    counts = {}
    pins, checks = [], []
    for a, b, z, w, r in series:
        # Very short baselines can move the wall by over a metre per
        # matched pixel. Reject them, even when confidence is high.
        use = (r < 0.37) & (abs(z[:, 0] - prior(z[:, 1])) < 1.23)
        if use.sum() < 15:
            continue
        weight = w / (1 + (r / 0.102) ** 1.37)
        v = np.c_[z, weight, r][use]
        counts[f"{a}-{b}"] = len(v)
        if b in ACTIVE:
            pins.append(v)
        elif b == 35 or b == 23:
            checks.append(np.c_[v, np.full(len(v), b)])
    return np.vstack(pins), np.vstack(checks), counts


def grid():
    j, i = np.mgrid[:NY, :NX]
    return LOW + i * PITCH, BOTTOM + j * PITCH


def chart(points):
    n, h = grid()
    e, y, z, g, _ = points.T
    u, v = (y - LOW) / PITCH, (z - BOTTOM) / PITCH
    ix = np.rint(v).astype(int) * NX + np.rint(u).astype(int)
    if ix.min() < 0 or ix.max() >= NX * NY:
        raise ValueError("Outside chart")
    # Ground behind the recess is hidden. Return towards the old
    # undercut below the support, avoiding a shelf at the last row.
    base = prior(n) - 0.68 * smooth(16.85, 14.38, h) * smooth(-1.3, 1.34, n)
    for sigma, scale, damp in [
        (13.0, 0.85, 0.015),
        (6.5, 0.51, 0.011),
        (3.2, 0.24, 0.018),
        (1.91, 0.16, 0.012),
        (1.06, 0.087, 0.021),
        (0.59, 0.047, 0.051),
    ]:
        delta = e - map_coordinates(base, [v, u], order=1, mode="nearest")
        w = g / (1 + (delta / scale) ** 2)

        def spread(values, sigma=sigma):
            hist = np.bincount(ix, weights=values, minlength=NX * NY).reshape(NY, NX)
            return gaussian_filter(hist, sigma)

        s = spread(w)
        base += spread(w * delta) / (s + damp)
        if sigma == 1.91:
            support = smooth(0.009, 0.47, s)
    edge = smooth(-3.21, -2.14, n) * smooth(5.48, 4.2, n) * smooth(13.92, 15.38, h)
    coverage = np.maximum(gaussian_filter(support, 7.22), support)
    gain = edge * smooth(0.012, 0.19, coverage)
    # At the return of the cap the wet ridge must remain in front
    # of its own back. Do not clamp the overhang below the lip.
    back = np.interp(n, W[:, 0], W[:, 3])
    base += np.maximum(0, back + 0.16 - base) * smooth(-0.57, -0.08, h - cap(n))
    return base, support, gain


def compare(sample, d):
    e, y, z = sample.T[:3]
    predicted = map_coordinates(
        d, [(z - BOTTOM) / PITCH, (y - LOW) / PITCH], order=1, mode="nearest"
    )

    def summary(v):
        return np.percentile(abs(v - e), [50, 90]).round(5).tolist()

    def offsets(v):
        # A short baseline carries a large common offset from even a
        # subpixel registration error. Keep it in both primary metrics.
        residual = v - e
        center = np.median(residual)
        return [
            round(float(center), 5),
            round(float(np.median(abs(residual - center))), 5),
        ]

    return {
        "n": len(e),
        "initial": summary(prior(y)),
        "fitted": summary(predicted),
        "initial_bias_mad": offsets(prior(y)),
        "fitted_bias_mad": offsets(predicted),
    }


def run(series):
    from elbow import encode

    points, checks, counts = samples(series)
    _, y, z, _, r = points.T
    test = (np.floor(y / 0.21) + 3 * np.floor(z / 0.21)) % 7 == 1
    field = chart(points[~test])[0]
    depth, support, gain = chart(points)
    record = encode(depth, support, gain, LOW, BOTTOM, PITCH, CREDIT)
    results = {
        "units": "metres along E, median and p90",
        "pairs": counts,
        "retained": len(points),
        "blocks_21cm": compare(points[test], field),
        "blocks_strong_baseline": compare(points[test & (r < 0.06)], field),
        "blocks_small_baseline": compare(points[test & (r >= 0.06)], field),
        "comparison_35": compare(checks[checks[:, 5] == 35], depth),
        "comparison_23": compare(checks[checks[:, 5] == 23], depth),
        "support": int(np.count_nonzero((support > 0.35) & (gain > 0.72))),
        "samples_per_view_pair_not_independent": True,
    }
    print(results)
    (DIR / "depth.json").write_text(json.dumps(results, indent=2) + "\n")
    (WEB / "nose.json").write_text(json.dumps(record, separators=(",", ":")) + "\n")
    np.savez(DIR / "chart.npz", depth=depth, support=support, gain=gain)


if __name__ == "__main__":
    run(raw())
