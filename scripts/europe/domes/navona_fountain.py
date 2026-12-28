"""Reproject licensed photographs onto a visual hull of each Neptune fountain group.

Run from the directory of <key>.jpg files in navona_sources.json. Unedited input
hashes are checked before use. With --write the quantised meshes and WebP atlases
are saved under web/europe/place/navona. Default mode verifies local evidence and
the geometry, then reports per-image residuals. Optional --proofs writes only
local diagnostic crops in the specified directory.

The metric scaffold is an estimate tied to the modelled pool and paving. Six
silhouettes constrain the main stone group, nine camera views register its
landmarks. Water, visitors, foreground horses and the bronze shaft are masked out.
Geometry hidden in all angles is estimated from the measured sections.
Additional build dependencies used with the existing OpenCV/Numpy/SciPy:
scikit-image 0.26.0, fast-simplification 0.2.0, xatlas 0.0.11. The manifest
stores region=(left,top,right,bottom), size=(width,height) of each tracing;
pose=(azimuth,u,v,pixels/metre,focal length,pitch,roll) uses radians and pixels.
Marks are [initial xyz, tolerance xyz, tolerance in pixels, image1 uv, ...].
A mask's first loop is the perimeter, remaining loops delimit openings.
'exclude' suppresses painting, 'occluded' also suppresses carving.
Run from a cache of unmodified JPGs named after navona_sources.json keys.
"""

import argparse
import itertools
import json
from pathlib import Path

import cv2
import fast_simplification
import numpy as np
import xatlas
from navona_elevations import read
from scipy import ndimage
from scipy.optimize import least_squares
from skimage.measure import marching_cubes

OUTPUT = Path(__file__).resolve().parents[3] / "web/europe/place/navona"
DATA = Path(__file__).with_name("navona_sections.json")


# Object-local x goes into the view at zero azimuth. y is absolute height
# over the piazza. z goes right. The central sculpture faces south.
def project(xyz, cam):
    a, u, v, ppu, f, p, r, y0 = cam
    x, y, z = xyz.T
    dx = np.cos(a) * x + np.sin(a) * z
    dy = y - y0
    w = 1 + (dx * np.cos(p) + dy * np.sin(p)) * ppu / f
    du = ppu * (np.cos(a) * z - np.sin(a) * x) / w
    dv = ppu * (dx * np.sin(p) - dy * np.cos(p)) / w
    return np.c_[u + du * np.cos(r) - dv * np.sin(r), v + dv * np.cos(r) + du * np.sin(r)]


def solve(spec):
    ref = np.array([v["pose"] for v in spec["images"].values()], float)
    cc = np.array(
        [
            v.get("deviation", [0.22, 21, 23, 0.067 * v["pose"][3], 0.128 * v["pose"][4], 0.05, 0.024])
            for v in spec["images"].values()
        ],
        float,
    )
    y0 = spec["pivot"]
    if not spec.get("marks"):
        return np.c_[ref, np.full(len(ref), y0)], None
    marks = list(spec["marks"].values())
    initial = np.array([v[0] for v in marks], float)
    ss = np.array([v[1] for v in marks], float)
    sigma = np.array([v[2] for v in marks], float)
    pts = np.array([[i if i else [np.nan, np.nan] for i in v[3:]] for v in marks])
    if pts.shape != (len(marks), len(ref), 2):
        raise ValueError("Missing landmark observations")

    def split(params):
        return params[: ref.size].reshape(-1, 7), params[ref.size :].reshape(-1, 3)

    def errors(cams, obj):
        return np.array([project(obj, (*c, y0)) - pts[:, i] for i, c in enumerate(cams)])

    def objective(params):
        cams, obj = split(params)
        res = errors(cams, obj) / sigma[None, :, None]
        # Tip, upper grip and lower grip of the straight bronze shaft.
        e = np.cross(obj[3] - obj[0], obj[1] - obj[0]) / 0.018 if spec.get("shaft") else []
        return np.r_[((cams - ref) / cc).ravel(), ((obj - initial) / ss).ravel(), res[np.isfinite(res)], e]

    fit = least_squares(
        objective, np.r_[ref.ravel(), initial.ravel()], loss="soft_l1", f_scale=1.8, max_nfev=39
    )
    cams, obj = split(fit.x)
    residuals = errors(cams, obj)
    return np.c_[cams, np.full(len(cams), y0)], residuals


