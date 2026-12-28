"""Reproduce the reference crops locally, no photographs embedded."""

import json
import os
import subprocess
from pathlib import Path

K = Path(os.environ["K"])
Path("reference").mkdir(exist_ok=True)
for k, row in json.loads(
    Path(__file__).with_name("controls.json").read_bytes()
).items():
    file = K / row["f"]
    if not file.is_file():
        print("No local source", file)
        continue
    x, y, w, h = row["crop"]
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-nostdin",
            "-y",
            "-i",
            str(file),
            "-vf",
            f"crop={w}:{h}:{x}:{y},scale=1056:594",
            "-frames:v",
            "1",
            "-q:v",
            "1",
            f"reference/lens{k}.jpg",
        ],
        check=True,
    )
