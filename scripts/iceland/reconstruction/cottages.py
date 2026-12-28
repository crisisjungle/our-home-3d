"""Recheck the Hálsaból cottages from the local reconstruction cache.

Run python /path/to/scripts/iceland/reconstruction/cottages.py [--lane].
The seven fit views are from Pexels 34476925 and 34476928. The two municipal
views and four marks in 34476920 test the resulting *relative* eave spacing.
The latter flight shares the SfM reference frame but its roof marks never
enter either fit. Its gravel was inspected later when correcting the drive.

Requires work/sfm/hd.json from frames.py. The additional flight is checked
when refs/air14/data/c20.json is present. Only --lane reads frame pixels.
No photographs, meshes or game assets are written.
"""
import argparse
import json
import subprocess
from pathlib import Path

import cv2
import numpy as np
from scipy.optimize import least_squares

import municipal
from geo import Ground, ROOT

# Manual readings on 3x enlarged crops, expressed in thirds of a source
# pixel. The source flights are 3840 x 2160. For each cottage, west then
# east, read the two southern eave ends followed by the two ridge ends.
FIT = {
    "caio2_018": [210,4809,396,4819,266,4774,457,4786,540,4810,738,4820,601,4777,800,4788],
    "caio_001": [619,4903,847,4908,659,4867,885,4871,1104,4890,1337,4895,1148,4852,1377,4857],
    "caio_007": [1236,5027,1462,5026,1273,4990,1496,4990,1743,5003,1977,5000,1777,4962,2013,4964],
    "caio_013": [1748,5119,1986,5114,1779,5078,2013,5073,2310,5083,2549,5078,2335,5039,2577,5036],
    "caio_018": [2604,5113,2838,5108,2622,5073,2853,5068,3189,5073,3437,5068,3204,5031,3454,5026],
    "caio_023": [3312,5112,3551,5104,3321,5072,3560,5066,3931,5069,4180,5061,3938,5026,4190,5019],
    "caio_027": [3510,5138,3760,5129,3515,5094,3760,5086,4172,5087,4420,5078,4173,5042,4419,5035],
}
# Four eave ends only. Municipal marks use the full 0806 and 0809 rasters.
CHECK = {
    806: [8070,6032,8269,6037,8523,6003,8727,6009],
    809: [2251,7194,2486,7202,2789,7177,3031,7185],
    "caio20_001": [1284,3652,1515,3655,1833,3596,2066,3598],
    "caio20_004": [1309,3815,1538,3820,1860,3766,2093,3768],
    "caio20_007": [1290,4032,1523,4035,1842,3986,2077,3988],
    "caio20_009": [1272,4126,1507,4129,1825,4085,2061,4087],
}
EAVES = [0, 1, 4, 5]
# Read back from the R12 corrugated sheets, in local east/north/up metres.
OLD = np.array([[-99.44662,648.88129,25.02447],[-89.09606,645.76331,25.02447],
                [-71.98241,628.65289,28.08186],[-62.58089,625.85150,28.08186]])


def cameras():
    rows = json.loads(Path("work/sfm/hd.json").read_text())
    clip = Path("refs/air14/data/c20.json")
    if clip.exists():
        rows.extend(json.loads(clip.read_text()))
    return {Path(row["name"]).stem: row for row in rows}


def project(view, xyz, rows):
    if isinstance(view, int):
        return municipal.shot(np.asarray(municipal.params["solution"]), view, xyz)
    points = np.c_[xyz, np.ones(len(xyz))] @ np.asarray(rows[view]["M"]).T
    scale = 3840/2400 if view.startswith("caio20_") else 1.
    return scale * points[:, :2] / points[:, 2:]


def roof(x):
    """One rigid rectangular slope. E/N/Z locate the eave midpoint."""
    e, n, z, length, angle, half, rise = x
    c, s = np.cos(angle), np.sin(angle)
    return np.array([[e+c*u-s*v, n+s*u+c*v, z+h]
                     for v, h in ((0.,0.), (half,rise))
                     for u in (-length/2, length/2)])


def survey(rows):
    def residual(x):
        xyz = np.vstack([roof(w) for w in x.reshape(2,7)])
        return np.stack([project(k, xyz, rows) - np.array(v).reshape(8,2)/3 for k,v in FIT.items()])

    def cost(x):
        length, angle, half, rise = x.reshape(2,7)[:,3:].T
        # The upper ridge edge is less distinct than the dark gutter.
        weighted = residual(x) * np.tile([1.,1.,.7,.7],2)[None,:,None]
        return np.r_[weighted.ravel(), (length-10)/.9, (angle+.292)/.09,
                     (half-3.4)/.25, (rise-1.18)/.17]

    initial = [-94.,647.,25.,10.,-.29,3.4,1.18, -67.,627.,28.,10.,-.29,3.4,1.18]
    fit = least_squares(cost, initial, loss="soft_l1", f_scale=1.45)
    rms = np.sqrt(np.mean(np.sum(residual(fit.x)**2,axis=2)))
    return fit.x.reshape(2,7), rms


