"""Infer a conservative standing-water boundary on the unmodified 1.4 m shelf."""

import json
import os
from pathlib import Path

import numpy as np
import rasterio
import scipy.ndimage as ndi
from geo import Ground
from plates_hop import plates
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform
from readings import chart
from shapely import Polygon, contains_xy
from tide19 import samples

corner = -775.5, 2679.5
dates = [20230711, 20230813, 20250518, 20260613, 20260908]


def ramp(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def distance(mask):
    return ndi.distance_transform_edt(mask) - ndi.distance_transform_edt(~mask)


def original():
    src = json.loads((Path(__file__).resolve().parent / "prior.json").read_bytes())
    X, Y = corner
    e, n = np.meshgrid(X + np.arange(136), Y - np.arange(264))
    osm = Polygon(
        np.array(transform("EPSG:4326", src["crs"], *np.array(src["lonlat"]).T)).T
    )
    inside = contains_xy(osm, e, n)
    g = Ground(True).height(e, n)
    base = Path(os.environ["I"])
    t = np.empty(e.shape, "f")
    with rasterio.open(base / "geo/is10.tif") as f:
        reproject(
            rasterio.band(f, 1),
            t,
            dst_crs=src["crs"],
            dst_transform=from_origin(X - 0.5, Y + 0.5, 1, 1),
            resampling=Resampling.bilinear,
        )
    s = np.stack([chart(str(key) + "_visual", e, n)[..., :3] for key in dates])
    water = []
    for k in dates:
        with rasterio.open(base / "ortho" / f"{k}_scl.tif") as r:
            u, v = ~r.transform * (e, n)
            a = r.read(1)[np.floor(v).astype(int), np.floor(u).astype(int)]
            water.append(a == 6)
    f = chart("19910722_ground_2m", e, n)[..., 0]
    z, c, m, _ = samples(e, n)
    return {
        "e": e,
        "n": n,
        "inside": inside,
        "g": g,
        "t": t,
        "s": s,
        "f": f,
        "water": np.array(water),
        "z": z,
        "c": c,
        "m": m,
    }


def build(e, n, inside, g, t, s, f, water, z, c, m):
    pair = plates(e, n)
    historic = np.minimum(ramp(164.0, 108.0, pair[0]), ramp(182.0, 132.0, pair[1]))
    historic = ndi.gaussian_filter(historic, 1.46)
    # Class 6 and low near-surface reflectance are complementary evidence in
    # the turbid channel. Do not interpolate the categories across a pixel.
    agree = water.sum(0)
    red, green, _blue = np.moveaxis(s, -1, 0)
    dim = ramp(65, 44, green) * ramp(66, 44, red)
    film = ramp(163, 83, ndi.gaussian_filter(f, 1.18))
    grave = ramp(1.22, 0.15, t)
    quality = ramp(3.0, 6.0, c) * ramp(0.56, 0.22, m)
    bowl = 0.76 * grave + 0.24 * np.where(quality > 0.11, ramp(1.34, 0.35, z), grave)
    count = ndi.gaussian_filter(agree.astype(float) * 0.2, 5.9)
    dark = ndi.gaussian_filter(dim.mean(0), 2.36)
    broad = ndi.gaussian_filter(film, 3.2)
    # Use only the contiguous patch supported by the lake outline, repeated
    # satellite views and the original low ground, before any coastline fill.
    rangeIn = distance(inside)
    valid = np.abs(g - 1.4) < 0.001
    score = (
        0.126 * count
        + 0.176 * dark
        + 0.103 * broad
        + 0.214 * historic
        + 0.325 * bowl
        + 0.056 * ramp(0.0, 8.0, rangeIn)
    )
    # All five 20 m classifications must agree for open water. Inside these
    # cells, the recorded terrestrial relief and the finer 1975/1991 shores
    # soften the coarse edges. Preserve only the largest connected component.
    consistent = (agree == 5) & inside & valid
    # Smooth the water confidence at half the SCL pitch. In the core,
    # let the surveyed banks, not the 20 m cell edges, shape the margin.
    land = distance(consistent)
    shore = ndi.gaussian_filter(land, 10.13)
    bend = (
        2.95 * (film - 0.67)
        + 6.83 * (historic - 0.891)
        + 4.29 * (bowl - 0.79)
        + 2.37 * (score - 0.74)
    )
    loss = (
        2.0
        + 2.36 * (1.0 - score)
        + 2.34 * (1.0 - bowl)
        + 3.74 * (1.0 - historic)
        + 1.31 * (1.0 - film)
    )
    # The eastern shingle is visible in both 1975 plates. Use its local
    # contrast to break up the straight edge of the modern coarse class.
    inset = ndi.gaussian_filter(np.minimum(shore + bend, land - loss), 3.51)
    cut = 4.85 * ramp(0.995, 0.33, historic) * ramp(-731, -686, e)
    local = historic - ndi.gaussian_filter(historic, 6.51)
    bed = ndi.gaussian_filter((z - ndi.gaussian_filter(z, 5.1)) * quality, 2.1)
    shape = inset - cut + 4.53 * local - 2.62 * bed + 1.43
    d = np.minimum(land - 1.31, shape + 0.65 * (historic - 0.68) + 0.47 * (film - 0.41))
    d = ndi.gaussian_filter(d, 1.85)
    d = np.minimum(land - 1.28, d)
    ia, _num = ndi.label(d > 0)
    keep = ia == 1 + np.argmax(np.bincount(ia.ravel())[1:])
    d = np.minimum(d, distance(keep) - 0.317)
    # The old low pocket and the variable exterior are retained only as
    # mottled damp ground. No second open pool is drawn from a lone view.
    edge = ramp(-2, 7, rangeIn) * ramp(-1.8, 3.0, distance(valid))
    wet = edge * (0.3 + 0.7 * ramp(0.095, 0.598, score)) * (0.84 + 0.16 * dark)
    wet *= 0.64 + 0.36 * ndi.gaussian_filter(count, 5.64) + 0.13 * film
    wet = np.minimum(wet, 1.0)
    silt = np.clip(
        0.19 * film
        + 0.23 * bowl
        + 0.21 * dark
        + 0.37 * historic
        + 0.42 * local
        - 0.17 * bed,
        0.0,
        1.0,
    )
    # Record repeatable short-scale mud/channels on the fringe.
    bands = np.mean(pair, axis=0)
    detail = ndi.gaussian_filter(bands, 0.78) - ndi.gaussian_filter(bands, 4.41)
    silt = np.clip(silt - 0.0072 * detail, 0.0, 1.0)
    mask = d > 0
    print("surface", mask.sum(), "height", np.min(g[mask]), np.max(g[mask]))
    print("selected", water[:, mask].sum(1), "five", consistent.sum())
    print("halo", np.sum((wet > 0.25) & ~mask), "components", ndi.label(mask)[1])
    print("bounds", e[mask].min(), n[mask].min(), e[mask].max(), n[mask].max())
    d = np.round(np.clip(d * 6.0 + 128, 0, 255)).astype("uint8")
    tone = np.round(15 * wet) + 16 * np.round(15 * np.where(wet > 0.016, silt, 0.0))
    raw = np.stack([d, tone.astype("uint8")], axis=2)
    return raw
