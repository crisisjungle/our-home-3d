"""Same projection, lens and dry frames for upstream and downstream views.

68 is independent of local wall alignment. 24, 36, 84 constrain geometry
but not the color field. Save all three framing distances for inspection.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from alcove_match import check
from elbow_check import compare
from nose_check import H, W, crop_camera
from throat_color import CENTER, HEIGHT, POLYGONS
from throat_splats import CHECK
from throat_views import DIR, calibrated_wall
from tooth_views import IMAGES, lens

AREAS = {
    **POLYGONS,
    68: CHECK,
    36: [(158,74),(251,39),(334,45),(401,36),(455,68),(455,152),(406,177),(375,250),
         (366,262),(333,235),(296,182),(253,139),(205,114),(180,111)],
    84: [(146,82),(220,70),(271,81),(295,78),(349,84),(352,71),(395,59),
         (416,77),(393,134),(321,155),(203,181),(176,181),(160,129)],
    24: [(275,57),(310,64),(351,77),(376,91),(401,104),(413,148),(421,188),
         (412,194),(386,171),(364,132),(318,96),(287,79)],
}
CROPS = [
    ("north", CENTER, HEIGHT),
    ("throat", [4.2, 5.7, 16.6], 7.3),
    ("cheek", [6.4, 15.15, 16.8], 6.42),
]


def fields(dirs):
    cameras = calibrated_wall()
    folder = DIR / "ref"
    folder.mkdir(exist_ok=True)
    data = {}
    stats = {}
    y, x = np.mgrid[:H, :W].astype("f")
    for k, border in AREAS.items():
        raw = cv2.imread(str(check(*IMAGES[k])))
        mask = np.zeros((H, W), "u1")
        cv2.fillPoly(mask, [np.rint(W / 650 * np.array(border)).astype("i4")], 1)
        mask = cv2.erode(mask, np.ones((19,19), "u1")) > 0
        stats[k] = {}
        for key, center, h in CROPS:
            name = key + str(k)
            a, origin, scale = crop_camera(cameras[k], center, h)
            data[name] = [a, a, 2]
            uv = lens(k, origin + scale * (np.dstack([x, y]) + 0.5)).astype("f")
            ref = cv2.remap(raw, uv - 0.5, None, cv2.INTER_CUBIC)
            cv2.imwrite(str(folder / f"{name}.jpg"), ref, [cv2.IMWRITE_JPEG_QUALITY, 98])
            if key == "north":
                for d in dirs:
                    scores = compare(k, Path(d) / f"{name}.jpg", ref, mask)
                    stats[k][d] = scores
                    print(k, d, *scores)
    (DIR / "lenses.json").write_text(json.dumps(data, indent=2) + "\n")
    if dirs:
        (DIR / "validation.json").write_text(json.dumps(stats, indent=2) + "\n")


if __name__ == "__main__":
    fields(sys.argv[1:])