def game():
    # Keep just one set of site constants. tests/iceland-cottages.cjs
    # independently checks these roof heights against the actual vertices.
    module = """import {westCottage,eastCottage,eaveLip,cottageApproach}
      from './web/iceland/site-cottages.js'
    console.log(JSON.stringify([[westCottage,eastCottage],eaveLip,cottageApproach]))"""
    sites, lip, road = json.loads(subprocess.check_output(
        ["node","--input-type=module","--eval",module], cwd=ROOT))
    corners = []
    for site in sites:
        angle = site["angle"]-np.pi
        half = site["half"]+lip
        rise = .972*half/site["half"]
        corners.extend(roof([site["e"]+half*np.sin(angle), site["n"]-half*np.cos(angle),
                             site["deck"]+3.741-rise, site["w"], angle, half, rise]))
    return np.asarray(corners), road


def anchored(rows, xyz, skip=None):
    # Retain the east OSM centre. A separate translation per image absorbs
    # shared pose error. The west seed was rounded from the difference
    # between the free ridge centres and the householder views.
    start = xyz.copy()
    start[:4] += [-89.4,648.5,22.73] - (start[2:4].mean(axis=0)-[0,0,3.741])

    def cost(delta):
        trial = start.copy()
        trial[:4] += delta
        errors = np.stack([project(k,trial,rows)-np.array(v).reshape(8,2)/3
                           for k,v in FIT.items() if k != skip])
        errors -= errors.mean(axis=1,keepdims=True)
        return np.r_[errors.ravel(),delta/[.35,1.,.2]]
    fit = least_squares(cost, np.zeros(3), loss="soft_l1", f_scale=1.4)
    return fit.x+[-89.4,648.5,22.73]


def check(rows, xyz):
    def span(q):
        return q[2:].mean(axis=0)-q[:2].mean(axis=0)
    for k, coords in {**FIT, **CHECK}.items():
        if isinstance(k,str) and k not in rows:
            continue
        divisor = 1 if isinstance(k,int) else 2
        marks = np.array(coords).reshape(-1,2)/(3*divisor)
        if k in FIT:
            marks = marks[EAVES]
        old = project(k,OLD,rows)/divisor-marks
        new = project(k,xyz[EAVES],rows)/divisor-marks
        yield str(k), dict(photo=span(marks), old_error=span(old),
                           new_error=span(new), common_bias=new.mean(axis=0))


def lane(rows, road):
    """Check the long uphill run outside the two ambiguous fork regions.

    Compare gravel colour to grass on both sides. Positive means a greyer
    centre. This is a consistency check on images used to trace the drive.
    """
    ways = json.loads((ROOT/"web/iceland/map.json").read_text())["roads"]
    original = next(r[2] for r in ways if r[0] == 293998394)
    terrain = Ground(True)
    north, offset = np.mgrid[596.:623.:1., -4.5:4.51:.125]
    points = []
    for line in (original, [original[0],*road]):
        x, y = np.asarray(line).T
        east = np.interp(north,y,x)+offset
        points.append(np.c_[east.ravel(), north.ravel(), terrain.height(east,north).ravel()])
    for k in FIT:
        if not k.startswith("caio_"):
            continue
        image = cv2.imread(rows[k]["file"])
        scores = []
        for line in points:
            uv = project(k,line,rows).reshape(*north.shape,2).astype("f")
            b,g,r = cv2.remap(image,uv-.5,None,cv2.INTER_LINEAR).astype("f").transpose(2,0,1)
            tone = (r-b)/np.maximum(9.,g)
            sides = np.median(tone[:,abs(offset[0])>=3.25],axis=1)
            centre = np.median(tone[:,abs(offset[0])<=.68],axis=1)
            scores.append(float(np.median(sides-centre)))
        yield k, scores


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lane", action="store_true")
    args = parser.parse_args()
    views = cameras()
    free, rms = survey(views)
    model, approach = game()
    ridges = np.stack([roof(r)[2:].mean(axis=0) for r in free])
    leave_one_out = np.stack([anchored(views,model,k) for k in FIT])
    report = dict(free_ridge_centres=ridges, free_eave_fit=free, free_radial_rms_3840=rms,
                  relative_east_minus_west=ridges[1]-ridges[0], west_site=anchored(views,model),
                  west_conditional_leave_one_out=[leave_one_out.min(axis=0),leave_one_out.max(axis=0)],
                  pixel_units="1920 width for flights, native for municipal",
                  eave_spacing=dict(check(views,model)))
    if args.lane:
        report["gravel_contrast_old_new"] = dict(lane(views,approach))
    print(json.dumps(report,default=lambda a: a.tolist(),indent=2))
