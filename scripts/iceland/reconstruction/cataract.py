"""Two-view reconstruction of the basalt cliff downstream of the falls.

The two CC0 photos are a short-baseline pair. Use static features to refine
the relative pose with a weak site-scale prior. Sweep planes parallel to
the observed cliff, rejecting spray, turf and the edge of the second photo.
All poses, axes and dimensions are in the ENU frame used by the game.
"""
import cv2,json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from geo import Ground,project,axes
from tie import camera
DIR=Path('work/cataract')
CACHE=Path('refs/video/clips/nikon')
PAIRS=((83,84),(99,100))
SOURCE='https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_({}).jpg'
X0=np.array([61.,18.,0.])
T=np.array([.57,np.sqrt(1.-.57**2),0.])
B=np.array([T[1],-T[0],0.])
U=np.array([0.,0.,1.])
MASKS=[
 [(611,292),(624,282),(653,285),(663,293),(672,283),(711,283),(713,299),
  (746,302),(772,297),(839,299),(859,317),(911,321),(919,354),
  (904,369),(866,388),(855,408),(833,418),(862,426),(835,445),(730,442),
  (689,422),(662,421),(653,408),(644,376),(637,349),(632,321)],
 [(687,352),(714,345),(742,344),(762,355),(781,356),(792,352),(806,344),
  (843,342),(854,358),(890,362),(914,358),(959,357),(959,545),
  (861,541),(830,528),(757,518),(740,471),(724,416),(720,380)]]
def sift(index):
    raw=cv2.imread(str(CACHE/f'{index}.jpg'),0)
    g=cv2.resize(raw,(2400,1602),interpolation=cv2.INTER_AREA)
    k,d=cv2.SIFT_create(nfeatures=24000,contrastThreshold=.021,edgeThreshold=13).detectAndCompute(g,None)
    return np.asarray([x.pt for x in k]),np.sqrt(d/(d.sum(1,keepdims=True)+1.e-7))
def paired(m,n):
    a,da=sift(m);b,db=sift(n)
    pairs=cv2.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=96)).knnMatch(da,db,k=2)
    j,k=np.array([(u.queryIdx,u.trainIdx) for u,v in pairs if u.distance<v.distance*.735]).T
    a,b=a[j],b[k]
    _,geom=cv2.findFundamentalMat(a,b,cv2.USAC_MAGSAC,1.22,.9999,80000)
    _,flat=cv2.findHomography(a,b,cv2.USAC_MAGSAC,2.45,maxIters=20000)
    good=geom.ravel()>0
    row={'pair':[m,n],'matches':len(a),'epipolar':int(good.sum()),'homography':int(flat.sum())}
    print(row)
    return a[good]*.4,b[good]*.4,row

def landmarks():
    # Approximate deck, lips, sill and pool heights for scale/orientation.
    # Tuples contain model ENU, the two 960px observations and tolerance.
    def lip(n):return 57-.43*(n-6)
    def step(n):return lip(n)+4.16-.25*n+.21*np.sin(n*2.3)
    return list(map(np.asarray,zip(*[
      ([-9,-4,22.0],[190,209],[429,286],8),
      ([-9,-9.4,22.0],[154,205],[393,282],12),
      ([-9,1.4,22.0],[225,210],[464,286],12),
      ([3.3+.42*-9,-9,19.49],[96,224],[322,304],15),
      ([3.3+.42*8.1,8.1,19.49],[275,224],[502,298],13),
      ([3.3,0,19.49],[193,218],[424,296],10),
      ([lip(-4.3),-4.3,8.96],[180,283],[263,341],44),
      ([lip(2.79),2.79,8.96],[346,295],[421,360],22),
      ([lip(4.97),4.97,8.96],[398,295],[476,360],19),
      ([lip(9.7),9.7,8.96],[527,289],[598,351],14),
      ([lip(15.14),15.14,8.96],[607,295],[701,358],16),
      ([lip(12)+2.8,12,2.29],[592,455],[673,535],18),
      ([step(-1.8),-1.8,5.87],[251,371],[277,418],20),
      ([step(3.6),3.6,5.05],[380,379],[424,441],30),
      ([step(-1.8)+1.38,-1,2.29],[271,516],[277,537],24),
      ([lip(7.94)+3.27,7.94,4.24],[516,393],[572,470],24),
      ([lip(17.75)+4,17.75,8.97],[689,289],[815,345],31)
    ])))

