"""Sant'Agnese, tower aperture checks against four dated photographs.

Widths are between the facing arrises halfway up a light. Heights run
from the top of the parapet or sill to the apex or soffit. Measurements
were used in modelling and have a few pixels of ambiguity. No fit to
the urban context and no independent survey accuracy are implied.
A working camera is frozen here to keep future pose changes from
improving a comparison with the former mesh retrospectively.
"""

import json
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
# Eye, aim, FOV, up, horizontal and vertical shift (Three.js).
VIEWS = {
    "d3_2": (1200, 800, [-52.625, 2.5854, 10.967, 46.3115, 55.473, -3.5787, 42.9437]),
    "vetD": (1440, 1138, [-36.3879, 2.15, 135, -2.2268, 33.2491, 41.0158, 17.7421]),
    "pam_46": (735, 492, [-52.625, 1.7187, -61.7522, 35.6097, 32.2645, -14.6923, 41.2667]),
    "d3_6": (
        1230,
        820,
        [
            -50.938644624,
            1.714988346,
            -100.618744358,
            3.697096232,
            1.038062447,
            -15.674776989,
            36.823148424,
            0.020666909,
            0.999772232,
            -0.00532563,
            0.2746851094,
            -0.5732197599,
        ],
    ),
}
# Mark pairs: raw crop bounds supplied so these can be re-read against the
# sources rather than the downsampled gallery. S is the left tower when
# facing the church. E = facade, S/N = exposed side of the same level.
# (key, tower, face, level, crop origin, x-left, x-right, y-top, y-bottom).
MARKS = [
    ("d3_2", -1, "E", 1, (560, 525), 276, 354, 370, 607),
    ("d3_2", 1, "E", 1, (2420, 398), 295, 380, 449, 696),
    ("d3_2", -1, "E", 0, (560, 525), 150, 292, 847, 1064),
    ("d3_2", 1, "E", 0, (2420, 398), 317, 457, 945, 1169),
    ("vetD", -1, "N", 1, (684, 1320), 263, 325, 726, 1023),
    ("vetD", 1, "N", 1, (1282, 750), 342, 410, 754, 1145),
    ("vetD", -1, "N", 0, (684, 1320), 280, 333, 1273, 1365),
    ("d3_6", -1, "S", 1, (1280, 64), 145, 180, 386, 609),
    ("d3_6", 1, "S", 1, (1907, 512), 126, 155, 328, 499),
    ("d3_6", 1, "S", 0, (1907, 512), 109, 138, 647, 704),
    ("pam_46", -1, "E", 1, (1120, 0), 157, 189, 224, 334),
    ("pam_46", -1, "E", 0, (1120, 0), 162, 205, 455, 548),
    ("pam_46", 1, "S", 1, (1540, 220), 234, 249, 215, 304),
    ("pam_46", 1, "S", 0, (1540, 220), 259, 273, 387, 416),
]
SOURCE_WIDTH = {"d3_2": 3888, "vetD": 3840, "d3_6": 3840, "pam_46": 1920}


def project(k, points):
    w, h, camera = VIEWS[k]
    camera = np.asarray(camera)
    front = camera[3:6] - camera[:3]
    front /= np.linalg.norm(front)
    up = camera[7:10] if len(camera) > 7 else np.array([0.0, 1.0, 0.0])
    right = np.cross(front, up)
    right /= np.linalg.norm(right)
    up = np.cross(right, front)
    plane = np.array([w / 2, h / 2])
    offset = plane * (1 - camera[-2:]) if len(camera) > 7 else plane
    q = np.array(points) - camera[:3]
    f = h / 2 / np.tan(np.deg2rad(camera[6] / 2))
    return offset + q @ np.array([right, -up]).T * (f / (q @ front))[:, None]


def gather():
    loader = """
const esbuild=require('esbuild')
const source=`
import {Carving} from './web/europe/domes/stonework.js'
import {campanile} from './web/europe/domes/rainaldi.js'
function points(z){
 const b=new Carving()
 campanile(b,1.63,z)
 return Array.from(b.batches.values(),o=>{
 const {vertices:p,indices:i,colors:c,uvs:u}=o
 if(!p.every(Number.isFinite)||!c.every(Number.isFinite)||!u.every(Number.isFinite))throw Error(o.map)
 if(o.map==='rainaldi'&&u.some(t=>t<0||t>1))throw Error('bad uv')
 return [p,i]
 })
}
process.stdout.write(JSON.stringify([points(-17.46),points(17.46)]))
`
const out=esbuild.buildSync({stdin:{contents:source,resolveDir:process.cwd()},platform:'node',bundle:true,loader:{'.webp':'empty'},write:false}).outputFiles[0].text
Function('require',out)(require)
"""
    groups = json.loads(
        subprocess.run(["node", "-e", loader], cwd=ROOT, check=True, stdout=subprocess.PIPE).stdout
    )
    return {
        side: np.concatenate([np.reshape(np.asarray(p), (-1, 3))[i].reshape(-1, 3, 3) for p, i in data])
        for side, data in zip([-1, 1], groups)
    }


