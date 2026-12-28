"""Estimate the Pogliaghi door's shallow relief from the frontal photograph
and two oblique views. No synthetic panel subjects or borrowed sculpture.

The reference image has already been corrected for perspective by its
photographer. A fitted plane and assumed eye distances permit a relative
depth estimate. They are not an intrinsic calibration or a metric survey.
See facade.json for original images, dimensions and checksums.
"""
import cv2 as cv
import numpy as np

WIDTH, HEIGHT = 1400, 2884
GRID = (176, 362)
# Full-resolution Terragio image. The inscription ends near y=4779.
# Preserve the plain metal below the letters down to the dark sill edge.
BOUNDS = (1055, 2002, 2494, 4884)
SILL = BOUNDS[3]
LEVELS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
DEPTH = .264

# Mappings to the reference plane, fitted to corresponding details on the
# two leaves, ignoring large displacements and outlying SIFT matches.
# Coordinates in the reference plane use the 5 x 10.3 m catalogue scale.
# Each eye is (lateral, height, stand-off). The strongly cropped second
# image is used to constrain only the centre and upper register.
VIEWS = {
    'dattola': ((-1.2834, 1.4614, 4.2933),
                [[1.0272021673, .1887060578, -1062.7499153251],
                 [-.6275812355, 1.8142535281, -356.0420056315],
                 [-.0002553260, .0002875110, 1]]),
    'lupyan': ((0., 1.61, 10.4),
               [[3.4547843039, .5081252865, -2587.7899282884],
                [-.0163126284, 4.5067357976, -6355.4501546205],
                [.0000082114, .0007262266, 1]])
}


def parallax(eye, pixel, scale=280):
    """Change in reprojected position in pixels per metre of relief."""
    x, y, _ = eye
    xy = pixel / scale - np.float32([2.5, 10.3])
    return scale * ((xy - np.float32([x, -y])) / eye[2]
                    - (xy - np.float32([0, -1.61])) / 20.4)


def blur(x, radius):
    return cv.GaussianBlur(x, (0, 0), radius)


def inserts(image, load):
    """Pack the returns and soffits into unused margins of the front.

    Only these separate stone pieces are taken from the oblique images.
    Neither the side of the door visible beside the north reveal nor the
    opposite jamb is used to derive any of the bronze relief from Con.
    """
    side = load('dattola')
    lower = load('soffit')
    out = {}

    def add(key, src, corners, rect, rotate=False, lift=1.):
        x, y, w, h = rect
        cols, rows = (h, w) if rotate else (w, h)
        destination = np.float32([[0, 0], [cols, 0], [cols, rows], [0, rows]])
        transform = cv.getPerspectiveTransform(np.float32(corners), destination)
        shot = cv.warpPerspective(src, transform, (cols, rows), flags=cv.INTER_CUBIC)
        if rotate:
            shot = shot.transpose(1, 0, 2)
        data = shot.astype('f')*lift
        lum = cv.cvtColor(data, cv.COLOR_BGR2GRAY)
        local = blur(lum, 18.)
        # Neutralise colour casts and compensate for the strongly varying
        # light along the jambs without flattening the carving.
        tone = .35*(local - local.mean()) + 1.15*(lum-local)
        value = np.float32([156, 171, 187]) + tone[:, :, None] + .235*(data-lum[:, :, None])
        tile = cv.copyMakeBorder(np.uint8(np.clip(value, 23, 246)), 6, 6, 6, 6, cv.BORDER_REPLICATE)
        image[y-6:y+h+6, x-6:x+w+6] = tile
        out[key] = [x/image.shape[1], 1-y/image.shape[0], w/image.shape[1], h/image.shape[0]]

    add('lintel', lower, [[285,1017],[1467,1038],[1452,1221],[275,1215]],
        [15,942,143,968], rotate=True, lift=3.54)
    add('head', lower, [[727,309],[1029,309],[1029,566],[727,566]], [2440,1468,138,126])
    add('northScroll', side, [[1074,290],[1152,304],[1145,393],[1082,403]],
        [2440,939,134,153], lift=1.25)
    add('southScroll', side, [[1956,605],[2006,662],[1966,715],[1912,668]],
        [2440,1117,134,153], lift=1.15)
    add('northReturn', load('con'), [[992,1318],[1064,1280],[864,3356],[753,3379]],
        [15,1928,143,2112])
    add('southReturn', side, [[1977,952],[2076,884],[2496,3134],[2343,3089]],
        [2435,1928,143,2112])
    return out


def features(gray):
    # Subtract low-frequency sunlight, then match local contrast and
    # edge directions. The noon view has a strong shadow on the right.
    value = gray.astype('f')
    delta = value - blur(value, 2.85)
    spread = np.sqrt(blur(delta * delta, 4.45) + 9.)
    u = cv.Sobel(value, cv.CV_32F, 1, 0)
    v = cv.Sobel(value, cv.CV_32F, 0, 1)
    norm = np.sqrt(u*u + v*v + 18**2)
    return np.dstack([np.tanh(.858 * delta / spread), .566*u/norm, .566*v/norm])


