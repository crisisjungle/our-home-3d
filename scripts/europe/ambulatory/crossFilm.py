#!/usr/bin/env python3
"""Camera and wall relief in the north-east bay. Video positions were
read by hand from the public player, not sampled as colour or artwork.
Rectification uses both verticals and the inclines of the copings.
Coordinates are in metres. Y is height, U is right from the choir.
A monocular fit under architectural priors is not measured geometry.
"""
from pathlib import Path
import json,os
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
here=Path(__file__).parent
film='https://www.youtube.com/watch?v=cOk9BnCo3ls&t='
fdata=[
["38:16–17",2296,{"foot":[[147,418],[349,439],[537,448],[811,477]],"ledge":[[152,163],[343,115],[520,71],[812,-5]],"lip":[[176,157],[342,107],[519,63]],"lipBase":[[171,156],[346,105],[515,61]],"base":[[347,408],[530,414]],"caseTL":[362,126],"caseTR":[494,92],"caseBL":[369,339],"caseBR":[505,336],"sillL":[343,342],"sillR":[535,341],"crest":[313,147],"towerL":[290,172],"towerR":[334,159],"plinthL":[284,321],"plinthR":[342,318],"faceL":[294,266],"faceR":[327,264],"crossT":[430,120],"crossB":[442,327],"robeL":[394,202],"robeR":[475,194],"robeLFoot":[427,280],"robeRFoot":[454,279],"slabTL":[692,139],"slabTR":[828,113],"slabBL":[702,316],"slabBR":[846,314],"smallTL":[128,236],"smallTR":[179,226],"smallBL":[129,269],"smallBR":[180,264],"light":[124,160]}],
["38:17a",2297,{"foot":[[145,419],[375,439],[545,450],[828,472]],"ledge":[[160,165],[356,116],[528,69]],"base":[[361,409],[544,417]],"caseTL":[370,122],"caseTR":[502,90],"caseBL":[376,339],"caseBR":[515,335],"sillL":[352,342],"sillR":[546,338],"crest":[320,146],"towerL":[297,172],"towerR":[341,157],"plinthL":[291,322],"plinthR":[349,318],"slabTL":[707,138],"slabTR":[849,110],"slabBL":[714,317],"slabBR":[864,313],"smallTL":[131,235],"smallTR":[185,225],"smallBL":[131,271],"smallBR":[186,265],"light":[129,161]}],
["38:17b",2297,{"foot":[[149,444],[397,474],[590,489]],"ledge":[[159,174],[370,122],[566,76]],"base":[[381,439],[583,455]],"caseTL":[392,130],"caseTR":[541,97],"caseBL":[394,361],"caseBR":[551,360],"sillL":[365,368],"sillR":[588,365],"crest":[334,151],"towerL":[310,183],"towerR":[357,166],"plinthL":[299,342],"plinthR":[363,340],"slabTL":[769,146],"slabBL":[776,348],"smallTL":[136,250],"smallTR":[185,240],"smallBL":[138,281],"smallBR":[186,276],"light":[126,167],"crossT":[469,122],"crossB":[478,353],"robeL":[422,214],"robeR":[515,203],"robeLFoot":[456,299],"robeRFoot":[488,298]}],
["38:20",2300,{"ledge":[[116,197],[351,151],[563,110],[871,54]],"caseTL":[374,164],"caseTR":[533,132],"caseBL":[369,409],"caseBR":[544,412],"sillL":[342,415],"sillR":[578,418],"crest":[310,180],"towerL":[282,216],"towerR":[336,204],"plinthL":[261,389],"plinthR":[338,384],"slabTL":[782,187],"slabBL":[792,397],"smallTL":[80,281],"smallTR":[140,262],"smallBL":[81,320],"smallBR":[139,308],"light":[75,192],"crossT":[457,159],"crossB":[457,402],"robeL":[411,253],"robeR":[506,242],"robeLFoot":[438,343],"robeRFoot":[477,343]}],
["38:21",2301,{"ledge":[[15,147],[318,109],[591,81],[872,47]],"caseTL":[354,124],"caseTR":[555,100],"caseBL":[345,412],"caseBR":[566,415],"sillL":[312,417],"sillR":[611,420],"crest":[266,140],"towerL":[229,178],"towerR":[301,167],"plinthL":[202,389],"plinthR":[296,384],"slabTL":[841,178],"slabBL":[860,421],"crossT":[451,127],"crossB":[456,405],"robeL":[396,232],"robeR":[516,224],"robeLFoot":[435,338],"robeRFoot":[482,337]}]
]
# Approximate masonry thickness / lip projection in this file measured
# from the wall, so 0 is the stone and >0 faces the visitor.
priors={
  'open':(1.067,.12),'low':(1.47,.13),'width':(1.37,.19),'depth':(.31,.105),
  'bertini':(-1.97,.26),'bertH':(2.49,.26),'bertW':(.544,.085),'bertY':(1.65,.19),
  'synod':(3.67,.48),'synW':(1.334,.18),'synH':(1.947,.24),'synY':(1.742,.19),
  'sforza':(-6.32,.49),'sfW':(1.198,.281),'sfH':(.545,.094),'sfY':(2.432,.43),
  'lightU':(-7.094,.379),'lightY':(4.47,.24),'lightD':(.376,.248),
  'ledge':(4.641,.061),'trim':(.348,.065),'foot':(.434,.093),
  'offset':(0,.089),
  'initial':(.652,.026),'hem':(.242,.027),'robe':(.569,.033)
}
def wall(q):
    Q=dict(zip(priors,q))
    w,y,g,D,e,p,f=[Q[k] for k in ('open','low','width','depth','ledge','trim','foot')]
    x,H,h,o=[Q[k] for k in ('bertini','bertH','bertW','bertY')]
    z=e-.213
    r=Q['robe']
    b={'baseL':[-g,f,D],'baseR':[g,f,D],'sillL':[-g-.057,y-.067,D+.029],'sillR':[g+.057,y-.067,D+.029],
       'caseTL':[-w,z,D],'caseTR':[w,z,D],'caseBL':[-w,y,D],'caseBR':[w,y,D],
       'crest':[x,o+H,.1],'towerL':[x-.74*h,o+.918*H,.13],'towerR':[x+.74*h,o+.918*H,.13],
       'plinthL':[x-h,o,.174],'plinthR':[x+h,o,.174],'faceL':[x-.607*h,o+.389*H,.135],'faceR':[x+.607*h,o+.389*H,.135],
       'light':[Q['lightU'],Q['lightY'],Q['lightD']]}
    for k,m,s in [('synod','slab','syn'),('sforza','small','sf')]:
        a=Q[k]
        for i,sign in [('L',-1),('R',1)]:
            for j,u in [('B',0),('T',1)]:
                b[m+j+i]=[a+sign*.5*Q[s+'W'],Q[s+'Y']+u*Q[s+'H'],.012]
    for k,s,t in [('crossT',0,.954),('crossB',0,.044),('robeL',-1,r),('robeR',1,r),
         ('robeLFoot',-.39,Q['hem']),('robeRFoot',.39,Q['hem'])]:
        b[k]=[(s*Q['initial']+.024)*w,y+(z-y)*t,D-.109]
    b['ledgeEnd']=[-6.338,e,p]
    for k in b:
        if k.startswith(('base','case','sill','cross','robe')):b[k][0]+=Q['offset']
    return b,e,p
