"""South side of the lower falls. Run in the reconstruction cache, with JETS_DIR set."""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
import jets_motion as jets


N = 108
NAME = "Glenn"
CONFIG = {"boxes": {"reach": [8, 513, [364, 637]]}, "static": jets.STATIC[NAME]}
BOXES = {
    "lip": [48, 441, 104, 473],
    "arm": [26, 418, 64, 444],
    "inner": [68, 418, 85, 440],
    "slot": [104, 425, 118, 445],
    "step": [61, 469, 91, 485],
    "shelf": [62, 490, 92, 496],
    "veil": [76, 512, 126, 583],
    "foot": [62, 590, 133, 607],
    "north": [403, 450, 476, 563],
}
SITES = [(45, 430, 7, 4), (62, 447, 9, 4), (69, 467, 9, 4), (73, 480, 7, 4)]
SITES += [(x, y, 14, 5) for x, y in [(95, 515), (95, 551), (95, 568), (441, 455), (450, 540)]]


def measure(folder):
    if folder == "ref":
        bands, meta = jets.source(NAME, CONFIG, label="slot33")
    else:
        path = jets.WORK / folder / NAME / "survey.json"
        view = json.loads(Path(__file__).with_name("views.json").read_text())[NAME][0]
        data = json.loads(path.read_text())
        if data["flow"] != 0 or data["fps"] != 30 or data["errors"]:
            raise ValueError("Use the successful 30 Hz, low stage motion recording")
        track = np.array(data["info"][NAME]["cameraPath"])
        if track.shape != (N, len(view)) or not np.allclose(track, view, rtol=0, atol=1e-6):
            raise ValueError("The camera does not match the calibrated pose")
        bands, meta = jets.model(NAME, folder, CONFIG)
    if meta["length"] < N:
        raise ValueError("Need at least 108 frames")
    a = bands["reach"][:N]
    left, _, rows = CONFIG["boxes"]["reach"]
    top = rows[0] - 8

    def crop(x, y, u, v):
        return a[:, 2*(y-top):2*(v-top), 2*(x-left):2*(u-left)]

    summary = {}
    for key, box in BOXES.items():
        y = crop(*box)
        change = np.abs(np.diff(y.astype("f"), axis=0)).mean()
        summary[key] = np.round([y.mean(), 100*np.mean(y > 140), change], 3).tolist()
    probes = {}
    for x, y, dx, dy in SITES:
        tile = crop(x-26, y-36, x+26, y+36)
        target = [(y, x, x, dx, dy)]
        hits = jets.velocity(tile, x-26, y-36, target, False)[y]["match"]
        probes[f"{x},{y}"] = [[h["lag"], h["accepted"], h["cx"][1], h["cy"][1]] for h in hits]
    return {"summary": summary, "probes": probes}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folders", nargs="+", help="ref or folders under JETS_DIR")
    args = parser.parse_args()
    cv2.setNumThreads(2)
    cv2.setRNGSeed(2181)
    print(json.dumps({f: measure(f) for f in args.folders}, indent=1))
