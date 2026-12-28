"""Project the two attribution-licensed altar photographs onto model surfaces.

Run with a scratch directory, retaining the filenames in sources.json.
Only works credited to Dall'Orto are sampled. Neither the Veneranda
Fabbrica comparison image nor Bisi's drawing is used as a texture.
"""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import cv2 as cv
import numpy as np
from calibrate import proj
from portraits import PLACEMENT, PORTRAITS, SCULPTURES

from relief import SHAPES, TABLET, relief_field

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2] / "web/europe/inside/tecla"
SURVEY = json.loads((HERE / "alignment.json").read_text())
RECORDS = json.loads((HERE / "sources.json").read_text())


def source(work, key):
    r = RECORDS[key]
    f = work / r["file"]
    if not f.exists():
        subprocess.run(
            [
                "curl",
                "--fail",
                "--location",
                "--connect-timeout",
                "20",
                "--max-time",
                "120",
                r["image"],
                "-o",
                str(f),
            ],
            check=True,
        )
    if hashlib.sha256(f.read_bytes()).hexdigest() != r["sha256"]:
        raise ValueError(f"{f} differs from the measured edition")
    im = cv.imread(str(f))
    assert list(im.shape[1::-1]) == r["size"]
    return im


def correct(image, neutral=0.55, gain=1.0, local=0.07):
    """Attenuate the orange cast of the lamp and whiten the frontal flash.
    Low contrast in dark marble is retained. Preserve the local vein colour."""
    im = np.float32(image)
    im *= np.float32([1.0 + 0.239 * neutral, 1.0 + 0.025 * neutral, 1.0 - 0.148 * neutral])
    l = cv.cvtColor(im, cv.COLOR_BGR2GRAY)
    blurred = cv.GaussianBlur(l, (0, 0), 14)
    ratio = np.clip((146 / (blurred + 2)) ** local, 0.74, 1.31) * gain
    im = im * ratio[:, :, None]
    im += 0.28 * (im - cv.GaussianBlur(im, (0, 0), 1.2))
    return np.uint8(np.clip(im, 3, 251).round())


def photo_region(photos, bounds, index, ppm=200):
    left, bottom, right, top, d = bounds
    x, y = np.meshgrid(
        np.linspace(left, right, round((right - left) * ppm), dtype="f"),
        np.linspace(top, bottom, round((top - bottom) * ppm), dtype="f"),
    )
    u, v = proj(SURVEY["cams"][index], x, y, d)
    return cv.remap(photos[index], np.float32(2 * u), np.float32(2 * v), cv.INTER_CUBIC)


def atlas(regions, width=1536, height=1792, pad=10):
    """Pack separately corrected faces without sampling adjacent bays."""
    canvas = np.zeros((height, width, 3), "uint8")
    rects = {}
    ymap = np.zeros(width, np.int32)
    for name, (photo, _) in sorted(regions.items(), key=lambda pair: -max(pair[1][0].shape[:2])):
        h, w = photo.shape[:2]
        pitch = w + 2 * pad
        ys = np.lib.stride_tricks.sliding_window_view(ymap, pitch).max(axis=1)
        x = ys.argmin().item()
        y = int(ys[x])
        if y + h + 2 * pad > height:
            raise ValueError((name, w, h, "cannot pack", int(ymap.max())))
        canvas[y : y + h + 2 * pad, x : x + pitch] = cv.copyMakeBorder(
            photo, pad, pad, pad, pad, cv.BORDER_REPLICATE
        )
        ymap[x : x + pitch] = y + h + 2 * pad
        rects[name] = [
            round(float(v), 8)
            for v in [
                (x + pad + 0.5) / width,
                1 - (y + h + pad - 0.5) / height,
                (w - 1) / width,
                (h - 1) / height,
            ]
        ]
    print("Atlas", len(rects), "regions", width, "x", height, "occupied height", int(ymap.max()))
    return canvas, rects