def sweep(target, oblique, name):
    eye, plane = VIEWS[name]
    source = cv.cvtColor(oblique, cv.COLOR_BGR2GRAY)
    # The solved homographies used the shorter [1057:2471, 2002:4830]
    # reference. Transform both photographs into the full leaf before
    # measuring parallax, so the missing strip cannot warp the relief.
    left, top, right, _ = BOUNDS
    register = np.array([[1414/(right-left), 0, WIDTH*(1057-left)/(right-left)],
                         [0, 2828/(SILL-top), HEIGHT*(2002-top)/(SILL-top)],
                         [0, 0, 1.]])
    source = cv.warpPerspective(source, register @ np.asarray(plane), (WIDTH, HEIGHT))
    other = features(cv.resize(source, (WIDTH//2, HEIGHT//2), interpolation=cv.INTER_AREA))
    v, u = np.indices(target.shape[:2], dtype='f')
    pixels = np.dstack([u, v])
    flow = parallax(eye, pixels, 140)
    # Plane sweep with bounded memory. Retain the winning offset and
    # contrast between winning and rejected matches, not a stack of photos.
    best = np.ones_like(u)
    worst = np.zeros_like(u)
    offset = np.zeros_like(u)
    for z in np.arange(-.096, .265, .009, dtype='f'):
        sample = pixels + flow * (z / (1. - z / eye[2]))
        delta = target - cv.remap(other, sample, None, cv.INTER_LINEAR)
        error = (delta * delta).sum(axis=2)
        nearby = blur(error / (error + .39), 2.47)
        cost = .57 * blur(nearby, 6.253) + .43 * nearby + .036 * (z / .207)**2
        offset[cost < best] = z
        np.minimum(best, cost, out=best)
        np.maximum(worst, cost, out=worst)
    weight = np.clip((.581 - best) * 4., 0, 1) * np.clip((worst - best - .019) * 5.76, 0, 1)
    if name == 'lupyan':
        weight *= np.clip((1068. - v) / 18., 0, 1)
    return offset, weight


def estimate(front, load):
    left, top, right, bottom = BOUNDS
    patch = cv.cvtColor(front[top:SILL, left:right], cv.COLOR_BGR2GRAY)
    image = cv.resize(patch, (WIDTH, HEIGHT))
    gray = cv.resize(image, (WIDTH//2, HEIGHT//2), interpolation=cv.INTER_AREA).astype('f')
    target = features(gray)
    d, wd = sweep(target, load('dattola'), 'dattola')
    e, we = sweep(target, load('lupyan'), 'lupyan')
    y, x = np.indices(gray.shape, dtype='f') * 2
    # Explicitly reject the net over the lunette, the marble scrolls,
    # pavement and the featureless inscription band. Do not turn the
    # mesh, missing data or strong specular spots into protruding figures.
    good = np.clip((y-888.)/42., 0, 1) * np.clip((2690.-y)/40., 0, 1)
    wd *= good
    we *= good * .82
    base = blur(gray, 6.5)
    fine = np.tanh((blur(gray, 1.)-base)/26.)
    prior = .025 * fine + .019 * np.tanh((base-93.)/34.) - .008
    # Weight down large disparities unsupported by the second exposure.
    common = np.minimum(wd, we) * np.exp(-((d-e)/.047)**2)
    wd *= (1 + 2.3*common) * np.exp(-np.maximum(d-.14, 0)**2/.00135)
    we *= (1 + 2.3*common) * np.exp(-np.maximum(e-.14, 0)**2/.00135)
    z = (.147*prior + wd*d + we*e) / (.147 + wd + we)
    z = .098 + blur(z, 2.71) + .01 * fine
    rim = np.minimum(x, WIDTH-x)
    flat = np.clip((y-2680.)/62., 0, 1)
    z = z*(1-flat) + flat*(.042+.004*fine)
    z *= np.clip(rim/17., 0, 1) * np.clip(y/37., 0, 1)
    field = z[:round(z.shape[0]*(bottom-top)/(SILL-top))]
    nx, ny = GRID
    depth = cv.resize(field, (nx+1, ny+1), interpolation=cv.INTER_AREA)
    depth = cv.GaussianBlur(depth, (3, 3), .566)
    values = np.uint8(np.clip(depth * 63/DEPTH + .5, 0, 63))
    print('Bronze surface vertices', values.size,
          'observed samples', np.count_nonzero((wd+we) > .4),
          'both views', np.count_nonzero(common > .18))
    return {
        'rect': [left*500/front.shape[1], top*782/front.shape[0],
                 right*500/front.shape[1], bottom*782/front.shape[0]],
        'grid': GRID, 'range': DEPTH, 'levels': LEVELS,
        'depth': ''.join(LEVELS[i] for i in values.flat),
    }
