"""Calibrate waterfall video frames to the existing east- and south-bank cameras.

Run from the reconstruction cache. Requires the archived air14 Pexels clips,
the CC stills and the earlier metric.npz and side10 dense triangulations.
No appearance training or Pexels pixels are exported. A second set of frames
must never overwrite the shared inspection camera registry.

Output uses image right/down and local east/north/up metres. Optional optical
centre shifts are fractions of the native replay size. Spatial folds are
blocked *after* descriptor-level robust geometry filtering. These residuals
check the local datum, not an independent absolute survey.
"""

import argparse
import itertools
import json
import os
from functools import cache, lru_cache
from pathlib import Path

import cv2
import numpy as np
import sidebank
from geo import ROOT, axes
from PIL import Image
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from sidebank import bundle
from tie import camera

WORK = Path(os.environ.get("JETS_DIR", "jets14"))
AIR = Path("refs/air14")
PHOTOS = {k: Path(f"refs/native/{k}.jpg") for k in (83, 84, 99)}
PHOTOS.update({k: Path(f"refs/orbits/others-{k}-url.jpg") for k in (32, 35, 36)})
PHOTOS.update(
    {23: AIR / "candidates/g023.jpg", 68: Path("refs/extra/geo-68-full.jpg"), 137: Path("refs/commons/137.jpg")}
)
CLIPS = {"Glenn": "Glenn-13295821.mp4", "Filippo": "Filippo-32153148.mp4"}
BASE = {"Glenn": (540, 960), "Filippo": (600, 800), "Waitblock": (1152, 773)}
VIEWKEYS = {"Glenn": [83, 84, 137], "Filippo": [99, 36], "Waitblock": [84, 68, 137, 35]}
VIEWS = dict(VIEWKEYS, Filippo=[99, 36, 32])


def frame30(name):
    cap = cv2.VideoCapture(str(AIR / "clips" / CLIPS[name]))
    for i in range(31):
        ok, frame = cap.read()
    cap.release()
    assert ok
    return cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)


@lru_cache(maxsize=2)
def features(k, mode=0):
    if k in CLIPS:
        a = frame30(k)
    else:
        a = cv2.imread(str(PHOTOS[23 if k == "Waitblock" else k]), cv2.IMREAD_GRAYSCALE)
    native = a.shape[1], a.shape[0]
    if a.shape[1] > 3000:
        a = cv2.resize(a, (2600, round(a.shape[0] * 2600 / a.shape[1])), interpolation=cv2.INTER_AREA)
    if mode == 1:
        a = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(19, 19)).apply(a)
    kps, d = cv2.SIFT_create(
        nfeatures=36000, contrastThreshold=0.015 if not mode else 0.021, edgeThreshold=11
    ).detectAndCompute(a, None)
    xy = np.array([p.pt for p in kps]) + 0.5
    xy *= np.array(BASE.get(k, native)) / np.array([a.shape[1], a.shape[0]])
    return xy, np.sqrt(d / (d.sum(1, keepdims=True) + 1e-7)), native


def pair(k, j, mode=0, th=0.805):
    cv2.setRNGSeed(1119)
    a, da, _ = features(k, mode)
    b, db, dim = features(j, mode)
    idx = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 100}).knnMatch(da, db, k=2)
    values = sorted(
        [(u.distance / v.distance, u.queryIdx, u.trainIdx) for u, v in idx if u.distance < th * v.distance]
    )
    rows = np.array([[*a[m], *b[n], score] for score, m, n in values])
    if len(rows) < 15:
        raise RuntimeError(f"Too few correspondences: {k} to {j}")
    ij = np.unique(rows[:, 2:4].round(1), axis=0, return_index=True)[1]
    rows = rows[np.sort(ij)]
    A = rows[:, :2] * (2280 / max(BASE[k]))
    B = rows[:, 2:4] * (2280 / dim[0])
    _, good = cv2.findFundamentalMat(A, B, cv2.USAC_MAGSAC, 1.9, 0.9999, 30000)
    if good is None:
        raise RuntimeError(f"No geometry: {k} to {j}")
    good = good[:, 0] > 0
    print(k, j, mode, len(rows), good.sum(), "median", np.round(np.median(rows[good, :2], 0), 2), flush=True)
    return np.c_[rows, good]


def go(k):
    folder = WORK / "features"
    folder.mkdir(exist_ok=True, parents=True)
    for mode in (0, 1):
        for j in VIEWS[k]:
            path = folder / f"{k}-{j}-{mode}.npy"
            if not path.exists():
                np.save(path, pair(k, j, mode))


