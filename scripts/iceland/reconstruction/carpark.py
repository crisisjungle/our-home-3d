"""Local car park measurements from the January 2026 municipal photographs.

Run from the reconstruction cache with DJI-0806-000.jpg, DJI-0809-000.jpg
and DJI-0828-000.jpg in refs/field13/municipal. Sources are listed in
municipal.json. Only camera, geometry, counts and errors are saved. No
photograph enters the game.

The initial PnP estimate uses four approximate OSM corners. The relative
pose of 0828 is then estimated from two earlier cameras and a soft terrain
prior, with a spatially separate check set. Their original calibration
already had low-weight OSM anchors. This leaves a common uncertainty in
the world frame. Stripe checks measure reproduction, not survey accuracy.
"""

import argparse
import json
from pathlib import Path

import cv2
import municipal as m
import numpy as np
from geo import axes, decompose
from scipy.optimize import least_squares

RIG = np.asarray(m.params["solution"])
LENS = RIG[6:9]
CENTRE = np.array([4032, 2268])
PREVIEW = (2400, 710, 4704, 2646)
# The January 09, 2026 JPEGs retain neither GPS nor the gimbal orientation.
# These initial correspondences only locate the full-resolution matching ROIs.
OSM = [[-66.58, 216.75], [-44.91, 149.91], [-26.27, 218.11], [-10.83, 172.03]]
CORNERS = [[5144, 1072], [3520, 2476], [6612, 1872], [5820, 3140]]
CROPS = {806: (1050, 2260, 2480, 840), 809: (0, 2970, 1850, 1010)}
ORIGIN = np.array([-29.94054, 168.20147])
ANGLE = 0.3294
C, S = np.cos(ANGLE), np.sin(ANGLE)
XZ = np.array([[C, S], [-S, C]])


def terrain(en):
    return m.g.height(*en.T)


def initial_pose():
    x = np.c_[OSM, terrain(np.array(OSM))]
    f, a, b = LENS
    u, v = CENTRE
    ok, r, t = cv2.solvePnP(
        x,
        np.array(CORNERS, dtype=float),
        np.array([[f, 0, u], [0, f, v], [0, 0, 1]]),
        np.array([a, b, 0, 0, 0]),
        flags=cv2.SOLVEPNP_SQPNP,
    )
    if not ok:
        raise ValueError("Cannot initialise 0828 camera")
    rotation = cv2.Rodrigues(r)[0]
    return np.r_[-rotation.T @ t[:, 0], decompose(rotation), LENS]


def image(k):
    path = m.Q / f"DJI-0{k}-000.jpg"
    raw = cv2.imread(str(path), 0)
    if raw is None or raw.shape != (m.src.get(k, (8064, 4536))[::-1]):
        raise ValueError(f"Missing or resized photo at {path}")
    return raw


def project(p, xyz):
    q = (xyz - p[:3]) @ axes(*p[3:6]).T
    uv = q[..., :2] / q[..., 2:]
    r = np.sum(uv * uv, -1, keepdims=True)
    return uv * p[6] * (1 + r * (p[7] + p[8] * r)) + CENTRE


def rays(p, pixel):
    q = (np.asarray(pixel) - CENTRE) / p[6]
    xy = q
    for _ in range(6):
        r = np.sum(xy * xy, axis=1, keepdims=True)
        xy = q / (1 + r * (p[7] + p[8] * r))
    return np.c_[xy, np.ones(len(xy))] @ axes(*p[3:6])


def pierce(k, uv):
    c = m.extr(RIG, k)[0]
    ray = m.ray(RIG, k, uv)
    h = 17.3
    for _ in range(7):
        pt = c + ray * ((h - c[2]) / ray[:, 2:])
        # Broad local offset in the previous stereo pair. Apply it only
        # to the matching prior. The pavement height comes from the ties.
        h = terrain(pt[:, :2])[:, None] + 0.6
    return pt