def polygons(shape, loops):
    mask = np.zeros(shape, np.uint8)
    for j, path in enumerate(loops):
        cv2.fillPoly(mask, [np.int32(path).reshape(-1, 2)], 1 if j == 0 else 0)
    return mask


def planes(cams, spec):
    layers = []
    for i, (name, data) in enumerate(spec["images"].items()):
        if not data.get("mask"):
            continue
        w, h = data["size"]
        view = polygons((h, w), data["mask"])
        visible = view.copy()
        for loop in data.get("exclude", []):
            cv2.fillPoly(visible, [np.int32(loop).reshape(-1, 2)], 0)
        outline = view.copy()
        for loop in data.get("occluded", []):
            poly = [np.int32(loop).reshape(-1, 2)]
            cv2.fillPoly(outline, poly, 1)
            cv2.fillPoly(visible, poly, 0)
        dist = cv2.distanceTransform(outline, cv2.DIST_L2, 5) - cv2.distanceTransform(
            1 - outline, cv2.DIST_L2, 5
        )
        layers.append((name, cams[i], dist, visible))
    return layers


def build(layers, spec):
    scale, limit = spec["step"], spec["faces"]
    # Positive signed distances mark the intersection of the silhouettes.
    minimum, maximum = np.float32(spec["box"])
    size = np.int32(np.ceil((maximum - minimum) / scale))
    above = np.arange(size[2])
    up = np.arange(size[1])
    line = np.arange(size[0])
    shape = tuple(size)
    density = np.full(shape, -1, dtype=np.float32)
    for a in range(0, size[0], 6):
        b = min(size[0], a + 6)
        xyz = (
            np.stack(np.meshgrid(line[a:b], up, above, indexing="ij"), -1).reshape(-1, 3).astype(np.float32)
            * scale
            + minimum
        )
        depth = []
        for name, c, d, _ in layers:
            uv = project(xyz, c.astype(np.float32)).reshape(-1, 2)
            p = cv2.remap(
                d,
                uv[:, 0].reshape(-1, size[2]),
                uv[:, 1].reshape(-1, size[2]),
                cv2.INTER_LINEAR,
                borderMode=cv2.BORDER_REPLICATE
                if spec["images"][name].get("partial")
                else cv2.BORDER_CONSTANT,
                borderValue=-200,
            )
            depth.append((p.flatten() + spec["images"][name].get("margin", 2.6)) / c[3])
        best = np.min(depth, axis=0)
        if spec.get("stoneBelowSpout"):
            # The moving water below the octopus is not part of the rock.
            # The n104 and n106 spout boundaries diverge from the rear leg.
            trace = np.array(spec["stoneBelowSpout"])
            x, y, z = xyz.T
            sx = np.interp(y, trace[:, 1], trace[:, 0])
            sz = np.interp(y, trace[:, 1], trace[:, 2])
            below = 0.56 * (sx - x) + 0.832 * (z - sz) + 0.119
            notch = 4.21 * (0.832 * (sx - x) - 0.56 * (z - sz)) ** 2 + 0.47 * np.clip(
                (y - 2.241) / 0.153, 0, 1
            )
            best = np.minimum(best, notch - below)
        if spec.get("trim"):
            # The horse's forelegs lie in front of the chest in the lateral
            # views. Continue the near profile to the occluded opposite side.
            x, y, z = xyz.T
            guides = [np.array(t) for t in spec["trim"]]
            cut = np.interp(y, guides[0][:, 1], guides[0][:, 2])
            for before, guide in itertools.pairwise(guides):
                u = np.clip((x - before[0, 0]) / (guide[0, 0] - before[0, 0]), 0, 1)
                cut = (1 - u) * cut + u * np.interp(y, guide[:, 1], guide[:, 2])
            best = np.minimum(best, np.maximum(z - cut, guides[0][0, 0] - x))
        for axes, threshold, stop, sections in spec.get("undercuts", []):
            u, v, t = [xyz[:, "xyz".index(i)] for i in axes]
            marks = np.array(sections)
            height = np.interp(u, marks[:, 0], marks[:, 1])
            clip = np.maximum.reduce(
                [height - v, threshold - t, marks[0, 0] - u, u - marks[-1, 0], v - stop]
            )
            best = np.minimum(best, clip)
        density[a:b] = best.reshape(b - a, size[1], size[2])
    # Optional plans obtained by projecting matching points back into
    # their horizontal/vertical sections. These remove intersections of
    # the two hooves and of the foreleg with the belly in the side views.
    for axes, limits in spec.get("sections", {}).items():
        i, j = map("xyz".index, axes)
        frame = np.zeros((size[i], size[j]), np.uint8)
        for loop in limits:
            pts = np.reshape(loop, (-1, 2))
            px = (pts - minimum[[i, j]]) / scale
            cv2.fillPoly(frame, [np.rint(px[:, ::-1]).astype("i4")], 1)
        cut = (
            cv2.distanceTransform(frame, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - frame, cv2.DIST_L2, 5)
        ) * scale
        density = np.minimum(density, np.expand_dims(cut, 3 - i - j))
    # The near lip of the pool masks part of the submerged base in the
    # rear views. Continue straight down only below the visible rock.
    low = int((spec.get("pedestal", minimum[1]) - minimum[1]) / scale)
    for j in range(low - 1, -1, -1):
        density[:, j, :] = np.maximum(density[:, j, :], density[:, j + 1, :])
    density[[0, -1], :, :] = -1.0
    density[:, [0, -1], :] = -1.0
    density[:, :, [0, -1]] = -1.0
    field = ndimage.gaussian_filter(density, spec.get("smooth", 0.776))
    labels, count = ndimage.label(field > 0)
    if count == 0:
        raise ValueError("No common shape")
    keep = np.argmax(np.bincount(labels.ravel())[1:]) + 1
    field[(labels > 0) & (labels != keep)] = -scale
    v, f, _n, _ = marching_cubes(field, level=0, allow_degenerate=False)
    v = minimum + v * scale
    if len(f) > limit:
        v, f = fast_simplification.simplify(v, f, target_count=limit, agg=5)
    volume = np.einsum("ij,ij->", np.cross(v[f[:, 1]], v[f[:, 2]]), v[f[:, 0]]) / 6
    if volume < 0:
        f = f[:, ::-1].copy()
    return v, f


