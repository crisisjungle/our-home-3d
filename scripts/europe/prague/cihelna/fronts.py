"""Check the west side of the brickworks court against municipal panoramas.

The upper building is 77694 (W1). The small store, its return and the
single-storey annex are IPR 77079 (W2,W3,W4). Positions in metres. Screen
observations are in 1840 x 1252 crops of a 920 x 672 canvas at device scale 2.
Do not apply a simple pinhole fit at this field of view. Six orientations
constrained the lens, of which four contain most of the target windows.
Ray model: the screen radius is f (1+d) sin(angle) / (cos(angle)+d).
Stored orientation, principal row, radial coefficient were fitted with
shared features, independently of the 3D structures. The positions below
are marks before final detailing. This is a consistency check within
one panorama. Other headings show the same surfaces from the same spot.
"""

from pathlib import Path
import sys, json
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.optimize import least_squares

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from registration import project
from museum import local

W1 = ([-99.4, -156.25], [-102.7, -172.95])
W2 = ([-101.4, -180.85], [-93.65, -188.4])
W3 = ([-93.65, -188.4], [-86.05, -207.75])
W4 = ([-104.6, -178.3], [-101.4, -180.85])
x1 = np.array([3.115, 6.489, 10.58, 14.01])


def model(f, u, y, v):
    x, z = local(*f, u, v)
    return [x, y, z]


def world(a, b, f=W1, v=-0.364):
    return np.array([model(f, x, h, v) for h in b for x in a])


params = np.array(
    [
        [-152.0, 0.1, 0.0, 433.513236, 672.629526, 0.185092],
        [-137.100177, 34.06354, 0.009005, 475.460637, 579.166941, 0.186914],
        [-84.777912, 23.107835, -0.246898, 474.825315, 580.176642, 0.188379],
        [-15.812691, 23.127028, -0.54586, 472.002045, 580.366681, 0.185293],
        [-113.094799, 36.433529, 0.155444, 475.682479, 582.807029, 0.182635],
        [-84.106935, 23.177434, -0.060257, 475.334041, 582.674522, 0.186896],
    ]
)
points = {
    "w1": world(x1, [17.584, 13.903, 10.227], v=-0.713),
    "w2": world([1.872, 4.20, 6.60, 8.86], [12.376], W2, v=-0.583),
    "low": np.array(
        [
            model(W2, u, y, -0.592)
            for u, y in [(1.855, 8.608), (4.167, 8.612), (6.576, 8.363), (8.894, 8.986)]
        ]
    ),
    "e1": world([0.0, 17.023], [19.301], v=0.103),
    "e2": np.array([model(W2, u, y, 0.026) for u, y in [(-0.44, 13.641), (10.8197, 13.698)]]),
    "w4": np.array([model(W4, u, y, -0.14) for u, y in [(1.076, 8.398), (2.875, 8.214)]]),
    "w3": world([1.518, 2.806, 6.647, 10.235, 11.569, 14.651, 17.595, 18.952], [12.445], W3, v=-0.57),
}


def combine(**data):
    P = []
    Q = []
    names = []
    for k, uv in data.items():
        for i, co in enumerate(uv):
            if co is not None:
                P.append(points[k][i])
                Q.append(co)
                names.append(k + ":" + str(i))
    return np.array(P), np.array(Q), np.array(names)


def view(key, a, offset, scale=1, **data):
    P, Q, names = combine(**data)
    return (key, a, P, Q * scale + offset, names)