def prep(work):
    work.mkdir(parents=True, exist_ok=True)
    cams = SURVEY["cams"]
    photos = [source(work, k) for k in ("tr19", "tr20")]
    # A single continuous arris in 3389. Normalize the cast, retaining
    # measured grain for the uninscribed returns of both elevations.
    wall = np.float32([[117, 862], [171, 859], [155, 1009], [101, 1015]])
    corners = np.float32([[0, 0], [51, 0], [51, 149], [0, 149]])
    strip = cv.warpPerspective(photos[1], cv.getPerspectiveTransform(wall, corners), (52, 150))
    gray = cv.cvtColor(np.float32(strip), cv.COLOR_BGR2GRAY)
    fine = gray - cv.GaussianBlur(gray, (0, 0), 21.0)
    trim = np.uint8(np.clip(np.float32([210, 219, 226]) + 1.34 * fine[:, :, None], 130, 249))
    trim = cv.copyMakeBorder(trim, 0, 150, 0, 156, cv.BORDER_REFLECT)
    cv.imwrite(str(ROOT / "vein.webp"), trim, [cv.IMWRITE_WEBP_QUALITY, 90])
    regions = {}
    front, rear, depth = relief_field(photos, cams)
    coords = TABLET[:4]
    regions["bowl"] = (correct(rear, 0.66, 0.962, 0.136), coords)
    regions["pit"] = (
        correct(front[420:], 0.82, 1.045, 0.18),
        [coords[0], coords[1], coords[2], coords[3] - 420 / 200],
    )
    for name, pose in PORTRAITS.items():
        index = pose[5]
        p = photo_region(photos, pose[:5], index)
        # 3388 is warm from the lamps. The neighbouring figure in 3389
        # is lit by daylight and flash. Normalize to the middle grey of the
        # corresponding marble without suppressing darker veins and folds.
        material = correct(p, 0.87, 1.078, 0.37).astype("f")
        grey = cv.cvtColor(material, cv.COLOR_BGR2GRAY)
        tone = grey[:, :, None] * np.float32([0.961, 1.008, 1.058])
        strength = 0.65 if index else 0.81
        regions[name] = (
            np.uint8(np.clip(material * (1 - strength) + tone * strength, 0, 252)),
            pose[:4],
        )

    def rect(name, bounds, index=1, neutral=0.5, gain=1.0, local=0.16, ppm=200):
        p = photo_region(photos, bounds, index, ppm)
        regions[name] = (correct(p, neutral, gain, local), bounds[:4])

    # Rectified full-width strips, individually projected on the stepped
    # planes and returns. The small brass title belongs to the 2007 view.
    rect("frieze", [-3.22, 6.09, 3.22, 7.12, 1.07], gain=1.08)
    rect("cap", [-1.87, 6.19, 1.87, 7.49, 1.368], gain=1.1)
    rect("pediment", [-1.79, 7.055, 1.79, 8.083, 0.813], gain=1.12)
    rect("pedestal", [-3.115, 1.612, 3.115, 2.507, 1.015], gain=1.06)
    rect("label", [-0.252, 1.536, 0.228, 1.759, 1.135], neutral=0.14, ppm=360)
    rect("breccia", [-0.675, 1.62, 0.675, 2.146, 1.09], index=0, neutral=0.19, gain=1.095)
    for j, (loc, r) in enumerate([(-2.724, 0.156), (-1.693, 0.157), (1.686, 0.156), (2.708, 0.158)]):
        # Inverse project to the visible diameter of each cylinder. The
        # cap and base have their own profiles and darker material.
        rect("shaft" + str(j), [loc - r, 2.651, loc + r, 5.653, 0.772], gain=1.15, neutral=0.39)
        rect(
            "acanthus" + str(j), [loc - 0.248, 5.63, loc + 0.248, 6.145, 0.872], gain=1.48, neutral=0.25
        )
    for j, side in enumerate([-1, 1]):
        x = side * 2.208
        rect("niche" + str(j), [x - 0.261, 4.414, x + 0.261, 5.956, 0.313], neutral=0.39)
        a = side * 1.111
        rect("flutes" + str(j), [a - 0.142, 2.449, a + 0.142, 4.696, 1.081], gain=1.1)
        rect("bracket" + str(j), [a - 0.18, 4.608, a + 0.18, 4.997, 1.204], gain=1.09)
    rect("rib", [0.756, 4.12, 0.835, 5.65, 0.814], gain=1.15)
    image, rects = atlas(regions)
    bins = bytearray()
    fields = {}

    def field(name, z, origin, pitch):
        samples = np.uint8(np.clip(np.rint((z - origin) / pitch), 0, 255))
        fields[name] = [samples.shape[1], samples.shape[0], len(bins), origin, pitch]
        bins.extend(samples.tobytes())

    field("bowl", depth, 0.32, 0.002)
    for name in ["pit", "cap", *PORTRAITS]:
        face = regions[name][0]
        l = cv.cvtColor(face, cv.COLOR_BGR2GRAY).astype("f")
        # Residual depth is bounded to ±18 mm. It is used only for folds
        # between the traced profiles, not to infer complete anatomy.
        delta = cv.GaussianBlur(l, (0, 0), 1.3) - cv.GaussianBlur(l, (0, 0), 6.7)
        z = cv.resize(
            delta, (round(l.shape[1] / 4.5), round(l.shape[0] / 4.5)), interpolation=cv.INTER_AREA
        )
        field(name, np.clip(z * 0.00043, -0.018, 0.018), -0.02, 0.00016)
    plates = {key: [*np.round(bounds, 5).tolist(), *rects[key]] for key, (_, bounds) in regions.items()}
    profiles = {}
    for name, shape in {**SHAPES, **SCULPTURES}.items():
        background = name in SHAPES
        k = "pit" if background else PLACEMENT.get(name, name)
        x, _, _, top, d, *_ = TABLET if background else PORTRAITS[k]
        size = 200 if background else 400
        profiles[name] = [k, x, top, d, size, shape]
    # Retain the reference ray for accurate registration of the protruding
    # kneeling figure, rather than placing every vertex on the same plane.
    data = {
        "plates": plates,
        "fields": fields,
        "profiles": profiles,
        "camera": cams[1][:3],
        "dims": {k: round(v, 5) for k, v in SURVEY["measures"].items()},
    }
    for name, data_bytes in [
        ("tecla.webp", cv.imencode(".webp", image, [cv.IMWRITE_WEBP_QUALITY, 91])[1].tobytes()),
        ("beretta.bin", bytes(bins)),
        ("survey.json", (json.dumps(data, separators=(",", ":")) + "\n").encode()),
    ]:
        print(name, len(data_bytes))
        (ROOT / name).write_bytes(data_bytes)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("work", type=Path)
    prep(parser.parse_args().work)
