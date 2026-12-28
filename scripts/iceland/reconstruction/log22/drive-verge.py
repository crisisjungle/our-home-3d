"""Refit the road-side turf controls from two flights.
Keep all source pixels in memory. No textures are built here.
Run from the local reconstruction cache with drive-check.cjs output."""

import argparse
import hashlib
import io
import json
import math
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parent))
import cottages
from aerial_views import pose
from municipal import extr, params
from municipal import ray as ground_ray

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("surface", type=Path)
parser.add_argument("--municipal", action="store_true")
directory = parser.parse_args()
tables = directory.surface
n, e = np.mgrid[660:548.99:-0.25, -132:-27.99:0.25]
h, d = (
    np.fromfile(tables / "drive.bin", "<f4").reshape(n.shape + (2,)).transpose(2, 0, 1)
)
xyz = np.stack([e, n, h, np.ones_like(e)], axis=-1)
flights = json.loads(Path("work/sfm/metric.json").read_text())["views"]
flights.extend(json.loads(Path("refs/air14/data/c20.json").read_text()))
poses = {
    Path(g["name"]).stem: pose(g)
    for g in flights
    if Path(g["name"]).stem.startswith(("caio_", "caio2_", "caio20_"))
}
roof, _ = cottages.game()
eaves = np.column_stack((roof[cottages.EAVES], np.ones(4)))
mats = {}
images = {}


def lens(a, w, h):
    eye = np.array(a[:3])
    direction = np.array(a[3:6]) - eye
    direction = direction / np.linalg.norm(direction)
    r = np.cross(direction, [0.0, 0.0, 1.0])
    r = r / np.linalg.norm(r)
    u = np.cross(r, direction)
    roll = 0 if len(a) < 8 else a[7]
    r, u = r * np.cos(roll) + u * np.sin(roll), u * np.cos(roll) - r * np.sin(roll)
    f = 0.5 * h / np.tan(np.deg2rad(a[6] * 0.5))
    mat = np.array(
        [r * f + 0.5 * w * direction, -u * f + 0.5 * h * direction, direction]
    )
    return np.column_stack((mat, -mat @ eye))


def project(m, p):
    v = p @ m.T
    return v[..., :2] / v[..., 2:] - 0.5


def add(tag, mat, obs, img):
    # One common image translation based on all four roof ends. Do not
    # fit the eaves or move the buildings here.
    discrepancy = obs - project(mat, eaves)
    correction = np.median(discrepancy, axis=0)
    mat[:2] += correction[:, None] * mat[2]
    mats[tag] = mat
    images[tag] = img


