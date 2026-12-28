"""Check published binary layout, camera calibration and optional original photo checksums."""

import hashlib
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from camera import Camera, here, orbit, source, xyz
from scipy.optimize import least_squares

web = here.parents[2] / "web/europe/inside/bart"


def check_mesh(name):
    data = (web / (name + ".bin")).read_bytes()
    n, f = np.frombuffer(data, "<u4", count=2).astype(int)
    assert len(data) == 8 + 14 * n + 6 * f
    vertices = np.frombuffer(data, "<i2", count=n * 3, offset=8).reshape(-1, 3) * 0.0001
    triangles = np.frombuffer(data, "<u2", count=f * 3, offset=8 + 14 * n).reshape(-1, 3)
    normals = np.frombuffer(data, "i1", count=n * 3, offset=8 + n * 10).reshape(-1, 3) / 127.0
    assert np.max(triangles) < n
    assert np.all(np.linalg.norm(normals, axis=1) > 0.97)
    atlas = cv2.imread(str(web / (name + ".webp")))
    assert atlas is not None
    print(name, "vertices", n, "triangles", f, "height", np.ptp(vertices[:, 1]), "atlas", atlas.shape[:2])


def check_survey():
    s = json.loads((here / "station.json").read_text())
    x, z = np.array(s["southWall"]["xz"]).T

    def residual(v):
        return x * v[0] + v[1] - z

    result = least_squares(residual, [0.8, -3], loss="soft_l1", f_scale=0.015)
    assert np.allclose(result.x, s["southWall"]["parameters"], atol=0.0001)
    assert np.isclose(np.mean(abs(result.fun)), s["southWall"]["meanAbsResidual"], atol=0.0001)
    assert len(orbit) == 22 and len(xyz) == 3962
    for q in orbit:
        c = Camera(q)
        assert np.allclose(c.rotation.T @ c.rotation, np.eye(3), atol=0.0001)
        assert len(c.seen) > 0
        assert max(c.w, c.h) == 1512
    print(len(xyz), "triangulated ties", len(x), "marks on south wall")


def check_reliefs():
    details = json.loads((web / "surround.json").read_text())
    end = 0
    for uv in details.values():
        assert np.all(np.array(uv[:2]) + np.array(uv[2:4]) <= 1)
        if len(uv) == 8:
            w, h, depth, offset = uv[4:]
            assert offset == end and depth > 0
            end += w * h
    assert end == (web / "surround.bin").stat().st_size
    print(len(details), "atlas regions", end, "relief samples")


def checksums(directory):
    credits = (web / "CREDITS.txt").read_text()
    for spec in source.values():
        assert spec["url"] in credits
        if directory:
            data = (directory / spec["file"]).read_bytes()
            assert hashlib.sha256(data).hexdigest() == spec["sha256"], spec["file"]
    print(len(source), "photo credits", "and hashes" if directory else "")


if __name__ == "__main__":
    for name in ("apostle", "solari"):
        check_mesh(name)
    check_reliefs()
    check_survey()
    checksums(Path(sys.argv[1]) if len(sys.argv) > 1 else None)
