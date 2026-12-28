"""Reconstruct Mýrarhyrna's east face from four views, film and ArcticDEM.

Run from the external reconstruction directory, with I set as for film.py.
'python /path/to/west.py "$I/geo" refs/west10 work/west' writes west.webp,
one detail.json record and a diagnostic report in the supplied directory.
The integrated pass calls apply(data), which also installs the texture.
Its caller owns the merged detail.json array.

west.json records image licences, hashes, full-resolution projections and
occlusion masks. Stage each photo relative to refs/west10. Provide either
the cropped M_3391 or the original scan named in the manifest. M_3392
stereo results are optional diagnostics, never a height or colour input.
"""
from pathlib import Path
import argparse
import base64
import hashlib
import json
import os
import shutil
import zlib

import cv2
import numpy as np
from PIL import Image
import rasterio as rio
from rasterio.warp import reproject, Resampling
from scipy.fft import dctn, idctn
from scipy.ndimage import median_filter
from geo import Ground, ROOT
from depth import depth, centre, frontal

SOURCES = json.loads(Path(__file__).with_suffix('.json').read_text())
WEB = ROOT/'web/iceland'
MAP_WIDTH = 3072
W, E, S, N = -1840, -880, -840, 680
# Strip of land in slope coordinates. The reverse side of the ridge has
# a per-vertex correction so even a steep back slope cannot fold over.
U0, U1, TILT = -2240, -880, .72
LOCAL = '+proj=aeqd +lat_0=64.926214 +lon_0=-23.312376 +datum=WGS84 +units=m +type=crs'


def ramp(a, b, x):
    t = np.clip((x-a)/(b-a), 0., 1.)
    return t*t*(3.-2.*t)


def mix(a, b, t):
    return a+(b-a)*t


def blur(a, r):
    k = max(1, int(r/4.))
    if k == 1:
        return cv2.GaussianBlur(a, (0, 0), r)
    small = cv2.resize(a, None, fx=1./k, fy=1./k, interpolation=cv2.INTER_AREA)
    return cv2.resize(cv2.GaussianBlur(small, (0, 0), r/k), a.shape[1::-1], interpolation=cv2.INTER_LINEAR)


def sample(a, x, y, method=cv2.INTER_LINEAR):
    return cv2.remap(a, x.astype('f', copy=False), y.astype('f', copy=False), method)


def project(P, xyz):
    q = xyz@P[:, :3].T+P[:, 3]
    d = q[..., 2]
    return q[..., 0]/d-.5, q[..., 1]/d-.5, d


def view(photo, P, image, grid):
    """Rasterise actual terrain triangles, with pixel-centre sampling."""
    return (photo, P, centre(P), image, depth(grid, P, *image.shape[1::-1]))


def observe(entry, xyz, normal):
    photo, P, C, image, D = entry
    x, y, d = project(P, xyz)
    p = C-xyz
    incidence = np.sum(p*normal, axis=2)/np.sqrt(np.sum(p*p, axis=2))
    z = sample(D, x, y, cv2.INTER_NEAREST)
    # A pixel on a grazing slope spans considerable depth. Compare the
    # perpendicular residual as well as the depth difference in metres.
    residual = abs(d-z)
    visible = ramp(1.9, .34, residual*np.maximum(.15, incidence))*ramp(7., 2., residual)
    valid = visible*ramp(.055, .38 if photo == 'film' else .43, incidence)
    return sample(image, x, y), valid


