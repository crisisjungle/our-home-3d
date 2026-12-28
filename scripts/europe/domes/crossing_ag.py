"""Two exterior plates of Sant'Agnese. No stretching of either original.

Usage: python crossing_ag.py /path/to/domes/photos
Control units are X,Y,Z in metres, followed by u,v in pixels. D3_0 was
measured in the 8369 x 7774 original. For D3_6 all marks were read in a
1920 x 1280 reduction of the complete 5184 x 3456 photograph. The script
preserves that exact aspect ratio for the comparison. Shift values follow
the viewer camera's signed half-frame offset, not pixels in the source.
"""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from bernardo import camera_axes, pinhole
from PIL import Image
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parent


def project(q, xyz, w, h):
    return pinhole(q[:7], xyz, w, h) + q[7:9]


def residual(q, positions, w, h):
    rows = np.array(list(positions.values()))
    return project(q, rows[:, :3], w, h) - rows[:, 3:]


# Absolute pixels in the Wilfredor frame, with two physically constrained
# marks per post over the fixed grille. Three different wall depths.
RAW = (8369, 7774)


def gate_data():
    posts = [
        (i * 0.665, u, v)
        for i, u, v in [
            (-22, 3128, 6437),
            (-14, 3748, 6441),
            (-10, 4074, 6444),
            (-2, 4703, 6455),
            (2, 5024, 6458),
            (10, 5658, 6457),
            (14, 5980, 6460),
            (22, 6614, 6464),
        ]
    ]
    fit = {}
    reserve = {}
    for j, (z, u, v) in enumerate(posts):
        a = fit if j in [0, 2, 4, 7] else reserve
        a["post" + str(j)] = [-6.775, 3.546, z, u, v]
        a["rail" + str(j)] = [-6.775, 1.884, z, u, [6663, 6676, 6680, 6690, 6693, 6700, 6702, 6703][j]]
    # Ends of the broad threshold, and nosing of the continuous gate plinth.
    fit.update(
        {
            "shoe1": [-6.949, 0.38, -0.945, 4754, 6938],
            "shoe2": [-6.949, 0.38, 1.705, 5067, 6939],
            "mainTop": [-0.1, 9.152, 0.042, 4919, 5749],
            "mainToe": [-0.1, 2.025, 0.042, 4929, 6647],
            "lampCollar": [-17.89, 2.808, -2.24, 3981, 6502],
            "lampJoint": [-17.89, 4.06, -2.24, 3978, 6225],
            "lampSeam": [-17.89, 5.341, -2.24, 3977, 5894],
            "leftTop": [0.347, 6.5233, -8.327, 4024, 6056],
            "rightTop": [0.347, 6.5233, 8.327, 5830, 6060],
        }
    )
    reserve.update(
        {
            "lip": [-1.377, 1.8675, 0, 4910, 6686],
            "doorL": [-0.075, 9.152, -1.457, 4764, 5745],
            "doorR": [-0.075, 9.152, 1.52, 5075, 5745],
            "leafS": [-0.461, 2.85, -4.305, 4476, 6456],
            "leafN": [-0.461, 2.85, 4.305, 5358, 6456],
            "cherub": [-0.389, 10.575, 0, 4917, 5576],
            "brass": [-6.84, 2.226, 4.322, 5381, 6641],
        }
    )
    return fit, reserve


def gate():
    controls, extra = gate_data()
    # Preserve the upright verticals in the edited 14 mm photo. A freely
    # rotating 9-parameter solve could lower the residual by inclining the
    # pilasters sharply in depth, in conflict with the adjacent tower bases.
    q0 = np.array([-40.24, 1.67, 2.895, 0.010, 0.009, 3970.0, 0.007, 1077.0, 2756.0])
    sigma = np.array([2.96, 0.063, 3.62, 0.14, 0.012, 357, 0.017, 679, 367])

    def loss(q):
        weights = np.array([0.78 if k.startswith("lamp") else 1 for k in controls])
        data = residual(q, controls, *RAW) * weights[:, None]
        return np.r_[data.ravel(), (q - q0) * 19 / sigma]

    q = least_squares(loss, q0, x_scale="jac", loss="soft_l1", f_scale=36).x
    return q, residual(q, controls, *RAW), residual(q, extra, *RAW)


