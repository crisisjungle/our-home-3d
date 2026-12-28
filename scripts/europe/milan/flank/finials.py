"""Carved terminations from Zairon's roof photographs, CC BY-SA 4.0.

No photograph of the sky is drawn in the scene. Bright or blue gaps around
the stone are extended only into texture margins. Cross-sections are
ordinals measured in the original images. Depth is inferred from the
rotated pinnacles and limited to the actual thickness of the crest.
"""
from argparse import ArgumentParser
import json
from pathlib import Path

from scipy.ndimage import distance_transform_edt

from facade import marks
from summit import cv, np, output, photo

# Left, top, right, bottom. Wings 0–3 follow the left raking moulding from
# the top. Separate unoccluded strips from the stepped east face of the wall
# prevent tourists, binoculars and cast shadows being used as texture.
wall = dict(tablet=[2096, 2539, 2292, 2694], panel=[1991, 2513, 2341, 3023],
            edge=[1923, 2560, 1955, 2943], curb=[2460, 2359, 2530, 2846],
            right=[2631, 3019, 2862, 3224], left=[1472, 3019, 1546, 3062],
            rim=[1982, 2344, 2111, 2403], shaft=[1889, 1551, 1937, 1845])
sculpture = dict(group=[2075, 726, 2338, 1045], cross=[1582, 1174, 1816, 1482],
                 finial=[1898, 949, 2009, 1098],
                 wing0=[2089, 1219, 2181, 1367], wing1=[2027, 1366, 2135, 1521],
                 wing2=[1970, 1519, 2075, 1687], wing3=[1947, 1688, 2037, 1855],
                 wing4=[1940, 1864, 1989, 1949])
# The three full-height flowers differ, including the openings in the
# centre and the amount of projecting foliage beside their stems.
leaves = dict(plume0=[2095, 399, 2290, 721], plume1=[2542, 310, 2794, 650],
              plume2=[3052, 217, 3325, 581], cone0=[2327, 349, 2545, 1021],
              cone1=[2818, 270, 3058, 967], cone2=[3354, 155, 3613, 908])
# Hand traced rows. Coordinates run from image left (south) to right
# (north). The smaller stepped fields are independent of the street face.
profiles = {
    'group': [[726,2208,2215], [730,2203,2218], [743,2199,2221], [756,2197,2223],
              [762,2195,2225], [771,2180,2235], [776,2159,2256], [791,2161,2256],
              [815,2158,2261], [838,2161,2252], [851,2086,2253], [861,2080,2330],
              [876,2087,2324], [890,2082,2327], [919,2079,2330], [950,2086,2328],
              [962,2079,2330], [973,2087,2326], [990,2085,2329], [994,2171,2244],
              [1034,2168,2241], [1045,2150,2260]],
    'wing0': [[1220,2121,2126],[1224,2110,2136],[1237,2103,2157],[1254,2099,2162],
              [1276,2096,2147],[1309,2090,2147],[1316,2092,2146],[1325,2108,2146],[1359,2105,2114],[1367,2107,2111]],
    'wing1': [[1366,2071,2079],[1373,2063,2084],[1391,2051,2091],[1398,2049,2127],
              [1412,2044,2112],[1435,2034,2103],[1448,2029,2106],[1461,2062,2101],[1494,2064,2080],[1521,2069,2073]],
    'wing2': [[1519,2010,2020],[1523,2004,2059],[1538,1996,2058],[1549,1988,2069],
              [1567,1983,2071],[1598,1971,2054],[1606,2033,2050],[1630,2010,2041],[1661,2005,2025],[1687,2008,2015]],
    'wing3': [[1688,1967,1999],[1693,1954,2017],[1705,1956,2036],[1721,1954,2024],
              [1735,1951,2002],[1770,1965,1999],[1799,1962,1996],[1837,1956,1980],[1855,1961,1972]],
    'wing4': [[1864,1957,1967],[1874,1951,1971],[1881,1946,1989],[1899,1946,1966],
              [1918,1943,1967],[1946,1943,1955],[1949,1943,1948]]
}


