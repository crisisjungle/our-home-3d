"""Simplify measured volumes and make a compact UV atlas for the offline hall."""

import struct
import sys
from pathlib import Path

import cv2 as cv
import fast_simplification as fs
import numpy as np
import xatlas
from light import colour
from pix import normals, raster, sample, unit
from scipy import sparse


def topology(f, n):
    edge = np.vstack((f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]))
    row, col = edge.T
    A = sparse.csr_matrix((np.ones(len(row), dtype="f"), (row, col)), shape=(n, n))
    A = A + A.T + sparse.eye(n, dtype="f")
    A = sparse.diags(1 / np.asarray(A.sum(axis=1)).ravel()) @ A
    return A


def smooth(v, f):
    A = topology(f, len(v))
    for _ in range(3):
        v += 0.44 * (A @ v - v)
        v -= 0.46 * (A @ v - v)
    return v


def reduce_mesh(vertices, faces, count):
    v, f = fs.simplify(vertices, faces.astype("i"), target_count=count, agg=5)
    v = smooth(v.astype("f"), f)
    n = normals(v, f)
    A = topology(f, len(v))
    n = unit(n + 0.26 * (A @ n))
    return v, f, n


def unwrap(v, f, n, resolution):
    a = xatlas.Atlas()
    a.add_mesh(v, f.astype("uint32"), n)
    pack = xatlas.PackOptions()
    pack.resolution = resolution
    pack.padding = 3
    pack.rotate_charts = True
    pack.bilinear = True
    pack.blockAlign = True
    chart = xatlas.ChartOptions()
    a.generate(chart, pack)
    print(
        "atlas",
        a.width,
        a.height,
        "charts",
        a.chart_count,
        "utilisation",
        round(a.utilization, 3),
        flush=True,
    )
    m, ix, uv = a[0]
    return m, ix, uv


def ambient(v, f, n, N=48, w=512):
    numer = np.zeros(len(v), "f")
    den = numer.copy()
    pos = v - v.mean(0)
    scale = (w - 8) / max(0.1, np.linalg.norm(pos, axis=1).max() * 2)
    for i in range(N):
        s = (i + 0.5) / N * 2 - 1
        r = np.sqrt(1 - s * s)
        a = 2.39996322973 * i
        d = np.array([np.cos(a) * r, s, np.sin(a) * r], dtype="f")
        x = np.array([-np.sin(a), 0, np.cos(a)], dtype="f")
        y = np.cross(d, x)
        p = np.stack((w * 0.5 + scale * (pos @ x), w * 0.5 + scale * (pos @ y), 2 - pos @ d), axis=1)
        dep, _, _ = raster(p, f, w, w)
        z = dep[np.floor(p[:, 1]).astype(int), np.floor(p[:, 0]).astype(int)]
        cos = np.maximum(0, n @ d)
        occ = np.clip((p[:, 2] - z - 0.008) * 55, 0, 1)
        numer += cos * occ
        den += cos
    A = topology(f, len(v))
    return np.clip(1 - 0.81 * (A @ (A @ (numer / np.maximum(den, 1.0e-6)))), 0.25, 1)


def diffuse(c, confidence, f):
    # Only unobserved points use neutral marble propagated from their
    # immediate neighbours on the same surface. No screen-space mirroring.
    A = topology(f, len(c))
    blank = np.array([156, 181, 196], dtype="f")
    w = np.minimum(1, np.sqrt(confidence / 0.028))[:, None]
    x = blank * (1 - w) + c * w
    for _ in range(28):
        x = (0.96 * (A @ x) + 0.04 * blank) * (1 - w) + c * w
    return x


def fill(im, m, r=6):
    out = im.copy()
    # The nearest valid texel dilates beyond each seam to protect mip maps.
    _, labels = cv.distanceTransformWithLabels(
        (~m).astype("uint8"), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL
    )
    active = cv.dilate(
        m.astype("uint8"), cv.getStructuringElement(cv.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    ).astype(bool) & (~m)
    out[active] = im[m][labels[active] - 1]
    return out


def painted(base, v, f, n, m, ix, uv, resolution):
    uvp = np.column_stack((uv * resolution, np.zeros(len(uv), "f")))
    _, ids, bary = raster(uvp, ix, resolution, resolution)
    ok = ids >= 0
    points = sample(ids[ok], bary[ok], m[ix], v)
    directions = unit(sample(ids[ok], bary[ok], m[ix], n))
    paint, confidence = colour(base, v, f, np.vstack((v, points)), np.vstack((n, directions)))
    vertex = diffuse(paint[: len(v)], confidence[: len(v)], f)
    diff = sample(ids[ok], bary[ok], m[ix], vertex)
    weight = np.minimum(1, np.sqrt(confidence[len(v) :] / 0.008))[:, None]
    patch = weight * paint[len(v) :] + (1 - weight) * diff
    print("baked samples", len(patch), "diffused", round(float(np.mean(weight < 0.05)), 3), flush=True)
    im = np.zeros((resolution, resolution, 3), "uint8")
    im[ok] = np.clip(np.rint(patch), 0, 255).astype("uint8")
    return fill(im, ok)


def pack(v, f, n, uv, gain):
    if len(v) >= 65536:
        raise ValueError("Mesh requires 32-bit indices")
    # Millimetres are inadequate at a silhouette. Local units are 0.1 mm.
    data = bytearray(struct.pack("<II", len(v), len(f)))
    data.extend(np.rint(v * 10000).astype("<i2").tobytes())
    data.extend(np.rint(uv * 65535).astype("<u2").tobytes())
    data.extend(np.rint(np.clip(n, -1, 1) * 127).astype("i1").tobytes())
    data.extend(np.rint(np.clip(gain, 0, 1) * 255).astype("u1").tobytes())
    data.extend(np.ascontiguousarray(f, dtype="<u2").tobytes())
    return data


def bake(base, source, target, count=30000, res=1536):
    raw = np.load(base / source)
    v, f, n = reduce_mesh(raw["v"], raw["f"], count)
    print("reduced", len(v), len(f), flush=True)
    m, ix, uv = unwrap(v, f, n, res)
    gain = ambient(v, f, n)
    np.savez_compressed(base / "uv.npz", v=v, f=f, n=n, m=m, ix=ix, uv=uv, gain=gain)
    data = pack(v[m], ix, n[m], uv, gain[m])
    (base / (target + ".bin")).write_bytes(data)
    im = painted(base, v, f, n, m, ix, uv, res)
    cv.imwrite(str(base / (target + ".webp")), im, [cv.IMWRITE_WEBP_QUALITY, 85])


if __name__ == "__main__":
    bake(Path(sys.argv[1]), "sculpt.npz", "apostle", *map(int, sys.argv[2:]))