def exterior(triangles, axis, limit):
    # Intersect the mesh with a shallow slab at the outside of the order.
    # Ignoring the opposite tower face, the bell and iron beams measures
    # the actual skin opening, independently of background or weather.
    d = triangles @ axis - limit
    keep = (d >= 0).all(axis=1)
    inside = (d > 0).any(axis=1)
    cut = np.where(inside & ~keep)[0]
    clipped = []
    for k in cut:
        face = []
        for i in range(3):
            a, c = triangles[k, i], triangles[k, i - 1]
            f, g = d[k, i], d[k, i - 1]
            if (f > 0) != (g > 0):
                face.append(a + (c - a) * f / (f - g))
            if f > 0:
                face.append(a)
        clipped.extend([[face[0], face[i - 1], face[i]] for i in range(2, len(face))])
    return np.concatenate([triangles[keep], np.asarray(clipped).reshape(-1, 3, 3)])


def distances(k, side, group, upper, orient):
    centre = np.array([1.63, 37.27 if upper else 25.919 if orient == "E" else 28.791, side * 17.46])
    axis = np.array([-1, 0, 0]) if orient == "E" else np.array([0, 0, 1 if orient == "N" else -1])
    depth = 2.625 if upper else 3.739
    m = exterior(group, axis, centre @ axis + depth - 0.29)
    q = centre + axis * depth
    samples = project(k, m.reshape(-1, 3)).reshape(-1, 3, 2)
    u = project(k, [q, q + [0, 1, 0]])
    vertical = u[1] - u[0]
    vertical /= np.linalg.norm(vertical)
    samples = (samples - u[0]) @ np.array([[vertical[1], -vertical[0]], vertical]).T

    def length(P):
        a = P.reshape(-1, 2)
        b = np.roll(P, 1, axis=1).reshape(-1, 2)
        keep = (a[:, 1] > 0) != (b[:, 1] > 0)
        a, b = a[keep], b[keep]
        lines = (a[:, 0] * b[:, 1] - b[:, 0] * a[:, 1]) / (b[:, 1] - a[:, 1])
        return max(lines[lines < 0]), min(lines[lines > 0])

    return [np.diff(length(samples))[0], np.diff(length(samples[:, :, ::-1]))[0]]


def rows(g):
    for k, side, ori, upper, _, left, right, top, bottom in MARKS:
        row = distances(k, side, g[side], upper, ori)
        photo = np.array([right - left, bottom - top]) * VIEWS[k][0] / SOURCE_WIDTH[k]
        yield k, side, ori, upper, photo, row


# Recorded before the aperture changes with the same fixed sections and
# cameras. The former side bays were round arches too, sampled at y=25.919.
FORMER = [
    [28.57, 79.19],
    [34.96, 82.38],
    [39.12, 63.09],
    [49.9, 66.67],
    [45.75, 137.71],
    [55.42, 167.97],
    [59.77, 98.64],
    [21.22, 77.12],
    [18.09, 59.57],
    [22.71, 40.68],
    [13.35, 46.79],
    [16.94, 34.34],
    [12.82, 40.28],
    [16.21, 29.26],
]


def main():
    mesh = gather()
    print("near triangles, including both clock bases and all railings", [len(v) for v in mesh.values()])
    details = list(rows(mesh))
    assert len(details) == len(FORMER)
    for view in VIEWS:
        selected = [i for i, v in enumerate(details) if v[0] == view]
        obs = np.array([details[i][4] for i in selected])
        actual = np.array([details[i][5] for i in selected])
        old = np.array([FORMER[i] for i in selected])

        def rms(sizes, observed=obs):
            return np.sqrt(np.mean((sizes - observed) ** 2))

        print(
            view,
            VIEWS[view][:2],
            len(selected) * 2,
            "spans",
            "former RMS",
            round(float(rms(old)), 2),
            "new RMS",
            round(float(rms(actual)), 2),
            "worst",
            round(float(np.abs(actual - obs).max()), 2),
        )
        print("photo", obs.round(2).tolist(), "rendered", actual.round(2).tolist())
        assert np.isfinite(actual).all() and np.min(actual) > 0 and rms(actual) < rms(old)


if __name__ == "__main__":
    main()
