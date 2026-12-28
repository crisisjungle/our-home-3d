"""Check apparent water landmarks against the moving surface in four views."""
import argparse
import json
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
VIEWS = json.loads((HERE.parent / "pool27/views.json").read_text())
NAMES = ["poolG", "pool68", "pool84", "pool106"]
# Approximate centres in rectified 1152 x 648 pixels. The exposures and
# discharge are different. These are not four views of the same particles.
MARKS = {
    "head": [[599,94], [489,88], [506,87], [503,86]],
    "divide": [[611,157], [511,133], [538,128], [516,127]],
    "middle": [[605,235], [502,201], [523,195], [510,192]],
    "step": [[605,299], [498,254], [524,251], [510,249]],
    "drain": [[603,397], [486,321], [520,323], [508,326]],
    "north": [[661,301], [549,258], [562,253], [547,251]],
    "bead": [[691,315], [575,266], [585,262], [560,258]],
    "hair": [[701,414], [597,338], [601,347], [572,344]],
}


def project(view, points):
    pose = VIEWS[view][0]
    start, end = np.asarray(pose[:3]), np.asarray(pose[3:6])
    fov, roll, ox, oy = pose[6:10]
    f = (end-start)/np.linalg.norm(end-start)
    r = np.cross(f, [0., 0., 1.])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    c, s = np.cos(roll), np.sin(roll)
    coordinates = (points-start) @ np.stack([c*r+s*u, s*r-c*u, f]).T
    centre = np.array([1152*(.5+ox), 648*(.5+oy)])
    return centre + coordinates[:, :2]/coordinates[:, 2:] * 324/np.tan(np.radians(fov/2))


def evaluate(folder):
    # Sample the mean vertex tracks during one turn. The sheet is common
    # to the three levels after release. Transparency changes with flow.
    uv = np.fromfile(folder/"rib1.vtx", "<f4").reshape(-1, 9)
    xyz = np.fromfile(folder/"rib1.pos", "<f4").reshape(-1, len(uv), 3)
    idx = np.lexsort((uv[:, 6], uv[:, 3])).reshape(82, 76)
    lanes = xyz.mean(0, dtype=np.float64)[idx[:, 27:]]
    f = np.arange(10)[None, None, :, None]/10
    a, b = lanes[:, :-1, None, :], lanes[:, 1:, None, :]
    pts = (a+(b-a)*f).reshape(-1, 3)
    pixels = np.stack([project(k, pts) for k in NAMES], 1)
    result = {}
    for label, marks in MARKS.items():
        errors = np.linalg.norm(pixels-marks, axis=2)
        cost = np.sum(errors**2, axis=1)
        i = np.argmin(cost)
        hold = [errors[np.argmin(cost-errors[:, k]**2), k] for k in range(4)]
        result[label] = dict(enu=pts[i].round(3).tolist(), pixels=errors[i].round(2).tolist(),
                             heldOut=np.round(hold, 2).tolist())
    report = {"views": NAMES, "landmarks": result}
    (folder/"fit.json").write_text(json.dumps(report, indent=1)+"\n")
    for k in ["pixels", "heldOut"]:
        errors = np.array([m[k] for m in result.values()])
        print(k, "median, maximum", np.percentile(errors, [50, 100]))
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("capture", type=Path)
    args = parser.parse_args()
    evaluate(args.capture)
