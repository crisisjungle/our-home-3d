"""Measurements on registered reference videos and offline 30 Hz survey clips.

From the reconstruction cache, after jets_camera.py:
  python .../jets_motion.py ref
  python .../jets_motion.py before --game base/old.html
  FLOW=0 python .../jets_motion.py candidate --game path/to/new.html
  python .../jets_motion.py ref baseline candidate --views Glenn --frames 108
  python .../jets_motion.py --dump-windows > jets14/all-windows.json
  python .../jets_motion.py candidate --windows jets14/shift.json --label shifted

Override any named band with a partial shift.json. For instance
  {"Glenn":{"planes":{"north":[[455,441,434,24,6],[510,446,439,26,6]]}}}
probes y=455 at real x=441, simulated x=434, with half-width 24 and
half-height 6. Supply the complete list of desired probes per changed band.
The optional boxes mapping specifies each [left,right,sorted y rows].
Optional static rectangles [left,top,right,bottom] replace the LK mask only.
All coordinates use the reduced sensors in jets_camera.BASE. A missing peak
or a clipped search is not zero velocity. Inspect accepted counts at both lags.

The frame-30 camera is static. The clips have independent water phases.
Projected texture speeds in pixels per 30 Hz frame are not metres per second.
Only compare positions at which the same physical jet is visible in both
cameras. In particular, exclude the observed rail in the front Filippo jet
from y=640 on and foreground terrain occluding the foot of this jet.

Raw luma is only sampled in memory. No training, no modifications to reference files.
Run from reconstruction cache with "scripts/iceland/reconstruction" on PYTHONPATH.
"""

import argparse
import json
import os
import re
import subprocess
from itertools import chain
from pathlib import Path

import cv2
import numpy as np
from geo import ROOT
from jets_camera import AIR, BASE, CLIPS, WORK
from scipy.ndimage import gaussian_filter1d

# Every row is in a static frame-30 image. These wider windows deliberately
# encompass the excess water of the initial model and the real basins.
# fmt: off
boxes={
 'Glenn':{
   'north':(325,522,[392,396,399,402,406,410,417,425,431,436,455,473,482,497,510,534,540,564,570,574,578,582,586,590,594,598,602,606,610,614]),
   'middle':(156,327,[404,410,416,421,428,436,452,470,475,480,490,495,500,505,510,520,535,539,552,568,576,582,586,590,594,598,602,606,610,614]),
   'side':(40,156,[414,422,434,449,460,472,487,492,498,507,514,526,537,555,568,580,591,598,605,610]),
   'upper_north':(254,335,[334,342,347,353,365,378,384,390]),
 },
 'Filippo':{
   'rear':(149,360,[457,465,473,481,487,493,503,517,518,532,542,546,560,567,568,580,593,599,604,610,615,620,625,630,635,640,645,650,655,660]),
   'front':(35,149,[472,487,498,510,525,537,545,554,564,575,587,590,600,615,626,633,640,647,652,660,668,675,680]),
   'front-toe':(36,272,[655,665,675,680,685,690,695,700,705,710,715,720,725,730,735,740,745,750,755,760,765,770,775,780]),
 }}
# Detection near the toe probes the central trajectory up to deceleration.
# Boxes are manually selected around consistently visible texture for each.
planes={
 'Glenn':{
   'north':[(431,442,434,19,5),(455,441,435,24,6),(482,441,438,24,6),(510,446,440,26,6),
       (540,450,442,27,7),(560,450,444,27,5),(569,450,445,27,4),(575,450,445,27,3),
       (581,450,446,27,3),(587,450,446,27,3),(593,450,447,27,3),(599,450,447,27,3)],
   'middle':[(436,247,241,9,5),(452,238,234,10,5),(475,229,222,14,5),(515,234,222,14,5),
       (539,225,218,14,6),(568,225,218,15,6),(579,225,218,15,5),(588,225,218,15,4),
       (597,225,218,15,4)],
 },
 'Filippo':{
   'rear':[(503,170,170,7,5),(517,183,183,10,5),(542,196,196,12,6),(567,206,206,11,6),
       (580,211,211,11,6),(593,215,215,11,6),(601,220,220,11,4),(608,225,225,11,4),
       (615,225,225,11,4),(622,225,225,11,4),(629,225,225,11,4),(636,225,225,11,4)],
   'front':[(575,82,82,6,4),(590,92,92,9,5),(615,100,100,12,6),(635,104,104,14,6),
       (647,105,105,17,8)],
   'front-toe':[(670,108,108,14,5),(680,110,110,15,5),(690,111,111,16,5),(695,112,112,16,5),
       (700,113,113,16,5),(705,115,115,16,4),(710,115,115,16,4),(715,117,117,16,4),
       (720,118,118,16,4),(730,120,120,16,4)],
 },
}
# fmt: on