def section_grid(mask, stone, key):
    # Sample across the carved screen, from its left edge to the right.
    # Only the location and height of the outer silhouette are measured.
    # Model the depth using a rounded return, narrower at the cutouts,
    # with a shallow displacement for the dark channels between leaves.
    h, w = mask.shape
    vy, vx = np.nonzero(mask)
    count = 61 if key.startswith('plume') else 111
    samples = np.linspace(vy.min(), vy.max(), count)
    levels, left, right = [], [], []
    for y in range(int(vy.min()), int(vy.max())+1):
        pts = np.flatnonzero(mask[y])
        if len(pts) >= 3:
            levels.append(y)
            left.append(pts.min())
            right.append(pts.max())
    yy = np.unique(np.rint(samples).astype(int))
    x0, x1 = [np.interp(yy, levels, a) for a in (left, right)]
    t = (1-np.cos(np.linspace(0, np.pi, 17)))*.5
    u = x0[:, None]+(x1-x0)[:, None]*t
    coords = np.float32(np.stack((u, yy[:, None]+0*u), -1))
    # The base and the top are separately capped. Keep the body rounded
    # across the flat bottom termination of the stalk.
    edge = cv.copyMakeBorder(mask, 2, w, 1, 1, cv.BORDER_REPLICATE)
    edge[:, [0, -1]] = 0
    edge[:2] = 0
    d = cv.distanceTransform(edge, cv.DIST_L2, 5)[2:2+h, 1:-1]
    gray = cv.cvtColor(stone, cv.COLOR_BGR2GRAY).astype(float)
    light = cv.GaussianBlur(gray, (0, 0), .019*w)
    shade = np.clip((light-108)/90., -1, .9)
    dist = np.clip(d/(.38*w), 0, 1)**.478
    depth = cv.remap(np.float32(dist*(.955+.23*shade)), coords, None, cv.INTER_LINEAR)
    oval = (.5*(x1-x0)[:, None]/(.46*w))**.55*np.sin(np.pi*t)**.76
    rim = np.clip(.58*depth+.42*oval, .01, 1)
    rim[:, [0, -1]] = 0
    return np.column_stack((yy, x0, x1, np.rint(rim*255))).astype(int)


def trim(image, rect, key):
    l, t, r, b = rect
    src = image[t:b+1, l:r+1].copy()
    if key in wall:
        return src, []
    blue, green, red = cv.split(src.astype(float))
    outside = blue-red > 29
    if key in leaves:
        # Blue light on the shaded underside also has a high B-R value.
        # The overcast sky is much brighter, even on the leaf boundary.
        outside = ((blue > 181) & (green > 180) & (red > 156)) | ((blue-red > 52) & (blue > 137))
    if key in leaves:
        mask = cv.morphologyEx(np.uint8(~outside), cv.MORPH_OPEN, np.ones((3, 3), np.uint8))
        contours, _ = cv.findContours(mask, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)
        solid = cv.drawContours(np.zeros_like(mask), [max(contours, key=cv.contourArea)], 0, 1, -1)
        outside = ~solid.astype(bool)
        rows = section_grid(solid, src, key)
    elif key in profiles:
        yy, xx = np.indices(green.shape)
        levels, left, right = np.array(profiles[key]).T
        outside |= (xx+l < np.interp(yy+t, levels, left)) | (xx+l > np.interp(yy+t, levels, right))
        rows = np.array(profiles[key])-[t,l,l]
    else:
        # Reduce colour fringes from JPEG edges. Retain the widest
        # contiguous measurements at the top of each flared lip.
        inside = cv.morphologyEx(np.uint8(~outside), cv.MORPH_OPEN, np.ones((3, 3), np.uint8))
        raw = []
        for j, line in enumerate(inside):
            xs = np.flatnonzero(line)
            if len(xs) >= 3:
                raw.append((j, xs.min(), xs.max()))
        if not raw:
            raise ValueError(key)
        # Keep the outline extrema on each side within three native pixels.
        raw = np.asarray(raw)
        indices = {0, len(raw)-1}
        for k in [1, 2]:
            line = np.float32(raw[:, [0, k]])
            approx = cv.approxPolyDP(line, 3.5, False)
            for j in approx[:, 0, 0]:
                indices.add(int(np.searchsorted(raw[:, 0], j)))
        rows = raw[sorted(indices)]
    nearest = distance_transform_edt(outside, return_distances=False, return_indices=True)
    src = src[tuple(nearest)]
    # Reduce the sun/shade difference so relief remains visible with
    # the direction and intensity of light supplied by the city.
    stone = np.clip(np.round(src.astype(float)*.79+43.), 0, 255).astype(np.uint8)
    if key in leaves:
        # These six small sculptures are silhouetted against the sky.
        # Reduce baked shadowing to let them catch ambient and direct light.
        stone = np.clip(np.round(src.astype(float)*.72+75.), 0, 255).astype(np.uint8)
    return stone, rows.tolist()


