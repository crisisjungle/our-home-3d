"""Compare calibrated photographs and scene surveys with fixed terrain-space masks."""

import json
from pathlib import Path

import cv2
import numpy as np
from chart import G as g
from depth import depth

HERE = Path(__file__).parent
cv2.setNumThreads(2)


def read(p):
    return json.loads(Path(p).read_bytes())


views = read(HERE / "cameras.json")

terrain = g.points(-128, 666, 732, 2176, 0.75)[::-1].copy().astype("f")
day = np.array([0.419, -0.523, 0.742])
day /= np.linalg.norm(day)


def sample_geometry(p, span=2.0, border=21, step=2):
    P = np.asarray(p["P"])
    D = depth(terrain, P, 1600, 900)
    visible = (D > 0) & (D < 8500)
    land = cv2.erode(visible.astype("u1"), np.ones((border, border), "u1")) > 0
    yy, xx = np.where(land[::step, ::step])
    yy *= step
    xx *= step
    dem = D[yy, xx]
    xyz = (np.c_[(xx + 0.5) * dem, (yy + 0.5) * dem, dem] - P[:, 3]) @ np.linalg.inv(
        P[:, :3]
    ).T
    e, n, h = xyz.T
    mask = (h >= 130) & (h <= 456) & (e > -106) & (e < 580) & (n >= 837) & (n <= 2082)
    # Exclude large depth jumps, frame edges and adjacent silhouettes at the crest.
    jumping = (
        cv2.dilate(D, np.ones((3, 3), "u1")) - cv2.erode(D, np.ones((3, 3), "u1"))
    )[yy, xx]
    mask &= (
        (jumping < np.maximum(16.0, dem * 0.0075))
        & (yy > 10)
        & (yy < 890)
        & (xx > 10)
        & (xx < 1590)
    )
    yy, xx, xyz = [v[mask] for v in (yy, xx, xyz)]
    e, n, h = xyz.T
    # Central differences over four metres reduce per-triangle normal noise.
    de = (g.height(e + span, n) - g.height(e - span, n)) / (2.0 * span)
    dn = (g.height(e, n + span) - g.height(e, n - span)) / (2.0 * span)
    nrm = np.c_[-de, -dn, np.ones(len(e))]
    nrm /= np.linalg.norm(nrm, axis=1)[:, None]
    look = np.asarray(p["eye"]) - xyz
    look /= np.linalg.norm(look, axis=1)[:, None]
    front = np.sum(look * nrm, 1) > 0.19
    yy, xx, e, n, h, nrm = [v[front] for v in (yy, xx, e, n, h, nrm)]
    a, b, up = nrm.T
    # Project the tangent of the local constant-height contour through this camera.
    uvw = np.c_[-b, a, np.zeros(len(b))] @ P[:, :3].T
    tangent = uvw[:, :2] - np.c_[xx + 0.5, yy + 0.5] * uvw[:, 2:]
    mag = np.linalg.norm(tangent, axis=1)
    tangent /= np.maximum(0.0001, mag[:, None])
    tilt = np.digitize(up, [0.48, 0.68, 0.84])
    direct = nrm @ day
    aspect = ((np.arctan2(a, b) + np.pi * 0.25) % (np.pi * 2) // (np.pi * 0.5)).astype(
        "i1"
    )
    ok = (mag > 3) & (up < 0.935)
    return (yy, xx, tangent, ok), {
        "e": e,
        "n": n,
        "h": h,
        "up": up,
        "direct": direct,
        "aspect": aspect,
        "tilt": tilt,
        "nrm": nrm,
    }


