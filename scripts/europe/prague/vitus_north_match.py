"""Survey of the north transept. Front row follows the post-1926 plan.

The raised slab, the supporting columns below, the upper pipe cases,
the Mölzer prospect, and the window are on different planes. North is
-Z. Cross-check against the exterior wing and adjacent nave cornice.
"""
import numpy as np
import json
from scipy.optimize import least_squares
from vitus_west_match import BASE,rotation,project

# N4 and N23 are corrected architectural views. N7, N10 and N12 retain
# perspective, constraining the geometry separately from those views.
# N12 looks up at three pairs of carved doors and the bowed balcony.
OBS={
'n4':((600,995),(55.20,1.65,7.25,1.56,.03,.00,1005,1125),{
 'towerL':(167,133),'towerR':(428,115),'cornL':(169,206),'cornR':(430,191),
 'lowL':(167,467),'lowR':(429,456),'eaveL':(57,351),'eaveR':(534,334),
 'apex':(302,245),'pearl':(302,313),'prospectL':(258,379),'prospectR':(327,378),
 'slabL':(5,498),'slabR':(590,488),'slab':(295,492),'lintel':(288,553),
 'capitalL':(192,558),'capitalR':(387,556),'arcL':(111,596),'arc':(287,595),'arcR':(477,594),
 'mouth':(287,661),'musicL':(89,759),'music':(279,751),'musicR':(486,759),
 'lip':(284,791),'entryL':(95,881),'entry':(284,883),'entryR':(483,886),
 }),
'n23':((600,661),(56.02,1.65,5.22,1.596,.1,.00,904,936),{
 'towerL':(163,28),'towerR':(399,27),'cornL':(163,100),'cornR':(399,98),
 'lowL':(165,318),'lowR':(401,314),'eaveL':(68,215),'eaveR':(496,213),
 'apex':(296,103),'pearl':(296,167),'prospectL':(258,239),'prospectR':(315,239),
 'slabL':(15,350),'slabR':(547,344),'slab':(278,346),'lintel':(278,399),
 'capitalL':(186,400),'capitalR':(363,398),'arcL':(112,423),'arc':(276,422),'arcR':(449,421),
 'mouth':(276,481),'musicL':(100,573),'music':(275,565),'musicR':(449,575),
 'lip':(273,601),
 }),
'n7':((600,801),(55.22,1.63,17.1,1.624,.36,.00,573,400),{
 'towerL':(231,231),'towerR':(326,231),'cornL':(231,262),'cornR':(326,262),
 'lowL':(230,366),'lowR':(327,366),'eaveL':(192,311),'eaveR':(362,311),
 'apex':(275,250),'pearl':(276,282),'slabL':(173,386),'slabR':(385,386),'slab':(277,386),
 'lintel':(278,410),'capitalL':(243,413),'capitalR':(315,413),'arcL':(210,426),'arc':(278,426),'arcR':(352,426),
 'mouth':(278,454),'musicL':(200,506),'music':(278,503),'musicR':(360,506),
 'lip':(278,521),'entryL':(201,560),'entry':(279,559),'entryR':(359,559),
 'floor':(279,693,5),'floorR':(359,698,5),'floorL':(201,697,5),
 
 }),
'n10':((600,450),(55.9,1.63,6.8,1.65,.52,0,487,225),{
 'towerL':(235,132),'towerR':(322,132),'cornL':(235,153),'cornR':(322,152),
 'lowL':(228,242),'lowR':(326,242),'eaveL':(192,202),'eaveR':(362,202),
 'apex':(282,163),'pearl':(282,190),'slabL':(158,252),'slabR':(389,252),'slab':(276,252),
 'lintel':(275,280),'capitalL':(231,283),'capitalR':(314,283),'arcL':(190,296),'arc':(273,295),'arcR':(354,295),
 'mouth':(274,329),'musicL':(183,379),'music':(264,373),'musicR':(358,378),'lip':(266,396),
 
 }),
'n12':((600,450),(55.78,1.67,-2.96,1.626,.23,-.017,382,225),{
 'entryL':(129,194),'entry':(282,192),'entryR':(436,185),
 'roundL':(130,250),'roundR':(434,241),'leavesL':(129,298),'leaves':(285,298),'leavesR':(435,292),
 'musicL':(120,76),'music':(270,47),'musicR':(428,60),'lip':(272,83),
 'floor':(282,449,5),'floorR':(440,447,5),'floorL':(120,454,5),
 }),
}
# A prior for each unknown in metres. The exterior window lies farther back
# than all the pipe groups. Avoid imposing a false common scale on the fronts.
PRIOR={
 'centre':(55.53,.15),'front':(-14.29,.22),'bay':(4.24,.125),
 'entry':(6.7,.4),'round':(5.2,.46),'leaves':(3.84,.32),
 'lip':(9.12,.44),'music':(10.05,.45),'proj':(.84,.38),'bow':(.78,.38),
 'mouth':(12.53,.84),'depth':(2.38,.65),'capital':(14.44,.65),'arc':(13.59,.67),
 'slab':(15.86,.62),'cornice':(.40,.35),'caseDepth':(1.93,.72),
 'towerRecess':(1.08,.35),'casePos':(3.18,.26),'tower':(30.05,.37),'corn':(27.50,.94),'low':(16.54,.79),
 'eave':(20.55,.86),'eaveW':(5.72,.32),'apex':(29.1,.55),'pearl':(26.31,.56),
 'prospect':(20.39,.66),'prospectW':(.82,.14),
}
def points(shape):
    m=dict(zip(PRIOR,shape))
    mid,z=m['centre'],m['front']
    w=m['bay']
    p={'slab':[mid,m['slab'],z+m['cornice']],'lintel':[mid,m['capital']+.11,z+m['cornice']],
       'mouth':[mid,m['mouth'],z-m['depth']],'lip':[mid,m['lip'],z+m['proj']+m['bow']],
       'apex':[mid,m['apex'],-21.83],'pearl':[mid,m['pearl'],-21.83]}
    for k,s in [('L',-1),('R',1),('',0)]:
        x=mid+w*s
        for name in ['entry','round','leaves']:
            p[name+k]=[x,m[name],z+.01]
        p['arc'+k]=[x,m['arc'],z+.05]
        p['music'+k]=[x,m['music'],z+m['proj']+(m['bow'] if s==0 else 0)]
        p['floor'+k]=[x,0,z+.02]
        if not s: continue
        p['slab'+k]=[mid+s*(w*1.5+.2),m['slab'],z+m['cornice']]
        p['capital'+k]=[mid+.5*s*w,m['capital'],z+.23]
        p['prospect'+k]=[mid+s*m['prospectW'],m['prospect'],z-m['caseDepth']-.58]
        for name in ['tower','corn','low']:
            p[name+k]=[mid+s*m['casePos'],m[name],z-m['caseDepth']-(m['towerRecess'] if name=='tower' else 0)]
        p['eave'+k]=[mid+s*m['eaveW'],m['eave'],z-m['caseDepth']-.25]
    return p

