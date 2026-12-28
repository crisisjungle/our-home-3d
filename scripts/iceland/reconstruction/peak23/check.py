"""Render the fixed reference stations, audit sampler limits and compare terrain detail."""

import json
import os
import shutil
import subprocess
import sys
from contextlib import redirect_stdout
from hashlib import sha256
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
cv2.setNumThreads(2)


def load(path):
    return json.loads(Path(path).read_bytes())


def save(name, data):
    Path(name).write_text(json.dumps(data, indent=1, separators=(",", ":")) + "\n")


def disk(cache, k, sources):
    q = sources[k]
    file = cache / q["file"]
    if sha256(file.read_bytes()).hexdigest() != q["sha256"]:
        raise ValueError("Changed source: " + q["file"])
    return cv2.imread(str(file))


def write_image(folder, key, image, q):
    path = Path(folder, key + ".jpg")
    assert cv2.imwrite(str(path), image, [cv2.IMWRITE_JPEG_QUALITY, q])
    return path


def control(src, params):
    # Register original reference frames directly, preserving the optical centre and lens correction.
    H, W = src.shape[:2]
    a, b, w, h = params["crop"]
    # NumPy clips the two optical-centre coordinates in float64.
    # Reproduce the original subpixel remap before quantising to float32.
    a, b = np.float64(a), np.float64(b)
    yy, xx = np.mgrid[:900, :1600].astype("f")
    if params["kind"] == "shore":
        w, h = np.float64(w), np.float64(h)
        u = np.float32(a + (xx + 0.5) * w / 1600 - 0.5)
        v = np.float32(b + (yy + 0.5) * h / 900 - 0.5)
        if h > 1400:
            src = cv2.GaussianBlur(src, (0, 0), max(0.48, (h / 900.0 - 1.0) * 0.4))
    else:
        x = (xx + 0.5) * w / 1600 + a
        y = (yy + 0.5) * h / 900 + b
        kr = (
            params["distortion"]
            * ((x - 0.5 * W) ** 2 + (y - 0.5 * H) ** 2)
            / max(W, H) ** 2
        )
        u = np.float32(x + (x - 0.5 * W) * kr - 0.5)
        v = np.float32(y + (y - 0.5 * H) * kr - 0.5)
        blur = max(0.0, (w / 1600 - 1.0) * 0.38)
        if blur > 0.41:
            src = cv2.GaussianBlur(src, (0, 0), blur)
    return cv2.remap(src, u, v, cv2.INTER_LANCZOS4)


def crop(src, params):
    a, b, w, h = params["crop"]
    m = np.array(
        [[1600.0 / w, 0, -1600.0 * a / w], [0, 900.0 / h, -900.0 * b / h], [0, 0, 1.0]]
    )
    return cv2.warpPerspective(src, m, (1600, 900), flags=cv2.INTER_CUBIC)


def plates(cache):
    sources = load(HERE / "sources.json")
    cameras = load(HERE / "cameras.json")
    close = load(HERE / "close-cameras.json")
    air = load(HERE / "air-cameras.json")
    for tag in ("photo", "airPhoto", "reference"):
        Path(tag).mkdir(exist_ok=True)
    for k, row in cameras.items():
        src = disk(cache, k, sources)
        ref = write_image("reference", k, control(src, row), 97)
        if sha256(ref.read_bytes()).hexdigest() != sources[k]["reference_sha256"]:
            raise ValueError("Rectification or codec differs for " + k)
        if k in close:
            write_image("photo", k, crop(src, close[k]), 96)
    for name, row in air.items():
        key = name.split("_", 1)[1]
        src = disk(cache, key, sources)
        write_image("airPhoto", name, crop(src, row), 96)
    print("Reference plates checked", len(cameras), len(close), len(air))


