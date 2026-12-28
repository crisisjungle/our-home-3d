"""Per-body surface charts. UV seams retain a shared input vertex index."""

import numpy as np

from common import CHECK, DST, absolute, save


def build():
    import xatlas
    from charts import quantize
    from model import rasterUV

    atlas = xatlas.Atlas()
    order = []
    for s in [-1, 1]:
        for j in range(4):
            name = f"{s}_{j}"
            with np.load(CHECK / f"study{name}.npz") as a:
                w = a["w"].astype("f") * [1.1, 1.01, 0.927, 0.85][j]
                atlas.add_mesh(w, a["t"].astype(np.uint32))
            order.append((s, j, name))
    opts = xatlas.PackOptions()
    opts.resolution = 1170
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
        packed = quantize(points + [0.0, 0.0, 20.0], A["t"])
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
