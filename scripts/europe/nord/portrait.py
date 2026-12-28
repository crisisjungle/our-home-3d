"""Camera reprojection and reproducible archival material bake for the bust of Filippo.
Coordinates normal to the memorial increase towards the nave. The frame used for
the cut-outs is 320 pixels per metre at 28 cm out from the wall."""

from pathlib import Path
import hashlib, json, argparse
import cv2 as cv
import numpy as np
from archbishop import center, fit, errors, unpack
from archinto import here, render, rms
from projection import web, grade, crossfade

names = ["fil9.jpg"]


def survey(v):
    p, views = unpack(v)
    doc = dict(origin=[78.4, 0.0, center], measures=vars(p), views={})
    for i, pose in enumerate(views):
        cam = pose.copy()
        keys, diff, s = errors(p, cam, i)
        no_radial = cam.copy()
        no_radial[9] = 0
        _, pinhole, _ = errors(p, no_radial, i)

        def global_view(c):
            q = c.copy()
            q[0], q[2] = 78.4 + c[2], center - c[0]
            q[3] = c[3] + np.pi * 1.5
            q[6:9] *= 2.0
            return q.tolist()

        doc["views"][names[i]] = dict(
            camera=global_view(cam),
            pinhole=global_view(no_radial),
            altar=dict(count=len(keys), rms=rms(diff) * 2, threeRms=rms(pinhole) * 2),
        )
    return doc


class Plates:
    def __init__(self, folder, v):
        p, views = unpack(v)
        self.p = p
        self.views = views.copy()
        self.views[:, 3] += np.pi
        self.images = [cv.imread(str(folder / n)) for n in names[: len(views)]]
        for img in self.images:
            assert img.shape[:2] == (2048, 1536)

    def read(self, i, U, V, D):
        X, Y, d = np.broadcast_arrays(U, V, D)
        pos = np.c_[X.ravel(), Y.ravel(), d.ravel()]
        pts = (render(pos, self.views[i]) * 2).reshape(*X.shape, 2).astype("f")
        ref = cv.remap(self.images[i], pts, None, cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)
        m = np.minimum.reduce([pts[:, :, 0], pts[:, :, 1], 1535 - pts[:, :, 0], 2047 - pts[:, :, 1]])
        raw = grade(ref, 2, [[197, 221, 227], [174, 201, 218]][i], 217, 0.773)
        return raw, m

    def plane(self, i, x, X, y, Y, d, w, h):
        fy, fx = np.indices((h, w))
        U = (fx + 0.5) / w * (X - x) + x
        V = Y - (fy + 0.5) / h * (Y - y)
        D = d(U, V) if callable(d) else d
        return self.read(i, U, V, D)

    def guide(self, i):
        return self.plane(i, -1.4, 1.4, 0.0, 4.8, 0.28, 896, 1536)


