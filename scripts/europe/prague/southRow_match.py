"""U Bílého jednorožce, Staroměstské náměstí 603/15.

Jointly register the 2020 frontal plate and the 2013 street view. Read
the 2009 roof corners, the 2023 I3S sill and parapet heights and the
640×360 Storyblocks frame separately. All metric coordinates are in
the project world datum. Run from the existing Prague scratch folder.
"""
from pathlib import Path
import json
import argparse
import cv2
from vitus_west_art import HERE,fetch_and_verify,photo
import numpy as np
from scipy.optimize import least_squares
from vitus_west_match import rotation
from vitus_castle_match import axis
MEDIA=json.loads((HERE/'southRow_media.json').read_text())
OUT=HERE.parents[2]/'web/europe/prague/southRow'
# In order from the school to the red-tiled property on Celetná.
A,B,C,D,E=np.array([[750.2,-113],[756.,-95.5],[760.9,-97.2],[762.75,-90.05],[775.7,-92.25]])
LINES=[(A,B),(B,C),(C,D),(D,E)]
seg=[axis(*v) for v in LINES]
W=[np.linalg.norm(b-a) for a,b in LINES]
# Camera layout: eye, yaw/pitch/roll, focal length, principal point
# x and y, radial coefficient, residual y scale. Front-facing u points
# towards Celetná and positive depth is out into the square.
def project(cam,pts):
    world=(pts-cam[:3])@rotation(cam).T
    norm=world[...,:2]/world[...,2:]
    return norm*(1+cam[9]*(norm**2).sum(-1)[...,None])*cam[6]*[1,cam[10]]+cam[7:9]
f0=[1.941,4.282,6.444,9.411,11.673,13.701,16.015]
b0=[1.66,4.99]
s0=[2.673,5.613,8.694,11.59]
# Height grid
hs=[23.04,19.35,15.69,24.26,22.091,14.105,12.842]
gables=[3.075,9.25,15.189,27.872,29.527]
f7=[
 [(114,304),(194,296),(271,289),(380,280),(463,269),(560,260),(656,251)],
 [(113,426),(193,421),(271,415),(380,409),(463,402),(559,397),(656,389)],
 [(112,578),(193,575),(271,573),(379,569),(461,568),(559,566),(657,561)]]
b7=[[(849,321),(987,302)],[(848,441),(986,429)],[(848,594),(985,589)]]
b85=[[(185,203),(313,146)],[(159,323),(302,277)],[(127,504),(287,476)]]
s85=[[(458,176),(509,252),(557,316),(591,368)],[(470,305),(523,379),(578,444),(609,490)],[(480,497),(540,545),(591,588),(625,613)]]
# Centres of the seven axes facing the square, two facing the shop
# and four on Celetná. Coordinates are on 1200 × 887 and 720 × 960
# working images. Along with the terminal mouldings, add the four
# parapet apices and the junction of each rusticated pier and street.
def measure(params,cam):
    fronts=params[:7];bend=params[7:9];side=params[9:13];levels=params[13:20]
    tops=params[20:25];offset=params[25:29]
    marks=[]
    def add(k,u,y,p,s=1.46,d=0):
        marks.append((seg[k](u,y,offset[k]+d),p,s))
    def pairs(k,u,records,s):
        for a,b in zip(u,records):
            for y,pt in zip(levels[:3],b):add(k,a,y,pt,s)
    if cam=='s7':
        pairs(0,fronts,zip(*f7),1.64)
        pairs(2,bend,zip(*b7),2.02)

        for i,u in enumerate(tops[:3]):
            add(0,u,tops[3],[(149,121),(380,86),(606,55)][i],4.13,.119)
        add(2,3.59,tops[4],(934,65),4.03,.114)
        for k,u,levels7 in [
            (0,.07,[(49,265),(50,342),(46,627),(45,675)]),
            (0,W[0],[(746,191),(747,281),(753,615),(755,671)]),
            (2,.02,[(795,281),(800,356),(790,641),(789,689)]),
            (2,W[2],[(1095,246),(1094,327),(1101,639),(1101,688)]),
            (3,W[3],[(1159,400),(1161,446),(1165,677),(1165,714)])]:
            for y,p in zip(levels[3:],levels7):add(k,u,y,p,3.4)
        for k,u,y,p in [(0,.05,7.82,(45,881)),(0,W[0],8.224,(754,862)),(2,.035,8.344,(791,856)),(2,W[2],8.333,(1101,862)),(3,W[3],8.49,(1161,843))]:add(k,u,y,p,5.34)
    else:
        pairs(2,bend,zip(*b85),2.57)
        pairs(3,side,zip(*s85),3.25)
        for k,u,pts in [
            (2,.03,[(140,184),(120,253),(55,582),(43,650)]),
            (2,W[2],[(421,70),(420,136),(420,526),(421,614)]),
            (3,W[3],[(611,371),(615,423),(649,675),(650,721)])]:
            for y,p in zip(levels[3:],pts):add(k,u,y,p,4.17)
        for k,u,y,p in [(2,.03,8.344,(-11,915)),(2,W[2],8.333,(420,966)),(3,W[3],8.49,(676,896))]:add(k,u,y,p,9.82)
    return [np.array(v)for v in zip(*marks)]
