"""Rectify the two Strahov photographs of the St Nicholas west gable.

Inputs are v38original.jpg, v43original.jpg and w57original.jpg in one scratch directory.
Only atlas crops and the relief masks are shipped. See crest.json for the
calibration of the two photographs and the independent reverse-angle V88.
"""

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
DEST = HERE.parents[3] / "web/europe/prague/svSouth"
references = json.loads((HERE / "crest.json").read_text())


def unit(a):
    return a / np.linalg.norm(a)


def project(q, key, high=False):
    r = references[str(key)]["pose"]
    e = np.array(r["eye"])
    f = unit(np.array(r["target"]) - e)
    i = unit(np.cross(f, r["up"]))
    j = np.cross(i, f)
    w, h = r["w"], r["h"]
    t = 0.5 * h / np.tan(np.deg2rad(r["fov"] * 0.5))
    a = np.asarray(q, dtype=float)
    u, y, d = a[..., 0], a[..., 1], a[..., 2]
    cs = np.cos(np.deg2rad(1.65))
    sn = np.sin(np.deg2rad(1.65))
    world = np.stack([-625.27 - u * sn - d * cs, 18.55 + y, -163.36 + u * cs - d * sn], axis=-1)
    pix = (world - e) @ np.stack([i, -j, f]).T
    uv = pix[..., :2] * (t / pix[..., 2, None]) + [0.5 * w * (1 - r["hShift"]), 0.5 * h * (1 - r["shift"])]
    return uv * np.array([6016 / w, 4016 / h]) - 0.5 if high else uv


def rectify(src, k, y0, z, W, H, S, d):
    U, Y = np.meshgrid(np.arange(round(W * S)) / S + z, y0 - np.arange(round(H * S)) / S)
    D = d(U, Y) if callable(d) else np.zeros_like(U) + d
    m = project(np.stack([U, Y, D], axis=-1), k, True)
    return cv2.remap(src, m.astype("f4"), None, cv2.INTER_LANCZOS4)


def read(directory, k):
    path = directory / f"v{k}original.jpg"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == references[str(k)]["sha256"], path
    src = cv2.imread(str(path))
    assert list(src.shape[:2][::-1]) == references[str(k)]["size"]
    return src


def front(U, Y):
    return np.interp(
        abs(U),
        [0, 1.172, 1.447, 2.799, 4.516, 5.319, 5.829, 7.521, 10.652, 13.836, 14.566],
        [-0.255, -0.075, 0.297, 0.454, 0.43, 0.27, 0.208, 0.798, 0.492, 0.751, 0.923],
    )


