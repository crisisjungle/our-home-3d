"""Join the west return, the café and the lane behind the museum.

Generate one manifold of triangles for rendering and walking. Sample the
ground under the narrow wings on both sides of the passage. Mask the canopy,
shop fronts and eave shadows with a loose ground prior. Keep wall returns
and the two seams with court.js fixed. Heights use the 184.76 m datum.
"""
import json,sys
from pathlib import Path
from collections import Counter
import numpy as np
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator,NearestNDInterpolator
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from heights import surface
from plates import AXES

def axes(name):
    a,b = np.array(AXES[name])
    e = (b-a)/np.linalg.norm(b-a)
    return a,e,np.array([-e[1],e[0]])

def at(k,u,v):
    a,e,n = axes(k)
    return a+u*e+v*n

def street(u,v):
    # The two ends of the road are the measured eave intersections
    # of 103/3. Use exactly the frames consumed by the client.
    origin=Path(__file__).resolve().parents[4]/"web/europe/prague/cihelna"
    if __name__=='__main__':origin=Path(sys.argv[1]).parent
    roof=json.loads((origin/'corner.json').read_text())
    p=np.array(roof['point'])[roof['eave']][:,[0,2]]
    a,b=p[1:]
    e=(b-a)/np.linalg.norm(b-a)
    return a+u*e+v*np.array([-e[1],e[0]])

# Include a little overlap behind the recessed plaster, only below it.
boundary = np.array([
    at('Q1',0.,19.4), at('Q1',10.64,19.4),
    at('W4',-.02,-.281), at('W4',4.,-.487), at('W2',10.7,-.743),
    at('W3',20.8,-.643), [-79.25,-207.75], [-75.65,-200.557],
    [-82.25,-193.7], [-79.9,-191.35], [-82.6,-188.5],
    [-108.72434,-173.85646],[-108.14273,-179.34814],at('W5',5.31,-.674),
    at('W5',10.545,-.674),
    at('W5',10.579,0.931),
    at('W5',20.153,0.942),
    at('W7',47.366,14.18),
    at('W7',43.639,8.241),
    at('W7',40.834,6.998),
    at('W5',5.177,11.333),
    at('W7',33.43,-1.079),
    at('W5',3.131,7.544),
    at('W5',10.573,2.266),
    at('W7',35.405,7.198),at('W7',-1.79,6.72),at('W7',-1.789,-1.079),
    # Meet the retaining bed below the six steps at its change of grade.
    at('Q1',11.115,19.4-(19.4-2.398)*(11.115-10.64)/(16.482-10.64)),
    # Fan the ground across the two garden enclosures to the far wall.
    at('W7',10.252,6.879),at('W7',10.252,17.838),
    at('W7',48.8,17.864),at('W7',28.574,17.86),
    street(10.26,-.924),street(29.315,-.983),street(29.297,9.678),
    street(50.628,-1.824),street(50.628,8.791),
])
regions = [[0,1,2,3],[0,3,4,10],[4,5,6,7,8],[4,8,9,10],[1,11,12,2],[1,13,11],
           [13,14,15,23,11],[11,23,19,12],[12,19,20,21,22],[15,16,17,18,23],[23,18,19],[19,24,20],[20,24,28,25,26,21],[1,27,13],
           [28,24,31,29],[24,19,31],[19,18,31],[18,17,31],[17,30,31],[28,32,25],[32,33,25],[25,33,34,26],[33,35,36,34]]
# Fixed boundary conditions include the pavement crown, street threshold,
# wing ends and retaining bed under the hedge at the turn down to the river.
base = np.array([7.028,7.26,7.297,7.169,7.104,7.034,6.00,6.157,7.046,6.968,6.9,7.671,7.441,7.892,
    7.872,7.833,7.761,7.418,7.456,7.461,7.319,7.413,7.446,7.735,7.419,6.09,6.185,7.068,6.587,6.865,7.588,7.385,6.113,5.107,5.115,4.18,4.069])
anchors = [[-78.1,-204.8,5.981],[-80.17,-200.73,6.477],[-82.21,-199.76,6.786],
    [-83.22,-198.43,6.928],[-84.64,-199.83,6.912],[-86.3,-199.88,7.049],
    [-87.428,-197.51,7.095],[-90.13,-192.52,7.091],[-88.79,-190.71,7.013],
    [-85.71,-192.21,7.012],[-97.6,-180.1,7.068],[-99.26,-176.71,7.112]]

