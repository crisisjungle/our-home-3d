"""Project pieces of individual roof slabs and tower ashlar from three
photographs by Daniel Case (CC BY-SA 3.0). No sky, whole figure or whole
view is drawn on the mesh. See CREDITS.txt for sources and modifications.

python summit-stones.py --source <folder with roof110.jpg, case54.jpg, rd196.jpg>
"""
from argparse import ArgumentParser
import json
from pathlib import Path

import cv2 as cv
import numpy as np

from summit import back, fit, obs, output, photo, project

width = .7665
edges = [width, 1.96, 3.16, 4.32, 5.47, 6.65, 7.83]
# Longitudinal coordinates of usable joints in the rectified strip.
# Two runs on each of the first two courses. Entries with part of a
# shoe, a shadow or a seam in front are excluded or inset below.
rows = [0, 0, 1, 1, 2, 3, 4, 5]
north = [
    [30.92, 31.648, 32.408, 33.28], [40.764, 41.48, 42.256, 43.056, 43.876, 44.584],
    [30.876, 31.664, 32.44, 33.204, 33.952, 34.628], [40.66, 41.40, 42.16, 42.928],
    [31.176, 32.012, 32.756, 33.568, 34.296, 35.08],
    [31.064, 31.812, 32.508, 33.30, 34.03, 34.704, 35.408],
    [31.2, 31.976, 32.72, 33.536, 34.228, 34.968, 35.636],
    [31.016, 31.752, 32.472, 33.232, 33.912, 34.596]]
south = [
    [31.028, 31.772, 32.52, 33.344, 34.088], [40.756, 41.464, 42.244, 43.04, 43.76, 44.464],
    [31.04, 31.72, 32.42, 33.116, 33.748, 34.448], [40.664, 41.348, 42.016, 42.708],
    [31.384, 32.124, 32.864, 33.644, 34.404, 35.172],
    [31.232, 32., 32.732, 33.368, 34.076, 34.812, 35.592],
    [31.584, 32.356, 33.084, 33.848, 34.58, 35.26],
    [30.904, 31.504, 32.208, 32.74, 33.616, 34.368]]
usable = (['01', '0123', '1234', '01', '01234', '1234', '13', '1'],
          ['01', '0123', '01234', '01', '0234', '01234', '01', ''])
insets = {(0, 2): (.18, .86), (0, 4): (.22, .91), (0, 5): (.27, .88),
          (0, 6): (.24, .88), (0, 7): (.23, .83), (1, 2): (.12, .86),
          (1, 4): (.185, .61), (1, 5): (.15, .77), (1, 6): (.19, .68)}
# Four points run clockwise from top left in the photograph. These are
# separate parts, not a reconstruction of the writing or relief by hand.
corners = {
    'rib0': [(2772,2956),(3016,3019),(3008,3061),(2762,2997)],
    'rib1': [(3029,3022),(3321,3095),(3316,3136),(3024,3062)],
    'rib2': [(686,3093),(930,3031),(940,3066),(695,3129)],
    'rib3': [(1228,2958),(1340,2929),(1347,2961),(1236,2989)],
    'new0': [(1040,3128),(1364,3042),(1382,3103),(1062,3187)],
    'new1': [(2954,3139),(3163,3195),(3143,3261),(2937,3208)],
    'stone0': [(134,2438),(186,2438),(187,2541),(135,2541)],
    'stone1': [(130,2624),(188,2624),(188,2870),(130,2870)],
    'stone2': [(130,2886),(191,2886),(190,3011),(130,3011)],
    'stone3': [(129,3032),(188,3032),(185,3179),(128,3179)],
    'stone4': [(246,2449),(282,2449),(280,2611),(247,2611)],
    'west': [(1927,2397),(2007,2397),(2007,2471),(1927,2471)],
    'date': [(113,1475),(348,1470),(347,1801),(113,1809)]}


