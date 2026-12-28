"""Compare whole-frame sky and mountain appearance at calibrated poses."""

import sys
from functools import lru_cache

from depth import depth
from geo import Ground

from views24 import H, Path, W, cv2, np, read, save

G = Ground(True)
controls = read("controls.json")


@lru_cache
def surfaces():
    levels = []
    for step, a, b, c, d in [
        (160, -20000, 20001, -20000, 20001),
        (22, -4800, 4801, -4800, 4801),
        (4, -1200, 1201, -880, 2801),
        (1.5, -220, 650, 500, 2170),
    ]:
        p = G.points(a, b, c, d, step)
        # Only use coarse terrain outside the higher-detail footprints.
        if step == 160:
            r = (np.abs(p[:, :, 0]) < 4590) & (np.abs(p[:, :, 1]) < 4590)
        if step == 22:
            r = (np.abs(p[:, :, 0]) < 1178) & (p[:, :, 1] > -858) & (p[:, :, 1] < 2778)
        if step == 4:
            r = (
                (p[:, :, 0] > -215)
                & (p[:, :, 0] < 645)
                & (p[:, :, 1] > 505)
                & (p[:, :, 1] < 2165)
            )
        if step != 1.5:
            p[r, 2] = -120
        levels.append(p[::-1].copy().astype("f"))
    return levels


y, x = np.mgrid[:H, :W].astype("f") + 0.5


def classify(p, visible):
    M = np.array(p["P"])
    c = np.array(p["eye"])
    d = None
    for template in surfaces():
        d = depth(template, M, W, H, d)
    inv = np.linalg.inv(M[:, :3]).T.astype("f")
    ray = np.stack([x, y, np.ones_like(x)], axis=-1) @ inv
    direction = ray / np.linalg.norm(ray, axis=-1, keepdims=True)
    dz = direction[:, :, 2]
    front = ray * d[:, :, None] + c.astype("f")
    e, n, h = front.transpose(2, 0, 1)
    raylen = np.linalg.norm(ray, axis=-1)
    distance = d * raylen
    land = (d < 17350) & (h > 1.0) & (d > 5.0)
    plateau = (e > -112) & (e < 547) & (n > 571) & (n < 1980) & land & (h > 50)
    sea = (
        ((h < 0.45) | (d > 16000))
        & (dz < -0.026)
        & (c[2] / np.maximum(0.001, -dz) > 130.0)
    )
    sky = (d > 17000) & (dz > 0.018)
    valid = visible.astype("u1")

    def erode(z, size=21):
        return cv2.erode(z.astype("u1"), np.ones((size, size), "u1")) * valid > 0.5

    mast = erode(plateau, 15)
    skies = erode(sky, 37)
    water = erode(sea, 34)
    distant = erode(land & (distance > 2100.0), 18)
    zones = {
        "air": skies,
        "lowSky": skies & (dz < 0.142),
        "midSky": skies & (dz > 0.142) & (dz < 0.334),
        "highSky": skies & (dz > 0.334),
        "mount": mast,
        "foot": mast & (h < 168.0),
        "face": mast & (h > 168) & (h < 320.0),
        "crest": mast & (h > 325),
        "sea": water,
        "far": distant,
    }
    return {k: v for k, v in zones.items() if v.sum() >= 1800}


def channel(path):
    frame = cv2.imread(str(path))
    if frame is None:
        raise FileNotFoundError(str(path))
    if frame.shape[:2] != (H, W):
        raise ValueError(frame.shape)
    b, g, r = frame.transpose(2, 0, 1).astype("f")
    Y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    y = np.log(Y + 12.0)

    def blur(s):
        return cv2.GaussianBlur(y, (0, 0), s)

    smoothed = blur(1.5)
    mid = blur(5.0)
    wide = blur(14.0)
    detail = np.abs(smoothed - mid) * 100.0
    structure = np.abs(mid - wide) * 100.0
    gx = cv2.Sobel(mid, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(mid, cv2.CV_32F, 0, 1, ksize=3)
    edgeX = cv2.Sobel(smoothed, cv2.CV_32F, 1, 0, ksize=3)
    edgeY = cv2.Sobel(smoothed, cv2.CV_32F, 0, 1, ksize=3)
    return [
        Y,
        (b - r),
        (b - g),
        (g - r),
        detail,
        structure,
        np.abs(gx),
        np.abs(gy),
        np.abs(edgeX),
        np.abs(edgeY),
    ]


def measures(values, mask):
    a, b, c, d, e, f, g, h, i, j = [v[mask] for v in values]
    lo, md, hi = np.percentile(a, [10, 50, 90])

    def index(x, y):
        return x.sum() / max(0.001, y.sum())

    row = {
        "n": len(a),
        "area": len(a) / (W * H),
        "y": np.mean(a),
        "median": md,
        "range": hi - lo,
        "contrast": (hi - lo) / (md + 12.0),
        "blue": np.mean(b),
        "bg": np.mean(c),
        "gr": np.mean(d),
        "fine": e.mean(),
        "band": f.mean(),
        "xy": index(g, h),
        "xyFine": index(i, j),
    }
    return {k: round(float(v), 5) for k, v in row.items()}


def run(folders):
    result = {}
    for key, record in controls.items():
        valid = np.ones((H, W), bool)
        target = Path("reference", key + ".jpg")
        regs = [Path(folder, key + ".jpg") for folder in folders]
        if not all(p.exists() for p in regs):
            continue
        if target.exists():
            raw = cv2.imread(str(target))
            valid = raw.max(axis=-1) > 6
            valid = cv2.erode(valid.astype("u1"), np.ones((15, 15), "u1")) > 0
            regs.insert(0, target)
        # Railings at the current overlook do not appear in the old views.
        # Discard these foreground areas in both images before any scoring.
        valid &= (x > 22) & (x < W - 22) & (y > 21) & (y < H - 21)
        if key in ("south99", "south100"):
            valid &= (x > 0.21 * W) | (y < 0.245 * H)
        if key in ("fallD", "fallK"):
            valid &= (x > 0.156 * W) | (y < 0.222 * H)
        domains = classify(record, valid)
        entry = {}
        for image in regs:
            v = channel(image)
            entry[image.parent.name] = {k: measures(v, m) for k, m in domains.items()}
        result[key] = entry
        print(key, list(domains), flush=True)
    return result


if __name__ == "__main__":
    result = run(sys.argv[1:])
    save(Path(sys.argv[-1], "stats.json"), result)
