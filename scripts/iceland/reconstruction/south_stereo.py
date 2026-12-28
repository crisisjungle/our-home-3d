"""Stereo constraints on the southern basalt from the same-day CC0
sequence. A first sweep uses the mesh as a depth prior only. A second
sweep interchanges the cameras. The accepted intersections have to agree in
world space. The 24 and 27 mm exposures of the falls were taken a few cm
apart, so they never form a stereo pair. The 31 mm exposure is withheld.
"""

import base64
import json
import sys
import zlib
from pathlib import Path

import cv2
import numpy as np
from cliffnorth import box, normal, ramp, sample
from depth import backproject, centre, depth
from geo import Ground

OUT = Path("work/cross11")
PAIR = [(99, 82), (82, 81), (100, 82), (100, 81), (99, 81)]


def view(k, G):
    c = json.load(open(OUT / "raw.json"))[str(k)]
    width = {82: 2750, 99: 6016, 100: 5938, 81: 4820, 98: 4900}[k]
    src = cv2.imread(c["file"])
    scale = width / src.shape[1]
    M = np.diag([scale, scale, 1.0]) @ c["P"]
    T = G[20::10, 30::7]
    xy = T @ M[:, :3].T + M[:, 3]
    x, y = (xy[:, :, :2] / xy[:, :, 2:]).transpose(2, 0, 1)
    a = (
        (T[:, :, 2] > 18.0)
        & (T[:, :, 1] > 418.0)
        & (T[:, :, 1] < 1651.0)
        & (T[:, :, 0] > 10.0)
        & (T[:, :, 0] < 592.0)
    )
    t = max(0, int(y[a].min()) - 59)
    l = max(0, int(x[a].min()) - 59)
    b = int(y[a].max()) + 60
    r = int(x[a].max()) + 60
    M[:2] -= M[2] * np.array([[l], [t]])
    C = cv2.resize(src, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)[t:b, l:r]
    Z = depth(G, M, *C.shape[1::-1])
    X = backproject(M, Z).astype("f")
    X[Z > 5000] = 0
    U = normal(C.astype("f"))
    return M, Z, X, U


