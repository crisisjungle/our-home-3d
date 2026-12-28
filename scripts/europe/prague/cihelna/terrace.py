"""Solve entrance arches and six bearings from the public Bricks terrace.
Two centres, one focal length at each centre. The six angles refer to crops of the same two panoramas, not different dates.
Only traced landmarks, never panorama imagery, are saved here.
"""
import json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
PRAGUE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PRAGUE))
from registration import project

axis=[-78.1,-153.05],[-61.9,-166.3]
landmarks = {
    14:[(19,157,367),(17,335,369),(15,481,371),(13,603,373),(11,715,375)],
    21:[(21,65,373),(19,241,373),(17,395,374),(15,537,376),(13,655,377),(11,770,379)]
}
# left and right spring, apex (Y only: the maximum in screen space is
# not generally the projection of the curve midpoint).
arches={
  14:{0:(1173,366,1275,359,337)},
  15:{0:(410,381,469,370,353),1:(517,369,619,359,339),2:(705,351,930,332,304),3:(1164,311,None,None,None)},
  16:{2:(None,None,104,307,None),3:(377,325,652,347,295)},
  21:{},
  22:{0:(858,318,1365,264,224)},
  23:{0:(None,None,511,314,223),1:(719,322,945,339,288),2:(1047,344,1177,353,314),3:(1243,355,1325,363,333)}
}
withheld={
  14:{0:(1192,381,1267,378)},
  15:{0:(422,387,468,386),1:(534,382,613,381),2:(724,375,926,367),3:(1186,355,None,None)},
  16:{2:(None,None,95,352),3:(393,364,635,375)},
  22:{0:(883,357,1322,319)},
  23:{0:(52,333,493,347),1:(721,358,922,366),2:(1049,373,1148,376),3:(1248,377,1305,380)}
}
angles=[(-149.5,-.2),(-79.,0.),(-7.,-1.),(-157.,.3),(-90.,-3.),(-18.,-2.)]
default = np.array([2.568,6.067,9.294,12.361]+[.948]*4+[6.293]*4+[.296])
def projectpx(p,xyz):
    return project(p,np.array(xyz))[0]+[176.,119.5]
def at(u,y,v):
    a,b=axis
    e=np.subtract(b,a)
    e/=np.linalg.norm(e)
    x,z=a+u*e+v*np.array([-e[1],e[0]])
    return [x,y,z]
def frames(r):
    result={}
    for idx,i in enumerate(arches):
        start=13+(4 if i>=21 else 0)
        first=21+3*idx
        result[i]=np.r_[at(*r[start:start+3]),r[first:first+3],r[start+3]]
    return result
def pairs(a):
    return [np.array(row) for row in zip(*a)]
def residual(p,rows):
    xyz,uv,scale=pairs(rows)
    return ((projectpx(p,xyz)-uv)/scale).ravel()
def rays(model,i,bridge):
    m=[]
    for slot,x,y in landmarks.get(i,[]):
        m.append([bridge[slot],[x,y],[2.4,2.4]])
    for j,(x0,y0,x1,y1,top) in arches[i].items():
        for s,x,y in ((-1,x0,y0),(1,x1,y1)):
            if x is not None:
                m.append([at(model[j]+s*model[4+j],model[8+j]-model[12],-.33),
                          [x,y],[8,8]])
        if top is not None:
            m.append([at(model[j],model[8+j],-.33),[0,top],[np.inf,7]])
    return m
def check_transoms(r,visible=False):
    # On an oblique ray the slab edge or the leading jamb hides a
    # corner of the glass. Intersect their three planes explicitly.
    a,b=axis
    e=np.subtract(b,a)
    e/=np.linalg.norm(e)
    out=[]
    for i,p in frames(r).items():
        for j,(x,y,m,n) in withheld.get(i,{}).items():
            for s,u,v in ((-1,x,y),(1,m,n)):
                if u is not None:
                    outer=r[j]+s*r[j+4]
                    inner=outer-s*.076
                    xz=p[[0,2]]-a
                    u0=xz@e
                    v0=xz@np.array([-e[1],e[0]])
                    front=outer+(outer-u0)*.172/(v0+.33)
                    oak=inner+(inner-u0)*.068/(v0+.434)
                    point=min([inner,front,oak],key=lambda x:s*x) if visible else inner
                    xyz=at(point,5.748,-.502)
                    uv=projectpx(p,[xyz])[0]
                    out.append([i,j,s,*np.round(uv-[u,v],2)])
    return np.array(out)
def solve(bridge,report=True):
    local=[11.295,5.472,3.652,530.854,3.565,5.541,2.828,525.555]
    r0=np.r_[default,local,np.array([[*v,0.] for v in angles]).ravel()]
    sig=np.r_[[.123]*4,[.054]*4,[.084]*4,.04,[1.519,.19,1.32,25]*2,[22.,4.,.48]*6]
    def fun(r):
        err=[(r-r0)/sig,[(r[16]-r[20])/4.2]]
        for p,i in zip(frames(r).values(),arches):
            err.append(residual(p,rays(r,i,bridge)))
        return np.concatenate(err)
    r=least_squares(fun,r0,max_nfev=120).x
    if report:
        print('door stations, half-widths, apex, rise',np.round(r[:13],3))
        print('cameras u,y,d and focal lengths',np.round(r[13:21],3))
        for i,p in frames(r).items():
            xyz,uv,scale=pairs(rays(r,i,bridge))
            e=(projectpx(p,xyz)-uv)[np.isfinite(scale)]
            print('view',i,len(e),'coordinates rms',round(np.mean(e*e)**.5,2))
        for source,err in [('prior widths at the same cameras',check_transoms(np.r_[default,r[13:]])),
                           ('prior visible limits',check_transoms(np.r_[default,r[13:]],True)),
                           ('new glass corners',check_transoms(r)),
                           ('new visible glass limits',check_transoms(r,True))]:
            xy=err[:,3:]
            print(source,len(xy),'transom points median / rms / max',
                  np.percentile(np.linalg.norm(xy,axis=1),[50,100]).round(2)[0],
                  round(np.mean(np.sum(xy**2,axis=1))**.5,2),
                  round(np.linalg.norm(xy,axis=1).max(),2))
    return r


def output(path):
    art=json.loads((PRAGUE.parent/'bridge.json').read_text())
    bridge={e['slot']:[e['centerXZ'][0],e['railCenter'][1],e['centerXZ'][1]] for e in art}
    r=solve(bridge)
    views={}
    for i,p in frames(r).items():
        _,look,up=project(p,[p[:3]+.01])
        views[i]=dict(eye=p[:3].round(5).tolist(),target=(p[:3]+look*10).round(6).tolist(),
                      up=up.round(7).tolist(),fov=round(2*np.degrees(np.arctan(407.5/p[-1])),6))
    data=dict(rise=round(r[12],4),
              row=np.stack([r[:4],r[4:8],r[8:12]],axis=1).round(4).tolist(),
              views=views)
    Path(path).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    output(sys.argv[1])
