"""Record the two real WebGL builds with matching clocks. First half is the baseline."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
STAGES = [0, 1, 2]
MOVING = ("shorePass", "shoreArc", "shoreHigh")
STILL = ("bar68", "bar23", "barG", "bar137", "bar84", "crest", "behind", "barOver", "gully", "barFar", "bar68Sun")


def record(html, destination, stage, motion):
    options = dict(os.environ, EXTRA=str(HERE / "views.json"), FLOW=str(stage), WIDTH="1056" if motion else "1152",
                   HEIGHT="594" if motion else "648", SECONDS_PER="5")
    subprocess.run(["node", "scripts/iceland/survey.cjs", str(html), str(destination), "motion" if motion else "still",
                    ",".join(MOVING if motion else STILL)], env=options, check=True)


def compose(files, pair):
    command = ["ffmpeg", "-nostdin", "-v", "error", "-y"]
    path_hash = []
    for stage, paths in enumerate(files):
        a, b = [json.loads((f / "survey.json").read_text()) for f in paths]
        assert a == b and not a["errors"] and a["mode"] == "motion"
        assert [a[k] for k in ("fps", "w", "h", "frame", "flow")] == [30, 1056, 594, 450, stage]
        for key in MOVING:
            assert a["info"][key]["count"] == len(a["info"][key]["cameraPath"]) == 150
        path_hash.append(hashlib.sha256(json.dumps(a["info"], sort_keys=True).encode()).hexdigest())
        for f in paths:
            command += ["-i", str(f / "survey.mp4")]
    assert len(set(path_hash)) == 1
    graph = [f"[{j}:v]scale=800:450:flags=lanczos,setsar=1[v{j}]" for j in range(6)]
    graph += [f"[v{2*j}][v{2*j+1}]hstack=inputs=2[a{j}]" for j in STAGES]
    graph += ["[a0][a1][a2]concat=n=3:v=1:a=0[v]"]
    subprocess.run(command + ["-filter_complex", ";".join(graph), "-map", "[v]", "-c:v", "libx264",
                              "-preset", "medium", "-crf", "21", "-maxrate", "9M", "-bufsize", "18M",
                              "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(pair)], check=True)
    video, unique, changed, count = cv2.VideoCapture(str(pair)), [set(), set()], 0, 0
    assert video.get(cv2.CAP_PROP_FPS) == 30
    while True:
        ok, img = video.read()
        if not ok:
            break
        assert img.shape[:2] == (450, 1600)
        old, new = [np.ascontiguousarray(x) for x in np.hsplit(img[::4, ::4], 2)]
        for seen, frame in zip(unique, (old, new)):
            seen.add(hashlib.blake2b(frame, digest_size=12).digest())
        changed += int(np.mean(cv2.absdiff(old, new)) > .21)
        count += 1
    video.release()
    assert count == len(unique[0]) == len(unique[1]) == 1350
    stats = dict(frames=count, unique=list(map(len, unique)), fps=30, pairsDiffer=changed,
                 pathSHA256=path_hash[0], viewsSHA256=hashlib.sha256((HERE / "views.json").read_bytes()).hexdigest())
    pair.with_suffix(".json").write_text(json.dumps(stats, indent=2) + "\n")
    print(stats)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--game", type=Path)
    cli.add_argument("--old", type=Path)
    cli.add_argument("--out", type=Path, required=True)
    cli.add_argument("--assemble", action="store_true", help="Re-use existing motion recordings only.")
    cli.add_argument("--pair", type=Path)
    cli.add_argument("--old-folder", default="old")
    cli.add_argument("--new-folder", default="new")
    args = cli.parse_args()
    assert args.old_folder != args.new_folder
    args.out.mkdir(parents=True, exist_ok=True)
    files = [[args.out / f"{label}-{stage}" for label in (args.old_folder, args.new_folder)] for stage in STAGES]
    if not args.assemble:
        if not args.game:
            cli.error("--game is required to record")
        for stage in STAGES:
            for folder, html in zip(files[stage], [args.old, args.game]):
                if html:
                    record(html, folder, stage, True)
                    record(html, folder / "still", stage, False)
    if args.assemble or args.old:
        compose(files, args.pair or args.out / "pair.mp4")


if __name__ == "__main__":
    main()