def sculpt(im, outline, rows, storage):
    # Shape from the photographed silhouette. Interior depth is an estimate
    # from distance to the contour modulated by the actual folds, not a scan.
    xy = np.asarray(outline, np.int32)
    x, y, w, h = cv2.boundingRect(xy)
    col = im[y : y + h, x : x + w].copy()
    mask = cv2.fillPoly(np.zeros((h, w), np.uint8), [xy - [x, y]], 1)
    dist = cv2.distanceTransform(np.pad(mask, 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
    im2 = col.astype("f4")
    smooth = cv2.GaussianBlur(im2, (0, 0), 4.5)
    gray = np.mean(im2 - smooth, axis=2)
    height = np.sqrt(dist / max(dist.max(), 1))
    relief = np.where(mask, np.clip(12 + 233 * height + gray * 0.85, 2, 255), 0)
    p = cv2.resize(relief, (round(rows * w / h), rows), interpolation=cv2.INTER_AREA)
    data = np.rint(p).astype("u1")
    data[data < 12] = 0
    storage.append(data)
    # Extend stone colours out across the mip-map gutter, never the background.
    _, labels = cv2.distanceTransformWithLabels(1 - mask, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    return col[mask != 0][labels - 1]


def glass(folder):
    # W57, the seven full horizontal frames and the lower pair of lights.
    # Continue only the bottom sampled pane, cropped by the stone parapet.
    detail = json.loads((HERE / "media.json").read_text())["w57original"]
    path = folder / "w57original.jpg"
    assert hashlib.sha256(path.read_bytes()).hexdigest() == detail["sha256"]
    src = cv2.imread(str(path))[:, 558:1046]
    U, H = np.meshgrid(np.linspace(-1.56, 1.56, 188), np.linspace(21.136, 11.178, 640))
    Y = np.interp(
        H,
        [13.16, 13.85, 14.93, 16.013, 17.09, 18.167, 19.244, 20.321, 21.136],
        [546, 513, 465, 418, 372, 326, 281, 237, 208],
    )
    Y = np.where(H < 13.16, 521 + np.mod(13.16 - H, 0.536) * 44, Y)
    X = 238.8 + U * (44.125 + 0.016 * (Y - 205))
    return cv2.remap(src, np.dstack([X, Y]).astype("f4"), None, cv2.INTER_CUBIC)


def pieces(folder):
    src = read(folder, 38)
    s = rectify(src, 38, 41, -17, 34, 22, 50, front)
    e = rectify(src, 38, 24.6, -16, 32, 4.6, 80, lambda x, y: 1.66 + 0.31 * np.clip(abs(x) / 6.5, 0, 1))

    def c(k, src):
        return rectify(src, k, 35.5, -2.6, 5.2, 10.2, 100, lambda x, y: np.where(y > 32, 0.15, -0.24))

    a = c(38, src)
    b = c(43, read(folder, 43))
    # Preserve the sculpted folds from the September frame, but keep
    # the shadow of the bishop off the background of his niche.
    neutral = np.clip(b.astype("f4") * [1.064, 1, 0.926], 0, 255).astype("u1")
    sun = cv2.addWeighted(neutral, 0.72, a, 0.28, 0)
    storage = []
    prelate = sculpt(
        sun,
        [
            (255, 455),
            (264, 461),
            (277, 480),
            (275, 507),
            (270, 512),
            (285, 523),
            (292, 538),
            (305, 545),
            (302, 552),
            (317, 558),
            (311, 574),
            (303, 573),
            (297, 606),
            (287, 631),
            (276, 674),
            (276, 713),
            (293, 737),
            (290, 745),
            (192, 743),
            (197, 729),
            (215, 720),
            (222, 682),
            (220, 659),
            (224, 634),
            (230, 624),
            (210, 621),
            (195, 610),
            (190, 590),
            (198, 568),
            (205, 558),
            (217, 535),
            (232, 522),
            (249, 512),
            (241, 493),
            (243, 473),
        ],
        119,
        storage,
    )
    badge = sculpt(
        e,
        [
            (1245, 72),
            (1246, 92),
            (1253, 91),
            (1246, 130),
            (1261, 149),
            (1275, 152),
            (1271, 167),
            (1285, 177),
            (1308, 165),
            (1301, 148),
            (1318, 138),
            (1323, 128),
            (1320, 112),
            (1337, 72),
            (1310, 75),
            (1299, 69),
            (1298, 57),
            (1280, 43),
            (1269, 48),
            (1260, 68),
        ],
        73,
        storage,
    )
    result = {
        "lettering": cv2.addWeighted(sun[56:343, 43:480], 0.58, a[56:343, 43:480], 0.42, 0),
        "concha": cv2.addWeighted(sun[346:448, 124:394], 0.33, a[346:448, 124:394], 0.67, 0),
        "statue": prelate,
        "eagle": badge,
        "diamond": glass(folder),
        "base": a[755:941, 260:313],
        "shaded": a[462:909, 359:413],
        "urn": s[253:284, 826:889],
        "cap": s[527:602, 562:590],
        "pilaster": s[600:739, 568:587],
        "column": s[533:739, 668:726],
        "stone": s[758:842, 788:920],
        "panel": s[805:868, 970:1051],
        "gate": s[752:795, 1260:1297],
        "post": s[820:854, 1386:1400],
        "rail": s[805:813, 1311:1350],
        "corner": s[810:869, 1210:1243],
        "scroll": s[655:733, 1146:1193],
        "side": s[774:792, 1314:1347],
        "wall": s[823:879, 599:663],
        "cladding": s[323:332, 719:734],
        "tile": e[135:158, 317:431],
        "arch": e[253:294, 351:531],
    }
    return result, storage


def build(folder, dest):
    pieces_, masks = pieces(folder)
    width = 1024
    image = np.zeros((1536, width, 3), "u1")
    regions = {}
    floor = np.zeros(width, np.int32)
    for key, im in sorted(pieces_.items(), key=lambda pair: -pair[1].shape[0]):
        h, w = im.shape[:2]
        runs = np.lib.stride_tricks.sliding_window_view(floor, w + 16).max(axis=1)
        x = int(np.argmin(runs))
        y = int(runs[x])
        floor[x : x + w + 16] = y + h + 16
        image[y : y + h + 16, x : x + w + 16] = cv2.copyMakeBorder(im, 8, 8, 8, 8, cv2.BORDER_REPLICATE)
        regions[key] = [x + 8, y + 8, w, h]
    image = image[: (floor.max() + 3) // 4 * 4]
    metadata = {"w": width, "h": len(image), "regions": regions, "relief": {}}
    offset = 0
    for key, data in zip(["statue", "eagle"], masks):
        metadata["relief"][key] = [offset, *data.shape[::-1]]
        offset += data.size
    assert cv2.imwrite(str(dest / "crest.webp"), image, [cv2.IMWRITE_WEBP_QUALITY, 94])
    (dest / "crest.json").write_text(json.dumps(metadata, indent=1) + "\n")
    (dest / "crest.bin").write_bytes(b"".join(a.tobytes() for a in masks))
    print("crest", image.shape, "regions", len(regions), "mask samples", offset)


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("originals", type=Path)
    args.add_argument("--dest", type=Path, default=DEST)
    opts = args.parse_args()
    build(opts.originals, opts.dest)
