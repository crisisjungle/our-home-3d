"""Upper clast and curtain. Run in the reconstruction cache, with JETS_DIR set."""
import argparse
import json
from pathlib import Path
import cv2
import numpy as np
import jets_motion as jets


N = 108
NAME = "Filippo"
CONFIG = {"boxes": {"reach": [31, 396, [532, 671]]}, "static": jets.STATIC[NAME]}
BOXES = {
    "front": [90, 596, 105, 630],
    "impact": [227, 617, 317, 643],
    "return": [282, 608, 353, 653],
    "rear": [200, 550, 218, 596],
}
SITES = [(82, 575, 6, 4), (92, 590, 9, 5), (99, 615, 10, 6), (104, 635, 10, 6)]
SITES += [(x, y, 9, 5) for x, y in [(250, 623), (278, 631), (302, 638), (317, 623)]]


def measure(folder):
    if folder == "ref":
        bands, meta = jets.source(NAME, CONFIG, label="wash32")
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