def terrestrial(folder, number):
    rec = SOURCES['views'][str(number)]
    P = np.array(rec['P'], 'f')
    path = folder/rec['file']
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != rec['sha256']:
        raise ValueError(f'Unexpected image for camera {number} in {path}')
    source = cv2.imdecode(np.frombuffer(data, 'u1'), cv2.IMREAD_COLOR)
    if source is None or source.shape[1::-1] != tuple(rec['wh']):
        raise ValueError(f'Unexpected image dimensions for camera {number}')
    scale = source.shape[1]/960.
    top, bottom = (np.asarray(rec[k]) for k in ('top', 'bottom'))
    x0, y0 = int(top[0, 0]*scale), int(top[:, 1].min()*scale)
    x1, y1 = int(min(top[-1, 0], bottom[-1, 0])*scale), int(bottom[:, 1].max()*scale)
    P[:2] -= np.array([[x0], [y0]], 'f')*P[2]
    b, g, r = [a.astype('f') for a in cv2.split(source[y0:y1, x0:x1])]
    x = (np.arange(x0, x1, dtype='f')+.5)/scale
    y = (np.arange(y0, y1, dtype='f')[:, None]+.5)/scale
    above = y-np.interp(x, *top.T).astype('f')-rec['inset_sky']
    below = np.interp(x, *bottom.T).astype('f')-rec['inset_base']-y
    edge = np.minimum(np.minimum(above, below), np.minimum(x-top[0, 0], bottom[-1, 0]-x))
    light = .25*r+.61*g+.14*b
    road = number >= 170
    # Bright vertical strips in the northern pillars are not snow.
    snow = ((blur(light, 1.25) > (139 if road else 172)) & (b > g*.76)) | (light > 211)
    # Keep the foreground and the sky out of both reflectance and the
    # neighbourhoods used to estimate low-frequency exposure changes.
    valid = ((edge > 0) & ~snow).astype('u1')
    margin = cv2.distanceTransform(valid, cv2.DIST_L2, 3)
    if number == 84:
        # The lower edge follows rails in the foreground. At the skyline
        # the measured contour can retain one more narrow grass ledge.
        weight = ramp(0., 5.7, below)*ramp(0., 2.32, edge)*ramp(.75, 1.3*scale, margin)
    else:
        weight = ramp(0., 7., edge)*ramp(.75, 1.7*scale, margin)
    weight *= ramp(9., 29., light)
    if number == 84:
        weight *= ramp(0., 40., x)[None, :]
    chroma = (g-b+.12*(g-r))/(light+15.)
    if road:
        # On overlapping rock the median green/blue difference drops
        # from -.15 to -.20 at the north end of the same bed. Compensate
        # the cool cast of the deep shadow before classifying the fan.
        across = x+(195. if number == 175 else 0.)
        chroma += .078*ramp(530., 614., across)
        grass = ramp(-.16, -.019, blur(chroma, 1.4))
    else:
        low, high = (.042, .32) if number == 83 else (.059, .258)
        grass = ramp(low, high, blur(chroma, .91))
    # Estimate irradiance independently of local mineral/grass cover.
    # Preserve the pale slabs and brown chutes under shifting cloud shadows.
    goal = (49.+22.*grass if road else (48.+35.*grass if number == 83 else 74.+40.*grass))
    area = 45. if road else 139.
    V = valid.astype('f')
    gain = blur(V*(light+9.)/(goal+9.), area)/np.maximum(.012, blur(V, area))
    if number == 84:
        gain = mix(1., gain, .14)
    corrected = (light+9.)/np.clip(gain, .53, 1.75)-9.
    under = corrected/goal-1.
    radius = 3.5 if road else 12.
    mid = blur(corrected*V, radius)/np.maximum(.01, blur(V, radius))
    fine = (light-blur(light, 1.23))/(light+24.)
    contour = (corrected-mid)/(mid+24.)
    base = .97*under+(.28 if road else .075)*contour+.54*fine
    relief = np.tanh(base)+.163*ramp(.22, .79, base)*(1.-grass)
    warm = np.clip((r-g)/(light+13.)+(.127 if road else .0), -.21, .27)
    cool = np.clip(blur((b-g)/(light+15.), 1.34), -.58, .19)
    data = np.stack([grass, relief, warm, cool, weight], axis=2)
    data[~valid.astype(bool)] = 0.
    return number, P, data


def combine(entries, xyz, normal):
    # The short-baseline pair retains small joints. The lower-resolution
    # road pair fills gaps below it, with reduced chromatic confidence.
    out = np.zeros(xyz.shape[:2]+(5,), dtype='f')
    total = np.zeros(out.shape[:2], 'f')
    for entry in entries:
        data, confidence = observe(entry, xyz, normal)
        idx = entry[0]
        priority = {84: 1., 83: .54, 173: .39, 175: .34}[idx]
        strength = {84: 1., 83: .93, 173: .76, 175: .70}[idx]
        support = data[..., 4]*confidence
        score = (priority*support)**3
        out[..., :4] += data[..., :4]*score[..., None]
        np.maximum(out[..., 4], support*strength, out=out[..., 4])
        total += score
    out[..., :4] /= np.maximum(total[..., None], 1.e-6)
    return out


