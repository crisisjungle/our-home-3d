import sys
from pathlib import Path

import cv2
import numpy as np
from measure import classify, x, y
from surface24 import controls
from views24 import save


def angle(p):
    M = np.array(p["P"])
    r = np.stack([x, y, np.ones_like(x)], -1) @ np.linalg.inv(M[:, :3]).T.astype("f")
    r /= np.linalg.norm(r, axis=2, keepdims=True)
    return (
        np.rad2deg(np.arcsin(r[..., 2])),
        np.rad2deg(np.arctan2(r[..., 0], r[..., 1])),
        r @ np.array([-0.941607, 0.1375201, 0.3073508]),
    )


def sample(src):
    records = {}
    for name in ("close141", "Yar", "bay166", "bay168", "bay170", "bay172"):
        if not all(Path(k, name + ".jpg").is_file() for k in src):
            continue
        raw = np.stack(
            [cv2.imread(str(Path(k, name + ".jpg")))[..., ::-1] for k in src], -2
        )
        p = controls[name]
        h, a, u = angle(p)
        mask = classify(p, (raw.max((2, 3)) > 12))["air"]
        tr = {}
        for i in range(36, 0, -4):
            m = mask & (h > i - 3) & (h < i + 1)
            if m.sum() < 116:
                continue
            mid = raw[m].astype("f")
            tr[i] = np.stack([np.quantile(mid, q, axis=0) for q in (0.15, 0.50, 0.85)])
            lo = tr[i][0].round().astype(int)
            line = " ".join(",".join(str(t) for t in v) for v in lo)
            print(name, i, round(a[m].mean()), round(u[m].mean(), 2), line)
        records[name] = {k: v.round(2).tolist() for k, v in tr.items()}
    save(Path(src[-1], "sky-angles.json"), records)


if __name__ == "__main__":
    sample(["reference", *sys.argv[1:]])