def range_search(A, B, k, j, *, summit_window=0):

    M, Z, X, I = A
    N, D, _, J = B
    valid = (
        (Z < 3900)
        & (X[:, :, 2] > 22.0)
        & (X[:, :, 1] < 1582.0)
        & (X[:, :, 1] > 412.0)
        & (X[:, :, 2] < 454.0)
        & (X[:, :, 0] > -4.0)
        & (X[:, :, 0] < 606.0)
    )
    valid &= cv2.distanceTransform((Z < 3800).astype("u1"), cv2.DIST_L2, 3) > 12.0
    if summit_window:
        valid &= (X[:, :, 2] > 152.) & (X[:, :, 1] > 821.)
    base = (X @ N[:, :3].T + N[:, 3]).astype("f")
    ray = (X - centre(M).astype("f")) / Z[:, :, None]
    V = (ray @ N[:, :3].T).astype("f")
    base[~valid] = [0.1, 0.1, 1.0]
    distance = sample(D, base, 0.0)
    valid &= np.abs(distance - base[:, :, 2]) < 9.5
    valid &= sample(cv2.distanceTransform((D < 3800).astype("u1"), cv2.DIST_L2, 3), base, 0.0) > 11.0
    base[~valid] = [0.1, 0.1, 1.0]
    V[~valid] = 0
    # Choose a depth search pitch for the physical baseline. Very steep
    # ground can have several metres of elevation error but a reliable
    # oblique intersection, which is why we sweep ray distance.
    delta = 0.29 if 81 not in (k, j) else 0.19 if 82 in (k, j) else 0.17
    if summit_window:
        # Oblique views from above vary by an order of magnitude in
        # projected parallax from one ledge to the next. Limit each step
        # to a fraction of a source pixel where the baseline is strong.
        uv = base[:, :, :2] / base[:, :, 2:]
        speed = np.linalg.norm(V[:, :, :2] - uv * V[:, :, 2:], axis=2) / base[:, :, 2]
        delta = np.clip(.48 / np.maximum(speed, .01), .105, .338)
        delta = cv2.GaussianBlur(delta, (0, 0), 2.4)
    offsets = np.arange(-42, 43, dtype="f")

    win = 23 if k != 82 else 29
    if j == 81 or k == 81:
        win -= 2
    if summit_window:
        win = summit_window
    m = box(I, win)
    std = np.sqrt(np.maximum(0.002, box(I**2, win) - m * m) + 0.016)
    Vmask = box(valid.astype("f"), win)
    valid &= (Vmask > 0.927) & (std > 0.26)
    # Store only the useful interior. The relative score is always within
    # [-1,1]. A byte per candidate keeps peak working memory bounded.
    count = int(valid.sum())
    stack = np.empty((len(offsets), count), np.uint8)
    for r, t in enumerate(offsets):
        step = (delta * t)[:, :, None] if summit_window else delta * t
        a = sample(J, base + V * step, 0.0)
        mu = box(a, win)
        sc = (box(I * a, win) - mu * m) / (std * np.sqrt(np.maximum(0.002, box(a * a, win) - mu * mu) + 0.016))
        stack[r] = np.rint(np.clip(sc[valid], 0.0, 1.0) * 255.0).astype("u1")
    # Patch interpolation and the runner-up ambiguity test.
    best = np.argmax(stack, 0)
    ids = np.clip(best, 1, len(offsets) - 2)
    index = np.arange(len(ids))
    lo, w, hi = [np.float32(stack[ids + i, index]) / 255.0 for i in (-1, 0, 1)]
    if summit_window:
        delta = delta[valid]
    displacement = delta * offsets[ids] + delta * np.clip(
        0.5 * (hi - lo) / np.maximum(2 * w - lo - hi, 1.0e-4), -0.5, 0.5
    )
    for r in range(-8, 9):
        stack[np.clip(best + r, 0, len(offsets) - 1), index] = 0
    gap = w - stack.max(0) * (1.0 / 255.0)
    del stack
    d = np.zeros(I.shape, "f")
    d[valid] = displacement
    stability = np.abs(cv2.medianBlur(d, 5)[valid] - displacement)
    conf = (
        ramp(0.5, 0.885, w)
        * ramp(0.014, 0.19, gap)
        * ramp(delta * 2.5, delta * 0.26, stability)
        * (best == ids)
    )
    conf = np.float32(conf)
    print(
        k,
        j,
        "samples",
        count,
        "conf",
        int((conf > 0.14).sum()),
        "D",
        np.round(np.percentile(displacement[conf > 0.14], [10, 50, 90]), 3) if (conf > .14).any() else [],
        "ncc",
        np.round(np.percentile(w[conf > 0.14], [10, 50, 90]), 2) if (conf > .14).any() else [],
        flush=True,
    )
    f = np.zeros(I.shape + (4,), "f")
    f[:, :, :3] = X + ray * d[:, :, None]
    f[:, :, 3][valid] = conf
    return f


def match(k, j, g, G):
    A = view(k, G)
    B = view(j, G)
    L = range_search(A, B, k, j)
    R = range_search(B, A, j, k)
    reciprocal(L, R, B[0], g, k, j, OUT)