def proof(v, f, layers, spec, out=None):
    errors = {}
    for name, c, d, mask in layers:
        uv = project(v, c)
        body = np.zeros(mask.shape, np.uint8)
        for pts in np.rint(uv[f]).astype(np.int32):
            cv2.fillConvexPoly(body, pts, 1)
        visible = np.count_nonzero(mask)
        errors[name] = np.count_nonzero(mask * (1 - body)) / max(1, visible)
        if out:
            im = reference(name, spec["images"][name], 1)
            im = cv2.convertScaleAbs(im, alpha=0.85, beta=15)
            im[(body > 0) & (d < -2.6)] = [0, 0, 173]
            im[(mask * (1 - body) > 0)] = [0, 146, 224]
            cv2.imwrite(str(out / (name + ".jpg")), im)
    return errors


def reference(name, info, S):
    w, h = info["size"]
    im = read(name)
    if info.get("region"):
        x, y, r, b = info["region"]
        im = im[y:b, x:r]
        if (b - y, r - x) != im.shape[:2]:
            raise ValueError("Outside reference " + name)
    return cv2.resize(im, (w * S, h * S), interpolation=cv2.INTER_AREA)


def view_direction(camera):
    a, _u, _v, _s, _f, p, _r, _y0 = camera
    return -np.array([np.cos(a) * np.cos(p), np.sin(p), np.sin(a) * np.cos(p)])


