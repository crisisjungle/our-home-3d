"""Compare dry rock in the browser, excluding the water and modern railing.

The common viewport for this inspection is portrait, 960 x 1280. Photo
#24 was excluded from the surface, colour and 3DGS solves. It informed
the depth blend and helped tune the real-time shader. #36 contributes
geometry only. These are comparisons, not blind scores. Statistics
are uncorrected display values. Colour discrepancies from sunlight, lens
processing, rain and shadows are retained.
"""

import json

import cv2
import numpy as np
from chute_cloud import image
from depth import centre
from elbow_check import lens, region
from facet_views import DIR, cameras, distort, margin
from geo import decompose

W, H = 960, 1280
CROPS = {
    32: (504.0, 847.0, 1004.0),
    36: (-44.0, 2059.0, 1141.0),
    99: (-160.0, 2037.0, 1172.0),
    76: (413.0, 1356.0, 1202.0),
    135: (162.0, 1235.0, 1476.0),
    84: (1546.0, 1642.0, 624.0),
    145: (3297.0, 812.0, 1170.0),
    24: None,
}


def params(k):
    if k == 24:
        return lens(24)
    p = cameras()[k]
    dx, dy = p[:2, :3] @ p[2, :3]
    r = p[:2, :3] - np.array([dx, dy])[:, None] * p[2, :3]
    fx, fy = np.linalg.norm(r, axis=1)
    if abs(fx / fy - 1.0) > 0.00055:
        raise ValueError((k, fx, fy))
    roll = decompose(np.array([r[0] / fx, r[1] / fy, p[2, :3]]))[2]
    l, t, h = CROPS[k]
    c = centre(p)
    return np.round(
        np.r_[
            c,
            c + p[2, :3] * 65,
            np.degrees(2 * np.arctan(0.5 * h / fy)),
            -roll,
            (dx - l) / (0.75 * h) - 0.5,
            (dy - t) / h - 0.5,
        ],
        9,
    ).tolist()


def photo(k):
    if k == 24:
        return region(k)
    j, i = np.mgrid[:H, :W].astype("f")
    l, t, h = CROPS[k]
    uv = np.stack([l + (i + 0.5) * (h / H), t + (j + 0.5) * (h / H)], axis=2).reshape(
        -1, 2
    )
    coords = distort(k, uv).reshape(H, W, 2)
    img = cv2.remap(image(k), (coords - 0.5).astype("f"), None, cv2.INTER_LANCZOS4)
    s = margin(k, coords) > 9
    if k in (76, 99):
        # The more recent rail crosses these two directions. Prune
        # screen space even though the ray is on a valid photograph.
        s &= j < (551 if k == 76 else 706)
    return img, s


def prepare():
    data = {}
    out = DIR / "reference"
    out.mkdir(exist_ok=True)
    for k in CROPS:
        cam = params(k)
        data[f"facet{k}"] = [cam, cam, 2]
        a, b = photo(k)
        cv2.imwrite(str(out / f"facet{k}.jpg"), a, [1, 98])
        cv2.imwrite(str(out / f"mask{k}.png"), np.uint8(b) * 255)
    (DIR / "sensors.json").write_text(json.dumps(data, indent=1) + "\n")


def compare(x, y, m):
    def channel(a):
        return cv2.cvtColor(a, cv2.COLOR_BGR2GRAY).astype("f") / 255

    def blur(a, r):
        return cv2.GaussianBlur(a, (0, 0), r)

    def corr(a, b):
        return np.corrcoef(a[m], b[m])[0, 1]

    a, b = map(channel, (x, y))
    A, B = a[m], b[m]
    d = A - B
    return [
        A.mean(),
        B.mean(),
        A.std(),
        B.std(),
        np.abs(d).mean(),
        -10 * np.log10((d * d).mean()),
        corr(a, b),
        corr(a - blur(a, 12), b - blur(b, 12)),
        corr(blur(a, 1.6) - blur(a, 4), blur(b, 1.6) - blur(b, 4)),
    ]


def report(names):
    result = {}
    for k in CROPS:
        ref, mask = photo(k)
        result[k] = {}
        for name in names:
            cur = cv2.imread(str(DIR / name / f"facet{k}.jpg"))
            if cur is None:
                raise ValueError(name)
            v = compare(ref, cur, mask)
            result[k][name] = np.round(v, 5).tolist()
            print(k, name, " ".join(f"{x:.3f}" for x in v), flush=True)
    return result


if __name__ == "__main__":
    import sys

    if len(sys.argv) == 1:
        prepare()
    else:
        output = report(sys.argv[1:])
        (DIR / "scores.json").write_text(json.dumps(output, indent=1) + "\n")
