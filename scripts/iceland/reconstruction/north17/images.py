"""Native chip assembly, no orthorectification or imputation."""

import base64
import hashlib
import io
import struct
import zlib

from common import CACHE, OUT, Image, cached, cams, checked, note, np, procure, shots


def decode(raw, meta, size):
    width, height = size
    if "tiff_counts" not in meta:
        return np.frombuffer(raw, dtype=np.uint8).reshape(height, width)
    counts = np.frombuffer(
        zlib.decompress(base64.b64decode(meta["tiff_counts"])), dtype="<u2"
    ).astype("<u4")
    if len(counts) != height or counts.sum() != len(raw):
        raise ValueError("Strip offsets do not match TIFF data.")
    # LZW predictor 2, one 8-bit grey row per strip. The original per-row byte
    # counts in the download manifest let us decode a bounded range losslessly.
    attrs = {
        256: (4, width),
        257: (4, height),
        258: (3, 8),
        259: (3, 5),
        262: (3, 1),
        273: (4, 0),
        277: (3, 1),
        278: (4, 1),
        279: (4, 0),
        284: (3, 1),
        317: (3, 2),
        339: (3, 1),
    }
    offset = 8 + 2 + len(attrs) * 12 + 4
    attrs[273] = (4, offset)
    attrs[279] = (4, offset + 4 * height)
    stream = io.BytesIO()
    stream.write(struct.pack("<2sHIH", b"II", 42, 8, len(attrs)))
    for key, (typ, value) in sorted(attrs.items()):
        stream.write(
            struct.pack("<HHII", key, typ, height if key in (273, 279) else 1, value)
        )
    starts = offset + 8 * height + np.cumsum(counts) - counts
    stream.write(struct.pack("<I", 0))
    stream.write(starts.astype("<u4").tobytes())
    stream.write(counts.tobytes())
    stream.write(raw)
    stream.seek(0)
    frame = np.array(Image.open(stream))
    checked(frame.shape, (height, width), "Decoded negative")
    return frame


def original(n):
    item = shots[n]
    meta = item["original"]
    return procure(
        item["source"],
        cached("film/" + n + ".tif", meta["cache"]),
        meta["sha256"],
        meta["size"],
    )


def build(n):
    item = shots[n]
    meta = item["original"]
    q = cams[n]
    if "ranges" not in meta:
        return original(n)
    x0, y0, x1, y1 = meta["crop_xyxy"]
    assert np.allclose(
        np.array(q["quicklook_to_native"]) @ q["quicklook_projection"],
        q["native_projection"],
    )
    assert np.allclose(
        np.array([[1, 0, -x0], [0, 1, -y0], [0, 0, 1]]) @ q["native_projection"],
        q["crop_projection"],
    )
    dest = OUT / "film"
    dest.mkdir(exist_ok=True)
    fn = dest / f"{n}-chip.tif"
    if fn.exists():
        checked(
            hashlib.sha256(np.array(Image.open(fn)).tobytes()).hexdigest(),
            meta["crop_sha256"],
            fn,
        )
        return fn
    chip = np.empty((y1 - y0, x1 - x0), "uint8")
    top = y0
    for m in meta["ranges"]:
        a, b = m["rows"]
        start, stop = m["byte_range"]
        checked(a, top, "Non-contiguous scan")
        file = procure(
            item["source"],
            CACHE / f"film/{n}-{a}-{b}.bin",
            m["sha256"],
            stop - start,
            (start, stop),
        )
        pixels = decode(file.read_bytes(), m, (meta["resolution"][0], b - a))
        checked(hashlib.sha256(pixels.tobytes()).hexdigest(), m["pixels_sha256"], file)
        end = min(b, y1)
        chip[a - y0 : end - y0] = pixels[: end - a, x0:x1]
        top = b
    assert top >= y1
    checked(hashlib.sha256(chip.tobytes()).hexdigest(), meta["crop_sha256"], n)
    Image.fromarray(chip).save(fn, compression="tiff_deflate")
    note(
        fn.with_suffix(".json"),
        {
            "plate": n,
            "source": item["source"],
            "xyxy_half_open": meta["crop_xyxy"],
            "projection": q["crop_projection"],
            "pixel_sha256": meta["crop_sha256"],
        },
    )
    return fn
