"""Cihelná 103/3. Correct two roof planes and their returns.

Use 2009 IPR triangle indices only within the roof of this parcel. Several
tiny slivers encode a single earlier dormer. Merge its footprint back into
the slope before looking for the dormers on the more recent survey.
"""
from pathlib import Path
import json,sys
import numpy as np
from scipy.linalg import solve
from plates import AXES,axis
from heights import surface
from hips import fit_hips
from court_heights import trim,section

def outline(table,k):
    p,q=AXES[k]
    e,n,L=axis(p,q)
    u=np.arange(1.4,L-1.04,.1)
    d=np.arange(-1.54,1.98,.013)
    points=p+u[:,None,None]*e+d[None,:,None]*n
    h=surface(points[:,:,0],points[:,:,1],table)
    # Use the outward drop below the last row of tiles at the drip edge.
    y=d[np.argmax(h<14.51,axis=1)]
    ok=np.ones(len(y),bool)
    for _ in range(5):
        slope,bias=np.polyfit(u[ok],y[ok],1)
        ok=abs(y-(u*slope+bias))<.178
    print(k,int(ok.sum()),len(y),'eave',round(bias,3),round(bias+slope*L,3))
    assert ok.mean()>.88
    return np.array([p+n*bias,q+n*(bias+slope*L)])

def build(table):
    t=section('76699')
    assert len(t)==70
    assert np.allclose(t[23],[[-109.7,20.46,-213.2],[-120.5,14.86,-206.55],[-103.45,14.86,-207.15]])
    missing=sorted([*range(7,29),45,48,*range(61,68)])
    F,E=outline(table,'X1'),outline(table,'X2')
    v=F[1]-F[0];w=E[1]-E[0]
    k=np.linalg.solve(np.stack([v,-w],1),E[0]-F[0])
    F[1]=E[0]=F[0]+k[0]*v
    outside=[[-125.75,14.86,-206.4],[-103.45,14.86,-207.15],[-101.8,14.86,-236.15]]
    # The western rake meets the roof of the adjoining property.
    # Its two subdivisions must survive the change in pitch.
    gable=[outside[0],[-124.95,17.66,-209.85],[-124.5,19.21,-211.8],[-124.35,19.8,-212.45]]
    corner=t[23,0]
    front=[[q,p,corner] for p,q in zip(gable,gable[1:])]
    front.append([outside[0],outside[1],corner])
    # A short upstand on the courtyard return disappears when the
    # old triangular pitch is interpolated straight to the roof behind.
    # Follow the change of level on the section just beyond dormer 14.
    start,ridge,end=t[7]
    toe=start+(end-start)*((-223.427-start[2])/(end[2]-start[2]))
    step=[toe[0],16.748,toe[2]]
    toe[1]=15.379
    fold=[-113.457,16.761,-223.427]
    peak=t[8,0]
    valley=[[start,ridge,fold],[start,fold,toe],[step,fold,end],
            [peak,end,fold],[peak,fold,ridge]]
    ts=np.concatenate([valley,t[9:11],front,t[24:29],t[45:46]])
    old,indices=np.unique(ts.reshape(-1,3),axis=0,return_inverse=True)
    indices=indices.reshape(-1,3)
    assert np.all(np.cross(ts[:,1]-ts[:,0],ts[:,2]-ts[:,0])[:,1]>.01)
    xyz=old.copy()
    def index(p):
        return int(np.flatnonzero(np.all(abs(p-old)<.001,axis=1))[0])
    for key,pt in zip(outside,[*F,E[1]]):
        xyz[index(key),[0,2]]=pt
    fixed=old[:,2]<-219.
    fixed[index(outside[-1])]=False
    A=[];levels=[];samples=[];test=[]
    for ix in indices:
        p=xyz[ix][:,[0,2]]
        x,z=np.mgrid[p[:,0].min():p[:,0].max():.072,p[:,1].min():p[:,1].max():.072]
        uv=np.c_[x.ravel(),z.ravel(),np.ones(x.size)]@np.linalg.inv(np.c_[p,np.ones(3)])
        uv=uv[uv.min(1)>.001]
        assert len(uv)>2
        samples.append(uv)
        m=np.zeros((len(uv),len(old)))
        m[:,ix]=uv
        A.append(m)
        x,z=(uv@p).T
        levels.append(surface(x,z,table))
        test.extend((np.floor(x/.79)+3*np.floor(z/.79))%5==0)
    A=np.vstack(A);y=np.concatenate(levels)
    test=np.asarray(test)
    original=xyz[:,1].copy()
    h=original.copy()
    J=A[:,~fixed]
    b=y-A[:,fixed]@original[fixed]
    for _ in range(24):
        weight=np.minimum(1.,.061/np.maximum(.001,abs(A@h-y)))
        weight[test]=0.
        W=J.T*weight
        h[~fixed]=solve(W@J+np.eye(J.shape[1])*.61,W@b+.61*original[~fixed],assume_a="pos")
    # Continuous horizontal string course and gutter, per the street elevation.
    eave=[index(p)for p in outside]
    h[eave]=np.median(h[eave])
    xyz[:,1]=h
    xyz=xyz.round(4)
    r,knots=trim(xyz[indices],samples,y-A@xyz[:,1],test,29)
    for name,mask in [('fit',~test),('hold',test)]:
        print(name,int(mask.sum()))
        for c in [A@original,A@h,A@xyz[:,1]+r]:
            err=abs(c-y)[mask]
            print('p50, p95',np.round(np.percentile(err,[50,95]),4),'20cm',round(float(np.mean(err<=.2)),4))
    keys={','.join(str(q) for q in np.rint(100*p).astype(int)):i for i,p in enumerate(old)}
    print("gable",[index(p)for p in gable],"corner",index(corner),"eave",eave)
    return dict(corners=keys,upstand=[index(p)for p in [start,toe,fold,step,end]],point=xyz.tolist(),faces=indices.tolist(),drop=missing,
                eave=eave,hips=fit_hips(xyz,eave,table),ridge=[[index(gable[-1]),index(corner)],
                [index(corner),index(outside[1])],[index(corner),index([-109.3,20.38,-227.1])]],
                **knots)

if __name__=='__main__':
    table=np.load("heightBank.npz")["y"].astype('f4')*.001
    output=build(table)
    Path(sys.argv[1]).write_text(json.dumps(output,separators=(',',':'))+'\n')