def build(source, out):
    west = photo(source, 'roof44.jpg', marks['sha256'])
    parapet = photo(source, 'roof42.jpg', 'c5bb1ce3cdc8a5d7ce84625f752ba3cc8f674cf3bcf4bb398c88dd2542648126')
    items = {**wall, **sculpture, **leaves}
    cards, occupied = {}, np.zeros(2048, np.int32)
    atlas = np.full((1024, 2048, 3), (171, 186, 199), np.uint8)
    # North gallery fragments occupy the lower edge of this sheet in
    # the shared sampler. Keep every padded crop above its nearest block.
    limit = np.full(2048, len(atlas), np.int32)
    for *_, a, roof, w, h in json.loads((output/'ridge-tiles.json').read_text())['passage']:
        limit[a:a+w] = roof

    def scale(k):
        if k.startswith('cone'):
            return .91
        return .81 if k in ('panel', 'curb', 'right', 'edge') else 1.

    def size(k):
        x, y, w, h = items[k]
        return (round((w-x+1)*scale(k))+18)**.6*(round((h-y+1)*scale(k))+18)

    for key in sorted(items, key=size, reverse=True):
        patch, shape = trim(parapet if key in leaves else west, items[key], key)
        # The rectangular tablet has its own rim, fixings and surface.
        if key == 'panel':
            patch[24:186, 101:307] = patch[187:349, 101:307]
        h, w = patch.shape[:2]
        if scale(key) < 1:
            W, H = round(w*scale(key)), round(h*scale(key))
            patch = cv.resize(patch, (W,H), interpolation=cv.INTER_AREA)
            for row in shape:
                row[0] = round(row[0]*(H-1)/(h-1), 3)
                row[1:3] = [round(x*(W-1)/(w-1), 3) for x in row[1:3]]
            w, h = W, H
        patch = cv.copyMakeBorder(patch, 9, 9, 9, 9, cv.BORDER_REPLICATE)
        H, W = patch.shape[:2]
        y, x = min((int(occupied[i:i+W].max()), i) for i in range(2049-W)
                   if occupied[i:i+W].max()+H <= limit[i:i+W].min())
        assert y+H <= len(atlas)
        occupied[x:x+W] = y+H
        atlas[y:y+H, x:x+W] = patch
        cards[key] = dict(rect=[x+9, 3072-y-h-9, w, h], shape=shape)
    out.mkdir(parents=True, exist_ok=True)
    (out/'finials.json').write_text(json.dumps(cards, separators=(',', ':'))+'\n')
    if not cv.imwrite(str(out/'finials.webp'), atlas, [cv.IMWRITE_WEBP_QUALITY, 95]):
        raise IOError(out)
    print('finials', len(cards), 'patches', occupied.max(), 'rows')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--source', type=Path, required=True)
    parser.add_argument('--out', type=Path, default=output)
    args = parser.parse_args()
    build(args.source, args.out)
