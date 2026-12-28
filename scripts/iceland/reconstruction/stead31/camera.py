"""Reproject local farm coordinates with the existing municipal lens and ground views."""

import json
from pathlib import Path

import numpy as np
from municipal import params, shot
from rasterio.warp import transform

data = json.loads(Path(__file__).with_name("controls.json").read_bytes())
views = data["cameras"]
q = np.array(data["site"][:2])
theta = data["site"][2]
A = np.array([[-np.cos(theta), -np.sin(theta)], [-np.sin(theta), np.cos(theta)]])
ll = np.array(data["lonlat"])
xy = np.array(
    transform(
        "EPSG:4326",
        "+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +no_defs",
        *ll.T,
    )
).T
corners = (xy - q) @ A


def en(x, z):
    return q + np.stack(np.broadcast_arrays(x, z), axis=-1) @ A


def uv(key, pts):
    if key == "d806":
        return shot(np.asarray(params["solution"]), 806, pts.reshape(-1, 3)).reshape(
            pts.shape[:-1] + (2,)
        )
    P = np.array(views[key]["P"])
    v = pts @ P[:, :3].T + P[:, 3]
    return v[..., :2] / v[..., 2:]


def local(key, x, z, y):
    r = en(x, z)
    return uv(
        key, np.concatenate((r, np.broadcast_to(y, r.shape[:-1])[..., None]), axis=-1)
    )
