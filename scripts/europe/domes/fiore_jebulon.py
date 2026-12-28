"""The SW street view of Florence Cathedral. Output is local to the Fiore parcel.

Jebulon's photograph was exported from GIMP. Residual perspective and
cropping are unknown, so keep a perpendicular camera and fit its principal
point separately. The file's approximate location constrains the station,
but is not an exact camera fix. All marks are at 30% scale. The unused
landmarks measure a projection residual, not independent survey accuracy.
"""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from bernardo import pinhole
from PIL import Image
from scipy.optimize import least_squares
from vele import HERE, C, plate, position, radius

# Vent centres, from the gutter towards the lantern, west and southwest.
WEST = [
    [184.8, 689.7],
    [252.7, 667.3],
    [325.2, 641.6],
    [233.1, 574.4],
    [286.6, 554.2],
    [343, 532.7],
    [311.6, 500.3],
    [346.3, 486.7],
    [381, 469.2],
]
SW = [
    [479, 631.6],
    [563.6, 642.4],
    [648.5, 654.3],
    [477.6, 520.8],
    [544.8, 531],
    [611.5, 541],
    [471, 454],
    [510, 460.4],
    [551, 465.7],
]


def marks():
    data = []
    for face, points in [(4, WEST), (3, SW)]:
        for i, (x, y) in enumerate(points):
            h = [63.242, 73.252, 83.504][i // 3]
            z = (1 - i % 3) * [5.306, 4.263, 2.763][i // 3]
            data.append([*position(radius(h) * C + 0.11, h, face, z), x, y])
    # The cross, palla, SW oculus, shoulders of the drum, three south
    # aisle cornice returns and two subsidiary domes.
    data.extend(
        [
            [108, 116, 0, 451.1, 190.2],
            [108, 112.8, 0, 451.9, 229.8],
            [*position(27.66 * C, 45.75, 3), 571, 878],
            [*position(27.62, 56.65, 3.5), 392, 691],
            [*position(27.62, 56.65, 2.5), 737, 730],
            [*position(27.62, 56.65, 4.5), 111, 760.05],
            [*position(27.66, 50.52, 3.5), 390, 786],
            [*position(27.66, 50.52, 2.5), 742, 828],
            [*position(27.66, 40.98, 3.5), 392, 929],
            [*position(27.66, 40.98, 2.5), 739, 961],
            [41.31, 30.94, 21.14, 22, 699],
            [61.31, 30.94, 21.14, 351, 921],
            [81.31, 30.94, 21.14, 555, 1059],
            [108, 43.089, 29.49, 852, 1004],
            [*position(26.544, 42.419, 3), 572, 950],
        ]
    )
    return np.array(data)


def solve():
    points = marks()
    test = [1, 4, 7, 10, 13, 16, 19, 22, 23, 24, 27, 29, 31, 32]
    use = np.setdiff1d(np.arange(len(points)), test)
    # Approximate point 43.772694 N, 11.255750 E in the streets.py frame.
    ini = np.array([12.62, 1.69, 50.35, -0.48, 0.28, 1661.0, 0.0, 0.0, 31.0])
    prior = np.array([5.5, 0.08, 5.5, 0.139, 0.16, 135, 0.06, 210, 250])

    def errors(q):
        return pinhole(q, points, 936, 1500.9) + q[7:] - points[:, 3:]

    def loss(q):
        return np.r_[errors(q)[use].ravel(), (q - ini) / prior * 5]

    bounds = ([2, 1.59, 42, -1.2, 0, 1000, -0.19, -780, -50], [20, 1.83, 58.6, 0.2, 1, 2320, 0.19, 780, 980])
    q = least_squares(loss, ini, x_scale="jac", bounds=bounds).x
    e = errors(q)
    return q, e[use], e[test], {}


def station(folder=None):
    src = json.loads((HERE / "photographs.json").read_text())
    item = next(k for k in src if k["id"] == "m5_4-raw")
    capture = {"camera": "DSLR-A550", "date": "2011:06:02 17:34:00", "focalMm": 26.0}
    item["capture"] = capture
    params = solve()
    q = params[0]
    row = plate(
        item,
        params,
        936,
        [0, 0, 3120, 5000],
        [780, 1250],
        "从南侧街面仰望穹顶与侧廊",
        "先认上方金球，再沿白石肋看向下端的两道铁箍。圆窗上方留有一排石托。原片裁切与透视有改动，金球高度和侧墙边饰仍有偏差。",
    )
    row["shift"] = float(row["shift"] - q[8] / 750)
    row["hShift"] = float(-q[7] / 468)
    row["walkable"] = True
    row["up"] = row["camera"][8:]
    if folder is not None:
        path = folder / "m5_4-raw.jpg"
        assert hashlib.sha256(path.read_bytes()).hexdigest() == row["sha256"]
        with Image.open(path) as im:
            assert list(im.size) == row["original"]
            exif = im.getexif()
            meta = exif.get_ifd(34665)
            assert capture == {"camera": exif[272], "date": meta[36867], "focalMm": float(meta[37386])}
        row["file"] = str(path.resolve())
    return row


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--photos", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    value = station(args.photos)
    assert value["marks"] == 19 and value["holdout"] == 14
    assert value["rmsPx"] < 11.25 and value["holdoutRmsPx"] < 14.15
    text = json.dumps(value, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(text + "\n")
    else:
        print(text)
