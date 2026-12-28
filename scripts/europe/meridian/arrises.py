"""Cross-check two pairs of plaques against Due passi, December 2006.

Inputs are measured points, not the source photos. Distances on the floor
come from the size of the existing tablet. They are not a new tape survey.
"""
import json
from pathlib import Path

import cv2 as cv
import numpy as np

web = Path(__file__).resolve().parents[3] / 'web/europe/inside/meridian'
data = json.loads((web/'measurements.json').read_text())
r,w,h = data['tablet']
slabs = np.float64([[-h,-w-r],[0,-w-r],[0,-r],[-h,-r],
                    [0,r],[h,r],[h,r+w],[0,r+w]])
# Coordinates in the west-facing drawing, south to the right and west down.
# Columns of each tie are photo x/y at zoom, then corresponding atlas x/y
# on a 1024 square. None = this straight joint constrains a single axis.
# Do not use the edge of the brass to fit the projective transformation.
groups = {
    'libra': dict(
        file='interno-meridiana--7.jpg', size=(200,150), zoom=4, centre=4.8,
        corners=[[178,165],[378,177],[368,303],[159,295],[362,321],[579,329],[578,476],[353,465]],
        metal=[[1,294],[371,313],[797,335]],
        fit=[[78,45,398,623],[529,19,591,592],[454,25,558,604],[188,164,456,683],
             [43,577,430,None],[156,460,456,None]],
        # Inner turn of the fillet, round head of the shell, edge of the arc.
        check=[[456,94,564,641],[437,157,None,666],[605,124,613,None]],
        # This reidentified notch is not independent. Keep it out of the fit AND score.
        notch=[658,575,640,821]),
    'sagittarius': dict(
        file='interno-meridiana-4.jpg',size=(429,322),zoom=1.9,centre=-24,
        corners=[[245,231],[416,232],[413,317],[256,315],[412,329],[568,330],[561,398],[412,397]],
        metal=[[1,314],[411,321],[811,325]],
        fit=[[294,448,117,911],[593,135,256,702],[232,481,81,946],
             [182,86,81,None],[547,457,255,913]],
        # South white disc, crest of the red shell, centre of four-petal inlay.
        check=[[787,452,396,913],[548,515,255,966],[132,554,0,1024]])
}


def transform(matrix, points):
    q = np.c_[points,np.ones(len(points))] @ matrix.T
    return q[:,:2] / q[:,2:]


def homography(group):
    obs = np.float64(group['corners'])/group['zoom']
    return cv.findHomography(slabs,obs,method=0)[0]


def rmse(d):
    return np.mean(np.sum(d**2,axis=1))**.5


def solve(key, group):
    D = next(item[0] for item in data['markers'] if item[1]==key)
    z = data['origin'][1]-D
    s = np.float64(data['stations'])
    x = data['origin'][0]+D*np.tan(np.radians(data['bearingArcsec']/3600))-np.interp(D,s[:,0],s[:,1])*.001
    phase = .25 if z>0 else .75
    old = np.array([(phase+(z-group['centre'])/3.6)%1,.75-(x-6.4)/3.6])
    H = homography(group)
    inv = np.linalg.inv(H)
    raw = np.float64(group['corners'])/group['zoom']
    corners = rmse(transform(H,slabs)-raw)
    line = np.float64(group['metal'])/group['zoom']
    brass = transform(inv,line)
    brass[:,1] = 0
    print(group['file'], '8 corners RMS %.3f px, 3 withheld brass centres RMS %.3f px' %
          (corners, rmse(transform(H,brass)-line)))
    n = len(group['fit'])
    marks = np.float64(group['fit']+group['check'])
    pos = transform(inv,marks[:,:2]/group['zoom'])
    uv = marks[:,2:]/1024
    repeat,centre = [],[]
    for j in (0,1):
        keep = np.isfinite(uv[:n,j])
        up,metres = uv[:n,j][keep],pos[:n,j][keep]
        # Only a very shallow strip of the outer field survives in --7.
        # Use a square tile, rather than extrapolating skew from that edge.
        scale = repeat[0] if key=='libra' and j==1 else np.polyfit(up,metres,1)[0]
        repeat.append(scale)
        centre.append(np.mean(up-metres/scale))
    print('fit [D, U, V, repeatZ, repeatX]', np.round([D,centre[0],1-centre[1],*repeat],8))
    for state,delta in [('old',3.6*(uv-old)-pos),('new',repeat*(uv-centre)-pos)]:
        diff = 1000*delta[n:][np.isfinite(delta[n:])]
        print(state, len(diff),'held coordinates RMS %.1f mm, maximum %.1f mm' %
              (np.mean(diff**2)**.5,np.max(abs(diff))))
    if key=='libra':
        joint = transform(inv,np.float64([[131,54],[131,61],[130,69],[130,74]]))
        print('east stone seam, south of the Aries corner (m)',np.round(joint[:,0],5))
    return [D,centre[0],1-centre[1],*repeat]


if __name__=='__main__':
    for name,frame in groups.items():
        solution = solve(name,frame)
        if 'inlayFields' in data:
            assert np.max(abs(np.array(solution)-data['inlayFields'][name])) < 1e-6
