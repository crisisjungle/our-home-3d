"""A different exposure of V21 used only for comparison and measurement.

Project its own post lines, using a separate four-corner initialisation.
The narrower photo and this one were taken seconds apart. The two SIFT
sets are not independent observations of the building's absolute scale.
"""

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from calibrate import pairs, strips, window
from measure import (
    SILL,
    camera,
    flat,
    homogeneous,
    image,
    project,
    read,
    source,
    stats,
    unproject,
    write,
)


def outside():
    im = image(source(39))
    marks = np.array([[10, 535], [425, 469], [358, 111], [88, 210]], float)
    h = cv.getPerspectiveTransform(
        np.float32([[0, 0], [12, 0], [12, 10], [0, 10]]), np.float32(marks * im.shape[1] / 500)
    )
    obs = strips(h, im)
    for _ in range(3):

        def residual(x, obs=obs):
            projected = homogeneous(np.r_[x, 1.0].reshape(3, 3), obs[:, 1:3])
            return np.sum((projected - obs[:, 5:7]) * obs[:, 7:9], 1)

        result = least_squares(residual, h.ravel()[:8], loss="soft_l1", f_scale=3.0)
        h = np.r_[result.x, 1].reshape(3, 3)
        obs = strips(h, im)
    seed = np.r_[5.5, 1.45 - SILL, 10, 0.4, 0.59, 0.0, 3759.0, 1632.0, 2464.0, -0.046]
    p, err = window(39, obs, seed)
    _, u, v = pairs(source(40), source(39), 2480, 2480, 0.74, 12)
    a = unproject(camera(40), u * 3264 - 0.5)
    b = unproject(p[:10], v * 3264 - 0.5)
    control = (np.abs(a[:, 0]) < 4.78) & (a[:, 1] > 0) & (a[:, 1] < 12.8)
    residuals = np.linalg.norm((a - b)[control], axis=1)
    print("39 reference only", p[:10].round(4), stats(residuals * 1000))
    assert err["reserved"][1] < 3.2 and np.median(residuals) < 0.032
    return {
        "camera": p[:10].round(9).tolist(),
        "profiles": err,
        "cross_difference_mm": stats(residuals * 1000).tolist(),
    }


def eden():
    world = []
    pixels = []
    for c, data in read("genesis").items():
        for x in np.linspace(0.223, 0.77, 5):
            for y in np.linspace(0.10, 0.91, 5):
                v = flat([int(c) - 1 + x, y])
                q = homogeneous(np.array(data["transform"]), v)
                if q[0] < 948:
                    world.append(v)
                    pixels.append(q)
    start = np.r_[-1.45, 1.61 - SILL, 7.083, 0.0, 0.495, 0.008, 4000.0, 480.0, 247.0, 0]
    sd = np.r_[0.95, 0.14, 0.041, 0.13, 0.121, 0.074, 1100.0, 236.0, 115.0, 0.06]
    screen = np.array(pixels)

    def cost(p):
        return np.r_[(project(p, world) - screen).ravel() / 3.0, (p - start) / sd]

    p = least_squares(cost, start, loss="soft_l1").x
    distances = np.linalg.norm(project(p, world) - screen, axis=1)
    print("Macro projection", p.round(4), stats(distances))
    assert np.median(distances) < 5
    return {"camera": p.round(9).tolist(), "surface_fit": stats(distances).tolist()}


if __name__ == "__main__":
    write("validation", {39: outside(), 7: eden()})