def build(root, folder):
    v = fit()
    source = photo(root)
    plaque = photo(root, 'case54.jpg', '7ce272fbc683e566ba1078719222443bf02f67c70d6a6eec7747905fef97a2ae')
    atlas = np.full((2048, 2048, 3), (173, 189, 199), np.uint8)
    tags, runs = {}, []
    step = .054
    pitch = .215
    crown = .026

    def store(key, x, y, w, h, patch, exposure=1., pad=9):
        block = cv.resize(patch, (w-2*pad, h-2*pad), interpolation=cv.INTER_CUBIC)
        block = np.clip(np.rint(block.astype(float)*exposure), 0, 255).astype(np.uint8)
        atlas[y:y+h, x:x+w] = cv.copyMakeBorder(block, pad, pad, pad, pad, cv.BORDER_REPLICATE)
        tags[key] = [x+pad, 2048-y-h+pad, w-2*pad, h-2*pad]

    def sample(x, z, course):
        xx, zz = np.meshgrid(x, z, indexing='ij')
        drop = (crown*np.abs(zz)/width if course < 0
                else .043 + pitch*(np.abs(zz)-width) + step*course)
        pv = project(v[:11], np.stack([xx, v[14]-drop, zz], -1))
        if pv.min() < 1 or (pv >= np.array(obs['imageSize'])-2).any():
            raise ValueError((x[0], z[0], 'outside image'))
        return cv.remap(source, np.float32(pv), None, cv.INTER_CUBIC)

    # The first edge beyond the measured run falls in shadow. Only the
    # following sixteen ridgeline rows are read directly from the plate.
    xy = [[1971, y] for y in obs['centreRows']]
    walk = [28.071] + back(v[:11], xy, v[14], 1)[:, 0].round(4).tolist()
    for i, (a, b) in enumerate(zip(walk, walk[1:])):
        x = np.linspace(a+.08*(b-a), b-(.19 if i == 15 else .13)*(b-a), 108)
        z = np.linspace(.707 if i==0 else .728, -.728, 496)
        sample0 = sample(x, z, -1)
        store('t'+str(i), i%4*512, i//4*128, 512, 128, sample0, .97)
    k = 0
    for side, raw in enumerate((north, south)):
        sign = side*2-1
        for row, stations in enumerate(raw):
            j = rows[row]
            u, w = edges[j:j+2]
            lo, hi = insets.get((side, row), (.115, .9))
            z = sign*(u+(w-u)*np.linspace(lo, hi, 243))
            if sign > 0:
                z = z[::-1]
            ids = []
            for i, (a, b) in enumerate(zip(stations, stations[1:])):
                if str(i) not in usable[side][row]:
                    ids.append(-1)
                    continue
                x = np.linspace(a+(b-a)*.17, b-(b-a)*.25, 84)
                # The gap between the woman's shoe and the joint narrows
                # eastward. Cut a smaller strip from these four panels.
                strip = z
                if side == 1 and row == 4:
                    a0, a1 = [(lo, hi), (.15, .55), (.145, .43), (.65, .93), (.49, .935)][i]
                    strip = u+(w-u)*np.linspace(a1, a0, 243)
                data = sample(x, strip, j)
                if data.mean(2).min() < 114:
                    raise ValueError((side, row, i, 'check foreign object in stone'))
                store('p'+str(k), k%8*256, 512+k//8*108, 256, 108, data, .97)
                ids.append(k)
                k += 1
            runs.append([sign, j, stations, ids])
    assert k == 48
    for j, (key, pts) in enumerate(corners.items()):
        if j < 6:
            w, h, x, y = 672, 168, 704+672*(j%2), 1168+168*(j//2)
        else:
            w, h, x, y = 192, 376, 704+192*(j-6), 1672
        warp = cv.getPerspectiveTransform(np.float32(pts), np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
        block = cv.warpPerspective(plaque if key=='date' else source, warp, (w, h), flags=cv.INTER_CUBIC)
        exposure = 1. if key=='date' else np.clip(155./np.median(block), 1., 1.68)
        store(key, x, y, w, h, block, exposure)
    # DC54, the east-facing jamb above the first terrace. Preserve the
    # different courses on either side of the sign. The separately sampled
    # sign and date cover the central rectangle on this pier only.
    strips = [
        ('ashlarHi', (0,1168,478,350), [[13,24],[831,11],[849,1126],[24,1152]]),
        ('ashlar54', (0,1518,478,230), [[24,1153],[849,1127],[859,1816],[31,1836]]),
        ('ashlarLo', (0,1748,478,300), [[31,1837],[859,1817],[875,2692],[43,2713]])]
    # The 704x880 slot is overlaid by weather.webp at runtime. Move
    # these five source rectangles into the free strip below the finials
    # before compositing. Keep a separate margin on every side.
    passage = []
    dest = 0
    for tag, (x,y,w,h), pts in strips:
        warp = cv.getPerspectiveTransform(np.float32(pts), np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
        patch = cv.warpPerspective(plaque,warp,(w,h),flags=cv.INTER_AREA)
        if tag=='ashlar54':
            # Only unmarked stone is needed behind the two separate
            # inlays. Borrow an adjacent, uninscribed portion of this
            # very block for the narrow margin surrounding each recess.
            for y0, y1 in [(38,110),(110,182),(182,221)]:
                patch[y0:y1,39:194] = cv.resize(patch[99:99+y1-y0,199:239],(155,y1-y0))
        store(tag,x,y,w,h,patch,1.013 if tag.startswith('ashlar') else 1.271)
        H = min(h,410)
        passage.append([x,y,w,h,dest,1024-H,w,H])
        tags[tag] = [dest+9,2057,w-18,H-18]
        dest += w
    assert dest <= 2048
    # The two acanthus bosses have unequal leaf counts. Register only
    # the visible carving, expanding edge texels into occluded portions.
    # Coordinates in the half-size portrait photograph for legibility.
    from passage import source as load_frame, poses
    from scipy.ndimage import distance_transform_edt
    leaves = load_frame(root, 'DC196')
    def boss(tag, limits, outline, row, h, origin):
        a,b,c,d = limits
        x,y = (a,b)
        patch = leaves[b*2:d*2,a*2:c*2].copy()
        mask = np.zeros(patch.shape[:2],np.uint8)
        line = 2*(np.array(outline)-np.array([x,y]))
        cv.fillPoly(mask,[np.int32(line)],255)
        mask = cv.erode(mask,np.ones((11,11),np.uint8))
        idx = distance_transform_edt(mask==0,return_distances=False,return_indices=True)
        rgb = patch[tuple(idx)].astype(float)
        f = .43 if tag=='firstCurl' else .23
        col = np.uint8(np.clip(rgb*(1.-f)+np.sqrt(143.*rgb)*f+11,0,247))
        store(tag,478,row,226,h,col)
        dest = 1434 if tag=='firstCurl' else 1660
        dy = min(h,410)
        passage.append([478,row,226,h,dest,1024-dy,226,dy])
        tags[tag] = [dest+9,2057,208,dy-18]
        # A local bivariate fit accounts for the foreshortening of the
        # two reliefs without adding a camera dependency to the runtime.
        v = np.random.default_rng(0).uniform([-.29,-.762,.041],[.745,.139,.213],(1500,3))
        xyz = np.array(origin)+v[:,[2,1,0]]
        screen = (project(poses[1],xyz)/2-[a,b])/[c-a,d-b]
        design = np.c_[np.ones(len(v)),v,v[:,0]*v[:,2],v[:,1]*v[:,2]]
        solution = np.linalg.lstsq(design,screen,rcond=None)[0]
        assert np.max(np.abs(screen-design@solution)*[c-a,d-b])<1.5
        curl[tag] = solution.round(6).T.tolist()
    curl = {}
    boss('firstCurl', [1344,1776,1788,2238],
         [[1369,1924],[1381,1887],[1413,1844],[1459,1814],[1518,1787],[1562,1799],
          [1596,1836],[1607,1878],[1589,1908],[1648,1904],[1728,1870],[1701,1977],
          [1749,2024],[1773,2099],[1769,2149],[1723,2203],[1630,2224],[1587,2196],
          [1545,2155],[1535,2109],[1492,2157],[1429,2196],[1370,2180],[1351,2143],
          [1361,2095],[1410,2057],[1480,2022],[1463,2007],[1396,1984],[1370,1951]],
          1168,522,[49.6,32.234,-22.244])
    boss('nextCurl', [947,1690,1179,1906],
         [[994,1752],[1020,1714],[1058,1707],[1089,1729],[1086,1756],[1126,1737],
          [1156,1784],[1165,1836],[1144,1883],[1111,1899],[1077,1886],[1061,1854],
          [1017,1890],[965,1883],[958,1865],[983,1824],[1015,1805],[994,1793]],
          1690,358,[40.,32.278,-22.057])
    folder.mkdir(parents=True, exist_ok=True)
    info = dict(walk=walk, edges=edges, pitch=pitch, step=step, crown=crown, runs=runs, tags=tags, passage=passage, curl=curl)
    (folder/'ridge-tiles.json').write_text(json.dumps(info, separators=(',', ':'))+'\n')
    if not cv.imwrite(str(folder/'ridge.webp'), atlas, [cv.IMWRITE_WEBP_QUALITY, 94]):
        raise IOError(folder)
    print(len(tags), 'patches in ridge.webp,', (folder/'ridge.webp').stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--source', required=True, type=Path)
    parser.add_argument('--out', type=Path, default=output)
    args = parser.parse_args()
    build(args.source, args.out)
