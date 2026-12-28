"""Reproject stationary cliff features in successive frames of a fly-by.

For the two tracks use positions on the same triangles used in the
browser. Reject silhouettes and self-occlusions by depth. The use of a
compressed replay, subpixel resampling and varying daylight all contribute
to drift; these statistics cannot prove an absence of visible flicker.
"""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from depth import triangle_depth
from elbow_color import chart
from facet_depth import triangles
from facet_views import DIR
from geo import ROOT


def interpolate(track, t):
    T = t * (len(track) - 1)
    i = min(len(track) - 2, int(T))
    a, b, c, d = [
        track[j] for j in (max(0, i - 1), i, i + 1, min(len(track) - 1, i + 2))
    ]
    s = T - i
    p = (
        b
        + (c - b) * s * s * (3 - 2 * s)
        + 0.5 * s * (1 - s) * ((1 - s) * (c - a) + s * (b - d))
    )
    return p


def camera(p, w, h):
    if len(p)!=7:
        raise ValueError('Expected level bank camera without a lens shift')
    view = p[3:6] - p[:3]
    f = 0.5 * h / np.tan(np.deg2rad(p[6] / 2))
    axis = view / np.linalg.norm(view)
    right = np.cross(axis, [0.0, 0.0, 1.0])
    right /= np.linalg.norm(right)
    down = np.cross(axis, right)
    m = np.array([right * f + 0.5 * w * axis, down * f + 0.5 * h * axis, axis])
    return np.c_[m, -m @ p[:3]].astype("f")


def check(tag, name, file):
    ctl = json.loads((ROOT / "scripts/iceland/compare/views.json").read_text())
    track = np.array(ctl[name][3])
    run = json.loads((file.parent / "survey.json").read_text())
    if run["errors"] or len(run["info"]) != 1 or name not in run["info"]:
        raise ValueError("Need a single complete camera path")
    count, w, h = [run[k] for k in ("frame", "w", "h")]
    path = run['info'][name].get('cameraPath')
    expected = np.stack([interpolate(track,i/count) for i in range(count)])
    if path is not None and not np.allclose(np.array(path), expected, atol=1e-7,rtol=0.):
        raise ValueError('Control points do not reproduce the captured path')
    poses=expected if path is None else np.array(path)
    g = chart()
    if tag == "before":
        g = np.fromfile(DIR / "before.bin", "<f4").reshape(g.shape)
    faces = g.reshape(-1, 3)[triangles(g)]
    points = faces.mean(axis=1)
    e, n, z = points.T
    key = (n > -16.65) & (n < -12.11) & (z > 14.88) & (z < 19.29) & (e > 1.527)
    points = points[key]
    # Both passes use a small low pass since the input has already
    # been chroma subsampled. Compare luminance, not the RGB transfer.
    stream = cv2.VideoCapture(str(file))
    rows = []
    last = None
    for i in range(count):
        yes, frame = stream.read()
        if not yes:
            raise ValueError(f"Premature end of clip {file}")
        p = camera(poses[i], w, h)
        q = points @ p[:, :3].T + p[:, 3]
        xy = q[:, :2] / np.maximum(q[:, 2:], 0.014) - 0.5
        depth = triangle_depth(faces, p, w, h)

        def take(im, xy=xy):
            return cv2.remap(im, xy[:, None], None, cv2.INTER_LINEAR).reshape(-1)

        visible = (abs(take(depth) - q[:, 2]) < 0.012) & (q[:, 2] > 0.82)
        visible &= (xy.min(1) > 8) & (xy[:, 0] < w - 9) & (xy[:, 1] < h - 9)
        y = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        a = take(cv2.GaussianBlur(y.astype("f"), (7, 7), 1.08))
        if last is not None:
            prev, mask = last
            keep = visible & mask
            if keep.sum() > 45:
                diff = a[keep] - prev[keep]
                delta = abs(diff)
                rows.append(
                    [
                        i,
                        int(keep.sum()),
                        float(abs(diff.mean())),
                        float(np.median(delta)),
                        float(np.percentile(delta, 95)),
                        float(np.mean(delta > 14.0)),
                    ]
                )
        last = a, visible
    stream.release()
    rows = np.array(rows)
    return {
        "pairs": len(rows),
        "tracks": int(rows[:, 1].sum()),
        "median": np.median(rows[:, 2:], axis=0).round(5).tolist(),
        "p99": np.quantile(rows[:, 2:], 0.99, axis=0).round(5).tolist(),
        "peaks": rows[np.argsort(-rows[:, 2])[:4]].round(4).tolist(),
    }


if __name__ == "__main__":
    cv2.setNumThreads(3)
    mode, name, path = sys.argv[1:]
    result = check(mode, name, Path(path))
    print(mode, name, result)
    (DIR / f"motion-{mode}-{name}.json").write_text(json.dumps(result, indent=1) + "\n")
