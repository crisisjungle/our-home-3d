"""Western doors of sv. Mikuláš, Malá Strana. Local data only.

Run from the Prague survey directory containing zps/ZPS_KR.gpkg.
The plan uses depth measured westward from the wall datum, not the
elevation field. The latter exceeds the church floor on the north step.
"""
from pathlib import Path
import json
import sys
import numpy as np
from scipy.interpolate import PchipInterpolator

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE.parent),str(HERE.parent.parent/'ambulatory')]
from mala_zps import rows,KINDS

OUT=HERE.parents[3]/'web/europe/westgate/plan.json'
YAW=np.deg2rad(1.65)
BOUNDS=(-632,-179,-625,-147)
NORTH=[100020799300,100020799299,100025746655]
CENTRE=[100021066100,100021066101,100021066098,100021066099,100021066097]
HEAD=[100025818500,100025667514,100025978894,100025847737,100025631764,100025879907]
SOUTH=[100025746640,100025883296,100025824920,100025841685,100026038378,100025705740,100021066102]

def survey():
    lines={}
    wanted=set(NORTH+CENTRE+HEAD+SOUTH)
    kinds={300:'building edge',310:'partition'}
    old=KINDS.copy()
    try:
        KINDS.update(kinds)
        for _,i,g,_ in rows('KR',BOUNDS,list(kinds.values())):
            if i not in wanted:continue
            p=np.array(g.coords)
            x,z=p[:,0]+625.27,p[:,1]+163.36
            c,s=np.cos(YAW),np.sin(YAW)
            lines[i]=np.array([z*c-x*s,-x*c-z*s]).T
    finally:
        KINDS.clear()
        KINDS.update(old)
    assert set(lines)==wanted
    return lines

def blend(inside,outside,first=0):
    """Match the two measured arcs by distance along each arc."""
    def arc(points):
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
        t/=t[-1]
        return t,PchipInterpolator(t,points)
    t,a=arc(inside)
    v,b=arc(outside)
    s=np.sort(np.r_[t,v,np.linspace(0,1,35)])
    s=s[np.r_[True,np.diff(s)>.006]]
    s[-1]=1
    return [a(s)*(1-k)+b(s)*k for k in (np.arange(9)-first)/(8-first)]

def north(r):
    outer=np.vstack([r[NORTH[0]][1],r[NORTH[1]][::-1]])
    # The partial inner arc is near the third nosing, not the doorstep.
    # IPR 2023 at u=-10.71 gives 18.50 / 18.27 / 17.57 m at d=2.2/3/5.
    inner=r[NORTH[2]][2:-1]
    arc=blend(inner,outer,2)
    # Trim the two extrapolated ends where the curve returns behind a jamb.
    return [a[:a[:,0].argmax()+1] for a in arc]

def centre(r):
    # The northern ends turn behind the architrave. Only the forward
    # envelope is exposed. A shorter lowest step ends at the centre seam.
    inner=np.vstack([r[k][:-1] for k in HEAD])[3:-3]
    outer=np.vstack([r[k][:0:-1] for k in CENTRE]+[r[CENTRE[-1]][:1]])
    # Offset kerb terminations at the two joints are singular at this scale.
    # Keep the shorter north rise and the longer south curve separately.
    smooth=outer[[0,1,3,4,6,7,8,9,10,11]]
    arc=blend(inner,smooth)
    # The last stone ends approximately square to the previous one.
    # Retain the measured change of depth at the joint and regularise
    # the 36 mm reverse cut so the front can be queried as d(u).
    a=arc[-1]
    arc[-1]=np.vstack([a[a[:,0]<-1.89],outer[4],[-.079,outer[5,1]],outer[6],a[a[:,0]>.03]])
    return arc

def south(r):
    # The first three front edges continue the measured pitch and are
    # checked against the IPR 2023 centreline. The diagonal to the guard
    # is a vertical return, shown in V134 and in the 2023 height break.
    a,b,c,d,e,f,g=[r[k][::-1] for k in SOUTH[:-1]]+[r[SOUTH[-1]]]
    l=a[1]-b[2]
    out=[]
    for i in range(3,0,-1):
        left=a[1]+l*i
        right=a[2]+np.array([-l[0],a[2,1]-b[3,1]])*i
        out.append(np.array([[left[0]-.4,1.18],left,right,[right[0]+.74,1.21]]))
    # The 2008 partition lines extend across a laterally falling surface.
    # Stop them at the diagonal masonry and fold the three exposed ends
    # back to it. The narrow outer stone dies into the descending paving.
    out.extend([
      np.vstack([a[:3],[13.56,1.98]]),
      np.vstack([b[:-1],[14.03,2.29]]),
      np.vstack([c[:-1],[14.59,2.55]]),
      np.vstack([d[:3],[12.99,4.52],[15.035,3.005]]),
      np.vstack([e[:3],[13.17,4.907],[13.24,4.19]]),
      np.vstack([f[:3],[13.53,5.288],[13.615,3.92]]),
      np.vstack([g[:2],[12.74,5.723],[14.49,5.225],[14.59,3.32]]),
      np.vstack([[12.70,5.725],g[2],[15.07,2.81]])])
    return out

def plan():
    r=survey()
    return [north(r),centre(r),south(r)]

if __name__=='__main__':
    stair=plan()
    for table in stair:
        for i,ring in enumerate(table):
            v=ring.round(3)
            assert np.all(np.diff(v[:,0])>0),(i,v[np.flatnonzero(np.diff(v[:,0])<=0)])
        print(len(table),sum(map(len,table)),round(table[-1][:,1].max(),3))
    data=[[row.round(3).tolist() for row in table] for table in stair]
    OUT.write_text('[\n'+',\n'.join('[\n'+',\n'.join(json.dumps(row,separators=(',',':')) for row in table)+'\n]' for table in data)+'\n]\n')
