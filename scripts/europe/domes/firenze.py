"""Fit local pitched roofs to Florence municipal half-metre LiDAR.

Run after streets.py. Input and intermediate rasters belong in the external
survey cache. Only the polygonal facets are shipped, centimetre-quantised.
Data © Comune di Firenze, Direzione Sistemi Informativi, DSM + DTM 2023.
The roof tones are sampled from Regione Toscana, OFC 2023. CC BY 4.0.
Footprints © OpenStreetMap contributors, ODbL. See references.txt.
"""

from pathlib import Path
from struct import unpack, pack
from tempfile import TemporaryDirectory
from math import radians, cos
from collections import defaultdict
from affine import Affine
from rasterio.warp import transform as reproject
from shapely.geometry import Polygon, LineString, MultiLineString
from scipy.ndimage import uniform_filter as filt, distance_transform_edt, label
import numpy as np
import shapely as sh
import cv2
import requests, subprocess, hashlib, json, argparse

ROOT = Path(__file__).resolve().parents[3] / "web/europe/domes"

# Known official archive entries. Download about 8.8 MB in total, without
# storing the two full municipality-wide archives. Header and digest checks
# require explicit review if the source data are ever updated.
RANGES = {
    ("MDS", 681000): (
        555981382,
        558512712,
        "5ed33c96c171c4eb43242b3e6bfd262a91b9a647a6b1f47ee286717f0e54273c",
    ),
    ("MDS", 681500): (
        616163816,
        618731679,
        "5028488e2ed8e46fdadb1a63c32434df632b51aea05aa27c4f28d4c53b02e37f",
    ),
    ("MDT", 681000): (
        488729627,
        490570284,
        "52431f546b3e14d46574d49c65add211d1a99fdcf64eb1d0159e4dcb02847624",
    ),
    ("MDT", 681500): (
        542992641,
        544840769,
        "a215c923126d23dbb96aa2788164b3c75377e0ba5ad6aa315aa50feda340a789",
    ),
}
OFC = "https://www502.regione.toscana.it/ows_ofc/com.rt.wms.RTmap/wms?map=owsofc_rt&service=WMS&request=GetMap&version=1.3.0&layers=rt_ofc.5k23.32bit&styles=&crs=EPSG:32632&bbox=681400,4849000,681800,4849300&width=2000&height=1500&format=image/jpeg"


def checked(content, key):
    if hashlib.sha256(content).hexdigest() != key:
        raise ValueError("Survey source changed")
    return content


def read(layer, cache):
    chunks = []
    for x in (681000, 681500):
        start, end, key = RANGES[layer, x]
        name = "32_" + str(x) + "_4849000.ASC"
        target = cache / (layer + "_" + name)
        if not target.is_file():
            url = f"https://datigis.comune.fi.it/grid/{layer}_LIDAR_2023_ASCII.zip"
            headers = {"Accept-Encoding": "identity", "Range": f"bytes={start}-{end}"}
            with requests.get(url, headers=headers, stream=True, timeout=(14, 180)) as res:
                if res.status_code != 206:
                    raise ValueError("Range unavailable at " + url)
                body = res.raw.read(end - start + 1)
            header = body[:30]
            signature, version, flag, method, date, time, crc, packed, raw, n, k = unpack(
                "<4s5H3IHH", header
            )
            if (
                signature != b"PK\x03\x04"
                or n + k != 21
                or raw > 8500000
                or packed + 51 != len(body)
                or body[30:51] != name.encode()
            ):
                raise ValueError("Changed ZIP directory")
            # A one-entry central directory lets the system unzip handle Deflate64.
            d = (
                pack(
                    "<4s6H3I5H2I",
                    b"PK\x01\x02",
                    version,
                    version,
                    flag,
                    method,
                    date,
                    time,
                    crc,
                    packed,
                    raw,
                    n,
                    k,
                    0,
                    0,
                    0,
                    0,
                    0,
                )
                + body[30:51]
            )
            eos = pack("<4s4H2IH", b"PK\x05\x06", 0, 0, 1, 1, len(d), len(body), 0)
            with TemporaryDirectory(dir=cache) as t:
                file = Path(t) / "grid.zip"
                file.write_bytes(body + d + eos)
                asc = subprocess.check_output(["unzip", "-p", file], timeout=25)
                target.write_bytes(checked(asc, key))
        else:
            checked(target.read_bytes(), key)
        chunks.append(np.loadtxt(target, skiprows=6, dtype=np.float32))
    return np.concatenate(chunks, axis=1)


