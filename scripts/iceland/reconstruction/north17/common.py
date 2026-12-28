"""Inputs to the 1975 and 1991 film / ArcticDEM reconstruction."""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np  # noqa: F401
from PIL import Image

HERE = Path(__file__).resolve().parent
Image.MAX_IMAGE_PIXELS = 320000000


def read(name):
    return json.loads((HERE / name).read_text(encoding="utf8"))


def digest(path):
    with Path(path).open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def checked(value, expected, subject):
    if value != expected:
        raise ValueError(
            f"{subject} differs from the recorded input: {value} (expected {expected})"
        )


def note(path, record):
    path.write_text(
        json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


sources = read("sources.json")
cams = read("cameras.json")
shots = sources["aerial"]["plates"]
strips = sources["satellite"]["strips"]
LOCAL = sources["crs"]
REPLAY = read("survey.json")
CACHE = Path(os.environ["N17_CACHE"])
OUT = Path(os.environ["N17_OUT"])
RECON = Path(os.environ["N17_RECON"])
ALLOW = os.environ.get("N17_DOWNLOAD") == "1"
sys.path.insert(1, str(RECON))
from geo import ROOT
from geo import Ground as BaseGround

import film  # noqa: F401


class Ground(BaseGround):
    """Reconstruct the comparison surface if the optional patch has already landed."""

    def details(self, records=None):
        if records is None:
            data = json.loads((ROOT / "web/iceland/detail.json").read_bytes())
            records = [
                p for p in data if p["kind"] not in {
                    "western-gullies", "western-runout", "northern-shingle", "northern-cape", "south-shoulder"
                }
            ]
        super().details(records)


def procure(url, path, sha, limit, span=None):
    """Use only listed public inputs. Existing raw data are immutable."""
    if path.exists():
        checked(digest(path), sha, path)
        return path
    if not ALLOW:
        raise FileNotFoundError(f"{path} missing. Use --download for published data.")
    path.parent.mkdir(parents=True, exist_ok=True)
    start, stop = span if span else (0, limit)
    partial = path.with_suffix(path.suffix + ".part")
    n = partial.stat().st_size if partial.exists() else 0
    if n < stop - start:
        h = partial.with_suffix(".headers")
        part = partial.with_suffix(".next")
        cmd = [
            "curl",
            "-fsSL",
            "--connect-timeout",
            "20",
            "--max-time",
            "5400",
            "--max-filesize",
            str(stop - start - n),
            "-A",
            "KirkjufellSurvey/1.0 (public field research)",
            "-D",
            str(h),
            "-o",
            str(part),
        ]
        if span or n:
            cmd += ["-r", f"{start + n}-{stop - 1}"]
        run = subprocess.run([*cmd, url], check=False)
        if (span or n) and (
            not h.exists()
            or f"content-range: bytes {start + n}-{stop - 1}/"
            not in h.read_text().lower()
        ):
            raise ValueError(f"Incorrect partial response for {url}")
        if part.exists():
            with partial.open("ab") as w, part.open("rb") as r:
                while buf := r.read(1024 * 1024):
                    w.write(buf)
            part.unlink()
        run.check_returncode()
    checked(digest(partial), sha, partial)
    partial.replace(path)
    return path


def cached(relative, canonical):
    p = CACHE / relative
    legacy = CACHE.parent.parent / canonical
    return legacy if not p.exists() and legacy.exists() else p


def preview(n):
    d = shots[n]["quicklook"]
    return procure(
        d["url"], cached("thumbs/" + n + ".webp", d["cache"]), d["sha256"], d["size"]
    )