@lru_cache(None)
def ground():
    return bundle()[1]


def controls(name):
    # Approximate hydraulic and stone-edge marks are diagnostic only.
    # The final solver below retains static marks and masks the rest.
    if name == "Filippo":
        obs = [
            (4, 116, 375, 3),
            (5, 141.5, 372, 3),
            (6, 320.0, 177.1, 3.4),
            (14, 212, 516, 3),
            (15, 232.5, 465, 2.3),
            (16, 230, 496, 3),
            (17, 163, 438, 3.5),
            (18, 184, 460, 3),
            (19, 280.5, 450, 4),
            (20, 200.0, 614.5, 5.0),
            (21, 183.0, 664.0, 6.0),
            (23, 366, 554, 2.6),
            (24, 378, 559, 3.0),
            (27, 371, 522, 5.0),
            (28, 461, 531, 9.0),
            (29, 492.5, 670, 3.7),
            (30, 517.5, 686, 4.0),
            (31, 515, 701, 3.7),
            (32, 499, 638, 4.5),
            (35, 494.5, 485, 2.4),
            (36, 506.5, 490, 2.8),
            (37, 526.0, 490, 3.0),
            (38, 535.0, 517.0, 5.0),
            (39, 569, 495, 3.0),
            (40, 585, 527.0, 3.3),
        ]
        xyz = ground()
        return [(*xyz[i], x, y, w, sidebank.tracks[i][0]) for i, x, y, w in obs]
    low = [
        (-7.53, -5.484, 24.075, 192.0, 313.5, 425.0, 129.0, 1.35, "south post"),
        (-9.89, 2.587, 24.075, 266.0, 316.0, 546.0, 139.0, 1.35, "north post"),
        (-7.53, -5.484, 23.24, 192.0, 322.0, 425.0, 141.0, 1.35, "deck left"),
        (-9.89, 2.587, 23.24, 266.0, 324.0, 546.0, 151.0, 1.35, "deck right"),
        (-7.53, -5.484, 22.05, 192.0, 334.0, 426.0, 155.0, 2.0, "beam left"),
        (-9.89, 2.587, 22.05, 266.0, 337.0, 546.0, 168.0, 2.0, "beam right"),
        (1.6, -9.4, 19.49, 134, 352, 332.0, 177.0, 8.0, "upper left"),
        (4.42, 6.2, 19.49, 289.0, 348, 591.0, 178.0, 8.0, "upper right"),
        (55.53, 9.42, 8.96, 379.0, 405.0, 737, 259, 12.0, "north jet left"),
        (53.0, 15.2, 8.96, 479.0, 410.0, 893, 266, 20.0, "north jet right"),
        (62.0, -0.8, 5.7, 68.0, 490.0, 218, 357, 18.0, "south outlet"),
        (60.0, 3.75, 5.1, 204.0, 505.0, 413.0, 385.0, 18.0, "mid outlet"),
        (58.32, 12.3, 2.39, 445, 582, 827.0, 539.0, 12.0, "north splash"),
        (64, 1.4, 2.39, 189.0, 602.0, 410.0, 550.0, 14.0, "south splash"),
        (57.0, 6, 8.96, 310.0, 414, 654.0, 262.0, 33.0, "block"),
    ]
    j = 0 if name == "Glenn" else 2
    return [(*d[:3], *d[3 + j : 5 + j], d[7] * (1 if not j else 1.5), d[8]) for d in low]


def ctrl(name):
    z = controls(name)
    v = np.array([r[:-1] for r in z])
    return v[:, :3], v[:, 3:5], v[:, 5]


def view(name, p, sky=2):
    w, h = BASE[name]
    row = np.r_[p[:3], p[:3] + axes(*p[3:6])[2] * 65.0, np.degrees(2 * np.arctan(h * 0.5 / p[6])), -p[5]]
    if len(p) >= 9:
        row = np.r_[row, p[7] / w, p[8] / h]
    return [row.tolist(), row.tolist(), sky]


@lru_cache(maxsize=1)
def side():
    return bundle()[0]


@lru_cache(maxsize=1)
def rig():
    pose = np.load("work/cataract/metric.npz")["pose"]
    return dict(zip((83, 84, 68), pose))


def img(k):
    if k in (83, 84, 68):
        return (960.0, 720.0 if k == 68 else 641.0)
    if k in (99, 36, 32):
        return sidebank.SIZES[k]
    if k in (137, 35):
        return (960.0, 641.0)
    raise ValueError(k)


