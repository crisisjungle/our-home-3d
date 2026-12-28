"""Biskupský dvůr, rear tower of Mostecká 47/16, IPR 77513.

Read 2023 municipal elevations and aerial RGB from ipr.py and the local
2017 (L29), 2016 (L20) and 2025 winter (V5) pictures. The winter picture
shows the coping joints and umbrella without the seasonal foliage. The
output contains dimensions and crown centres, no image or view transforms.
Use source paths relative to the external roofline directory.

V5: Skot, 28 December 2025, CC BY-SA 4.0, used for dimensions.
https://commons.wikimedia.org/wiki/File:Biskupsk%C3%BD_dv%C5%AFr_(Praha),_gotick%C3%A1_v%C4%9B%C5%BE_(pohled_z_Malostransk%C3%A9_mosteck%C3%A9_v%C4%9B%C5%BE%C4%9B)_02.jpg
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from projection import SIZE, SOURCE, cylindrical, solve
from registration import TIES, axes
from scipy.ndimage import gaussian_filter1d, label
from scipy.optimize import least_squares
from scipy.signal import find_peaks

from ipr import RES, STRIPS

DECK = np.array([[-372.85,-135.35],[-365.70,-136.75],[-366.70,-143.80],[-374.15,-142.]])
HALF20 = np.array([960,600])
SIZE20 = np.array([4839,3025])
EYE20 = np.array([-338.06775,35.25876,-96.13994])
FWD20 = np.array([-352.63818,34.80342,-109.83282])-EYE20
FWD20 /= np.linalg.norm(FWD20)
SIDE20 = np.cross(FWD20,[-.02473075,.99967015,-.00692756])
SIDE20 /= np.linalg.norm(SIDE20)
AXES20 = np.column_stack([SIDE20,np.cross(FWD20,SIDE20),FWD20])
# Left front, right front, right rear. Right rear is partly obscured.
MARK29 = np.array([[6821,2935],[7601,2997],[7864,2879]])
MARK20 = np.array([[2623,1843],[2918,1876],[3031,1832]])
OUT5 = np.array([[345.,625.5],[1349.5,696.],[1649.,552.],[744.,493.]])
IN5 = np.array([[1554.,572.],[783.7,521.]])
# Terrace coordinates in metres taken from the aerial crown massing.
# Next pair is the top in the April 2017 photograph. For the four
# distinct crowns still legible in 2016, keep their summer tops separate.
CROWNS = [
    ('dark',.86,.92,6936,2778,1787),
    ('lime',2.10,.92,7070,2803,1793),
    ('red',3.51,.92,7233,2846,None),
    ('ochre',4.50,1.04,7315,2822,None),
    ('weeping',6.28,1.18,7521,2795,1795),
    ('side',6.47,3.12,7621,2821,None),
    ('return',6.52,6.03,7782,2792,1798),
    ('back',3.51,6.39,7424,2788,None),
    ('back left',1.44,6.33,7260,2811,None),
    ('left',.94,4.52,7165,2813,None),
]


def xyz(points,y):
    return np.insert(np.asarray(points),1,y,axis=-1)


def project20(points):
    cam = (points-EYE20)@AXES20
    focal = HALF20[1]/np.tan(np.deg2rad(70.369313/2))
    return (cam[...,:2]/cam[...,2:]*focal+HALF20)*SIZE20/(2*HALF20)


def point(corners,span,u,v):
    a,b,c,d = corners
    t,s = u/span[0],v/span[1]
    return (1-s)*((1-t)*a+t*b)+s*((1-t)*d+t*c)


def survey(folder):
    origin = STRIPS[1][1][:2]
    # Work only with the strip around the tower, in city east/south axes.
    rect = (2650,208,3020,593)
    with Image.open(folder/'ipr.png') as f:
        rgb = np.array(f.crop(rect))
    with np.load(folder/'height.npz') as source:
        y = source['y'][rect[1]:rect[3],rect[0]:rect[2]]*.001
        assert np.all(source['v'][rect[1]:rect[3],rect[0]:rect[2]])
    def fit_edge(i):
        p = DECK[i]
        d = DECK[(i+1)%4]-p
        width = np.linalg.norm(d)
        d /= width
        n = np.array([d[1],-d[0]])
        u = np.arange(.425,width-.41,.047)
        v = np.arange(-.65,.91,.0085)
        coords = p+u[:,None,None]*d+v[None,:,None]*n
        uv = ((coords-origin)/RES-.5-rect[:2]).astype('f4')
        red,green,blue = cv2.remap(rgb,uv,None,cv2.INTER_LINEAR).astype(float).transpose(2,0,1)
        z = cv2.remap(y,uv,None,cv2.INTER_LINEAR)
        clay = (red>92)&(green-blue>6)&(red-green>19)&(z>26.22)&(z<26.57)
        rows = []
        for j,t in enumerate(u):
            ids,count = label(clay[j])
            for k in range(1,count+1):
                pix = np.flatnonzero(ids==k)
                lo,hi = v[pix[0]],v[pix[-1]]
                if .16<hi-lo<.79:
                    rows.append((t,lo,hi,np.median(z[j,pix])))
                    break
        samples = np.array(rows)
        assert len(samples)>80
        a,b = least_squares(lambda x:x[0]+x[1]*samples[:,0]-samples[:,1],
                            [np.median(samples[:,1]),0.],loss='soft_l1',f_scale=.03).x
        print('Coping',i,'accepted sections',len(rows),'height',round(np.median(samples[:,3]),3))
        return (p+a*n,d+b*n),samples
    lines,data = zip(*(fit_edge(i) for i in range(4)))
    corners = []
    for i,(p,d) in enumerate(lines):
        a,b = lines[i-1]
        s,_ = np.linalg.solve(np.column_stack([d,-b]),a-p)
        corners.append(p+s*d)
    corners = np.array(corners)
    sides = np.linalg.norm(np.roll(corners,-1,axis=0)-corners,axis=1)
    # White, high octagonal canopy in 2023. Its shaft is also visible
    # in 2017 and 2025, but the membrane was then folded down the pole.
    m = (y>27.6)&(rgb[:,:,0]>168)
    j,i = np.nonzero(m)
    centre = (np.median(np.c_[i,j],axis=0)+rect[:2]+.5)*RES+origin
    span = np.round(sides[:2],2)
    pole = least_squares(lambda q:point(corners,span,*q)-centre,[3.7,3.6]).x
    print('IPR corners',corners.round(3),'sides',sides.round(3))
    print('Open canopy',len(i),'high pixels, centre',centre.round(3),'peak',y[m].max())
    return corners,span,round(np.median(np.concatenate(data)[:,3]),2),pole,y[m].max()


def parasol(folder,corners,span,pole,opened):
    # The white canvas is only open in the July 2016 tower view and
    # the municipal summer survey. Exclude flowers and the southern roof.
    centre=point(corners,span,*pole)
    t=point(corners,span,pole[0]+1,pole[1])-centre
    t/=np.linalg.norm(t)
    j,i=np.mgrid[290:530,2700:2980]
    with np.load(folder/'height.npz') as source:
        heights=source['y'][j,i]*.001
        assert source['v'][j,i].all()
    with Image.open(folder/'ipr.png') as photo:
        rgb=np.asarray(photo)[j,i]
    local=(np.stack((i,j),-1)+.5)*RES+STRIPS[1][1][:2]-centre
    mask=(heights>27.055)&(rgb.min(2)>202)&(np.ptp(rgb,2)<44)&(np.linalg.norm(local,axis=-1)<2.2)
    xy=(local@np.stack((t,t[::-1]*[1,-1]),1))[mask]
    xy-=xy.mean(0)
    offsets=np.arange(8)*np.pi/4
    def width(angle):
        c=angle+offsets
        return np.quantile(np.max(xy@np.array([np.cos(c),np.sin(c)]),axis=1),.997)
    angle=min(np.arange(0,np.pi/4,.002),key=width)
    radius=width(angle)/np.cos(np.pi/8)
    boundary=xy@np.array([np.cos(angle+offsets),np.sin(angle+offsets)])
    edge=np.median(heights[mask][boundary.max(axis=1)>radius*.844])
    print('IPR summer canopy',int(mask.sum()),'points, outer radius, edge and centre',np.round([radius,edge,opened],3))
    assert 1.71<radius<1.86 and .41<opened-edge<.72
    return np.round([radius,angle+np.pi/8,edge,opened],3).tolist()


def seams(file):
    with Image.open(file) as im:
        assert im.size==(1920,2560)
        strip = np.asarray(im.crop((344,620,1353,710)))
    # Sample the front lip between its two outer corners. One maximum
    # per grout line, with a minimum separation of twelve pixels.
    i,j = np.meshgrid(np.arange(0,1007,.25),np.arange(-2.,9.,.25))
    uv = np.stack([i,5+i/1006*70+j],axis=-1).astype('f4')
    p = cv2.remap(strip,uv,None,cv2.INTER_LINEAR).astype(float)
    signal = p[11:-11].mean((0,2))
    detail = signal-gaussian_filter1d(signal,sigma=8.)
    peaks,_ = find_peaks(detail,distance=48,prominence=11.)
    assert np.median(np.diff(peaks))>65
    print('V5 coping edges',len(peaks),'median pitch',np.median(np.diff(peaks))*.25,'px')
    return len(peaks)-1


def winter(corners,span,top,pole):
    # Approximate rectilinear close-up, no change to any runtime camera.
    # Supplement the four corner ties with slopes of the three verticals.
    initial = np.array([-337.9,35.8,-93.75,-124.6,-12.,8600,-.1,0.,0.])
    sigma = np.array([1.4,1.2,3.,7.,4.,2000.,2.,340.,640.])
    def project(k,pts):
        v = (pts-k[:3])@axes(k).T
        return v[...,:2]/v[...,2:]*k[5]+[960,1280]+k[7:]
    def residual(k):
        tip = project(k,xyz(corners,top))
        base = project(k,xyz(corners[:3],top-4.))
        slope = (base[:,0]-tip[:3,0])/(base[:,1]-tip[:3,1])
        return np.r_[(tip-OUT5).ravel(),(k-initial)*2/sigma,(slope-[0.,-.009,-.010])*210]
    k = least_squares(residual,initial).x
    def mitres(d):
        p = [point(corners,span,u,span[1]-d[0]) for u in [span[0]-d[0],d[0]]]
        return (project(k,xyz(p,top-d[1]))-IN5).ravel()
    depth,drop = least_squares(mitres,[.55,.1]).x
    tip = point(corners,span,*pole)
    peak = least_squares(lambda z:project(k,xyz(tip,z[0]))[1]-327,[28.3]).x[0]
    print('V5 coping depth, fall, folded finial',np.round([depth,drop,peak],3))
    # A low slatted ledge behind the iron rail in the leafless close-up.
    # Fit the back edge against the measured inner wall, then intersect
    # the front edge in that horizontal plane. No stair or other hidden
    # equipment is inferred under the planting.
    back=span[1]-depth
    def ledge_end(s,t):
        return project(k,xyz(point(corners,span,s,t[0]),t[1]))
    support=[]
    for mark in [[940,634],[1024,640],[1160,650],[1230,655],[1320,659]]:
        support.append(least_squares(lambda z,mark=mark:ledge_end(z[0],[back,z[1]])-mark,[3.,25.51]).x)
    level=np.median(support,axis=0)[1]
    front=[]
    for mark in [[1039,654],[1156,663],[1220,668],[1312,674]]:
        front.append(least_squares(lambda z,mark=mark:ledge_end(z[0],[z[1],level])-mark,[4.,6.05]).x)
    shelf=np.round([np.median(front,axis=0)[1],level],2)
    print('V5 ledge front and level',shelf,'back',np.round(support,2),'front',np.round(front,2))
    return depth,drop,peak,shelf


def fit(folder):
    q,_ = solve(TIES,axes)
    def project29(pts):
        return cylindrical(q,pts,axes)*SOURCE/SIZE
    corners,span,top,pole,opened = survey(folder)
    tiles = seams(folder/'tower/v5.jpg')
    depth,drop,peak,shelf = winter(corners,span,top,pole)
    # Compare the local offsets, never translate the surveyed structure.
    bias = {}
    for key,project,marks in [(29,project29,MARK29),(20,project20,MARK20)]:
        anchors = xyz(corners[:3],top)
        prev = project(xyz(DECK[:3],25.23))-marks
        now = project(anchors)-marks
        bias[key] = -now.mean(0)
        print('V',key,'old vs measured coping RMS px',np.round(
            [np.sqrt(np.mean(np.sum(x*x,axis=1))) for x in [prev,now]],2))
        print('Raw offsets measured minus photo',now.round(1))
        with Image.open(folder/f'tower/l{key}.jpg') as image:
            assert image.size==tuple(SOURCE if key==29 else SIZE20)
    def pole29(y):
        return project29(xyz(point(corners,span,*pole),y[0]))[1]+bias[29][1]-2701
    closed = least_squares(pole29,[28.3]).x[0]
    print('Closed pole in 2017',round(closed,3),'vs winter',round(peak,3))
    print('Open pole in 2016, residual from summer 2023 canopy',
          (project20(xyz(point(corners,span,*pole),opened))+bias[20]-[2827,1775]).round(2))
    plants = []
    checks = []
    for name,u,v,x,y,held in CROWNS:
        def residual(z,u=u,v=v,x=x,y=y):
            p = xyz(point(corners,span,z[0],z[1]),z[2])
            pixel = project29(p)+bias[29]
            return [(z[0]-u)/.13,(z[1]-v)/.11,(pixel[0]-x)/8,(pixel[1]-y)/5]
        plant = least_squares(residual,[u,v,27.1]).x
        plants.append(plant.round(3).tolist())
        if held is not None:
            p = xyz(point(corners,span,*plant[:2]),plant[2])
            delta = project20(p)[1]+bias[20][1]-held
            checks.append(delta)
            print('Summer crown height residual after corner registration',name,round(delta,2))
    print('Summer crown vertical RMS px',round(float(np.mean(np.square(checks))**.5),2))
    assert tiles==52 and abs(top-26.42)<.04 and abs(closed-peak)<.15
    assert .54<depth<.62 and .09<drop<.13
    assert .53<span[1]-depth-shelf[0]<.75 and 25.40<shelf[1]<25.58
    assert np.mean(np.square(checks))**.5<3
    return {'span': span.tolist(),'top': top,'depth': round(depth,3),'drop': round(drop,3),
                'canvas': parasol(folder,corners,span,pole,opened),
                'tiles': tiles,'ledge': shelf.tolist(),'umbrella': [*pole.round(3),round(closed,3)],'plants': plants}


if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path,help='external roofline directory with 2023 IPR elevation and RGB')
    p.add_argument('--out',type=Path,help='derived corner.json')
    args = p.parse_args()
    result = fit(args.folder)
    if args.out:
        args.out.write_text(json.dumps(result,separators=(',',':'))+'\n')
