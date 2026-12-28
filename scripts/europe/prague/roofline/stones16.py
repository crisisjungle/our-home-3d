"""Dated street junction in E2. Original image coordinates in 3840×2560.
Fit a metric stone grid to the IPR carriageway. Reserve columns 4, 8,
12 and 16 in each transect. The near-field paint is traced as physical
polygons in the walk surface. No camera transform is used by the shader.
The corrected chip coordinates describe the unpainted block only.
"""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import cv2
import mostecka_corner as corner
import mostecka_grade as grade
import numpy as np
import shapely as sh
from crossing import Pose

q = Pose("e2")
READINGS = {
    2377: [
        1664,
        1702,
        1741,
        1787,
        1834,
        1879,
        1918,
        1957,
        1998,
        2037,
        2076,
        2127,
        2163,
        2202,
        2241,
        2287,
    ],
    2450: [
        1690,
        1736,
        1782,
        1835,
        1891,
        1939,
        1992,
        2034,
        2084,
        2125,
        2177,
        2228,
        2275,
        2322,
        2372,
        2427,
    ],
    2533: [
        1720,
        1773,
        1830,
        1887,
        1948,
        2012,
        2066,
        2121,
        2173,
        2228,
        2292,
        2352,
        2399,
        2455,
        2513,
        2572,
    ],
}


def measure(q):
    d = np.array([[u, v] for v, a in READINGS.items() for u in a])
    plan = q.hit(d)[:, ::2]
    X = np.c_[plan, np.ones(len(plan))]
    observed = np.tile(np.arange(16), 3)
    keep = np.ones(len(plan), bool)
    keep[3::4] = False
    model = np.linalg.lstsq(X[keep], observed[keep], rcond=None)[0]
    n = np.linalg.norm(model[:2])
    e = model[:2] / n
    t = np.array([-e[1], e[0]])
    o = plan[0] - (X[0] @ model) / n * e
    pred = X @ model
    for mask in [keep, ~keep]:
        print(
            len(pred[mask]),
            np.mean(((pred - observed)[mask] / n) ** 2) ** 0.5,
            np.max(abs(pred - observed)[mask]) / n,
        )
    print(n, 1 / n, e, t, o)
    return n, e, t, o


n, e, t, o = measure(q)


def uv(points):
    coords = q.hit(points)[:, ::2] - o
    return np.stack([coords @ (e * n), coords @ t], axis=1)


def rectify(q):
    x, y = np.meshgrid(np.arange(1580, 2950, 17), np.arange(2414, 2558, 5))
    raw = np.stack([x.ravel(), y.ravel()], axis=1)
    planar = uv(raw)
    m = (
        (planar[:, 0] > -0.5)
        & (planar[:, 0] < 16.5)
        & (planar[:, 1] >= 1.52)
        & (planar[:, 1] <= 5.0)
    )
    h, _ = cv2.findHomography(planar[m], raw[m].astype("f8"))
    b = cv2.perspectiveTransform(planar[m][None], h)[0] - raw[m]
    print(
        "homography",
        np.round([np.mean((b**2).sum(1)) ** 0.5, np.max(np.linalg.norm(b, axis=1))], 3),
    )
    crop = [1552, 2408, 1300, 152]
    planar[m][planar[m][:, 0] < 2].min(0)
    corner = cv2.perspectiveTransform(
        np.array([[[0.0, 2.211], [16, 2.211], [16, 4.927], [0, 4.927]]]), h
    )[0]
    print(corner.round(2))
    return (
        np.array(
            [
                [1 / crop[2], 0, -crop[0] / crop[2]],
                [0, 1 / crop[3], -crop[1] / crop[3]],
                [0, 0, 1],
            ]
        )
        @ h
    )