def bands(image, points):
    yy, xx, tangent, ok = points
    im = cv2.imread(str(image), cv2.IMREAD_COLOR)
    if im is None or im.shape[:2] != (900, 1600):
        raise FileNotFoundError(image)
    b, g, r = im[yy, xx].astype("f").T
    Y = cv2.transform(im.astype("f"), np.array([[0.0722, 0.7152, 0.2126]], "f"))
    y = Y[yy, xx]
    log = np.log(Y + 18.0)

    def blur(s):
        return cv2.GaussianBlur(log, (0, 0), s)

    tX, tY = tangent.T

    def index(lo, hi):
        high = blur(lo) - blur(hi)
        gx = cv2.Sobel(high, cv2.CV_32F, 1, 0, ksize=3)[yy, xx]
        gy = cv2.Sobel(high, cv2.CV_32F, 0, 1, ksize=3)[yy, xx]
        # Positive means an edge running with the contour, negative down the face.
        along = (gx * tX + gy * tY) ** 2
        across = (gx * tY - gy * tX) ** 2
        p = (along + across) + 1.0e-9
        w = np.sqrt(p) * ok
        return high[yy, xx], w * (across - along) / p, w, w * (gy**2 - gx**2) / p

    f, index1, amp1, hor1 = index(0.85, 2.6)
    q, index2, amp2, hor2 = index(2.6, 8.0)
    return np.c_[
        y,
        r,
        g,
        b,
        g - r,
        g - b,
        np.abs(f) * 100,
        np.abs(q) * 100,
        index1,
        amp1,
        index2,
        amp2,
        hor1,
        hor2,
    ].T.copy()


fields = [
    "Y",
    "R",
    "G",
    "B",
    "GR",
    "GB",
    "fine",
    "mid",
    "anisoFine",
    "anisoMid",
    "horizontalFine",
    "horizontalMid",
]

groups = {
    "summerS": ["south82", "south98", "south99", "south100"],
    "summerSE": ["south81", "bay168", "bay170", "bay166", "bay172"],
    "summerN": ["ship78", "ship93", "ship94"],
    "close": ["Yar", "Bei"],
    "high": ["Vac", "pub6"],
    "dry": ["caio_027", "caio2_001", "caio20_001", "caio24_012"],
    "west": ["west65"],
    "east": ["bay97"],
}


def keymode(k):
    return "dusk" if k == "west65" else "fall" if k.startswith("caio") else "summer"


labels = [
    "all",
    "cliff",
    "rock",
    "mix",
    "grass",
    "flare",
    "diffuse",
    "unlit",
    "north",
    "east",
    "south",
    "west",
    "eastWall",
    "southWall",
    "westWall",
    "northWall",
    "plane",
    "shelf",
]
names = [
    "n",
    "Y",
    "R",
    "G",
    "B",
    "GR",
    "GB",
    "fine",
    "mid",
    "alongFine",
    "alongMid",
    "screenFine",
    "screenMid",
]


def subdivisions(geometry):
    h = geometry["h"]
    tilt = geometry["tilt"]
    aspect = geometry["aspect"]
    direct = geometry["direct"]
    wall = geometry["up"] < 0.66
    a = [
        h >= 0,
        *[tilt == j for j in range(4)],
        direct >= 0.62,
        (direct < 0.62) & (direct >= 0.22),
        direct < 0.22,
        *[aspect == j for j in range(4)],
        *[wall & (aspect == j) for j in [1, 2, 3, 0]],
        wall,
        ~wall,
    ]
    assert len(a) == len(labels)
    return dict(zip(labels, a))


def section(h, data, rules):
    rec = {}
    # Bins start at 215 m. The final one includes 445–456 m.
    pos = np.clip(np.floor((h - 215.0) / 10.0).astype("i4"), 0, 23)
    for label, mask in rules.items():
        use = mask & (h >= 215) & (h <= 456)
        idx = pos[use]
        if len(idx) < 130:
            continue
        u = data[:, use]
        nb = np.bincount(idx, minlength=24).astype("f")
        total = np.stack([np.bincount(idx, v, minlength=24) for v in u])
        rows = np.c_[
            nb,
            (total[:8] / np.maximum(nb, 1.0)).T,
            total[8] / np.maximum(total[9], 0.0001),
            total[10] / np.maximum(total[11], 0.0001),
            total[12] / np.maximum(total[9], 0.0001),
            total[13] / np.maximum(total[11], 0.0001),
        ]
        rec[label] = np.round(rows, 4).tolist()
    return rec


