"""Southern (V19) and northern (V21) outward-facing glass and stone.

Run after apsePiers/survey.py and viscontiExterior.exteriorPlates().
Views 51 and 54 are the main negatives. Oblique 47 fills the tree cover
on the north jamb. The 53 and 55 details are kept for comparisons only.
All pixels are coordinates in Zairon's Chorfenster series (see CREDITS).
"""
from apsePiers import (Path,here,root,qa,pr,sideLens,shift,org,z0,image,markers,world,
    sideGuess,model,ray,project,Rotation,least_squares,take,crossPair,matches,width,bottom)
import numpy as np
import cv2 as cv
import json
from viscontiExterior import historic

DEST=here.parents[2]/'web/europe/milan'
CAL=here.parent/'apsePiers/plates.json'
CAM={int(k):np.asarray(p) for k,p in json.loads(CAL.read_text()).items()}
STATION=[14.264-org,144.475-z0-shift,.7757-.739896981,0.]
WIDTH,D,LOW=13.6,.545,-.74
HIGH=LOW+2*WIDTH
W=1024
def oblique(t,i):
    return sideLens(t,CAM[i],STATION)

def global_pose(t,p):
    a=.7757
    M=np.array([[np.sin(a),0,t*np.cos(a)],[0,1,0],[-t*np.cos(a),0,np.sin(a)]])
    rot=Rotation.from_matrix(M@Rotation.from_euler('YXZ',p[3:6]).as_matrix())
    return np.r_[model(t,p[:3],STATION),rot.as_euler('YXZ'),p[6:]]

def reproj(p,src,dst):
    e=np.linalg.norm(project(p,src)-dst,axis=1)
    return dict(n=len(e),median=round(float(np.median(e)),3),p90=round(float(np.percentile(e,90)),3))

def calibrate(i):
    # The tips and outside edges do not coincide with the centre axes
    # of the two buried jamb posts. Keep their residuals in the report.
    if i in markers:
        p=sideGuess(i)
        q=markers[i]
        pts=world(q,.026,step=1.168)
        return p,reproj(p,pts,(q[:,2:]+.5)*1280/832-.5)
    j=i-1
    if not (qa/f'outside{i}-{j}.npz').exists():crossPair(i,j)
    a,b=matches(i,j)
    ref=sideGuess(j)
    x=ray(ref,b,.159)
    inside=(x[:,0]**2+(x[:,1]-bottom-17.86)**2<4.312**2)
    a,x=a[inside],x[inside]
    h,w=image(i).shape[:2]
    # Estimate the central focal length from the local magnification.
    ratio=np.ptp(a[:,0])/np.ptp(b[inside,0])
    F=ref[6]*ratio
    V=np.r_[ref[:6],F,640.,h/w*640.,.0]
    V[4]=np.arctan((bottom+17.86-ref[1])/ref[2])
    sigma=np.array([2.6,.684,2.24,.072,.095,.024,.16*F,61.,89.,.013])
    mask=np.arange(len(x))%5!=4
    def cost(p):
        return np.r_[((project(p,x[mask])-a[mask])).ravel(),2.7*(p-V)/sigma]
    p=least_squares(cost,V,loss='soft_l1',f_scale=1.97,ftol=1.e-9,max_nfev=176).x
    return p,reproj(p,x[~mask],a[~mask])

def views():
    entries={}
    for i in [50,51,53,54,55]:
        t=-1 if i<54 else 1
        p,report=calibrate(i)
        cam=global_pose(t,p)
        print(i,report,p.round(4))
        assert np.allclose(sideLens(t,cam,STATION),p)
        entries[i]=dict(**historic(i,cam),**report)
    (here/'inclinedViews.json').write_text(json.dumps(entries,indent=2)+'\n')

