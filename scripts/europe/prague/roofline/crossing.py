"""Vehicles visible at the western crossing in E2 (2016) and U0 (2012).

The measured wheel centres, corner lights, shoulder and window pillars use
original pixels. The unseen panels and wheelbases use a body-size prior.
Keep the vehicle frame on its four tyre contacts. M/Q, J, L/I, O and R
are diagnostic readings on accessories or partly occluded panels.
"""

import json
import sys
from pathlib import Path

import numpy as np
from mala_terrain import Patch
from mostecka_grade import ARC, NORTH_W, SOUTH_W

P = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(P / "cupola"))
from functools import lru_cache

from parking import profiles


@lru_cache
def floor():
    return Patch((-564.0, -179.0, -414.0, -85.0))


class Pose:
    def __init__(self, key):
        q = next(
            v for v in json.load(open(P / "arcadeCameras.json")) if v["key"] == key
        )
        self.eye = np.array(q["eye"])
        forward = np.subtract(q["target"], self.eye)
        forward /= np.linalg.norm(forward)
        right = np.cross(forward, q["up"])
        right /= np.linalg.norm(right)
        self.frame = np.stack([right, np.cross(forward, right), forward])
        self.scale = 1200 / q["size"]
        h = 2560 if key == "e2" else 1440
        self.f = 0.5 * h / np.tan(np.deg2rad(0.5 * q["fov"]))
        self.p = np.array([q["size"] * (1 - q["hShift"]), h * (1 - q["shift"])]) / 2

    def front(self, xyz):
        q = (np.asarray(xyz) - self.eye) @ self.frame.T
        return self.p + q[..., :2] * self.f / q[..., 2:]

    def hit(self, uv, h=0.0):
        src = np.asarray(uv)
        ray = (
            np.concatenate(
                [(src - self.p) / self.f, np.ones(src.shape[:-1] + (1,))], axis=-1
            )
            @ self.frame
        )
        t = (10 + h - self.eye[1]) / ray[..., 1]
        for i in range(15):
            p = self.eye + t[..., None] * ray
            t = (floor().sample(p[..., [0, 2]]) + h - self.eye[1]) / ray[..., 1]
        return self.eye + t[..., None] * ray


from scipy.optimize import least_squares
from shapely import LineString, Polygon


def observed():
    return [
        (
            "E2Y",
            "mpv",
            (4.373, 1.769, 1.624, 0.316),
            "ffd22a",
            "rail taxi",
            (-498.79, -124.196, 0.192),
            dict(
                A=(2222, 2176),
                D=(2502, 2192),
                G=(2238, 2082),
                W=(2327, 2003),
                K=(2546, 2005),
                T=(2576, 2071),
                X=(2164, 2108),
                Z=(2590, 2113),
                B=(2604, 2193),
                F=(2164, 2173),
                b=(2731, 2179),
                t=(2718, 2065),
                k=(2669, 1999),
                M=(2669, 2116),
                J=(2424, 1979),
            ),
        ),
        (
            "E2H",
            "mpv",
            (4.244, 1.799, 1.724, 0.307),
            "c7c6ce",
            "",
            (-480.93, -121.77, 0.265),
            dict(
                Z=(1158, 2061),
                K=(1149, 1971),
                k=(1246, 1972),
                t=(1288, 2030),
                T=(1142, 2027),
                M=(1220, 2062),
            ),
        ),
        (
            "E2G",
            "saloon",
            (4.476, 1.773, 1.389, 0.298),
            "19252a",
            "",
            (-477.0, -116.875, 0.277),
            dict(
                z=(1403, 2050),
                b=(1401, 2095),
                t=(1384, 2030),
                k=(1355, 1997),
                M=(1352, 2052),
            ),
        ),
        (
            "U0S",
            "mpv",
            (4.142, 1.798, 1.582, 0.303),
            "b2b0b0",
            "apron",
            (-506.23, -123.83, 0.18),
            dict(
                A=(1414, 1394),
                G=(1436, 1329),
                W=(1496, 1281),
                K=(1597, 1278),
                X=(1369, 1355),
                F=(1360, 1390),
                O=(1536, 1296),
                R=(1447, 1336),
            ),
        ),
        (
            "U0B",
            "saloon",
            (4.58, 1.796, 1.462, 0.31),
            "17161b",
            "rack",
            (-508.34, -132.69, 0.095),
            dict(
                A=(1587, 1435),
                D=(1861, 1432),
                G=(1637, 1364),
                W=(1701, 1308),
                K=(1790, 1309),
                T=(1873, 1353),
                w=(1639, 1306),
                X=(1491, 1403),
                F=(1489, 1437),
                f=(1420, 1430),
                L=(1656, 1290),
                I=(1793, 1290),
                Q=(1443, 1407),
            ),
        ),
    ]


poses = {"E2": Pose("e2"), "U0": Pose("u0")}


