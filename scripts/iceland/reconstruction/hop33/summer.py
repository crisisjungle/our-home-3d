"""Estimate a fuller summer stage without changing the surveyed ground or existing low-water line."""

import base64
import json
import zlib
from heapq import heappop, heappush
from pathlib import Path

import numpy as np
import scipy.ndimage as ndi

from bake import Ground, build, corner, distance, original, plates, ramp


def inputs(a):
    dates = json.loads((Path(__file__).resolve().parent / "days.json").read_bytes())
    masks = []
    for value in dates.values():
        values = np.frombuffer(zlib.decompress(base64.b64decode(value)), dtype=np.uint8)
        masks.append(np.unpackbits(values).reshape(a["e"].shape).astype(bool))
    return list(dates), np.stack(masks)


def pack(values):
    return base64.b64encode(zlib.compress(values.tobytes(), 9)).decode()


def continuous(low, high):
    # The active set grows outwards from the original core. If a secondary
    # pocket would fill earlier than its inlet during a seasonal blend, decrease
    # its interior distance (never its boundary) to delay the pocket until it connects.
    stride = low.shape[1]
    start = low.ravel().astype("int32") - 128
    summer = high.ravel().astype("int32") - 128
    todo = summer > 0
    flooded = start > 0
    queue = []
    for i in np.flatnonzero(flooded):
        heappush(queue, (0.0, int(i)))
    done = np.zeros_like(todo)
    distance = summer - start
    while queue:
        stage, i = heappop(queue)
        if done[i]:
            continue
        done[i] = True
        for j in (i - 1, i + 1, i - stride, i + stride):
            if done[j] or not todo[j] or flooded[j]:
                continue
            step = distance[j]
            if stage > 0:
                step = min(step, int(np.floor(-start[j] / stage + 1e-8)))
            assert step + start[j] > 0
            distance[j] = step
            heappush(queue, (-start[j] / step, j))
    assert np.all(done == todo)
    return distance.reshape(low.shape).astype("uint8")


def summer(a, chart, obs):
    e, n = a["e"], a["n"]
    floor = Ground(True)
    flat = np.abs(a["g"] - 1.4) < 0.001
    for dx in [-0.5, 0.5]:
        for dz in [-0.5, 0.5]:
            flat &= np.abs(floor.height(e + dx, n + dz) - 1.4) < 0.001
    valid = a["inside"] & flat
    persistent = a["water"].all(0) & a["inside"] & (np.abs(a["g"] - 1.4) < 0.001)
    count = obs.sum(0).astype("uint8")
    count = np.where(valid, count, 0)
    eligible = count >= 3
    pair = plates(e, n)
    historic = np.minimum(ramp(164.0, 108.0, pair[0]), ramp(182.0, 132.0, pair[1]))
    historic = ndi.gaussian_filter(historic, 1.45)
    film = ramp(163, 83, ndi.gaussian_filter(a["f"], 1.18))
    bowl = ramp(1.22, 0.15, a["t"])
    land = distance(eligible)
    local = historic - ndi.gaussian_filter(historic, 4.35)
    curve = ndi.gaussian_filter(land, 6.83)
    strand = (
        2.31 * (film - 0.5)
        + 3.56 * (historic - 0.63)
        + 2.34 * (bowl - 0.58)
        + 2.68 * local
    )
    upper = ndi.gaussian_filter(curve + strand, 0.95)
    higher = np.minimum(upper + 0.83, land - 1.28)
    low = (chart[..., 0].astype(float) - 128.0) / 6
    combined = np.maximum(low, higher)
    segments, _ = ndi.label(combined > 0.0)
    keep = segments == 1 + np.argmax(np.bincount(segments.ravel())[1:])
    combined = np.maximum(low, np.minimum(combined, distance(keep) - 0.317))
    high = np.rint(np.clip(128.0 + 6 * combined, 0, 255)).astype("uint8")
    assert np.all(high >= chart[..., 0])
    delta = continuous(chart[..., 0], high)
    print("valid/eligible/full", valid.sum(), eligible.sum(), persistent.sum())
    for label, m in [("H4", low > 0), ("full", high > 128)]:
        print(
            label,
            m.sum(),
            "minSupport",
            count[m].min(),
            "components",
            ndi.label(m)[1],
            "three_or_more",
            np.sum((obs.sum(0) >= 3) & m),
        )
        print("bounds", e[m].min(), n[m].min(), e[m].max(), n[m].max())
    print("supported extremes", n[eligible].min(), n[eligible].max())
    return delta, persistent, count


def export(raw, delta, persistent, count, keys):
    payload = {
        "east": corner[0],
        "north": corner[1],
        "width": raw.shape[1],
        "height": raw.shape[0],
        "chart": pack(raw),
        "flood": pack(delta),
    }
    file = Path("runtime/hop.json")
    file.parent.mkdir(exist_ok=True)
    file.write_text(json.dumps(payload, separators=(",", ":")) + "\n")
    agreement = {
        "x": corner[0],
        "y": corner[1],
        "width": raw.shape[1],
        "height": raw.shape[0],
        "count": int(persistent.sum()),
        "criteria": "Persistent = SCL 6 for five dates on level ground inside OSM 472800203. Observed = number of distinct Sentinel dates inside footprint with flat corners, SCL 6 or corroborating NDWI on a clear SCL 4–6 cell.",
        "days": keys,
        "persistent": pack(persistent.astype("uint8")),
        "observed": pack(count),
    }
    Path("runtime/agreement.json").write_text(json.dumps(agreement, indent=1) + "\n")
    print("added", len(payload["flood"]))


if __name__ == "__main__":
    a = original()
    raw = build(**a)
    keys, obs = inputs(a)
    delta, persistent, count = summer(a, raw, obs)
    export(raw, delta, persistent, count, keys)
