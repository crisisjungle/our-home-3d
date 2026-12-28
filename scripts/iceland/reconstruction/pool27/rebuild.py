"""Compare offline views of the lower pool and probe its rock/water contact.

Run from the repository root. Outputs go to an external directory.
The source image cache is optional. No assets are changed or downloaded.
"""
import argparse
import hashlib
import json
import os
import subprocess
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
VIEWS = json.loads((HERE / "views.json").read_text())
LENSES = json.loads((HERE / "lenses.json").read_text())
STILL = [name + k for name in ("pool", "wet") for k in LENSES]
STILL.extend(["pocketL", "pocketS", "pocketN", "pocketTop",
              "glance261", "glance268", "glass263", "glass265"])
WIDE = ["approach", "lowPass", "rake", "sweep", "loft"]
STEP = .025


def digest(file):
    h = hashlib.sha256()
    with open(file, "rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def references(cache, folder):
    """Rectify the native stills using the stored basin15 lens coefficients."""
    sources = json.loads((HERE.parent / "return22_sources.json").read_text())
    folder.mkdir(parents=True, exist_ok=True)
    w, h = 1152, 648
    y, x = np.mgrid[:h, :w].astype("f")
    for k, (sw, sh, focal, ox, oy, k1, k2) in LENSES.items():
        entry = sources["referenceOnly"] if k == "G" else sources["originals"][k]
        file = cache / entry["file"]
        if digest(file) != entry["sha256"]:
            raise ValueError(f"Wrong original for {k}")
        if k == "G":
            clip = cv2.VideoCapture(str(file))
            try:
                for _ in range(31):
                    ok, image = clip.read()
                    if not ok:
                        raise ValueError("Missing Glenn frame 30")
            finally:
                clip.release()
        else:
            image = cv2.imread(str(file), cv2.IMREAD_COLOR | cv2.IMREAD_IGNORE_ORIENTATION)
        assert image.shape[:2] == (sh, sw)
        for prefix in ("pool", "wet"):
            name = prefix + k
            fov, _, cx, cy = VIEWS[name][0][6:10]
            scale = .5 * h / np.tan(np.deg2rad(.5 * fov)) / focal
            # Source coordinates are relative to the image centre. The
            # radial distortion centre differs from the principal point.
            q = np.dstack([ox + (x + .5 - w * (.5 + cx)) / scale,
                           oy + (y + .5 - h * (.5 + cy)) / scale])
            r2 = np.sum(q * q, axis=-1, keepdims=True) * (2 / sw) ** 2
            uv = q * (1 + r2 * (k1 + k2 * r2)) + [.5 * sw, .5 * sh]
            out = cv2.remap(image, uv.astype("f") - .5, None, cv2.INTER_CUBIC)
            if not cv2.imwrite(str(folder / (name + ".jpg")), out,
                               [cv2.IMWRITE_JPEG_QUALITY, 98]):
                raise OSError(name)


def world_map(view, w, h):
    """Project nominal ENU water stations into an off-axis survey lens."""
    e, n, z, te, tn, tz, fov, roll, cx, cy = (VIEWS[view][0] + [0, 0, 0])[:10]
    north, east = np.mgrid[2.6:14.6:STEP, 65.7:71.7:STEP]
    r = np.clip((east - 65.) / 7., 0, 1)
    height = 2.29 - .19 * r * r * (3 - 2 * r)
    q = np.stack([east - e, north - n, height - z], -1)
    front = np.array([te - e, tn - n, tz - z])
    front /= np.linalg.norm(front)
    right = np.cross(front, [0., 0., 1.])
    right /= np.linalg.norm(right)
    up = np.cross(right, front)
    co, si = np.cos(roll), np.sin(roll)
    uv = np.stack([q @ (right * co + up * si), -(q @ (up * co - right * si))], -1)
    principal = np.array([w * (.5 + cx), h * (.5 + cy)])
    depth = q @ front
    focal = .5 * h / np.tan(np.deg2rad(.5 * fov))
    uv = (principal + uv * focal / np.maximum(.1, depth[..., None])).astype("f")
    keep = (depth > 0) & (uv[..., 0] > 5) & (uv[..., 0] < w - 5)
    keep &= (uv[..., 1] > 5) & (uv[..., 1] < h - 5)
    return uv, keep


def reflection(folder, name):
    """Peak normalised autocorrelation at offsets between .88 and 2.73 m."""
    frame = cv2.imread(str(folder / (name + ".jpg")))
    h, w = frame.shape[:2]
    uv, visible = world_map(name, w, h)
    sampled = cv2.remap(frame, uv - .5, None, cv2.INTER_LINEAR)
    y = (sampled @ np.array([.0722, .7152, .2126])).astype("f")
    p = y / (cv2.GaussianBlur(y, (0, 0), 19) + 10)
    p = (p - p[visible].mean()) * visible
    shape = tuple(s * 2 for s in p.shape)

    def acf(a):
        power = np.abs(np.fft.rfft2(a, s=shape, axes=(0, 1))) ** 2
        return np.fft.irfft2(power, s=shape, axes=(0, 1))

    corr, overlap = acf(p), acf(visible)
    corr = np.fft.fftshift(corr / np.maximum(overlap, 1) * overlap[0, 0] / corr[0, 0])
    overlap = np.fft.fftshift(overlap / overlap[0, 0])
    h, w = p.shape
    dy, dx = np.mgrid[-h:h, -w:w] * STEP
    distance = np.hypot(dy, dx)
    band = (overlap > .34) & (distance > .88) & (distance < 2.73)
    if not band.any() or not np.isfinite(corr[band]).all():
        raise ValueError(f"Insufficient surface visible in {name}")
    return round(float(corr[band].max()), 3)


def survey(html, folder, flow, views, seconds=None):
    mode = "motion" if seconds else "still"
    width = 1056 if seconds == 6 else 1152
    env = dict(os.environ, FLOW=str(flow), EXTRA=str(HERE / "views.json"),
               WIDTH=str(width), HEIGHT=str(width * 9 // 16), SECONDS_PER=str(seconds or 6))
    cmd = ["node", "scripts/iceland/survey.cjs", html, folder, mode, ",".join(views)]
    subprocess.run(cmd, check=True, env=env)
    file = folder / "survey.json"
    data = json.loads(file.read_text())
    assert not data["errors"] and data["flow"] == flow
    if seconds:
        frames = len(views) * seconds * 30
        assert data["fps"] == 30 and data["frame"] == frames
        clip = cv2.VideoCapture(str(folder / "survey.mp4"))
        previous = None
        try:
            for j in range(frames):
                ok, frame = clip.read()
                assert ok and not np.array_equal(frame, previous), (folder, j)
                previous = frame
            assert not clip.read()[0]
        finally:
            clip.release()
    return file


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--game", required=True, type=Path)
    parser.add_argument("--old", type=Path, help="Earlier preview with the same measured boulder")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--cache", type=Path, help="Local refs folder's parent, for calibrated photos")
    parser.add_argument("--motion", action="store_true", help="24 s per version around the boulder")
    parser.add_argument("--wide", action="store_true", help="35 s per version over the lower falls")
    args = parser.parse_args()
    cv2.setNumThreads(1)
    args.out.mkdir(exist_ok=True, parents=True)
    report, paths = {}, {}
    if args.cache:
        ref = args.out / "reference"
        references(args.cache, ref)
        report["reference"] = {v: reflection(ref, v) for v in ("poolG", "pool68")}
    for label, html in (("current", args.game), ("old", args.old)):
        if html is None:
            continue
        out = args.out / label
        records = []
        for stage in (0, 1, 2):
            survey(html, out / str(stage), stage, STILL)
            if args.motion:
                views = ["wet27rise"] if stage else ["wet27rise", "wet27drift"]
                records.append(survey(html, out / f"pass-{stage}", stage, views, 6))
        if args.wide:
            records.append(survey(html, out / "wide", 1, WIDE, 7))
        opts = ["--baseline"] if label == "old" else []
        subprocess.run(["node", HERE / "probe.cjs", html, out, *opts, *records], check=True)
        paths[label] = [json.loads(f.read_text()) for f in records]
        report[label] = {
            "sha256": digest(html),
            "peak_acf": {v: reflection(out / str(int(v == "pool68")), v)
                         for v in ("poolG", "pool68", "glance261", "glance268")},
            "wet": json.loads((out / "wet.json").read_text()),
            "frames": sum(r["frame"] for r in paths[label]),
        }
    if args.old:
        assert paths["old"] == paths["current"], "Different tracks, lens, stage or clock"
    (args.out / "checks.json").write_text(json.dumps(report, indent=2) + "\n")


if __name__ == "__main__":
    main()
