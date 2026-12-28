"""Refit the four new aerial cameras on fixed reference charts, then align rotated previews to the native TIFF windows."""

import os
from pathlib import Path

import cv2
from common import (
    OUT,
    Ground,
    Image,
    cams,
    checked,
    digest,
    film,
    note,
    np,
    preview,
    read,
    shots,
)
from images import build
from scipy.ndimage import gaussian_filter

cv2.setNumThreads(2)
cv2.setRNGSeed(1189)

D = OUT / "registration"
D.mkdir(exist_ok=True)


def ref2():
    img = np.array(
        Image.open(Path(os.environ["I"]) / "ortho/19910722_ground_2m.tif").crop(
            (1000, 500, 4000, 3000)
        )
    )
    return img, -3000.0, 5000.0, 2.0


def match_ncc(s, t):
    if np.std(t) < 1.35:
        return None
    v = cv2.matchTemplate(s, t, cv2.TM_CCOEFF_NORMED)
    _, a, _, (j, i) = cv2.minMaxLoc(v)
    if a < 0.32 or min(i, j, v.shape[0] - 1 - i, v.shape[1] - 1 - j) < 1:
        return None
    peak = v[i - 1 : i + 2, j - 1 : j + 2].copy()
    v[max(0, i - 4) : i + 5, max(0, j - 4) : j + 5] = -2
    if a < np.max(v) + 0.045:
        return None

    def sub(a, b, c):
        return 0.5 * (c - a) / max(1e-5, 2 * b - c - a)

    return j + sub(*peak[1]), i + sub(*peak[:, 1]), a


def make_xyz(ref, G):
    im, w, n, p = ref
    e0 = np.arange(im.shape[1], dtype="f") * p + w + p * 0.5
    n0 = n - np.arange(im.shape[0], dtype="f") * p - p * 0.5
    E, N = np.meshgrid(e0, n0)
    return (np.stack((E, N, G.height(E, N)), axis=2).astype("f"), im.astype("f"))


def features(im, n=26000):
    img = im.astype(np.uint8)
    mask = cv2.erode((img > 2).astype("uint8") * 255, np.ones((18, 18), "uint8"))
    contrast = cv2.createCLAHE(
        clipLimit=4.0,
        tileGridSize=(max(2, img.shape[1] // 96), max(2, img.shape[0] // 96)),
    ).apply(img)
    sift = cv2.SIFT_create(nfeatures=n, contrastThreshold=0.025)
    kp, d = sift.detectAndCompute(contrast, mask)
    return np.array([a.pt for a in kp], np.float32) + 0.5, np.sqrt(
        d / d.sum(axis=1, keepdims=True)
    )


def pairs(x, d, y, e, ratio=0.82):
    matcher = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 130})
    ma = [
        (a.queryIdx, a.trainIdx)
        for a, b in matcher.knnMatch(d, e, k=2)
        if a.distance < b.distance * ratio
    ]
    if not ma:
        return np.empty((0, 2)), np.empty((0, 2))
    u, v = np.array(ma).T
    return x[u], y[v]