def vertex_normals(v, f):
    tri = v[f]
    normal = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    centers = tri.mean(axis=1)
    normals = np.zeros_like(v)
    unit = normal / np.maximum(1e-10, np.linalg.norm(normal, axis=1, keepdims=True))
    for k in range(3):
        np.add.at(normals, f[:, k], unit)
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-7)
    return centers, unit, normals


def artwork(name, info, mask, S):
    img = reference(name, info, S)
    m = cv2.resize(mask, img.shape[:2][::-1], interpolation=cv2.INTER_NEAREST)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype("f")
    hi = img.max(2).astype("f")
    chroma = (hi - img.min(2)) / np.maximum(hi, 1)
    m[(gray < 27) | (chroma > 0.32)] = 0
    good = ndimage.binary_erosion(m, iterations=3 * S)
    if not good.any():
        raise ValueError("Missing marble " + name)
    # Photographs differ considerably in white balance and exposure.
    # Retain the local detail of the stone, not the red brick behind it.
    lo, mid, up = np.percentile(gray[good], [1, 50, 99])
    norm = np.interp(gray, [0, lo, mid, up, 255], [47, 69, 180, 238, 249]).astype("f")
    norm += 0.384 * (norm - cv2.GaussianBlur(norm, (0, 0), 2.1))
    bgr = np.clip(norm[:, :, None] * [0.972, 0.993, 1.016], 0, 255).astype("u1")
    row, col = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True)
    bgr = bgr[row, col]
    att = cv2.distanceTransform(mask.astype("u1"), cv2.DIST_L2, 5)
    return bgr, att


def pixels(uv, faces, w, h, batch=220):
    # Rasterise into pixel centres in chunks. Cope with partial clipping
    # at the edge of a view and preserve the triangle winding.
    corners = uv[faces].astype("f4")
    low = np.maximum(0, np.floor(corners.min(axis=1)).astype(int))
    high = np.minimum([w, h], np.ceil(corners.max(axis=1)).astype(int) + 1)
    size = (high - low).clip(min=0)
    count = size.prod(axis=1)
    for first in range(0, len(faces), batch):
        ix = np.arange(first, min(first + batch, len(faces)))
        n = count[ix]
        ids = np.repeat(ix, n)
        if not len(ids):
            continue
        local = np.arange(len(ids)) - np.repeat(np.cumsum(n) - n, n)
        u = local % size[ids, 0] + low[ids, 0]
        v = local // size[ids, 0] + low[ids, 1]
        a, b, c = corners[ids].transpose((1, 2, 0))
        bx, by = b - a
        cx, cy = c - a
        denom = bx * cy - by * cx
        x = u - a[0]
        y = v - a[1]
        d = np.where(np.abs(denom) > 0.00001, denom, 1)
        beta = (x * cy - y * cx) / d
        gamma = (y * bx - x * by) / d
        ok = (
            (beta >= -0.00001) & (gamma >= -0.00001) & (beta + gamma <= 1.00001) & (np.abs(denom) > 0.00001)
        )
        weights = np.c_[1 - beta - gamma, beta, gamma][ok].astype("f4")
        yield v[ok], u[ok], ids[ok], weights


def unwrap(v, f, res):
    atlas = xatlas.Atlas()
    pack = xatlas.PackOptions()
    pack.resolution = res
    pack.padding = 7
    pack.bilinear = True
    opt = xatlas.ChartOptions()
    opt.max_iterations = 2
    atlas.add_mesh(v.astype("f"), f.astype("u4"))
    atlas.generate(opt, pack)
    mapped, faces, uv = atlas[0]
    # Project the normals across UV chart seams rather than treating every
    # triangle segment as a break in the marble.
    _, _, vn = vertex_normals(v, f)
    coords = np.concatenate([v, vn], axis=1)[mapped].astype("f")
    w, h = atlas.width, atlas.height
    ids = np.full((h, w), -1, np.int32)
    weights = np.zeros((h, w, 3), np.float32)
    for t, s, k, b in pixels(uv * [w, h] - 0.5, faces, w, h):
        ids[t, s] = k
        weights[t, s] = b
    m = ids >= 0
    pts = (coords[faces[ids[m]]] * weights[m, :, None]).sum(axis=1)
    xyz = pts[:, :3].copy()
    normals = pts[:, 3:].copy()
    normals /= np.maximum(1e-7, np.linalg.norm(normals, axis=1, keepdims=True))
    return xyz, normals, m, mapped, faces, uv