class Vehicle:
    def __init__(self, row):
        self.key, self.style, self.dim, self.paint, self.flags, self.seed, marks = row
        self.camera = poses[self.key[:2]]
        self.img = np.array(list(marks.values()))
        self.keys = list(marks)
        p = self.shape = profiles[self.style]
        if self.key == "E2Y":
            p = self.shape = (0.568, 0.18, -0.704, -0.918, 0.566, 0.592)
        if self.key == "U0S":
            p = self.shape = (0.467, 0.093, -0.532, -0.82, 0.565, 0.612)
        if self.key == "U0B":
            p = self.shape = (0.409, 0.041, -0.37, -0.661, 0.589, 0.603)
        a, b, c, d, y, t = p
        self.points = {
            "A": (t, 0.201, -0.98),
            "D": (-t, 0.201, -0.98),
            "F": (0.979, 0.164, -0.891),
            "B": (-0.979, 0.18, -0.867),
            "X": (0.955, y - 0.147, -0.817),
            "Z": (-0.963, y - 0.113, -0.832),
            "G": (a - 0.025, y + 0.019, -0.942),
            "W": (b - 0.012, 0.934, -0.743),
            "K": (c + 0.022, 0.928, -0.713),
            "T": (d + 0.047, y + 0.068, -0.944),
            "O": ((a + b + c + d) * 0.25, y + 0.275, -0.941),
            "R": (a - 0.137, y + 0.054, -1.051),
            "M": (-1.0, y - 0.146, 0.0),
            "Q": (0.995, 0.328, 0.0),
            "J": (0.046, 1.056, 0.0),
            "L": (0.035, 1.054, 0.196),
            "I": (-0.411, 1.054, -0.65),
        }
        self.units = np.array(
            [
                np.array(self.points[k.upper()]) * [1, 1, -1 if k.islower() else 1]
                for k in self.keys
            ]
        )
        self.hold = np.array(
            [k in ["M", "J", "L", "I", "O", "R", "Q"] for k in self.keys]
        )
        self.weights = np.array(
            [1.748 if k in "AD" else 3.52 if k in "GKW" else 4.31 for k in self.keys]
        )
        self.curb = LineString(
            SOUTH_W if self.key == "E2G" else NORTH_W if self.key == "E2H" else ARC
        )

    w0 = np.array([[-1, -1], [-1, 1], [1, 1], [1, -1]])

    def draw(self, t):
        x, z, a, l, w, h, r = t
        az = np.array([x, z])
        c, s = np.cos(a), np.sin(a)
        basis = np.array([[c, s], [-s, c]])
        support = self.w0 * [l * 0.5 * self.shape[-1], w * 0.435]
        self.shoes = support @ basis + az
        heights = floor().sample(self.shoes)
        plane = heights @ support / (support**2).sum(axis=0)
        self.drift = heights - heights.mean() - support @ plane
        self.poly = Polygon(self.w0 * [l * 0.5, w * 0.5] @ basis + az)
        self.dist = self.curb.distance(self.poly)
        self.pose = [x, z, a, l, w, h, r, heights.mean(), *plane]
        scaled = self.units * [l * 0.5, h, w * 0.5]
        uv = scaled[:, [0, 2]]
        point = uv @ basis + az
        y = scaled[:, 1].copy()
        for i, k in enumerate(self.keys):
            if k in ("A", "D"):
                y[i] = r - 0.009
        self.xyz = np.c_[
            point[:, 0], heights.mean() + uv @ (plane * [0.924, 1]) + y, point[:, 1]
        ]
        self.error = self.camera.front(self.xyz) - self.img
        return self.error

    def fit(self):
        v = np.array([*self.seed, *self.dim])

        def res(t):
            err = self.draw(t)
            std = np.array([2.4, 2.19, 0.132, 0.088, 0.041, 0.045, 0.011])
            if self.key in ("E2H", "E2G"):
                std[:3] = [0.456, 0.231, 0.041]
            if self.key == "U0B":
                std[2] = 0.38
            return np.r_[
                (err / self.weights[:, None])[~self.hold].ravel(),
                (t - v) / std,
                self.drift / 0.012,
                min(0, self.dist - (0.323 if self.key == "E2G" else 0.192)) / 0.012,
            ]

        delta = np.array([3.5, 2.42, 0.867, 0.237, 0.088, 0.096, 0.022])
        r = least_squares(res, v, bounds=(v - delta, v + delta), max_nfev=188)
        self.draw(r.x)
        return self

    def report(self):
        print(
            self.key,
            np.round(self.pose, 4),
            "gap",
            round(self.dist, 3),
            "tyres",
            np.round(self.drift, 3),
        )
        print(
            " ".join(
                k + ":" + ",".join(map(str, np.round(e, 1)))
                for k, e in zip(self.keys, self.error)
            )
        )
        print(
            "rms",
            [
                round(
                    np.mean(np.sum(self.error[h] ** 2, axis=-1)) ** 0.5
                    * self.camera.scale,
                    2,
                )
                for h in [~self.hold, self.hold]
            ],
        )


def data():
    rows = [Vehicle(row).fit() for row in observed()]
    for v in rows:
        assert (
            min(
                a.poly.distance(v.poly)
                for a in rows
                if a.key[:2] == v.key[:2] and a != v
            )
            > 1.4
        )
        assert v.dist > 0.176 and abs(v.drift[0]) < 0.028
        v.report()
    return [
        dict(
            tag=v.key,
            ref=v.key[:2].lower(),
            p=v.style,
            shape=v.shape,
            pose=np.round(v.pose, 6).tolist(),
            paint=v.paint,
            flags=v.flags,
            slot=(1 if v.key[2] in "HG" else 4),
        )
        for v in rows
    ]


if __name__ == "__main__":
    out = P.parents[2] / "web/europe/prague/roofline/crossing.json"
    text = json.dumps(data(), indent=1) + "\n"
    if "--write" in sys.argv:
        out.write_text(text)
    else:
        assert text == out.read_text()
