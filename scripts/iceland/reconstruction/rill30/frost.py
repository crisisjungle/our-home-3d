"""Separate the date-specific pale patches from the persistent rock and grass.
Angles in this flight are too shallow to infer a depth by thresholding one frame.
"""

import cv2
import numpy as np
from post import label
from rays import W, camera, image, lookup, project
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from surface import crop, ground, lane
from swales import blur, ramp

# Nine frames from a single vertical rise. Five near the centre and
# both extremes determine the mask. Two more check the reprojection.
FIT = [1, 3, 4, 5, 6, 8, 9]
AUG = ["A1", "A7", "A13", "A18", "A23", "A27"]
# Windows on the aerial where the two bright regions remain distinct
# from the road. Exclude the partially cropped patch on the south bend.
CENTRES = [(1120, 1210, 1345, 37, 1424, 42), (1210, 1275, 1310, 36, 1393, 40)]


def observations(i, im):
    b, _g, r = im.astype("f").transpose(2, 0, 1)
    mask = np.uint8((b - 0.89 * r > 12) & (b > 67))
    mask[:1140] = 0
    mask[:, 1280:] = 0
    _, _, stats, cc = cv2.connectedComponentsWithStats(mask)
    groups = np.zeros((2, 3))
    for (x, y, w, h, count), (u, v) in zip(stats[1:], cc[1:] + 0.5):
        if count < 12:
            continue
        for j, (l, t, b0, d0, b1, d1) in enumerate(CENTRES):
            if l < u < t and b0 + d0 * i < v < b1 + d1 * i:
                groups[j] += np.array([u, v, 1]) * count
    assert np.all(groups[:, 2] > 32)
    return groups[:, :2] / groups[:, 2:]


def datum():
    """Fit the small neighbourhood independently of absolute terrain.
    Keep the discrepancy of the uncorrected and locally shifted solution."""
    cams = [camera("C" + str(i))[0] for i in FIT]
    markers = np.array([label(i) for i in FIT])
    spots = np.array([observations(i, image("C" + str(i))[1]) for i in FIT])

    def bundle(pixels):
        def err(x):
            return (np.stack([project(m, x) for m in cams]) - pixels).ravel()

        a = least_squares(err, [-18.0, 419.0, 19.0], loss="soft_l1")
        return a.x, a.fun.reshape(-1, 2)

    header, shift = bundle(markers)
    print("header", np.round(header, 3))
    for j in range(2):
        for k in (0.0, 1.0):
            c, d = bundle(spots[:, j] + k * shift)
            print(
                j,
                int(k),
                "enu",
                np.round(c, 3),
                "reprojection abs median",
                round(float(np.median(abs(d))), 3),
            )
    return dict(zip(FIT, shift.astype("f")))


def local_pad(p):
    # The surface under the board, fit at the feet, and two independent
    # triangulations of neighbouring clearings imply different offsets.
    # Use a very smooth bias interpolated across the camera footprint.
    e, n, _ = p.transpose(2, 0, 1)
    u = e + 18.08
    v = n - 418.27
    return (
        0.685
        * np.exp(-0.5 * (((u - 0.315 * v) / 9.8) ** 2 + (v / 11.45) ** 2))
        * ramp(3.6, 8.0, lane(e, n))
        * ramp(0.5, 4.0, np.maximum(-12.0 - e, 428.0 - n))
        * ramp(440.0, 431.0, n)
    )


def derive(key, xyz, shift):
    m, photo = image(key)
    uv = project(m, xyz)
    rgb = lookup(photo, uv - shift).astype("f")
    b, g, r = rgb.transpose(2, 0, 1)
    good = (np.min(rgb, axis=2) > 4).astype("f")
    y = 0.211 * r + 0.715 * g + 0.074 * b
    # Muted blue-white frost in a russet pasture. The high-pass
    # contrast separates dry grass from bleached gravel.
    ice = ramp(1.0, 27.0, b - 0.9 * r) * ramp(43.0, 88.0, b)
    # Excess green relative to red-brown stubble on the same exposure.
    # Exclude grey ice, and the yellow strip on the board.
    leaf = (
        ramp(-3.9, 2.95, g - 0.56 * r - 0.44 * b)
        * ramp(12.0, 27.0, r - b)
        * ramp(18.0, 34.0, y)
    )
    leaf *= 1.0 - ramp(63.0, 85.0, y)
    return np.stack((ice, y, b - r, good, leaf, b))


