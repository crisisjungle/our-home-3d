"""Conservative, cross-year stereo on stable dry rock.

A digital camera crop changes the principal point. Unproject both calibrated
views into the same baseline frame and require a round trip in rectified
pixels as well as a local normalised correlation. Raw counts are not
independent controls. The #32 low-flow photo only contributes geometry, without colour transfer.
"""
from sidebank import *
import cv2
from geo import Ground
OUT=Path('work/side10')
def unit(x):
    return x/np.linalg.norm(x)
def basis(l,r):
    d=r[:3]-l[:3]
    x=unit(d)
    y=unit(np.cross([0,1.,-.183],x))
    return np.asarray([x,y,np.cross(x,y)]),np.linalg.norm(d)
def rectify(p,k,img,rot,f,x0,y0,w,h):
    mask=np.empty((h,w,2),'f')
    H,W=img.shape[:2]
    for j in range(0,h,192):
        a,b=np.meshgrid((np.arange(w)+x0)/f,(np.arange(j,min(j+192,h))+y0)/f)
        rays=np.stack([a,b,np.ones_like(a)],axis=2)@rot
        mask[j:j+192]=project_to(p,k,rays+p[:3])*np.divide([W,H],SIZES[k])-.5
    a=cv2.remap(img,mask,None,cv2.INTER_LINEAR)
    return a,mask*np.divide(SIZES[k],[W,H]).astype('f')
def normalized(g):
    a=g.astype('f')
    high=a-cv2.GaussianBlur(a,(0,0),3.3)
    contrast=np.sqrt(24.+cv2.GaussianBlur(high**2,(0,0),4.5))
    return np.clip(128.+39.*high/contrast,0,255).astype('u1')
def infer(a,b,start,width,block):
    model=cv2.StereoSGBM_create(minDisparity=start,numDisparities=width,
          blockSize=block,P1=8*block**2,P2=68*block**2,disp12MaxDiff=2,
          preFilterCap=59,uniquenessRatio=6,speckleWindowSize=45,
          speckleRange=2,mode=cv2.STEREO_SGBM_MODE_SGBM_3WAY)
    return model.compute(a,b).astype('f')/16.
def score(a,b):
    def box(x):return cv2.boxFilter(x,-1,(17,17))
    a,b=a.astype('f'),b.astype('f')
    u,v=box(a),box(b)
    c=box(a*b)-u*v
    return c/np.sqrt(np.maximum((box(a*a)-u*u)*(box(b*b)-v*v),1.))
def sweep(s,l=99,r=36,f=1920.,suffix=''):
    rot,base=basis(s[l],s[r])
    p,q=s[l],s[r]
    wh=np.rint(np.array([1.181,.611])*f).astype(int)
    x0,y0=-round(f*.706),-round(.366*f)
    w,h=wh
    paths={99:'refs/native/99.jpg',36:'refs/orbits/others-36-url.jpg',32:'refs/orbits/others-32-url.jpg'}
    (a,uv),(b,bt)=[rectify(s[k],k,cv2.imread(paths[k],0),rot,f,x0,y0,w,h) for k in [l,r]]
    ga,gb=normalized(a),normalized(b)
    nmin=int(f*base/64)
    width=int(np.ceil((f*base/18.-nmin)/16))*16
    print(l,r,'baseline',round(base,2),'range',nmin,nmin+width)
    d=infer(ga,gb,nmin,width,5)
    rev=infer(gb,ga,1-nmin-width,width,5)
    y,x=np.indices(a.shape,dtype='f')
    ix=x-d
    def at(v):return cv2.remap(v,ix,y,cv2.INTER_LINEAR)
    sim=score(ga,at(gb))
    sim2=score(a,at(b))
    reciprocal=np.abs(d+at(rev))
    ok=(reciprocal<=1.06)&(d>nmin+2)&(sim>.24)&(sim2>.39)
    R=np.stack([(x+x0)/f,(y+y0)/f,np.ones_like(y)],-1)
    X=R@rot*(base*f/np.maximum(2.,d[:,:,None]))+p[:3]
    e,n,z=X.transpose(2,0,1)
    ok&=(n>-11)&(n<24)&(e>2.)&(e<39)&(z>10.8)&(z<20.92)
    ok&=((n>10.5)&(z>11.27)|(e>13.22)&(z<13.7)|(e<9)&(z>15.)|(e<10)&(n<6.1)&(z<12.45))
    print('valid',ok.sum(),'median bidirectional',np.median(reciprocal[ok]),'median NCC',np.median(sim2[ok]))
    np.savez_compressed(OUT/f'dense{l}-{r}{suffix}.npz',xyz=X[ok].astype('f'),uv=uv[ok],sim=sim2[ok],lr=reciprocal[ok])
    g=Ground(True)
    for label,region in [('cliff',(e<10)&(n>7.2)),('islet',(e>17)&(n<0)),('scar',(e>16)&(e<26)&(n>11.4)),
                   ('terrace',(e>27.5)&(e<34)&(n>12)&(n<19)),('foot',(e>18)&(n>2.5)&(n<10.7))]:
        P=X[ok&region]
        if not len(P):continue
        print(label,len(P),'centre',np.median(P,axis=0).round(2),'above ground',np.percentile(P[:,2]-g.height(*P[:,:2].T),[10,50,90]).round(2))
if __name__=='__main__':
    cv2.setNumThreads(4)
    s,_,_=bundle()
    OUT.mkdir(parents=True,exist_ok=True)
    sweep(s)

    sweep(s,r=32,f=1870.)
    sweep(s,l=36,r=32,f=1900.)