cams=np.array([[4.21,1.566,5.37,.637,.128,-.015,627.],[4.104,1.566,5.29,.633,.128,-.016,627.],
 [3.82,1.58,4.976,.571,.151,-.015,627.],[3.05,1.58,4.537,.538,.201,-.009,627.],[1.738,1.58,4.359,.319,.21,-.001,627.]])
keys=list(priors)
def measure(k,obs,cam,b,e,p):
    xyz=np.array(list(b.values())+[[-6.11,e,p],[6.11,e,p],[-8,0.,0.],[8,0.,0.]])
    rot=Rotation.from_euler('YXZ',cam[3:6]).as_matrix()
    q=(xyz-cam[:3])@rot
    xy=q[:,:2]/q[:,2:]*[-cam[6],cam[6]]+[436.5,245.5]
    pts=dict(zip(b,xy))
    errors=[]
    if 'ledge' in obs:errors.append(('ledgeEnd',*(pts['ledgeEnd']-obs['ledge'][0]),6.26))
    for idx,sub in enumerate(['ledge','foot']):
        if sub not in obs:continue
        a=xy[-4+2*idx];h=xy[-3+2*idx]-a
        for X,Y in obs[sub]:
            errors.append((sub,(Y-a[1])-(X-a[0])*h[1]/h[0],0.,3.75))
    for name,v in obs.items():
        if name not in pts and name!='base':continue
        for key,read in ((('baseL',v[0]),('baseR',v[1])) if name=='base' else [(name,v)]):
            diff=pts[key]-read
            if key.startswith('case'):s=2.05
            elif key.startswith(('light','small')):s=6.75
            elif key.startswith(('robe','cross')):s=5.38
            else:s=3.53
            errors.append((key,*diff,s))
    return errors,rot
