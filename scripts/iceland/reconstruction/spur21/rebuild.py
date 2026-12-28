"""Reconstruct the two pairs of shore cameras and check the 1991 cross-sections."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import rasterio
from PIL import Image
from rasterio.warp import Resampling, reproject, transform

D = Path(__file__).resolve().parent
sys.path.insert(0, str(D.parent))
from geo import Ground


def read(f):
    return json.loads(Path(f).read_text())


crs = "+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +type=crs"
from depth import centre
from geo import axes, decompose
from scipy.optimize import least_squares

cv2.setNumThreads(2)
meta = read(D / "priors.json")


def project(P, xyz):
    q = xyz @ P[:, :3].T + P[:, 3]
    return q[:, :2] / q[:, 2:]


def camera(P):
    d = P[2, :3]
    c = P[:2, :3] @ d
    F = P[:2, :3] - np.outer(c, d)
    f = np.linalg.norm(F, axis=1)
    rot = np.vstack([F / f[:, None], d])
    assert np.abs(rot @ rot.T - np.eye(3)).max() < 0.0001
    return np.r_[*centre(P), *decompose(rot), f[0], c]


def matrix(p):
    r = axes(*p[3:6])
    K = np.array([[p[6], 0, p[7]], [0, p[6], p[8]], [0, 0, 1.0]])
    M = K @ r
    return np.c_[M, -M @ p[:3]]


def pose(P):
    p = camera(P)
    d = P[2, :3]
    return [
        *p[:3],
        *(p[:3] + 790 * d),
        2 * np.rad2deg(np.arctan(450.0 / p[6])),
        -p[5],
        p[7] / 1600.0 - 0.5,
        p[8] / 900.0 - 0.5,
    ]


def raw(k):
    return Path("photo", str(k) + ".jpg")


def obs(k):
    d = Image.open(raw(k)).getexif().get_ifd(34853)
    lat, lon = [np.array([1, 1 / 60, 1 / 3600]) @ np.array(u) for u in (d[2], d[4])]
    x, y = transform("EPSG:4326", crs, [-lon], [lat])
    return np.array([x[0], y[0]])


def match(k, top):
    # Correspondences on the distant mountain transfer the independent calibration.
    key = "bay" + str(k)
    ref = meta[key]
    print("original", k, camera(np.array(ref["P"])))
    imgs = [cv2.imread(str(raw(x)), 0) for x in (k, k + 1)]
    taps = []
    for im, oy in zip(imgs, [ref["crop"][1], top]):
        im = cv2.resize(im, (1632, 1224), interpolation=cv2.INTER_AREA)
        s = cv2.SIFT_create(nfeatures=7000, contrastThreshold=0.012)
        kp, des = s.detectAndCompute(im, None)
        tap = np.array([p.pt for p in kp], np.float32)
        taps.append(((tap + 0.5) * 2 - [0, oy], des))
    m = cv2.BFMatcher().knnMatch(taps[0][1], taps[1][1], k=2)
    pix = (
        np.array(
            [
                [taps[0][0][a.queryIdx], taps[1][0][a.trainIdx]]
                for a, b in m
                if a.distance < 0.73 * b.distance
            ]
        )
        / 2.04
    )
    pix = pix[(pix[:, 0, 1] < (651 if k == 166 else 593)) & (pix[:, 0, 1] > 165)]
    H, mask = cv2.findHomography(pix[:, 0], pix[:, 1], cv2.USAC_MAGSAC, 2.5)
    pairs = pix[mask.ravel() == 1]
    print("far SIFT", len(pix), len(pairs))
    return H, pairs


def paired(k, top, primary):
    _H, pairs = match(k, top)
    p = camera(primary)
    a = p.copy()
    a[7] = 800.0
    a[8] = (1224.0 - top) / 2.04
    p1 = np.c_[pairs[:, 0], np.ones(len(pairs))]
    dirs = p1 @ np.linalg.inv(primary[:, :3]).T
    far = dirs * 2400.0 + p[:3]
    a[:2] += obs(k + 1) - obs(k)

    def cost(z):
        a[3:7] = z
        return (project(matrix(a), far) - pairs[:, 1]).ravel()

    result = least_squares(cost, a[3:7], loss="soft_l1", f_scale=0.7)
    a[3:7] = result.x
    err = np.linalg.norm(cost(result.x).reshape(-1, 2), axis=1)
    print("transfer", k + 1, np.round(a[:7], 4), np.percentile(err, [50, 90]))
    return matrix(a)


def primary(k):
    # Account for the offset between EXIF and mountain-only estimates. Fit two
    # near tie points while keeping the original far skyline stable.
    p0 = camera(np.array(meta["bay" + str(k)]["P"]))
    en = obs(k)
    pts = np.array(
        [
            [235, 1452, 463],
            [150, 1210, 292],
            [410, 1462, 239],
            [195, 875, 110],
            [334, 1693, 322],
            [-165, 655, 92],
            [226, 1815, 374],
            [375, 2005, 63],
        ],
        float,
    )
    distant = project(matrix(p0), pts)
    # End of the projecting steel beam, and the top of the armoured face.
    pts2 = np.array([[1559.3, -210.9, 3.15], [1560.1, -214.2, 3.06]])
    uv = {166: [[140.0, 723.0], [123.0, 725.0]], 168: [[556.0, 647.8], [540.0, 648.0]]}[
        k
    ]
    # Heights and precise fence positions are estimates, not surveyed marks.
    G = Ground(True)
    p = p0.copy()

    def cost(z):
        p[:7] = z
        M = matrix(p)
        near = (project(M, pts2) - uv) / 3.0
        far = (project(M, pts) - distant) / 1.75
        altitude = (p[2] - float(G.height(*p[:2])) - 1.63) / 0.79
        return np.r_[
            near.ravel(),
            far.ravel(),
            (p[:2] - en) / 5.1,
            altitude,
            (p[6] - p0[6]) / 10.0,
            (p[5] - p0[5]) / 0.003,
        ]

    result = least_squares(cost, p0[:7], x_scale="jac", loss="soft_l1", f_scale=1.7)
    p[:7] = result.x
    M = matrix(p)
    print(
        "adjusted",
        k,
        np.round(p, 3),
        "gps",
        en,
        "AGL",
        p[2] - float(G.height(*p[:2])),
        "far",
        np.linalg.norm(project(M, pts) - distant, axis=1).round(2),
        "near",
        np.round(project(M, pts2), 2),
    )
    return M


def calibrate():
    shots = {}
    spec = {}
    pics = Path("ref")
    pics.mkdir(exist_ok=True)
    for k, top in [(166, 612.0), (168, 465.0)]:
        P = primary(k)
        Q = paired(k, top, P)
        for nr, M, y in [(k, P, meta["bay" + str(k)]["crop"][1]), (k + 1, Q, top)]:
            key = "spur" + str(nr)
            v = pose(M)
            shots[key] = [v, v, 2]
            spec[key] = {
                "P": M.tolist(), "eye": v[:3], "gps": obs(nr).tolist(), "crop": [0, y, 3264, 1836]
            }
            im = cv2.imread(str(raw(nr)))
            crop = im[round(y) : round(y) + 1836]
            im = cv2.resize(crop, (1600, 900), interpolation=cv2.INTER_AREA)
            cv2.imwrite(str(pics / (key + ".jpg")), im, [cv2.IMWRITE_JPEG_QUALITY, 97])
            print(
                "estimated tip position",
                key,
                project(M, np.array([[1559.3, -210.9, 3.15]])),
            )
    checked = read(D / "solver.json")
    samples = np.array(
        [
            [1559.3, -210.9, 3.15],
            [1565.7, -284.1, 3.5],
            [150, 1210, 292],
            [330, 1640, 370],
        ],
        float,
    )
    errors = {
        k: float(
            np.max(
                np.linalg.norm(
                    project(np.array(s["P"]), samples)
                    - project(np.array(checked[k]["P"]), samples),
                    axis=1,
                )
            )
        )
        for k, s in spec.items()
    }
    Path("refit.json").write_text(
        json.dumps({"cameras": spec, "delta": errors}, indent=2)
    )
    print("max residual from original fit in pixels", errors)


def prepare(cache, download):
    Path("photo").mkdir(exist_ok=True)
    for src in read(D / "sources.json"):
        out = raw(src["idx"])
        if not out.exists():
            found = next(
                (
                    folder / out.name
                    for folder in cache
                    if (folder / out.name).is_file()
                ),
                None,
            )
            if found:
                try:
                    out.hardlink_to(found)
                except OSError:
                    shutil.copyfile(found, out)
            elif download:
                with urllib.request.urlopen(src["url"], timeout=45) as f:
                    data = f.read(9000000)
                if hashlib.sha256(data).hexdigest() != src["sha256"]:
                    raise ValueError(src["source"])
                out.write_bytes(data)
            else:
                raise FileNotFoundError(
                    str(out) + " missing, use --cache or --download"
                )
        if hashlib.sha256(out.read_bytes()).hexdigest() != src["sha256"]:
            raise ValueError(str(out))


def cross_sections(geo):
    def grid(name, code):
        f = geo / name
        if hashlib.sha256(f.read_bytes()).hexdigest() != code:
            raise ValueError(str(f))
        out = np.zeros((150, 90), np.float32)
        with rasterio.open(f) as data:
            reproject(
                rasterio.band(data, 1),
                out,
                dst_transform=rasterio.transform.from_origin(1520.0, -180.0, 1.0, 1.0),
                dst_crs=crs,
                resampling=Resampling.bilinear,
            )
        return out

    film = grid(
        "19910722_ground_2m.tif",
        "3ae0b3be6f36dc33a9b85aa05c3f0e72184c218d9b677b69ca8ebeee209e8453",
    )
    pgc = grid(
        "arctic2.tif",
        "e93da0e5e72c4cda0d90f46e749b2adb8bdf653f5d7e9a22672537b3e6fa5f56",
    )
    rows = []
    for n in range(-214, -255, -4):
        y = -180 - n
        mask = film[y] > 52
        x = np.where(mask)[0]
        row = {
            "N": n,
            "centre": 1520.0 + float(x[0] + x[-1]) * 0.5 + 0.5,
            "width": float(x[-1] - x[0] + 1),
            "dz": round(float(pgc[y, int(np.median(x))]) - 64.0, 2),
        }
        rows.append(row)
    Path("stations.json").write_text(json.dumps(rows, indent=2))
    print("stations", rows)


def browser(src, root):
    result = Path("webgl")
    result.mkdir(exist_ok=True)
    shutil.copyfile(D / "instrument.js", "instrument.js")
    shutil.copyfile(D / "tracks.json", "tracks.json")
    env = os.environ | {
        "R": str(root),
        "NODE_PATH": str(root / "node_modules"),
        "WIDTH": "1280",
        "EXTRA": str(D / "poses.json"),
    }
    subprocess.run([sys.executable, str(D / "budget.py")], env=env, check=True)
    subprocess.run(
        [
            "node",
            "budget.cjs",
            str(src),
            str(result),
            "still",
            "spur166,spur167,spur168,spur169",
        ],
        env=env,
        check=True,
    )
    data = read(result / "budget.json")
    assert (
        data["check"]["open"] == 0
        and data["check"]["maxCentre"] < 1e-5
        and data["check"]["maxNormal"] < 1e-6
    )
    assert len(data["safety"]) == 2 and not any(
        q["violations"] for q in data["safety"].values()
    )
    assert all(q["min"] > 4 for q in data["clearance"].values())
    print(data["check"], data["safety"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--cache", action="append", default=[], type=Path)
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--geo", type=Path)
    parser.add_argument("--html", type=Path)
    parser.add_argument("--root", type=Path, default=D.parents[3])
    a = parser.parse_args()
    cache = [p.resolve() for p in a.cache]
    geo = a.geo.resolve() if a.geo else None
    html = a.html.resolve() if a.html else None
    root = a.root.resolve()
    a.out.mkdir(exist_ok=True, parents=True)
    os.chdir(a.out)
    if cache or a.download:
        prepare(cache, a.download)
        calibrate()
    if geo:
        cross_sections(geo)
    if html:
        browser(html, root)