# All coordinates are in the fixed, reduced frame, sampled at two pixels
# per unit. Calibration and measurement use the same frame 30 at 30 Hz.
# Registration windows exclude moving water and apparent sky.
STATIC = {
    "Glenn": [
        (35, 135, 406, 263),
        (2, 310, 107, 381),
        (119, 316, 260, 336),
        (325, 336, 509, 391),
        (111, 644, 511, 895),
        (43, 692, 107, 817),
    ],
    "Filippo": [
        (181, 245, 460, 393),
        (19, 384, 117, 492),
        (272, 418, 599, 552),
        (379, 584, 582, 657),
        (5, 736, 110, 787),
    ],
}


def frames(fn, w, h):
    vf = f"scale={2 * w}:{2 * h}:flags=lanczos,format=gray"
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-v",
        "error",
        "-xerror",
        "-threads",
        "3",
        "-i",
        str(fn),
        "-an",
        "-vf",
        vf,
        "-fps_mode",
        "passthrough",
        "-f",
        "rawvideo",
        "-",
    ]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        for buf in iter(lambda: proc.stdout.read(w * h * 4), b""):
            yield np.frombuffer(buf, np.uint8).reshape((2 * h, 2 * w))
        if proc.wait():
            raise RuntimeError(f"Failed to decode {fn}")


def align(name, path, areas, static, label):
    """LK with forward/backward check; sample only the narrow test bands."""
    w, h = BASE[name]
    seq = frames(path, w, h)
    intro = [next(seq) for _ in range(31)]
    ref = intro[30]
    mask = np.zeros_like(ref)
    for x, y, u, v in static:
        mask[2 * y : 2 * v, 2 * x : 2 * u] = 255
    pts = cv2.goodFeaturesToTrack(ref, maxCorners=390, qualityLevel=0.007, minDistance=19, mask=mask, blockSize=7)
    if pts is None or len(pts) < 36:
        raise ValueError(f"{name} needs more static corners")
    pts = pts.reshape(-1, 2)
    corners = np.array([[0, 0], [2 * w, 0], [0, 2 * h], [2 * w, 2 * h]])
    maps = {
        k: np.mgrid[(rows[0] - 8) * 2 : (rows[-1] + 9) * 2, 2 * x : 2 * u].astype("f")
        for k, (x, u, rows) in areas.items()
    }
    bands = {k: [] for k in areas}
    motion = []
    for idx, frame in enumerate(chain(intro, seq)):
        lk = {"winSize": (27, 27), "maxLevel": 3}
        tar, a, e = cv2.calcOpticalFlowPyrLK(ref, frame, pts, None, **lk)
        back, b, _ = cv2.calcOpticalFlowPyrLK(frame, ref, tar, None, **lk)
        good = (a.ravel() == 1) & (b.ravel() == 1) & (e.ravel() < 16.0) & (np.linalg.norm(pts - back, axis=1) < 1.3)
        if good.sum() < 36:
            raise ValueError(f"{name} lacks stable anchors at frame {idx}")
        m, inliers = cv2.estimateAffinePartial2D(
            pts[good], tar[good], method=cv2.RANSAC, ransacReprojThreshold=2.2, maxIters=250
        )
        err = np.linalg.norm(pts[good] @ m[:, :2].T + m[:, 2] - tar[good], axis=1)
        delta = corners @ m[:, :2].T + m[:, 2] - corners
        # Like the original air14 TSV, this diagnostic is in 2x sensor coordinates.
        motion.append(
            [
                idx,
                good.sum(),
                inliers.sum(),
                *np.percentile(err, [50, 90]),
                *np.mean(delta, axis=0),
                np.max(np.linalg.norm(delta, axis=1)),
            ]
        )
        for key, (py, px) in maps.items():
            sx = m[0, 0] * px + m[0, 1] * py + m[0, 2]
            sy = m[1, 0] * px + m[1, 1] * py + m[1, 2]
            if sx.min() < 0 or sy.min() < 0 or sx.max() >= 2 * w - 1 or sy.max() >= 2 * h - 1:
                raise ValueError(f"{name}/{key} leaves the field at frame {idx}")
            bands[key].append(cv2.remap(frame, sx.astype("f"), sy.astype("f"), cv2.INTER_LINEAR))
    header = "frame0\taccepted\tsimilarity_inliers\terr_p50px\terr_p90px\tcenter_dx_px\tcenter_dy_px\tmax_corner_px"
    prefix = "" if label == "ref" else label + "-"
    target = WORK / "data" / f"{prefix}{name}-motion.tsv"
    target.parent.mkdir(parents=True, exist_ok=True)
    np.savetxt(target, motion, delimiter="\t", fmt="%.5f", header=header)
    return np.array(motion), {k: np.stack(v) for k, v in bands.items()}