def project_plate(t):
    ref=51 if t<0 else 54
    p=oblique(t,ref)
    step=WIDTH/W
    x,y=np.meshgrid((np.arange(W,dtype='f')+.5)*step-WIDTH/2,
            HIGH-(np.arange(2*W,dtype='f')+.5)*step)
    u=x*100+680
    v=2572-y*100
    raw=take(p,image(ref),x,y+bottom,D)
    gain=1.
    # Match local exposure in the shadow of the north flank. This
    # change is confined to the right return below the second statue.
    if t==1:
        B=take(oblique(1,47),image(47),x,y+bottom,D)
        weight=np.clip((x-1.89)/.34,0,1)*np.clip((5.29-y)/.47,0,1)
        bright=1.28+np.clip((4.4-y)/2.91,0,1)*.26
        other=np.clip(1.055*np.power((B.astype('f')+1)/256.,.82)*255.*bright[...,None],0,231)
        raw=raw*(1-weight[...,None])+weight[...,None]*other
        gain=1.07-.322*np.clip((x-1.04)/3.,0,1)*np.clip((y-3.7)/6.,0,1)
        gain+=.068*np.clip((2.-x)/5.,0,1)
        gain=gain[...,None]*[.887,.968,1.]
    else:
        # The wire belongs to the street. Where it covers a mullion,
        # interpolate between samples on the same vertical member.
        # The adjacent lamp is clear of the wall in the shorter view.
        w=1471.+.102*u-.000033*u*u
        m=(v-w+14.)/31.
        def offset(dy):
            return cv.remap(raw,np.float32((u-680)*.01/step+W/2-.5),
              np.float32((w+dy-2572+HIGH*100)/100/step-.5),cv.INTER_CUBIC)
        cross=offset(-14.)*(1-m[...,None])+offset(17.)*m[...,None]
        raw=np.where(((m>0)&(m<1))[...,None],cross,raw)
        block=np.clip((143-u)/24.,0,1)*np.clip((v-1840)/36.,0,1)*np.clip((2340-v)/49.,0,1)
        part=take(sideGuess(52),image(52),x,y+bottom,D)
        raw=raw*(1-block[...,None])+part*block[...,None]*[1.068,.995,.97]
        # The opposite lamp projects onto the far left ashlar strip
        # in both views. Use only the exposed stone of that wall.
        rim=np.clip((111-u)/22.,0.,1.)*np.clip((v-1673)/31.,0.,1.)*np.clip((2287-v)/38.,0.,1.)
        clear=take(p,image(ref),x,y+bottom+6.29,D)
        raw=raw*(1.-rim[...,None])+clear*rim[...,None]
        gain=[1.13,.994,.923]
    col=np.uint8(np.clip((raw.astype('f')*gain)*1.058,0.,248.))
    cv.imwrite(str(pr/f'projection{ref}.jpg'),col,[1,97])
    return col,dict(eye=(p[:3]-[0,bottom,0]).round(7).tolist())

def plates():
    # Use one sampler, even with shadow maps on 16-unit mobile GPUs.
    # Left half at the top holds two side plates, right is the pier
    # mosaic. Bottom contains the original axial plates without resampling.
    src=np.zeros((4096,4096,3),'u1')
    axial=cv.imread(str(qa/'eastPlates.png'))
    piers=cv.imread(str(DEST/'apsePiers.webp'))
    assert axial.shape==(2048,3072,3) and piers.shape==(2048,2048,3)
    src[2048:,1024:]=axial
    src[:2048,2048:]=piers
    lenses=dict(width=WIDTH,d=D,low=LOW,high=HIGH)
    for t in [-1,1]:
        tile,meta=project_plate(t)
        j=0 if t<0 else 1024
        src[:2048,j:j+1024]=tile
        lenses['south' if t<0 else 'north']=meta
    (DEST/'inclined.json').write_text(json.dumps(lenses,indent=2)+'\n')
    assert cv.imwrite(str(DEST/'choir.webp'),src,[cv.IMWRITE_WEBP_QUALITY,91])
    print('Combined apse material', (DEST/'choir.webp').stat().st_size)

if __name__=='__main__':
    views()
    plates()
