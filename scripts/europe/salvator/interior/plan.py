"""Interior station fit from dated archival and municipal references."""
import argparse
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares
from math import pi
# Bedřich Wachsmann – Plan A, 1887. Staletá Praha 39 (2023), p. 81, fig. 9.
# Separate picture coordinates for both rows of pier centres (x,y in px).
P=np.array([[[508.97,65.09],[508.91,139.52]],[[465.38,65.42],[465.45,139.92]],
 [[422.24,65.84],[422.09,140.37]],[[378.91,66.17],[378.94,140.71]],
 [[334.13,66.43],[334.41,140.54]],[[256.02,66.70],[256.36,141.03]],
 [[225.86,66.61],[226.38,141.08]],[[196.97,66.75],[196.93,140.95]],
 [[167.0,66.72],[167.,140.83]]])
U=(555.-P[:,:,0].mean(1))
PITCH=(259.336-220.81178)/U[4:6].mean()
AX=U*PITCH
# The tower windows on the east capture stand above the flanking chapels.
# Photographs give heights. The 1887 and 1892 decoration studies give
# height ratios only, as their colour and several ornaments were replaced.
INIT={
 'nave':(5.006,.138),'cross':(4.561,.159),
 'impost':(5.735,.428),'arch':(8.142,.433),
 'gallery':(9.228,.383),'rail':(10.397,.382),'capital':(11.48,.582),
 'apex':(16.181,.612),'vault':(18.092,.783),'drum':(20.611,.623),
 'fane':(12.719,.702),
}
def points(g):
    q={}
    def pair(k,x,y,z):
        q[k+'L']=[x,y,-z];q[k+'R']=[x,y,z]
    n=g['nave'];r=g['cross'];u=4.593
    for j,x in enumerate(AX[:5]):
        pair('base%d'%j,x,0,n)
        pair('p%d'%j,x-.702,g['impost'],n)
        pair('rail%d'%j,x,g['rail'],n)
        pair('cap%d'%j,x,g['capital'],n)
    for j,(x,y)in enumerate(zip(AX,AX[1:])):
        if j>3:break
        pair('a%d'%j,(x+y)*.5,g['arch'],n)
        q['boss%d'%j]=[(x+y)*.5,g['vault'],0]
    for j,x in enumerate(AX[4:6]):
        d=x-1.06
        pair('cross%d'%j,d,g['capital'],r)
        q['apex%d'%j]=[d,g['apex'],0]
    for j,x in enumerate(AX[6:9]):
        pair('choir%d'%j,x,g['capital'],u)
        q['arc%d'%j]=[x,g['apex']-.386,0]
    q['drum']=[AX[5]-.461,g['drum'],0]
    pair('step',AX[5]-.461,g['drum'],2.141)
    pair('pane',AX[5]-.524,25.997,1.394)
    q['fane']=[63.831,g['fane'],0]
    pair('flank',62.153,g['fane'],2.966)
    q['tab']=[62.662,2.487,0]
    pair('alta',AX[5]-.957,6.42,6.48)
    return q

SHOTS={
 'in6':([1160,776],[14.18,1.65,-.503,2.224,17.327,-.414,888],{
  'p2L':[78,167],'p3L':[255,379],'p3R':[919,382],
  'a2L':[170,118],'a2R':[1031,140],'a3L':[298,315],'a3R':[859,321],
  'cross0L':[351,226],'cross0R':[786,232],'apex0':[558,61],
  'cross1L':[407,367],'cross1R':[674,371],'apex1':[544,242],
  'stepL':[490,158],'stepR':[601,158],
  'arc0':[534,297],'fane':[523,439],'flankL':[472,440],'flankR':[572,440],
  
 }),
 'in27':([1160,773],[11.13,1.623,-.308,.883,23.31,-.478,934],{
  'p2L':[191,418],'p2R':[944,412],'p3L':[309,552],'p3R':[839,546],
  'a1L':[51,79],'a1R':[1079,74],'a2L':[266,359],'a2R':[878,354],
  'a3L':[348,485],'a3R':[800,487],
  'cross0L':[400,397],'cross0R':[749,394],'apex0':[569,258],
  'cross1L':[456,512],'cross1R':[681,511],'apex1':[570,395],
  'stepL':[524,321],'stepR':[620,322],
  'boss3':[571,158],'arc0':[562,467],
  'fane':[564,571],'flankL':[512,576],'flankR':[613,575],
 }),
 'in34':([626,939],[12.,1.695,-.523,1.,27.,-.4,758],{
  'p3L':[80,659],'p3R':[550,657],
  'a2L':[29,493],'a2R':[574,479],
  'a3L':[119,609],'a3R':[499,607],
  'cross0L':[158,538],'cross0R':[454,530],'apex0':[307,421],
  'cross1L':[210,637],'cross1R':[402,630],'apex1':[307,539],
  'stepL':[272,478],'stepR':[347,477],
  'boss3':[307,329],'boss2':[299,173],
  'fane':[311,689],'flankL':[265,695],'flankR':[347,691],
 }),
}
def axes(camera):
    x,y,z,a,b,c,f=camera
    a,b,c=np.array([a,b,c])*pi/180
    F=np.array([np.cos(a)*np.cos(b),np.sin(b),np.sin(a)*np.cos(b)])
    R=np.array([-np.sin(a),0,np.cos(a)])
    U=np.cross(R,F)
    return np.array([x,y,z]),F,R*np.cos(c)-U*np.sin(c),U*np.cos(c)+R*np.sin(c)