def q(a):
    return np.round(np.nanpercentile(a, [10, 50, 90]), 3).tolist()


def study(a, x, y, dx, dy):
    """Search each successive pair at two lags, return px per 30 Hz frame."""
    x, y, dx, dy = [int(k * 2) for k in (x, y, dx, dy)]

    def off(z):
        l, m, r = z
        return np.clip(0.5 * (l - r) / min(-1e-8, l - 2 * m + r), -0.5, 0.5)

    def peak(i, lag, u, v):
        template = a[i, y - dy : y + dy, x - dx : x + dx]
        search = a[i + lag, y - dy - v : y + dy + v, x - dx - u : x + dx + u]
        scores = cv2.matchTemplate(search, template, cv2.TM_CCOEFF_NORMED)
        _, val, _, (cx, cy) = cv2.minMaxLoc(scores)
        if cx in (0, 2 * u) or cy in (0, 2 * v):
            return [0.0, 0.0, 0.0, 0.0]
        ux = (cx - u + off(scores[cy, cx - 1 : cx + 2])) / (2 * lag)
        uy = (cy - v + off(scores[cy - 1 : cy + 2, cx])) / (2 * lag)
        scores[max(0, cy - 6) : cy + 7, max(0, cx - 6) : cx + 7] = -1
        return [ux, uy, val, val - scores.max()]

    out = []
    for lag in (1, 2):
        u = min(x - dx, a.shape[2] - x - dx, 14 * lag)
        v = min(y - dy, a.shape[1] - y - dy, 30 * lag)
        if u < 4 or v < 8:
            continue
        d = np.array([peak(i, lag, u, v) for i in range(len(a) - lag)])
        keep = (d[:, 2] > 0.38) & (d[:, 3] > 0.038)
        if keep.any():
            out.append(
                {
                    "lag": lag,
                    "U": u,
                    "V": v,
                    "n": len(d),
                    "accepted": int(keep.sum()),
                    "cx": q(d[keep, 0]),
                    "cy": q(d[keep, 1]),
                    "peak": q(d[:, 2]),
                    "down": float(np.mean(d[keep, 1] > 0)),
                }
            )
    return out


def source(name, config=None, label="ref"):
    config = config or windows(name)
    f = AIR / "clips" / CLIPS[name]
    moves, tiles = align(name, f, config["boxes"], config["static"], label)
    return tiles, {
        "uri": str(f),
        "length": len(moves),
        "error": q(moves[:, 3] / 2),
        "max_corner": q(moves[:, 7] / 2),
    }