# Fallaner, looking across Fontana del Moro from the east edge. The tower
# balls and clock centres are narrower, better-defined controls than the
# tips of the flags. Three additional control points sit on the iron posts.
t6 = {
    "clS": [-2.907, 21.15, -17.46, 784, 610],
    "clN": [-2.907, 21.15, 17.46, 1071, 711],
    "ped": [-1.205, 22.99, 0, 923, 661],
    "eaveS": [-1.202, 19.38, -6.55, 855, 701],
    "eaveN": [-1.202, 19.38, 6.55, 985, 732],
    "portal": [-0.123, 9.137, 0, 893, 863],
    "badge": [-0.672, 12.47, 0, 905, 814],
    "capL": [1.63, 49.391, -17.46, 761, 56],
    "capR": [1.63, 49.391, 17.46, 1041, 286],
    "west": [-3.0, 2.74, -17.46, 774, 957],
    "capWin": [-2.93, 15.28, -17.46, 789, 729],
    "pilaster": [-3.162, 14.8, -12.93, 833, 754],
}

h6 = {
    "floor": [0, 2.025, 0, 889, 981],
    "sideS": [0.322, 6.5233, -8.327, 826, 897],
    "sideN": [0.322, 6.5233, 8.327, 965, 917],
    "flag": [1.63, 52.02, 17.46, 1041, 252],
}
a6 = dict(t6)
a6.pop("eaveN")
a6.pop("eaveS")
a6.pop("ped")
r6 = {
    "rearL": [-4.115, 3.546, -22 * 0.665, 813.4, 962],
    "turnL": [-6.775, 3.546, -22 * 0.665, 868.0, 963],
    "hookL": [-6.775, 3.546, -14 * 0.665, 919, 965],
    "wingL": [-6.775, 3.546, -10 * 0.665, 944.8, 966.8],
    "centreL": [-6.775, 3.546, -2 * 0.665, 989.1, 969.6],
    "centreR": [-6.775, 3.546, 2 * 0.665, 1010.1, 970.2],
    "wingR": [-6.775, 3.546, 10 * 0.665, 1049.6, 973],
    "hookR": [-6.775, 3.546, 14 * 0.665, 1069.4, 973.6],
}
a6["rearL"] = r6["rearL"]
a6["wingL"] = r6["wingL"]
a6["wingR"] = r6["wingR"]
u6 = {k: v for k, v in r6.items() if k not in a6}
for k in ["floor", "sideS", "sideN", "flag"]:
    u6[k] = h6[k]
for k in ["eaveN", "eaveS", "ped"]:
    u6[k] = t6[k]


# Keep the GIS positions of the light standards fixed. Only solve for
# a common height. Do not treat the base of the partly occluded lamp at the
# foot of the church as a control. The farther two lamps have small bases.
lamps = [
    (-40.95, -74.83, 1091, 1127, 1101, 432),
    (-41.22, -36.68, 1560, 1063, 1554, 752),
    (-41.15, -2.25, 1679, 1037, 1674, 845),
    (-18.11, -36.91, 881, 1028, 884, 780),
]
landmarks = {
    "moorb": [-28.62, 1.51, -76.49, 361, 1001],
    "obellt": [-28.5, 28.55, 17.4, 1477, 531],
    "obelf": [-28.5, 12.02, 17.4, 1484, 816],
    "obellf": [-28.5, 0.19, 17.4, 1484, 1033],
}


def with_lamps(height):
    points = a6 | landmarks
    for j, (x, z, u, v, t, l) in enumerate(lamps):
        if j < 3:
            points["base" + str(j)] = [x, 0, z, u, v]
        points["pole" + str(j)] = [x, height, z, t, l]
    return points


def square():
    q0 = np.array([-52.801, 1.716, -94.401, 1.063, 0.044, 1940.0, 0.019, -87, 281, 8.37])
    sigma = np.array([4.7, 0.158, 9.11, 0.089, 0.075, 126, 0.017, 169, 157, 0.754])

    def loss(q):
        samples = with_lamps(q[9])
        e = residual(q, samples, 1920, 1280)
        w = np.array(
            [
                1.32
                if k.startswith("obel")
                else 1.07
                if k.startswith(("base", "pole"))
                else 1.98
                if k in ["clS", "clN", "capR", "capL"]
                else 1
                for k in samples
            ]
        )
        return np.r_[(e * w[:, None]).ravel(), (q - q0) * 7.7 / sigma]

    q = least_squares(loss, q0, x_scale="jac", loss="soft_l1", f_scale=10).x
    return q, residual(q, with_lamps(q[9]), 1920, 1280), residual(q, u6, 1920, 1280)