def toUTM(x, z):
    lon, lat, ox, oz, c, s = (11.2557, 43.7731, -7.35, -5.53, 0.9997, 0.0248)
    return reproject(
        "EPSG:4326",
        "EPSG:32632",
        [lon + (c * x - s * z + ox) / 111320 / cos(radians(lat))],
        [lat - (s * x + c * z + oz) / 111111],
    )


origin = np.array(toUTM(0, 0)).flatten()
mat = np.array([np.array(toUTM(1, 0)).flatten() - origin, np.array(toUTM(0, 1)).flatten() - origin])


def utm(x, z):
    return x * mat[0, 0] + z * mat[1, 0] + origin[0], x * mat[0, 1] + z * mat[1, 1] + origin[1]


def local(x, y):
    return (np.stack([x, y], axis=-1) - origin) @ np.linalg.inv(mat)


def ortho(x, z):
    file = cache / "ortho23.jpg"
    if not file.exists():
        response = requests.get(OFC, timeout=54)
        response.raise_for_status()
        file.write_bytes(response.content)
    checked(file.read_bytes(), "0120d612c5d99cd0c887c9cdbdb349b6acf60aae64d58f358bf09b1d73735749")
    im = cv2.imread(str(file))
    u, v = utm(x, z)
    return cv2.remap(
        im, np.float32((u - 681400) * 5 - 0.5), np.float32((4849300 - v) * 5 - 0.5), cv2.INTER_LANCZOS4
    )


def prepare():
    global X, Z, Y, T, F, GX, GZ, S, RGB, transform
    D, T = read("MDS", cache), read("MDT", cache)
    U, V = np.meshgrid(np.arange(681420.25, 681790, 0.5), np.arange(4849259.75, 4849040, -0.5))
    X, Z = local(U, V).transpose(2, 0, 1)
    Y = D[480:920, 840:1580].astype(float)
    T = T[480:920, 840:1580].astype(float)

    transform = Affine(
        X[0, 1] - X[0, 0],
        X[1, 0] - X[0, 0],
        X[0, 0] - (X[1, 1] - X[0, 0]) * 0.5,
        Z[0, 1] - Z[0, 0],
        Z[1, 0] - Z[0, 0],
        Z[0, 0] - (Z[1, 1] - Z[0, 0]) * 0.5,
    )

    GX, GZ, S = localfits(Y)
    F = np.stack((X, Z, np.ones_like(X)), axis=-1)
    RGB = photo_samples()[..., ::-1]


def photo_samples():
    h = np.clip(Y - T, 0, 120)
    # Estimated relief offsets from the 2023 orthophoto. Check relief from the
    # measured drops at the eaves of the bell tower and surrounding streets.
    dX = np.where((X > -2) & (X < 118) & (Z < 45), -0.091, 0.008)
    dZ = np.where(Z < -15, -0.021, 0.137)
    return ortho(X + dX * h, Z + dZ * h)


def parcel(v):
    # Same tolerant collinear removal as urban.js
    def norm(a, hole):
        def sign(L):
            return np.sign(sum(x[0] * y[1] - x[1] * y[0] for x, y in zip(L, L[1:] + L[:1])))

        s = a[::-1] if sign(a) == (-1 if hole else 1) else a[:]
        for i in range(len(s) - 1, -1, -1):
            if len(s) <= 3:
                break
            x, z = s[i]
            lx, lz = s[i - 1]
            rx, rz = s[(i + 1) % len(s)]
            if abs((x - lx) * (rz - lz) - (z - lz) * (rx - lx)) < 0.154 * np.hypot(rx - lx, rz - lz):
                del s[i]
        return s

    return Polygon(norm(v["outer"], False), [norm(q, True) for q in v["holes"]])


def directions(poly):
    a = np.array(poly.exterior.coords)
    seg = np.diff(a, axis=0)
    length = np.linalg.norm(seg, axis=1)
    ang = np.arctan2(seg[:, 1], seg[:, 0])
    return ang[length > 2.86], length[length > 2.86]