def model(name, folder, config=None):
    areas = (config or windows(name))["boxes"]
    path = WORK / folder / name / "survey.mp4"
    samples = {key: [] for key in areas}
    for frame in frames(path, *BASE[name]):
        for k, (x0, x1, ys) in areas.items():
            samples[k].append(frame[(ys[0] - 8) * 2 : (ys[-1] + 9) * 2, 2 * x0 : 2 * x1].copy())
    return {k: np.stack(v) for k, v in samples.items()}, {
        "uri": str(path),
        "length": len(next(iter(samples.values()))),
    }


def edges(line, x, threshold=140):
    # Fraction of time above threshold; remove subpixel breaks and ignore
    # isolated specks under 1px. Compare with unsmoothed occupancy stats.
    profile = gaussian_filter1d((line >= threshold).mean(axis=0), 1.6)
    mask = np.pad(profile >= 0.5, 1)
    starts, ends = np.flatnonzero(mask[1:] ^ mask[:-1]).reshape(-1, 2).T
    return [[x + i * 0.5, x + (j - 1) * 0.5] for i, j in zip(starts, ends) if j - i >= 2]


def probe(a, left, y0, rows):
    vals = {}
    for r in rows:
        iy = 2 * (r - y0)
        line = a[:, iy - 2 : iy + 3].mean(axis=1)
        stats = {}
        for threshold in (140, 170):
            cols = [np.flatnonzero(s >= threshold) for s in line]
            groups = [j for j in cols if len(j) >= 2]
            if groups:
                stats[threshold] = {
                    "n": len(groups),
                    "coverage": q([len(j) / 2 for j in groups]),
                    "centre": q([np.mean(j) / 2 + left for j in groups]),
                    "first": q([j[0] / 2 + left for j in groups]),
                    "last": q([j[-1] / 2 + left for j in groups]),
                }
        vals[r] = {"y": int(r), "thresholds": stats, "occupied": {t: edges(line, left, t) for t in (140, 170)}}
    return vals


def velocity(a, left, y0, targets, sim):
    f = a.astype("f")
    f -= f.mean(axis=0, keepdims=True)
    np.clip(f, -47.0, 47.0, out=f)
    out = {}
    for y, x, v, w, h in targets:
        px = v if sim else x
        k = study(f, px - left, y - y0, w, h)
        out[y] = {"box": [px, y, w, h], "n": len(f), "match": k}
    return out


def assess(nm, folder=None, n=108, label=None, config=None):
    label = label or folder or "ref"
    settings = config or windows(nm)
    raw, info = source(nm, settings, label) if folder is None else model(nm, folder, settings)
    if info["length"] < n:
        raise ValueError("Clip shorter than requested frame count")
    out = {"name": nm, "group": label, "measurement_frames": n, "info": info, "size": BASE[nm], "areas": {}}
    if config:
        out["windows"] = config
    for k, (x0, x1, rows) in settings["boxes"].items():
        a = raw.pop(k)[:n]
        y0 = rows[0] - 8
        data = {"ranges": [x0, x1, y0, rows[-1] + 9]}
        data["measurements"] = probe(a, x0, y0, rows)
        if settings["planes"].get(k):
            data["vertical"] = velocity(a, x0, y0, settings["planes"][k], folder is not None)
            if nm == "Filippo" and k in ("front", "front-toe"):
                data["caution"] = (
                    "Possible foreground and railing occlusion at y >= 640. Do not use for paired velocity scores."
                )
        out["areas"][k] = data
        del a
    (WORK / "data").mkdir(exist_ok=True)
    path = WORK / "data" / f"{label}-{nm}-{n}.json"
    path.write_text(json.dumps(out, indent=1) + "\n")
    print(path, info, flush=True)


