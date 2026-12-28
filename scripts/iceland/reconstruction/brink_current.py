"""Estimate a continuous water surface velocity upstream of the upper drop.

Run after brink-scan.cjs. This is steady, depth-weighted potential flow
over the projected wet cells, with inflow and spillway boundaries. It is
not a discharge measurement or a transient solution of Navier-Stokes.
The artist controls the free surface and the trajectories after release.
A short advection/decay solve transports bubbles across the fitted field.
"""

import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np
from geo import ROOT
from scipy.ndimage import (
    distance_transform_edt,
    gaussian_filter,
    label,
    map_coordinates,
)
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve

DIR = Path("work/feed21")
WEB = ROOT / "web/iceland"


def ramp(low, high, x):
    u = np.clip((x - low) / (high - low), 0, 1)
    return u * u * (3 - 2 * u)


def component(inside, depth, inlet, outlet, pitch):
    """One connected wet channel, no flux through either bank.

    Each interior face contributes two equal and opposite discharges,
    with the harmonic mean of the adjacent carrying depths. A short
    bounded terminal thickness prevents the void behind an overhang
    from being mistaken for a column of transported water.
    """
    ids = np.full(inside.shape, -1, np.int32)
    ids[inside] = np.arange(inside.sum())
    left = np.r_[ids[:, :-1].ravel(), ids[:-1].ravel()]
    right = np.r_[ids[:, 1:].ravel(), ids[1:].ravel()]
    ok = np.minimum(left, right) >= 0
    a, b = left[ok], right[ok]
    bearing = (np.arange(ok.size) >= ids[:, :-1].size)[ok]
    bed = depth[inside].astype("d")
    weight = 2 * bed[a] * bed[b] / (bed[a] + bed[b])
    ij = coo_matrix(
        (np.r_[weight, weight], (np.r_[a, b], np.r_[b, a])), shape=(bed.size,) * 2
    ).tocsr()
    system = diags(ij.sum(axis=0).A1) - ij
    source = inlet[inside]
    exit = outlet[inside]
    assert source.any() and exit.any() and not (source & exit).any()
    free = ~(source | exit)
    phi = exit.astype("d")
    phi[free] = spsolve(system[free][:, free], -(system @ phi)[free])
    q = weight * (phi[b] - phi[a])
    residual = system @ phi
    flux = float(residual[exit].sum())
    balance = abs(residual[free]).max(initial=0.0)
    assert flux > 0 and balance < 1.0e-7
    assert abs(residual[source].sum() + flux) < 1.0e-7
    # Choose a potential drop that transports the outflow thickness at
    # the order of the observed launch speed. Cap the scale in a tight
    # slot. The normalized, eased rendering field is baked separately.
    out_faces = exit[a] ^ exit[b]
    goal = weight[out_faces].sum() * pitch * 1.54
    scale = min(20.0, goal / flux)
    u = np.zeros((bed.size, 2))
    for side in (a, b):
        np.add.at(u, (side, bearing.astype(int)), q)
    u *= scale / (2 * pitch * bed[:, None])
    return u, {
        "cells": int(bed.size),
        "intake": int(source.sum()),
        "spill": int(exit.sum()),
        "potential_drop": round(scale, 5),
        "max_residual": float(balance * scale),
    }


