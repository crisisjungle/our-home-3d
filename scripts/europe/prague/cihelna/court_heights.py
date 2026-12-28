"""The upper court. Joint IPR roof planes from 2009 topology and 2023 surface.

77079 includes the café, the lower wing and its long return into the courtyard.
The 2009 geometry near the party wall rises to the roof of the taller 76402.
Fit the lower roof independently. Keep the seam with the unmodified west
half of 77694 closed. The large accessory reliefs are
modelled separately. All samples enter both error reports.
"""
from pathlib import Path
import sys, json
import numpy as np
from scipy.linalg import solve
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import spsolve
from collections import Counter
from heights import surface, roofs

def section(code):
    ts = roofs(code)
    keep = ts[:, :, 1].min(1) > 9
    if code == '77694':
        keep &= ts[:, :, 0].max(1) > -105
    return ts[keep]

def trim(ts, samples, values, test, n=22):
    """Solve small, smooth vertical offsets on a conforming triangle lattice.

    Every pair of neighbouring faces shares its knots. Perimeter vertices
    stay in the plane of the corrected walls. Use a robust loss for this
    finer adjustment so it cannot turn an individual chimney into a hill.
    """
    edges = Counter()
    for t in ts:
        edges.update(tuple(sorted((tuple(a), tuple(b)))) for a,b in zip(t,np.roll(t,1,axis=0)))
    group, fixed, tables = {}, set(), []
    rows, cols, weights, neighbours = [], [], [], set()
    start = 0
    for t,q in zip(ts,samples):
        nodes = {}
        for i in range(n+1):
            for j in range(n+1-i):
                bary = np.array([n-i-j,i,j])
                p = tuple(np.rint((bary @ t)*100).astype(int))
                k = group.setdefault(p,len(group))
                nodes[i,j] = k
                for side in np.nonzero(bary == 0)[0]:
                    edge = tuple(sorted(tuple(a) for a in np.delete(t,side,axis=0)))
                    if edges[edge]==1:
                        fixed.add(k)
                for s in [(i-1,j),(i,j-1),(i-1,j+1)]:
                    if s in nodes:
                        neighbours.add(tuple(sorted([k,nodes[s]])))
        tables.append(list(nodes.values()))
        for u,v in q[:,1:]*n:
            i,j = int(u),int(v)
            a,b = u-i,v-j
            rows.extend([start]*3)
            cols.extend([nodes[i+1,j],nodes[i,j+1]])
            if a+b<=1:
                cols.append(nodes[i,j])
                weights.extend((a,b,1.-a-b))
            else:
                cols.append(nodes[i+1,j+1])
                weights.extend((1.-b,1.-a,a+b-1.))
            start+=1
    count=len(group)
    A=coo_matrix((weights,(rows,cols)),shape=(len(values),count)).tocsr()
    links=sorted(neighbours)
    D=coo_matrix((np.tile([1.,-1.],len(links)),(np.repeat(np.arange(len(links)),2),
                 np.array(links).ravel())),shape=(len(links),count)).tocsr()
    bias=np.full(count,.42)
    bias[list(fixed)]=1e9
    penalty=(D.T@D)*1.48+diags(bias)
    r=np.zeros(count)
    for k in range(7):
        weight=1./(1.+((values-A@r)/.089)**2)
        weight[(np.abs(values)>.39)|test]=0.
        B=A.T@diags(weight)
        r=spsolve(B@A+penalty, B@values)
    mm=np.rint(1000*r).astype(int)
    assert not mm[list(fixed)].any()
    return A@mm*.001,dict(n=n,offsets=mm[np.array(tables)].tolist())