def tie_in():
    """Intersect the street end with every original ground facet.
    Keep those breakpoints so that two dissimilar triangulations share
    a truly continuous profile all the way across the lane.
    """
    from hill_ipr import data
    blob,meta,start=data()
    g=meta['meshes']['terrain']
    xyz=np.frombuffer(blob,dtype='<i2',count=3*g['count'],offset=start+g['pos']).reshape(3,-1)
    xyz=xyz.cumsum(1,dtype=np.int16).T/[g['scale'],100,g['scale']]
    index=np.frombuffer(blob,dtype='<u4',count=g['length'],offset=start+g['ind'])
    index=index.cumsum(dtype='u4').reshape(-1,3)
    a=boundary[35]
    b=boundary[36]
    S=np.s_[:,[0,2]]
    near=np.all((xyz[S]>np.minimum(a,b)-21)&(xyz[S]<np.maximum(a,b)+21),axis=1)
    index=index[near[index].any(1)]
    axis=(b-a)/np.linalg.norm(b-a)
    side=np.array([axis[1],-axis[0]])
    length=np.linalg.norm(b-a)
    rows=[]
    for i,j in set(tuple(sorted((int(i),int(j))))for e in index for i,j in zip(e,np.roll(e,1))):
        p,q=xyz[[i,j]]
        w,h=(p[[0,2]]-a)@side,(q[[0,2]]-a)@side
        if (w<0)==(h<0):continue
        v=p+(q-p)*(w/(w-h))
        rows.append([(v[[0,2]]-a)@axis,v[1]])
    t,y=np.array(sorted(rows)).T
    assert t.min()<=0 and t.max()>=length
    # The original kerbs have up to three coincident heights. Keep the
    # road level at the crossing and reinstate the surveyed upstands
    # in gardenLane.js and pavement.js. Merely sorting the heights makes
    # the interpolation on one side slope towards the wrong surface.
    values=[];knots=[];steps=[]
    for d in np.unique(t.round(6)):
        at=abs(t-d)<.000001
        levels=y[at]
        knots.append(d)
        values.append(levels.min())
        if 0<d<length and np.ptp(levels)>.002:
            steps.append([d-1.824,float(np.ptp(levels))])
    assert np.allclose(steps,[[.13846,.04460],[7.18020,.11452]],atol=.00004),steps
    t=np.array(knots)
    y=np.array(values)
    y[t-1.824<steps[0][0]-.0001]-=steps[0][1]
    y[t-1.824>steps[1][0]+.0001]-=steps[1][1]
    marks=t[(t>.001)&(t<length-.001)]
    print('Street junction',len(marks),'grade changes')
    return (a+axis*marks[:,None]),(t,y,axis)

def domain(split):
    groups,faces = {},[]
    def record(p):
        p=tuple(np.round(p,6))
        return groups.setdefault(p,len(groups))
    for region in regions:
        p = boundary[region]
        ix=[]
        for a,b in zip(p,np.roll(p,-1,axis=0)):
            n=int(np.ceil(np.linalg.norm(b-a)/1.068))
            line=np.linspace(a,b,n,endpoint=False)
            if np.array_equal(a,boundary[35])and np.array_equal(b,boundary[36]):
                line=np.vstack([line,split])
                line=line[np.argsort((line-a)@(b-a))]
                line=line[np.r_[True,np.linalg.norm(np.diff(line,axis=0),axis=1)>.0001]]
            ix.extend(record(x) for x in line)
        g=np.mgrid[p[:,0].min():p[:,0].max():.977,p[:,1].min():p[:,1].max():.983].reshape(2,-1).T
        for a,b in zip(p,np.roll(p,-1,axis=0)):
            n=np.array([a[1]-b[1],b[0]-a[0]])
            assert np.min((p-a)@n)>-1e-6, (region, a,b, np.round((p-a)@n,3))
            g=g[(g-a)@n>.487*np.linalg.norm(n)]
        ix=np.array(ix+[record(row) for row in g])
        grid=np.array(list(groups))[ix]
        triangles=ix[Delaunay(grid).simplices]
        p=np.array(list(groups))[triangles]
        areas=np.linalg.det(p[:,1:]-p[:,:1])
        faces.extend(triangles[areas>1e-5])
    p=np.array(list(groups))
    t=np.array(faces)
    cnt=Counter(tuple(sorted((a,b)))for f in t for a,b in zip(f,np.roll(f,1)))
    assert min(cnt.values())==1 and max(cnt.values())==2
    assert len(p)-len(cnt)+len(t)==1
    return p,t,np.array(sorted(cnt))

