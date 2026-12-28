"""Review the short double drop in the registered Glenn lens, low stage.

Run in the reconstruction cache, keeping JETS_DIR outside the repository.
Both games must use the same camera and start clock. For example,

    export JETS_DIR=/tmp/my-surveys
    FLOW=0 python jets_motion.py old --game old.html --frames 108 --views Glenn
    FLOW=0 python jets_motion.py new --game new.html --frames 108 --views Glenn
    python landing24.py old new > "$JETS_DIR/landing24.json"
    python landing24.py --pool old new > "$JETS_DIR/impact.json"

The first 108 frames are independent samples. The measurements compare
luma distributions and median patch movement. They cannot measure the
physical volume, thickness or velocity of the flow. No photo pixels are
exported. See tests/iceland-cascade.cjs for the mesh contact check.
"""

import argparse
import json

import numpy as np
from jets_motion import WORK, model, source, study, windows

# Coordinates in 540 x 960, measured on double-resolution captures.
X0, Y0, FRAMES = 28, 390, 108
ROWS = [493, 498, 507, 516, 526, 536, 548, 560, 568, 580, 586, 593]
BANDS = {
    "fork": (167, 275, [420, 432, 441, 450, 460, 470, 480, 487]),
    "sill": (145, 294, ROWS),
    "core": (202, 266, ROWS),
    "seam": (128, 179, ROWS),
}
TRACKS = [(231, 521), (228, 541), (226, 567), (215, 579)]

# Probe the spray footprint below the shelf, in the gap, then below
# the north curtain. All bands use the same 39 px high sensor strip.
POOL_BANDS = {"left": (167, 267), "slot": (291, 375), "right": (406, 490)}
POOL_TRACKS = [(214, 603), (214, 609), (352, 596), (441, 605), (436, 613)]
POOL_TOP = 564


def pool_readings(tiles):
    frames = tiles[:FRAMES]
    rows = {}
    for key, (left, right) in POOL_BANDS.items():
        crop = frames[:, 2 * (591 - POOL_TOP) : 2 * (630 - POOL_TOP), 2 * (left - X0) : 2 * (right - X0)]
        bright = (crop >= 145).mean(axis=(0, 2))
        visible = np.flatnonzero(bright > 0.31)
        rows[key] = {
            "bright_equivalent_px": round(float(bright.sum() * 0.5), 2),
            "last_row_over_31pct": 591 + float(visible[-1]) * 0.5 if len(visible) else None,
        }
    velocities = []
    for x, y in POOL_TRACKS:
        first = study(frames.astype("f"), x - X0, y - POOL_TOP, 12, 4)[0]
        # These windows include moving specular reflections. Keep the
        # accepted count with the observed movement, even at low support.
        velocities.append([first["cx"][1], first["cy"][1], first["accepted"]])
    return {"bands": rows, "tracks": velocities}


def measure(tag=None, pool=False):
    config = windows("Glenn")
    config["boxes"] = {"area": [X0, 330, [Y0 + 8, 602]]}
    if pool:
        config["boxes"]["pool"] = [X0, 506, [POOL_TOP + 8, 659]]
    if tag is None:
        tiles, info = source("Glenn", config, label="landing24")
    else:
        meta = json.loads((WORK / tag / "Glenn/survey.json").read_text())
        if (meta["w"], meta["h"], meta["fps"]) != (1080, 1920, 30) or meta["errors"]:
            raise ValueError(f"{tag} needs an error-free 1080 x 1920 capture at 30 Hz")
        tiles, info = model("Glenn", tag, config)
    raw = tiles["area"][:FRAMES]
    if len(raw) != FRAMES:
        raise ValueError(f"{tag} needs at least {FRAMES} frames")
    bands = {}
    for key, (left, right, rows) in BANDS.items():
        values = []
        for y in rows:
            j = 2 * (y - Y0)
            crop = raw[:, j - 2 : j + 3, 2 * (left - X0) : 2 * (right - X0)]
            bright = crop.astype("f").mean(axis=1) >= 140
            weight = bright.mean(axis=0)
            if not weight.sum():
                raise ValueError(f"No bright readings for {tag}, row {y} in {key}")
            x = np.arange(len(weight)) * 0.5 + left
            centre = np.average(x, weights=weight)
            width = np.median(bright.sum(axis=1) * 0.5)
            values.append([round(float(centre), 2), round(float(width), 2)])
        bands[key] = values
    flow = []
    for x, y in TRACKS:
        stat = study(raw.astype("f"), x - X0, y - Y0, 11, 5)[0]
        if stat["lag"] != 1 or stat["accepted"] < 80:
            raise ValueError(f"Ambiguous motion in {tag}, window {(x, y)}")
        flow.append([stat["cx"][1], stat["cy"][1], stat["accepted"]])
    result = {"info": info, "bands": bands, "tracks": flow}
    if pool:
        result["pool"] = pool_readings(tiles["pool"])
    return result


def score(reference, result):
    bands = {}
    for key in BANDS:
        a = np.array(reference["bands"][key])
        b = np.array(result["bands"][key])
        bands[key] = np.abs(b - a).mean(axis=0).round(4).tolist()
    motion = np.array(result["tracks"]) - np.array(reference["tracks"])
    return {
        "centre_width_px": bands,
        "x_y_px_per_frame": np.abs(motion[:, :2]).mean(axis=0).round(5).tolist(),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tags", nargs="+", help="Survey folders below JETS_DIR")
    parser.add_argument("--pool", action="store_true", help="Include both landing plumes and the slot")
    args = parser.parse_args()
    (WORK / "data").mkdir(parents=True, exist_ok=True)
    ref = measure(pool=args.pool)
    out = {"rows": BANDS, "windows": TRACKS, "frame_count": FRAMES, "reference": ref, "games": {}}
    if args.pool:
        out["pool_columns"] = POOL_BANDS
        out["pool_windows"] = POOL_TRACKS
    for tag in args.tags:
        value = measure(tag, args.pool)
        out["games"][tag] = {"readings": value, "mean_absolute_errors": score(ref, value)}
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