def film(folder):
    meta = SOURCES['film']
    P = np.array(meta['P'], 'f')
    if (folder/meta['file']).exists():
        image = cv2.imread(str(folder/meta['file']), cv2.IMREAD_GRAYSCALE)
    else:
        x0, y0, x1, y1 = meta['crop']
        with rio.open(folder/meta['full']) as src:
            image = src.read(1, window=((y0, y1), (x0, x1)))
    if image is None or hashlib.sha256(image.tobytes()).hexdigest() != meta['pixels_sha256']:
        raise ValueError('Incorrect raw scan or M_3391 crop')
    a = image.astype('f')
    fine, broad = a-blur(a, 2.1), a-blur(a, 18.)
    detail = (.75*np.tanh(broad/(14.+blur(abs(broad), 6.))) +
              .49*np.tanh(fine/(8.+blur(abs(fine), 2.8))))
    weight = ramp(22., 63., a)*ramp(238., 194., a)
    d = np.minimum(np.arange(a.shape[1]), np.arange(a.shape[1])[::-1])
    b = np.minimum(np.arange(a.shape[0]), np.arange(a.shape[0])[::-1])
    weight *= ramp(12., 117., np.minimum(b[:, None], d))
    matte = blur(a, 5.)-blur(a, 57.)
    bands = np.tanh(matte/(19.+blur(abs(matte), 34.)))
    return 'film', P, np.stack((detail, blur(weight, 4.), bands), axis=2)


def elevation(root):
    def get(name, west, north, cols, rows, step, method=Resampling.bilinear):
        a = np.empty((rows, cols), 'f')
        with rio.open(root/(name+'.tif')) as s:
            reproject(rio.band(s, 1), a, dst_crs=LOCAL, dst_nodata=np.nan,
                      dst_transform=rio.transform.from_origin(west-step/2, north+step/2, step, step),
                      resampling=method)
        return a
    # Same overlap and vertical datum as terrain.py.
    box = (-1200, 2800, 601, 921, 4)
    dem = get('is10', *box)
    offset = np.nanmedian((get('arctic2', *box)-dem)[(dem > 10.) & (dem < 450.)])
    x, y = np.meshgrid(np.arange(W, E+1, 2, dtype='f'), np.arange(N, S-1, -2, dtype='f'))
    h = get('arctic2', W, N, *x.shape[::-1], 2, Resampling.cubic_spline)-offset
    if not np.isfinite(h).all():
        raise ValueError('Incomplete ArcticDEM coverage')
    med = median_filter(h, 3)
    limited = np.clip(h, med-3., med+3.)
    return np.stack((x, y, limited), axis=2), h, float(offset)


def repair(grid):
    # A small 10-16 m sink in the mosaic near (-1357,-27) has no
    # clear counterpart on the film. Its centre is 26 m below the
    # national raster. Fit most of this isolated fold to the perimeter,
    # leaving some of the measured relief. No stereo fix inside the gap.
    out = grid.copy()
    x, y, z = out.transpose(2, 0, 1)
    mask = ((x+1356.8)/9.8)**2+((y+26.9)/8.6)**2 < 1.
    for _ in range(39):
        z[mask] = cv2.blur(z, (3, 3))[mask]
    z[mask] = mix(grid[..., 2][mask], z[mask], .78)
    return out


def chute(e, n):
    # Centre of the small descending gully visible in the primary view
    # through the top rail, continuing to the notch visible on M_3391.
    # The narrow end is uncertain. Taper into the fan below that notch.
    y = [-103., -97., -88., -79., -73., -68., -64., -58.]
    x = [-1295., -1293., -1292., -1296., -1295., -1295., -1291., -1283.]
    x0 = np.interp(n, y, x).astype('f')
    width = 1.65+4.7*ramp(-68., -93., n)
    return np.exp(-.5*((e-x0)/width)**2)*ramp(-103., -91., n)*ramp(-58., -69., n)