def bake(field):
    # The oil atlas has only registered faces. A separate physical relief and
    # an unpainted lining stand behind each of the sculptures.
    atlas = np.zeros((1744, 1552, 3), np.uint8)
    taken = np.zeros(atlas.shape[:2], bool)
    index = {}

    def put(key, q, x, y):
        h, w = q.shape[:2]
        assert x + w + 4 < 1552 and y + h + 4 < 1744 and x > 4 and y > 4
        target = taken[y - 4 : y + h + 4, x - 4 : x + w + 4]
        assert not target.any()
        target[:] = True
        atlas[y - 4 : y + h + 4, x - 4 : x + w + 4] = np.pad(
            np.uint8(q.clip(0, 255)), ((4, 4), (4, 4), (0, 0)), mode="edge"
        )
        index[key] = [round(i, 9) for i in [x / 1552, 1 - (y + h) / 1744, w / 1552, h / 1744]]

    # Projection on the tangent plane at d=.28 m, sampled 1.5x as densely as
    # the tracing grid. Empty areas are never used by the visible surfaces.
    raw, m = field.plane(0, -1.30, 1.30, 1.30, 4.65, 0.28, 1248, 1608)
    q = raw.copy()
    q[m < 0] = 0

    def replace(a, pts, tint=None):
        mask = np.zeros(a.shape[:2], np.uint8)
        cv.fillPoly(mask, [np.int32(pts)], 255)
        if tint is None:
            # A short horizontal interpolation of neighbouring marble in
            # the portions of the robes obscured by the candle cups.
            b = a.copy()
            for j, line in enumerate(mask):
                if line.any():
                    ix = np.flatnonzero(line)
                    lo, hi = ix.min(), ix.max() + 1
                    left = a[j, max(lo - 5, 0) : lo].mean(axis=0)
                    right = a[j, hi : min(hi + 5, len(line))].mean(axis=0) if hi < len(line) else left
                    b[j, lo:hi] = np.linspace(left, right, hi - lo)
        else:
            b = tint
        a[:] = crossfade(a, b, cv.GaussianBlur(mask.astype("f"), (0, 0), 1.1) / 255.0)

    def erase(pts):
        replace(q, (np.asarray(pts) - [32, 48]) * 1.5)

    erase(
        [
            (271, 962),
            (296, 956),
            (305, 1024),
            (304, 1044),
            (324, 1068),
            (296, 1087),
            (280, 1108),
            (246, 1104),
            (259, 1051),
            (278, 1036),
        ]
    )
    erase(
        [
            (592, 947),
            (621, 950),
            (629, 1029),
            (651, 1041),
            (636, 1060),
            (617, 1073),
            (619, 1099),
            (579, 1103),
            (568, 1083),
            (582, 1064),
            (569, 1036),
            (604, 1024),
        ]
    )
    # Outside the hand-traced silhouettes the retouched atlas is empty.
    y, x = np.indices(q.shape[:2])
    x = x / 1.5 + 32
    y = y / 1.5 + 48
    q[(y < 261) | (x < 164) | (x > 726) | ((y > 742) & (x >= 326) & (x <= 553))] = 0
    # Use the unpainted stone on either side of the face to continue
    # the inside of the niche. The carved head has its own surface.
    lining, _ = field.plane(0, -0.79, 0.79, 2.925, 3.831, 0.28, 502, 288)
    j, i = np.indices(lining.shape[:2])
    loft = np.array(
        [
            (179, 40),
            (199, 11),
            (260, 7),
            (292, 22),
            (310, 104),
            (363, 140),
            (415, 226),
            (422, 287),
            (68, 287),
            (84, 193),
            (123, 127),
            (162, 83),
        ]
    )
    replace(lining, loft)
    lining = cv.GaussianBlur(lining, (0, 0), 2.6)
    q[8:296, 20:522] = lining
    index["lining"] = [28 / 1552, 1 - 304 / 1744, 502 / 1552, 288 / 1744]
    put("carving", q, 8, 8)
    p = field.p
    # The inscription is an image. Never typeset the letters obscured by
    # the candelabrum, even when the archivist recorded the text.
    q, m = field.plane(0, -0.3, 0.3, p.plaqueB, p.plaqueH, 0.271, 384, 672)
    y, x = np.indices(q.shape[:2])
    bg = 158 + np.zeros_like(q)
    bg += np.array([13, 5, 6])
    bg -= np.maximum(0, y - 492)[..., None] * 0.08
    bg += (1 - np.abs(x / 193 - 1))[..., None] * 20
    bg -= np.maximum(0, x - 329)[..., None] * 0.47
    replace(
        q,
        [
            (253, 289),
            (343, 286),
            (346, 351),
            (383, 348),
            (383, 671),
            (163, 671),
            (184, 546),
            (233, 518),
            (236, 478),
            (174, 432),
            (172, 404),
            (210, 380),
            (192, 350),
            (252, 345),
        ],
        bg,
    )
    replace(
        q,
        [
            (73, 408),
            (125, 410),
            (128, 561),
            (180, 587),
            (123, 671),
            (23, 671),
            (46, 622),
            (20, 584),
            (72, 554),
        ],
        bg,
    )
    replace(q, [(0, 568), (383, 550), (383, 671), (0, 671)], bg)
    replace(
        q,
        [
            (276, 286),
            (345, 282),
            (362, 405),
            (220, 479),
            (196, 443),
            (168, 419),
            (170, 398),
            (193, 387),
            (197, 347),
            (253, 342),
        ],
        bg,
    )
    # Do not leave the outline of a candle on the lettered marble.
    blend = np.minimum(1.0, np.maximum(0.0, (y - 507) / 68.0))
    blend = np.maximum(
        blend,
        np.maximum(0.0, np.minimum(1.0, (x - 155) * 0.025))
        * np.maximum(0.0, np.minimum(1.0, (y - 361) / 49.0)),
    )
    q = crossfade(q, bg, blend)
    put("epitaph", cv.resize(q, (265, 464), interpolation=cv.INTER_AREA), 1273, 9)
    # The central strips of each shaft have recognisably different veins.
    # Side and rear faces, never recorded, remain plain warm marble.
    for name, (l, r) in zip(["shaftL", "shaftR"], [(102, 156), (735, 796)]):
        strip = raw[int(329 * 1.5) : int(994 * 1.5), int((l - 32) * 1.5) : int((r - 32) * 1.5)]
        put(name, cv.resize(strip, (118, 964)), 1276 if name == "shaftL" else 1412, 488)
    put("frieze", raw[119:188, 121:1117], 8, 1635)
    # The three channels in this atlas are B,G,R. Preserve warm highlights.
    atlas = np.uint8(np.clip(atlas * np.array([0.933, 1.037, 1.081]), 0, 255))
    return atlas, index


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("root", type=Path, help="root containing the local milan/nord directory")
    folder = cli.parse_args().root / "milan/nord"
    src = json.loads((here / "sources.json").read_text())
    for n in names:
        assert hashlib.sha256((folder / n).read_bytes()).hexdigest() == src[n]["sha256"]
    v = fit()
    doc = survey(v)
    for n, t in doc["views"].items():
        print(n, t["altar"])
    a, atlas = bake(Plates(folder, v))
    assert cv.imwrite(str(web / "filippo.webp"), a, [cv.IMWRITE_WEBP_QUALITY, 89])
    p, views = unpack(v)
    brief = dict(
        centre=round(center, 7),
        sizes={k: round(x, 6) for k, x in vars(p).items() if k not in ["stem", "lamp", "candle"]},
        eye=views[0, :3].round(7).tolist(),
        atlas=atlas,
    )
    (web / "filippo.json").write_text(json.dumps(brief, indent=2) + "\n")
    (here / "memorial.json").write_text(json.dumps(doc, indent=2) + "\n")


if __name__ == "__main__":
    run()
