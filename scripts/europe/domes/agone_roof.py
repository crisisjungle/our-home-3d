"""Check the *fitted section* at the two pre-existing camera poses.

The measured x coordinates are the visible silhouette on each row. None
marks a side obscured by a bell tower. These are controls for the section,
not an independent photogrammetric survey of the finished building. Local
stone and lead detailing can extend beyond the smooth reference section.
"""

import json
import subprocess
from pathlib import Path

import numpy as np
from bernardo import pinhole

HERE = Path(__file__).resolve().parent
A = {"d3_2": (1200, 800), "vetD": (1440, 1138)}
before = (38.617, 53.601, 12.277, 3.113, 0.0, 0.0)
after = (39.858, 52.211, 10.672, 3.464, 1.25, -0.112)
tracks = {
    "d3_2": [
        (245, 533, 627),
        (255, 520, 644),
        (265, 504, 657),
        (275, 492, 668),
        (285, 483, 676),
        (295, 475, 683),
        (305, 469, 689),
        (315, 462, 695),
        (325, 457, 699),
        (335, 453, 703),
        (345, 451, 706),
        (355, 447, 707),
    ],
    "vetD": [
        (463, None, 902),
        (479, None, 924),
        (495, None, 940),
        (511, None, 957),
        (527, None, 971),
        (543, None, 983),
        (559, None, 995),
        (575, None, 1004),
        (591, None, 1013),
        (607, None, 1021),
        (623, None, 1027),
        (639, None, 1032),
        (655, None, 1037),
    ],
}


def dome(u, Y, H, R, N, skew, bow):
    # Section of a spheroid with displaced centre and a small parabolic correction.
    h = H - Y
    c = (R * R - N * N) / (h * (h + 2 * skew))
    r = np.sqrt(R * R - c * (u * h) * (u * h + 2 * skew))
    slope = -c * (u * h + skew) / r
    r += bow * u * (1 - u) * 4
    slope += bow * (1 - 2 * u) * 4 / h
    return r, Y + u * h, slope


def shade(q, k, d):
    u = np.linspace(0, 1, 132)
    r, h, g = dome(u, *d)
    x0 = 16.02
    ca = np.arctan2(q[2], q[0] - x0)
    co = (r + g * (q[1] - h)) / np.hypot(q[2], q[0] - x0)
    ok = co <= 1
    a = np.arccos(co[ok])
    r = r[ok]
    h = h[ok]
    ans = []
    for n in [1, -1]:
        t = ca + n * a
        z = r * np.sin(t)
        x = x0 + r * np.cos(t)
        p = pinhole(q, np.array([x, h, z]).T, *A[k])
        pts = tracks[k]
        for y, L, R in pts:
            m = L if n == 1 else R
            if m is None:
                continue
            b = p[::-1]
            z = np.interp(y, b[:, 1], b[:, 0])
            ans.append([z, y, m])
    return np.array(ans)


def legacy(rows):
    pl = json.loads((HERE / "views.json").read_text())
    qs = {}
    for t in pl:
        k = t["key"]
        if k not in rows:
            continue
        h = A[k][1]
        x, y, z, a, b, c, f = t["camera"]
        a -= x
        b -= y
        c -= z
        qs[k] = np.r_[
            x,
            y,
            z,
            np.arctan2(c, a),
            np.arctan2(b, np.hypot(a, c)),
            0.5 * h / np.tan(np.radians(0.5 * f)),
            0,
            0.0,
            0.0,
        ]
    return qs


def courses():
    r, h, _ = dome(np.linspace(0, 1, 5001), *after)
    arc = np.r_[0, np.cumsum(np.hypot(np.diff(r), np.diff(h)))]
    edges = np.linspace(0, arc[-1], 21)
    return np.c_[np.interp(edges, arc, h), np.interp(edges, arc, r)].round(4)


def rendered():
    """Read the actual assembled triangular strips, including ribs and laps.

    esbuild and Three are already needed for the world. Bundle into memory
    without loading WebP payloads. The skyline check excludes unrelated
    geometry such as the bell towers and the lantern's cross.
    """
    run = r"""
const esbuild=require('esbuild')
const source=`
import {Carving} from './web/europe/domes/stonework.js'
import {leadCover} from './web/europe/domes/agone-roof.js'
function points(far){
    const mesh=new Carving()
    leadCover(mesh,far)
    return Array.from(mesh.batches.values(),b=>[b.vertices,b.indices])
}
process.stdout.write(JSON.stringify([points(false),points(true)]))
`
const bundle=esbuild.buildSync({stdin:{contents:source,resolveDir:process.cwd()},platform:'node',
    bundle:true,loader:{'.webp':'empty'},write:false}).outputFiles[0].text
Function('require',bundle)(require)
"""
    data = subprocess.run(["node", "-e", run], cwd=HERE.parents[2], stdout=subprocess.PIPE, check=True)
    output = {}
    for label, groups in zip(["near", "far"], json.loads(data.stdout), strict=True):
        output[label] = np.concatenate(
            [np.reshape(coords, (-1, 3))[ids].reshape(-1, 3, 3) for coords, ids in groups]
        )
    return output


def projected(triangles, q, k):
    samples = pinhole(q, triangles.reshape(-1, 3), *A[k]).reshape(-1, 3, 2)
    p = samples.reshape(-1, 2)
    d = np.roll(samples, 1, axis=1).reshape(-1, 2) - p
    diff = []
    for y, left, right in tracks[k]:
        ok = (p[:, 1] > y) != ((p[:, 1] + d[:, 1]) > y)
        edges = p[ok, 0] + (y - p[ok, 1]) * d[ok, 0] / d[ok, 1]
        if left is not None:
            diff.append(edges.min() - left)
        if right is not None:
            diff.append(edges.max() - right)
    return round(float(np.sqrt(np.mean(np.square(diff)))), 2)


def main():
    path = HERE.parents[2] / "web/europe/domes/agone-roof.js"
    current = json.loads(path.read_text().split("const arc=")[1].split("const light")[0])
    np.testing.assert_allclose(current, courses(), atol=1e-5)
    meshes = rendered()
    for k, q in legacy(A).items():
        print(k, A[k])
        for label, curve in [("former", before), ("current", after)]:
            samples = shade(q, k, curve)
            diff = samples[:, 0] - samples[:, 2]
            print(label, len(diff), "limits, horizontal RMS px", round(float(np.sqrt(np.mean(diff**2))), 2))
        for label, geom in meshes.items():
            print(label, len(geom), "triangles, horizontal RMS px", projected(geom, q, k))


if __name__ == "__main__":
    main()