@cache
def matrix(k):
    if k in (99, 36, 32):
        p = side()[k][:7]
    elif k in rig():
        p = rig()[k]
    elif k in (137, 35):
        data = json.loads((ROOT / "scripts/iceland/compare/views.json").read_text())
        q = data["fall" + str(k)][0]
        v = np.array(q[3:6]) - q[:3]
        a = np.arctan2(v[0], v[1])
        b = np.arctan2(v[2], np.linalg.norm(v[:2]))
        p = np.r_[q[:3], a, b, -q[7], 0.5 * 960 * 9 / 16 / np.tan(np.radians(q[6]) / 2)]
    else:
        raise ValueError(k)
    return camera(p, img(k))


def qmatrix(name, p):
    m = camera(np.array(p)[:7], BASE[name])
    if len(p) >= 9:
        m[:2] += np.array(p[7:9])[:, None] * m[2]
    return m


def screen(P, x):
    p = x @ P[:, :3].T + P[:, 3]
    return p[:, :2] / p[:, 2:]


def epi(A, B, a, b):
    o = -np.linalg.solve(A[:, :3], A[:, 3])
    v = B[:, :3] @ o + B[:, 3]
    F = np.cross(np.eye(3), v) @ B[:, :3] @ np.linalg.inv(A[:, :3])
    x, y = np.c_[a, np.ones(len(a))], np.c_[b, np.ones(len(b))]
    fx = x @ F.T
    return np.sum(y * fx, axis=1) / np.maximum(np.linalg.norm(fx[:, :2], axis=1), 1e-9)


def triangulate(A, B, a, b):
    s = cv2.triangulatePoints(A, B, a.T.copy(), b.T.copy()).T
    return s[:, :3] / s[:, 3:]


def load(name, k, threshold=0.805):
    u = np.concatenate([np.load(WORK / "features" / f"{name}-{k}-{i}.npy") for i in range(2)])
    u = u[(u[:, 5] > 0) & (u[:, 4] < threshold)]
    order = np.argsort(u[:, 4])
    _, i = np.unique(np.round(u[order, :2] * 0.37), axis=0, return_index=True)
    u = u[order[np.sort(i)]]
    w, h = Image.open(PHOTOS[k]).size
    a = u[:, 2:4] * np.array(img(k)) / [w, h]
    if k in (99, 36, 32):
        p = side()[k]
        a = sidebank.undist(p, k, a) - p[9:]
    return np.c_[u[:, :2], a, u[:, 4]]


def cross(name, k, j, dist=0.65):
    u = load(name, k)
    v = load(name, j)
    d, i = cKDTree(v[:, :2]).query(u[:, :2])
    good = d < dist
    a = u[good, 2:4]
    b = v[i[good], 2:4]
    A, B = matrix(k), matrix(j)
    w = triangulate(A, B, a, b)
    e = epi(A, B, a, b)
    return np.c_[w, (u[good, :2] + v[i[good], :2]) * 0.5, e, u[good, 4], v[i[good], 4]]


def cells(name, xy):
    scale = max(BASE[name]) / 900
    return np.floor(xy / np.array([54.0 * scale, 43.0 * scale])).astype("i")


def fold(name, xy):
    c = cells(name, xy)
    return (c[:, 0] + 2 * c[:, 1]) % 5


def qa(name, z):
    return np.round(np.percentile(abs(z), [50, 90]), 3) if len(z) else []


@lru_cache(48)
def tracks3(name, omit=None):
    out = []
    for a, b in itertools.combinations(VIEWKEYS[name], 2):
        if omit in [a, b]:
            continue
        z = cross(name, a, b)
        good = (
            (abs(z[:, 5]) < (2.7 if name == "Filippo" else 0.95))
            & (z[:, 2] > 1.0)
            & (z[:, 2] < 26.0)
            & (np.linalg.norm(z[:, :2], axis=1) < 104.0)
        )
        if name == "Waitblock":
            good &= z[:, 4] > 167.0
        s = np.maximum(1.0, 0.5 * (z[:, 6] + z[:, 7]) / 0.71)
        out.append(np.c_[z[good, :5], s[good]])
    if not out:
        return np.zeros((0, 6))
    z = np.concatenate(out)
    # Deduplicate triplets from one target pixel matching 3+ reference images.
    order = np.argsort(z[:, 5])
    _, ix = np.unique(np.floor(z[order, 3:5] * 0.44), axis=0, return_index=True)
    return z[order[np.sort(ix)]]


