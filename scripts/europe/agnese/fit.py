"""Street-level pinhole and corrected study cameras of the south transept."""

import json
import sys

import agnese
import busti
import numpy as np
from common import HERE, proj, snap
from scipy.optimize import least_squares


def measure(study, verbose=False):
    names = study.NAMES
    parameter = study.prior()
    base = np.array([v for v, _ in parameter.values()])
    sd = np.array([s for _, s in parameter.values()])
    start = np.array([c + [0.0, 1.0, 0.0, 0.0, 0.0] for c in study.START])

    init = np.r_[base, start.ravel()]

    def split(q):
        return {**dict(zip(parameter, q[: len(base)])), **getattr(study, "FIXED", {})}, q[
            len(base) :
        ].reshape(-1, 14)

    def evaluate(q, detail=False):
        p, cams = split(q)
        e = list((q[: len(base)] - base) / sd)
        for i, cam in enumerate(cams):
            scales = [
                0.98,
                0.089,
                1.71,
                0.192,
                0.15,
                0.078,
                start[i, 6] * 0.243,
                52,
                63,
                0.073,
                0.027,
                0.014,
                0.065,
                0.046,
            ]
            if names[i] in ("pr9", "pr4"):
                scales = [
                    0.668,
                    0.108,
                    0.81,
                    0.119,
                    0.105,
                    0.031,
                    start[i, 6] * 0.143,
                    48,
                    52,
                    0.036,
                    0.019,
                    0.009,
                    0.047,
                    0.034,
                ]
            if names[i].startswith("ann"):
                scales = [
                    1.16,
                    0.26,
                    5.767,
                    0.024,
                    0.016,
                    0.02,
                    558,
                    35,
                    29,
                    0.003,
                    0.008,
                    0.006,
                    0.012,
                    0.018,
                ]
            e.extend((cam - start[i]) / scales)
        err = [[] for _ in cams]
        for key, obj, s, xy in study.landmarks(p):
            if detail and verbose:
                print(f"{key:15}", end="")
            for i, point in enumerate(xy):
                if point is None:
                    if detail and verbose:
                        print(" " * 16, end="")
                    continue
                residual = np.array(proj(cams[i], *obj)) - point
                err[i].append(residual)
                e.extend(residual / s)
                if detail and verbose:
                    print(f"{residual[0]:7.2f} {residual[1]:7.2f} ", end="")
            if detail and verbose:
                print()
        if detail:
            result = {}
            for k, c, delta in zip(names, cams, err):
                rms = float(np.sqrt(np.mean(np.sum(np.array(delta) ** 2, axis=1))))
                result[k] = {"lens": snap(c), "marks": len(delta), "rmsPx": round(rms, 5)}
                print(k, len(delta), round(rms, 3), np.round(c, 4))
            return {"measures": {k: round(float(v), 7) for k, v in p.items()}, "views": result}
        return np.array(e)

    fit = least_squares(
        evaluate, init, x_scale="jac", loss="soft_l1", f_scale=2.1, ftol=1e-9, max_nfev=550
    )
    assert fit.success
    record = evaluate(fit.x, True)
    print(record["measures"])
    return record


if __name__ == "__main__":
    names = {"agnese": agnese, "busti": busti}
    for key, module in names.items():
        output = measure(module, "--verbose" in sys.argv)
        (HERE / (key + ".json")).write_text(json.dumps(output, indent=2) + "\n")