def fit(table):
    split,contact=tie_in()
    p,t,edges=domain(split)
    initial=LinearNDInterpolator(np.vstack([np.c_[boundary,base],anchors])[:, :2],
                                  np.r_[base,np.array(anchors)[:,2]])(p)
    outside=~np.isfinite(initial)
    if outside.any():
        # Boundary points snapped to the nearest micron can be just
        # beyond Qhull's strict half-plane test.
        initial[outside]=NearestNDInterpolator(boundary,base)(p[outside])
    assert np.isfinite(initial).all()
    a,e,n=axes('W3')
    u,d=(p-a)@e,(p-a)@n
    behind=(u>12.35)&(d<3.42)&(d>-.85)
    drop=np.maximum(0.,u[behind]-12.35)
    initial[behind]=7.097-.018*drop-.313*np.clip((d[behind]+.29)/3.71,0.,1.)*np.minimum(1.,drop/6.1)
    # The centre strip falls to the bend behind 548/4. Three of its
    # transverse sections contain a parked car. Avoid fitting to its roof.
    a,e,n=axes('W7')
    along,offset=(p-a)@e,(p-a)@n
    lane=(along<35.409)&(offset>=-1.08)&(offset<7.283)
    initial[lane]=np.interp(along[lane],[-1.79,0,7,13,19,25,31,35.4],
                            [6.101,6.205,6.465,6.687,6.929,7.151,7.322,7.416])
    garden = (offset>=6.7)&(along>10.08)
    initial[garden] = np.interp(along[garden],[10,17,22,25,31,36.9,43,48.7],
                           [6.699,6.958,7.057,7.263,7.373,7.414,7.48,7.581])
    p0=street(0.,0.)
    line=street(1.,0.)-p0
    cross=street(0.,1.)-p0
    station=(p-p0)@line
    depth=(p-p0)@cross
    exterior=(station>.218)&(depth>=-1.762)&(depth<10.025)
    initial[exterior]=np.interp(station[exterior],[.217,5,9,12,16,20,24,29.35,37,44,50.628],
                               [6.518,6.388,6.207,6.04,5.82,5.633,5.434,5.116,4.728,4.382,4.059])
    known=np.zeros(len(p),bool)
    for j,k in [(0,1),(1,2),(10,0),(5,6),(2,3),(3,4),(11,12),(1,27),(27,13),(1,13),(13,11),(2,12),(13,14),(15,16),(16,17),(17,30),(30,31),(31,29),(29,28),(28,32),(32,33),(33,35),(35,36),(36,34),(34,26),(26,21),(21,22),(22,12)]:
        a=boundary[j]
        b=boundary[k]
        e=(b-a)/np.linalg.norm(b-a)
        w=((p-a)@e)/np.linalg.norm(b-a)
        ix=(np.abs((p-a)@[-e[1],e[0]])<.00001)&(w>=-1e-5)&(w<=1.00001)
        w=np.clip(w[ix],0.,1.)
        initial[ix]=base[j]*(1.-w)+base[k]*w
        known|=ix
    rim=abs(station-50.628)<.00001
    initial[rim]=np.interp((p[rim]-boundary[35])@contact[2],contact[0],contact[1])
    theta=np.arange(20)*np.pi*.1
    delta=(.33*np.c_[np.cos(theta),np.sin(theta)])[None,:,:]
    a=p[:,None,:]+delta
    vals=surface(a[:,:,0],a[:,:,1],table)
    # pavement.js adds the upstand separately. In the scan this is a
    # ramp, and the pavement at the entrance has since been repaired.
    pavement=(along>9.8)&(offset>5.42)&(offset<6.826)
    vals[pavement]-=np.clip((offset[pavement,None]-5.42)*.149,0.,.102)
    vals[exterior]-=np.clip((1.32-depth[exterior,None])*.081,0.,.097)
    accepted=abs(vals-initial[:,None])<.179
    cnt=np.sum(accepted,axis=1)
    value=(vals*accepted).sum(1)/cnt.clip(min=1)
    strength=cnt/4
    strength[behind]=0
    bias=np.where(known,1.e7,np.where(behind,6.,1.))
    w=1/np.linalg.norm(p[edges[:,0]]-p[edges[:,1]],axis=1)
    D=coo_matrix((np.c_[w,-w].ravel(),(np.repeat(np.arange(len(edges)),2),
          edges.ravel())),shape=(len(edges),len(p))).tocsr()
    height=spsolve(.317*D.T@D+diags(bias+strength),bias*initial+strength*value)
    area=.5*np.linalg.det((p[t][:,1:]-p[t][:,:1])).sum()
    border=boundary[[0,1,27,13,14,15,16,17,30,31,29,28,32,33,35,36,34,26,21,22,12,2,3,4,5,6,7,8,9,10]]
    assert abs(area-.5*sum(np.linalg.det([a,b]) for a,b in zip(border,np.roll(border,-1,axis=0))))<.001
    print('Passage',len(p),'points',len(t),'faces',round(area,4),'m²')
    print('fixed',known.sum(),'accepted',cnt.sum(),'of',vals.size)
    print('max edge grade',round(abs(D@height).max(),4))
    xyz=np.c_[p[:,0],height,p[:,1]].round(6)
    assert np.max(abs(xyz[rim,1]-initial[rim]))<.000002
    return dict(loops=regions,bounds=boundary.round(6).tolist(),vertices=xyz.tolist(),faces=t.tolist())

if __name__=='__main__':
    table=np.load('heightBank.npz')['y'].astype('f4') * .001
    result=fit(table)
    Path(sys.argv[1]).write_text(json.dumps(result,separators=(',',':'))+'\n')