def project(points,camera,size):
    eye,F,R,U=axes(camera)
    r=np.array(points)-eye
    return np.array(size)*.5+camera[-1]*np.c_[r@R,-r@U]/(r@F)[:,None]
def reproj(g,q,cam,size,m):
    pr=project([q[key]for key in m],cam,size)
    # The apparent crown of a lateral arch viewed from the aisle
    # is a perspective tangent rather than its geometric midpoint.
    for i,k in enumerate(m):
        if not (len(k)==3 and k[0]=='a' and k[1].isdigit()):continue
        j=int(k[1])
        lo=AX[j]+.715;hi=AX[j+1]-(1.116 if j==3 else .715)
        mid=(lo+hi)*.5;r=hi-mid
        a=np.linspace(.45,2.56,97)
        x=mid-r*np.cos(a)
        y=g['impost']+(g['arch']-g['impost'])*np.sin(a)
        z=np.full_like(y,g['nave']*(1 if k[-1]=='R' else -1))
        p=project(np.c_[x,y,z],cam,size)
        n=np.argmin(p[:,1])
        if 0<n<len(x)-1:
            L,M,R=p[n-1:n+2]
            alpha=.5*(L[1]-R[1])/(L[1]+R[1]-2*M[1])
            pr[i]=M+.5*(R-L)*alpha+.5*(L+R-2*M)*alpha**2
        else:pr[i]=p[n]
    return pr

def fit():
    n=len(INIT);start,tol=np.array(list(INIT.values())).T
    cams=np.array([a for _,a,m in SHOTS.values()])
    def unpack(v):return dict(zip(INIT,v[:n])),v[n:].reshape((-1,7))
    def err(v,report=False):
        g,c=unpack(v);q=points(g)
        out=[(v[:n]-start)/tol,((c-cams)/np.array([2.123,.16,.617,4.,6.,1.133,63.])).ravel()]
        out.append(np.array([(g['apex']-g['capital']-g['cross'])/.209,(g['vault']-g['apex']-.279)/.372,
           (g['gallery']-g['arch']-.624)/.162,(g['rail']-g['gallery']-1.132)/.095]))
        for cam,(name,(size,_,m))in zip(c,SHOTS.items()):
            delta=reproj(g,q,cam,size,m)-np.array(list(m.values()))
            out.append(delta.ravel()/5.286)
            if report:
                print(name,len(m),'rms',round(np.linalg.norm(delta)/np.sqrt(len(m)),2),cam.round(3))
                print(' '.join(f'{k}:{x:.1f},{y:.1f}'for k,(x,y)in zip(m,delta)if np.hypot(x,y)>8.))
        return np.concatenate(out)
    v=least_squares(err,np.r_[start,cams.ravel()],x_scale='jac',loss='soft_l1',f_scale=1.6).x
    g,c=unpack(v);err(v,True)
    print(' '.join(f'{k}:{v:.4f}'for k,v in g.items()))
    return g,c

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[3]/'web/europe/salvator/interior'
def generate():
    g,c=fit()
    frames=[]
    q=points(g)
    for cam,(name,(size,_,marks)) in zip(c,SHOTS.items()):
        pos,F,R,U=axes(cam)
        residual=reproj(g,q,cam,size,marks)-np.array(list(marks.values()))
        rms=np.linalg.norm(residual)/np.sqrt(len(marks))
        frames.append({'key':name+'L','eye':pos.round(7).tolist(),
            'target':(pos+F*19).round(7).tolist(),'up':U.round(8).tolist(),
            'size':size,'fov':round(2*np.arctan2(size[1]/2,cam[6])*180/pi,7),
            'marks':len(marks),'rmsPx':round(rms,4)})
    plan={k:round(v,6)for k,v in g.items()}
    # Transverse scale from the 1887 width of 148 px and the IPR
    # transept extent near the eastern pair of piers (22.8 metres).
    transverse=22.8/148
    pier=np.mean(P[:,1,1]-P[:,0,1])*transverse/2
    plan.update({'axes':AX.round(6).tolist(),'pier':round(pier,5),
       'centre':round(np.mean(AX[4:6]),6),'outer':10.716,
       'choir':4.593,'window':25.997,'apse':round((555-114.19)*PITCH,6)})
    return {OUT/'plan.json':plan,HERE/'views.json':frames}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true')
    arg=parser.parse_args()
    for filename,payload in generate().items():
        if arg.write:filename.write_text(json.dumps(payload,indent=2)+'\n')
        else:assert json.loads(filename.read_text())==payload,'Registration output changed'
