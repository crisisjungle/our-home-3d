"""Grömlingovský palác, 76697. Photographic attic and cornice panels.

E/N oblique views are sampled on the two measured IPR front planes.
Tiny carved profiles are taken from G0 at the original sheet density.
Input files and licences are registered in media.json.
"""
import json
import numpy as np,cv2
from pathlib import Path
import argparse
from elevations import HERE, WEB, load, photo
pose=next(item for item in json.loads((HERE.parent/'cupola/views.json').read_text()) if item['key']=='crown16')
def unit(a):return a/np.linalg.norm(a)
e=np.array(pose['eye'])
f=unit(np.array(pose['target'])-e);i=unit(np.cross(f,pose['up']));j=-np.cross(i,f)
w,h=pose['frame'];t=.5*h/np.tan(np.deg2rad(pose['fov']*.5))
offset=[w*(1-pose['hShift'])/2,h*(1-pose['shift'])/2]
scale=np.array([3840/w,2538/h])
P=np.array([[-531.37607,-145.66924],[-519.23344,-167.35587],[-539.296,-178.948]])
def axes(k):
 n=k=='N';a,c=P[int(n):int(n)+2]
 v=unit(c-a);N=np.array([-v[1],v[0]])
 return a,v,N
def local(k,U,V,D=0):
 a,v,N=axes(k)
 p=a+(np.asarray(U)[...,None]-22.55)*v/45.1+np.asarray(D)[...,None]*N
 return np.stack(np.broadcast_arrays(p[...,0],29.-np.asarray(V)/45.1,p[...,1]),axis=-1)
def project(p):
 q=(p-e)@np.stack([i,j,f]).T
 return (q[...,:2]*t/q[...,2,None]+offset)*scale
def source(k,U,V,D=0):return project(local(k,U,V,D))
def unproject(k,coords,d):
 a,v,N=axes(k)
 ray=(np.asarray(coords)/scale-offset)@np.stack([i,j])/t+f
 distance=(d-(e[[0,2]]-a)@N)/(ray[...,[0,2]]@N)
 q=ray*distance[...,None]+e
 return np.stack([(q[...,[0,2]]-a)@v*45.1+22.55,(29.-q[...,1])*45.1],axis=-1)
def rectify(im,k,U,V,W,H,S,d):
 x,y=np.meshgrid(U+np.arange(round(W*S))/S,V+np.arange(round(H*S))/S)
 uv=source(k,x,y,d).astype('f4')
 return cv2.remap(im,uv,None,cv2.INTER_LANCZOS4)

def shape(im,k,xy,limits):
    # Calibration knots along the six sides of the attic lights. Apply a
    # continuous piecewise-affine warp, including the cornice and plinth.
    sy=1.44
    x,y=np.meshgrid(np.arange(1680)/sy,np.arange(360)/sy+74)
    xx=np.interp(x,xy[0],xy[1])
    y0,y1,top,base=limits
    high=np.interp(x,xy[0],top)
    low=np.interp(x,xy[0],base)
    yy=np.where(y<y0,y+high-y0,np.where(y>y1,y+low-y1,high+(y-y0)/(y1-y0)*(low-high)))
    uv=source(k,xx,yy,-.07 if k=='E' else .021).astype('f4')
    out=cv2.remap(im,uv,None,cv2.INTER_LANCZOS4)
    # The overhead conductor crosses the first E light and two N lights.
    # Fill the wire from either edge in this frame. No extra line is added.
    delta=.593*x-107.3 if k=='E' else np.interp(x,[0,284,510,706,850,1150],[291,224,172,125,84,8])
    target=(abs(y-74-delta)<(2.37 if k=='E' else 3.15))
    if target.any():out=cv2.inpaint(out,target.astype('u1'),2.6,cv2.INPAINT_TELEA)
    return out

