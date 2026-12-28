"""Retrocoro, Milan. Rebuild the 47 independent fields of plates XL–XLII.

Pass the temporary European project folder containing the three IA page scans.
The input is an engraving. Relief depths are estimates constrained by
silhouettes, overhangs and relative position, not a survey of undercuts.
"""

import hashlib
import itertools
import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
from cana import high_relief, title
from contours import bases, figures, left, metres, panels, rows, scrolls, supports
from relief import forms

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[2] / "web/europe/inside/retrocoro"
NATIVE = {
    158: "f4ed1a24dc30fadc1bf677aef8e176c3f5dbed91a4c290f589ffb31ee587f518",
    160: "222a2c3f87cc7362db15654ca1e97ea6eb0739fb1dada8273302d3221c0219cf",
    162: "3a24fb8c00f375594011fcfb6f06e2ebbbb1b8ec02ea324cf132ca39f90e17df",
}
PAGE = "https://archive.org/details/gri_33125015575281/page/n"
FOLIO = ["XL", "XLI", "XLI", "XLI", "XLII", "XLII", "XLII"]
width, slot = 1780, 428


def blur(m, sigma):
    return cv.GaussianBlur(m, (0, 0), sigma)


def read(source):
    tmp = source / "milan/retrocoro"
    tmp.mkdir(exist_ok=True)
    pages = {}
    for p, digest in NATIVE.items():
        target = tmp / f"archive-{p}.jpg"
        assert hashlib.sha256(target.read_bytes()).hexdigest() == digest, target
        page = cv.imread(str(target), 0)
        assert page.shape == (3000, 1990)
        # The full scan preserves fine engraving strokes in the centre of XLII.
        # Keep the 3420-pixel PDF working frame shared with the older profiles.
        pages[p + 1] = cv.resize(page, (2266, 3420), interpolation=cv.INTER_CUBIC)
    frames = []
    for p, x, r, y, z, b, t in rows:
        page = pages[p]
        w, h = r - x, (b - y + t - z) // 2
        a = np.float32([[x, y], [r, z], [r, t], [x, b]])
        d = np.float32([[0, 0], [w, 0], [w, h], [0, h]])
        frames.append(
            cv.warpPerspective(page, cv.getPerspectiveTransform(a, d), (w, h))
        )
    return tmp, frames


def outline(shape, path, s=2):
    m = np.zeros(shape, np.uint8)
    xy = np.fromstring(path, sep=" ", dtype=np.int32).reshape((-1, 2)) * s
    cv.fillPoly(m, [xy], 1)
    return cv.distanceTransform(m, cv.DIST_L2, 5)


def carve(sheet, kind, paths, key=None):
    # Start with the actual etched lines. Broad modelling uses only traced
    # contours. Fine grooves stop at a few millimetres.
    _h, _w = sheet.shape
    ink = np.clip(
        (cv.dilate(sheet, np.ones((25, 25), np.uint8)).astype("f") - sheet - 10) / 99.0,
        0.0,
        1.0,
    )
    line = blur(ink, 0.75)
    dist = cv.distanceTransform(np.uint8(line < 0.158), cv.DIST_L2, 5)
    ridge = np.sqrt(np.clip(dist, 0.0, 12)) * 0.79
    if kind == "angel":
        d = outline(sheet.shape, paths[0])
        mask = d > 0
        # A nearly detached figure on a shallow backing. Keep vertically
        # aligned sides for the arms and wings passing in front of the wall.
        body = np.clip(d / 41.0, 0.0, 1.0)
        depth = (
            83.0 * mask + 103.0 * np.sqrt(2 * body - body**2) + np.minimum(39, d * 0.93)
        )
        groove = (ridge - 1.24 * line) * 3.82
        bright = 1.0
    elif kind == "symbol":
        # Symbols are much shallower than the angels. Leave enough of the
        # surrounding slab to preserve the text bands of the engraving.
        mask = np.ones(sheet.shape, bool)
        broad = blur(ink, 10)
        depth = 8.0 + np.clip((broad - 0.011) * 298, 0, 51)
        groove = (ridge - line) * 2.15
        bright = 0.967
    else:
        mask = np.ones(sheet.shape, bool)
        depth = np.zeros(sheet.shape, "f") + 11.0
        for j, path in enumerate(paths):
            d = outline(sheet.shape, path)
            body = np.clip(d / (21 if j else 38), 0.0, 1.0)
            peak = 63.0 if not j else (115.0 if j == 1 else 147.0)
            weight = np.sqrt(2 * body - body**2)
            depth = np.maximum(depth, (d > 0) * (peak * (0.44 + 0.56 * weight)))
        depth = high_relief(depth) if key == (7, 1) else forms(key, depth)
        groove = (ridge - line) * 3.45
        bright = 0.969
    g = np.float32(blur(depth.astype("f"), 3.5) + blur(groove, 1.24))
    # Screen-space shading by the local gradient. Compress the highlights
    # on the printed sheet, and do not reproduce the colour of the paper.
    y, x = np.gradient(blur(g, 1.3) * 0.235)
    q = (0.71 + 0.29 * x + 0.61 * y) / np.sqrt(x * x + y * y + 1)
    occ = np.minimum(1.0, np.maximum(blur(g, 12) - g, 0) * 0.023)
    shade = np.clip(0.647 + 0.431 * q, 0.354, 1.063) * (1.0 - 0.391 * occ)
    shade *= np.clip(
        1.0
        - (0.35 if kind == "scene" else 0.477) * line
        - 0.074 * np.clip(1.0 - dist / 7.0, 0, 1),
        0.28,
        1,
    )
    bright *= 224.0
    color = np.uint8(
        np.clip(
            (14.0 + bright * shade)[..., None] * np.array([0.89, 0.963, 1.0]), 0, 254
        )
    )
    m = blur(g, 3.25)
    m[~mask] = 0
    return color, m


