"""Camera fits for the Visconti case in the second bay of Milan's south aisle.

V02 uses the wall coordinates of pierPlate (metres, +U west, +D into aisle).
The print by Antonio Paoletti (SIRBeC IMM-3a060-0000143) is used for a
handful of planimetric measurements only. Supply Dall'Orto 6926, 3303 and
6927 in the original local study folder. Does not fetch any images.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

here = Path(__file__).resolve().parent
web = here.parents[2] / "web" / "europe" / "inside" / "aisles"
guide = json.loads((web / "west.json").read_text())["views"]["2"][0]
legacy = {
    "eye": [16.3307273, 1.565818, 22.4662957],
    "target": [16.2838913, 1.6438217, 23.4651983],
    "hShift": 0.038772913,
    "shift": -0.048063347,
    "roll": -0.016180242,
    "w": 880,
    "h": 1286,
    "fov": 56.83242583,
}


def source(root, key):
    data = json.loads((here / "west.json").read_text())["sources"][key]
    for name in [data["path"], key + ".jpg", *(["bay2.jpg"] if key == "da33" else [])]:
        path = root / name
        if (
            path.is_file()
            and hashlib.sha256(path.read_bytes()).hexdigest() == data["sha256"]
        ):
            return cv.imread(str(path), cv.IMREAD_GRAYSCALE)
    raise ValueError(f"Check version of {key}, expected {data['sha256']}")


def params(cam):
    x, y, z = cam["eye"]
    t = cam["target"]
    w, h = cam["w"], cam["h"]
    return np.array(
        [
            16 - x,
            y,
            28.8 - z,
            np.arctan2(t[1] - y, np.hypot(t[0] - x, t[2] - z)),
            np.arctan2(x - t[0], t[2] - z),
            cam.get("roll", 0),
            h * 0.5 / np.tan(np.radians(cam["fov"]) * 0.5),
            w * 0.5 * (1 - cam.get("hShift", 0)),
            h * 0.5 * (1 - cam.get("shift", 0)),
        ]
    )


def shot(p, w=1280, h=850):
    u, y, d, t, yaw, roll, f, i, j = p
    return dict(
        eye=[16 - u, y, 28.8 - d],
        target=[16 - u - np.sin(yaw), y + np.tan(t), 28.8 - d + np.cos(yaw)],
        hShift=1 - 2 * i / w,
        shift=1 - 2 * j / h,
        roll=roll,
        fov=np.degrees(2 * np.arctan(0.5 * h / f)),
        w=w,
        h=h,
    )


def basis(p):
    u, y, d, t, yaw, roll, f, x0, y0 = p[:9]
    front = np.array([np.cos(t) * np.sin(yaw), np.sin(t), -np.cos(t) * np.cos(yaw)])
    right = np.array([np.cos(yaw), 0, np.sin(yaw)])
    up = np.cross(right, front)
    return np.array(
        [
            right * np.cos(roll) + up * np.sin(roll),
            right * np.sin(roll) - up * np.cos(roll),
            front,
        ]
    )


def project(p, m):
    a = (np.atleast_2d(m) - p[:3]) @ basis(p).T
    return a[:, :2] * p[6] / a[:, 2:] + p[7:9]


def at(s, r, d):
    u, y, L, t, f, i, j = guide
    v = (j - r) / f
    Y = y + (L - d) * (np.sin(t) + v * np.cos(t)) / (np.cos(t) - v * np.sin(t))
    return [u + (s - i) / f * ((L - d) * np.cos(t) + (Y - y) * np.sin(t)), Y, d]


A = params(legacy)
ident = np.array(
    [
        [75, 114, 1.011, 198, 287],
        [424, 114, 1.011, 1092, 296],
        [75, 129, 1.011, 199, 326],
        [424, 129, 1.011, 1093, 338],
        [82, 132, 0.971, 206, 340],
        [419, 132, 0.971, 1080, 350],
        [82, 241, 0.971, 154, 596],
        [419, 241, 0.971, 1123, 610],
        [80, 248, 0.973, 158, 611],
        [423, 248, 0.973, 1113, 625],
        [80, 68, 0.985, 242, 196],
        [415, 68, 0.985, 1040, 204],
        [125, 74, 0.985, 318, 214],
        [380, 74, 0.985, 950, 216],
        [98, 98, 0.985, 257, 246],
        [404, 100, 0.985, 1020, 258],
    ]
)
shaft = np.array(
    [
        [-0.822, 2.734, 0.842, 326, 775],
        [0.93, 2.734, 0.842, 950, 797],
        [-0.822, 3.063, 0.888, 327, 642],
        [0.93, 3.063, 0.888, 949, 655],
    ]
)


def rays():
    return np.array([at(*q[:3]) for q in ident])


def solveB():
    # Use all inscription and lower lip positions plus the two shafts.
    # Exclude the top of the cover, figures and the window during this fit.
    p0 = np.array([0.05, 1.54, 4.15, 0.58, 0, 0.01, 1280.0, 640, 425])
    sigma = np.array([0.29, 0.15, 2.0, 0.18, 0.1, 0.016, 440.0, 9, 8])
    M = np.r_[rays()[:10], shaft[:2, :3]]
    measured = np.r_[ident[:10, 3:], shaft[:2, 3:]]

    def err(p):
        return np.r_[(project(p, M) - measured).ravel(), (p - p0) / sigma * 5.0]

    return least_squares(err, p0).x


B = solveB()

# View D. Eight cornice and case corners plus the two ridge ends.
pl = np.array(
    [
        [75, 114, 1.011, 133, 504],
        [424, 114, 1.011, 1162, 504],
        [75, 129, 1.011, 128, 552],
        [424, 129, 1.011, 1165, 553],
        [82, 134, 0.992, 151, 561],
        [419, 134, 0.992, 1144, 561],
        [82, 241, 0.971, 170, 865],
        [419, 241, 0.971, 1129, 864],
    ]
)
P0 = np.array([0.0, 5.65, 6.0, -0.25, 0.0, 0.0, 1850, 640, 504, 4.719, 0.323])
SIG = np.array([0.14, 0.36, 1.0, 0.11, 0.025, 0.005, 310, 32, 34, 0.082, 0.139])


def err(hat):
    p, h, d = hat[:9], hat[9], hat[10]
    positions = np.array([at(*q[:3]) for q in pl])
    plane = np.array([[-1.383, h, d], [1.463, h, d]])
    center = np.array([[0.04, h, d]])
    return np.r_[
        (project(p, positions) - pl[:, 3:]).ravel() / 3.0,
        (project(p, plane) - [[174, 305], [1129, 305]]).ravel()
        / np.tile([11.0, 3.2], 2),
        (project(A, center)[0, 1] - 163.0) / 2.0,
        (project(B, center)[0, 1] - 284.0) / 2.0,
        (hat - P0) / SIG,
    ]


SOL = least_squares(err, P0).x
print_pose = SOL[:9]

# Scale the three openings using the lower leaded edge on 6926 and 3303.
refa = np.array([[203, 32], [316, 32], [354, 33], [462, 33], [502, 34], [613, 36]])
refb = np.array(
    [[395, 196], [525, 196], [574, 197], [702, 197], [758, 199], [885, 199]]
)
# Author's plate 3303 evaluated at 1,280 px. Preserve the registration
# of the plate carrying the two inscriptions and its narrow rim.
polygons = np.array(
    [at(x, y, 0.973) for x, y in [(83, 133), (418, 133), (83, 240), (418, 240)]]
)
goal = np.array([[82, 132], [420, 134], [61, 235], [438, 237]]) * 1280 / 500


def bottom(b):
    w, y, d, t, r = b
    ends = [-w * 0.5 + t, -w / 6 - r, -w / 6 + r, w / 6 - r, w / 6 + r, w * 0.5 - t]
    return [[x, y, d] for x in ends]


def fit():
    sigma = np.array([0.24, 0.106, 0.56, 0.275, 0.062, 0.017, 310.0, 20.0, 20.0])
    index = [0, 1, 2, 3, 6, 7]
    foot = np.r_[rays()[index], shaft[:2, :3]]
    measured = np.r_[ident[index, 3:], shaft[:2, 3:]]
    b0 = [2.602, 5.929, -0.511, 0.069, 0.105]

    def err(ctrl):
        p = ctrl[:9]
        b = ctrl[9:]
        glory = [
            [-1.337, 4.633, 0.968],
            [1.417, 4.614, 0.98],
            [-1.037, 4.624, 0.979],
            [1.111, 4.625, 0.989],
        ]
        gaps = project(p, glory) - [[238, 192], [1057, 203], [329, 193], [959, 198]]
        e = (project(p, foot) - measured) / np.array([4, 4, 5, 5, 6, 6, 12, 12])[
            :, None
        ]
        return np.r_[
            (project(p, polygons) - goal).ravel() / 2.1,
            gaps.ravel() / 5.3,
            e.ravel(),
            (p - B) / sigma,
            (project(A, bottom(b)) - refa).ravel() / 6.3,
            (project(p, bottom(b)) - refb).ravel() / 5.3,
            (b - b0) / [0.089, 0.093, 0.0001, 0.046, 0.022],
            (project(p, [[0.04, 4.706302, 0.342818]])[0, 1] - 284.0) / 1.8,
        ]

    ctrl = least_squares(err, np.r_[B, b0]).x
    return ctrl[:9], ctrl[9:]


B2, light = fit()


# Match only the front inscription. A planar match is not a depth survey.
def surface(px):
    src = np.float32([[82, 132], [420, 134], [61, 235], [438, 237]]) * 1280 / 500
    dst = np.float32([[83, 133], [418, 133], [83, 240], [418, 240]])
    ts = cv.perspectiveTransform(
        np.float32(px)[None], cv.getPerspectiveTransform(src, dst)
    )[0]
    return np.float64([at(x, y, 0.973) for x, y in ts])


def siftpairs(a, b, ratio=0.81):
    sift = cv.SIFT_create(contrastThreshold=0.02)
    k, d = sift.detectAndCompute(cv.createCLAHE(4, (9, 8)).apply(a), None)
    f, g = sift.detectAndCompute(cv.createCLAHE(4, (12, 9)).apply(b), None)
    good = [
        (k[m.queryIdx].pt, f[m.trainIdx].pt)
        for m, n in cv.BFMatcher().knnMatch(d, g, k=2)
        if m.distance < n.distance * ratio
    ]
    v, w = np.float64(good).transpose(1, 0, 2)
    geom = (
        (v[:, 1] > 358)
        & (v[:, 1] < 589)
        & (v[:, 0] > 197)
        & (w[:, 1] > 68)
        & (w[:, 1] < 465)
    )
    v, w = v[geom], w[geom]
    H, inl = cv.findHomography(v, w, cv.USAC_MAGSAC, 3, maxIters=10000)
    geom = inl[:, 0].astype(bool)
    return v[geom], w[geom]


def near(v, w, weight=1.4):
    sheet = surface(v)
    m0 = np.array([-0.36, 1.575, 3.48, 0.68, 0.002, -0.006, 1620, 640, 425])
    sig = np.array([0.7, 0.12, 0.94, 0.28, 0.16, 0.021, 330, 15, 14])

    def residual(p):
        return np.r_[
            (project(p, sheet[::2]) - w[::2]).ravel() / np.sqrt(len(v[::2])),
            (p - m0) / sig * weight * 0.4,
        ]

    return least_squares(residual, m0).x


# Ring, floor plinth, shaft and tie bar. Keep the test of 6928 independent.
def lips(p, l):
    x0, x1, d0, d1, neck, bar, dY = l
    return project(
        p,
        [
            [x, y + neck - 2.734 + off * (3.101 - y) / 0.367, d + r]
            for x, d, off in [(x0, d0, 0), (x1, d1, dY)]
            for y, r in [(2.734, 0.192), (3.101 - neck + 2.734, 0.191)]
        ],
    )


def land(p, l):
    return project(
        p,
        [
            [x, y, d + r]
            for x, d in zip(l[:2], l[2:4])
            for y, r in [(0.0, 0.329), (0.31, 0.21)]
        ],
    )


def girder(p, l):
    return project(p, [[x, 3.085, l[5]] for x in [-0.59, 0.035, 0.591]])


def axes(p, l):
    return project(p, [[x, y, d] for x, d in zip(l[:2], l[2:4]) for y in [2.52, 0.512]])


# ring, corner, endpoints, centreline abacus
ph1 = np.array([[254, 526], [250, 446], [634, 523], [634, 445]])
ph2 = np.array([[319, 773], [323, 641], [955, 786], [949, 655]])
ph3 = np.array([[289, 806], [280, 568]])
floor = np.array([[262, 1136], [267, 1054], [653, 1124], [647, 1044]])
tall = np.array([[253, 569], [261, 994], [631, 563], [643, 989]])
initial = np.array([-0.822, 0.93, 0.648, 0.648, 2.734, 0.537, 0.0])
sdev = np.array([0.038, 0.038, 0.054, 0.054, 0.045, 0.043, 0.013])


def solve(C):
    sigma = np.array([0.127, 0.082, 0.24, 0.061, 0.021, 0.016, 54.0, 11.0, 12.0])

    def control(p):
        a = p[:9]
        l = p[9:]
        rod = np.array([461.0, 683.3, 643.0])
        top = [[144, 236], [733, 235], [147, 423], [740, 422]]
        corners = [[u, 4.197, 1.011] for u in [-1.383, 1.463]]
        return np.r_[
            ((a - A) / sigma),
            ((l - initial) / sdev),
            (l[2] - l[3]) / 0.022,
            ((axes(a, l) - tall) / [2.4, 16]).ravel(),
            ((lips(a, l) - ph1) / [3.5, 3.2]).ravel(),
            ((land(a, l) - floor) / [5, 5]).ravel(),
            ((lips(B2, l) - ph2) / [6.5, 6]).ravel(),
            ((lips(C, l)[:2] - ph3) / [8.1, 8.9]).ravel(),
            (np.array([girder(p, l)[1, 1] for p in (a, B2, C)]) - rod) / 2.2,
            ((project(a, polygons) - top) / [3, 3.5]).ravel(),
            (project(a, [[0.04, 4.706302, 0.342818]])[0, 1] - 163.0) / 2.0,
            ((project(a, corners) - [[133, 200], [743, 201]]) / 4).ravel(),
            ((project(a, bottom(light)) - refa) / 7.1).ravel(),
        ]

    opt = least_squares(control, np.r_[A, initial], loss="soft_l1")
    return opt.x[:9], opt.x[9:]


# These two fits use the same engraved face. Alternate withheld ties
# check the registration, not the scale or absolute spatial accuracy.
def matrix(p):
    focal, cx, cy = p[6:9]
    return (
        np.array([[focal, 0, cx], [0, focal, cy], [0, 0, 1]])
        @ basis(p)
        @ np.c_[np.eye(3), -p[:3]]
    )


def summary(key, miss):
    pr = np.percentile(miss, [50, 90, 100])
    print(key, len(miss), "points. Median, p90, max in pixels", np.round(pr, 3))


def evaluate(root):
    source(root, "da33")
    a, b = source(root, "da34"), source(root, "da35")
    v, w = siftpairs(a, b)
    C = near(v, w)
    hom = cv.findHomography(v[::2], w[::2], 0)[0]
    unseen = cv.perspectiveTransform(v[1::2][None], hom)[0]
    summary(
        "3303 to 6927, withheld planar ties", np.linalg.norm(unseen - w[1::2], axis=1)
    )
    summary(
        "6927, withheld projection",
        np.linalg.norm(project(C, surface(v[1::2])) - w[1::2], axis=1),
    )
    pose, l = solve(C)
    x0, x1, d0, d1, neck, bar, dY = l
    illum = bottom(light)
    for label, cam, ref in [("6926", pose, refa), ("3303", B2, refb)]:
        summary(
            label + " lower leaded edge",
            np.linalg.norm(project(cam, illum) - ref, axis=1),
        )
    summary(
        "6926 upper and lower collars and plinths",
        np.linalg.norm(np.r_[lips(pose, l) - ph1, land(pose, l) - floor], axis=1),
    )
    summary("3303 upper and lower collars", np.linalg.norm(lips(B2, l) - ph2, axis=1))
    print(
        "Fit for the iron tie, centre Y in 6926, 3303, 6927",
        [round(float(girder(cam, l)[1, 1]), 2) for cam in (pose, B2, C)],
    )
    print("Lid ridge height and wall offset", SOL[9:].round(6).tolist())
    survey = {
        "frames": {
            "south2": shot(pose, 880, 1286),
            "ottone3303": shot(B2),
            "ottone6927": shot(C),
            "paoletti": shot(print_pose, 1280, 1008),
        },
        "plate6926": (np.diag([960/880,1403/1286,1]) @ matrix(pose)).round(9).tolist(),
        "plate3303": matrix(B2).round(9).tolist(),
        "plate6927": matrix(C).round(9).tolist(),
        "supports": np.round([[x0, d0, neck], [x1, d1, neck + dY]], 6).tolist(),
        "rodDepth": round(float(bar), 6),
        "width": round(float(light[0]), 5),
        "lid": {"ridge": round(float(SOL[9]), 6), "back": round(float(SOL[10]), 6)},
        "inscription": hom.round(12).tolist(),
    }
    for row in survey["frames"].values():
        for key, value in row.items():
            if isinstance(value, list):
                row[key] = np.round(value, 9).tolist()
            elif isinstance(value, float):
                row[key] = round(float(value), 9)
    return survey


def compare(img, ref, rect, ratio=0.775):
    sift = cv.SIFT_create(contrastThreshold=0.019)
    k, d = sift.detectAndCompute(cv.createCLAHE(4, (9, 8)).apply(img), None)
    f, g = sift.detectAndCompute(cv.createCLAHE(5, (9, 8)).apply(ref), None)
    good = [
        (k[m.queryIdx].pt, f[m.trainIdx].pt)
        for m, n in cv.BFMatcher().knnMatch(d, g, k=2)
        if m.distance < n.distance * ratio
    ]
    v, w = np.float64(good).transpose(1, 0, 2)
    x, y, X, Y = rect
    geom = (v[:, 1] > y) & (v[:, 1] < Y) & (v[:, 0] > x) & (v[:, 0] < X)
    v, w = v[geom], w[geom]
    H, inl = cv.findHomography(v, w, cv.USAC_MAGSAC, 2.02, maxIters=10000)
    return v[inl[:, 0] > 0], w[inl[:, 0] > 0], H


# The upper folds of the right capital are visible on a separate crop,
# IMG 6928 in west.webp. The new material does not sample that crop.
# Find common details via that third photograph, then compare their
# *pixel positions in the 3303 view*. The new material uses IMG 3303.
# This measures texture placement, not independent 3-D shape accuracy.
def capPoints(img, ref):
    x, y, _ = compare(img, ref, [844, 629, 1074, 818], 0.84)
    return {tuple(q): p for p, q in zip(x, y)}


def readback(root, folders):
    atlas = cv.imread(str(web / "west.webp"))
    x, y, dx, dy = json.loads((web / "west.json").read_text())["plates"]["acanthusR"]
    h, w = atlas.shape[:2]
    u, v = round(x * w), round((1 - y - dy) * h)
    cut = cv.cvtColor(
        atlas[v : v + round(dy * h), u : u + round(dx * w)], cv.COLOR_BGR2GRAY
    )
    assert cut.shape == (201, 314)
    image = source(root, "da34")
    original = capPoints(image, cut)
    maps = []
    for folder in folders:
        file = folder / "ottone3303-model.jpg"
        if not file.exists():
            file = folder / "december-model.jpg"
        cmp = cv.imread(str(file), 0)
        assert cmp.shape == image.shape
        out = capPoints(cmp, cut)
        common = sorted(original.keys() & out.keys())
        if not common:
            print(folder, "No right capital correspondences")
            continue
        summary(
            folder.name + " via 6928",
            np.array([np.linalg.norm(original[k] - out[k]) for k in common]),
        )
        maps.append(out)
    if len(maps) > 1:
        for folder, m in zip(folders, maps):
            common = sorted(set(original).intersection(*(set(r) for r in maps)))
            if common:
                summary(
                    folder.name + " via 6928, shared subset",
                    np.array([np.linalg.norm(original[k] - m[k]) for k in common]),
                )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--compare", type=Path, nargs="+")
    parser.add_argument(
        "--lenses", type=Path, help="Write poses for sanctuary/review.cjs"
    )
    parser.add_argument(
        "--write",
        type=Path,
        help="Write the calibration. Default checks the existing one.",
    )
    args = parser.parse_args()
    survey = evaluate(args.cache)
    if args.write:
        args.write.write_text(json.dumps(survey, ensure_ascii=False, indent=2) + "\n")
    else:
        stored = json.loads((web / "ottone.json").read_text())
        for key, row in survey["frames"].items():
            for field, value in row.items():
                np.testing.assert_allclose(
                    stored["frames"][key][field], value, atol=2e-5, rtol=1e-6
                )
        for key in (
            "plate6926",
            "plate3303",
            "plate6927",
            "supports",
            "rodDepth",
            "width",
            "inscription",
        ):
            np.testing.assert_allclose(stored[key], survey[key], rtol=2e-6, atol=1e-5)
        for key in ("ridge", "back"):
            np.testing.assert_allclose(
                stored["lid"][key], survey["lid"][key], atol=1e-6
            )
    if args.lenses:
        poses = {k: dict(v, proofKey=k) for k, v in survey["frames"].items()}
        args.lenses.write_text(json.dumps(poses, indent=2) + "\n")
    if args.compare:
        readback(args.cache, args.compare)


if __name__ == "__main__":
    main()