def solve():
    prior,sigma=np.array(list(priors.values())).T
    withheld=('robeLFoot','robeRFoot','faceL','faceR')
    def residual(par):
        survey=par[:len(keys)];c=par[len(keys):].reshape(-1,7)
        b,e,p=wall(survey)
        errors=[(survey-prior)/sigma,((c-cams)/[1.116,.071,.996,.29,.17,.068,127]).ravel(),
                np.diff(c[:,-1])/16,np.diff(c[:,1])/.056]
        for k,(_,_,obs) in enumerate(fdata):
            # Exclude the conoid at the foot of the final pier and the
            # sanctuary boundary. Walking frames must be in the aisle.
            u,_,d=c[k,:3]
            X=143.861+u*.7385-d*.6742
            Z=-12.737+u*.6742+d*.7385
            errors.append([max(0.,2.241-np.hypot(X-140.,Z+4.1))/.017,
                max(0.,141.46-X)/.017])
            errors.extend([x/s,y/s] for name,x,y,s in measure(k,obs,c[k],b,e,p)[0] if name not in withheld)
        # The plaque edge and capping physically meet the first casing
        # fillet on photos 3449 and 3452, and the ledge runs across both.
        P=dict(zip(keys,survey))
        errors.extend([(P['bertini']+P['bertW']+P['width']+.139-P['offset'])/.099,
            (P['sforza']-P['sfW']/2-P['lightU']-.254)/.138,(P['synH']/P['synW']-1.47)/.072,
            (P['bertH']/(2*P['bertW'])-2.088)/.135,(P['sfW']/P['sfH']-2.219)/.136])
        return np.hstack(errors)
    r=least_squares(residual,np.r_[prior,cams.ravel()],x_scale='jac',loss='soft_l1',f_scale=1.79)
    v=r.x[:len(prior)];C=r.x[len(prior):].reshape(-1,7)
    b,e,p=wall(v)
    print(dict(zip(keys,list(map(float,np.around(v,4))))))
    s,c=np.sin(.739896981),np.cos(.739896981)
    basis=np.array([[c,0,-s],[0,1,0],[s,0,c]])
    origin=[144.724-s*1.28,0.,-13.6825+c*1.28]
    def coords(a):return np.around(a,7).tolist()
    out=[]
    for k,(label,t,obs) in enumerate(fdata):
        q=C[k];err,R=measure(k,obs,q,b,e,p)
        eye=origin+basis@q[:3];R=basis@R
        checks=[x*x+y*y for key,x,y,_ in err if key in withheld]
        hold=np.sqrt(np.mean(checks)) if checks else None
        err=[v for v in err if v[0] not in withheld]
        rms=np.sqrt(np.mean([x*x+y*y for key,x,y,_ in err]))
        print(label,len(err),len(checks),round(hold,3) if hold else '-',round(rms,3),coords(q.round(3)),coords(eye.round(3)))
        if os.environ.get('DETAIL')==str(k):
            print(' '.join('%s=(%d,%d)'%(name,round(x),round(y)) for name,x,y,_ in err))
        out.append(dict(label=label,source=film+str(t)+'s',n=len(err),rms=round(float(rms),3),
            holdouts=len(checks),holdRms=None if not hold else round(float(hold),3),w=873,h=491,eye=coords(eye),target=coords(eye-6*R[:,2]),up=coords(R[:,1]),
            fov=round(float(np.degrees(2*np.arctan(245.5/q[-1]))),6)))
    dst=dict(wall=dict(zip(keys,coords(v))),stations=out)
    (here/'crossFilm.json').write_text(json.dumps(dst,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__':solve()