def capture(game, group, nm, frames):
    # Both builds must use the identical frame-30 lens. This includes
    # the local translation on the upper wall solved by filippo_local.
    camera = ROOT / "scripts/iceland/compare/sensors.json"
    w, h = BASE[nm]
    out = WORK / group / nm
    mode = "still" if nm == "Waitblock" else "motion"
    env = dict(
        os.environ,
        EXTRA=str(camera),
        WIDTH=str(int(w * 2)),
        HEIGHT=str(int(h * 2)),
        SPLAT="1",
        SECONDS_PER=str(frames / 30),
    )
    subprocess.run(["node", str(ROOT / "scripts/iceland/survey.cjs"), game, str(out), mode, nm], env=env, check=True)
    meta = json.loads((out / "survey.json").read_text())
    if meta["errors"] or meta["frame"] != (1 if mode == "still" else frames):
        raise RuntimeError(f"Incomplete survey: {meta}")


def windows(name, custom=None):
    """Merge a JSON patch by view, then by band. Empty velocity lists disable that probe."""
    patch = (custom or {}).get(name, {})
    if patch.keys() - {"boxes", "planes", "static"}:
        raise ValueError(f"{name}: expected boxes, planes or static")
    rows = {**boxes[name], **patch.get("boxes", {})}
    probes = {**planes[name], **patch.get("planes", {})}
    anchors = patch.get("static", STATIC[name])
    w, h = BASE[name]
    if not anchors or not all(0 <= x < u <= w and 0 <= y < v <= h for x, y, u, v in anchors):
        raise ValueError(f"{name}: static rectangles outside sensor")
    if probes.keys() - rows.keys():
        raise ValueError(f"{name}: each plane needs a matching band in boxes")
    for k, (x, u, yy) in rows.items():
        if not yy or sorted(set(yy)) != list(yy) or not (0 <= x < u <= w and 8 <= yy[0] <= yy[-1] <= h - 9):
            raise ValueError(f"{name}/{k}: expected [left,right,sorted rows] inside sensor")
        seen = set()
        for y, r, s, dx, dy in probes.get(k, []):
            if (
                y in seen
                or min(dx, dy) <= 0
                or min(r, s) - dx < x
                or max(r, s) + dx > u
                or y - dy < yy[0] - 8
                or y + dy > yy[-1] + 9
            ):
                raise ValueError(f"{name}/{k}: bad probe at y={y} (duplicate row, size or position)")
            seen.add(y)
    return {"boxes": rows, "planes": probes, "static": anchors}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument(
        "folder", nargs="*", default=["ref", "film"], help="ref or one or more capture folders in JETS_DIR"
    )
    p.add_argument("--game", help="Use survey.cjs to replay the offline build before measurement")
    p.add_argument("--frames", type=int, default=108)
    p.add_argument("--views", choices=BASE, nargs="+", default=["Filippo", "Glenn"])
    p.add_argument("--windows", type=Path, help="JSON patch, keyed by camera, then boxes / planes / static")
    p.add_argument("--dump-windows", action="store_true", help="Print all effective windows as JSON and stop")
    p.add_argument("--label", help="Store fresh measurements under this label without overwriting earlier scores")
    a = p.parse_args()
    if not all(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]*", s) for s in [*a.folder, a.label or "ok"]):
        p.error("Expected a single folder name for each group and label")
    if a.label and len(a.folder) != 1:
        p.error("Use --label with a single folder")
    if a.game and (len(a.folder) != 1 or "ref" in a.folder):
        p.error("Use --game with one capture destination, excluding ref")
    if a.frames < 4 or a.frames > (108 if "Filippo" in a.views else 461):
        p.error("Use a frame count present in both clips")
    patch = json.loads(a.windows.read_text()) if a.windows else {}
    if patch.keys() - CLIPS.keys():
        p.error("Expected each windows key to be Glenn or Filippo")
    configs = {nm: windows(nm, patch) for nm in CLIPS}
    if a.dump_windows:
        print(json.dumps(configs, indent=2))
        raise SystemExit
    cv2.setNumThreads(2)
    cv2.setRNGSeed(2181)
    for group in a.folder:
        for nm in a.views:
            if a.game:
                capture(a.game, group, nm, a.frames)
            if nm == "Waitblock":
                if not a.game:
                    p.error("Waitblock is a long-exposure still, use --game to capture its view")
                continue
            assess(nm, None if group == "ref" else group, a.frames, a.label, configs[nm] if a.windows else None)
