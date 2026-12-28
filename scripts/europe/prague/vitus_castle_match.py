"""Register two sides of the passage and the church east of St Vitus.

Control point coordinates are in the same metric frame as the IPR model,
including heights. Pixel coordinates in the camera data refer to the
specified uncropped dimensions, after EXIF orientation.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from vitus_west_art import HERE
from vitus_west_match import project,rotation

MEDIA=json.loads((HERE/'vitus_castle_media.json').read_text())
BASE=Path('vri/monastic')
def axis(a,b):
    a,b=np.array(a),np.array(b)
    direction=(b-a)/np.linalg.norm(b-a)
    up=np.array([-direction[1],direction[0]])
    def at(u,y,d=0.):
        x,z=a+direction*u+up*d
        return np.array([x,y,z])
    return at

span=axis([-738.75,-467.7],[-743.60,-478.7])
def bridge_east(p):
    pier,thickness,offset,spacing,sill,head,ledge,arch,cap=p
    points={}
    def mark(key,x,y,u,v,d=0.):points[key]=(span(x,y,d),[u,v])
    for i,(x,y,h)in enumerate([[731,543,715],[952,538,712],[1175,534,708],[1403,528,703]]):
        mark('w'+str(i)+'head',offset+spacing*i,head,x,y,.042)
        mark('w'+str(i)+'sill',offset+spacing*i,sill,x,h,.042)
    for j in [-1,1]:
        mark('spring'+str(j),pier+j*thickness,ledge,1150+j*53,982)
        mark('foot'+str(j),pier+j*thickness,72.354,1150+j*53,1246)
    mark('pier',pier,cap,1150,771)
    for j in range(3):
        mark('eave'+str(j),offset+spacing*j,82.519,[730,952,1177][j],[493,485,478][j],.097)
    mark('left',pier-thickness-2.863,arch,878,849)
    mark('right',pier+thickness+2.724,arch,1420,844)
    return points

# Common stations of the photographed window sills, arch spring and
# impost. IPR elevations were sampled at 35 mm per pixel here.
SPAN_GEOMETRY=[6.1807,.7161,.5555,2.9785,79.498,81.823,75.8624,77.6652,78.672]
# C0 EXIF: Olympus SP-510UZ at 10.9 mm. The lens runs from 6.3 to
# 63 mm, equivalent to 38–380 mm on 35 mm (Olympus, 2006):
# https://www.olympus.co.jp/jp/news/2006b/nr060823sp510uzspj.html
# The bridge facade itself is almost coplanar. Fix the ambiguity between
# distance and focal length with I3S slices of the foreground palace,
# 70087. In this frame two corner windows and a street plaque are
# visible, not the far entrance on the wall immediately beside the bridge.
corner=axis([-708.65,-488.45],[-714.85,-486.35])
def nearwall(t,y,d=.0):return corner(t,y,.042-.086*t+d)
def eastern_marks(p):
    points=bridge_east(SPAN_GEOMETRY)
    points['corner']=nearwall(6.374,p[0]),[496,1404]
    points['upper']=nearwall(6.374,78.33),[510,213]
    points['eastIron']=nearwall(4.372,74.41),[366,937]
    points['westIron']=nearwall(.864,74.41),[24,877]
    return points
C_INIT=[*span(3.19,73.113,48.78),-.620,.093,0.,3645.,863.]
C_SIG=[7.,.174,6.2,.14,.048,.009,112.,133.]

def solve(size,initial,sigma,measure,p=(),k=(),tolerance=4.):
    prior=np.r_[initial,p]
    def error(v):
        data=measure(v[8:])
        points,target=map(np.array,zip(*data.values()))
        return project(v[:8],size,points)-target
    def objective(v):
        return np.r_[error(v).ravel()/tolerance,(v-prior)/np.r_[sigma,k]]
    result=least_squares(objective,prior,loss='soft_l1',f_scale=1.67).x
    residual=error(result)
    return result[:8],result[8:],np.mean(np.sum(residual**2,axis=1))**.5,residual

def c0():
    return solve((1920,1440),C_INIT,C_SIG,eastern_marks,[71.93],[.14],2.5)

def record(key,q,size,n,rms):
    mat=rotation(q)
    vec=lambda a:np.round(a,8).tolist()
    return dict(w=size[0],h=size[1],n=n,rms=round(rms,2),eye=vec(q[:3]),
      target=vec(q[:3]+mat[2]*12.),up=vec(-mat[1]),shift=round(1-2*q[7]/size[1],8),
      fov=round(np.degrees(2*np.arctan(.5*size[1]/q[6])),8),
      photo={k:MEDIA[key][k]for k in ('file','source','author','license')})


PALACE_A=np.array([-750.15,-461.8])
PALACE_B=np.array([-737.95,-438.8])
PALACE_LEN=np.linalg.norm(PALACE_B-PALACE_A)
palace=axis(PALACE_A,PALACE_B)
def bridge_west(p):
    out={}
    def mark(k,pt,pixel):out[k]=(pt,pixel)
    def side(u,h):return span(u,h,-4.375+.009324*(u+.256))
    for i,(x,u)in enumerate(zip([110,161,211],[7.82,4.83,1.84])):
        mark('sill'+str(i),side(u,79.498),[x,726])
        mark('head'+str(i),side(u,81.823),[x,687])
    mark('impost',side(6.181,75.862),[138,786])
    mark('crown',side(2.601,77.665),[200,755])
    mark('base',side(6.181,72.331),[138,841])
    mark('gutter',side(5.18,82.519),[155,678])
    mark('crest',span(5.8,84.47,-2.159),[155,647])
    mark('left',palace(.309,89.74,-.744),[219,538])
    mark('right',palace(26.367,89.74,-.744),[690,548])
    mark('baseL',palace(.309,72.49,-.744),[219,842])
    mark('baseR',palace(26.367,72.4,-.744),[695,848])
    mark('end',[-744.4,90.08,-433.3],[721,530])
    mark('end2',[-740.45,90.08,-428.7],[826,536])
    mark('roofL',[-740.95,97.21,-460.4],[336,443])
    mark('roofR',[-731.35,97.3,-442.45],[694,454])
    from vitus_exterior_match import world,pavement
    x,z=-14.+.028,.105
    mark('railTop',world(pavement([x+2.523,z],73.034)),[110,858])
    mark('railFoot',world(pavement([x+2.523,z],72.112)),[110,895])
    mark('poolCorner',world(pavement([x+1.492,z+1.492],72.187)),[62,895])
    return out
# Elevation openings from the municipal I3S mesh, 35 mm per pixel.
# Separate the slight skew of the long presidential wing from the
# cross-wing adjoining St Vitus. WING_X grows towards the foreground.
wing=axis([-740.45,-428.70],[-773.05,-391.95])
WING_X=[1.27,4.56,7.86,11.15,14.48,17.8,21.11,24.44,27.57,30.88,34.24,37.63,41.034,44.44,47.73]
def court_west(p):
    out=bridge_west([])
    a=[837,864,889,918,948,981,1016,1054,1095,1140,1190,1244,1302,1366,1437]
    h=[620,614,609,603,597,591,581,572,564,552,541,527,514,499,482]
    t=[699,695,692,688,684,679,675,669,663,656,650,643,637,625,616]
    for i,(x,u,y,r)in enumerate(zip(a,WING_X,h,t)):
        out['upper'+str(i)]=wing(u,84.776,-.877+.0102*u),[x,y]
        out['primary'+str(i)]=wing(u,80.597,-.877+.0102*u),[x,r]
    for i,(x,u,y)in enumerate(zip([273,369,440,518,593,658],[3.534,8.777,12.67,17.012,21.247,24.96],[704,706,706,707,708,708])):
        out['end'+str(i)+'w']=palace(u,80.597,-.743),[x,y]
    return out
def c13():
 return solve((1920,1228),[-827.1,74.,-385.9,2.78,.03,.017,1820,790],[7.,.28,6.,.166,.104,.023,221.,161.],court_west,tolerance=3.)
# 2023 I3S: both cross tips, 2 × 2 three-light belfry openings,
# masonry shoulders, the two distinct metal lanterns and the Romanesque
# west front. The (a,b,c) controls below are pixels and depths on
# georgeW, the 35 mm rectified elevation from vitus_castle_ipr.py.
def western(p):
    out={}
    def at(k,q,pixel):out[k]=(q,pixel)
    for tag,t,q,r,xy,l,rght,high,low in [
      ('eve',[-633.007,111.478,-538.03],[-636.5,-539.2],[-634.5,-534.35],
       [738,51],[663,416],[803,415],[749,464,520],[749,557,612]),
      ('ada',[-625.55,111.505,-519.986],[-629.7,-521.5],[-627.4,-515.45],
       [1279,45],[1207,405],[1379,405],[1291,456,510],[1291,548,605]),
    ]:
        at(tag+'tip',t,xy)
        f=axis(q,r); w=np.linalg.norm(np.array(r)-q)
        at(tag+'L',f(0,97.827),l)
        at(tag+'R',f(w,97.827),rght)
        for i,((x,y,h),y0,y1)in enumerate(zip([high,low],[96.027,92.656],[93.91,90.686])):
            at(tag+'A'+str(i),f(w*.5,y0),[x,y])
            at(tag+'B'+str(i),f(w*.5,y1),[x,h])
    at('chapel',[-652.758,86.037,-508.654],[1430,597])
    at('bishop',[-658.211,94.36,-517.65],[1003,240])
    f=axis([-663.9,-525.],[-655.65,-502.75])
    for k,a,b,c,x,y in [
      ('crest',249,258,.684,1004,395),
      ('cLintel',249,350,.62,1003,540),
      ('cUpper',249,470,.48,1004,717),
      ('cL',117,470,.492,806,718),('cR',389,470,.38,1211,717),
      ('cUpperL',165,393,.18,871,608),('cUpperR',340,393,.13,1135,605),
      ('cUpperLB',165,449,.32,871,680),('cUpperRB',340,449,.37,1135,676),
      ('sWindow',79,557,.405,744,847),('sPane',79,600,.393,744,919),
      ('cArch',253,617,.213,1003,934),
      ('cPedestal',253,627,.32,1003,951),('cTop',253,694,.223,1003,1050),
      ('chapelArch',560,675,.737,1470,1021),
      ('chapelL',488,561,.61,1360,844),('chapelR',656,561,.16,1609,844),
    ]:at(k,f(a*.035,99-b*.035,c),[x,y])
    return out
def w3():
  return solve((1920,1260),[-715.46,73.347,-494.02,2.765,.027,0.,2460.,1085.],[4.5,.316,4.51,.119,.162,.027,371.,180.],western,tolerance=4.)


def export():
    output={}
    for key,fn,size in [('c0',c0,(1920,1440)),('c13',c13,(1920,1228)),('w3',w3,(1920,1260))]:
        q,p,rms,err=fn()
        print(key,q.round(5),p.round(4),rms)
        output[key]=record(key,q,size,len(err),rms)
    (HERE/'vitusCastle.json').write_text(json.dumps(output,indent=2,ensure_ascii=False)+'\n')


if __name__=='__main__':
    export()