def markings(image):
    # The broken lettering, lane dividers and kerb return remain fragmented.
    # Trace only the high-contrast strokes, leaving dark joints between them.
    strokes = []
    for l, h, r, b, level in [
        (0, 2422, 644, 2560, 150),
        (638, 2392, 1254, 2560, 161),
        (1710, 2352, 2151, 2375, 141),
        (2470, 2350, 2871, 2369, 141),
        (3229, 2355, 3692, 2382, 134),
        (3824, 2366, 3840, 2389, 137),
        (2603, 2214, 2857, 2263, 133),
        (2783, 2233, 3311, 2306, 136),
        (3310, 2265, 3840, 2339, 137),
    ]:
        mask = (image[h:b, l:r] > level).astype("u1")
        paths, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for contour in paths:
            if cv2.contourArea(contour) < 19:
                continue
            pp = cv2.approxPolyDP(contour, 1.08, True).reshape(-1, 2)
            if len(pp) < 3:
                continue
            positions = q.hit(pp + [l, h])[:, ::2]
            poly = sh.Polygon(positions).buffer(0).simplify(0.008)
            if poly.area > 0.0011:
                strokes.append(poly)
    print("paint fragments", len(strokes))
    return sh.union_all(strokes)


def surface(key, x, y, z, edge, steep, ink):
    if key == "road16":
        i, j = np.array([x, z]) - o
        return (
            round(x, 5),
            round(y, 5),
            round(z, 5),
            round(n * (i * e[0] + j * e[1]), 5),
            round(i * t[0] + j * t[1], 5),
            255,
            ink,
        )
    if key == "bankMosaic":
        # E2: four corners used to sample bankMosaic.webp. The transverse
        # joints are skewed in this oblique view, so use the common projected
        # pitch rather than extrapolating its shear farther up the street.
        a, b = x + 494.76, z + 136.83
        return (
            round(x, 5),
            round(y, 5),
            round(z, 5),
            round((0.046 * a + 0.999 * b) / 1.325, 5),
            round((0.999 * a - 0.046 * b) / 1.495, 5),
            247,
            0,
        )
    return corner.surface(key, x, y, z, edge, steep, ink)


def lane_change(area):
    """Keep checker pavements and both kerbs. Replace only lane triangles.
    For cut triangles solve height and UV on the source plane. Other dates
    keep the original geometry buffer untouched.
    """
    import struct
    import zlib

    data = zlib.decompress((grade.BASE / "mala/surface.bin").read_bytes())
    count, nface = struct.unpack_from("<II", data)
    start = (8 + count * 20 + nface * 2 + 3) & ~3
    n, m = struct.unpack_from("<II", data, start)
    points = np.frombuffer(data, dtype="<f4", count=n * 5, offset=start + 8).reshape(
        -1, 5
    )
    indices = np.frombuffer(
        data, dtype="<u2", count=m, offset=start + 8 + n * 20
    ).reshape(-1, 3)
    faces = points[indices].astype(float)
    shapes = sh.polygons(faces[:, :, [0, 2]])
    overlap = sh.intersection(shapes, area)
    replaced = np.where(sh.area(overlap) > 1e-6)[0]
    assert len(replaced) == 39
    foot = sh.union_all(overlap[replaced])
    ends = []
    for i in replaced:
        source = faces[i]
        basis = np.column_stack([source[:, [0, 2]], np.ones(3)])
        matrix = np.linalg.solve(basis, source)
        extra = shapes[i].difference(area)
        for piece in sh.get_parts(sh.constrained_delaunay_triangles(extra)):
            if piece.area < 1e-7:
                continue
            p = np.column_stack([sh.get_coordinates(piece)[:3], np.ones(3)]) @ matrix
            if np.cross(p[1, :3] - p[0, :3], p[2, :3] - p[0, :3])[1] < 0:
                p = p[::-1]
            ends.append(p)
    tails = np.array(ends).astype("<f4").astype(float)
    kept = sh.union_all(sh.polygons(tails[:, :, [0, 2]]))
    full = sh.union_all(shapes[replaced])
    err = full.symmetric_difference(kept.union(foot)).area
    double = kept.intersection(foot).area
    assert err < 0.001 and double < 0.001
    print(
        "lane exchange",
        len(replaced),
        len(ends),
        "area",
        foot.area,
        "seam",
        err,
        "overlap",
        double,
    )
    plan = dict(
        vertices=n,
        indices=m,
        cut=replaced.tolist(),
        fill=tails.reshape(-1, 5).round(7).tolist(),
    )
    (out / "lane16.json").write_text(json.dumps(plan, separators=(",", ":")) + "\n")
    return foot


