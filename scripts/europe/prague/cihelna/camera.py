"""Cihelná embankment. Refine the historic fit of Mixkit 27452, frame 18.

Digitisations at 1024 × 576. A mark is a feature, not a statistically
independent sample. The upper window row shares a level. Positions near
the tower shadow and masonry corners carry less weight. See sources.md.
"""
import numpy as np
from scipy.optimize import least_squares

R1 = ([-94.95, -143.45], [-78.1, -153.05])
R2 = ([-78.1, -153.05], [-61.9, -166.3])
R3 = ([-61.9, -166.3], [-56, -177.75])
R4 = ([-56, -177.75], [-51.9, -185.75])
R5 = ([-79.25, -207.75], [-78.2, -256.90])
RT = ([-62.2, -170.3], [-60., -174.7])
TRAIN = """south west cross white black window1 window4 window7 window10
window12 window16 woodTop woodLeft woodRight brick0 brick1 brick3
brick6 brick9 brick11 brick13""".split()


def world(frame, u, y, v=0.):
    a, b = frame
    e = np.subtract(b, a)
    e /= np.linalg.norm(e)
    x, z = a + e * u + e[::-1] * [-v, v]
    return [float(x), y, float(z)]


def landmarks(towers):
    features = {}

    def record(tag, xyz, u, v, sigma):
        features[tag] = (xyz, [u, v], sigma)

    for tag, xy in dict(south=[352, 36], west=[317, 65], cross=[400, 63],
                        apse=[459, 104], white=[603, 108], white2=[631.6, 111],
                        black=[977.9, 109.6], green=[107.7, 141.3]).items():
        record(tag, towers[tag], *xy, 2)
    # Cihelná 548/4. Orthogonal strip along R5 sampled at .032 m with
    # .75 m of padding on each side. The 16 bays are divided 5 + 6 + 5.
    centres = [106, 188, 269, 351, 433, 555, 641, 751, 840, 948, 1035,
               1156, 1237, 1319, 1401, 1484]
    windows = [(467.7, 259.1), (485.9, 259.), (502.6, 258.6), (520.6, 258.9),
               (538.3, 258.7), (564.1, 259.6), (582.8, 260.3), (605.4, 260.7),
               (623.8, 260.1), (645.9, 260.5), (663.1, 260.3), (687., 260.8),
               (703.3, 260.9), (719.3, 260.6), (735.6, 261.), (751.7, 261.2)]
    for j, (k, xy) in enumerate(zip(centres, windows)):
        u = (k + .5) * .032 - .75
        # Relative to the 2009 eave, the 2023 cloud is about .47 m
        # behind the edge, except for the projecting central six bays.
        v = -.335 if 5 <= j < 11 else -.47
        record(f'window{j+1}', world(R5, u, 18.654, v), *xy, 1.45)
    # The lower row and all roof corners are kept out of the solve.
    for j, u, v in [(3, 502.5, 286.9), (5, 540., 291.5), (9, 622.8, 287.6),
                    (11, 663.1, 290.9), (13, 703.6, 291.6), (15, 735.9, 291.4)]:
        (x, _, z), _, _ = features[f'window{j}']
        record(f'arch{j}', [x, 14.295, z], u, v, 1.79)
    record('leftwall', world(R5, .3, 22.14, .26), 453, 232.6, 2.5)
    record('rightwall', world(R5, 48.96, 22.14, .15), 764.8, 235.2, 2.5)
    record('ridge', world(R5, 8.4, 26.55, -8.19), 486, 204, 3.25)
    record('woodTop', [-62.838, 19.771, -173.444], 239.5, 237.9, 3.6)
    record('woodLeft', world(RT, -.037, 18.04, -.25), 219, 248.5, 2.3)
    record('woodRight', world(RT, 4.956, 18.04, -.25), 259.2, 249, 2.3)
    record('corner', world(R4, 8.986, 9.59, .04), 376, 325, 3)
    # Brickworks. The lip of the terrace only partially exposes this row.
    brick = [(R1, 12.37, 3.5, 339), (R1, 15.57, 19.7, 339),
             (R1, 18.83, 43.5, 339), (R2, 2.55, 59, 338),
             (R2, 6.1, 87, 338), (R2, 9.3, 105, 337),
             (R2, 12.4, 123, 337), (R2, 18.16, 168, 336),
             (R3, 1.65, 199.5, 336.5), (R3, 5.87, 238, 336),
             (R3, 10.13, 275, 335.2), (R4, 2.42, 319, 334.6),
             (R4, 5.52, 341, 334), (R4, 7.6, 363, 334.7)]
    for j, (f, u, x, y) in enumerate(brick):
        depth = -.14 if f is R1 else -.33 if f is R2 else -.385
        record(f'brick{j}', world(f, u, 8.36, depth), x, y, 2.3)
    return features


def river_camera(baseline, project, towers):
    features = landmarks(towers)
    marks = TRAIN + [tag for tag in features if tag not in TRAIN]
    xyz, uv, sigma = (np.array(a) for a in zip(*(features[k] for k in marks)))
    initial = np.array(baseline['pos'])
    n = len(TRAIN)

    def residual(p):
        xy = project(p, xyz[:n])[0]
        return np.r_[((xy - uv[:n]) / sigma[:n, None]).ravel(),
                     (p - initial) / [55, 4, 45, 12, 2, .8, 150]]

    p = least_squares(residual, initial, loss='soft_l1', max_nfev=2000).x
    xy, axis, up = project(p, xyz)
    old = np.linalg.norm(project(initial, xyz)[0] - uv, axis=1)
    errors = np.linalg.norm(xy - uv, axis=1)
    assert len(set(marks)) == len(marks) == 51 and n == 21

    def rms(q):
        return float(np.sqrt(np.mean(q ** 2)))

    def metrics(q):
        return dict(n=len(q), rms=rms(q), median=float(np.median(q)),
                    max=float(np.max(q)))

    return dict(frame=18, seconds=.601, p=list(p[:3]), look=list(p[:3] + axis * 500),
                up=list(up), fov=float(np.degrees(2 * np.arctan(288 / p[6]))), pos=list(p),
                **metrics(errors[:n]), withheld=metrics(errors[n:]),
                prior=dict(fit=metrics(old[:n]), withheld=metrics(old[n:])),
                points={tag: dict(picked=uv[i].tolist(), projected=xy[i].tolist(),
                                  error=errors[i], fit=i < n)
                        for i, tag in enumerate(marks)})