def outline(verts, table):
    """Keep the long edge straight. Intersect it with the existing gable
    and short eave, and extend the latter up to the yard-facing slope.
    Only move the high edge of the roof, never the cadastral footprint.
    """
    def edge(a, b):
        length = np.linalg.norm(b-a)
        e = (b-a)/length
        n = np.array([-e[1],e[0]])
        u = np.arange(1.,length-.8,.51)[:,None,None]
        v = np.linspace(-1.,1.04,231)
        x,z = np.moveaxis(a + u*e + v[:,None]*n, -1, 0)
        y = surface(x,z,table)
        distance = np.where(y > 12.2,v,-10.).max(1)
        assert abs(distance).max() < .95
        value = np.median(distance)
        print('77079 eave',len(distance),'sections, median offset',round(value,4))
        return n, value
    a,b,c,d,e = np.array([[-94.95,-214.85],[-106.95,-183.4],[-101.4,-180.85],
                          [-93.65,-188.4],[-90.3,-210.35]])
    m, s = edge(a,b)
    n, t = edge(b,c)
    moves = [(a, (e-a) * (s/(m@(e-a)))), (b, solve(np.array([m,n]),[s,t])),
             (c, (d-c) * (t/(n@(d-c))))]
    shifts = np.zeros((len(verts),2))
    for at, shift in moves:
        match = (np.linalg.norm(verts[:,[0,2]] - at,axis=1)<.001)&(verts[:,1]>13.)
        assert np.count_nonzero(match)==1
        shifts[match] = shift
    return np.rint(1000*shifts).astype(int)

def fit(code, table, *, section=section, surface=surface):
    ts = section(code)
    verts, index = np.unique(ts.reshape(-1, 3), axis=0, return_inverse=True)
    keys = [','.join(map(str,np.rint(p*100).astype(int))) for p in verts]
    moves = outline(verts,table) if code=='77079' else np.zeros((len(verts),2),int)
    verts[:,[0,2]] += moves * .001
    ts = verts[index.reshape(-1,3)]
    design, levels, check, samples = [], [], [], []
    for ids, base in zip(index.reshape(-1, 3), ts):
        plan = base[:, [0, 2]]
        x, z = np.mgrid[plan[:, 0].min():plan[:, 0].max():.086,
                         plan[:, 1].min():plan[:, 1].max():.086]
        grid = np.c_[x.ravel(), z.ravel(), np.ones(x.size)]
        bary = grid @ np.linalg.inv(np.c_[plan, np.ones(3)])
        points = bary[bary.min(1) > .001]
        x, _, z = (points @ base).T
        samples.append(points)
        levels.append(surface(x, z, table))
        check.extend((np.floor(x/.79) + 3*np.floor(z/.79)) % 5 == 0)
        C = np.zeros((len(x), len(verts)))
        C[:, ids] = points
        design.append(C)
    matrix = np.vstack(design)
    y = np.concatenate(levels)
    check = np.array(check)
    original = verts[:, 1]
    h = original.copy()
    fixed = (verts[:,0] < -105.) if code == '77694' else np.zeros(len(h), bool)
    for _ in range(20):
        weights = np.minimum(.066 / np.maximum(.005, np.abs(matrix @ h - y)), 1.)
        weights[check] = 0.
        A = matrix[:, ~fixed]
        W = A.T * weights
        free = y - matrix[:,fixed] @ original[fixed]
        h[~fixed] = solve(W@A + .71*np.eye(A.shape[1]), W@free + .71*original[~fixed], assume_a='pos')
    if code == '77694':
        h[verts[:,0] > -103.] = np.median(h[verts[:,0] > -103.])
    h = h.round(3)
    r,knots = trim(ts,samples,y-matrix@h,check)
    for name, mask in [('train', ~check), ('held', check)]:
        print(code, name, int(mask.sum()))
        for candidate in (matrix@original, matrix@h, matrix@h+r):
            err = np.abs(candidate[mask] - y[mask])
            print('   p50, p90, p95 (m)', np.percentile(err, [50, 90, 95]).round(4),
                  'within 20 cm', float(np.mean(err <= .2).round(4)))
    corners = {k:int(round(v*1000)) for k,v in zip(keys,h)}
    plan = {k:xy.tolist() for k,xy in zip(keys,moves) if xy.any()}
    return dict(corners=corners,plan=plan,**knots)

if __name__ == '__main__':
    table = np.load('heightBank.npz')['y'].astype('f4') * .001
    members=['77079', '77694']
    heights = {code: fit(code, table) for code in members}
    Path(sys.argv[1]).write_text(json.dumps(heights,separators=(',',':'))+'\n')
