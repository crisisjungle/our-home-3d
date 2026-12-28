"""Anchor the upper survey to the height of the capital and tie.
Keep the original rays and depths of the marble survey. The fitted
registration is a change of plane coordinates, not a new depth map.
"""
from survey import *
obs={69:[[218.5,173.6],[431.2,165.9]],70:[[158.6,100.5],[380.8,122.9]],81:[[231.8,58.],[557.8,54.6]]}
tie={69:[[260,214],[396,208]],70:[[195,151],[337,162]],81:[[294,129],[519,129]]}
def adjust(tieHeight=23.74,d=9.6,stretch=1.,show=False):
 def fun(t,verbose=False):
    a=t[:-6];C,F,P=decode(a)
    A=t[-6:].reshape(2,3)
    err=list(errors(a))
    for i,p in C.items():
        px=project(p,A)
        T=project(p,[[-3.,tieHeight,d],[3.,tieHeight,d]])
        dy=np.polyval(np.polyfit(*T.T,1),np.array(tie[i])[:,0])-np.array(tie[i])[:,1]
        if verbose:print('lamp',i,(px-obs[i]).round(2),dy.round(2))
        err.extend((px-np.array(obs[i])).ravel()/(4.7 if i==81 else 1.52))
        err.extend(dy/((4.3 if i==81 else 1.8)*stretch))
    err.extend([*((project(eastEye(),corners(F))[1]-[57.5,56])/2.214)])
    for j,B in enumerate(A):
        err.extend((B-[(j*2-1)*4.205,24.217,11.785 if j==0 else 11.487])/[.34,.16,.151])
    for i,j,x,y,k in epipoints():
        z=epi(C[i],C[j],x[k],y[k])
        err.extend(np.arctan(z/.68))
    return np.array(err)
 a=np.r_[np.ravel([reference()[0][i]for i in C0]),reference()[1],np.ravel(list(json.loads((here/'survey.json').read_text())['points'].values()))]
 t=least_squares(fun,np.r_[a,-3.9,24.34,11.58,4.,24.34,11.3],ftol=1e-7)
 s=t.x[:-6]
 C,F,P=decode(s)
 print('cost',t.cost,'eye',np.round(C[81],3));print(F.round(4),project(eastEye(),corners(F))[[1,4,5]].round(2));print('lamps',t.x[-6:].round(3))
 if show:fun(t.x,True);check(s)
 return t.x

def refinement(a0):
    C,F=reference()
    a=a0[:-6]
    P,G,_=decode(a)
    # Chart at z = 11.7 stays registered to the 2018 exposure.
    x,y=np.meshgrid(np.linspace(-4.43,4.43,17),np.linspace(0,23.76,21))
    pts=np.stack([x,y,np.full_like(x,11.7)],-1).reshape(-1,3)
    v=back(P[81],project(C[81],pts),11.7)
    H=cv.findHomography(pts[:,:2],v[:,:2])[0]
    q=np.c_[pts[:,:2],np.ones(len(v))]@H.T
    print('max chart fit discrepancy (cm)',np.max(np.abs(q[:,:2]/q[:,2:]-v[:,:2]),axis=0)*100)
    return H

def registered(c,X,H):
    u=project(reference()[0][81],X)
    v=back(reference()[0][81],u,11.7)
    b=np.c_[v[:,:2],np.ones(len(v))]@H.T
    M=c[:3]
    a=(X[:,2]-M[2])/(11.7-M[2])
    return np.column_stack([(b[:,:2]/b[:,2:]-M[:2])*a[:,None]+M[:2],X[:,2]])

def align(a,lim=1):
    B,F,P=decode(a[:-6])
    H=refinement(a)
    C,_=reference()
    report={}
    for i in (82,83,84,72,73):
        x,y=cross(81,i)
        X,s=at(C[81],x)
        good=(s>.695)&(np.abs(X[:,0])<4.12)
        X=registered(B[81],X[good],H);y=y[good]
        m=np.arange(len(X))%5!=1
        z=C[i].copy()
        z[2]-=.6
        z[4]+=.025
        z[6]*=.975
        w=W[i]
        def cost(c):
            same=np.array([])if i!=73 else (c[:3]-B[72][:3])/[.11,.108,.177]
            return np.r_[((project(c,X[m])-y[m])*800/w).ravel(),same,
                  (c-z)/[.32,.17,.79,.094,.076,.019,.059*w,.037*w,.039*w,.039]]
        b=least_squares(cost,z,f_scale=.984 if i!=73 else 1.53,loss='cauchy').x
        e=np.linalg.norm(project(b,X)-y,axis=-1)
        print(i,b.round(4),len(e),np.percentile(e[~m],[50,90]).round(2))
        report[str(i)]={'stats':[int(sum(m)),int(sum(~m)),*np.round(np.percentile(e[~m],[50,90]),3).tolist()]}
        B[i]=b
    B[65]=C[65]
    return dict(cameras={str(i):v.round(10).tolist() for i,v in B.items()},lampMeasurements=np.round(a[-6:],4).tolist(),chart=H.tolist(),check=report)
if __name__=='__main__':
    a=adjust()
    obj=align(a)
    (here/'register.json').write_text(json.dumps(obj,indent=2)+'\n')