def quarter(raw):
    h, w = raw.shape
    assert h % 4 == 0 and w % 4 == 0
    return cv2.resize(raw, (w // 4, h // 4), interpolation=cv2.INTER_AREA)


def shift(x, y):
    return np.array([[1.0, 0.0, x], [0.0, 1.0, y], [0.0, 0.0, 1.0]])


def register(raw, q, A, x0, y0):
    # X is one pixel at quarter native scale. The .5 represents its centre.
    T = shift(x0, y0) @ np.diag([4.0, 4.0, 1.0])
    match = quarter(raw)
    old = np.linalg.inv(A) @ T

    def draw(M):
        affine = shift(-0.5, -0.5) @ M @ shift(0.5, 0.5)
        return cv2.warpAffine(
            q,
            affine[:2],
            match.shape[::-1],
            flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
        )

    ref = draw(old)
    mask = cv2.erode(
        np.uint8((match > 8) & (match < 244) & (ref > 8) & (ref < 244)) * 255,
        np.ones((21, 21), "uint8"),
    )

    def hp(t):
        a = t.astype("f")
        d = a - cv2.GaussianBlur(a, (0, 0), 5.0)
        return d / np.sqrt(cv2.GaussianBlur(d * d, (0, 0), 7) + 12.0)

    c = hp(match)
    b = hp(ref)
    xx, yy = np.meshgrid(np.arange(c.shape[1]), np.arange(c.shape[0]))
    keep = (xx // 43 + 3 * (yy // 51)) % 5 == 2
    fit = (~keep).astype("uint8") * mask
    cc, aff = cv2.findTransformECC(
        c,
        b,
        np.eye(2, 3, dtype="f"),
        cv2.MOTION_AFFINE,
        (cv2.TERM_CRITERIA_COUNT | cv2.TERM_CRITERIA_EPS, 50, 1e-6),
        fit,
        3,
    )
    upd = old @ shift(0.5, 0.5) @ np.vstack([aff, [0, 0, 1.0]]) @ shift(-0.5, -0.5)

    def corr(img):
        v = (mask > 24) & keep
        return np.corrcoef(c[v].ravel(), img[v].ravel())[0, 1]

    val0 = corr(b)
    val1 = corr(hp(draw(upd)))
    if val1 <= val0:
        upd = old.copy()
    deformed = draw(upd)
    eval_A = T @ np.linalg.inv(upd)
    # Difference measured via RootSIFT after registration. Geometric holdout only.
    x, d = features(match, 19000)
    y, e = features(deformed, 19000)
    u, v = pairs(x, d, y, e, 0.775)
    test = (u[:, 0] // 43 + 3 * (u[:, 1] // 51)) % 5 == 2
    error = np.linalg.norm(u - v, axis=1)
    print(
        "registration", round(val0, 5), round(val1, 5), score(error[test]), flush=True
    )
    assert max(val0, val1) > 0.72 and np.median(error[test]) < 0.5
    detail = {
        "method": "Masked HP-ECC with independent blocks, test against RootSIFT",
        "cc": float(cc),
        "holdout_correlation_before": float(val0),
        "holdout_correlation_after": float(val1),
        "affine_change": aff.tolist(),
        "check_quarter_error": score(error[test]),
        "fit_quarter_error": score(error[~test]),
    }
    return eval_A, detail


def selected(X):
    return (
        np.floor(X[:, 0] / 110).astype(int) * 3 + np.floor(X[:, 1] / 110).astype(int)
    ) % 7 == 3


def score(x):
    return {
        "count": len(x),
        "p25_50_75_90": np.percentile(x, [25, 50, 75, 90]).round(5).tolist()
        if len(x) > 0
        else None,
    }


def pfit(n, g):
    ref_path = preview(n)
    q = np.array(Image.open(ref_path).convert("L"), "f")
    sx, sy = (-30, 106) if n == "7717" else (-141, 8)
    pitch = 0.08 if n == "7717" else 0.06
    m = cams[n]
    p0 = np.array(
        [
            *m["metadata_center"],
            m["metadata_height"],
            0.0,
            0.0,
            0.068,
            m["metadata_focal_mm"] / pitch,
            q.shape[1] / 2 + sx,
            q.shape[0] / 2 + sy,
        ],
        float,
    )
    p = p0.copy()
    qa = gaussian_filter(q, 0.77)
    if m["resection_seed"] is not None:
        p = np.array(m["resection_seed"])
        p0[:6] = p[:6]
    print("init", n, p.round(3), flush=True)
    obj = []
    for i, ref in enumerate([ref2(), film.chart(False)]):
        G, photo = make_xyz(ref, g)
        steps = (
            [
                (4, 19, 56, 15, 24.0),
                (3, 23, 36, 16, 13.0),
                (2, 19, 23, 16, 8.0),
                (2, 21, 16, 16, 4.0),
                (1, 20, 15, 19, 2.7),
                (1, 23, 10, 19, 1.5),
            ]
            if i == 0
            else [(2, 23, 15, 18, 2.7), (1, 32, 12, 25, 1.35), (1, 31, 9, 22, 0.91)]
        )
        for sub, r, search, gap, tol in steps:
            X, y, c = film.matches(
                film.matrix(p),
                qa if sub >= 3 else q,
                G,
                photo,
                sub,
                r,
                search,
                gap,
                0.48 if sub == 1 else 0.71,
            )
            test = selected(X)
            p = film.adjust(p, p0, [a[~test] for a in (X, y, c)], tol, False)
            err = np.linalg.norm(film.coords(film.matrix(p), X) - y, axis=1)
            strong = (c > 0.50) & test
            print(
                n, i, sub, len(X), p.round(3).tolist(), score(err[strong]), flush=True
            )
        obj.append(
            {
                "reference_step_m": ref[-1],
                "raw_matches": len(X),
                "fitted": score(err[~test]),
                "withheld": score(err[test]),
                "withheld_above_05_ncc": score(err[strong]),
                "withheld_summit_above_05_ncc": score(err[strong & (X[:, 2] > 250)]),
            }
        )
        np.savez_compressed(
            D / f"{n}-ties{i}.npz", xyz=X, uv=y, confidence=c, test=test, resid=err
        )
        del G, photo
    Q = film.matrix(p)
    np.save(D / f"{n}-Q.npy", Q)
    raw = np.array(Image.open(build(n)))
    x0, y0, _x1, _y1 = shots[n]["original"]["crop_xyxy"]
    S, test = register(raw, q.astype("uint8"), np.array(m["pilot_affine"]), x0, y0)
    M = S @ Q
    pts, _ = make_xyz(film.chart(False), g)
    testgrid = pts[::12, ::12]
    drift = np.linalg.norm(
        film.coords(M, testgrid)
        - film.coords(np.asarray(m["native_projection"]), testgrid),
        axis=2,
    )
    px = np.percentile(drift, [50.0, 90.0, 99.0])
    if px[1] > 0.65:
        raise ValueError(f"Unexpected change in alignment for plate {n}, {px}")
    result = {
        "plate": n,
        "parameter": p.tolist(),
        "quicklook": Q.tolist(),
        "raw": M.tolist(),
        "S": S.tolist(),
        "crop": (shift(-x0, -y0) @ M).tolist(),
        "holdout": obj,
        "raw_check": test,
        "drift_px_p50_p90_p99": px.tolist(),
    }
    note(D / f"{n}-refit.json", result)
    print("refit", n, "raw native pixel drift", px, flush=True)


def calibrate():
    for path, sha in read("control.json").items():
        if "19910722" in path:
            checked(digest(Path(os.environ["I"]) / path), sha, path)
    film.ncc = match_ncc
    g = Ground()
    for n in ("7654", "7655", "7656", "7717"):
        pfit(n, g)
