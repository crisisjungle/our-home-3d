"""Reconstruct and check the south-bank rock from labelled stereo observations.

Run after jets_camera.py from the reconstruction cache. The least-squares
fit fixes the three cameras for stills 23, 84 and 68. Glenn and 137 are
checks in the last fit, not blind benchmark views: earlier previews used
all five. No film is a source of texture. Only the CC0 still by Joe deSousa
(Commons File:Kirkjufellsfoss_Waterfall_(28352251847).jpg) supplies scalar
luminance samples, and all samples are checked against the runtime mesh.
Add --basin to also measure the half-submerged block and bank cleft using
the separate basin_views.py radial rig and full-resolution CC controls.
"""

import argparse
import base64
import json
import subprocess

import cv2
import numpy as np
from geo import ROOT
from jets_camera import PHOTOS, WORK, matrix
from scipy.optimize import least_squares

cams = ["Glenn", "Waitblock", 84, 68, 137]
# (original view x, y at the crop origin, enlargement)
crop = [[90.5, 637.5, 8.0], [275.0, 572.5, 6.0], [322.0, 560.0, 8.0], [500.0, 452.5, 8.0], [310.0, 499.5, 8.0]]
picks = {
    "apex": [(472, 89), (540, 88), (598, 173), (510, 144), (487, 171)],
    "ledge": [(417, 115), (458, 116), (528, 199), (434, 177), (431, 201)],
    "west": [(268, 182), (230, 193), (357, 265), (289, 296), (273, 275)],
    "north": [(527, 102), (612, 107), (648, 193), (578, 173), (562, 194)],
    "notch": [(339, 230), (355, 241), (431, 332), (430, 351), (342, 314)],
    "lip": [(124, 319), (92, 338), (203, 409), None, None],
    "cleft": [(312, 351), (338, 379), (423, 447), None, None],
    "right": [(589, 196), (668, 221), (690, 277), (614, 261), (599, 285)],
    "stripe": [(578, 277), (661, 281), (677, 373), None, None],
    "low": [(115, 368), (68, 394), (184, 447), None, None],
    "pin": [(366, 312), (394, 343), (482, 402), (499, 454), None],
}
# uncertain lens registration for 137, taken with substantial spray
sigmas = np.array([[1.4, 1.2], [2.3, 2.4], [1.4, 1.4], [2.6, 2.6], [2.4, 6.0]])


def labels():
    result = {}
    for k, row in picks.items():
        result[k] = np.array(
            [[x + u[0] / z, y + u[1] / z] if u else [np.nan, np.nan] for u, (x, y, z) in zip(row, crop)]
        )
    return result


ORDERS = ["xlz", "lbz", "bcz", "cdz", "dez", "zef", "zfy", "zyx", "fgy"]


def reflectance(steps=8):
    keymap = dict(
        zip("xlbyzcdfge", ["apex", "ledge", "west", "north", "notch", "lip", "cleft", "stripe", "right", "pin"])
    )
    keys = {k: labels()[v][2] for k, v in keymap.items()}
    rgb = cv2.imread(str(PHOTOS[84]))[:, :, ::-1]
    w, h = rgb.shape[1], rgb.shape[0]
    samples = []
    for code in ORDERS:
        pts = np.array([keys[k] for k in code])
        tri = (
            np.array([[steps - r - j, j, r] for r in range(steps + 1) for j in range(steps - r + 1)], float) / steps
        )
        # Pull silhouette samples inside to exclude foam from the other side.
        xy = (0.92 * tri + 0.08 / 3) @ pts * [w / 960, h / 641] - 0.5
        tones = []
        for x, y in xy:
            u, v = np.rint([x, y]).astype(int)
            px = rgb[v - 1 : v + 2, u - 1 : u + 2].reshape(-1, 3)
            d = np.median(px, axis=0)
            tones.append(d)
        s = np.array(tones)
        l = s @ [0.299, 0.587, 0.114]
        samples.extend(np.rint(l).astype(np.uint8).tolist())
    return base64.b64encode(bytes(samples)).decode("ascii")


def runtime():
    # Each 8x8 triangular subdivision emits 45 samples in row order.
    # Interrogate the same JS data as makeFalls, including chipped corners.
    query = """
    import {pathToFileURL} from "node:url"
    const {foregroundBlock}=await import(pathToFileURL(process.argv[1]))
    const vertices=[],weather=[],faces=[]
    let n=0
    foregroundBlock(vertices,weather,faces,()=>1.58,()=>{n++;return .5})
    if(n!==56||vertices.length!==3*45*87||weather.length!==4*45*87)
        throw Error('New subdivision: review landmark indices')
    console.log(JSON.stringify(vertices))
    """
    source = ROOT / "web/iceland/foreground.js"
    raw = subprocess.check_output(["node", "--input-type=module", "--eval", query, str(source)])
    xyz = np.asarray(json.loads(raw)).reshape(-1, 3)[:, [0, 2, 1]] * [-1.0, 1.0, 1.0]
    idx = [(3, 44), (0, 44), (0, 8), (10, 44), (4, 44), (6, 8), (7, 8), (12, 8), (9, 44), (55, 8), (8, 8)]
    assert len(idx) == len(picks)
    points = xyz[[a * 45 + b for a, b in idx]]
    signature = reflectance()
    if signature not in source.read_text():
        raise ValueError("Clast luminance mismatch. Check archived image, labels and subdivision.")
    return points, len(base64.b64decode(signature))