def localfits(y):
    # 2.5 x 2.5 m least squares fits and their RMS residual. Gradients
    # use the original half-metre pixel grid.
    a = filt(y, 5, mode="nearest")
    ex = ((np.roll(y, -2, 1) - np.roll(y, 2, 1)) * 2 + np.roll(y, -1, 1) - np.roll(y, 1, 1)) / 5
    ez = ((np.roll(y, -2, 0) - np.roll(y, 2, 0)) * 2 + np.roll(y, -1, 0) - np.roll(y, 1, 0)) / 5
    gx = filt(ex, (5, 1))
    gz = filt(ez, (1, 5))
    sig = np.sqrt(np.maximum(0, filt(y * y, 5) - a * a - 0.5 * (gx * gx + gz * gz)))
    return gx, gz, sig


def snap(p, poly):
    slope = np.linalg.norm(p[:2])
    if slope < 0.077:
        return np.zeros(2)
    angles, sizes = directions(poly)
    if not len(angles):
        return p[:2]
    phi = np.arctan2(p[1], p[0])
    t = (angles - phi + np.pi / 4) % (np.pi / 2) - np.pi / 4
    k = np.argmin(abs(t) / np.minimum(sizes**0.72, 8.1))
    if abs(t[k]) > 0.077:
        return p[:2]
    return slope * np.array([np.cos(phi + t[k]), np.sin(phi + t[k])])


def seedplanes(sel, y, fp, sx, sz, sig, poly):
    # Consensus in the independently measured slopes and elevation.
    cand = np.where(sel & (sig < 0.144) & (np.hypot(sx, sz) < 0.681))[0]
    if len(cand) < 12:
        cand = np.where(sel & (sig < 0.275) & (np.hypot(sx, sz) < 0.771))[0]
    if not len(cand):
        return np.array([[0, 0, np.median(y[sel])]])
    sample = cand[np.linspace(0, len(cand) - 1, min(len(cand), 725), dtype=int)]
    q = np.stack([sx[sample], sz[sample], np.zeros_like(sample)], axis=-1)
    q[:, 2] = y[sample] - np.sum(q * fp[sample], axis=1)
    initial = np.abs(q.astype("f") @ fp[cand].astype("f").T - y[None, cand].astype("f"))
    controls = (
        (initial < 0.129)
        & (np.abs(q[:, None, 0] - sx[cand][None, :]) < 0.184)
        & (np.abs(q[:, None, 1] - sz[cand][None, :]) < 0.184)
    )
    seed = np.ones(len(cand), bool)
    planes = []
    for _ in range(90):
        count = np.sum(controls[:, seed], axis=1)
        if count.max() < min(4, len(cand)):
            break
        win = count.argmax()
        p = q[win]
        for n in range(4):
            conf = 0.17 if n < 2 else 0.145
            ok = (
                sel
                & (np.abs(fp @ p - y) < conf)
                & ((np.hypot(sx - p[0], sz - p[1]) < 0.24) | (sig < 0.085))
            )
            if ok.sum() < 4:
                break
            fit, _, rank, _ = np.linalg.lstsq(fp[ok], y[ok], rcond=None)
            if rank < 3:
                break
            if np.linalg.norm(fit[:2] - p[:2]) > 0.147:
                break
            p = fit.copy()
            uv = snap(p, poly)
            base = np.median(y[ok] - fp[ok, :2] @ uv)
            a = fp[ok, :2] @ uv + base
            if np.median(abs(a - y[ok])) < max(0.054, np.median(abs(fp[ok] @ fit - y[ok])) + 0.017):
                p[:2] = uv
                p[2] = base
        hit = sel & (np.abs(fp @ p - y) < 0.187) & (np.hypot(sx - p[0], sz - p[1]) < 0.208)
        assert (np.where(seed & controls[win])[0]).size > 0
        seed &= ~(hit[cand] | controls[win])
        if any(
            np.linalg.norm((p - c)[:2]) < 0.095 and np.median(abs(fp[hit] @ (p - c))) < 0.102
            for c in planes
            if hit.any()
        ):
            continue
        planes.append(p)
        if seed.sum() < 4:
            break
    return np.array(planes) if planes else np.array([[0, 0, np.median(y[sel])]])