def contact_displacement(grid, photos):
    """Sharpen the transitions between turf and rock in the existing slope.

    A screened Poisson solve changes local gradients without tracing a
    horizontal stripe across chutes. This term and the drawn gully are
    interpretive relief adjustments. The stereo misses these cliffs.
    """
    z = grid[..., 2]
    entries = [view(*item, grid) for item in photos[:2]]
    src = combine(entries, grid, frontal(grid))
    pasture, support = src[..., 0], src[..., 4]
    valid = blur(support, .76)

    def area(radius):
        return blur(pasture*support, radius)/np.maximum(.04, blur(support, radius))

    mask = np.minimum(valid*1.37, 1.)
    edge = mask*(area(5.1)-area(.76))
    x, y = np.gradient(blur(z, 1.36), 2.)
    slope = np.hypot(x, y)
    gain = 1.59*edge*ramp(.39, .89, slope)/np.maximum(1., slope*.61)
    x *= gain
    y *= gain
    # Minimise ||grad(delta) - desired||^2 + ||delta/8 m||^2.
    div = np.gradient(x, axis=0)/2.+np.gradient(y, axis=1)/2.
    h, w = div.shape
    eig = (.5*np.cos(np.pi*np.arange(h, dtype='f')[:, None]/h)+
           .5*np.cos(np.pi*np.arange(w, dtype='f')/w)-1.-1./64.)
    correction = idctn(dctn(div, norm='ortho')/eig, norm='ortho')
    return 2.5*np.tanh(correction/2.5)*ramp(.03, .58, blur(mask, 1.85))


def pack(a):
    return base64.b64encode(zlib.compress(a.tobytes(), 9)).decode('ascii')


def terrain(g, arctic, photos, step):
    h = arctic[..., 2]
    contacts = contact_displacement(arctic, photos)
    contacts -= .93*chute(arctic[..., 0], arctic[..., 1])
    stride = step//2
    region = np.s_[::stride, ::stride]
    x, y = arctic[region][..., :2].transpose(2, 0, 1)
    prior = g.height(x.astype('d'), y.astype('d'))
    edge = np.minimum.reduce([x-W, E-x, y-S, N-y])
    proxy = mix(h, blur(h, .72), .47 if step == 4 else .26)
    # Avoid imprinting isolated DEM spikes and preserve the measured
    # breaks at the edge of the scree slopes.
    rough = h-blur(h, 2.3)
    signal = np.clip(rough*.19, -.6, .6)+contacts
    target = (proxy+signal)[region]
    delta = (target-prior)*ramp(.01, 39., edge)
    # Use the metric film through the softly sloping runout zone, but
    # preserve the existing road surface, pasture and foundations.
    delta *= 1.-ramp(353., 400., y)*np.maximum(ramp(-1132., -1028., x), ramp(493., 552., y))
    unit = .36
    if np.max(abs(delta/unit)) > 127.49:
        raise ValueError('Terrain residual no longer fits in the signed offset')
    offset = np.rint(delta/unit).astype('i1')
    assert not offset[[0, -1], :].any() and not offset[:, [0, -1]].any()
    z = (prior.astype('d')+offset.astype('d')*unit).astype('f')
    grid = np.stack([x, y, z], axis=2)
    # A tilted axis retains resolution on near-vertical beds. Unfold the
    # far side, whose slopes could otherwise double back on that axis.
    direct = x-TILT*z
    right = np.minimum.accumulate((direct-.59*x)[:, ::-1], axis=1)[:, ::-1]+.59*x
    bias = np.rint((direct-right)*2.)
    u = direct-.5*bias
    assert np.max(bias) <= 255 and np.min(bias) >= 0
    assert np.diff(u, axis=1).min() > .5 and U0 <= np.min(u) < np.max(u) <= U1
    # The material receives these as normalised UV attributes. The first
    # byte displaces the tilted texture axis by half a metre per unit.
    # The second weights the broad area of visible cliff observations.
    support = np.zeros_like(z)
    normals = frontal(grid)
    for item in photos:
        colors, weight = observe(view(*item, grid), grid, normals)
        quality = 1. if item[0] in (84, 83) else .52
        np.maximum(support, quality*weight*colors[..., 4], out=support)
    confidence = np.clip(.36*blur(support, 16./step)+.93*blur(support, 44./step), 0., 1.)
    cover = np.stack((bias, 255.*confidence), axis=2)
    result = dict(kind='myrarhyrna', e=W, n=N, pitch=step, nx=z.shape[1], ny=z.shape[0],
                  parent=1, insets=[2], unit=unit, offsets=pack(offset),
                  cover=pack(np.rint(cover).astype('u1')))
    return result, grid, u, contacts