def fit():
    views = json.loads((WORK / "poses.json").read_text())
    M = np.stack([np.array(views[k]["projection"]) if isinstance(k, str) else matrix(k) for k in cams])
    U = np.stack(list(labels().values()))
    fit_ids = [1, 2, 3]

    def project(q):
        uv = np.einsum("kj,imj->kim", q, M[:, :, :3]) + M[:, :, 3]
        return uv[:, :, :2] / uv[:, :, 2:3]

    def cost(q):
        err = (project(q.reshape(-1, 3)) - U) / sigmas
        v = err[:, fit_ids]
        return v[np.isfinite(U[:, fit_ids])]

    q = least_squares(cost, np.tile([75.55, 4.7, 2.68], len(picks)), x_scale="jac", loss="soft_l1").x.reshape(-1, 3)
    baked, samples = runtime()
    out = {
        "fit": [cams[id] for id in fit_ids],
        "luma_samples": samples,
        "source": "Joe deSousa, Wikimedia Commons photo 84, CC0",
        "landmarks": {
            key: {"fit_m": a.round(5).tolist(), "mesh_m": b.round(5).tolist()} for key, a, b in zip(picks, q, baked)
        },
        "cameras": {},
    }
    for i, name in enumerate(cams):
        old = project([[74.52, 3.6, 2.63]])[0, i]
        visible = np.isfinite(U[:, i, 0])

        def check(X, i=i, visible=visible):
            err = project(X)[visible, i] - U[visible, i]
            delta = np.linalg.norm(err, axis=1)
            return {
                "n": len(err),
                "q50_q90_px": np.percentile(delta, [50, 90]).round(4).tolist(),
                "error_uv_px": err.round(3).tolist(),
            }

        d = out["cameras"][str(name)] = {
            "apex_uv_px": U[0, i].round(3).tolist(),
            "old_apex_uv_px": old.round(3).tolist(),
            "mesh_apex_uv_px": project(baked)[0, i].round(3).tolist(),
            "marks": [s for s, ok in zip(picks, visible) if ok],
            "fit": check(q),
            "mesh": check(baked),
        }
        print(
            name,
            "apex",
            d["apex_uv_px"],
            "old",
            d["old_apex_uv_px"],
            "current",
            d["mesh_apex_uv_px"],
            "mesh P50/P90",
            d["mesh"]["q50_q90_px"],
        )
    path = WORK / "data" / "stone-fit.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, indent=2) + "\n")


def wet_stones():
    """Secondary wet crowns, measured using the independent radial rig.

    Uses the full, uncropped CC photos in basin15. The time-varying water
    line is not a fixed landmark. The moving Glenn video only checks the
    apex and stays excluded from the fit.
    """
    from basin_views import DIR, P, radial
    from jets_camera import screen

    rig = json.loads((DIR / "rig.json").read_text())
    projection = np.array(json.loads((WORK / "poses.json").read_text())["Glenn"]["projection"])

    def solve(keys, marks, sigma, seed, observed, old, current):
        def project(x):
            out = []
            for k in keys:
                p = np.asarray(rig[str(k)]["p"])
                out.append(radial(k, p, screen(P(k, p), x)))
            return np.stack(out, axis=1)

        def cost(q):
            return ((project(q.reshape(-1, 3)) - marks) / sigma).ravel()

        x = least_squares(cost, np.tile(seed, len(marks)), x_scale="jac", loss="soft_l1").x.reshape(-1, 3)
        old_uv, new_uv = screen(projection, np.array([old, current])).round(3)
        print(keys, "crown ENU", x[0].round(3), "Glenn", observed, old_uv, new_uv)
        return {
            "views": keys,
            "labels_px": marks,
            "triangulated_m": x.round(5).tolist(),
            "residuals_native_px": (project(x) - marks).round(3).tolist(),
            "apex_error_m": round(float(np.linalg.norm(x[0] - current)), 5),
            "Glenn_check": {"observed": observed, "old": old_uv.tolist(), "current": new_uv.tolist()},
        }

    js = """
    import {pathToFileURL} from "node:url"
    const {washStones}=await import(pathToFileURL(process.argv[1]))
    const xyz=[]
    let n=0
    washStones(xyz,[],[],()=>1.5,()=>{n++;return .5})
    if(n!==112)throw Error("Random draw count changed")
    console.log(JSON.stringify([0,14*4*10].map(i=>[-xyz[i*3],xyz[i*3+2],xyz[i*3+1]])))
    """
    src = ROOT / "web/iceland/foreground.js"
    pool, bank = json.loads(subprocess.check_output(["node", "--input-type=module", "--eval", js, str(src)]))
    # Crown, north tip, toe, southern edge and cleft, in native pixels.
    wet = solve(
        [23, 106, 114],
        [
            [[1143, 2277], [909, 2412], [634, 1705]],
            [[1308, 2344], [1064, 2469], [674, 1735]],
            [[1162, 2346], [930, 2483], [606, 1734]],
            [[989, 2325], [754, 2467], [525, 1745]],
            [[1050, 2340], [819, 2484], [538, 1743]],
        ],
        [[8, 4], [4, 4], [4, 3]],
        [67.7, 2.24, 2.43],
        [107.25, 613.125],
        [68.11, 2.51, 2.05],
        pool,
    )
    small = solve(
        [23, 84, 68],
        [[[1756, 2598], [2710, 3784], [2883, 2391]]],
        [[3, 3], [6, 6], [5, 5]],
        [75.91, 5.81, 2.47],
        [189.6, 670.0],
        [75.79, 4.31, 2.25],
        bank,
    )
    (WORK / "data" / "wet-fit.json").write_text(json.dumps({"pool": wet, "bank": small}, indent=2) + "\n")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--basin", action="store_true", help="Also check the wet stones using the basin15 radial rig")
    args = p.parse_args()
    fit()
    if args.basin:
        wet_stones()
