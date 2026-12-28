"""Compare survey frames with WebGL at equal pixel dimensions.
Use no post-render alignment transform. Photo 19 by Darafsh is from
a different angle and supplies no texture to this window.
"""

import cv2 as cv
import numpy as np

from baseline import QA, read


def check():
    results = []
    for item in read("pairs"):
        name = item["key"] + ".jpg"
        raw = cv.imread(str(QA / name), 0)
        rendered = cv.imread(str(QA / "qa" / name), 0)
        assert raw.shape == rendered.shape == tuple(reversed(item["frame"]))
        sift = cv.SIFT_create(nfeatures=9000, contrastThreshold=0.02)
        (a, d), (b, e) = [sift.detectAndCompute(im, None) for im in [raw, rendered]]
        candidate = cv.BFMatcher().knnMatch(d, e, k=2)
        rev = cv.BFMatcher().knnMatch(e, d, k=2)
        base = [
            i
            for i, j in candidate
            if i.distance < 0.704 * j.distance and rev[i.trainIdx][0].trainIdx == i.queryIdx
        ]
        u = np.float32([a[i.queryIdx].pt for i in base])
        v = np.float32([b[i.trainIdx].pt for i in base])
        distance = np.linalg.norm(v - u, axis=1)
        median, high = np.percentile(distance, [50, 90])
        print(item["key"], len(base), "median", round(median, 3), "p90", round(high, 3))
        results.append([item["key"], len(base), round(median, 3), round(high, 3)])
        assert len(base) > 350 and median < 2.5 and high < 6.5
        if name == "southGospelStudy.jpg":
            assert len(base) > 1100 and high < 4.6

    # The video controls are on the existing walking route. The centre
    # of the white aperture and its coloured neighbour must be distinct.
    for t in [2192, 2196]:
        key = f"film{t}.jpg"
        a = cv.imread(str(QA / "qa" / key))
        assert a.shape[:2] == (491, 873)
        q = read("validation")["film"][str(t)]
        x, y = np.mean(q["projected_fourth"], axis=0).astype(int)
        core = a[y - 12 : y + 13, x - 12 : x + 13].astype(float)
        other = a[y - 12 : y + 13, x + 54 : x + 79].astype(float)
        print(
            key,
            "white core",
            core.mean(axis=(0, 1)).round(2),
            "next light",
            other.mean(axis=(0, 1)).round(2),
        )
        assert core.mean() > 185 and other.mean() + 43 < core.mean()
    import json

    (QA / "rendered.json").write_text(json.dumps(results, indent=2))


if __name__ == "__main__":
    check()
