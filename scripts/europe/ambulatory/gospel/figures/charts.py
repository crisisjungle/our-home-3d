"""Per-body surface charts. UV seams retain a shared input vertex index."""

import numpy as np

from common import CHECK, DST, absolute, save
from model import rasterUV


def quantize(points, faces):
    raw = (points - [134.0, 0.0, 0.0]) * 2400.0
    packed = np.rint(raw).astype("i")

    # Candidate one lattice unit from a collapsed triangle. Pick a shift
    # that restores area with minimal deviation of its incident normals.
    def crosses(v, f):
        a, b, c = np.swapaxes(v[f], 0, 1)
        return np.cross(b - a, c - a)

    normals = crosses(raw, faces)
    nd = np.linalg.norm(normals, axis=1)
    normals /= np.maximum(1e-8, nd[:, None])
    r = np.stack(np.mgrid[-1:2, -1:2, -1:2], -1).reshape(-1, 3)
    for _ in range(8):
        bad = np.where((crosses(packed, faces) == 0).all(1))[0]
        if len(bad) == 0:
            break
        for j in bad:
            if crosses(packed, faces[[j]]).any():
                continue
            best = np.inf
            for k in faces[j]:
                chosen = np.where((faces == k).any(1))[0]
                local = faces[chosen]
                w = packed[local][None] + (local == k)[None, :, :, None] * r[:, None, None, :]
                a, b, c = np.moveaxis(w, 2, 0)
                cand = np.cross(b - a, c - a)
                norms = np.linalg.norm(cand, axis=-1)
                penalty = 1.0 - np.sum(cand * normals[chosen], axis=-1) / np.maximum(norms, 1.0)
                deviation = np.sum((r + packed[k] - raw[k]) ** 2, axis=1)
                loss = (
                    np.sum((norms == 0) * 1e5 + penalty * np.clip(nd[chosen], 0.02, 4), axis=1)
                    + deviation * 0.15
                )
                t = np.argmin(loss)
                if loss[t] < best:
                    best, k0, shift = loss[t], k, r[t]
            packed[k0] += shift
    assert not (np.any((crosses(packed, faces) == 0).all(1)))
    assert np.max(np.abs(packed - raw)) < 1.8
    return packed


def build():
    import xatlas

    atlas = xatlas.Atlas()
    order = []
    for s in [-1, 1]:
        for j in range(5):
            name = f"{s}_{j}"
            with np.load(CHECK / f"study{name}.npz") as a:
                w = a["w"].astype("f") * [1.33, 1.19, 0.98, 0.79, 0.56][j]
                atlas.add_mesh(w, a["t"].astype(np.uint32))
            order.append((s, j, name))
    opts = xatlas.PackOptions()
    opts.resolution = 1460
    opts.padding = 5
    opts.bilinear = True
    atlas.generate(pack_options=opts)
    assert atlas.atlas_count == 1
    size = np.array([atlas.width, atlas.height])
    positions = []
    coords = []
    triangles = []
    shades = []
    records = []
    n, m, f = 0, 0, 0
    for i, (s, j, name) in enumerate(order):
        A = np.load(CHECK / f"study{name}.npz")
        vm, ix, uv = atlas[i]
        if s == 1 and j == 0:
            split = m
            first = f
        anchor = 0 if s < 0 else split
        points = absolute(A["w"])
        packed = quantize(points, A["t"])
        assert packed.min() >= 0 and packed.max() < 65536
        shade = np.rint(np.clip(1.52 - A["occ"] * 1.909, 0.19, 1.206) * 200)
        tab = np.column_stack((vm + n, np.rint(65535 * uv)))
        faces = ix.astype("i") + m - anchor
        assert faces.min() >= 0 and faces.max() < 65536
        positions.append(packed)
        coords.append(tab)
        triangles.append(faces)
        shades.append(shade)
        xy, k, b = rasterUV(uv, ix, size)
        np.savez(CHECK / f"chart{name}.npz", xy=xy, k=vm[k], b=b.astype("f"), size=size)
        records.append([s, j, n, len(points), m, len(tab), f, len(faces), len(xy)])
        n += len(points)
        m += len(tab)
        f += len(faces)
        print(name, records[-1], flush=True)
    assert n < 65536
    with (DST / "reveals.bin").open("wb") as target:
        target.write(np.array([n, m, f, split, first], "<u4").tobytes())
        for batch in [positions, coords, triangles]:
            target.write(np.vstack(batch).astype("<u2").tobytes())
        target.write(np.hstack(shades).astype("u1").tobytes())
    save(
        "layout",
        {
            "size": size.tolist(),
            "positions": n,
            "corners": m,
            "triangles": f,
            "first": first,
            "split": split,
            "figures": records,
        },
    )
    print(n, m, f, size, atlas.chart_count)


if __name__ == "__main__":
    build()