def visibility(v, f, cam, shape):
    h, w = shape
    uv = project(v, cam)
    dep = -v @ view_direction(cam)
    depth = np.full((h, w), 1e4, dtype="f4")
    for t, s, k, b in pixels(uv, f, w, h, batch=390):
        d2 = (dep[f[k]] * b).sum(axis=1)
        np.minimum.at(depth, (t, s), d2)
    return depth


def fallback(points, normals):
    # A clean patch of the same marble below the tentacle, on n105.
    # Use this where the water jet, a passer-by or a horse masks every
    # candidate photograph. Mirrored sampling avoids a repeating seam.
    im = read("n105")[2177:2297, 1024:1214]
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype("f")
    detail = np.clip((gray - gray.mean()) * 0.71, -48, 48)
    out = np.zeros(len(points))
    xyz = points * 297
    strength = np.abs(normals) ** 2
    for i in range(3):
        u = xyz[:, (i + 1) % 3].reshape(-1, 1)
        v = xyz[:, (i + 2) % 3].reshape(-1, 1)
        ix = np.abs((u.astype(int) % 378) - 189).ravel()
        iy = np.abs((v.astype(int) % 238) - 119).ravel()
        out += detail[iy, ix] * strength[:, i]
    out += np.interp(points[:, 1], [0.98, 1.23, 1.585, 2.32, 4.3], [126, 158, 173, 179, 186])
    return np.clip(out[:, None] * [0.958, 0.99, 1.018], 0, 255)


def bake(v, f, layers, spec):
    res = spec["resolution"]
    xyz, normals, m, mapped, faces, uv = unwrap(v, f, res)
    color = np.zeros_like(xyz, dtype="f")
    weight = np.zeros(len(xyz), dtype="f")
    fill = fallback(xyz, normals)
    for name, c, _, mask in layers:
        info = spec["images"][name]
        if info.get("gain", 1) == 0:
            continue
        paint, edge = artwork(name, info, mask, 2)
        h, w = mask.shape
        direction = view_direction(c)
        origin = np.array([0, c[-1], 0]) + direction * (c[4] / c[3])
        buffer = visibility(v, f, c, mask.shape)
        c = c.astype("f")
        for offset in range(0, len(xyz), 140000):
            sl = slice(offset, offset + 140000)
            p = xyz[sl]
            x, y = project(p, c).T
            px = np.clip(np.rint(x).astype(int), 0, w - 1)
            py = np.clip(np.rint(y).astype(int), 0, h - 1)
            visible = (x >= 1) & (x < w - 2) & (y >= 1) & (y < h - 2)
            to_camera = origin - p
            to_camera /= np.linalg.norm(to_camera, axis=1, keepdims=True)
            angle = np.maximum((to_camera * normals[sl]).sum(axis=1), 0)
            hidden = -p @ direction - buffer[py, px]
            shade = 1 - np.clip((hidden - 0.026) / 0.08, 0, 1)
            margin = np.clip((edge[py, px] - 1.25) / 5, 0, 1)
            # A near-normal photograph retains the fine relief on the
            # faces. Favor this view on the continuous visible front even
            # across the small ridges of an eyebrow, shell or fin.
            if info.get("front"):
                incidence = np.minimum(
                    1,
                    angle**1.56
                    + np.clip((0.093 - hidden) * 5, 0, 0.22) * np.clip((angle + 0.07) * 4, 0, 1),
                )
            else:
                incidence = angle**2.55
            score = incidence * shade * margin * visible
            score *= info.get("gain", 1)
            if "focus" in info:
                limit, extra = info["focus"]
                score *= 1 + extra * np.clip((p[:, 1] - limit) / 0.114, 0, 1)
            if name == "n104":
                head = np.clip((p[:, 1] - 3.435) * 12, 0, 1) * np.clip((-p[:, 0] - 0.165) * 11, 0, 1)
                score *= 1 + 16 * head
            raw = paint[
                np.clip(np.rint(2 * y).astype(int), 0, h * 2 - 1),
                np.clip(np.rint(2 * x).astype(int), 0, w * 2 - 1),
            ]
            color[sl] += raw * score[:, None]
            weight[sl] += score
    k = np.maximum(0, 0.037 - weight)
    color = (color + fill * k[:, None]) / (weight + k)[:, None]
    # A narrow padding replicated around each chart protects the mips.
    output = np.zeros((*m.shape, 3), np.uint8)
    output[m] = np.clip(color, 0, 255).astype("u1")
    r, c = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True)
    output = output[r, c]
    uv[:, 1] = 1 - uv[:, 1]
    return v[mapped], faces, uv, output, float((weight > 0.037).mean())