def fine(q):
    # A narrow strip from the actual crest. Preserve the tooling, but mask
    # the paper margin beyond it. The extra contrast on the inside edge is
    # ambient occlusion on the overhang.
    ink = blur(np.clip((235.0 - q.astype("f")) / 138.0, 0, 1), 0.58)
    gx, gy = np.gradient(ink)
    g = np.clip(0.99 - 0.416 * ink + 0.35 * gx - 0.16 * gy, 0.43, 1.018)
    return np.uint8(g[..., None] * np.array([186.0, 210.0, 227.0]))


def details(atlas, i, q):
    # Store the long band as five consecutive upright strips, in unused
    # space to the right of the main matrix. Padding prevents mip bleed.
    n = i + 3
    top = [2, 1, 3, 2, 3, 3, 3][i]
    strip = fine(q[top : top + 15, :])
    columns = np.linspace(0, q.shape[1], 6).round().astype(int)
    crest = []
    for col, (l, r) in enumerate(itertools.pairwise(columns)):
        u = 1662 + col * 23
        v = i * slot + 19
        sub = strip[:, l:r, :].transpose(1, 0, 2)
        atlas[v - 4 : v + len(sub) + 4, u - 4 : u + 19] = cv.copyMakeBorder(
            sub, 4, 4, 4, 4, cv.BORDER_REPLICATE
        )
        crest.append({"u": u, "v": v, "w": int(r - l), "x": int(l)})
    extra = {
        "crest": crest,
        "scrolls": scrolls[i],
        "axis": [224, 219, 223, 216, 226, 222, 224][i],
    }
    if n == 7:
        u = 11
        v = i * slot + 7
        atlas[v - 3 : v + 35, u - 3 : u + 653] = cv.copyMakeBorder(
            title(), 3, 3, 3, 3, cv.BORDER_REPLICATE
        )
        extra["title"] = {"u": u, "v": v, "w": 650, "h": 32}
    if n in bases:
        l, t, r, b, a = bases[n]
        u = 1424
        v = i * slot + 46
        head = fine(q[t:b, l:r])
        atlas[v - 5 : v + len(head) + 5, u - 5 : u + head.shape[1] + 5] = (
            cv.copyMakeBorder(head, 5, 5, 5, 5, cv.BORDER_REPLICATE)
        )
        extra["base"] = {"u": u, "v": v, "w": r - l, "h": b - t, "angel": a}
    return extra


