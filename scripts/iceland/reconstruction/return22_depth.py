"""Re-estimate the recessed upper course in the original local sill axes."""

import numpy as np, base64, zlib
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
from pathlib import Path
import os
from return22_match import PAIRS


def read_pair(pair):
    folder = Path(os.getenv("RETURN_DIR", "work/return22"))
    return np.load(folder / f"s-{pair[0]}-{pair[1]}.npy")


def chart(q):
    T = np.load("work/cataract/metric.npz")["similarity"]
    inv = np.linalg.inv(np.vstack([T, np.array([0, 0, 0, 1])]))[:3]
    e, n, h = (q[:, :3] @ inv[:, :3].T + inv[:, 3]).T
    return np.column_stack(
        [0.57 * (e - 61) + 0.82164469 * (n - 18), 0.82164469 * (e - 61) - 0.57 * (n - 18), h]
    )


# Near-vertical face in local station coordinates. The sparse profile
# controls only the support envelope between reliable pairs of views.
# fmt: off
Y=[7.36,7.58,7.76,7.91,8.,8.13,8.31,8.54,8.76,9.,9.24,9.49]
F=[
[-5.4,8.9,.73,.72,.73,.69,.54,.49,.46,.12,-.08,-.36,-1.2,-3.18],
[-5.,9.13,.92,.91,.84,.77,.69,.58,.47,.21,.04,-.11,-1.82,-3.15],
[-4.57,9.11,1.,1.,.94,.85,.8,.74,.54,.36,.06,-.09,-1.87,-2.74],
[-4.25,9.06,.75,.82,.79,.65,.54,.58,.49,.31,.0,-.3,-1.91,-2.38],
[-4.,9.06,.74,.59,.44,.18,.19,.3,.34,.11,-.1,-.36,-1.87,-2.24],
[-3.75,9.00,.57,.49,.25,.12,.067,.01,.02,-.11,-.38,-.87,-1.9,-2.33],
[-3.5,8.94,.3,.22,.18,.11,.12,-.51,-.61,-.61,-.93,-2.11,-2.12,-2.5],
[-3.25,8.87,.42,.31,.255,.13,.06,-.91,-1.48,-1.85,-2.11,-2.11,-2.3,-2.6],
[-3.,8.72,.51,.38,.407,.29,-.07,-1.02,-1.36,-2.02,-2.36,-2.79,-2.81,-2.8],
[-2.75,8.83,.64,.51,.51,.44,-1.11,-1.33,-1.91,-2.51,-2.88,-2.92,-3.,-3.05],
[-2.56,8.91,.72,.67,.67,.59,-1.4,-1.47,-1.89,-2.03,-2.01,-1.97,-2.1,-3.1],
[-2.39,9.14,.77,.7,.69,.54,-1.39,-1.45,-1.76,-1.92,-1.85,-1.81,-1.99,-3.12],
[-2.25,9.24,.77,.71,.68,-.44,-1.19,-1.32,-1.56,-1.79,-1.74,-1.73,-1.77,-2.49],
[-2.,9.27,.81,.72,-.17,-1.,-1.04,-1.24,-1.5,-1.62,-1.62,-1.61,-1.69,-2.41],
[-1.75,9.24,.42,.08,-.44,-.92,-.97,-1.33,-1.41,-1.62,-1.61,-1.6,-1.62,-2.06],
[-1.61,9.14,.34,.01,-.56,-.91,-.87,-1.07,-1.31,-1.32,-1.35,-1.35,-1.58,-2.14],
[-1.5,9.22,.22,-.09,-.83,-.84,-.79,-.81,-1.13,-1.22,-1.22,-1.21,-1.51,-2.14],
[-1.25,9.24,.31,-.39,-.8,-.8,-.81,-.81,-.8,-.87,-.91,-1.01,-1.31,-2.08],
[-1.,9.22,.21,-.53,-.67,-.66,-.61,-.58,-.59,-.68,-.7,-.81,-1.21,-2.05],
[-.75,9.1,.13,-.54,-.62,-.62,-.61,-.58,-.61,-.71,-.71,-.81,-1.01,-2.16],
[-.5,9.07,-.37,-.5,-.51,-.31,-.52,-.68,-.7,-.79,-.84,-.99,-1.24,-2.16],
[-.39,8.56,-.32,-.42,-.32,-.23,-.24,-.38,-.61,-.64,-.69,-.79,-1.18,-2.12],
[-.25,8.48,-.27,-.19,-.19,-.21,-.2,-.22,-.39,-.51,-.75,-.82,-1.23,-2.13],
[.16,8.29,-.1,-.1,-.1,-.1,-.1,-.13,-.21,-.31,-.47,-.64,-1.3,-2.13]]
F=np.array(F)
# fmt: on
def smooth(a, b, x):
    f = np.clip((x - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)


def profile(s, z):
    def weights(x, k):
        i = np.clip(np.searchsorted(k, x) - 1, 0, len(k) - 2)
        return i, np.clip((x - k[i]) / (k[i + 1] - k[i]), 0, 1)

    i, u = weights(s, F[:, 0])
    j, v = weights(z, np.array(Y))

    def along(k):
        return (1 - u) * F[i, 2 + k] + u * F[i + 1, 2 + k]

    return (1 - v) * along(j) + v * along(j + 1)


def samples(pair, pos, guide):
    p = read_pair(pair)
    s, d, h = chart(p).T
    keep = (h > 7.1) & (s > -5.6) & (s < 0.42)
    s, d, h = (a[keep] for a in (s, d, h))
    tree = cKDTree(np.column_stack([s, h]))
    idx = tree.query_ball_point(pos, 0.068)
    out = np.full(len(pos), np.nan)
    for k, v in enumerate(idx):
        if len(v) < 4:
            continue
        a = d[v]
        a = a[np.abs(a - guide[k]) < 0.49]
        if len(a) > 3:
            out[k] = np.median(a)
    return out


def packed(x):
    return base64.b64encode(zlib.compress(x.tobytes(), 9)).decode()


def unpacked(s, dt):
    return np.frombuffer(zlib.decompress(base64.b64decode(s)), dt)


def solve(data):
    n, r = data["columns"], data["rows"]
    top = unpacked(data["top"], "<i2") * 0.001
    x = data["start"] + np.arange(n) * data["pitch"]
    z = data["height"]
    old = unpacked(data["depth"], "i1").reshape(r, n) * data["thickness"]
    blend = smooth(-5.4, -4.92, x) * smooth(0.16, -0.24, x)
    t = top + blend * (np.interp(x, F[:, 0], F[:, 1]) - top)
    t += 0.021 * blend * (np.sin(6.71 * x) + 0.48 * np.sin(34.7 * x))
    t = np.round(t, 3)
    S, H = np.broadcast_arrays(
        x, t[None, :] * (1 - np.linspace(0, 1, r)[:, None]) + np.linspace(0, 1, r)[:, None] * z
    )
    candidate = (H > 7.24) & (blend > 0)
    s, h = S[candidate], H[candidate]
    pos = np.column_stack([s, h])
    guide = profile(s, h)
    a = np.stack([samples(p, pos, guide) for p in PAIRS[:5]])
    count = np.isfinite(a).sum(axis=0)
    a = np.ma.masked_invalid(a)
    med = np.ma.median(a, axis=0).filled(0)
    mad = np.ma.median(np.abs(a - med), axis=0).filled(1.0)
    trust = smooth(0.29, 0.021, mad) * np.minimum(0.992, 0.67 + 0.115 * count) * (count >= 2)
    v = guide + (med - guide) * trust
    v += (1 - trust) * (0.012 * np.sin(16.1 * s - 5.7 * h) + 0.016 * np.sin(22 * h + 7.61 * s))
    ph = map_coordinates(
        old,
        [(top - H) / (top - z) * (r - 1), np.broadcast_to(np.arange(n), H.shape)],
        order=1,
        mode="nearest",
    )
    mask = blend * smooth(7.24, 7.62, H)
    ref = ph.copy()
    ref[candidate] = v
    ref = 0.73 * ref + 0.27 * gaussian_filter(ref, 0.72)
    value = ph + mask * (ref - ph)
    size = int(np.sum(candidate))
    multi = int(np.sum(count >= 2))
    report = dict(
        cells=size,
        accepted=multi,
        diffuse=int((trust > 0.24).sum()),
        pairs=[int(n) for n in np.bincount(count, minlength=6)],
    )
    out = {
        **data,
        "top": packed(np.rint(t * 1000).astype("<i2")),
        "bytes": 2,
        "thickness": 0.007,
        "depth": packed(np.rint(value / 0.007).astype("<i2")),
    }
    relief = unpacked(out.pop("depth"), "<i2").reshape(r, -1)
    encoded = np.diff(relief, axis=0, prepend=0).astype("<i2")
    assert np.array_equal(np.cumsum(encoded, axis=0), relief)
    out["delta"] = packed(encoded)
    return out, report, np.column_stack([pos, v, guide, count, mad, trust]).astype("f")


# Independent envelope on the narrow exposed return, in ENU metres.
points = np.load("work/basin15/support.npz")
pairs = ["83-84", "83-106", "83-114", "84-114", "106-114"]
p = [points[k][:, :4] for k in pairs]
p = [
    a[(a[:, 3] > 0.09) & (a[:, 1] > 13.57) & (a[:, 1] < 16.92) & (a[:, 0] > 58.27) & (a[:, 0] < 62.48)]
    for a in p
]
Z = [2.24, 4.2, 5.3, 6.4, 7.1, 7.63, 8.1, 8.48, 8.75, 9.24]
base = np.array(
    [
        [61.34, 61.89, 61.76],
        [61.7, 61.85, 61.89],
        [61.43, 61.48, 61.91],
        [61.45, 61.64, 62.13],
        [61.22, 61.55, 62.18],
        [61.08, 60.97, 61.96],
        [60.76, 60.8, 60.51],
        [60.19, 60.54, 60.16],
        [59.97, 60.39, 59.96],
        [59.03, 59.7, 58.7],
    ]
)


def station(t, z):
    return np.interp(t, [14.25, 15.25, 16.0], [np.interp(z, Z, col) for col in base.T])


def cell(n, z):
    guess = station(n, z)
    values = []
    for a in p:
        q = a[(np.abs(a[:, 1] - n) < 0.132) & (np.abs(a[:, 2] - z) < 0.13) & (np.abs(a[:, 0] - guess) < 0.64)]
        if len(q) > 8:
            values.append(float(np.median(q[:, 0])))
    if len(values) < 2:
        return [guess, len(values), None]
    med = float(np.median(values))
    mad = float(np.median(np.abs(np.array(values) - med)))
    return [
        guess
        + (med - guess)
        * np.clip(0.28 + len(values) * 0.163, 0.4, 0.98)
        * np.clip(1.12 - 1.48 * mad, 0.28, 1),
        len(values),
        mad,
    ]


def controls():
    h = np.arange(4.0, 9.01, 0.25)
    n = np.arange(14.0, 16.3, 0.25)
    A = np.array([[cell(y, z) for y in n] for z in h], dtype="f")
    x = np.round((A[:, :, 0] - 61) * 100).astype(int)
    out = dict(
        base=61, north=n.tolist(), z=h.tolist(), east_cm=x.tolist(), pairs=A[:, :, 1].astype(int).tolist()
    )
    return out