def _intersect(uv, cameras, weight):
    # Reprojection equations p[0:2] - uv * p[2] at each camera.
    a = cameras[:, None, :2, :3] - uv[..., None] * cameras[:, None, 2:, :3]
    b = uv * cameras[:, None, 2:, 3] - cameras[:, None, :2, 3]
    lhs = np.einsum("tjia,tjib,tj->jab", a, a, weight, optimize=True)
    rhs = np.einsum("tjia,tji,tj->ja", a, b, weight, optimize=True)
    xyz = np.linalg.solve(lhs + np.eye(3) * 1e-7, rhs[..., None])[..., 0]
    q = np.einsum("tka,ja->tjk", cameras[:, :, :3], xyz) + cameras[:, None, :, 3]
    return xyz, np.linalg.norm(q[:, :, :2] / q[:, :, 2:] - uv, axis=2)


def _features(ground, cameras, shifts, grey, seed):
    """Track through a 21 m vertical rise, aided by the prior film surface."""
    i = FIT.index(seed)
    reference = project(cameras[i], ground) - shifts[i]
    u, v = np.meshgrid(np.arange(1030, 2320, 5), np.arange(1190, 1691, 5) + seed * 40)
    start = np.c_[u.ravel(), v.ravel()].astype("f")
    d, j = cKDTree(reference).query(start)
    start, j = start[d < 8.0], j[d < 8.0]
    samples, weight = [], []
    options = {
        "winSize": (31, 31),
        "maxLevel": 2,
        "flags": cv2.OPTFLOW_USE_INITIAL_FLOW,
        "criteria": (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 19, 0.025),
    }
    for t, m in enumerate(cameras):
        if t == i:
            samples.append(start + shifts[i])
            weight.append(np.ones(len(start)))
            continue
        guess = project(m, ground[j]) - shifts[t] + start - reference[j]
        end, ok, err = cv2.calcOpticalFlowPyrLK(
            grey[i], grey[t], start - 0.5, guess.astype("f") - 0.5, **options
        )
        reverse, valid, _ = cv2.calcOpticalFlowPyrLK(
            grey[t], grey[i], end, start - 0.5, **options
        )
        drift = np.linalg.norm(reverse + 0.5 - start, axis=1)
        good = (ok & valid).ravel().astype(bool) & (err.ravel() < 11.0)
        good &= (drift < 0.8) & (np.linalg.norm(end + 0.5 - guess, axis=1) < 21.0)
        samples.append(end + 0.5 + shifts[t])
        weight.append(np.where(good, 1.0 - ramp(0.14, 0.97, drift), 0.0))
    scores = np.array(weight)
    active = scores > 0
    span = np.ptp(np.where(active, np.array(FIT)[:, None], seed), axis=0)
    reliable = (active.sum(0) >= 5) & (span >= 6)
    uv, w = np.array(samples)[:, reliable], scores[:, reliable]
    trust = w
    for _ in range(3):
        xyz, err = _intersect(uv, cameras, trust)
        trust = w * np.minimum(1.0, 2.17 / np.maximum(0.1, err))
    rms = np.sqrt((trust * err**2).sum(0) / trust.sum(0))
    use = (rms < 3.0) & (xyz[:, 2] > 14.0) & (xyz[:, 2] < 23.0)
    print(
        "spur seed",
        seed,
        int(use.sum()),
        "RMS median",
        round(float(np.median(rms[use])), 3),
    )
    return xyz[use], rms[use]