def stair_check():
    # Separate local solution using the facade and gate without the distant
    # street furniture. No step edge is used here. Project the nine nosings
    # at u=969 in the 1920 px reference. Individual edges can be ambiguous
    # by a few pixels. The independent section constrains the total rise.
    q0 = np.array([-54, 1.665, -99.26, 1.042, 0.034, 1979, 0.0474, -108.79, 300.0])
    sigma = np.array([0.67, 0.165, 6, 0.051, 0.041, 93, 0.026, 85, 113])

    def loss(q):
        return np.r_[residual(q, a6, 1920, 1280).ravel(), (q - q0) * 3.5 / sigma]

    q = least_squares(loss, q0, x_scale="jac", f_scale=4, loss="soft_l1").x
    observed = np.array([1033, 1029, 1024, 1021, 1017, 1014, 1010, 1006, 1002])
    for level in [1.44, 1.71]:
        predicted = []
        for j in range(9):
            x = -7.50 + 4.96 * j / 9
            y = level * (j + 1) / 9
            img = project(q, [[x, y, z] for z in range(-15, 16)], 1920, 1280)
            predicted.append(np.interp(969, img[:, 0], img[:, 1]))
        print(
            "d3_6 steps, total to landing",
            level,
            "projected",
            np.round(predicted, 1),
            "RMS",
            round(float(np.sqrt(np.mean((predicted - observed) ** 2))), 2),
        )


def photo(src, key):
    path = src / (key + "-raw.jpg")
    ex = Image.open(path).getexif()
    lens = ex.get_ifd(34665)
    capture = {"camera": ex.get(272), "date": lens.get(36867), "focalMm": round(float(lens.get(37386)), 3)}
    if lens.get(41989):
        capture["equivalent35mm"] = lens.get(41989)
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if key == "d3_0":
        row = next(k for k in json.loads((HERE / "photographs.json").read_text()) if k["id"] == "d3_0-raw")
        assert digest == row["sha256"]
        credit = {field: row[field] for field in ["title", "author", "page", "license"]}
    else:
        assert digest == "a9de7dfdf3c5db506a46803751616a6e282fcea979ace997f14ce29275f2f904"
        credit = {
            "title": "Rome Sant'Agnese in Agone 2020 P01 facade.jpg",
            "author": "Fallaner",
            "page": "https://commons.wikimedia.org/wiki/File:Rome_Sant%27Agnese_in_Agone_2020_P01_facade.jpg",
            "license": "CC BY-SA 4.0",
        }
    return {"credit": credit, "sha256": digest, "original": list(Image.open(path).size), "capture": capture}


def plate(src, key, fit, title, read, crop, width, measurement):
    meta = photo(src, key)
    q, training, other = fit()
    print(key, "camera", q.round(5))
    w, h = meta["original"]
    scale = w / measurement
    f = q[5] * scale
    l, t, r, b = crop
    ratio = width / (r - l)
    height = round((b - t) * ratio)
    assert height * (r - l) == width * (b - t)
    front, up = camera_axes(q)

    def fov(rows):
        return round(float(np.degrees(2 * np.arctan(0.5 * rows / f))), 9)

    camera = np.r_[q[:3], q[:3] + front * 101, fov(b - t), 0, up].round(9).tolist()

    def rms(diff, k=1.0):
        return round(float(np.sqrt(np.mean(np.sum(diff**2, axis=1)))) * scale * k, 4)

    return dict(
        key=key,
        id="agnese",
        source=key + "-raw",
        inside=False,
        walkable=True,
        title=title,
        read=read,
        **meta,
        crop=crop,
        size=[width, height],
        camera=camera,
        fov=fov(b - t),
        hShift=round((l + r - w - 2 * q[7] * scale) / (r - l), 10),
        shift=round((t + b - h - 2 * q[8] * scale) / (b - t), 10),
        fullFov=fov(h),
        marks=len(training),
        rmsOriginalPx=rms(training),
        rmsCropPx=rms(training),
        rmsPx=rms(training, ratio),
        holdout=len(other),
        holdoutRmsOriginalPx=rms(other),
        holdoutRmsCropPx=rms(other),
        holdoutRmsPx=rms(other, ratio),
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("photos", type=Path)
    src = parser.parse_args().photos
    stair_check()
    frames = [
        plate(
            src,
            "d3_0",
            gate,
            "圣依搦斯堂前的鸽子与铁花",
            "先看石阶上的八根高柱，柱头各有一只衔枝的鸽子。中间两扇铁门为参观打开，能沿石阶走到门楣的天使头像下。原片经过透视校正，两侧门框和灯柱仍有偏差。",
            [3040, 5540, 6760, 7040],
            1240,
            8369,
        ),
        plate(
            src,
            "d3_6",
            square,
            "从摩尔人喷泉望向双钟塔",
            "近处摩尔人背向镜头，右侧路灯把视线引向教堂的钟塔。远处的方尖碑属于四河喷泉。灯柱、喷泉的高度据照片估算，山花、塔尖和街道远端仍有错位，游客与临时设施会不同。",
            [0, 0, 5184, 3456],
            1230,
            1920,
        ),
    ]
    for row in frames:
        print(row["key"], row["marks"], row["rmsPx"], row["holdout"], row["holdoutRmsPx"])
    (HERE / "crossing_ag.json").write_text(json.dumps(frames, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