def borders(poly, transform, labels, planes):
    # Every boundary is traced once, shared even if adjacent faces have a
    # height discontinuity. Merge the raster steps into survey ridge runs.
    rows, cols = labels.shape
    net = defaultdict(list)
    for i, j in np.column_stack(np.where(labels[1:] != labels[:-1])):
        ids = tuple(sorted((labels[i, j], labels[i + 1, j])))
        net[ids].append(((j, i + 1), (j + 1, i + 1)))
    for i, j in np.column_stack(np.where(labels[:, 1:] != labels[:, :-1])):
        ids = tuple(sorted((labels[i, j], labels[i, j + 1])))
        net[ids].append(((j + 1, i), (j + 1, i + 1)))
    if not net:
        return [(poly, planes[labels[0, 0]])]
    vectors = []
    anchors = defaultdict(list)

    def local(pt):
        return np.array(transform * tuple(pt))

    angles, sizes = directions(poly)

    def project(a, c, axis=None):
        # Add the constraint n dot (x,z) = r at both endpoints.
        if axis is None:
            A = local(a)
            B = local(c)
            phi = np.arctan2(*(B - A)[::-1])
            if len(angles):
                theta = (angles - phi + np.pi / 4) % (np.pi / 2) - np.pi / 4
                k = np.argmin(abs(theta) / np.minimum(sizes**0.7, 6))
                if abs(theta[k]) < min(0.295, 0.822 / max(1, np.linalg.norm(B - A))):
                    phi += theta[k]
            n = np.array([-np.sin(phi), np.cos(phi)])
            axis = (n, n @ ((A + B) * 0.5), 0.7)
        anchors[a].append(axis)
        anchors[c].append(axis)
        vectors.append((a, c))

    for (k, l), edges in sorted(net.items()):
        dif = planes[k] - planes[l]
        t = np.linalg.norm(dif[:2])
        for run in sh.get_parts(sh.line_merge(MultiLineString(edges))):
            points = np.array([local(pt) for pt in run.coords])
            if t > 0.167 and not run.is_ring:
                error = np.abs((points @ dif[:2] + dif[2]) / t)
                if np.median(error) < 0.72 and np.quantile(error, 0.91) < 1.44:
                    project(run.coords[0], run.coords[-1], (dif[:2] / t, -dif[2] / t, 1.42))
                    continue
            simplified = run.simplify(1.78, preserve_topology=True)
            for a, c in zip(simplified.coords, simplified.coords[1:]):
                project(a, c)

    def adjust(pt):
        q = local(pt)
        mats = anchors[pt]
        if not mats:
            return q
        M = np.array([n * w for n, r, w in mats])
        r = np.array([a * w for n, a, w in mats])
        v = np.linalg.solve(M.T @ M + np.eye(2) * 0.17, M.T @ (r - M @ q))
        return q + v * min(1, 0.935 / (0.00001 + np.linalg.norm(v)))

    xy = {k: adjust(k) for k in anchors}
    edges = [LineString((xy[a], xy[b])) for a, b in vectors]
    pieces = sh.get_parts(sh.polygonize([sh.union_all([poly.boundary, *edges])]))
    # Choose the face by native-grid overlap. Keep slivers on the adjacent
    # side of their longest shared edge instead of manufacturing a new roof.
    cells = np.mgrid[:rows, :cols]
    u = transform.a * (cells[1] + 0.5) + transform.b * (cells[0] + 0.5) + transform.c
    v = transform.d * (cells[1] + 0.5) + transform.e * (cells[0] + 0.5) + transform.f
    slabs = []
    under = []
    inside = sh.contains_xy(poly, u, v)
    for p in pieces:
        q = p.representative_point()
        if not poly.covers(q):
            continue
        valid = sh.contains_xy(p, u, v) & inside
        if p.area < 1.35 or valid.sum() < 3:
            under.append(p)
            continue
        id = np.bincount(labels[valid]).argmax()
        slabs.append((p, id))
    if not slabs:
        return [(poly, planes[np.bincount(labels[inside]).argmax()])]
    for p in sorted(under, key=lambda p: -p.area):
        k = np.argmax([p.intersection(q).length for q, i in slabs])
        q, i = slabs[k]
        slabs[k] = (q.union(p), i)
    result = []
    for k in sorted({i for p, i in slabs}):
        for p in sh.get_parts(sh.union_all([p for p, i in slabs if i == k])):
            if p.area > 0.01:
                result.append((p, planes[k]))
    return result