def regions():
    whole, old = corner.regions()
    # Continue the foreground through the cut-off of the normal lane.
    addition = sh.Polygon(
        [
            (-512.16, -143.759),
            (-493.66, -143.759),
            *corner.LIP[1:5],
            (-501.728, -130.08),
            (-512.16, -130.08),
        ]
    ).difference(whole)
    addition = lane_change(addition)
    # Follow the stone arch edge across the full length of the high lip.
    lip = sh.LineString(grade.ARC)
    minus = sh.Polygon([*grade.ARC, (-486.4, -156.0), (-537.75, -156.0)])
    box = sh.box(-512.16, -144.24, -486.42, -118.66)
    road = addition
    rows = []
    for k, a, i, edge in old:
        if k == "setts":
            # Keep the registered bars and their yellow ends. Other 2023
            # markings in this junction change between observation dates.
            take = a.intersection(box)
            if not i or take.is_empty or take.bounds[2] < -495 or take.bounds[1] < -128:
                road = road.union(take)
                a = a.difference(box)
            else:
                rows.append(("road16", take, i, None))
                a = a.difference(box)
        rows.append((k, a, i, edge))
    rim = road.intersection(lip.buffer(0.178)).intersection(minus)
    rows.append(("kerb", rim, 0, lip))
    road = road.difference(rim)
    # Yellow kerb cap and the thin shoulder line, both plainly visible in E2.
    bank = sh.LineString(corner.LIP)
    band = bank.buffer(0.095, cap_style="flat").difference(
        bank.buffer(0.041, cap_style="flat")
    )
    changed = []
    for k, a, i, edge in rows:
        if k == "kerb" and edge is not None:
            yellow = a.intersection(band)
            if yellow.area > 0:
                changed.append((k, yellow, -1, edge))
                a = a.difference(yellow)
        changed.append((k, a, i, edge))
    yellow = sh.LineString([(-500.412, -125.48), (-500.724, -123.14)]).buffer(
        0.043, cap_style="flat"
    )
    print("rectangular stones", round(road.area, 3))
    for ink, area in [(1, paint), (-1, yellow)]:
        mark = road.intersection(area)
        print("traced area", ink, round(mark.area, 3))
        changed.append(("road16", mark, ink, None))
        road = road.difference(area)
    changed.append(("road16", road, 0, None))
    whole = whole.union(addition)
    assert abs(sum(a.area for _, a, _, _ in changed) - whole.area) < 0.003
    return whole, changed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    if (
        hashlib.sha256(args.source.read_bytes()).hexdigest()
        != "30fcb3ff193379045c0b96d25a691815727cf2f84b775550271f1060cb915bdf"
    ):
        raise ValueError("E2 full resolution required")
    out = args.directory
    out.mkdir(exist_ok=True, parents=True)
    image = cv2.imread(str(args.source), 0)
    paint = markings(image)
    H = rectify(q)
    print(H)
    (out / "survey16.json").write_text(
        json.dumps(np.round(H, 11).tolist(), indent=1) + "\n"
    )
    for name, rect in [
        ("road16", (1552, 2408, 1300, 152)),
        ("gelato", (0, 1476, 690, 778)),
        ("signBack", (1496, 1792, 96, 72)),
        # Stop short of the plate and the occupants above the sill.
        ("quarter16", (2180, 2084, 436, 146)),
    ]:
        subprocess.run(
            [
                "cwebp",
                "-quiet",
                "-q",
                "94",
                "-crop",
                *map(str, rect),
                str(args.source),
                "-o",
                str(out / (name + ".webp")),
            ],
            check=True,
        )
    grade.KEYS = (*grade.KEYS, "bankMosaic", "road16")
    grade.OUT = out
    grade.regions = regions
    grade.surface = surface
    grade.main()
    (out / "paving.bin").replace(out / "paving16.bin")
