"""Register the two stone fields beneath the Milan bishops' list.

Work entirely offline. Supply the local copy of Marco Bonavoglia's rn6
to --photo to reproject the original stone in the visible area only.
All measurements are at the fixed 880 x 1391 photographic comparison.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.optimize import least_squares

from build import DEST, SRC, floor_to_photo, matrices, smooth, edge_match

SOURCE = json.loads((SRC/'aisles/west.json').read_text())['sources']['rn6']
POSE = dict(frame=[880, 1391], fov=52.06803973109814,
            eye=[25.6, 1.602, 23.878], target=[25.6, 1.6761353711914584, 24.878],
            shift=[0., -.0008339324227175648])
H = floor_to_photo(POSE)

# (u,v) in the old Zairon square module, (x,y) measured in rn6.
# The final corner continues into the next tile. No A/B shot or
# photometric objective enters the fit.
CORNERS = np.float64([
    [541,735,225,1328], [541,1174,645,1327],
    [541,705,198,1327], [541,1204,672,1327],
    [541,575,72,1327], [541,1331,803,1326]])
# Reserved. The two light discs and three central flower boundaries
# were not used to determine the joint, scale or placement.
DISCS = np.float64([[497,777,264.62,1342.28],[499,1132,601.63,1342.05]])
LOBES = np.float64([[526,954,437.5,1333.],[505,954,437.5,1341.],[481,954,435.2,1348.]])
# Centres of the separate red band at a common image ordinate.
BAND = np.float64([[145,1294],[440,1294],[733,1294]])
OLD = np.float64([25.6,27.6,1.8])


def project(pts, matrix=H):
    return cv.perspectiveTransform(np.float64([pts]), matrix)[0]


def error(params, marks):
    x,z,pitch = params
    # At this location image right is west (-X) and the wall is +Z.
    u,v = marks[:,:2].T
    points = np.c_[x-(v-960)*pitch/640, z+(u-320)*pitch/640]
    return project(points)-marks[:,2:]


def fit():
    def residual(q):
        # Prior at the previous unit cell. Six corners at one depth
        # cannot determine two independent scales. Keep squares square.
        return np.r_[error(q,CORNERS).ravel()/2.3,(q-OLD)/[.057,.158,.015]]
    q = least_squares(residual,OLD).x
    for marks in [CORNERS, DISCS, LOBES]:
        rms = lambda p: float(np.sqrt(np.mean(np.sum(error(p,marks)**2,axis=1))))
        print(len(marks),'points, RMS at 880 px',round(rms(OLD),3),'->',round(rms(q),3))
        assert rms(q) < .4*rms(OLD)
    x,z,pitch = q
    # The width of the strip is four thirds of a small repeat (existing
    # inlay.js model). Read the repeat at the wall independently.
    row = project(BAND,np.linalg.inv(H))[:,0]
    centre,small = row.mean(), (row[0]-row[-1])*.5
    joint = z+221*pitch/640
    print('Joint (metres)',28.2,'->',round(joint,6))
    return np.round([x,z,pitch,joint,centre,small],8)


def parameters():
    x,z,pitch,joint,centre,small = fit()
    b = dict(**POSE, origin=[x,z], basis=[[-pitch,0.],[0.,pitch]],
             rect=[16,16,1120,208], chart=[1.282,.469,.051,.59])
    plane,local = matrices(b)
    output = dict(origin=[x,z],step=pitch,joint=joint,ctr=centre,repeat=small,
                  rect=b['rect'],size=[1152,240],uv=(local@np.linalg.inv(plane)).round(11).tolist())
    return b,output

def visible(uv,b):
    plane,local = matrices(b)
    pts = cv.perspectiveTransform(uv,np.linalg.inv(local))
    u,v = cv.perspectiveTransform(pts,H@plane).transpose(2,0,1)
    # Start below all stone plinths including their shadow and crop the
    # photograph before its outer pixels. No column enters the texels.
    good = (u>2.) & (u<878.) & (v>1288.8) & (v<1389.)
    return u,v,good,pts


def previous(pts,output):
    # Existing photographed stone, only to line up the outer feather.
    q,p = pts.transpose(2,0,1)
    x,z = output['origin']
    step = output['step']
    X = x-step*q
    Z = z+step*p
    joint,small = output['joint'],output['repeat']
    def sample(name,U,V):
        old = cv.imread(str(DEST.parent/(name+'.webp')))
        return cv.remap(old,(U*old.shape[1]-.5).astype('f'),((1-V)*old.shape[0]-.5).astype('f'),
                        cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP)
    tiles = sample('intarsia',.25+.5*p,.25-.5*q)
    band = sample('carpet',(Z-joint)*.75/small,.25+(X-output['ctr'])/(2*small))
    return np.where((Z>joint)[...,None],band,tiles)


def texels(b):
    _,_,w,h = b['rect']
    y,x = np.indices((h,w),dtype=np.float32)
    return np.stack(((x+.5)/w,(y+.5)/h),axis=-1)


def extract(photo,b,output):
    assert hashlib.sha256(photo.read_bytes()).hexdigest()==SOURCE['sha256']
    src = cv.imread(str(photo))
    assert src.shape[:2]==(1752,1108)
    src = cv.bilateralFilter(src,7,16,2.1)
    u,v,good,pts = visible(texels(b),b)
    dist = cv.distanceTransform(good.astype('u1'),cv.DIST_L2,5)
    # Keep a 16-texel neutral margin, with edge colour extension for
    # oblique anisotropic reads. Blend the two textures in the plane.
    alpha = smooth((dist-2.)/13.)
    depth = 1-smooth((dist-2.)/18.)
    patch = cv.remap(src,u*(1108/880)-.5,v*(1752/1391)-.5,cv.INTER_LANCZOS4)
    # Common diffuse white on the exposed stone. The measured fall-off
    # at the wall is applied by the vertex field to all the stone.
    reflectance = np.float32([183,212,222])/np.float32([90,110,120])
    patch = np.clip(patch*reflectance,0,255).astype('u1')
    patch = cv.addWeighted(patch,1.27,cv.GaussianBlur(patch,(0,0),1.06),-.27,0)
    patch,alpha = edge_match(patch,previous(pts,output),alpha,depth)
    invalid = (alpha<.001).astype('u1')
    _,labels = cv.distanceTransformWithLabels(invalid,cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    colours = patch[invalid==0][labels-1]
    data = np.dstack((colours,np.clip(np.rint(1.+254*alpha),1,255).astype('u1')))
    return cv.copyMakeBorder(data,16,16,16,16,cv.BORDER_REPLICATE)


def assets(dest,photo):
    b,data = parameters()
    if photo:
        dest.mkdir(parents=True,exist_ok=True)
        image = extract(photo,b,data)
        assert cv.imwrite(str(dest/'vescovi.webp'),image,[cv.IMWRITE_WEBP_QUALITY,94])
        (dest/'vescovi.json').write_text(json.dumps(data,indent=2)+'\n')
    assert data==json.loads((dest/'vescovi.json').read_text())
    image = cv.imread(str(dest/'vescovi.webp'),cv.IMREAD_UNCHANGED)
    assert image.shape==(240,1152,4)
    a = image[16:-16,16:-16,3]
    u,v,good,_ = visible(texels(b),b)
    occupied = a>1
    print('Mapped',int(occupied.sum()),'opaque',int((a==255).sum()))
    assert not np.any(occupied & ~good)
    assert (a==255).sum()>120000
    assert np.sum((a==255)&(v<1326))>34000
    assert image[:,:,3].sum()-a.sum()==image.shape[0]*image.shape[1]-a.size



def readback(path):
    a = cv.imread(str(path),cv.IMREAD_GRAYSCALE)
    assert a is not None and a.shape == (1391,880)
    soft = cv.GaussianBlur(a,(5,5),.78)
    # Exposure-normalised threshold, applied identically to the three
    # frames. Select white discs by size and position, not by colour.
    threshold = .62*np.percentile(soft[1331:1390,40:840],90)
    bw = (soft[1318:,:]>threshold).astype('u1')
    _,_,bounds,centres = cv.connectedComponentsWithStats(bw)
    circles = sorted((u+[.5,1318.5]).tolist() for b,u in zip(bounds,centres)
                     if 14<=b[1]<47 and 28<=b[2]<56 and 10<b[3]<23
                     and 390<=b[4]<710 and 160<b[0]<680)
    assert len(circles)==2, (path,circles)
    # The pale strip is followed by a black edge. Avoid the unrelated
    # black outlines on either side of the upper quatrefoil.
    strip = np.median(soft[1316:1351,245:646],axis=1)
    gradient = strip[:-1].astype(float)-strip[1:]
    i = int(gradient.argmax())
    assert 2<=i<len(gradient)-2 and gradient[i]>12., path
    support = np.arange(i-2,i+3)
    edge = 1317+np.average(support,weights=np.maximum(0.,gradient[support]))
    return a,np.float64(circles),round(float(edge),3)


def compare(old,new):
    ref,points,edge = readback(DEST.parents[1]/'photographs/milan/south3.webp')
    cuts = [np.s_[1288:1390,40:840],np.s_[1288:1316,40:840],
            np.s_[1318:1330,40:840],np.s_[1331:1390,40:840]]
    def result(path):
        image,centres,row = readback(path/'south3.jpg')
        rms = float(np.sqrt(np.mean(np.sum((points-centres)**2,axis=1))))
        maes = [float(np.mean(np.abs(image[s].astype(float)-ref[s]))) for s in cuts]
        c = np.corrcoef(image[cuts[0]].ravel(),ref[cuts[0]].ravel())[0,1]
        print(path.name,'edge',edge,row,'disc RMS',round(rms,3),
              'MAE all, band, joint, square',np.round(maes,2),'correlation',round(c,4))
        return np.r_[abs(row-edge),rms,maes,1-c]
    if old:
        assert np.all(result(new)<result(old))
    else:
        assert np.all(result(new)<[2.,1.,12.,13.,10.,13.,.15])


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--photo',type=Path)
    parser.add_argument('--dest',type=Path,default=DEST)
    parser.add_argument('--before',type=Path)
    parser.add_argument('--after',type=Path)
    args = parser.parse_args()
    assets(args.dest,args.photo)
    if args.after:
        compare(args.before,args.after)