def scarps(p, dz, axis, half, shift):
    """Two broken banks above the eastern verge. The film datum is local to
    the pastures and unreliable across the modern cut. Keep it on both sides
    of the lane until the modern tracks agree on a relative displacement."""
    x, y, _z = p.transpose(2, 0, 1)
    cols = np.where((x[0] >= -36) & (x[0] <= 29))[0]
    rows = np.where((y[:, 0] >= 318) & (y[:, 0] <= 412))[0]
    box = np.s_[rows[0] : rows[-1] + 1, cols[0] : cols[-1] + 1]
    ground = p[box].copy()
    ground[:, :, 2] += dz[box]
    grey = [cv2.cvtColor(image(f"C{k}")[1], cv2.COLOR_BGR2GRAY) for k in FIT]
    cameras = np.stack([camera(f"C{k}")[0] for k in FIT])
    shifts = np.stack([shift[k] for k in FIT])
    e, n, h = ground.transpose(2, 0, 1)

    def grid(seed):
        xyz, err = _features(ground.reshape(-1, 3), cameras, shifts, grey, seed)
        u = 2.0 * (xyz[:, 0] - e[0, 0])
        v = 2.0 * (n[0, 0] - xyz[:, 1])
        ok = (u > 0.0) & (v > 0.0) & (u < h.shape[1] - 1) & (v < h.shape[0] - 1)
        u, v = u[ok], v[ok]
        idx = np.rint(v).astype(int), np.rint(u).astype(int)

        def at(a):
            return cv2.remap(a, u.astype("f"), v.astype("f"), cv2.INTER_LINEAR).ravel()

        def add(a):
            t = np.zeros_like(h)
            np.add.at(t, idx, a)
            return t

        change = xyz[ok, 2] - at(h)
        key = (1.0 - ramp(1.6, 3.11, err[ok])) * (1.0 - ramp(1.73, 2.09, abs(change)))

        def smooth(w, width):
            den = blur(add(w), width)
            return blur(add(w * change), width) / np.maximum(0.001, den), den

        centre, _ = smooth(key, 1.7)
        key *= 1.0 - ramp(0.18, 0.63, abs(change - at(centre)))
        fine, score = smooth(key, 0.96)
        return fine, score

    first, a = grid(5)
    last, b = grid(8)
    bank = axis[box] - half[box]
    window = (
        ramp(1.8, 7.3, bank)
        * ramp(31.0, 22.0, bank)
        * ramp(323.0, 333.0, n)
        * ramp(401.0, 387.0, n)
        * ramp(-34.0, -23.0, e)
        * ramp(27.0, 16.0, e)
    )
    strength = ramp(0.014, 0.21, np.sqrt(a * b)) * ramp(0.53, 0.17, abs(first - last))
    delta = (0.5 * (first + last)) * strength
    confidence = blur(strength, 1.24)
    bias = blur(delta, 1.24) / np.maximum(confidence, 0.41)
    adjust = window * (0.51 * bias + 0.49 * blur(delta, 0.53))
    # Use a soft shoulder to stay inside the existing signed 8 mm packet.
    # Keep the lane and the outside film elevations intact.
    predicted = dz[box] + adjust
    high = np.maximum(predicted - 0.71, 0.0)
    predicted = np.minimum(predicted, 0.71) + 0.295 * (1.0 - np.exp(-high / 0.295))
    change = predicted - dz[box]
    count = int(np.sum((strength > 0.5) & (window > 0.5)))
    assert count > 1500 and np.max(abs(change)) < 1.65
    print(
        "spur overlap",
        count,
        "height change",
        np.round([change.min(), change.max()], 3),
    )
    out = dz.copy()
    out[box] = predicted
    return out


def consensus(p, dz, sol, sc=None):
    xyz = p.copy()
    xyz[:, :, 2] += dz
    if sc is None:
        sc = datum()
    fields = np.array([derive(f"C{k}", xyz, sc[k]) for k in FIT])
    upper = np.array([derive(k, xyz, 0) for k in AUG])

    def aggregate(fields, weights):
        den = np.sum(weights, 0)
        val = (weights * fields).sum(axis=0) / np.maximum(den, 0.01)
        return val * ramp(0.5, 2.6, den)

    ice = aggregate(fields[:, 0], fields[:, 3])
    cover = aggregate(
        ramp(-14.0, -2.0, upper[:, 2]) * ramp(33.0, 62.0, upper[:, 1]), upper[:, 3]
    )
    _e, n, _ = xyz.transpose(2, 0, 1)
    lower = 1.0 - ramp(450.0, 469.0, n)
    snow = lower * ice + (1.0 - lower) * cover
    return snow, fields, upper


if __name__ == "__main__":
    p, base, h, _, sol = ground()
    pad = local_pad(p)
    mask, fields, up = consensus(p, h + pad, sol)
    e, n, _ = p.transpose(2, 0, 1)
    print(
        "mask",
        np.count_nonzero(crop(mask) > 0.3),
        np.percentile(crop(mask), [97, 99, 99.7, 100]),
    )
    frames = [crop(x) for x in [mask, *fields[[0, 3, 6], 0], up[3, 0]]]
    cv2.imwrite(str(W / "coverage.png"), np.uint8(255.0 * np.hstack(frames)))
    np.savez(W / "frost.npz", snow=mask, fields=fields, upper=up)