def reciprocal(L, R, N, g, k, j, out):
    sub = L[:, :, 3] > 0.075
    p = L[sub][:, :3]
    V = p @ N[:, :3].T + N[:, 3]
    near = np.concatenate(
        [sample(R, v.astype("f")[:, None, :], 0)[:, 0] for v in np.array_split(V, 1 + len(V) // 24000)]
    )
    err = np.linalg.norm(p - near[:, :3], axis=1)
    conf = np.sqrt(L[sub, 3] * near[:, 3]) * ramp(1.45, 0.21, err)
    use = conf > 0.122
    X = 0.5 * (p[use] + near[use, :3])
    dz = X[:, 2] - g.height(X[:, 0], X[:, 1])
    ok = np.abs(dz) < 13.0
    print(
        "agreement",
        k,
        j,
        len(X),
        "err",
        np.round(np.percentile(err[use], [10, 50, 90]), 2),
        "dz",
        np.round(np.percentile(dz, [10, 50, 90]), 2),
        flush=True,
    )
    np.savez_compressed(
        out / f"depth{k}-{j}.npz",
        points=X[ok],
        weight=np.float32(conf[use][ok]),
        delta=dz[ok],
        error=err[use][ok],
    )


BASE = OUT / "input.json"
E, N = 0.0, 1590.0
PITCH = 0.5
H, W = 2361, 1211


def distance(x, y):
    return (x - E) / PITCH, (N - y) / PITCH


def plane(ids):
    sumw = np.zeros((H, W), "f")
    first = np.zeros_like(sumw)
    second = np.zeros_like(sumw)
    for key in ids:
        d = np.load(OUT / f"depth{key}.npz")
        xyz = d["points"]
        delta = d["delta"].astype("f")
        u, v = distance(*xyz[:, :2].T)
        weight = d["weight"] * ramp(5.5, 2.65, np.abs(delta))
        weight *= ramp(1.0, 0.25, d["error"]) * ramp(22.0, 35.0, xyz[:, 2]) * ramp(435.0, 371.0, xyz[:, 2])
        a, b = np.int32(np.floor(u)), np.int32(np.floor(v))
        use = (a >= 0) & (b >= 0) & (a < W - 1) & (b < H - 1) & (weight > 0.008)
        a, b = a[use], b[use]
        x, y = u[use] - a, v[use] - b
        z = delta[use]
        for i, j, t in [(0, 0, (1 - x) * (1 - y)), (0, 1, (1 - x) * y), (1, 0, x * (1 - y)), (1, 1, x * y)]:
            idx = b + j, a + i
            w = t * weight[use]
            np.add.at(sumw, idx, w)
            np.add.at(first, idx, w * z)
            np.add.at(second, idx, w * z * z)
    # Robust local samples, taking subpixel offsets into account.
    denom = np.maximum(0.001, sumw)
    y = first / denom
    spread = np.sqrt(np.maximum(0.0, second / denom - y * y))
    conf = (1.0 - np.exp(-sumw * 1.62)) * ramp(1.15, 0.41, spread)
    w = blur(conf, 1.44)
    field = blur(y * conf, 1.44) / np.maximum(0.001, w)
    local = blur(conf, 0.69)
    fine = blur(y * conf, 0.69) / np.maximum(0.001, local)
    robust = field + 0.528 * local * np.clip(fine - field, -0.37, 0.37)
    return robust, ramp(0.013, 0.342, w)


def blur(x, s):
    return cv2.GaussianBlur(x, (0, 0), s, borderType=cv2.BORDER_CONSTANT)


def resample(data, x, y):
    u, v = distance(x, y)
    return cv2.remap(data, u.astype("f"), v.astype("f"), cv2.INTER_LINEAR)


def adjust():
    cv2.setNumThreads(4)
    data = [plane(ids) for ids in [("99-82", "100-82"), ("99-81", "100-81"), ("82-81",)]]
    P, C = [np.stack(v, axis=0) for v in zip(*data)]
    for a, b in [(0, 1), (0, 2), (1, 2)]:
        strong = (C[a] > 0.34) & (C[b] > 0.34)
        d = P[a] - P[b]
        print(
            "overlap",
            a,
            b,
            strong.sum(),
            "delta",
            np.percentile(d[strong], [10, 50, 90]).round(2),
            np.percentile(abs(d[strong]), [50, 90]).round(2),
            flush=True,
        )
    # Estimate the local component of registration error strong enough to
    # shift a whole slope. Preserve a fraction only on supported baselines.
    low = []
    for v, w in zip(P, C):
        low.append(blur(v * w, 21.0) / np.maximum(0.045, blur(w, 21.0)))
    level = np.clip(np.stack(low), -1.6, 1.6)
    field = P - 0.19 * level
    total = C.sum(0)
    avg = (field * C).sum(0) / np.maximum(0.001, total)
    second = np.maximum(0.0, (field**2 * C).sum(0) / np.maximum(0.001, total) - avg**2)
    reliable = ramp(0.87, 0.244, np.sqrt(second))
    support = ramp(0.13, 0.83, total) * (0.77 + 0.23 * ramp(0.7, 1.8, total)) * reliable
    tone = avg * support
    spread = blur(support, 1.18)
    stable = blur(tone, 1.18) / np.maximum(0.173, spread)
    delta = stable * spread + np.clip(tone - stable * support, -0.29, 0.29) * 0.47
    delta = blur(delta, 0.58).astype("f")
    fix = np.clip(delta, -2.65, 2.65)
    print(
        "support",
        int((total > 0).sum()),
        int((total > 1.08).sum()),
        int((support > 0.14).sum()),
        "dz",
        np.percentile(fix[support > 0.14], [1, 10, 50, 90, 99]).round(2),
        flush=True,
    )
    np.savez_compressed(OUT / "ridge.npz", delta=fix, support=support, wide=level.mean(0))
    return fix


def modify(data, delta, strength=1.0):
    result = [dict(r) for r in data]
    applied = None
    for tile in result:
        k = tile["kind"]
        if k not in ("escarpment", "crown", "foothills"):
            continue
        y, x = np.indices((tile["ny"], tile["nx"]), "f")
        border = np.minimum.reduce([x, y, tile["nx"] - 1 - x, tile["ny"] - 1 - y]) * tile["pitch"]
        e, n = x * tile["pitch"] + tile["e"], tile["n"] - y * tile["pitch"]
        change = resample(delta, e, n) * strength
        if k != "escarpment":
            # The two fine meshes already inherit the adjusted metre mesh.
            # Subtract its contribution at exactly the triangulation in JS.
            if applied is not None:
                use = (e >= applied[1]) & (n <= applied[2]) & (e <= applied[3]) & (n >= applied[4])
                change[use] -= Ground._at(applied, e[use], n[use])
        change *= ramp(0.0, 8.4, border)
        old = np.frombuffer(zlib.decompress(base64.b64decode(tile["offsets"])), "i1").reshape(e.shape)
        new = np.clip(old.astype("i2") + np.rint(change / tile["unit"]), -126, 126).astype("i1")
        true = (new.astype("f") - old.astype("f")) * tile["unit"]
        assert not np.any(true[[0, -1]]) and not np.any(true[:, [0, -1]])
        print("updated", k, np.count_nonzero(true), true.min(), true.max(), flush=True)
        if k == "escarpment":
            applied = (tile["pitch"], tile["e"], tile["n"], e.max(), n.min(), true)
        tile["offsets"] = base64.b64encode(zlib.compress(new.tobytes(), 9)).decode()
    return result


def apply(data):
    # This stage must start from the uncorrected local mesh. The same
    # correction should never be applied twice, even if the CLI is retried.
    OUT.mkdir(exist_ok=True, parents=True)
    BASE.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    g = Ground()
    g.details(data)
    G = g.points(-215.0, 850.0, 282.0, 1911.0, 0.5).astype("f")
    for k, j in PAIR:
        match(k, j, g, G)
    output = modify(data, adjust())
    (OUT / "ridge.json").write_text(json.dumps(output, separators=(",", ":")) + "\n")
    return output


if __name__ == "__main__":
    cv2.setNumThreads(5)
    if "recompute" in sys.argv:
        apply(json.loads(BASE.read_text()))
    elif "blend" in sys.argv:
        output = modify(json.loads(BASE.read_text()), adjust())
        (OUT / "ridge.json").write_text(json.dumps(output, separators=(",", ":")) + "\n")
    else:
        raise SystemExit(
            "Start with outcrops.py falls peak south, or reuse the baseline with south_stereo.py recompute"
        )
