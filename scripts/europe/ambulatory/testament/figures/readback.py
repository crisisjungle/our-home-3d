"""Sample a conservative interior mask on actual Chromium frames.
This checks brightness direction and registration on the front surface,
not the physical likeness or the identity of any photographed person.
"""

import cv2 as cv
import numpy as np

from common import CHECK, camera, capture, load
from studies import stops


def check():
    total = []
    for i, (key, _, _, _, _, code, _, _) in enumerate(stops):
        s, j = (-1 if i < 4 else 1), i % 4
        p = camera(code).copy()
        # The plate is already linearised. Keep the original three-axis roll.
        p[9] = 0
        shot = load("pairs")[i]
        q = shot["options"]
        w, h = shot["frame"]
        fy = (h / 2) / np.tan(np.deg2rad(q["fov"] / 2))
        p[6:9] = [fy, (1 - q["hShift"]) * w * 0.5 - 0.5, (1 - q["shift"]) * h * 0.5 - 0.5]
        with np.load(CHECK / f"study{s}_{j}.npz") as mesh:
            xy = capture(p, mesh["w"]).round().astype("int32")
            a = np.zeros((h, w), "u1")
            for tri in xy[mesh["t"]]:
                cv.fillConvexPoly(a, tri, 255)
        # Exclude the silhouette to avoid counting the bright halo.
        mask = cv.erode(a, np.ones((9, 9), "u1")) > 0
        ref = cv.imread(str(CHECK / (key + "Study.jpg")), 0)
        raw = cv.imread(str(CHECK / "qa" / (key + "Study.jpg")), 0)
        assert ref.shape == raw.shape == (h, w)
        corr = float(np.corrcoef(ref[mask], raw[mask])[0, 1])

        def levels(photo, mask=mask):
            return np.round(np.percentile(photo[mask], [8, 48, 84, 94, 99])).astype(int)

        print(key, mask.sum(), levels(ref), levels(raw), round(corr, 3))
        total.append(corr)
    assert np.isfinite(total).all() and min(total) > 0.45 and np.mean(total) > 0.66
    print("minimum, median, maximum", np.percentile(total, [0, 50, 100]).round(3))


if __name__ == "__main__":
    check()
