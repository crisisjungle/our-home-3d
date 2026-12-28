"""Static, hidden parts of the upper basalt return.

The broad elevation grid cannot store a vertical or overhanging wall.
Its dry hillside stays behind the front and meets it below the moss.
The final part of the approach is left alone. This is an inferred section,
in a horizontal frame rotated 45 degrees about E6 N-22.
"""

import numpy as np

from banks import smooth

INV = np.sqrt(0.5)
U0 = -9.0
U1 = 11.0
PITCH = 0.0625
# Along-course distance, outward distance at the main layer, estimated
# turf lip, foot of the exposed rock band. Between photographed points
# these values close the surface. They do not describe measured strata.
LINE = np.array(
    [
        [-9.0, 3.86, 18.71, 13.98],
        [-8.46, 4.12, 18.97, 13.67],
        [-8.0, 3.4, 19.58, 13.36],
        [-7.46, 3.18, 19.82, 13.14],
        [-7.04, 3.06, 20.13, 13.05],
        [-6.52, 2.73, 20.28, 13.04],
        [-6.17, 2.11, 20.23, 13.18],
        [-5.86, 1.74, 20.86, 13.37],
        [-5.32, 1.51, 21.81, 13.72],
        [-4.97, 1.43, 22.08, 13.9],
        [-4.37, 1.26, 21.92, 14.43],
        [-3.77, 1.16, 21.64, 14.31],
        [-3.4, 0.86, 21.59, 14.17],
        [-3.06, 0.38, 21.9, 14.25],
        [-2.8, 0.19, 21.94, 14.02],
        [-2.51, -0.34, 22.14, 14.35],
        [-2.18, -0.52, 22.22, 14.92],
        [-1.82, -0.75, 22.11, 15.04],
        [-1.44, -0.91, 21.93, 14.94],
        [-1.13, -1.28, 21.76, 15.06],
        [-0.65, -1.4, 21.54, 15.02],
        [0.0, -1.4, 21.32, 15.13],
        [0.51, -1.59, 21.53, 15.61],
        [0.92, -1.34, 21.38, 15.94],
        [1.37, -1.14, 21.22, 16.14],
        [1.94, -0.48, 20.98, 16.04],
        [2.41, -0.14, 20.76, 15.91],
        [2.86, 0.05, 20.47, 15.84],
        [3.28, 0.18, 20.48, 15.8],
        [3.74, 0.26, 20.98, 16.02],
        [4.02, 0.11, 21.18, 16.35],
        [4.41, -0.14, 21.26, 16.46],
        [4.76, -0.29, 21.11, 16.55],
        [5.04, -0.32, 20.96, 16.81],
        [5.43, -0.48, 20.71, 16.94],
        [5.84, -0.44, 20.56, 17.05],
        [6.32, -0.53, 20.08, 17.18],
        [6.89, -0.61, 19.72, 17.19],
        [7.38, -0.39, 19.32, 17.07],
        [7.77, -0.19, 19.23, 17.01],
        [8.21, 0.11, 19.06, 16.8],
        [8.76, 0.49, 18.96, 16.7],
        [9.24, 0.84, 18.45, 16.45],
        [10.0, 1.18, 17.41, 16.27],
        [11.0, 1.94, 16.8, 16.03],
    ]
)


def section(u):
    return tuple(np.interp(u, LINE[:, 0], LINE[:, j]) for j in (1, 2, 3))


def station(e, n):
    return (e - n - 28) * INV, (e + n + 16) * INV


def en(u, v):
    return 6 + (u + v) * INV, -22 + (v - u) * INV


def cut(e, n, z):
    u, v = station(e, n)
    front, _, base = section(u)
    # Leave a contact line across the lower talus. Keep the ground cut
    # wholly behind the face and above the independently fitted pool.
    drape = v - front
    a = smooth(-6.04, -3.82, u) * smooth(11.16, 7.62, u)
    a *= smooth(-1.81, -0.91, drape) * smooth(6.04, 3.25, drape)
    a *= smooth(-13.9, -17.49, n)
    target = (
        base
        - 0.57 * drape
        + 0.089 * np.sin(3.62 * u + 1.76 * v)
        + 0.1 * np.cos(2.11 * v - 0.73 * u)
    )
    return z + a * np.minimum(0.0, np.maximum(11.48, target) - z)