def analyze(folder, reference, keys, modes, span=2.0, border=21, step=2):
    out = {}
    for k in keys:
        points, geom = sample_geometry(views[k], span=span, border=border, step=step)
        rules = subdivisions(geom)
        entry = {}
        for mode in ("reference", *modes):
            src = (
                reference / (k + ".jpg")
                if mode == "reference"
                else folder / (k + "_" + mode + ".jpg")
            )
            if src.is_file():
                entry[mode] = section(geom["h"], bands(src, points), rules)
        out[k] = entry
        print(k, len(points[0]), len(entry), flush=True)
    return out


sets = {
    "S": groups["summerS"],
    "SE": groups["summerSE"],
    "N": groups["summerN"],
    "Bei": ["Bei"],
    "Yar": ["Yar"],
    "Vac": ["Vac"],
    "65": ["west65"],
    "air": groups["dry"],
    "97": ["bay97"],
}
zones = {
    "215": (0, 4),
    "255": (4, 8),
    "295": (8, 11),
    "325": (11, 15),
    "365": (15, 18),
    "395": (18, 21),
    "425": (21, 24),
    "lower": (0, 11),
    "upper": (11, 24),
    "top": (18, 24),
}


def mean(data, lo, hi):
    rows = np.asarray(data)[lo:hi]
    if rows[:, 0].sum() < 48:
        return None
    return np.average(rows[:, 1:], axis=0, weights=rows[:, 0])


def camera(data, k, mode, kind, lo, hi):
    if k not in data or mode not in data[k] or kind not in data[k][mode]:
        return None
    v = mean(data[k][mode][kind], lo, hi)
    ref = mean(data[k][mode]["all"], 0, 11)
    if ref is None:
        ref = mean(data[k][mode]["all"], 0, 18)
    if v is None or ref is None:
        return None
    return np.r_[v[0], v[0] / ref[0], v[4], v[5], v[6:]]


def median(data, keys, kind, lo, hi, other=None):
    comp = []
    for k in keys:
        mode = keymode(k) if not other else other
        a = camera(data, k, "reference", kind, lo, hi)
        b = camera(data, k, mode, kind, lo, hi)
        if a is not None and b is not None:
            comp.append([a, b])
    if not comp:
        return None
    return np.median(comp, axis=0)


def calculate(src, reference):
    profiles = [
        analyze(src / tag, reference, views, ["summer", "dusk", "fall", "harvest"])
        for tag in ("base", "stage")
    ]

    def collect(keys, kind, lo, hi):
        pairs = [median(d, keys, kind, lo, hi) for d in profiles]
        if pairs[0] is None or pairs[1] is None:
            return None
        x, y = pairs[0]
        return np.round(np.stack([x, y, pairs[1][1]]), 5).tolist()

    def bins(keys):
        return {
            z: r
            for z, (l, h) in {
                "lower": (0, 11),
                "middle": (11, 18),
                "top": (18, 24),
                "upper": (11, 24),
            }.items()
            if (r := collect(keys, "all", l, h)) is not None
        }

    def walls(keys):
        return {
            k: r
            for k in [
                "cliff",
                "rock",
                "mix",
                "grass",
                "westWall",
                "eastWall",
                "northWall",
                "southWall",
                "unlit",
                "flare",
            ]
            if (r := collect(keys, k, 11, 24)) is not None
        }

    report = {
        "fields": [
            "Y",
            "relative",
            "G-R",
            "G-B",
            "fine",
            "middle",
            "alongFine",
            "alongMiddle",
            "horizontalFine",
            "horizontalMiddle",
        ],
        "rows": ["reference", "initial", "close"],
        "groups": sets,
        "views": {k: dict(mode=keymode(k), **bins([k])) for k in views},
        "sectors": {k: dict(**bins(keys), **walls(keys)) for k, keys in sets.items()},
    }
    return report