@lru_cache(30)
def tracks2(name, k):
    u = load(name, k)
    if name == "Waitblock":
        u = u[u[:, 1] > 167.0]
    # Assumes 2-3px localization in the native full resolution image.
    return u


def zone(name, u):
    X, Y = u[:, 0], u[:, 1]
    mask = np.ones(len(u), bool)
    if name == "Glenn":
        mask &= (
            (Y < 303)
            | ((Y > 323) & (Y < 380) & ((X < 112) | (X > 310) | ((X > 204) & (X < 276))))
            | ((Y >= 379) & (Y < 442) & ((X > 485) | ((X > 118) & (X < 183)) | ((X > 303) & (X < 369))))
        )
    elif name == "Filippo":
        mask &= (
            (Y < 421)
            | ((Y >= 421) & (Y < 531) & ((X > 228) | ((X > 58) & (X < 136)) | (Y < 456)))
            | ((Y >= 531) & (Y < 690) & (X > 363))
        )
    else:
        mask &= (Y < 236) & ((X < 296) | (X > 620) | ((X > 436) & (X < 557))) | (
            (Y >= 236)
            & (Y < 510)
            & ((X < 185) | (X > 929) | ((X > 597) & (X < 700)) | ((X > 243) & (X < 397) & (Y < 328)))
        )
    return mask


def evaluator(name, hold=None, omit=None, rad=False, xt=None):
    z = tracks3(name, omit)
    z = z[zone(name, z[:, 3:5])]
    w, h = BASE[name]
    x, t, s = ctrl(name)
    if name == "Filippo":
        use = np.ones(len(x), bool)
        use[[5, 6, 7, 9, 10, 14, 16]] = False
        x, t, s = x[use], t[use], s[use]
    else:
        x, t, s = x[:6], t[:6], s[:6]

    # Filtering is in the unknown camera's 2D coordinates, never on
    # estimated reprojection residuals.
    def keep(u):
        return np.ones(len(u), bool) if hold is None else fold(name, u) != hold

    keep3 = keep(z[:, 3:5])
    sub = z[keep3]
    p0 = np.array(
        {
            "Glenn": [93.0, 8.0, 6.0, -1.62, 0.0, 0.018, 940.0],
            "Filippo": [8.0, -27.6, 23.8, 0.12, -0.042, 0.0, 665.0],
            "Waitblock": [93.0, 7.55, 4.9, -1.60, 0.012, -0.035, 1510.0],
        }[name]
    )
    if name == "Waitblock":
        x, t, s = x[:0], t[:0], s[:0]
    p0 = np.r_[p0, 0.0, 0.0] if rad else p0
    std = np.array(
        {
            "Filippo": [3.0, 3.0, 1.0, 0.019, 0.022, 0.015, 37.0],
            "Glenn": [3.0, 4.0, 0.97, 0.049, 0.024, 0.033, 72.0],
            "Waitblock": [3.0, 4.0, 0.97, 0.049, 0.024, 0.033, 88.0],
        }[name]
    )
    if rad:
        std = np.r_[std, w * 0.013, h * 0.012]
    track2 = []
    for k in VIEWKEYS[name]:
        if k == omit:
            continue
        u = tracks2(name, k)
        # No water-edge pixels as manual anchors. Drop descriptor matches in areas
        # of moving water, people on the deck or retouched background.
        mask = zone(name, u) & (u[:, 4] < 0.765)
        u = u[mask]
        measure = np.clip((u[:, 4] - 0.64) * 2.5 + 0.82, 0.7, 1.39)
        measure *= np.where(u[:, 1] < (425 if name == "Filippo" else 309), 1.06, 0.79)
        track2.append((k, matrix(k), u, keep(u[:, :2]), measure))

    def obj(p, stats=False):
        B = qmatrix(name, p)
        vals = [np.tile((p - p0) / std / 6.0, 36)]
        report = {}
        for k, A, u, ok, sig in track2:
            r = epi(A, B, u[:, 2:4], u[:, :2])
            if stats:
                accepted = r if hold is None else r[~ok]
                report["E" + str(k)] = (len(accepted), qa(name, accepted))
            vals.append(r[ok] / (sig[ok]))
        z0 = z if stats else sub
        residual = screen(B, z0[:, :3]) - z0[:, 3:5]
        vals.append((residual / (z0[:, 5:6])).ravel())
        picks = screen(B, x) - t
        vals.append((picks / s[:, None]).ravel())
        if xt is not None:
            x0, a, s0 = xt
            vals.append(((screen(B, x0) - a) / s0[:, None]).ravel())
        if stats:
            accepted = residual if hold is None else residual[~keep3]
            report["cycles"] = (len(accepted), qa(name, np.linalg.norm(accepted, axis=1)))
            report["ctrl"] = (len(picks), qa(name, np.linalg.norm(picks, axis=1)))
            return report
        return np.concatenate(vals)

    return obj, p0


