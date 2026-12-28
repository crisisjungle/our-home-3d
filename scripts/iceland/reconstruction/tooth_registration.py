"""Co-register three side views to the local stereo islands.

The full valley bundle spans several kilometres and has little leverage
over the centre of projection within a metre of the crown. Use static
rock on either side of the small southern tooth as local control. The
wet tooth itself cannot serve as control. Do not propagate the resulting
local poses to the distant mountain, navigation or other buildings.
"""

import json
from functools import lru_cache

import numpy as np
from alcove_views import screen, single
from cv2 import pointPolygonTest
from depth import triangle_depth
from elbow import mesh
from elbow_color import BORDERS
from nose import inside
from nose_color import geometry
from nose_views import P
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
from tooth_match import control_pairs
from tooth_views import DIR, cam, lens


@lru_cache(1)
def controls():
    return mesh(("wall",)), geometry()[1], cam()


def control_points(source, step=8.0):
    wall, island, m = controls()
    out = []
    for b in (76, 135, 84, 24, 83, 106):
        for local in (False, True):
            pts = []
            for a, k, u, v, f in control_pairs():
                if a != source or b != k or not f.exists():
                    continue
                if local != f.name.startswith(("arch", "island")):
                    continue
                with np.load(f) as d:
                    if not np.array_equal([u, v], [d["a"], d["b"]]):
                        raise ValueError("Invalid control group")
                    q = np.c_[d["xy"], d["certainty"], d["fb"]]
                    pts.append(q[(q[:, 4] > 0.289) & (q[:, 5] < 1.25)])
            if not pts:
                continue
            q = single(np.vstack(pts), step).astype("d")
            if len(q) < 12:
                continue
            raw = lens(b, q[:, 2:4], True)
            if local:
                mask = inside(b, raw, -2)
                proj = m[b].copy()
                ref = island
            else:
                poly = BORDERS[b].astype("f")
                mask = np.array(
                    [pointPolygonTest(poly, tuple(c), False) > 0 for c in q[:, 2:4]]
                )
                proj = P[b].copy()
                ref = wall
            if mask.sum() < 6:
                continue
            q = q[mask]
            raw = raw[mask]
            # Cast the correspondence in the registered control camera.
            # Crop and oversample before intersecting the triangles.
            lt, rb = raw.min(0) - 2, raw.max(0) + 2
            proj[:2] = 2 * (proj[:2] - lt[:, None] * proj[2])
            z = triangle_depth(ref, proj, *np.ceil((rb - lt) * 2).astype(int))
            p = 2 * (raw - lt)
            depth = map_coordinates(z, (p - 0.5).T[::-1], order=0)
            xyz = (
                np.c_[p, np.ones(len(p))] * depth[:, None] - proj[:, 3]
            ) @ np.linalg.inv(proj[:, :3]).T
            image = lens(source, q[:, :2], True)
            good = (depth < 160) & (depth > 1)
            if local:
                good &= (xyz[:, 2] > 14.9) & (xyz[:, 1] > -2.54) & (xyz[:, 1] < 4.79)
            if not local:
                good &= (
                    (xyz[:, 1] > -17.87) & (xyz[:, 1] < -11.84) & (xyz[:, 2] > 13.81)
                )
            good &= np.linalg.norm(screen(m[source], xyz) - image, axis=1) < 245
            if good.any():
                out.append(
                    np.c_[
                        xyz,
                        image,
                        q[:, 4:],
                        np.full(len(q), b),
                        np.full(len(q), int(local)),
                    ][good]
                )
    return np.vstack(out)


def adjust(M, v):
    m = M.copy()
    pos = np.linalg.solve(m[:, :3], -m[:, 3])
    if len(v) > 6:
        m[:2, :3] += (
            0.013 * v[6] * (m[:2, :3] - (m[:2, :3] @ m[2, :3])[:, None] * m[2, :3])
        )
    m[:, :3] = m[:, :3] @ Rotation.from_rotvec(v[3:6] * 0.015).as_matrix()
    m[:, 3] = -m[:, :3] @ (pos + 0.52 * v[:3])
    return m


def fit(k, a):
    M = cam()[k]

    def error(v, d):
        return screen(adjust(M, v), d[:, :3]) - d[:, 3:5]

    # Balance the two rocks even if one has much more texture.
    def weight(d):
        location = d[:, 8].astype(int)
        factors = np.bincount(location)
        return np.sqrt(
            len(d) / 2.0 / factors[location] * (0.46 + d[:, 5]) / (1 + d[:, 6] ** 2)
        )

    def solve(d):
        w = weight(d)
        # A strong horizontal magnification gradient on the near wall in
        # 36 survives the rigid correction. Permit a local effective focal
        # length for this crop. The distant mountain keeps its own field.
        v = np.zeros(7 if k == 36 else 6)

        def loss(v):
            return np.r_[(w[:, None] * error(v, d)).ravel(), np.sqrt(len(d)) * 0.60 * v]

        for r in (46.0, 14.0, 3.1, 1.35):
            v = least_squares(loss, v, loss="soft_l1", f_scale=r, x_scale="jac").x
        return v

    hold = (np.floor(a[:, 1] / 0.38) + 3 * np.floor(a[:, 2] / 0.44)) % 7 == 1
    v = solve(a[~hold])

    def check(v, sel):
        return (
            np.percentile(np.linalg.norm(error(v, a[sel]), axis=1), [50, 90])
            .round(4)
            .tolist()
        )

    return {
        "pose": solve(a).tolist(),
        "observations": len(a),
        "held": int(hold.sum()),
        "initial": check(np.zeros(6), hold),
        "fitted": check(v, hold),
        "island": check(v, hold & (a[:, 8] == 1)),
        "elbow": check(v, hold & (a[:, 8] == 0)),
    }


def calibrated():
    views = cam()
    trace = json.loads((DIR / "registered.json").read_text())
    for k in (32, 36, 99):
        views[k] = adjust(views[k], np.array(trace[str(k)]["pose"]))
    return views


if __name__ == "__main__":
    data = {}
    for k in (32, 36, 99):
        q = control_points(k)
        data[k] = fit(k, q)
        print(k, data[k])
    (DIR / "registered.json").write_text(json.dumps(data, indent=2) + "\n")
