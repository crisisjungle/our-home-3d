"""Surface beneath Park Cihelná after the restoration.

IPR 2023 mesh, at 34 mm pitch before rejection of crowns / movable objects.
Do not flatten the entrance between the two parcels. Match the lane there.
The clear strip of beach below the stairs and the two groves at each
end also touch this mesh. Never use a tree-top height as a foot level.
"""

from pathlib import Path
import json, sys
import numpy as np
from scipy.sparse import diags, coo_matrix
from scipy.sparse.linalg import spsolve
from scipy.ndimage import median_filter
from scipy.interpolate import LinearNDInterpolator
from hill_ipr import data
from arsenal import surface

x0, z0, x1, z1 = -110, -337, -13, -225
step = 0.5
X, Z = np.meshgrid(np.arange(x0, x1 + step, step), np.arange(z0, z1 + step, step))


def base():
    raw, meta, start = data()
    g = meta["meshes"]["terrain"]
    vs = (
        np.frombuffer(raw, "<i2", count=3 * g["count"], offset=start + g["pos"])
        .reshape(3, -1)
        .cumsum(1, dtype=np.int16)
        .T
    )
    v = vs / [g["scale"], 100, g["scale"]]
    mask = (v[:, 0] > x0 - 16) & (v[:, 0] < x1 + 194) & (v[:, 2] > z0 - 22) & (v[:, 2] < z1 + 86)
    coords = v[mask][:, [0, 2]]
    return LinearNDInterpolator(coords, v[mask, 1])(X, Z)


def fair():
    a = np.arange(X.size).reshape(X.shape)
    h = np.r_[
        np.stack([a[:, :-2], a[:, 1:-1], a[:, 2:]], 2).reshape(-1, 3),
        np.stack([a[:-2], a[1:-1], a[2:]], 2).reshape(-1, 3),
    ]
    A = coo_matrix(
        (np.tile([1.0, -2.0, 1.0], len(h)), (np.repeat(np.arange(len(h)), 3), h.ravel())),
        shape=(len(h), a.size),
    ).tocsr()
    return (A.T @ A).tocsc()


def fit():
    table = np.load("heightPark.npz")["y"].astype("f4") * 0.001
    # Median in a close neighbourhood, with a test sample on every fifth
    # tile. Fixed street and shoreline positions still constrain the fill.
    block = np.array(
        [
            surface(X + dx, Z + dz, table)
            for dx in np.arange(-0.158, 0.18, 0.078)
            for dz in np.arange(-0.158, 0.18, 0.078)
        ]
    )
    y = np.quantile(block, 0.42, axis=0)
    model = base()
    assert np.isfinite(model).all()
    under = (X < -49.2) & (X > -93) & (Z < -292.0)
    sand = (X > -48) & (X < -28) & (Z < -278)
    ref = np.where(sand, np.clip(model, 3.635, 3.842), model)
    wet = model < 2.4
    use = (y < 4.226) & (y > 3.012) & ~wet & (~under)
    hold = (np.floor(X * 0.97) + 3 * np.floor(Z * 0.97)) % 5 == 0
    l2 = fair() * 1.72
    prior = np.where(wet | under, 1.25, 0.0025)
    # The west end of No. 111 is partially covered by the adjacent building
    # and cars. Give clear ground points on each side priority over that seam.
    for x, z, h in [
        [-49.3, -289.3, 3.795],
        [-48.2, -295.2, 3.793],
        [-44.0, -290.1, 3.733],
        [-43.8, -301.2, 3.813],
        [-44.0, -307.0, 3.851],
        [-83.0, -272.6, 3.54],
        [-92.0, -285.7, 3.6],
        [-93.5, -257.4, 3.96],
        [-104.0, -257.65, 4.145],
        [-78.2, -256.9, 3.823],
        [-57.5, -267.0, 3.662],
        [-27.35, -283.7, 3.47],
        [-20.0, -289.0, 3.408],
        [-28.31, -280.82, 3.459],
    ]:
        hit = (X - x) ** 2 + (Z - z) ** 2 < 0.32
        prior[hit] = 2.412
        ref[hit] = h
    candidate = median_filter(np.where(use, y, ref), 3)
    active = use & ~hold
    for _ in range(7):
        error = abs(candidate - y)
        weight = active / (1.0 + (error / 0.084) ** 2)
        diag = diags((prior + weight).ravel(), format="csc")
        b = (prior * ref + weight * y).ravel()
        candidate = spsolve(l2 + diag, b).reshape(X.shape)
    # The low strip used to climb up onto the summer canopy. Softly
    # constrain the occluded ground between the gravel and the waterline.
    beach = (Z > -257.81) & (Z < -223.0) & (X > -52)
    gravel = (Z > -273.88) & (Z < -255.0) & (X > -32.0)
    shore = beach | gravel
    envelope = np.where(beach, np.clip(-0.059 * (X + 23.0) - 0.0132 * (Z + 232.8), -0.18, 1.5), candidate)
    reliable = (y > 0.022) & (y < 3.482) & (np.abs(y - median_filter(y, 3)) < 0.239)
    low = np.where(shore & reliable, y, np.where(beach & (y > 3.6), envelope, candidate))
    measured = shore & reliable
    horizon = (Z > -256) & (X > -29.0) & (y < 0.13)
    low[horizon] = np.minimum(low[horizon], -0.042)
    for _ in range(3):
        # Separate slope changes from canopy and pedestrians.
        refsoil = median_filter(low, 3)
        hits = shore & (~measured | (np.abs(low - refsoil) > 0.37))
        low[hits] = refsoil[hits]
    candidate = np.where(shore, low, candidate)
    candidate = np.rint(candidate * 1000).astype(int)
    inside = use & hold & ~under & (Z >= -319) & (Z <= -251) & ~shore
    for val in [ref, candidate * 0.001]:
        residual = abs(val[inside] - y[inside])
        print(
            "park field held",
            residual.size,
            np.percentile(residual, [50, 90, 95]).round(4),
            round(float((residual < 0.07).mean()), 4),
        )
    return candidate


if __name__ == "__main__":
    y = fit()
    # Delta storage. The grid stays small enough to include in the offline module.
    v = np.diff(y.ravel(), prepend=0)
    result = dict(x=x0, z=z0, pitch=step, rows=len(y), cols=len(y[0]), change=v.tolist())
    (Path(sys.argv[1]) / "parkField.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
