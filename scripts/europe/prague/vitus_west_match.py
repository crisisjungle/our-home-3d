"""Register the western rose, organ, choir loft and portal, before and after 2025.

Pixel controls at the image sizes below. The camera can have a vertical
shift as several photographs were perspective-corrected. The radius and
height are exterior survey constraints. The depth of the pipe mouths,
gallery edges and two faces of the organ loft are estimated jointly.
Run from the same scratch directory as vitus_west_art.py.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares

BASE=Path('vri')
# L/R are from the nave facing the western portals, i.e. south / north.
# Labels ending with 'edge' refer to the visible stone-to-colonette join,
# not a free end of the upper parapet.
OBS={
 'g0':((960,798),(49,1.75,.31,.023,0,0,480,693),{
    'rose':(469,466),'roseL':(416,466),'roseR':(522,466),'roseT':(469,412),'roseB':(469,520),'spire':(469,386),
    'bal':(469,584),'lip':(469,596),'lower':(469,619),'outer':(469,608),'doorL':(442,654),'doorR':(496,654),
    'n1L':(366,576),'n1R':(575,576),'n2L':(339,544),'n2R':(601,544),
    'n3L':(294,492),'n3R':(648,493),'n4L':(173,351),'n4R':(772,353),
 }),
 'o7':((600,778),(30,1.66,-.04,0,.12,0,655,754),{
    'rose':(300,313),'roseL':(194,312),'roseR':(407,312),'roseT':(300,208),'spire':(300,162),
    'topL':(175,276),'topR':(428,277),'tipL':(167,502),'tipR':(439,502),'crown':(301,380),'foot':(302,468),
    'desk':(302,524),'bal':(302,548),'edgeL':(155,548),'edgeR':(449,548),'lip':(302,577),
    'outer':(302,600),'lower':(302,625),'doorL':(245,697),'doorR':(350,697),
 }),
 'o6':((600,709),(32,1.66,-.14,-.01,.19,0,605,691),{
    'rose':(306,313),'roseL':(216,313),'roseR':(396,313),'roseT':(306,224),'spire':(306,184),
    'topL':(198,291),'topR':(420,286),'tipL':(187,485),'tipR':(413,487),'crown':(305,377),'foot':(304,452),
    'desk':(301,503),'bal':(301,523),'edgeL':(178,523),'edgeR':(420,523),'lip':(301,547),
    'outer':(301,567),'lower':(301,588),'doorL':(257,647),'doorR':(345,647),
 }),
 'o9':((600,798),(18,1.64,5,.44,.53,0,578,399),{
    'rose':(249,312,9),'roseT':(250,242),'spire':(249,216),
    'topR':(414,251),'tipL':(130,401),'tipR':(444,442),'crown':(300,323),'foot':(301,398),
    'desk':(302,460),'bal':(302,469),'edgeR':(473,491),'lip':(302,502),
    'outer':(302,535),'lower':(302,568),'doorL':(180,694),'doorR':(307,697),
 }),
 'o14':((480,1091),(29,1.68,-.83,-.02,.05,0,872,1091),{
    'rose':(235,492),'roseL':(81,491),'roseR':(388,491),'roseT':(234,346),'spire':(235,278),
    'topL':(59,424),'topR':(433,427),'tipL':(51,746),'tipR':(445,743),'crown':(248,577),'foot':(250,689),
    'desk':(250,779),'bal':(251,804),'edgeL':(34,804),'edgeR':(463,804),'lip':(250,844),
    'outer':(250,879),'lower':(251,906),
 }),
}
# All dimensions are metres. Standard deviations encode the uncertainty
# of a prior, not survey tolerances or confidence intervals of the result.
PRIOR={
 'glassX':(.065,.11),'glassY':(23.71,.095),'glassR':(5.20,.07),'spireY':(31.79,.28),
 'capY':(9.53,.35),'balX':(7.47,.41),'balY':(11.30,.73),'balW':(5.66,.27),'lipY':(10.34,.81),
 'innerX':(6.72,.66),'innerY':(8.50,.50),'outerY':(9.36,.43),
 'doorW':(2.28,.41),'doorY':(5.35,.33),
 'caseX':(6.92,.57),'caseW':(5.36,.18),'caseY':(23.35,.47),'tipY':(13.13,.76),
 'crownY':(18.1,.80),'footY':(14.54,.69),'deskX':(6.07,.79),'deskY':(12.17,.66),
}
def points(shape):
    m=dict(zip(PRIOR,shape))
    gx,gy,r=m['glassX'],m['glassY'],m['glassR']
    x,w=m['caseX'],m['caseW']
    b,h=m['balX'],m['balY']
    p={'rose':[gx,gy,0],'roseT':[gx,gy+r,0],'roseB':[gx,gy-r,0],
       'spire':[gx,m['spireY'],0],
       'crown':[x,m['crownY'],0],'foot':[x,m['footY'],0],
       'desk':[m['deskX'],m['deskY'],0],
       'bal':[b,h,0],'lip':[b,m['lipY'],0],
       'outer':[b-.06,m['outerY'],0],'lower':[m['innerX'],m['innerY'],0]}
    for flag,s in [('L',1),('R',-1)]:
        p['rose'+flag]=[gx,gy,s*r]
        p['top'+flag]=[x,m['caseY'],s*(w-.29)]
        p['tip'+flag]=[x,m['tipY'],s*w]
        p['edge'+flag]=[b,h,s*m['balW']]
        p['door'+flag]=[.1,m['doorY'],s*m['doorW']]
        for i,d in enumerate([15.1,22.6,30,37.47]):
            p['n'+str(i+1)+flag]=[d+.68,m['capY'],6.82*s]
    return p

def rotation(cam):
    a,b,c=cam[3:6]
    n=np.array([-np.cos(a)*np.cos(b),np.sin(b),-np.sin(a)*np.cos(b)])
    r=np.array([np.sin(a),0,-np.cos(a)])
    u=np.cross(r,n)
    return np.array([r*np.cos(c)+u*np.sin(c),r*np.sin(c)-u*np.cos(c),n])

def project(cam,size,ps):
    q=(np.asarray(ps)-cam[:3])@rotation(cam).T
    return q[...,:2]/q[...,2:]*cam[6]+np.array([size[0]/2,cam[7]])

def solve():
    p0=np.array(list(PRIOR.values()))
    n=len(p0)
    def unpack(v):return dict(zip(OBS,v[n:].reshape(-1,8)))
    def err(v,report=False):
        ps=points(v[:n])
        e=list((v[:n]-p0[:,0])/p0[:,1])
        for key,q in unpack(v).items():
            size,init,observed=OBS[key]
            # EXIF focal length unavailable after cropping. Weak priors on
            # eye-level, camera roll and the image's optical centre.
            e.extend([(q[1]-init[1])/.10,q[5]/.023,(q[7]-init[7])/(33 if key=='o9' else 160)])
            if key=='g0':e.extend([(q[3]-.023)/.03,q[4]/.01,(q[7]-693)/14])
            uv=project(q,size,[ps[k] for k in observed])
            target=np.array([a[:2] for a in observed.values()])
            sigma=np.array([a[2] if len(a)>2 else (4 if k.startswith('n') else 2 if key=='g0' else 3) for k,a in observed.items()])
            diff=uv-target
            e.extend((diff/sigma[:,None]).ravel())
            if report:
                print(key,q.round(4),'rms',round(np.mean(np.sum(diff**2,axis=1))**.5,2))
                print({k:list(np.rint(d).astype(int).tolist()) for k,d in zip(observed,diff) if np.linalg.norm(d)>2.7})
        return e
    start=np.r_[p0[:,0],np.concatenate([v[1] for v in OBS.values()])]
    fit=least_squares(err,start,loss='soft_l1',f_scale=1.35,x_scale='jac',max_nfev=160)
    err(fit.x,True)
    model=dict(zip(PRIOR,np.round(fit.x[:n],5).tolist()))
    print(model)
    cameras={key:list(v) for key,v in unpack(fit.x).items()}
    views={}
    for key,q in cameras.items():
        w,h=OBS[key][0]
        r=rotation(q)
        views[key]={'eye':q[:3],'target':list(q[:3]+r[2]*46),'up':list(-r[1]),
                    'shift':1-2*q[7]/h,'fov':float(2*np.degrees(np.arctan2(h/2,q[6]))),
                    'w':w,'h':h,'legacy':key=='g0'}
    return {'dimensions':model,'cameras':cameras,'views':views}

if __name__=='__main__':
    (BASE/'west.json').write_text(json.dumps(solve(),indent=2))