# The 3840 by 2160 originals are used for 34476928 and 34476925,
# the independent 34476920 frames have already been reduced to 2400.
# Match the same quality-98 local inspection crops as the pilot review.
for tag, source, x, y, w in [
    ("arc01", "caio_001", 0, 1404, 1160),
    ("arc07", "caio_007", 0, 1444, 1160),
    ("arc18", "caio_018", 410, 1472, 1160),
    ("row13", "caio_013", 0, 1388, 1200),
    ("row23", "caio_023", 388, 1354, 1300),
    ("row27", "caio_027", 422, 1380, 1300),
    ("look18", "caio2_018", 0, 1373, 1160),
    ("low01", "caio20_001", 0, 560, 750),
    ("low09", "caio20_009", 0, 670, 750),
]:
    low = source.startswith("caio20")
    path = (
        Path("refs/air14/frames/caio20") / (source[-3:] + ".jpg")
        if low
        else Path("work/sfm/hd") / (source + ".png")
    )
    with Image.open(path) as im:
        width, height = im.size
        crop = im.crop((x, y, x + w, y + w // 2))
        if tag.startswith(("row", "low")):
            buf = io.BytesIO()
            crop.save(buf, format="JPEG", quality=98, subsampling=0)
            encoded = np.frombuffer(buf.getbuffer(), dtype="u1")
        else:
            encoded = cv2.imencode(".jpg", np.asarray(crop)[:, :, ::-1], [1, 98])[1]
    mat = lens(poses[source], width, height)
    mat[:2] -= np.array([[x], [y]]) * mat[2]
    if low:
        obs = np.asarray(cottages.CHECK[source]).reshape(4, 2) / 3 * 0.625
    else:
        obs = np.asarray(cottages.FIT[source]).reshape(8, 2)[cottages.EAVES] / 3
    add(tag, mat, obs - [x + 0.5, y + 0.5], cv2.imdecode(encoded, cv2.IMREAD_COLOR))

if directory.municipal:
    from municipal import shot

    sources = json.loads(
        (Path(cottages.__file__).parent / "log22" / "sources.json").read_text()
    )
    params0 = np.array(params["solution"])
    for number in (806, 809):
        source = next(u for u in sources if u["name"] == "DJI 0" + str(number))
        path = Path(source["path"])
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["sha256"]:
            raise ValueError("Unexpected " + str(path))
        eye = extr(params0, number)[0]
        mat = lens(
            [*eye, -101.0, 679.0, 24.0, 5.828 if number == 809 else 5.11], 1264, 632
        )
        Y0, X0 = np.mgrid[:632, :1264]
        direction = (
            np.stack([X0 + 0.5, Y0 + 0.5, np.ones_like(X0)], axis=-1)
            @ np.linalg.inv(mat[:, :3]).T
        )
        uv = (
            shot(params0, number, (eye + direction).reshape(-1, 3)).reshape(
                632, 1264, 2
            )
            - 0.5
        )
        im = cv2.remap(cv2.imread(str(path)), uv.astype("f"), None, cv2.INTER_LINEAR)
        img = cv2.imdecode(cv2.imencode(".jpg", im, [1, 98])[1], cv2.IMREAD_COLOR)
        ray0 = ground_ray(
            params0, number, np.asarray(cottages.CHECK[number]).reshape(4, 2) / 3
        )
        obs = project(mat, np.column_stack((eye + ray0, np.ones(4))))
        add("farm" + str(number), mat, obs, img)


def view(k):
    return images[k]


def camera(k, width, height):
    assert images[k].shape[:2] == (height, width)
    return mats[k]


def grey(im):
    return np.log1p(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype("f"))


def ray(k, img, p):
    return project(mats[k], p)


cv2.setNumThreads(1)
fit = ["arc01", "arc07", "row13", "row23", "low09"]
test = ["row27", "low01", "arc18", "look18"] + (
    ["farm806", "farm809"] if directory.municipal else []
)
ROI = np.s_[128:308, 68:356]
X = xyz[ROI]
E, N, H = X[..., 0], X[..., 1], X[..., 2]
road = cv2.dilate(d, np.ones((7, 7), "u1"))[ROI]
keep = (road < 0.013) & (N > 585.4) & (N < 624.5) & (E < -45) & (E > -112)
keep &= ~((N > 617.18) & (E > -73) & (E < -56))
keep &= ~((N > 619) & (E > -76) & (E < -73))
keep &= (E > -104) | (N > 605)
# The H axis includes the conversion uncertainty of the source DEM and the
# unknown vertical extent of a shadowed patch or bank. Keep the base intact.
axes = np.round(np.arange(-0.42, 1.21, 0.09), 3)


def prep(k):
    im = view(k)
    q = grey(im)
    p = camera(k, im.shape[1], im.shape[0])
    B = X @ p.T
    s = (p[0, 0] * B[..., 2] - B[..., 0] * p[2, 0]) / (B[..., 2] ** 2)
    r = np.clip(float(np.median(s)), 3.9, 10.0)

    def blur(x, y):
        return cv2.GaussianBlur(q, (0, 0), r * x, sigmaY=r * y)

    val = blur(1.61, 0.846) - blur(0.273, 0.125)
    val = np.clip(val, -0.33, 0.799)
    val[:4, :] = val[-4:, :] = val[:, :4] = val[:, -4:] = -1.0

    def project(h):
        v = B + p[:, 2] * np.asarray(h)[..., None]
        xy = v[..., :2] / v[..., 2:] - 0.5
        return cv2.remap(val, xy.astype("f"), None, cv2.INTER_LINEAR, borderValue=-1.0)

    return project


def extract():
    arr = np.array([[f(z) for z in axes] for f in map(prep, fit)])
    # Dark core shared across oblique rays. Retain visibility in the low camera.
    sel = np.sort(arr, axis=0)
    score = (
        0.39 * sel[1]
        + 0.31 * sel[2]
        + 0.18 * sel[3]
        + 0.12 * arr[-1]
        - 0.054 * (axes[:, None, None] - 0.24) ** 2
    )
    support = (arr > 0.09).sum(axis=0)
    score[(support < 4) | (arr[-1] < 0.042)] = -1.0
    q = score.max(axis=0)
    h = score.argmax(axis=0)
    peaks = cv2.dilate(
        q.astype("f"), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 11))
    )
    I, J = np.where((q >= peaks - 1e-6) & (q > 0.164) & keep)
    points = []
    raw = []
    for i, j in sorted(zip(I, J), key=lambda p: -q[p]):
        e, n = E[i, j], N[i, j]
        if any((b - e) ** 2 + 0.67 * (a - n) ** 2 < 2.05 for b, a, *_ in points):
            continue
        k = h[i, j]
        t = q[i, j]
        # Estimate a footprint with a truncated local covariance of the core.
        a, b = np.s_[i - 9 : i + 10, j - 9 : j + 10]
        dz = axes[k]
        u0, v0 = E[a, b] - e, N[a, b] - n
        d = u0**2 + v0**2
        v = score[k, a, b]
        wt = np.maximum(0, v - 0.37 * t) ** 0.76 * np.exp(-d * 0.34) * keep[a, b]
        wt /= max(0.001, wt.sum())
        du = np.sum(wt * u0)
        dv = np.sum(wt * v0)
        V = np.array([u0 - du, v0 - dv]).reshape(2, -1)
        val, vec = np.linalg.eigh((V * wt.ravel()) @ V.T)
        angle = (math.atan2(*vec[::-1, 1]) + math.pi / 2) % math.pi - math.pi / 2
        rz, rx = np.sort(np.clip(np.sqrt(np.maximum(val, 0)) * 1.633, 0.41, 1.7))
        weight = np.clip(0.46 + 0.83 * t, 0.484, 1)
        points.append([e + 0.65 * du, n + 0.65 * dv, rx, rz, angle, weight, dz])
        raw.append(
            {
                "point": np.round(points[-1], 3).tolist(),
                "iso": round(t, 3),
                "score": np.round(arr[:, k, i, j].astype(float), 3).tolist(),
            }
        )
    return np.array(points), raw


