"""Register the four sill faces on the south side of the upper falls.

Use five partly overlapping windows. Their geometry comes from each
full sensor, and overlapping observations of a patch are never treated
as independent stations. Cameras 68 and 114 stay out of the solver.
"""

import argparse
import json
from pathlib import Path

from alcove_match import check, model, save
from tooth_views import IMAGES

DIR = Path("work/south18")
GROUPS = json.loads(Path(__file__).with_name("chute-crops.json").read_text())


def pairs():
    near = [32, 36, 99, 76]
    face = [106, 83, 84, 137]
    for group, crops in GROUPS.items():
        for i, a in enumerate(near):
            views = [*near[i + 1 :], 135, 24]
            if group != "push":
                views += [106, 145, 84] if i < 2 else [83, 84]
            for b in views:
                if str(b) in crops:
                    yield (
                        a,
                        b,
                        crops[str(a)],
                        crops[str(b)],
                        DIR / f"{group}-{a}-{b}.npz",
                    )
        for a in face:
            for b in [135, 145] if group == "push" else [135, 145, 23, 35]:
                if str(b) in crops:
                    yield (
                        a,
                        b,
                        crops[str(a)],
                        crops[str(b)],
                        DIR / f"{group}-{a}-{b}.npz",
                    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--device", choices=["cpu", "mps", "cuda"], default="cpu")
    arg = p.parse_args()
    DIR.mkdir(exist_ok=True, parents=True)
    net = model(arg.device)
    paths = {k: check(*IMAGES[k]) for k in {a for pair in pairs() for a in pair[:2]}}
    for i, j, u, v, f in pairs():
        if not f.exists():
            save(net, f, paths[i], paths[j], u, v)
