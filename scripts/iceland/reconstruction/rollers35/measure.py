"""Compare a 108-frame recording of southedge and the stabilised Donal clip."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from jets_motion import study
from register import CLIP, FRAME, WORK, reference

cv2.setNumThreads(2)
cv2.setRNGSeed(315)
N = 108
# Pixel values use 1120 by 630, left 0 top 450.
boxes = {
    "foambed": [473, 452, 840, 557],
    "drain": [321, 378, 572, 458],
    "center": [562, 369, 746, 467],
    "left": [226, 333, 357, 385],
    "edge": [931, 530, 1039, 592],
    "top": [623, 262, 905, 310],
    "clear": [416, 330, 557, 377],
    "crest": [819, 326, 926, 451],
}
probes = [
    (413, 420),
    (513, 451),
    (629, 464),
    (704, 454),
    (619, 545),
    (751, 524),
    (852, 534),
    (948, 561),
    (780, 287),
    (888, 402),
]


def seq(name):
    video = str(CLIP if name == "ref" else Path(name) / "survey.mp4")
    v = cv2.VideoCapture(video)
    out = []
    poses = []
    if name == "ref":
        base = cv2.imread(str(FRAME), 0)
        mask = np.zeros_like(base)
        mask[480:660, 32:1630] = 255
        mask[670:920, 1250:1690] = 255
        mask[210:480, 417:1340] = 255
        anchors = cv2.goodFeaturesToTrack(base, 820, 0.002, 14, mask=mask, blockSize=7)
    for i in range(N):
        ok, a = v.read()
        if not ok:
            raise ValueError(f"truncated recording after {i} frames")
        a = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
        if name == "ref":
            y, s, e = cv2.calcOpticalFlowPyrLK(
                base, a, anchors, None, winSize=(27, 27), maxLevel=3
            )
            keep = ((s > 0) & (e < 6)).ravel()
            M, ids = cv2.estimateAffinePartial2D(
                anchors[keep], y[keep], method=cv2.RANSAC, ransacReprojThreshold=1.8
            )
            xy = anchors[keep][:, 0]
            err = np.linalg.norm(xy @ M[:, :2].T + M[:, 2] - y[keep][:, 0], axis=1)
            poses.append(
                [
                    int(i),
                    int(ids.sum()),
                    round(float(np.median(err)), 2),
                    *M.ravel().tolist(),
                ]
            )
            M[:, 2] += 450 * M[:, 1]
            a = cv2.warpAffine(
                a,
                M,
                (1120, 630),
                flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REPLICATE,
            )
        elif a.shape == (1080, 1920):
            a = a[450:, :1120]
        assert a.shape == (630, 1120), (name, a.shape)
        out.append(a.copy())
    v.release()
    if name == "ref":
        np.savetxt(WORK / "steady.tsv", poses)
    assert len(out) == N
    return np.stack(out)


def score(name):
    v = seq(name)
    ret = {"frames": len(v), "regions": {}, "probes": {}}
    for key, (x, y, u, w) in boxes.items():
        a = v[:, y:w, x:u].astype("f")
        r = np.mean(np.abs(np.diff(a, axis=0)))
        ret["regions"][key] = np.round(
            [
                a.mean(),
                100 * (a > 149).mean(),
                r,
                np.std(a, axis=0).mean(),
                *np.percentile(a, [5, 95]),
            ],
            2,
        ).tolist()
    for x, y in probes:
        a = v[:, y - 55 : y + 55, x - 53 : x + 53].astype("f")
        a = np.clip(a - a.mean(0), -47, 47)
        t = study(a, 26.5, 27.5, 11, 9)
        ret["probes"][f"{x},{y}"] = [
            [h["accepted"], round(2 * h["cx"][1], 3), round(2 * h["cy"][1], 3)]
            for h in t
        ]

    return ret


if __name__ == "__main__":
    reference()
    values = {"Donal": score("ref")}
    for folder in sys.argv[1:]:
        src = Path(folder)
        info = json.loads((src / "survey.json").read_text())
        assert not info["errors"] and info["flow"] == 2 and info["fps"] == 30
        assert info["frame"] == N and "southedge" in info["info"]
        assert "hidden" in info["platform"]
        view = json.loads(Path(__file__).with_name("views.json").read_text())[
            "southedge"
        ][0]
        np.testing.assert_allclose(
            info["info"]["southedge"]["start"], view, atol=1.0e-6
        )
        values[str(folder)] = score(folder)
    for key in ("regions", "probes"):
        for region in values["Donal"][key]:
            print(
                region,
                [
                    v[key][region] if key == "regions" else v[key][region][0]
                    for v in values.values()
                ],
            )
    (WORK / "scores.json").write_text(json.dumps(values, indent=2) + "\n")