p0=np.r_[f0,b0,s0,hs,gables,[-.195,.175,-.115,.048]]
# Fits give high weight to the surveyed crown profiles. The published
# frontal image has near-parallel vertical edges. Model a shifted
# principal point and one residual vertical scale, no projective mesh.
std=np.r_[[.106]*7,[.218]*2,[.192]*4,[.036,.046,.046,.029,.046,.044,.04],[.088,.09,.088,.043,.047],[.042,.048,.042,.051]]
c0=[[726,9.433,-90,2.714,.004,0,1013,600,852,0,1.],[754.4,9.862,-86.317,2.484,.507,.002,768,360,480,0,1.]]
cs=[[9,.25,9,.3,.031,.017,380,190,66,.009,.065],[3.64,.267,3.36,.43,.37,.066,72,26,26,.049,.023]]
def solve():
    z0=np.r_[p0,*c0];sigma=np.r_[std,*cs]
    def diff(p):
        out=[(p-z0)/sigma]
        for i,k in enumerate(['s7','s85']):
            pts,b,s=measure(p,k)
            c=p[29+11*i:40+11*i]
            out.append(((project(c,pts)-b)/s[:,None]).ravel())
        return np.concatenate(out)
    ans=least_squares(diff,z0,loss='soft_l1',f_scale=2.4,max_nfev=130)
    if not ans.success:raise ValueError(ans.message)
    p=ans.x
    return p[:29],p[29:40],p[40:]

