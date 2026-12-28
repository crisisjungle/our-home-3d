"""Fit the exposed upper island to the stereo face of Kirkjufellsfoss.

The aerial on 17 August 2021 is a colour orthophotograph, not a DSM.
Trace the cap, register it in the local stereo frame at the lip using
a horizontal translation, and retain the original survey elsewhere.
Neither the inferred incline nor the relief cues from joints are a height
measurement. The receding underside of the water is outside this mask.
"""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from geo import ROOT
from nose import BOTTOM, LOW, PITCH, cap
from nose_views import DIR
from orthomosaic import resample
from scipy.optimize import least_squares

WEB = ROOT / "web/iceland"
OUT = Path("work/cap19")
RIM = json.loads(Path(__file__).with_name("cap-rim.json").read_text())
EAST = np.array(RIM["east"])
WEST = np.array(RIM["west"])
DY = RIM["image"]["pitch"]
X = RIM["image"]["west"]
Y = RIM["image"]["north"]


def rim():
    chart = np.load(DIR / "chart.npz")
    points = []
    z0 = BOTTOM + PITCH * np.arange(len(chart["depth"]))
    for j in range(chart["depth"].shape[1]):
        m = LOW + j * PITCH
        z = np.flatnonzero(
            (chart["support"][:, j] > 0.44)
            & (chart["gain"][:, j] > 0.51)
            & (z0 <= cap(m))
            & (z0 >= cap(m) - 0.42)
        )
        if len(z) > 0:
            points.append([chart["depth"][z[-1], j], m, z0[z[-1]]])
    return np.array(points)


def residual(q, p):
    e, n, _ = p.T
    x = np.interp((Y - n - q[1]) / DY - 0.5, EAST[:, 1], EAST[:, 0])
    return (x + 0.5) * DY + X - q[0] - e


def solve(p):
    return least_squares(
        residual, [1.2, 0.1], args=(p,), loss="soft_l1", f_scale=0.097
    ).x


def register():
    p = rim()
    q = solve(p)
    blocks = (p[:, 1] // 0.245).astype("i") % 5

    def summarize(x):
        return [round(a, 5) for a in np.percentile(abs(x), [50, 90])]

    hold = np.concatenate(
        [residual(solve(p[blocks != i]), p[blocks == i]) for i in range(5)]
    )
    stats = {
        "samples": len(p),
        "shift": q.round(6).tolist(),
        "median_p90_east_m": summarize(residual((0.0, 0.0), p)),
        "fit": summarize(residual(q, p)),
        "block_245mm": summarize(hold),
    }
    print(stats)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "plate.json").write_text(json.dumps(stats, indent=2) + "\n")
    return q


def ortho():
    d = register()
    pic = resample((860, 704), ["upper"], X, Y, DY)
    dry = np.zeros(pic.shape[:2], "u1")
    cv2.fillPoly(dry, [np.vstack([EAST, WEST[::-1]]).astype("i")], 1)
    dry[pic[:, :, 3] < 248] = 0
    inside = cv2.distanceTransform(dry, cv2.DIST_L2, 5)
    outside = cv2.distanceTransform(1 - dry, cv2.DIST_L2, 5)
    dist = (inside - outside) * DY
    alpha = np.clip((inside - 0.78) / 4, 0, 1)
    # Exclude stray blue-white spray even at the damp edge.
    r, g, b = pic[:, :, :3].astype("f").transpose(2, 0, 1)
    alpha *= np.clip((r + g - 2 * b + 4) / 18, 0.0, 1.0)
    local = cv2.GaussianBlur(pic[:, :, :3].astype("f") / 255, (0, 0), 1.54)
    col = pic[:, :, :3].astype("f") / 255
    # Preserve the contrast of silvery plates without baking the
    # brown colour cast of the source into summer and night lighting.
    col = (col + 0.32 * (col - local)) * [0.91, 0.995, 1.14]
    col = np.maximum(0.028, col)

    def blur(f):
        return cv2.GaussianBlur(f, (0, 0), 3.6)

    bleed = blur((col * alpha[:, :, None]).astype("f")) / np.maximum(
        0.001, blur(alpha)[:, :, None]
    )
    col = np.where((alpha > 0.05)[:, :, None], col, bleed)
    atlas = np.uint8(np.rint(np.clip(np.dstack([col[:, :, ::-1], alpha]), 0, 1) * 255))

    def transfer(a, x, y, w, h, s, mode):
        i, j = np.meshgrid(np.arange(w) + 0.5, np.arange(h) + 0.5)
        uv = np.stack(
            [(x + s * i + d[0] - X) / DY - 0.5, (Y - y + s * j - d[1]) / DY - 0.5], -1
        )
        return cv2.remap(a, uv.astype("f"), None, mode)

    block = transfer(atlas, -2.76, 6.21, 512, 692, 0.015, cv2.INTER_CUBIC)
    # The signed distance defines the irregular perimeter. Local dark
    # fissures, never raw colour, give a few centimetres of microrelief.
    luma = (r * 0.31 + g * 0.52 + b * 0.17) / 255
    seam = cv2.GaussianBlur(luma, (0, 0), 1.09) - cv2.GaussianBlur(luma, (0, 0), 10.12)
    field = np.dstack([dist, seam * alpha])
    data = transfer(field, -2.76, 6.21, 154, 208, 0.05, cv2.INTER_LINEAR)
    signed = np.int8(np.clip(np.rint(data * [160.0, 337.0]), -127, 127))
    payload = base64.b64encode(zlib.compress(signed.tobytes(), 9)).decode("ascii")
    doc = {
        "source": "Upper island survey perimeter and fissures. Náttúrufræðistofnun, 2021-08-17. CC BY 4.0. Local registration as documented in cap_rim.py.",
        "west": -2.735,
        "north": 6.185,
        "nx": 154,
        "ny": 208,
        "step": 0.05,
        "mask": payload,
    }
    (WEB / "cap-rim.json").write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    cv2.imwrite(str(OUT / "plate.png"), block)
    return block


def insert(atlas):
    # 16 rows of common margin between the two panels. This avoids
    # pulling colour from the other side of the fold at mip transitions.
    x = ortho()
    atlas[:, 820:1332] = x[:354]
    atlas[:, 1352:1864] = x[338:]
    return atlas


if __name__ == "__main__":
    ortho()