def make(source):
    tmp, frames = read(source)
    atlas = np.full((7 * slot, width, 3), 77, np.uint8)
    batches = []
    buf = bytearray()
    for i, q in enumerate(frames):
        h, w = q.shape
        j = i + 3
        specs = []
        strip = []
        for col, (l, r) in enumerate(panels[i]):
            pts = figures.get((j, col), [])
            typ = "scene" if pts else "symbol"
            strip.append((l, r, 55, 389, typ, pts))
        for a, path in zip(left[i], supports[i]):
            x = a * 2
            clip = outline((408, 196), path)
            crop = np.where(clip > 0)[1]
            lo = max(0, int(crop.min()) - 4)
            hi = max(0, min(196, w - x, int(crop.max()) + 5))
            # Preserve a 1–2 grid-cell rim of zero depth around each upright.
            strip.append((x + lo, x + hi, 28, 436, "angel", (path, x)))
        u = 8
        for l, r, t, b, typ, paths in strip:
            if typ == "angel":
                path, start = paths
                tile = q[t:b, start : start + 196]
                pad = max(0, 196 - tile.shape[1])
                C, H = carve(
                    cv.copyMakeBorder(tile, 0, 0, 0, pad, cv.BORDER_REPLICATE),
                    typ,
                    [path],
                )
                C = C[:, l - start : r - start]
                H = H[:, l - start : r - start]
                nx, ny = 16, 47
            else:
                is_cana = j == 7 and typ == "scene"
                C, H = carve(q[t:b, l:r], typ, paths, (j, len(specs)))
                nx, ny = (
                    ((48 if r - l > 390 else 34), 36) if typ == "scene" else (10, 21)
                )
                if is_cana:
                    nx, ny = 74, 54
            dx = r - l
            dy = b - t
            v = i * slot + (slot - dy) // 2
            atlas[v - 5 : v + dy + 5, u - 5 : u + dx + 5] = cv.copyMakeBorder(
                C, 5, 5, 5, 5, cv.BORDER_REPLICATE
            )
            bounds = None
            if typ == "angel":
                # Follow the two actual silhouettes at each level of the stone.
                # This avoids stair steps across the oblique hems and raised hands.
                visible = np.float32(H > 0)
                L = np.argmax(visible, axis=1)
                R = dx - 1 - np.argmax(visible[:, ::-1], axis=1)
                good = np.where(np.max(visible, axis=1) > 0)[0]
                pos = np.linspace(0, dy - 1, ny + 1)
                coords = []
                for row in (L, R):
                    profile = np.interp(np.arange(dy), good, row[good])
                    arr = cv.GaussianBlur(np.float32(profile), (1, 17), 2.62).ravel()
                    coords.append(np.interp(pos, np.arange(dy), arr))
                bounds = np.int32(
                    np.round(np.stack([coords[0], coords[1]], axis=1)[::-1])
                ).tolist()
                t0 = np.linspace(0, 1, nx + 1)
                uMap = coords[0][:, None] * (1 - t0) + coords[1][:, None] * t0
                yMap = np.repeat(pos[:, None], nx + 1, axis=1)
                A = cv.remap(
                    blur(H, 1.8), np.float32(uMap), np.float32(yMap), cv.INTER_LINEAR
                )
                A[[0, -1]] = 0.0
                A[:, [0, -1]] = 0.0
            else:
                A = cv.resize(H, (nx + 1, ny + 1), interpolation=cv.INTER_AREA)
            arr = np.uint8(np.clip(A[::-1], 0.0, 255.0))
            specs.append(
                {
                    "kind": typ,
                    "u": u,
                    "v": v,
                    "w": dx,
                    "h": dy,
                    "x": l,
                    "y": t,
                    "nx": nx,
                    "ny": ny,
                    "index": len(buf),
                }
            )
            if bounds:
                specs[-1]["edge"] = bounds
            buf.extend(arr.tobytes())
            u += dx + 12
        assert u - 4 <= 1658, (u, width)
        # End supports touch the ribs of a clustered pier if laid out as a
        # completely flat elevation. Return them along the local tangent. The
        # profiles themselves and the engraved contour coordinates are kept.
        for nr, spec in enumerate(specs[3:]):
            shift = {(3, 3): -0.064, (6, 3): -0.038, (7, 0): 0.038}.get((j, nr))
            if shift:
                spec["fit"] = shift
        batches.append(
            dict(w=w, h=h, scale=metres[i], fields=specs, **details(atlas, i, q))
        )
        cv.imwrite(str(tmp / f"row{j}.jpg"), q, [cv.IMWRITE_JPEG_QUALITY, 95])
    data = {"w": width, "h": slot * 7, "pages": batches}
    assert sum(len(b["fields"]) for b in batches) == 47
    (OUTPUT / "profiles.bin").write_bytes(buf)
    (OUTPUT / "register.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
    cv.imwrite(str(OUTPUT / "marbles.webp"), atlas, [cv.IMWRITE_WEBP_QUALITY, 92])
    cv.imwrite(
        str(tmp / "fragments.jpg"),
        cv.resize(atlas, None, fx=0.5, fy=0.5, interpolation=cv.INTER_AREA),
    )
    print(
        len(buf),
        "heights",
        sum(len(x["fields"]) for x in batches),
        "sections",
        atlas.shape,
    )
    return data


if __name__ == "__main__":
    cv.setNumThreads(3)
    make(Path(sys.argv[1]))
