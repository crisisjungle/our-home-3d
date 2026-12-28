"""Match legacy controls pixel by pixel and report independent frame differences."""

import json
from pathlib import Path

import cv2
import numpy as np

cv2.setNumThreads(2)


def read(p):
    return json.loads(Path(p).read_bytes())


def grade():
    views = read("guard.json")
    a, b = [read(k + "/survey.json") for k in ("guard0", "guard5")]
    assert a == b and not a["errors"]
    assert a["frame"] == len(views) == 40
    results = {}
    for name in views:
        t0, t5 = [Path(k, name + ".jpg") for k in ("guard0", "guard5")]
        before, after = [cv2.imread(str(t)) for t in (t0, t5)]
        d = cv2.absdiff(before, after)
        avg = float(d.mean())
        peak = int(d.max())
        high = int(np.percentile(d, 99.9))
        exact = t0.read_bytes() == t5.read_bytes()
        if avg > 0.001:
            print(name, round(avg, 5), peak, high)
        results[name] = [round(avg, 7), peak, high, exact]
    out = {
        "poses": len(views),
        "bitIdentical": sum(v[-1] for v in results.values()),
        "maxMean": max(v[0] for v in results.values()),
        "columns": ["mean", "max", "P99.9", "identical"],
        "difference": results,
    }
    print("all", out["poses"], out["bitIdentical"], out["maxMean"])
    for i in range(5):
        q = [v for k, v in results.items() if k.endswith(str(i))]
        print(
            i, sum(k[-1] for k in q), "max", max(k[0] for k in q), max(k[1] for k in q)
        )
    Path("guard-results.json").write_text(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    grade()