def sky_access(z, pitch):
    """Local horizon relative to the receiving slope, for diffuse fill."""
    y, x = np.gradient(blur(z, .82), pitch)
    amount = np.zeros_like(z)

    def integral(h, angle):
        return h*(.5*angle+.25*np.sin(2.*angle))+.5*np.sin(angle)**2

    for theta in np.arange(16)*np.pi/8.:
        dx, dy = np.cos(theta), np.sin(theta)
        facing = -x*np.float32(dx)-y*np.float32(dy)
        tan = np.zeros_like(z)
        for d in np.geomspace(1.25, 125./pitch, 11):
            matrix = np.array([[1., 0., d*dx], [0., 1., d*dy]], 'f')
            block = cv2.warpAffine(z, matrix, z.shape[::-1], flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
                                   borderMode=cv2.BORDER_REPLICATE)
            np.maximum(tan, (block-z-.23)/np.float32(d*pitch), out=tan)
        altitude = np.maximum(np.arctan(tan), np.arctan(-facing))
        amount += integral(facing, np.pi*.5)-integral(facing, altitude)
    up = 1./np.sqrt(1.+x*x+y*y)
    return np.clip(blur(.25*amount*up/(1.+up), .69), 0., 1.)


def strip(grid, u, width, height, start, stop):
    """Invert the piecewise-linear texture coordinate on the true
    NW-NE-SW and NE-SE-SW triangles, never over the other diagonal.
    """
    xs = U0+(np.arange(width)+.5)*(U1-U0)/width
    out = np.empty((stop-start, width, 3), 'f')
    for i, row in enumerate(range(start, stop)):
        t = (row+.5)*(len(u)-1)/height
        j = int(t)
        v = t-j

        def slice_line(field):
            left = mix(field[j], field[j+1], v)
            middle = mix(field[j, 1:], field[j+1, :-1], v)
            return np.column_stack((left[:-1], middle)).reshape(-1).tolist()+[left[-1]]

        domain = slice_line(u)
        out[i, :, 0] = np.interp(xs, domain, slice_line(grid[..., 0]))
        out[i, :, 2] = np.interp(xs, domain, slice_line(grid[..., 2]))
        out[i, :, 1] = N-(row+.5)*(N-S)/height
    return out


def seasonal_tone(grid, entries):
    # Balance the colder, backlit road pair against the later views on
    # shared ground. Extrapolate only a broad colour correction along
    # the edge. Fine joints always come from observed local detail.
    normals = frontal(grid)
    a, b = [combine(pair, grid, normals) for pair in [entries[:2], entries[2:]]]
    valid = a[..., 4]*b[..., 4]
    radius = 31./(grid[0, 1, 0]-W)
    ratio = blur(valid, radius)
    residual = blur((a[..., :3]-b[..., :3])*valid[..., None], radius)
    shift = residual/np.maximum(.13, ratio[..., None])
    return np.clip(.88*shift, [-.23, -.22, -.09], [.23, .22, .09]).astype('f')