def match(k, photo, seed):
    x, y, w, h = CROPS[k]
    source = image(k)[y : y + h, x : x + w]
    # Warp the high oblique shot to this camera before extracting features.
    # Matching the raw views confuses the white stalls and the snowy field.
    remap = np.empty((h, w, 2), np.float32)
    for i in range(0, h, 76):
        u, v = np.meshgrid(
            x + np.arange(w) + 0.5, y + np.arange(i, min(i + 76, h)) + 0.5
        )
        xyz = pierce(k, np.c_[u.ravel(), v.ravel()])
        remap[i : i + 76] = project(seed, xyz).reshape(*u.shape, 2) - 0.5
    warped = cv2.remap(photo, remap, None, cv2.INTER_LINEAR)
    clahe = cv2.createCLAHE(2.7, (24, 14))
    sift = cv2.SIFT_create(
        nfeatures=12000, contrastThreshold=0.009, edgeThreshold=15, nOctaveLayers=5
    )

    def features(im):
        kp, a = sift.detectAndCompute(clahe.apply(im), None)
        return np.array([q.pt for q in kp]), np.sqrt(
            a / (a.sum(1, keepdims=True) + 1e-7)
        )

    left, a = features(source)
    right, b = features(cv2.GaussianBlur(warped, (0, 0), 1.16))
    flann = cv2.FlannBasedMatcher({"algorithm": 1, "trees": 5}, {"checks": 80})

    def neighbours(a, b):
        return {
            (f.queryIdx, f.trainIdx)
            for f, t in flann.knnMatch(a, b, k=2)
            if f.distance < t.distance * 0.975
        }

    pairs = neighbours(a, b) & {(j, i) for i, j in neighbours(b, a)}
    i, j = np.array(sorted(pairs)).T
    points, target = left[i], right[j]
    use = np.max(abs(points - target) / [55, 35], axis=1) < 1
    points, target = points[use], target[use]
    origin = [x + 0.5, y + 0.5]
    close = project(seed, pierce(k, target + origin))
    # Keep complete 320-pixel cells of 0828 out of both camera fits. Run
    # the same consistency filter on both sets without using the reserved
    # points to estimate the homography.
    a, b = np.floor(close.T / 320).astype(int)
    test = (a + 2 * b) % 4 == 0
    H, _ = cv2.findHomography(
        points[~test],
        target[~test],
        cv2.USAC_MAGSAC,
        5.0,
        maxIters=10000,
        confidence=0.9999,
    )
    expected = cv2.perspectiveTransform(points[:, None, :], H)[:, 0]
    keep = (np.linalg.norm(expected - target, axis=1) < 5) & (
        np.abs(close - CENTRE) < CENTRE
    ).all(axis=1)
    return (points + origin)[keep], close[keep], test[keep]


def pair(k, pixels, close, test):
    c, R, f, _ = m.extr(RIG, k)
    a = m.ray(RIG, k, pixels)
    ground = pierce(k, pixels)
    xy = ground[:, :2]

    def slope(dx):
        return (terrain(xy - dx) - terrain(xy + dx)) / 1.2

    normal = np.c_[slope([0.6, 0]), slope([0, 0.6]), np.ones(len(xy))]

    def measure(p):
        d = p[:3] - c
        b = rays(p, close)
        B = axes(*p[3:6])
        u, v, w = np.cross(b, d), np.cross(d, a), np.cross(a, b)
        scale = np.sqrt(
            (((u @ R.T)[:, :2] / f) ** 2 + ((v @ B.T)[:, :2] / p[6]) ** 2).sum(1)
        )
        epi = (w @ d) / scale
        den = (w * w).sum(1, keepdims=True)
        m = c - a * (w * u).sum(1, keepdims=True) / den
        n = p[:3] + b * (w * v).sum(1, keepdims=True) / den
        xyz = 0.5 * (m + n)
        return (
            epi,
            ((xyz - ground) * normal).sum(1),
            xyz,
            np.linalg.norm(m - n, axis=1),
            test,
        )

    return measure


def solve(camera, obs, weight=0.64):
    def cost(p):
        residuals = []
        for k, measure in obs.items():
            e, h, _, _, test = measure(p)
            residuals.extend(
                [e[~test] / (1.35 if k == 806 else 0.92), weight * h[~test] / 0.52]
            )
        q = np.concatenate(residuals)
        q *= np.sqrt(2 / (1 + np.sqrt(1 + q * q)))
        return np.r_[q, (p[6:9] - LENS) / [11.0, 0.0038, 0.0052], p[5] / 0.025]

    return least_squares(cost, camera, x_scale="jac", max_nfev=65).x


