"""Remeasure the fixed image-space profiles on two matching browser surveys."""

import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from rebuild import HERE, read, scores


def hit(path, p, n):
    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None or img.shape[:2] != (900, 1600):
        raise ValueError(f"Expected 1600 x 900 survey at {path}")
    rgb = cv2.GaussianBlur(img[:, :, ::-1].astype("f"), (0, 0), 1.3)
    d = np.arange(-29.0, 29.01, 0.5)
    m = p[:, None, :] + d[None, :, None] * n[:, None, :]
    u, v = m.transpose(2, 0, 1).astype("f")
    gx = cv2.Sobel(rgb, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(rgb, cv2.CV_32F, 0, 1, ksize=3)
    dx = cv2.remap(gx, u, v, cv2.INTER_LINEAR)
    dy = cv2.remap(gy, u, v, cv2.INTER_LINEAR)
    signal = np.linalg.norm(dx * n[:, 0, None, None] + dy * n[:, 1, None, None], axis=2)
    weight = signal / (1.0 + 0.67 * (abs(d) / 17.0) ** 2)[None, :]
    idx = weight.argmax(1)
    return d[idx], weight[np.arange(len(idx)), idx]


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("before", type=Path)
    p.add_argument("after", type=Path)
    p.add_argument(
        "--references", type=Path, help="optional cropped photos from sources.json"
    )
    p.add_argument("--out", type=Path, required=True)
    a = p.parse_args()
    cfg = read(HERE / "samples.json")
    validation = read(HERE / "validation.json")
    cv2.setNumThreads(2)
    rows = {}
    stats = {}
    for key, record in validation.items():
        data = np.array(record["rows"])
        pix = data[:, :2]
        n = data[:, 2:4]
        s = data[:, 4]
        if a.references:
            s = hit(a.references / (key + ".jpg"), pix, n)[0]
        (t0, v0), (t1, v1) = [
            hit(root / (key + ".jpg"), pix, n) for root in (a.before, a.after)
        ]
        rows[key] = {"rows": np.c_[pix, n, s, t0, t1].tolist()}
        d = np.abs(s[:, None] - np.c_[t0, t1])
        stats[key] = {
            "n": len(d),
            "median": np.median(d, 0).tolist(),
            "mae": np.round(d.mean(0), 4).tolist(),
            "p90": np.round(np.percentile(d, 90, axis=0), 2).tolist(),
            "weak": [int(np.sum(x < 18)) for x in (v0, v1)],
            "changes": int(np.sum(np.any(data[:, 4:] != np.c_[s, t0, t1], 1))),
        }
    result = {"summary": scores(cfg, rows), "views": stats}
    a.out.parent.mkdir(parents=True, exist_ok=True)
    a.out.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result["summary"]))
    print(
        "changed profile samples against the archived survey",
        sum(v["changes"] for v in stats.values()),
    )


if __name__ == "__main__":
    main()