def solve(a,b):
    G,A,D,w=landmarks()
    start=np.r_[79.,-9.,8.6,-1.12,-.028,-.012,647.,90.,1.4,7.,-1.49,.035,.005,917.]
    def error(p):
        P,Q=np.split(p,2)
        return np.r_[((project(P,G,960,641)-A)/w[:,None]).ravel(),
                     ((project(Q,G,960,641)-D)/w[:,None]).ravel(),
                     (p-start)/np.tile([9,11,4,.38,.19,.045,23],2)]
    def epi(p,x,y):
        P,Q=np.split(p,2)
        M=camera(P,(960,641))[:,:3]
        N=camera(Q,(960,641))[:,:3]
        v=N@(P[:3]-Q[:3])
        F=np.cross(np.eye(3),v)@N@np.linalg.inv(M)
        xy=np.c_[x,np.ones(len(x))]
        yx=np.c_[y,np.ones(len(y))]
        fx=xy@F.T;fy=yx@F
        return np.sum(yx*fx,axis=1)/np.sqrt(np.sum(fx[:,:2]**2+fy[:,:2]**2,axis=1))
    check=np.arange(len(a))%6==2
    p=least_squares(error,start,x_scale='jac',loss='soft_l1').x
    for wt in [1.6,.52,.196,.082]:
        f=lambda x:np.r_[error(x),epi(x,a[~check],b[~check])/(wt*4.5)]
        p=least_squares(f,p,x_scale='jac',loss='soft_l1',f_scale=1.54,max_nfev=90).x
    P,Q=np.split(p,2)
    M=camera(P,(960,641));N=camera(Q,(960,641))
    t=cv2.triangulatePoints(M,N,a.T,b.T).T
    xyz=t[:,:3]/t[:,3:]
    scores={'test_after_initial_geometry_filter':int(check.sum()),
            'sampson_px_at_2400':[float(x) for x in np.percentile(abs(epi(p,a[check],b[check]))*2.5,[10,50,90])]}
    print('Pose',p.round(3),scores)
    return dict(P=P,Q=Q,M=M,N=N,pts=xyz,a=a,b=b),scores

def read(index):
    im=cv2.imread(str(CACHE/f'{83+index}.jpg'))[:,:,::-1].copy()
    valid=cv2.fillPoly(np.zeros(im.shape[:2],np.uint8),[np.rint(np.asarray(MASKS[index])*4).astype('i')],255)
    gray=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY).astype('f')/255.
    return im,gray,valid

def coordinates(xyz,M):
    uv=xyz@M[:,:3].T+M[:,3]
    return (uv[...,:2]/uv[...,2:]*4.).astype('f')
def take(img,uv):
    return cv2.remap(img,uv,None,cv2.INTER_LINEAR)
def score(a,b,k):
    def avg(x):return cv2.boxFilter(x,-1,(k,k))
    x,y=avg(a),avg(b)
    return (avg(a*b)-x*y)/np.sqrt((np.maximum(0.,avg(a*a)-x*x)+1.2e-5)*(np.maximum(0.,avg(b*b)-y*y)+1.2e-5))

def sweep(d):
    rasters=[read(i) for i in [0,1]]
    S,H=np.meshgrid(np.arange(-5.8,7.4,.02),np.arange(9.8,1.8,-.02))
    base=X0+S[:,:,None]*T+H[:,:,None]*U
    # Basis of the plane at offset zero, and screen displacement per metre.
    origins=[(base@M[:,:3].T+M[:,3]).astype('f') for M in [d['M'],d['N']]]
    vectors=[(M[:,:3]@B).astype('f') for M in [d['M'],d['N']]]
    planes=np.arange(-2.16,2.08,.02,dtype='f')
    scores=np.empty((len(planes),*S.shape),'f')
    for i,offset in enumerate(planes):
        views=[];active=True
        for o,v,(raw,gray,mask) in zip(origins,vectors,rasters):
            p=o+v*offset
            uv=p[:,:,:2]*(4./p[:,:,2:])
            active=active&(take(mask,uv)>233)
            views.append(take(gray,uv))
        a,b=views
        quality=.35*score(a,b,17)+.65*score(a,b,9)
        scores[i]=np.where(active,quality,-1.)
    peak=np.argmax(scores,axis=0)
    def lookup(idx):return np.take_along_axis(scores,idx[None],0)[0]
    hi=lookup(peak)
    prev=lookup(np.maximum(peak-1,0))
    after=lookup(np.minimum(peak+1,len(planes)-1))
    fine=np.clip(.5*(after-prev)/np.maximum(.001,2*hi-prev-after),-.5,.5)
    depth=planes[peak]+.02*fine
    second=np.full_like(hi,-1.)
    for i,q in enumerate(scores):
        np.maximum(second,q,out=second,where=abs(peak-i)>8)
    confident=(hi>.49)&(hi-second>.06)&(abs(depth)<1.83)&(abs(depth-cv2.medianBlur(depth,5))<.074)
    quality=(confident*hi*np.minimum(1.,(hi-second)*3.6)).astype('f')
    np.savez(DIR/'sweep.npz',s=S,h=H,weight=quality,depth=depth,score=hi,base=base)
    summary=dict(cells=int(confident.sum()),common=int((hi>-.99).sum()),ncc=float(np.median(hi[confident])),
                 offset_quantiles=np.percentile(depth[confident],[1,10,50,90,99]).tolist())
    print(summary)
    return summary
if __name__=='__main__':
    cv2.setNumThreads(5)
    DIR.mkdir(parents=True,exist_ok=True)
    a,b,stereo=paired(83,84)
    _,_,same=paired(99,100)
    d,error=solve(a,b)
    np.savez(DIR/'wall.npz',**d)
    info=dict(views=[SOURCE.format(n) for n in (29432886018,28352251847)],stereo=stereo,rotation=same,
              registration=error,sweep=sweep(d))
    (DIR/'quality.json').write_text(json.dumps(info,indent=2)+'\n')