def browser(a):
    survey = a.root / "scripts/iceland/survey.cjs"
    env = os.environ | {
        "R": str(a.root),
        "NODE_PATH": str(a.root / "node_modules"),
        "SPLAT": "1",
    }

    def run(*args, **extra):
        subprocess.run(args, env=env | extra, check=True)

    for f in ("instrument.js", "routes.json"):
        shutil.copyfile(HERE / f, f)
    run(sys.executable, HERE / "budget.py")

    def capture(source, tag, name, width, script=survey, mode="still"):
        views = HERE / name
        run(
            "node",
            script,
            source,
            tag,
            mode,
            ",".join(load(views)),
            EXTRA=str(views),
            WIDTH=str(width),
            SECONDS_PER="4",
        )

    for i, source in enumerate(a.survey):
        capture(
            source,
            ["check-baseline", "check-candidate"][i],
            "budgetviews.json",
            960,
            "budget.cjs",
        )
        capture(source, ["initial", "close"][i], "close-views.json", 1600)
        if a.measure:
            capture(source, ["base", "stage"][i], "views.json", 1600)
            capture(source, ["airBase", "airCandidate"][i], "air-views.json", 1440)
        if a.motion:
            capture(source, ["before", "after"][i], "routes.json", 960, mode="motion")
    if a.motion:
        assert load("before/survey.json") == load("after/survey.json")
        assert load("before/survey.json")["frame"] == 840
        run(
            "ffmpeg",
            "-nostdin",
            "-loglevel",
            "error",
            "-y",
            "-i",
            "before/survey.mp4",
            "-i",
            "after/survey.mp4",
            "-filter_complex",
            "[0:v][1:v]hstack=inputs=2[v]",
            "-map",
            "[v]",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            "-an",
            "summit.mp4",
        )


def hardware(root):
    budgets = []
    for tag in ("check-baseline", "check-candidate"):
        meta = load(root / tag / "survey.json")
        assert not meta["errors"] and meta["frame"] == 40
        d = load(root / tag / "budget.json")
        budgets.append(d)
        assert d["vertices"] == 381261 and abs(d["summit"] - 463.0) < 0.01
        assert min(q["min"] for q in d["clearance"].values()) > 0
        assert all(q["count"] <= d["hardware"]["fragment"] for q in d["variants"])
        assert all(v["minN"] > 893.0 for v in d["sectors"].values())
        print(
            tag,
            d["digest"],
            d["summit"],
            [
                (q["flags"], q["count"])
                for q in d["variants"]
                if "KIRKJUFELL" in q["flags"]
            ],
        )
    base, trial = budgets
    assert base["digest"] == trial["digest"]
    assert sum(v["triangles"] for v in base["meshes"].values()) == sum(
        v["triangles"] for v in trial["meshes"].values()
    )
    assert any(
        "KIRKJUFELL_PEAK" in q["flags"] and "crownPhoto" in q["samplers"]
        for q in trial["variants"]
    )


def angular(root):
    from repeat import run

    tags = ["initial", "close"]
    copies, flow = run(root, tags)
    save("ringcheck.json", {"duplicate": copies, "reproject": flow})
    for name in tags:
        data = [v[name] for v in copies.values() if v[name]["pairs"]]
        vals = [v[name] for v in flow.values() if name in v]
        print(
            name,
            len(data),
            sum(d["pairs"] for d in data),
            sum(d["nearCopies"] for d in data),
            max(d["maximum"] for d in data),
            len(vals),
            np.percentile(vals, [10, 50, 90]).round(3),
            flush=True,
        )


def diagnose(src):
    from contrast import collect, describe, measure
    from field import calculate

    close = load(HERE / "close-cameras.json")
    air = load(HERE / "air-cameras.json")
    for name, settings, labels, zones in [
        (
            "crops",
            close,
            ["photo", "initial", "close"],
            ["upper", "high", "shoulder", "bright"],
        ),
        ("aerial", air, ["airPhoto", "airBase", "airCandidate"], ["upper", "high"]),
    ]:
        roots = [(Path(labels[0]), labels[0]), *((src / p, p) for p in labels[1:])]
        out = {}
        for k in settings:
            q = measure(k, roots, settings)
            out[k] = {v: q[v] for v in zones if v in q}
        save(name + ".json", out)
    print("Local texture values checked", len(close), len(air))
    with Path("edge23.txt").open("w") as log, redirect_stdout(log):
        for k in close:
            t = collect(k, src)
            if t is not None:
                describe(k, t)
    bands = calculate(src, Path("reference"))
    save("bands.json", bands)
    print("South crest ratios", [round(x[1], 4) for x in bands["sectors"]["S"]["top"]])


def audit(a):
    if a.survey:
        browser(a)
    if a.measure:
        plates(a.cache)
    src = a.replay or a.out
    hardware(src)
    angular(src)
    if a.measure:
        diagnose(src)
