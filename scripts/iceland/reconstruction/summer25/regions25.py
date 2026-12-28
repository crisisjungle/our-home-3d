"""Report display-space stats by geographic terrain band and sky elevation."""

import sys
from pathlib import Path

import cv2
import numpy as np
from measure import classify
from surface24 import colours, controls, masks, samples, vector
from views24 import save

cv2.setNumThreads(2)


def report(tags):
    cols = ["reference", *tags]
    names = (
        "close141",
        "Yar",
        "bay170",
        "bay168",
        "bay172",
        "bay166",
        "ship78",
        "south81",
        "west65",
    )
    metrics = {}
    for key in names:
        if not all(Path(t, key + ".jpg").is_file() for t in cols):
            continue
        print(key)
        raw = [cv2.imread(str(Path(t, key + ".jpg"))) for t in cols]
        keep = np.all(np.stack([q.max(2) > 8 for q in raw]), 0)
        items = classify(controls[key], keep)
        values = np.stack([colours(m) for m in raw], axis=-2)
        results = {q: vector(values[a]) for q, a in items.items()}
        xyz, norm, v = samples(key, tags[0], tags[1:])
        if len(xyz):
            areas = masks(xyz, norm)
            e, n, h = xyz.T
            active = (n > 516) & (n < 1415) & (e < 461) & (e > -63)
            for zone, lo, hi in [
                ("base", 42, 146),
                ("wall", 152, 282),
                ("peak", 280, 461),
            ]:
                a = (h > lo) & (h < hi) & active
                dot = norm @ np.array([-0.941607, 0.1375201, 0.3073508])
                areas["light_" + zone] = a & (dot > 0.43)
                areas["shade_" + zone] = a & (dot < 0.084)
                areas["south_" + zone] = a & (dot >= 0.084) & (dot <= 0.43)
            results.update(
                {q: vector(v[a]) for q, a in areas.items() if a.sum() >= 125}
            )
        for name, b in results.items():

            def pretty(a):
                return "/".join(str(int(i)) for i in np.rint(a))

            print(name, *[pretty(a) for a in b])
        metrics[key] = {q: b.round(2).tolist() for q, b in results.items()}
    save(
        Path(tags[-1], "regions.json"),
        {
            "tags": cols,
            "rows": ["Y", "G-R", "B-R", "Y10", "Y90", "range", "sigma"],
            "views": metrics,
        },
    )


if __name__ == "__main__":
    report(sys.argv[1:])
