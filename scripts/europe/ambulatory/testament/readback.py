"""Compare ten real frames with WebGL output at equal pixel dimensions.
No alignment transform is fitted to the scene captures. Four surfaces
are in part shared with the images. The wider 2016 photograph is reserved.
"""

import cv2 as cv
import numpy as np

from measure import QA, read


def check():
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
        assert len(base) > 700 and median < 2.4 and high < 5.7
        if name == "northInscriptionStudy.jpg":
            assert len(base) > 1800 and high < 2.6


if __name__ == "__main__":
    check()