def statistics(p, obs):
    samples = []
    reserved = []
    result = {}
    for k, measure in obs.items():
        e, h, xyz, sep, test = measure(p)
        result[k] = {
            "fit": int((~test).sum()),
            "check": int(test.sum()),
            "check_epi_px_p50_p90": np.percentile(abs(e[test]), [50, 90]),
            "check_ray_separation_m_p50_p90": np.percentile(sep[test], [50, 90]),
        }
        x, z = ((xyz[:, :2] - ORIGIN) @ XZ.T).T
        mask = (x > -19.43) & (x < 18.56) & (z > -11.84) & (z < 50.16) & (abs(e) < 2.1)
        ground = np.c_[x, z, xyz[:, 2]]
        samples.append(ground[mask & ~test])
        reserved.append(ground[mask & test])
    x, z, h = np.vstack(samples).T

    def offset(q):
        return h - q[0] - q[1] * x - q[2] * z

    plane = least_squares(offset, [17.2, 0, -0.015], loss="soft_l1", f_scale=0.096).x
    check = np.vstack(reserved)
    check_gap = check[:, 2] - plane[0] - check[:, :2] @ plane[1:]
    result["plane"] = {
        "points": len(x),
        "height_x_z": plane,
        "fit_m_p50_p90": np.percentile(abs(offset(plane)), [50, 90]),
        "reserved_points": len(check),
        "reserved_m_p50_p90": np.percentile(abs(check_gap), [50, 90])
        if len(check)
        else [],
    }
    return result, plane


def local(p, plane, uv):
    b = rays(p, uv)
    origin = (p[:2] - ORIGIN) @ XZ.T
    direction = b[:, :2] @ XZ.T
    d = (plane[0] - p[2] + origin @ plane[1:]) / (b[:, 2] - direction @ plane[1:])
    return origin + d[:, None] * direction


def locate(p, plane, xz):
    coord = np.asarray(xz)
    en = coord @ XZ + ORIGIN
    z = plane[0] + coord @ plane[1:]
    return project(p, np.concatenate([en, z[..., None]], axis=-1))


# The axes and origin coincide with web/iceland/parking-plan.js. Numbers
# below are readings from the 8064 x 4536 municipal image, in source pixels.
# An estimated plane through the paving is a useful approximation on site.
# Use a terrain intersection for the more distant end of the access road.
MARKS = {
    "west_turn": [[3740, 2580], [4180, 3296], [4332, 3404], [4576, 3440], [5560, 3240]],
    "centre_W": [[4372, 2448], [4684, 2596], [5348, 1868], [5072, 1764]],
    "centre_E": [[4836, 2668], [5188, 2836], [5744, 2100], [5440, 1980]],
    "centre_S": [
        [4304, 2612],
        [4372, 2772],
        [4464, 2860],
        [4672, 2980],
        [4896, 2984],
        [5072, 2936],
    ],
    "centre_N": [
        [5604, 1236],
        [6092, 1492],
        [6124, 1548],
        [6136, 1600],
        [6120, 1644],
        [5632, 1376],
        [5588, 1320],
        [5588, 1260],
    ],
    "chairs": [[3883, 2320], [3728, 2460]],
    "arrows": [[4236, 2874], [5495, 2753], [6195, 1811], [5967, 1358]],
    "arrows_E_bases": [[5372, 2920], [6112, 1925]],
    "exit": [[5685, 1268], [5829, 1211]],
    "ticket": [[3418, 2667], [3456, 2766]],
    "hut": [[5118, 992], [5220, 1022], [5245, 999], [5143, 968]],
    "gate": [[5927, 838], [6546, 880], [6147, 816], [6293, 897]],
    "island": [
        [2372, 3384],
        [3404, 2636],
        [3556, 2816],
        [3548, 3376],
        [3208, 3620],
        [2444, 3600],
    ],
    "stones": [[2936, 3977], [3560, 3980], [3238, 4195], [2084, 4016]],
}