def make(folder):
    im=load(folder,'g16')
    front=photo(folder,'E')[:265,400:1630]
    ekey=[0,272,330,445,544,656,747,863,921,1166]
    nkey=[0,258,310,428,510,623,696,804,856,1166]
    east=shape(im,'E',(ekey,[0,274,335,444,543,654,747,862,912,1160]),
      (181,228,[186,186,186,186,185,184,184,183,183,183],[233,233,233,233,231,231,230,229,229,229]))
    north=shape(im,'N',(nkey,[0,247,296,408,494,605,675,781,846,1150]),
      (164,209,[182,182,182,177,175,173,171,168,167,164],[225,225,225,223,219,216,214,211,210,203]))
    # Separate the varying radial profiles. Keep the full photographic
    # folds, with highlights recovered from the shaded front view.
    regions={'east':east,'north':north}
    controls=[
      (622,492,107,[0,2,3,3,2,1,0,-2,-1,0,0,-1,-1,-1]),
      (925,370,119,[-2,-2,-2,-2,-3,-3,-3,-4,-5,-5,-5,-5,-5,-5]),
      (1272,227,124,[-3,-2,1,0,-1,-2,-4,-4,-4,-5,-5,-5,-6,-6]),
      (1635,83,132,[-1,0,0,0,0,0,-1,-1,-1,-1,-1,-1,0,0])]
    levels=[0,.049,.117,.226,.294,.381,.475,.529,.618,.689,.793,.874,.927,1]
    widths=[.033,.088,.104,.081,.157,.208,.227,.193,.122,.109,.148,.137,.082,.048]
    def turn(x,y,h,center,levels,widths):
        f,u=np.meshgrid(np.linspace(.018,.987,136),np.linspace(-1,1,92),indexing='ij')
        xx=x+np.interp(f,levels,center)+h*u*np.interp(f,levels,widths)
        patch=cv2.remap(im,np.dstack([xx,y+h*f]).astype('f4'),None,cv2.INTER_CUBIC)
        return bronze(patch)
    def bronze(patch):
        # Keep relief detail in the shadow. Reject white sky at edges.
        values=cv2.cvtColor(patch,cv2.COLOR_BGR2GRAY).astype('f4')
        values=np.minimum(values,71)
        low=cv2.GaussianBlur(values,(0,0),2.2)
        L=1.49*values+.55*(values-low)+6
        return np.clip(L[...,None]*[1.064,1.012,.963],13,120).astype('u1')
    for n,source in enumerate(controls):
        regions[f'urn{n}']=turn(*source,levels,widths)
    # The group roughly follows three concave stone pedestals. Coordinates
    # in this cut retain the old G0 sheet registration for the sculptor.
    regions['figures']=bronze(front[:165,200:1090])
    regions['pot']=turn(2843,326,57,[-1,-2,-1,0,3,4],[0,.115,.24,.51,.79,1],
                        [.052,.119,.22,.33,.364,.178])
    regions['carve']=im[462:533,1598:1628]
    regions['slate']=im[277:315,2526:2555]
    regions['pier']=im[485:505,2088:2145]
    regions['chalk']=im[158:225,2754:2776]
    # Photograph of the small hipped dormer. Use exact texels from the
    # pitched faces instead of stretching a single ridge tile over both.
    regions['tile']=im[288:395,1840:2135]
    # The half-round covers over both gable returns are visible in G16.
    # Unroll one of the intact overlapping side ridges across the
    # curved cap, including the narrow shaded underside at its lower lip.
    v,u=np.meshgrid(np.linspace(0,1,16),np.linspace(0,1,44),indexing='ij')
    x=2325.4+u*22.7
    y=300+.247*(x-2250)+5.56+4.86*v
    regions['cap']=cv2.remap(im,np.dstack([x,y]).astype('f4'),None,cv2.INTER_CUBIC)
    regions['side']=im[341:369,2313:2356]
    regions['glass']=rectify(im,'E',984,164,31,10,2.2,-1.32)
    regions['shutter']=im[384:411,1999:2014]
    regions['sill']=im[421:453,2054:2116]
    regions['reveals']=im[413:436,2154:2176]
    return regions

def write(pieces,folder):
    limits=np.zeros(2048,np.int32)
    atlas=np.zeros((1240,2048,3),'u1')
    metadata={}
    for k,p in pieces.items():
        h,w=p.shape[:2]
        yr=np.lib.stride_tricks.sliding_window_view(limits,w+16).max(axis=1)
        x=int(yr.argmin());y=int(yr[x])
        limits[x:x+w+16]=y+h+16
        atlas[y:y+h+16,x:x+w+16]=cv2.copyMakeBorder(p,8,8,8,8,cv2.BORDER_REPLICATE)
        metadata[k]=[x+8,y+8,w,h]
    atlas=atlas[:(limits.max()+3)//4*4]
    print("atlas",atlas.shape,len(metadata))
    if folder:
        assert cv2.imwrite(str(folder/'parapet.webp'),atlas,[cv2.IMWRITE_WEBP_QUALITY,94])
        (folder/'parapet.json').write_text(json.dumps({'w':2048,'h':len(atlas),'panels':metadata},indent=1)+'\n')

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--photos',type=Path,required=True)
    cli.add_argument('--write',action='store_true')
    args=cli.parse_args()
    write(make(args.photos),WEB if args.write else None)