def solve():
    n=len(PRIOR)
    initial=np.array(list(PRIOR.values()))
    def cameras(arr):return dict(zip(OBS,arr[n:-len(OBS)].reshape(-1,8)))
    def err(arr,report=False):
        ps=points(arr[:n])
        e=list((arr[:n]-initial[:,0])/initial[:,1])
        for (key,q),scale in zip(cameras(arr).items(),arr[-len(OBS):]):
            (w,h),p,obs=OBS[key]
            e.extend([(q[1]-p[1])/.10,q[5]/.025,(q[7]-p[7])/(160 if key in ['n4','n23'] else 7)])
            if key=='n7':e.append(max(0.,q[2]-25.02)/.15)
            if key in ['n4','n23']:e.extend([q[4]/.032])
            else:e.extend([(q[6]-p[6])/85,(q[2]-p[2])/4.5])
            # Two upright-corrected images have a different vertical scale.
            # None of the phone views uses this additional degree of freedom.
            e.append((scale-1)/(.18 if key in ['n4','n23'] else .0001))
            pred=project(q,(w,h),[ps[k] for k in obs])
            pred[:,1]=q[7]+(pred[:,1]-q[7])*scale
            diff=pred-np.array([r[:2] for r in obs.values()])
            sigma=[r[2] if len(r)>2 else 3 for r in obs.values()]
            e.extend((diff/np.array(sigma)[:,None]).ravel())
            if report:
                print(key,q.round(3),round(scale,4),len(diff),'rms',round(np.mean(np.sum(diff**2,axis=1))**.5,2))
                print({k:list(np.rint(d).astype(int).tolist()) for k,d in zip(obs,diff) if np.linalg.norm(d)>4})
        return e
    start=np.r_[initial[:,0],np.concatenate([v[1] for v in OBS.values()]),np.ones(len(OBS))]
    fit=least_squares(err,start,x_scale='jac',loss='soft_l1',f_scale=3.8,max_nfev=180)
    model=dict(zip(PRIOR,np.round(fit.x[:n],5).tolist()))
    err(fit.x,True)
    print(model)
    cams={k:list(v) for k,v in cameras(fit.x).items()}
    views={}
    for (k,q),scale in zip(cams.items(),fit.x[-len(OBS):]):
        w,h=OBS[k][0]; r=rotation(q)
        views[k]={'eye':q[:3],'target':list(q[:3]+r[2]*29),'up':list(-r[1]),'shift':1-2*q[7]/h,
                  'fov':float(2*np.degrees(np.arctan2(h/2,q[6]))),'w':w,'h':h,'scale':float(scale)}
    return {'dimensions':model,'cameras':cams,'views':views}
if __name__=='__main__':
    (BASE/'north.json').write_text(json.dumps(solve(),indent=2))
