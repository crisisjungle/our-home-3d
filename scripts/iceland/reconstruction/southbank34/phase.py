import json
import sys
from pathlib import Path

import cv2
import numpy as np

cv2.setNumThreads(2)


def read(d, k):
    dst = Path("qa") / d if isinstance(d, str) else d
    x, y, w, h = (971, 543, 552, 288) if k == 68 else (797, 442, 696, 297)

    def get(f):
        return cv2.imread(str(f), cv2.IMREAD_GRAYSCALE)[y : y + h, x : x + w].copy()

    if dst.name == "real":
        return np.array([get(dst / f"sod{k}.jpg")], dtype="f")
    meta = json.loads((dst / "survey.json").read_text())
    return np.array(
        [
            get(dst / (f"sod{k}" + ("" if i == 0 else f"-{i}") + ".jpg"))
            for i in range(meta["info"][f"sod{k}"]["count"])
        ],
        dtype="f",
    )


def measure(a):
    # Erode camera margins. Compare transverse distribution in the
    # central 80 percent, not the extreme edge of the frame.
    l = round(0.22 * a.shape[2])
    f = a[:, :, l:-21]
    hist = [round(float(v.mean())) for v in np.array_split(a, 14, axis=2)]
    down = lambda b: np.array([cv2.GaussianBlur(p, (11, 11), 1.61) for p in b], dtype="f")
    residual = f - down(f)
    out = {
        "line": hist,
        "mean": f.mean(),
        "std": f.std(),
        "white": (f > 185).mean(),
        "detail": residual.std(),
        "x": np.abs(np.diff(f, axis=2)).mean(),
        "y": np.abs(np.diff(f, axis=1)).mean(),
    }
    if len(a) > 1:
        # Link released features in 43 px bands. Remove static structure.
        m = f[:, 20:-20].copy()
        m -= m.mean(axis=0)
        n = down(m)
        shifts = []
        for y in range(8, 171, 49):
            dy = []
            dx = []
            cc = []
            neg = []
            t = range(len(n) - 1)
            for i in t:
                for x in range(26, n.shape[2] - 105, 64):
                    q = n[i, y : y + 47, x : x + 56]
                    p = n[i + 1, y - 8 : y + 47 + 68, x - 21 : x + 56 + 27]
                    if q.std() < 4 or p.shape[0] < 60:
                        continue
                    c = cv2.matchTemplate(p, q, cv2.TM_CCOEFF_NORMED)
                    v = cv2.minMaxLoc(c)
                    dx.append(v[3][0] - 21)
                    dy.append(v[3][1] - 8)
                    cc.append(v[1])
                    neg.append(min(0.9, c[:9].max()))
            idx = np.array(cc) > 0.43
            shifts.append(
                [round(float(np.median(np.asarray(u)[idx])), 2) for u in [dx, dy, cc, neg]]
                + [int(idx.sum()), len(idx)]
            )
        out.update(
            pixelSTD=np.std(f, axis=0).mean(), frameSTD=f.mean(axis=(1, 2)).std(), flow=shifts
        )
    return {k: round(float(v), 4) if type(v) != list else v for k, v in out.items()}


if __name__ == "__main__":
    for k, flow in [(68, 1), (137, 2)]:
        for d in sys.argv[1:]:
            src = Path("work/tides34/real") if d == "real" else Path("qa") / (d + "-r" + str(flow))
            if not src.exists():
                continue
            a = measure(read(src, k))
            if d == "real":
                ref = np.array(a["line"])
            a.update(error=round(float(np.abs(ref - np.array(a["line"])).mean()), 2))
            if d != "real":
                (src / "measure.json").write_text(json.dumps(a, indent=1))
            print(
                k,
                d,
                "mean,std,white,detail,x,y,pixelSTD,frameSTD,err",
                *[round(a[x], 2) for x in a if x not in ("flow", "line")],
            )
            if "flow" in a:
                print(" flow(px)", *a["flow"])
