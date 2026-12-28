"""Compare the nearest dry edge against fixed 1280 by 720 observations."""

import base64
import zlib
from pathlib import Path

import numpy as np

from profile28 import E, N, e0, e1, n0, n1, step
from stereo28 import back
from world28 import HERE, G, centre, read, save


def trace(P, obs, h):
    C = centre(P)
    near = np.arange(3.0, 157.0, 0.28).astype("f")
    ray = back(P, obs)
    dv = np.linalg.inv(P[:, :3])[:, 1]

    def probe(offset):
        d = ray[:, None, :] + offset[..., None] * dv
        e, n, z = [
            np.float32(C[j]) + near * np.float32(d[:, :, j : j + 1]) for j in range(3)
        ]
        hit = (e >= e0) & (e <= e1) & (n <= n0) & (n >= n1) & (z >= 0) & (z < 10.0)
        top = np.zeros(e.shape, bool)
        top[hit] = G._at((step, e0, n0, e1, n1, h), e[hit], n[hit]) >= z[hit]
        return top.any(axis=-1)

    low = np.full(len(obs), -175.0)
    high = np.minimum(720 - obs[:, 1], 236.0).astype(float)
    # Search every 2 px first. The far tip, wet gap and near bar can
    # give multiple crossings on one line; do not bisect through a gap.
    stepY = np.arange(-164, 238, 2)
    whole = probe(np.minimum(stepY[None, :], high[:, None]))
    available = whole.any(axis=1)
    high = np.where(available, np.minimum(high, stepY[whole.argmax(axis=1)]), high)
    low = high - 2.01
    for i in range(6):
        t = (low + high) * 0.5
        ok = probe(t[:, None])[:, 0]
        low = np.where(ok, low, t)
        high = np.where(ok, t, high)
    return high.round(2)


def main(folder):
    d = read(Path(folder) / "foreshore.json")
    parent = G.height(E, N)
    z = parent + d["unit"] * np.frombuffer(
        zlib.decompress(base64.b64decode(d["offsets"])), "i1"
    ).reshape(E.shape)
    poses = read(HERE / "observed.json")
    rows = {}
    values = []
    for k in [
        "real170",
        "real172",
        "real173",
        "real175",
        "real176",
        "real177",
        "pano177",
        "near178",
    ]:
        P = np.array(poses[k]["P"])
        u = np.asarray(poses[k]["uv"])
        a, b = [trace(P, u, img) for img in [parent, z]]
        print(
            k,
            len(u),
            "abs px",
            round(np.median(abs(a)), 1),
            round(np.median(abs(b)), 1),
            "dy",
            np.round(b).astype(int),
        )
        rows[k] = np.column_stack((u, a, b)).tolist()
        values.append((a, b))
    for label, i in [
        ("fit", slice(2)),
        ("extra", slice(3, None)),
        ("all", slice(None)),
    ]:
        q = np.hstack(values[i])
        o = np.round(np.percentile(abs(q), [25, 50, 75, 90], axis=1), 1)
        print(label, q.shape[1], o.tolist(), float((abs(q[1]) < abs(q[0])).mean()))
    save(Path(folder) / "shoreline.json", rows)