def paint(grid, axis, photos, folder, size):
    entries = [view(*item, grid) for item in photos]
    aerial = view(*film(folder), grid)
    shift = seasonal_tone(grid, entries)
    pitch = grid[0, 1, 0]-W
    width, height = size
    normals = frontal(grid)
    sky = sky_access(grid[..., 2], pitch)
    out = np.empty((height, width, 3), 'u1')
    for start in range(0, height, 144):
        stop = min(height, start+144)
        lo, hi = max(0, start-7), min(height, stop+7)
        q = strip(grid, axis, width, height, lo, hi)
        e, n, z = q.transpose(2, 0, 1)
        d = sample(normals, (e-W)/pitch, (N-n)/pitch)
        openness = sample(sky, (e-W)/pitch, (N-n)/pitch)
        d /= np.maximum(.01, np.linalg.norm(d, axis=2)[..., None])
        a, b = [combine(pair, q, d) for pair in [entries[:2], entries[2:]]]
        b[..., :3] += sample(shift, (e-W)/pitch, (N-n)/pitch)
        transition = ramp(.0, .85, a[..., 4])
        herbs, signal, accent = mix(b[..., :3], a[..., :3], transition[..., None]).transpose(2, 0, 1)
        weight = np.maximum(a[..., 4], b[..., 4]*.88)
        air, support = observe(aerial, q, d)
        detail = support*air[..., 0]*air[..., 1]
        # On slopes hidden from both ground-level camera pairs, use
        # the measured grade and local texture from the aerial film.
        # Do not transfer its absolute brightness or the old snow line.
        tonal = support*air[..., 1]*air[..., 2]
        # M_3391 sees almost the entire apron, where the oblique photos
        # see only a few narrow strips. Preserve the short spatial bands
        # on the fan. The broad bright/dark transition on the old scan
        # is largely the direction of illumination, not exposed stone.
        fan = ramp(.34, .85, d[..., 2])*ramp(314., 202., z)
        toe = fan*ramp(-218., -36., n)*ramp(27., 96., z)
        rock = ramp(.98, .76, d[..., 2])*toe
        hollows = ramp(-.08, -.65, tonal)*ramp(.17, -.67, detail)
        talus = rock*(.23+.24*hollows+.07*ramp(.27, .82, detail))
        tonal *= 1.-.67*fan
        detail *= 1.-.22*fan
        meadow = ramp(.39, .88, d[..., 2])
        upper = ramp(170., 475., z)
        ground = (.43+.53*meadow-.22*upper+.087*tonal-talus)*ramp(.33, .76, d[..., 2])
        turf = np.clip(mix(np.clip(ground, .04, .98), herbs, weight), 0., 1.)
        warmth = mix(.125*upper-.067*meadow+.025*toe+.12*talus, accent, weight)
        # RGB values are diffuse colour, with the same encoding as slope.webp.
        # The camera's cold shadows become lit by the runtime irradiance.
        cover = np.stack((134.+76.*warmth, 134.-66.*warmth, 75.-20.*warmth), axis=2)
        basalt = np.stack((99.+87.*warmth, 97.-19.*warmth, 91.-33.*warmth), axis=2)
        albedo = mix(basalt, cover, turf[..., None])
        highlight = .043*ramp(.12, .74, signal)*(1.-turf)
        contrast = ((.97*signal+highlight)*weight+.19*tonal*(1.-weight)+
                    (.21-.168*transition+.056*fan*(1.-weight))*detail-.68*(1.-openness))
        color = albedo*np.clip(1.+contrast[..., None], .38, 1.83)
        # Lift pale rock without raising the surrounding dark and mid
        # values. Retain soft green grass and ochre runoff in the joint.
        color += ((color-96.)*.126-3.45)*transition[..., None]
        # Preserve the measured blue/green ratio in the diffuse cliff
        # exposures. Remove a small cold cast before adding aerial
        # perspective at runtime. The shaded road views use the palette.
        color[..., 0] += .86*transition
        color[..., 1] -= .76*transition
        color[..., 2] += 5.83*transition
        light = color[..., 0]*.25+color[..., 1]*.61+color[..., 2]*.14
        blue = color[..., 1]+(light+15.)*a[..., 3]-.054*light
        color[..., 2] = mix(color[..., 2], blue, .77*transition)
        sediment = np.array([122., 103., 93.], 'f')*(1.+.17*detail[..., None])
        exposed = chute(e, n)*(.78-.66*transition)*np.clip(.86-.84*detail, 0., 1.)
        color = mix(color, sediment, exposed[..., None])
        color = mix(color, blur(color, 1.54), (.37*(1.-transition)*(1.-.83*fan))[..., None])
        out[start:stop] = np.rint(np.clip(color[start-lo:stop-lo], 14., 233.)).astype('u1')
    return Image.fromarray(out)