def stripe(photo, p, plane, a, b):
    """Fit one bright stripe from cross-sections. Ignore snow and parked cars."""
    d = b - a
    perp = np.array([-d[1], d[0]]) / np.linalg.norm(d)
    t = np.linspace(0.025, 0.975, 77)
    offsets = np.arange(-0.738, 0.739, 0.009)
    pts = a + d * t[:, None]
    scan = pts[:, None, :] + offsets[:, None] * perp
    uv = locate(p, plane, scan).astype("f") - 0.5
    v = cv2.remap(photo, uv, None, cv2.INTER_CUBIC).astype("f")
    blur = cv2.blur(v, (9, 3))
    # Target a narrow ridge with darker material about 15 cm on each side.
    score = blur - 0.5 * (np.roll(blur, 17, axis=1) + np.roll(blur, -17, axis=1))
    score[:, abs(offsets) > 0.55] = -1
    idx = score.argmax(1)
    peak = offsets[idx]
    valid = (score.max(1) > 33) & (blur[np.arange(len(idx)), idx] > 132)
    if valid.sum() < 30:
        return None
    med = np.median(peak[valid])
    valid &= abs(peak - med) < 0.13
    if valid.sum() < 30:
        return None
    weights = np.c_[1.0 - t, t]
    k = least_squares(
        lambda x: (weights @ x - peak)[valid], [med, med], loss="soft_l1", f_scale=0.025
    ).x
    return a + k[0] * perp, b + k[1] * perp, int(valid.sum())


def markings(photo, p, plane):
    # Approximate search boxes from a rectified preview. Counts from the
    # original photo. Fit a common spacing and intercept independently in
    # each row. Keep inactive and partly covered lines visible in the report.
    groups = {
        "west": ([-19.83, 0], [-15.04, 0], 22, 2.55),
        "middle_W": ([-6.52, 0], [-1.63, 0], 11, 2.55),
        "middle_E": ([1.62, 0], [6.51, 0], 10, 2.55),
        "coach": ([15.36, 0], [19.59, 0], 4, 11.2),
        "diagonal": ([-8, 32.07], [8, 27.01], 3, 4.85),
        "accessible": ([-19.88, -10], [-15.07, -10], 2, 5),
    }
    results = {}
    for name, (a, b, count, pitch) in groups.items():
        observed = []
        for i in range(count + 1):
            step = np.array([0.0, pitch * i])
            v = stripe(photo, p, plane, a + step, b + step)
            if v is not None:
                left, right, n = v
                observed.append([i, *left, *right, n])
        if len(observed) < 2:
            raise ValueError(f"Insufficient paint in row {name}")
        lines = np.array(observed)
        i, x, z, X, Z, n = lines.T
        slope = np.median((Z - z) / (X - x))
        mid = 0.5 * (z + Z)

        def residual(q, mid=mid, i=i):
            return mid - q[0] - q[1] * i

        fit = least_squares(
            residual, [0.5 * (a[1] + b[1]), pitch], loss="soft_l1", f_scale=0.04
        ).x
        keep = abs(residual(fit)) < 0.15
        if keep.sum() < 2:
            raise ValueError(f"Ambiguous paint in row {name}")
        pitch, intercept = np.polyfit(i[keep], mid[keep], 1)
        results[name] = {
            "spaces": count,
            "measured": int(keep.sum()),
            "pitch_m": round(float(pitch), 5),
            "start_z_m": round(float(intercept), 5),
            "dz_dx": round(float(slope), 5),
            # index, start x/z, end x/z, number of reliable samples.
            "lines": lines[keep],
            "excluded": sorted(
                set(range(count + 1)) - set(i[keep].astype(int).tolist())
            ),
        }
    return results


def report_view(p, rect=(0, 0, 8064, 4536)):
    # survey.cjs renders an undistorted lens. The two small offsets recrop it.
    x, y, w, h = rect
    cx, cy = (CENTRE - [x + w * 0.5, y + h * 0.5]) / [w, h]
    fov = np.degrees(2 * np.arctan(0.5 * h / p[6]))
    return np.r_[p[:3], p[:3] + 165 * axes(*p[3:6])[2], fov, -p[5], cx, cy]