def solve(name, **kw):
    f, p = evaluator(name, **kw)
    for loss, scale in [("soft_l1", 4.1), ("cauchy", 2.31), ("cauchy", 1.33)]:
        result = least_squares(f, p, loss=loss, f_scale=scale, x_scale="jac", max_nfev=98)
        p = result.x
    return p, f(p, True)


def extras(name="Filippo"):
    assert name == "Filippo"
    pieces = []
    for pair in ("36-32", "99-36", "99-32"):
        q = np.load(Path("work/side10") / ("dense" + pair + ".npz"))
        valid = (q["sim"] > 0.56) & (q["lr"] < 0.8)
        xyz = q["xyz"][valid]
        for k in map(int, pair.split("-")):
            if k == 32:
                continue
            B = matrix(k)
            r = screen(B, xyz)
            keys = load(name, k, 0.80)
            keys = keys[keys[:, 1] > 406.0]
            d, i = cKDTree(r).query(keys[:, 2:4], k=1)
            good = d < 1.66
            u = keys[good, :2]
            X = xyz[i[good]].astype(float)
            # slide a fraction of a source pixel along the measured camera range
            # to retain the original keypoint, avoiding an MVS-grid quantisation.
            ray = np.c_[keys[good, 2:4], np.ones(len(X))] @ np.linalg.inv(B[:, :3]).T
            Z = X @ B[2, :3] + B[2, 3]
            X0 = Z[:, None] * ray + side()[k][:3]
            pieces.append(np.c_[X0, u, 1.22 + 1.35 * d[good], d[good], np.full(len(u), k)])
    z = np.vstack(pieces)
    order = np.argsort(z[:, 6])
    _, ix = np.unique(np.floor(z[order, 3:5] / 4), axis=0, return_index=True)
    z = z[order[np.sort(ix)]]
    # A 24x20 px exclusion near the independently triangulated 32-36 pixel.
    z = z[(abs(z[:, 3] - 99.42) > 12) | (abs(z[:, 4] - 504.0) > 10)]
    return z


def robust_stats(x):
    x = np.asarray(x, dtype=float)
    return {
        "n": len(x),
        "q50_q90_q100": np.round(np.percentile(np.abs(x), [50, 90, 100]), 4).tolist() if len(x) else [],
    }


def reprojection(nm, p, z):
    return np.linalg.norm(screen(qmatrix(nm, p), z[:, :3]) - z[:, 3:5], axis=1)


def fit_one(nm, hold=None, omit=None, offset=None):
    if nm == "Filippo":
        z = extras()
        good = zone(nm, z[:, 3:5])
        if hold is not None:
            good &= fold(nm, z[:, 3:5]) != hold
        if omit is not None:
            good &= z[:, 7] != omit
        q = z[good]
        extra = (q[:, :3], q[:, 3:5], 0.86 * q[:, 5])
    else:
        extra = None
    use_offset = nm != "Glenn" if offset is None else offset
    return solve(nm, xt=extra, rad=use_offset, hold=hold, omit=omit)