def assess(folder, grid, raw, prior, repaired, record, contacts):
    def stats(values):
        if not values.size:
            return dict(count=0)
        return dict(count=int(values.size),
                    abs_p50_p95_max_m=np.round(np.percentile(abs(values), [50, 95, 100]), 3).tolist())

    ground = Ground()
    old = ground.height(grid[..., 0], grid[..., 1])
    landmarks = SOURCES['check']['landmarks']
    previous = {k: float(ground.height(a, b)) for k, (a, b, _) in landmarks.items()}
    ground.details([record])
    e, n, z = prior.transpose(2, 0, 1)
    inner = (e > W+40) & (e < E-40) & (n < N-40) & (n > S+40)
    fill = repaired[..., 2]-z
    height = ground.height(e, n)
    report = dict(
        pitch_m=record['pitch'],
        vertices=record['nx']*record['ny'],
        triangles=2*(record['nx']-1)*(record['ny']-1),
        contacts=stats(contacts[abs(contacts) > .001]),
        sink_repair=stats(fill[abs(fill) > .001]),
        all_grid_change=stats(grid[..., 2]-old),
        interior_vs_cubic_arctic2=stats((height-raw)[inner]),
        interior_vs_limited_arctic2=stats((height-z)[inner]),
        interior_outside_repair=stats((height-raw)[inner & (np.hypot(e+1357., n+27.) > 17.)]),
        note=SOURCES['check']['note'],
        landmarks={}
    )
    for name, (a, b, c) in landmarks.items():
        report['landmarks'][name] = dict(photo_ray_on_prior=[a, b, c], previous=previous[name],
                                         height=float(ground.height(a, b)))
    path = folder/SOURCES['check']['stereo']
    if path.exists():
        with np.load(path) as data:
            x, y, base = data['X_prior'].T
            use = (x >= W) & (x <= E) & (y >= S) & (y <= N)
            delta = ground.height(x, y)-base-data['above_prior_m']
            report['stereo_overlap'] = stats(delta[use])
            for point in report['landmarks'].values():
                a, b, _ = point['photo_ray_on_prior']
                point['nearest_stereo_cell_m'] = round(float(np.hypot(x-a, y-b).min()), 2)
    return report


def build(geo, folder, out, pitch=4, width=MAP_WIDTH):
    """Generate an isolated patch for the 20 m and 4 m parent grids."""
    if out.resolve() == WEB.resolve():
        raise ValueError('A single detail record needs its own output directory')
    if pitch not in (2, 4) or width < 64 or width > 4096:
        raise ValueError('Use a 2 or 4 m grid and a 64–4096 pixel map')
    out.mkdir(exist_ok=True, parents=True)
    prior, raw, offset = elevation(geo)
    repaired = repair(prior)
    photos = [terrestrial(folder, j) for j in (84, 83, 173, 175)]
    patch, grid, axis, contacts = terrain(Ground(), repaired, photos, pitch)
    report = assess(folder, grid, raw, prior, repaired, patch, contacts)
    report['offset_m'] = offset
    image = paint(grid, axis, photos, folder, (width, min(4096, width*38//32)))
    image.save(out/'west.webp', method=5, quality=91)
    (out/'detail.json').write_text(json.dumps(patch, separators=(',', ':'))+'\n')
    report['texture_size'] = list(image.size)
    report['texture_bytes'] = (out/'west.webp').stat().st_size
    (out/'report.json').write_text(json.dumps(report, indent=2)+'\n')
    print('Mýrarhyrna', report['vertices'], 'vertices,', report['texture_bytes'], 'bytes')
    return patch


def apply(data, *, geo=None, folder=Path('refs/west10'), out=Path('work/west'), web=WEB):
    """Append the new row, replacing previous builds and retaining all parent indices."""
    if geo is None:
        geo = Path(os.environ['I'])/'geo'
    patch = build(geo, folder, out)
    if web.resolve() != out.resolve():
        web.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(out/'west.webp', web/'west.webp')
    return merge(data, patch)


def merge(data, patch):
    if patch['kind'] != 'myrarhyrna':
        raise ValueError('Wrong tile')
    if not any(row['kind'] == 'myrarhyrna' for row in data):
        return data+[patch]
    return [patch if row['kind'] == 'myrarhyrna' else row for row in data]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('geo', type=Path)
    parser.add_argument('folder', type=Path)
    parser.add_argument('out', type=Path)
    parser.add_argument('--pitch', type=int, choices=[2, 4], default=4)
    parser.add_argument('--width', type=int, default=MAP_WIDTH)
    args = parser.parse_args()
    cv2.setNumThreads(3)
    os.environ.setdefault('DEPTH_SO', str(args.out.parent/'_depth.so'))
    build(args.geo, args.folder, args.out, args.pitch, args.width)