def compare_render(path, p, plane, paint):
    """Search the game image along normals of measured source stripes.

    The survey camera uses a pinhole. Undistort the reference coordinates
    and use the fixed crop. No screen registration or height adjustment.
    A vehicle or shadow can obscure a painted stripe. An unrelated edge may
    also look like paint, so retain the support fractions for visual review.
    """
    im = cv2.imread(str(path), 0)
    if im is None or im.shape != (1080, 1920):
        raise ValueError(f"Expected a 1920 x 1080 crop_view render at {path}")
    segments = {}
    t = np.linspace(0.04, 0.96, 111)
    for name, group in paint.items():
        for i, x, z, X, Z, _ in group["lines"]:
            if name == "accessible" and i == 2:
                continue  # Same stroke as the first regular west bay.
            segments[f"{name}-{int(i)}"] = np.column_stack(
                (x + t * (X - x), z + t * (Z - z))
            )
    pinhole = p.copy()
    pinhole[7:] = 0
    pixels = locate(pinhole, plane, list(segments.values()))
    x, y, w, h = PREVIEW
    uv = (pixels - [x, y]) * [1920 / w, 1080 / h]
    line = uv[:, -1] - uv[:, 0]
    normal = line[:, ::-1] * [-1, 1] / np.linalg.norm(line, axis=1, keepdims=True)
    step = np.arange(-20.0, 20.01, 0.25)
    coords = uv[:, :, None, :] + normal[:, None, None, :] * step[:, None]
    grid = (coords.reshape(-1, len(step), 2) - 0.5).astype("f")
    v = (
        cv2.remap(im, grid, None, cv2.INTER_LINEAR)
        .astype("f")
        .reshape(coords.shape[:-1])
    )
    peak = v - np.maximum(np.roll(v, 14, axis=2), np.roll(v, -14, axis=2))
    ok = (v > 82) & (peak > 16)
    score = (np.minimum(peak, 46) * ok).mean(1)
    score[:, abs(step) > 15] = -1
    best = np.argmax(score, axis=1)
    support = ok.mean(1)[np.arange(len(best)), best]
    seen = support >= 0.33
    errors = abs(step[best][seen])
    return {
        "file": str(path),
        "reference_lines": len(segments),
        "detected": len(errors),
        "within_3_px": int((errors <= 3).sum()),
        "within_8_px": int((errors <= 8).sum()),
        "detected_abs_px_p50_p90": np.percentile(errors, [50, 90])
        if len(errors)
        else [],
        "support_and_signed_px": {
            key: [round(float(s), 3), float(d) if s >= 0.33 else None]
            for key, s, d in zip(segments, support, step[best], strict=True)
        },
    }


def serial(v):
    if isinstance(v, np.ndarray):
        return v.round(7).tolist()
    raise TypeError(type(v))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument(
        "--render",
        action="append",
        type=Path,
        default=[],
        help="Check a 1920 x 1080 crop_view screenshot. Repeat for comparisons.",
    )
    args = parser.parse_args()
    cv2.setNumThreads(2)
    cv2.setRNGSeed(828)
    seed = initial_pose()
    photo = image(828)
    sets = {k: pair(k, *match(k, photo, seed)) for k in CROPS}
    pose = solve(seed, sets)
    stats, base = statistics(pose, sets)
    result = {
        "pose": pose,
        "fit": stats,
        "view": report_view(pose),
        "crop_view": report_view(pose, PREVIEW),
        "origin_EN": ORIGIN,
        "angle": ANGLE,
        "corners": local(pose, base, CORNERS),
        "OSM_xz": (np.array(OSM) - ORIGIN) @ XZ.T,
        "anchors_xz": {k: local(pose, base, uv) for k, uv in MARKS.items()},
        "paint": markings(photo, pose, base),
    }
    result["renders"] = [
        compare_render(path, pose, base, result["paint"]) for path in args.render
    ]
    for strength in [0.0, 1.0]:
        other = solve(seed, sets, strength)
        _, plane = statistics(other, sets)
        result[f"corners_{strength}"] = local(other, plane, CORNERS)
    args.output.write_text(json.dumps(result, default=serial, indent=2) + "\n")
    print(json.dumps(stats, default=serial))