fits = [
    view(
        "faces/p0",
        -151,
        [849, 132],
        w1=[
            [75, 335],
            [130, 306],
            [221, 254],
            [333, 196],
            [74, 416],
            [130, 403],
            [221, 373],
            [337, 338],
            [73, 502],
            [127, 493],
            [222, 488],
            [337, 478],
        ],
        e1=[[31, 321], [455, 35]],
    ),
    view(
        "return/p0",
        -134,
        [630, 430],
        w1=[
            [181, 212],
            [239, 190],
            [322, 157],
            [414, 127],
            [166, 297],
            [230, 288],
            [326, 261],
            [431, 237],
            [155, 402],
            [220, 396],
            [330, 390],
            [451, 380],
        ],
        e1=[[137, 191], [482, 37]],
    ),
    view(
        "return/p5",
        -93,
        [0, 252],
        4 / 3,
        w1=[
            [179, 90],
            [286, 105],
            [402, 124],
            [498, 138],
            [99, 181],
            [227, 197],
            [365, 214],
            [473, 227],
            [25, 304],
            [155, 311],
            [323, 325],
            [447, 334],
        ],
        e1=[[101, 28], [580, 105]],
        w2=[[875, 253], [967, 228], [1091, 197], [1238, 153]],
        low=[[902, 365], [1009, 358], [1166, 380], [1335, 316]],
        e2=[[796, 219], [1288, 49]],
        w4=[[744, 386], [790, 396]],
    ),
    view(
        "return/p8",
        -37,
        [395, 472],
        w2=[[188, 103], [306, 117], [411, 133], [497, 142]],
        low=[[145, 263], [283, 271], [401, 307], [501, 276]],
        w3=[[575, 166], [604, 171], [650, 190], [681, 205], [694, 210], [712, 216]],
        e2=[None, [551, 82]],
    ),
]


def sphere(i, directions):
    a, b, r, f, cy, d = params[i]
    _, z, y = project([0, 0, 0, a, b, r, f], [[1, 1, 1]])
    n = directions
    x = np.cross(z, y)
    return np.c_[n @ x, -n @ y] * f * (1.0 + d) / (n @ z + d * np.linalg.norm(n, axis=1))[:, None] + [
        920,
        cy,
    ]


def solve():
    initial = np.r_[-90.3, 8.55, -177.285, np.zeros(3)]
    settings = np.array([2.5, 0.148, 2.5, 6.0, 4.0, 1.1])

    def error(p):
        R = Rotation.from_rotvec(p[3:] * np.pi / 180)
        for i, (k, a, P, Q, names) in enumerate(fits):
            uv = sphere(i, R.inv().apply(P - p[:3]))
            yield i, Q, uv, names

    def resid(p):
        terms = []
        for i, Q, uv, names in error(p):
            if i != 2:
                continue
            a = np.array([k.startswith(("w1", "w2")) for k in names])
            terms.extend((uv - Q)[a].ravel() / 4.0)
        return np.r_[terms, (p - initial) / settings]

    p = least_squares(resid, initial, loss="soft_l1").x
    R = Rotation.from_rotvec(p[3:] * np.pi / 180)
    print("eye and rotation", p.round(5))
    for i, Q, uv, names in error(p):
        ok = np.array([k.startswith(("w1", "w2")) for k in names])
        delta = np.linalg.norm(uv[ok] - Q[ok], axis=1)
        print(
            i,
            "match" if i == 2 else "crosscheck",
            len(delta),
            "median, p90, max px",
            np.percentile(delta, [50, 90, 100]).round(2),
        )
    return p[:3], R


def look(eye, R, i):
    a, b, r, f, cy, d = params[i]
    _, z, y = project([0, 0, 0, a, b, r, f], [[1, 1, 1]])
    z, y = R.apply([z, y])
    return dict(
        eye=eye.round(5).tolist(),
        target=(eye + 10 * z).round(6).tolist(),
        up=y.round(6).tolist(),
        sky=2 if i == 3 else 0,
        fov=[66, 65, 78, 64][i],
        w=1376,
        h=844,
        reference="brickBare",
        flag=False,
    )


if __name__ == "__main__":
    eye, R = solve()
    if len(sys.argv) > 1:
        Path(sys.argv[1]).write_text(json.dumps({i: look(eye, R, i) for i in range(4)}))