def pack(v, f, uv):
    if len(v) >= 65536:
        raise ValueError("Unsigned index overflow")
    pts = np.c_[np.rint(v * 4096 + 32768), np.rint(uv * 65535)]
    if np.any(pts < 0) or pts.max() >= 65536:
        raise ValueError("Coordinate outside packing bounds")
    return (
        np.array([len(pts), len(f)], dtype="<u4").tobytes()
        + pts.astype("<u2").tobytes()
        + f.astype("<u2").tobytes()
    )


def reconstruct(name, spec, out=None, save=None):
    cams, res = solve(spec)
    layers = planes(cams, spec)
    v, f = build(layers, spec)
    if out:
        out = Path(out) / name
        out.mkdir(parents=True, exist_ok=True)
    errors = proof(v, f, layers, spec, out)
    if max(errors.values()) > 0.15:
        raise ValueError(f"Silhouette loss above 15%: {name}")
    if not np.isfinite(v).all() or len(f) > spec["faces"] or len(f) < 0.9 * spec["faces"]:
        raise ValueError(f"Unexpected triangle data: {name}")
    if abs(v[:, 1].min() - 1.044) > 0.1:
        raise ValueError(f"Invalid water-level contact: {name}")
    # Also verify the digest of each registration-only frame, which will
    # not be touched when the geometry is painted.
    for key, info in spec["images"].items():
        if not info.get("mask") or (not out and not save):
            read(key)
    print(
        name,
        len(v),
        len(f),
        v.min(0).round(3),
        v.max(0).round(3),
        "masked loss",
        {k: round(float(e), 3) for k, e in errors.items()},
    )
    if res is not None:
        rms = np.sqrt(np.nanmean(np.sum(res * res, axis=2), axis=1))
        print("control RMS (px)", rms.round(1))
        if not np.isfinite(rms).all() or max(rms) > 14:
            raise ValueError(f"Control points out of registration: {name}")
    if save:
        mapped, idx, uv, atlas, coverage = bake(v, f, layers, spec)
        print("texture", round(coverage, 3), atlas.shape)
        if coverage < 0.40 or not np.isfinite(uv).all() or idx.max() >= len(mapped):
            raise ValueError(f"Missing atlas or mapping: {name}")
        save = Path(save)
        save.mkdir(parents=True, exist_ok=True)
        (save / (name + ".bin")).write_bytes(pack(mapped, idx, uv))
        if not cv2.imwrite(str(save / (name + ".webp")), atlas, [cv2.IMWRITE_WEBP_QUALITY, 92]):
            raise OSError(name)
    return cams, v, f


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--write", action="store_true")
    cli.add_argument("--proofs", type=Path)
    cli.add_argument("group", nargs="*")
    args = cli.parse_args()
    all_groups = json.loads(DATA.read_text())
    for name in args.group or all_groups:
        reconstruct(name, all_groups[name], args.proofs, OUTPUT if args.write else None)


if __name__ == "__main__":
    main()
