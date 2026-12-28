"""Portable release checks. Assets and saved replay reports need only the standard library."""

import argparse
import base64
import hashlib
import json
import zlib
from array import array
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(p):
    return json.loads(p.read_bytes())


def require(ok, label):
    if not ok:
        raise ValueError(label)


def validated(record, name):
    expected = read(HERE / "sources.json")["runtime"][name]
    data = record.copy()
    raw = zlib.decompress(
        base64.b64decode(
            data.pop("data" if name == "eastern-cover" else "offsets"), validate=True
        )
    )
    meta = {**data, "bytes": len(raw), "raw_sha256": hashlib.sha256(raw).hexdigest()}
    require(meta == expected, f"{name} decoded data or geometry differs: {meta}")
    nx, ny = meta["nx"], meta["ny"]
    c = 2 if name == "eastern-cover" else 1
    stride = nx * c
    a = array("b", raw)
    require(len(a) == stride * ny, name + " length")
    require(not any(a[:stride]) and not any(a[-stride:]), name + " north/south taper")
    for k in range(c):
        require(
            not any(a[k::stride]) and not any(a[stride - c + k :: stride]),
            name + " east/west taper",
        )
    if c == 1:
        require(
            sum(v != 0 for v in a) == 21241 and (min(a), max(a)) == (-75, 81),
            name + " offset range",
        )
        for lag in [1, stride]:
            require(
                max(abs(x - y) for x, y in zip(a, a[lag:])) <= 7,
                name + " discontinuity",
            )
    else:
        require(
            sum(bool(x or y) for x, y in zip(a[::2], a[1::2])) == 152082,
            name + " footprint",
        )
        require(min(a[1::2]) >= -30 and max(a[1::2]) <= 29, name + " contact code")
    return meta


def validate_assets(path, installed=False):
    if installed:
        layers = [
            r for r in read(path / "detail.json") if r["kind"] == "eastern-gullies"
        ]
        require(len(layers) == 1, "Expected exactly one eastern-gullies layer")
        height = layers[0]
    else:
        height = read(path / "eastern-gullies.json")
    for name, record in [
        ("eastern-gullies", height),
        ("eastern-cover", read(path / "eastern-cover.json")),
    ]:
        meta = validated(record, name)
        print(name, meta["raw_sha256"])


def validate_measurements(path):
    expected = {3639: 53910, 7655: 82157, 7726: 75575, 7654: 12681}
    for k, count in expected.items():
        r = read(path / f"pair{k}.json")
        require(r["kept"] == count, f"{k} stereo candidate count {r['kept']}")
    d = read(path / "geometry.json")
    require(
        d["nFine"] == 21241 and d["nSeeds"] == 590 and d["nGridChanged"] == 1336,
        "Correction coverage",
    )
    require(
        d["hMinMax"][0] > 103 and d["hMinMax"][1] < 181 and d["slope"] < 0.16,
        "Correction height or gradient",
    )
    rows = d["stats"]["changed"][1:]
    require(
        [r["name"] for r in rows] == ["2024-09-11", "2024-09-12"],
        "Missing survey epoch",
    )
    for r in rows:
        require(
            r["n"] == 1336
            and r["better"] > 0.8
            and r["mae"][1] < 0.81 * r["mae"][0]
            and r["after"][2] < r["before"][2],
            r["name"] + " elevations",
        )
    c = read(path / "contacts.json")
    require(c["clusters"] == 90 and c["cellsOver25"] == 1599, "Contact clusters")
    require(
        [r["key"] for r in c["held"]] == ["bay168", "bay172"],
        "Missing shore comparison",
    )
    for r in c["held"]:
        require(
            r["negative"] > 0.93 and r["count"] > 7000, r["key"] + " local contrast"
        )
    print("Two 2024 surveys and two shore photographs verified")


def validate_replay(new, old=None):
    d = read(new / "gl.json")
    for field in (
        "seam",
        "normals",
        "uv",
        "legacy",
        "position",
        "floor",
        "localNormals",
    ):
        require(d[field] == 0, field)
    require(
        d["changed"] == 21241 and abs(d["summit"] - 463) < 0.001,
        "Applied vertex count or peak",
    )
    require(
        d["shared"] > 19000 and d["expanded"] == 65 and d["active"] > 580000,
        "Mesh diagnostics",
    )
    frag = d["fragments"]
    require(
        frag["near"] > 3500 and frag["floating"] == 0 and frag["clipped"] == 0,
        "Near fragment anchors",
    )
    require(0 < frag["minBase"] and 0 < frag["maxTop"] < 0.65, "Near fragment bounds")
    require(
        len(d["clearance"]) == 27
        and min(v["min"] for v in d["clearance"].values()) > 10.0,
        "Camera clearance",
    )
    require(
        d["variants"] and max(len(v["samplers"]) for v in d["variants"]) <= 16,
        "Shader table",
    )
    if old:
        a = read(old / "gl.json")
        for key in ["controlHash", "stoneHash", "priorHash"]:
            require(a[key] == d[key], key)
        require(frag["layout"] == a["fragments"]["layout"], "Existing instance data")
        require(d["instances"] - a["instances"] == 1960, "Additional fragments")
        require(d["totalBytes"] - a["totalBytes"] < 2700000, "Mesh overhead")
    print("Browser diagnostics verified")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", default=Path.cwd(), type=Path)
    p.add_argument("--measurements", type=Path)
    p.add_argument("--replay", type=Path, help="New replay directory with gl.json")
    p.add_argument("--prior", type=Path, help="Paired previous replay with gl.json")
    args = p.parse_args()
    validate_assets(args.repo / "web/iceland", installed=True)
    if args.measurements:
        validate_measurements(args.measurements)
        validate_assets(args.measurements)
    if args.replay:
        validate_replay(args.replay, args.prior)


if __name__ == "__main__":
    main()