def selection(poly):
    ext = poly.bounds
    idx = np.where((X > ext[0] - 2) & (X < ext[2] + 2) & (Z > ext[1] - 2) & (Z < ext[3] + 2))
    roi = np.s_[idx[0].min() : idx[0].max() + 1, idx[1].min() : idx[1].max() + 1]
    f = F[roi].reshape(-1, 3)
    x, z = f[:, :2].T
    # Geodesic model elevations are referenced to nearby measured pavement.
    ground = Y[roi][(abs(Y[roi] - T[roi]) < 0.261)]
    base = np.median(ground) if ground.size > 4 else np.median(T[roi])
    if not np.isfinite(base):
        base = np.median(T[roi])
    y = (Y[roi] - base).ravel()
    inpoly = sh.contains_xy(poly, x, z)
    select = sh.contains_xy(poly.buffer(-0.29), x, z) & (y > 5.5)
    if select.sum() < 24:
        select = inpoly & (y > 4.25)
    gradX, gradZ, sigma = GX[roi].ravel(), GZ[roi].ravel(), S[roi].ravel()
    planes = seedplanes(select, y, f, gradX, gradZ, sigma, poly)
    pred = f @ planes.T
    residual = np.abs(pred - y[:, None])
    slope = np.hypot(gradX[:, None] - planes[None, :, 0], gradZ[:, None] - planes[None, :, 1])
    sigma = np.minimum(sigma, 8)
    # Robust per-label costs for the observed height, slope and distance
    # to the nearest supporting tile. Weak or mixed returns use neighbours.
    sigProb = np.clip((0.19 - sigma) / 0.13, 0, 1)
    support = (residual < 0.167) & (slope < 0.225) & select[:, None] & (sigma < 0.153)[:, None]
    d = np.empty_like(residual)
    for i in range(len(planes)):
        d[:, i] = 0.5 * distance_transform_edt((~support[:, i]).reshape(X[roi].shape)).ravel()
    c = np.minimum(2.23, residual / 0.169) + np.minimum(1.2, slope / 0.21) * sigProb[:, None]
    c = (c - np.min(c, axis=1, keepdims=True)) * (0.46 + 0.54 * sigProb)[:, None] + 0.263 * d
    c[~select] = 0.344 * d[~select]
    rest = c.argmin(axis=1)
    rows, cols = Y[roi].shape

    # Alternating checkerboard relaxation, deterministic on all platforms.
    def smooth(klass, it=5):
        here = np.arange(len(klass)).reshape(rows, cols)
        nn = np.stack([np.roll(here, k, a).ravel() for a in (0, 1) for k in (-1, 1)])
        for step in range(it):
            for phase in range(2):
                ids = np.flatnonzero(((here // cols + here % cols) % 2 == phase).ravel())
                tar = c[ids].copy()
                idx = np.arange(len(ids))
                for j in range(4):
                    adj = nn[j, ids]
                    weight = 0.698 if j < 2 else 0.698
                    weight = weight * (1 - 0.42 * np.clip((abs(y[adj] - y[ids]) - 0.21) / 0.56, 0, 1))
                    tar[idx, klass[adj]] -= weight
                klass[ids] = tar.argmin(axis=1)
        return klass

    rest = smooth(rest)
    # Tiny isolated patches often come from single chimney returns. Count
    # support and let the surrounding plane extend across those samples.
    use = rest.reshape(rows, cols).copy()
    valid = inpoly.reshape(rows, cols)
    for i in np.unique(use):
        bins, N = label((use == i) & valid)
        count = np.bincount(bins.ravel())
        use[(bins > 0) & (count[bins] < 12)] = -1
    use[~valid] = -1
    if use.max() < 0:
        use = rest.reshape(rows, cols)
    nearest = distance_transform_edt(use < 0, return_distances=False, return_indices=True)
    done = use[tuple(nearest)]
    # Simplify junctions together before clipping to the measured footprint.
    shift = Affine.translation(roi[1].start, roi[0].start)
    result = borders(poly, transform * shift, done, planes)
    assert abs(sum(q.area for q, p in result) - poly.area) < 0.1
    return result, base


# The recessed hotel storey and its narrow skirt are only 1.8 m apart.
# Split the wide primary fit at the line visible on the north-terrace photo.
def details(code, poly, facets):
    if code != "477749514":
        return facets
    skirt = poly.intersection(sh.geometry.box(32, -43.581, 64, -39.95))
    result = [(skirt, np.array([0.0, -0.276, 6.386]))]
    for q, p in facets:
        for f in sh.get_parts(q.difference(skirt)):
            if f.geom_type == "Polygon" and f.area > 0.013:
                result.append((f, p))
    return result


def samples(g):
    if g.is_empty:
        return [np.array([])] * 5
    x0, z0, x1, z1 = g.bounds
    region = np.s_[
        max(0, int((4849259.75 - origin[1] + z0) * 2) - 6) : int((4849259.75 - origin[1] + z1) * 2) + 7,
        max(0, int((origin[0] + x0 - 681420.25) * 2) - 6) : int((origin[0] + x1 - 681420.25) * 2) + 7,
    ]
    flags = sh.contains_xy(g, X[region], Z[region])

    def take(a):
        return a[region][flags]

    return take(X), take(Z), take(Y), take(S), take(RGB)


def packed(face, plane):
    p = sh.orient_polygons(face, exterior_cw=True)

    def ring(r):
        line = []
        for x, z in list(r.coords)[:-1]:
            y = plane @ [x, z, 1.0]
            pt = tuple(round(k * 100) for k in [x, y, z])
            if not line or line[-1] != pt:
                line.append(pt)
        return [i for pt in line for i in pt]

    # Only a coarse tone per facet. No photo or shadow is stretched over the roof.
    rgb = samples(p.buffer(-0.233))[-1]
    tone = 151 if len(rgb) < 4 else round(float(np.median(rgb[:, 0])))
    tone = int(np.clip(153 + (tone - 153) * 0.62, 119, 191))
    return [
        round(plane[0] * 1000),
        round(plane[1] * 1000),
        tone,
        *[ring(r) for r in [p.exterior, *p.interiors]],
    ]


def export(path):
    results = {}
    residuals = []
    stable = []
    areas = 0
    for code, v in sites.items():
        poly = parcel(v)
        facets, base = selection(poly)
        facets = details(code, poly, facets)
        assert (
            abs(sum(f.area for f, p in facets) - poly.area) < 0.11
            and min(f.area for f, p in facets) > 0.001
        )
        results[code] = [packed(f, p) for f, p in facets]
        for f, p in facets:
            areas += f.area
            x, z, y, s, rgb = samples(f.intersection(poly.buffer(-0.49)))
            err = np.abs(y - base - (x * p[0] + z * p[1] + p[2]))
            residuals.extend(err)
            stable.extend(err[s < 0.13])
    print(len(results), "parcels", sum(map(len, results.values())), "facets", round(areas, 1), "m²")
    for key, errors in [("all", residuals), ("smooth", stable)]:
        print(
            key,
            len(errors),
            "samples. Median, 75th, 90th percentile",
            np.round(np.percentile(errors, [50, 75, 90]), 3),
            "m. Within 25 cm",
            round(np.mean(np.array(errors) < 0.25) * 100, 1),
            "%",
        )
    path.write_text(
        "{\n"
        + ",\n".join(
            ' "' + key + '":' + json.dumps(value, separators=(",", ":"))
            for key, value in results.items()
        )
        + "\n}\n"
    )
    print("wrote", path, path.stat().st_size)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cache", type=Path)
    parser.add_argument("--output", type=Path, default=ROOT / "florentine-roofs.json")
    args = parser.parse_args()
    cache = args.cache
    cache.mkdir(parents=True, exist_ok=True)
    sites = json.loads((ROOT / "blocks.json").read_text())["fiore"]
    prepare()
    export(args.output)