def sampling(k, pts):
    a, b, _, _, _, _, dz = pts.T
    h = map_coordinates(H, [(N[0, 0] - b) * 4, (a - E[0, 0]) * 4], order=1)
    p = np.stack([a, b, h + dz, np.ones_like(a)], -1)
    im = view(k)
    q = grey(im)
    uv = ray(k, im, p)
    # Robust median point contrast against the adjacent field.
    r = 5.1 if k.startswith("low") else 8.7
    lg = cv2.GaussianBlur(q, (0, 0), r * 0.277, sigmaY=r * 0.118)
    bg = cv2.GaussianBlur(q, (0, 0), r * 1.57, sigmaY=r * 0.72)
    out = map_coordinates(bg - lg, uv[:, ::-1].T, order=1, cval=np.nan)
    return np.clip(out, -0.44, 0.71)


def assess(pts):
    summary = {}
    for k in fit + test:
        s = sampling(k, pts)
        u = []
        for a in np.arange(0, 6.28, np.pi / 8):
            q = pts.copy()
            q[:, 0] += 3.92 * np.cos(a)
            q[:, 1] += 3.92 * np.sin(a)
            u.append(np.nanmedian(sampling(k, q)))
        val = (
            np.array(
                [
                    np.isfinite(s).sum(),
                    np.nanmedian(s),
                    np.nanmedian(u),
                    np.max(u),
                    np.mean(s[np.isfinite(s)] > 0.085),
                ]
            )
            .round(3)
            .tolist()
        )
        print(k, val)
        summary[k] = val
    return summary


points, records = extract()
fixed = json.loads((tables / "drive-controls.json").read_text())
controls = []
for row in sorted(records, key=lambda item: item["point"][1]):
    a, b, c, minor, phi, w, z = row["point"]
    controls.append(
        [
            round(a, 1),
            round(b, 1),
            round(c, 2),
            round(minor, 2),
            round(phi, 2),
            round(w, 2),
        ]
    )
print(
    "Localized controls",
    len(controls),
    "manual verge patches",
    len(fixed) - len(controls),
)
if controls != fixed[:49]:
    raise ValueError(
        "Controls differ. Confirm original images and OpenCV/Pillow versions."
    )
print(
    "Camera, valid projections, median contrast, shifted median and highest shifted median, share above .085"
)
summary = assess(points)
# The continuous roadside band is sampled manually from this profile. These
# positions verify its broad bearing and extent, not each individual stem.
profile = []
for key in ("row13", "row23", "arc01", "arc07", "row27", "arc18"):
    uv = project(mats[key], xyz + [0, 0, 0.078, 0])
    tone = grey(cv2.remap(view(key), uv.astype("f"), None, cv2.INTER_CUBIC))
    from scipy.ndimage import gaussian_filter

    profile.append(gaussian_filter(tone, 26) - gaussian_filter(tone, 2))
width = np.arange(2.75, 8.1, 0.25)
for x, y, *_ in fixed[49:]:
    nz = (660.0 - y) * 4
    i = round(nz)
    center = e[i, (d[i] > 0.75) & (e[i] > -104) & (e[i] < -91)].mean()
    points2 = np.stack([np.full_like(width, nz), 4 * (132.0 + center + width)])
    peak = []
    for frames in [profile[:4], profile[4:]]:
        band = map_coordinates(np.mean(frames, axis=0), points2, order=1)
        peak.append(round(center + width[np.argmax(band)], 1))
    print("roadside rise [E,N]", [x, y], "peak E (fit/holdout)", peak)
