"""Small deterministic CPU z-buffer used to reject hidden texture projections."""

import ctypes
import os
import subprocess
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np


@lru_cache
def load():
    cpp = Path(__file__).resolve().with_suffix(".cpp")
    lib = Path.cwd() / "bart-pix.so"
    if not lib.exists() or lib.stat().st_mtime < cpp.stat().st_mtime:
        subprocess.run(
            [
                os.environ.get("CXX", "c++"),
                "-std=c++17",
                "-O3",
                "-fPIC",
                "-dynamiclib" if sys.platform == "darwin" else "-shared",
                str(cpp),
                "-o",
                str(lib),
            ],
            check=True,
        )
    fn = ctypes.CDLL(str(lib)).gbuffer
    f = np.ctypeslib.ndpointer(np.float32, flags="C_CONTIGUOUS")
    i = np.ctypeslib.ndpointer(np.int32, flags="C_CONTIGUOUS")
    fn.argtypes = [f, i, ctypes.c_int, ctypes.c_int, ctypes.c_int, f, i, f]
    fn.restype = None
    return fn


def raster(v, faces, w, h):
    dep = np.full((h, w), np.inf, dtype="f")
    ix = np.full((h, w), -1, dtype="i")
    bar = np.zeros((h, w, 3), dtype="f")
    load()(
        np.ascontiguousarray(v, dtype="f"),
        np.ascontiguousarray(faces, dtype="i"),
        len(faces),
        int(w),
        int(h),
        dep,
        ix,
        bar,
    )
    return dep, ix, bar


def unit(x):
    return x / np.maximum(1e-9, np.linalg.norm(x, axis=-1, keepdims=True))


def normals(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    p = np.cross(b - a, c - a)
    m = np.zeros_like(v, dtype="f")
    for j in range(3):
        np.add.at(m, f[:, j], p)
    return unit(m)


def sample(ix, bar, f, attr):
    return np.einsum("ij,ijk->ik", bar, attr[f[ix]])
