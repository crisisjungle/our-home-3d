"""Use the summer HSRD-100 atlas and metre-scale geometry already in the release.

The ankle and pelvis rest on the same timber landing. Each knee is the
upper intersection of two spheres with radii measured on this scan.
A few of the existing upright poses are also retargeted to the bench.
"""

from pathlib import Path
import sys, struct, zlib
import numpy as np
import cv2 as cv

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from visitors import DEST, encode, cluster, rotate, unit
from seated import SEAT, make
from types import SimpleNamespace
from functools import partial
from river_arms import detach, hinge, support


def summer():
    raw = zlib.decompress((DEST / "summer.bin").read_bytes())
    offset = 0

    def field(dtype, n):
        nonlocal offset
        v = np.frombuffer(raw, dtype, n, offset)
        offset += int((v.nbytes + 3) // 4 * 4)
        return v

    for _ in range(field("<u4", 1)[0]):
        who = int(field("<u4", 1)[0])
        field("f4", 3)
        field("f2", 8 * 16 * 80)
        for far in (False, True):
            n, count = field("<u4", 2)
            points = field("<i2", 3 * n).reshape(-1, 3) / 12000
            field("i1", 3 * n)
            tex = field("u1" if far else "<u2", (3 if far else 2) * n).reshape(n, -1)
            field("u1", 8 * n)
            faces = field("<u2", count).reshape(-1, 3)
            if not far:
                yield who, points, tex / 65535, faces
    assert offset == len(raw)


def landing(who, groups):
    lean, reach, pitch, step = {
        137: (-0.117, 0.49, -0.272, 0.084),
        167: (-0.086, 0.512, -0.424, 0.104),
        175: (-0.231, 0.558, -0.641, -0.057),
        174: (-0.084, 0.534, -0.352, 0.088),
        178: (-0.164, 0.512, -0.278, -0.072),
        127: (-0.102, 0.573, -0.226, 0.059),
        148: (-0.132, 0.555, -0.216, 0.143),
        112: (-0.105, 0.524, -0.341, -0.084),
    }[who]

    def ankle(i, l, d):
        foot = l["foot"]
        s = l["side"]
        r = rotate([0, 1, 0], s * 0.106) @ rotate([1, 0, 0], pitch + (i * 0.116 - 0.058)) @ l["frame"].T
        height = SEAT + 0.001 - ((l["sole"] - foot) @ r[1]).min()
        f = np.r_[s * 0.117, height, reach + step * i]
        v = unit(f - d)
        distance = np.linalg.norm(f - d)
        a = (l["upper"] ** 2 - l["lower"] ** 2 + distance**2) / (2 * distance)
        perp = np.r_[s * (0.08 + 0.014 * (who % 3)), 1.0, 0.0]
        leg = unit(perp - v * (v @ perp))
        k = d + v * a + leg * np.sqrt(l["upper"] ** 2 - a * a)
        assert abs(np.linalg.norm(k - f) - l["lower"]) < 0.00001
        return k, f, r

    return SimpleNamespace(
        lean=lean,
        ankle=ankle,
        drop={148: 0.068, 137: 0.083, 178: 0.077}.get(who, 0.074),
        hinge=hinge,
        support=partial(support, who, groups),
    )


def pack(who, v, uv, faces, color, on_wood):
    p, first, vi = np.unique(v, axis=0, return_index=True, return_inverse=True)
    vi = vi.ravel()
    groups = []
    if on_wood:
        p, vi, uv, faces, groups = detach(who, p, vi, uv, faces)
    t = vi[faces]
    pose = landing(who, groups) if on_wood else None
    q, n, j, w, keys = make(p, t, who, pose)
    slot = (2000 if on_wood else 1000) + who
    # Anchor the animation and its projected shadow on the actual platform.
    if on_wood:
        q[:, 1] -= SEAT
        keys[:, :, :3, 3] += SEAT * keys[:, :, :3, 1]
        keys[:, :, 1, 3] -= SEAT
    buf = bytearray(struct.pack("<Ifff", slot, 0.0, q[:, 1].max(), 0.0))
    buf.extend(np.float16(keys.transpose(0, 1, 3, 2)).tobytes())
    buf.extend(encode(q[vi], n[vi], faces, uv, j[vi], w[vi], False))
    first = np.unique(vi, return_index=True)[1]
    pix = np.int32(uv[first] * [color.shape[1], color.shape[0]])
    colors = color[pix[:, 1], pix[:, 0], ::-1] / 255.0
    b, nn, tri, d, original = cluster(q, n, t, colors)
    buf.extend(encode(b, nn, tri, d, j[original], w[original], True))
    x, y, z = q.T
    contact = (abs(y - (0 if on_wood else SEAT)) < 0.004) & (abs(x) < 0.202) & (z < 0.186)
    feet = (abs(y) < 0.009) & (z > 0.235)
    print(slot, "hip", sum(contact), "shoes", sum(feet), "extent", q.min(0).round(3), q.max(0).round(3))
    assert contact.sum() >= 8 and feet.sum() > 3, (who, contact.sum(), feet.sum())
    return buf


def run(path, wood, bench):
    color = cv.imread(str(DEST / "summer.webp"))
    data = bytearray()
    for who, v, uv, faces in summer():
        for group in [wood, bench]:
            if who in group:
                data.extend(pack(who, v, uv, faces, color, group is wood))
    total = len(bench) + len(wood)
    path.write_bytes(zlib.compress(struct.pack("<I", total) + data, 8))


if __name__ == "__main__":
    run(Path(sys.argv[1]) / "river.bin", [137, 148, 178], [118, 127, 174, 167])