def corrected(key,cam,p,frame,label):
    # Restore square pixels before comparing with the pinhole renderer.
    # Crop only to keep the remapped corners inside the source frame.
    w,h=frame
    height=2*round(h/(2*cam[10]))
    x0=cam[7]
    y0=cam[8]/cam[10]
    crop=.994 if key=='t603' else 1.
    f=cam[6]/crop
    scale=2
    pic=photo(MEDIA,key)
    step=(w*scale,height*scale)
    x,y=np.meshgrid((np.arange(step[0])+.5)/scale,(np.arange(step[1])+.5)/scale)
    u=(x-x0)/f
    v=(y-y0)/f
    gain=cam[6]*(1+cam[9]*(u*u+v*v))
    source=np.stack([(x0+gain*u)*pic.shape[1]/w-.5,(cam[8]+gain*v*cam[10])*pic.shape[0]/h-.5],-1)
    if source.min() < -1 or source[:,:,0].max()>pic.shape[1] or source[:,:,1].max()>pic.shape[0]:
        raise ValueError('The corrected photo would require extrapolation')
    flat=cv2.remap(pic,np.float32(source),None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    folder=Path('south/corrected')
    folder.mkdir(exist_ok=True,parents=True)
    path=folder/(key+'.jpg')
    if not cv2.imwrite(str(path),flat,[cv2.IMWRITE_JPEG_QUALITY,97]):raise ValueError(path)
    pts,b,_=measure(p,label)
    error=project(cam,pts)-b
    rms=np.sqrt((error**2).sum()/len(b))
    if rms>8.5:raise ValueError('Recheck silhouette and window locations')
    rot=rotation(cam)
    vec=lambda a:np.round(a,8).tolist()
    target=cam[:3]+rot[2]*12.
    walk={'eye':vec(cam[:3]),'target':[754.03,17.81,-103.59]if key=='t603'else[763.36,15.743,-91.08],
          'fov':51.4 if key=='t603'else 72.96}
    print(key,len(pts),'measured points. RMS',round(rms,2),'px at',frame)
    return dict(w=w,h=height,eye=vec(cam[:3]),target=vec(target),up=vec(-rot[1]),
        fov=round(np.degrees(2*np.arctan(.5*height/f)),8),shift=round(1-2*y0/height,8),
        hShift=round(1-2*x0/w,8),photo=dict(file=str(path),
        **{k:MEDIA[key][k]for k in ['author','source','license','date']}),
        originalSize=[w,h],n=len(pts),rms=round(rms,2),
        correction=dict(radial=round(float(cam[9]),8),vertical=round(float(cam[10]),8),crop=crop),
        walk=walk)

def geometry(p):
    limits=[[0,w]for w in W]
    for k in range(3):
        a,b=LINES[k]
        l,r=LINES[k+1]
        tx=(b-a)/W[k]
        tn=(r-l)/W[k+1]
        join=np.linalg.solve(np.stack([tx,-tn],axis=1),
            seg[k+1](0,0,p[26+k])[[0,2]]-seg[k](0,0,p[25+k])[[0,2]])
        limits[k][1],limits[k+1][0]=join
    return dict(axes=[p[:7].round(5).tolist(),[3.19],p[7:9].round(5).tolist(),p[9:13].round(5).tolist()],
        levels=p[13:20].round(5).tolist(),crowns=p[20:25].round(5).tolist(),
        offset=p[25:29].round(5).tolist(),limits=np.round(limits,5).tolist(),points=np.array([A,B,C,D,E]).tolist())

def verify_film(p):
    # Not used by the fit. L3, 9.70 s. Independently register these
    # four apex pixels at the original 640 × 360 working resolution,
    # using the existing school camera without refining its lens.
    q=json.loads((HERE.parent/'tyn/school.json').read_text())['high']
    forward=np.subtract(q['target'],q['eye'])
    forward/=np.linalg.norm(forward)
    rot=np.array([np.cross(forward,q['up']),-np.array(q['up']),forward])
    pts,_,_=measure(p,'s7')
    pix=(pts[27:31]-q['eye'])@rot.T
    pix=pix[:,:2]/pix[:,2:]
    k,f,_=q['optics']
    pix=pix*f*(1+k*np.sum(pix**2,axis=-1)[:,None])+[320,180]
    image=np.array([[367.4,152.7],[432.2,156.4],[492.5,161.7],[570.2,139.4]])
    delta=np.linalg.norm(pix-image,axis=1)
    print('L3 apex control',np.round(pix,2).tolist(),'residuals',delta.round(2).tolist())
    if delta.max()>10:raise ValueError('Recheck the gables against the film')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',choices=tuple(MEDIA))
    args=parser.parse_args()
    if args.fetch:fetch_and_verify({args.fetch:MEDIA[args.fetch]},True)
    fetch_and_verify(MEDIA,False)
    p,c,e=solve()
    views={'t603':corrected('t603',c,p,(1200,887),'s7'),
           't603e':corrected('t603e',e,p,(720,960),'s85')}
    verify_film(p)
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'stations.json').write_text(json.dumps(geometry(p),indent=2)+'\n')
    (HERE/'southRow.json').write_text(json.dumps(views,ensure_ascii=False,indent=2)+'\n')
