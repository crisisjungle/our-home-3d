"""Check image transfer on common visible pixels in two altitude ranges.

Photos 98,81,100 and hike are not inputs to the second residual-depth
solve. Camera registration (and 81 and 100 for the previous mesh) is
shared. Statistics are sensitivity checks, not independent map accuracy.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from cliffnorth import sample
from crown_views import SOUTH, WORK, camera_set, reference
from depth import backproject, depth
from geo import Ground
from south_check import lens, norm


def cropped(k):
    if isinstance(k, int):
        M, img = lens(k, {98: 4512, 81: 4148, 82: 3488, 99: 5412, 100: 5114}[k])
    else:
        M, img = camera_set()[k], reference(k).astype("f")
    X = Ground().points(-240, 800, 620, 1774, 5)
    X = X[(X[:, :, 2] > 145) & (X[:, :, 1] < 1580)]
    q = X @ M[:, :3].T + M[:, 3]
    xx = q[:, :2] / q[:, 2:]
    l, t = np.maximum(0, xx.min(0).astype(int) - 40)
    r, b = xx.max(0).astype(int) + 40
    M[:2] -= M[2] * np.array([[l], [t]])
    return M, img[t:b, l:r]


def report(cases):
    rigs = [98, "Yar", "Bei", "Vac", 81, 82, 99, 100]
    frames = {k: cropped(k) for k in rigs}
    surfaces = {}
    depths = {}
    for name, case in cases.items():
        g = Ground()
        g.details(case)
        G = g.points(-246, 818, 582.0, 1900.0, 0.5)[::-1].copy()
        surfaces[name] = G
        depths[name] = {k: depth(G, M, *a.shape[::-1]) for k, (M, a) in frames.items()}
    stats = {}
    for k, other in [
        (98, [81, 100, 82, 99, "Vac", "Bei"]),
        ("Yar", [81, 100, 82, 99, "Vac", "Bei"]),
        ("Bei", ["Vac", 99, 82, 98]),
    ]:
        M, I = frames[k]
        dst = norm(I)
        X = {key: backproject(M, row[k]).astype("f") for key, row in depths.items()}
        e, n, z = next(iter(X.values())).transpose(2, 0, 1)
        region = (e > 6) & (e < 590) & (n > 876) & (n < 1539) & (z > 182) & (z < 452)
        for j in other:
            P, J = frames[j]
            transfer = {}
            valid = region.copy()
            for key, x in X.items():
                q = (x @ P[:, :3].T + P[:, 3]).astype("f")
                q[~region] = [0.1, 0.1, 1]
                seen = sample(depths[key][j], q, 1.0e6)
                good = (depths[key][k] < 3120) & (abs(seen - q[:, :, 2]) < 4.2)
                valid &= good
                transfer[key] = norm(sample(J, q, 0))
            valid = cv2.erode(valid.astype("u1"), np.ones((9, 9), "u1")).astype(bool)
            for low, high in [(195, 275), (275, 445)]:
                use = valid & (z > low) & (z < high)
                a = dst[use]
                if len(a) < 198:
                    continue
                scores = {}
                for name, field in transfer.items():
                    b = field[use]
                    scores[name] = round(float((a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum())), 6)
                tag = f"{k}-{j}-{low}"
                stats[tag] = {"pixels": len(a), "correlation": scores}
                print(tag, len(a), scores, flush=True)
    return stats


if __name__ == "__main__":
    cv2.setNumThreads(4)
    cases = {
        "prior": json.loads((SOUTH / "ridge.json").read_text()),
        "adjusted": json.loads((WORK / "candidate.json").read_text()),
    }
    for alt in sys.argv[1:]:
        cases[Path(alt).stem] = json.loads(Path(alt).read_text())
    (WORK / "transport.json").write_text(json.dumps(report(cases), indent=2) + "\n")