def solve(k, grid):
    w, h = grid["W"], grid["H"]
    pitch = grid["s"]

    def read(name):
        return np.fromfile(DIR / (name + ".bin"), "<f4").reshape(-1, h, w)

    bed = read("bed")[0]
    z, t, blend, _head, active, v = read("surface" + str(k))
    height = z - bed
    end = (z > 17.9) & (t > -0.059) & (t <= 0) & (active > 0.49)
    seat = height > 0.019
    marks, _count = label(seat)
    entering = (blend < 0.061) & seat
    entering[:, :2] |= seat[:, :2]
    open_edge = seat & end
    rows = []
    water = np.zeros_like(seat)
    velocity = np.zeros((*seat.shape, 2))
    depth = np.clip(height, 0.035, 0.56)
    depth = np.minimum(depth, 0.22 + 0.34 * ramp(-0.06, -0.41, t))
    for j in np.unique(marks[open_edge]):
        body = marks == j
        if not entering[body].any():
            raise ValueError(f"Dry rim on stage {k}, component {j}")
        velocity[body], stats = component(body, depth, entering, open_edge, pitch)
        rows.append(stats)
        water |= body
    y, x = np.indices(water.shape)
    distance, index = distance_transform_edt(~water, return_indices=True)

    def smear(q, r):
        return gaussian_filter(q[tuple(index)], r)

    # The smoothed display field softens a 5 cm staircase around the
    # edge of a curved rock. Fade back to the launch velocity at the lip.
    east, north = [smear(q, 1.052) for q in velocity.transpose(2, 0, 1)]
    speed = np.hypot(east, north)
    steer = ramp(-0.43, -0.044, t) * active
    gain = np.tanh(speed / 3.59) * 3.59 / np.maximum(0.00001, speed)
    east = east * gain * (1 - steer) + steer * np.clip(v, 0.69, 3.12)
    north = north * gain * (1 - steer)
    # A broken crest at fast, shallow or steep transitions entrains air.
    # Carry it downstream rather than drawing a fixed white rim around
    # every rock, and leave slow pockets in the lee relatively clear.
    speed = np.hypot(east, north)
    downhill = np.gradient(smear(z, 1.68), pitch)
    slope = -(downhill[1] * east + downhill[0] * north) / np.maximum(0.4, speed)
    froude = speed / np.sqrt(9.81 * smear(depth, 0.81))
    shear = np.hypot(*np.gradient(smear(speed, 1.62), pitch))
    white = (
        0.47 * ramp(1.05, 2.61, froude)
        + 0.29 * ramp(0.1, 0.42, slope)
        + 0.28 * ramp(1.97, 5.1, shear)
    )
    white *= ramp(0.22, 1.3, speed) * water
    white = np.minimum(1.0, white)
    step = 0.039
    back = np.stack([y - step / pitch * north, x - step / pitch * east])
    air = white.copy()
    for _ in range(29):
        prior = map_coordinates(air, back, order=1, mode="nearest")
        air = water * np.maximum(white, 0.876 * prior)
    aeration = smear(air, 0.89)
    interior = water & ~(entering | open_edge)
    weight = smear(ramp(0.038, 0.68, blend), 0.84) * ramp(3.48, 0.91, distance)
    # Store 0.03125 m/s per code, 0 represents -4 m/s. Confidence is
    # separate. Texture coordinates on the live mesh are in the same ENU.
    raw = np.rint(
        np.dstack([128 + 32 * east, 128 + 32 * north, 255 * aeration, 255 * weight])
    )
    data = np.uint8(np.clip(raw, 0, 255))
    data[distance > 3.69] = [128, 128, 0, 0]
    field = base64.b64encode(zlib.compress(data.tobytes(), 9)).decode()
    values = {
        "stage": k,
        "spill_samples": int(open_edge.sum()),
        "channels": rows,
        "speed_p10_50_90": np.round(
            np.percentile(speed[interior], [10, 50, 90]), 4
        ).tolist(),
        "air_p10_50_90": np.round(
            np.percentile(aeration[interior], [10, 50, 90]), 4
        ).tolist(),
        "bytes": len(field),
    }
    np.savez_compressed(
        DIR / f"field{k}.npz",
        wet=water,
        speed=speed,
        east=east,
        north=north,
        white=aeration,
    )
    im = cv2.applyColorMap(
        np.uint8(np.minimum(speed / 3.0, 1.0) * 255), cv2.COLORMAP_TURBO
    )
    im[~water] = 31
    im[entering] = (181, 128, 57)
    im[open_edge] = (12, 164, 254)
    return field, values, im[::-1]


def main():
    grid = json.loads((DIR / "grid.json").read_text())
    out = [solve(k, grid) for k in range(3)]
    cv2.imwrite(str(DIR / "brink-speed.png"), np.hstack([i for _, _, i in out]))
    metrics = [v for _, v, _ in out]
    print(json.dumps(metrics, indent=1))
    (DIR / "brink-current.json").write_text(json.dumps(metrics, indent=1) + "\n")
    obj = {
        "description": "Upper river flow, estimated from surveyed and inferred bed. Derived local displacement data CC BY-SA 4.0. Source credits in THIRD-PARTY.txt.",
        **grid,
        "fields": [x for x, _, _ in out],
    }
    (WEB / "brink-current.json").write_text(
        json.dumps(obj, separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    main()