def inspect(nm):
    p, d = fit_one(nm)
    z = tracks3(nm)
    z = z[zone(nm, z[:, 3:5])]
    targets = {"cycle": z}
    if nm == "Filippo":
        q = extras()
        targets["stereo"] = q[zone(nm, q[:, 3:5])]
    etest = {k: [] for k in targets}
    etest.update({"epi" + str(k): [] for k in VIEWKEYS[nm]})
    candidates = []
    for foldid in range(5):
        ph, _ = fit_one(nm, hold=foldid)
        candidates.append(ph)
        for lab, a in targets.items():
            sel = a[fold(nm, a[:, 3:5]) == foldid]
            etest[lab].extend(reprojection(nm, ph, sel))
        for k in VIEWKEYS[nm]:
            u = tracks2(nm, k)
            ok = (u[:, 4] < 0.765) & zone(nm, u) & (fold(nm, u[:, :2]) == foldid)
            e = epi(matrix(k), qmatrix(nm, ph), u[ok, 2:4], u[ok, :2])
            etest["epi" + str(k)].extend(e)
    source = {}
    for k in VIEWKEYS[nm]:
        ph, _ = fit_one(nm, omit=k)
        u = tracks2(nm, k)
        ok = (u[:, 4] < 0.765) & zone(nm, u)
        e = epi(matrix(k), qmatrix(nm, ph), u[ok, 2:4], u[ok, :2])
        source[k] = {
            "P": ph.tolist(),
            "distance_m": round(float(np.linalg.norm(ph[:3] - p[:3])), 5),
            "source_epi_px": robust_stats(e),
        }
    # Attribution diagnostics. Full-image transfer from all filtered pairs
    # kept separately from filtered, blocked resection residuals.
    checks = {}
    for k in VIEWKEYS[nm]:
        u = tracks2(nm, k)
        e = epi(matrix(k), qmatrix(nm, p), u[:, 2:4], u[:, :2])
        checks[k] = robust_stats(e)
    P = qmatrix(nm, p)
    z_all = ctrl(nm)
    if nm == "Filippo":
        ij = [9, 10]
        independent = cross(nm, 36, 32, 0.8)
        check = reprojection(nm, p, independent).round(3).tolist()
        validation = {
            "excluded_clast_and_step_px": np.round(screen(P, z_all[0][ij]) - z_all[1][ij], 2).tolist(),
            "excluded_36_32_keypoint_error_px": check,
        }
    else:
        validation = {
            "posts_and_beam_mark_error_xy_px": np.round(screen(P, z_all[0][:6]) - z_all[1][:6], 2).tolist()
        }
    effective = view(nm, p)[0]
    yaw, pitch, roll = np.degrees(p[3:6])
    baseline = screen(P, z_all[0])
    delta = np.stack([screen(qmatrix(nm, ph), z_all[0]) for ph in candidates]) - baseline
    probe = robust_stats(np.linalg.norm(delta, axis=2).ravel())
    alt, _ = fit_one(nm, offset=nm == "Glenn")
    alternate = np.linalg.norm(screen(qmatrix(nm, alt), z_all[0]) - baseline, axis=1)
    camera = {
        "label": nm,
        "width_height": BASE[nm],
        "frame0": 30 if nm != "Waitblock" else None,
        "enu_m": p[:3].tolist(),
        "yaw_pitch_roll_deg": np.round([yaw, pitch, roll], 6).tolist(),
        "focal_px": float(p[6]),
        "centre_shift_px": p[7:].tolist() if len(p) > 7 else [0.0, 0.0],
        "vfov_deg": effective[6],
        "eye_target_vfov_roll_offset": effective,
        "projection": P.tolist(),
        "fitted": {k: {"n": int(n), "q50_q90": list(a)} for k, (n, a) in d.items()},
        "all_SIFT_MAGSAC_inliers_fit_epi_px": checks,
        "holdout": {k: robust_stats(v) for k, v in etest.items()},
        "five_refits_enu_range_m": np.round(np.ptp(np.stack(candidates)[:, :3], axis=0), 4).tolist(),
        "five_refits_vfov_range_deg": round(float(np.ptp([view(nm, ph)[0][6] for ph in candidates])), 5),
        "five_refits_mark_transfer_px": probe,
        "alternative_principal_point_shift_m": round(float(np.linalg.norm(alt[:3] - p[:3])), 5),
        "alternative_principal_point_mark_errors_px": robust_stats(alternate),
        "omit_reference": source,
        **validation,
    }
    print(
        nm,
        "centre",
        np.round(p[:3], 4),
        "vfov",
        round(effective[6], 4),
        "held",
        camera["holdout"],
        "range",
        camera["five_refits_enu_range_m"],
        "probe",
        probe,
        flush=True,
    )
    return p, camera


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--features", action="store_true", help="Only compute feature correspondences")
    args = parser.parse_args()
    if not (AIR / "clips").is_dir():
        parser.error("Run from the reconstruction cache containing refs/air14/clips")
    cv2.setNumThreads(3)
    for nm in BASE:
        go(nm)
    if args.features:
        raise SystemExit
    records = {}
    book = {}
    for nm in BASE:
        p, c = inspect(nm)
        records[nm] = c
        for suffix, sky in [("", 2), ("-Sun", 4), ("-Autumn", 3)]:
            book[nm + suffix] = view(nm, p, sky)
    (WORK / "poses.json").write_text(json.dumps(records, indent=2) + "\n")
    (WORK / "view.json").write_text(json.dumps(book, indent=1) + "\n")
