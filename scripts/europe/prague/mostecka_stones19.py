"""Dated material polygons on the IPR terrain, Mostecká, 17 August 2019.

Source readings in the complete 1920 × 2888 view by Jakub Hałun (CC BY-SA
4.0). The grid crossings, lozenge centres and paint endpoints are in image
pixels. Use the same inverse rays as park19.py and walk19.py. No offsets
to the measured terrain, no photo projection at render time.
"""
import argparse
from functools import lru_cache
from pathlib import Path
import numpy as np
import shapely as sh
import mostecka_corner as corner
import mostecka_grade as grade
from mala_terrain import Patch
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent/'roofline'))
from angles import fit19, view_rays, project, CENTRE19

S=[
(489,2862),(500,2836.5),(512.5,2811.5),(524.3,2787.5),(535.8,2764),(546,2741),(557.2,2719),(567.5,2697),(577.2,2676),(586,2657.5),
 (545.4,2839),(558,2814),(569,2791),(581,2767.5),(611.8,2699.7),(619.5,2679.6),(627.4,2659),
 (689.5,2515),(711.1,2472),(718,2457.7),(725,2442.3),(732,2428),(739,2414),(745,2401),(751,2388),(758,2374.2),
 (662.5,2470),(684,2454.5),(689,2440.5),(695,2426.4),(715,2387),(669,2412),(675.8,2398),(682.4,2385.3)]
N=[(1094.7,2689),(1095.3,2679),(1095.7,2669.8),(1096.7,2660.1),(1096.9,2650.8),(1097,2641.5),(1097.3,2632.8),(1097.4,2624.2),(1098,2615.6),(1099.3,2607.1),
(1115.8,2689),(1116,2679),(1116,2669.7),(1116.8,2660.2),(1117,2650.8),(1117.8,2641.5),(1118.5,2632.7),(1118.8,2624),
(1137,2689.3),(1137.1,2679),(1137.7,2669.7),(1137.9,2660),(1138,2650.7),(1138.1,2641.6),(1138.1,2632.6),(1138.3,2624.6),(1139.2,2616),
(1142.7,2397.2),(1142.2,2391),(1141.7,2385),(1140.9,2379),(1140.1,2373.3),(1139.2,2367.4),(1123.6,2397.2),(1123.4,2391),(1123.4,2384.9),(1123.8,2378.9)]

def lines():
 return dict(
  Bn=[(918,2877),(930,2803),(940,2730),(949,2660),(958,2603),(973,2539),(980,2488),(987,2436),(997,2370),(1003,2335),(1013,2284),(1018,2250)],
  Bn2=[(1042,2188),(1045,2146),(1049,2094),(1061,2068),(1067,2034),(1072,2010),(1080,1955)],
  Yr=[(919,2883),(1005,2883)],Br=[(918,2877),(1009,2878)],
  Bs=[(677,2886),(691,2850),(703,2819),(734,2720),(766,2637),(791,2560),(818,2504),(753,2503)],
  Wr1=[(969,2666),(1020,2725)],Wr2=[(969,2723),(1019,2665)],
  Wl1=[(777,2396),(850,2395),(854,2385)],Wl2=[(873,2280),(893,2280),(895,2275)],Wl3=[(848,2226),(911,2225),(914,2220)],
  Wl4=[(934,2130),(944,2130),(947,2125)],Wl5=[(950,2091),(958,2091),(961,2086)],Wl6=[(964,2021),(983,2021),(985,2015)],
  Wl7=[(970,2009),(979,2019)],Wl8=[(949,2016),(959,2010)],
  Wl9=[(989,1990),(995,1990),(997,1987)],
  drain=[(896,2648),(905,2648),(904,2658),(896,2658)]
 )

ORIGIN=np.array([-391.05,-88.25])
DIRECTION=np.array([-17.4,-5.45])
DIRECTION/=np.linalg.norm(DIRECTION)
BASIS=np.array([DIRECTION,[-DIRECTION[1],DIRECTION[0]]])
POSE=fit19()[0]

@lru_cache
def terrain():
    return Patch((-532,-144,-380,-78))

def camera(uv):
    ray=view_rays(POSE,uv)
    dist=(9-POSE[1])/ray[:,1]
    for _ in range(13):
        points=POSE[:3]+ray*dist[:,None]
        y=terrain().sample(points[:,[0,2]])
        dist=(y-POSE[1])/ray[:,1]
    return (POSE[:3]+ray*dist[:,None])[:,[0,2]]

def plane(xz):return (np.array(xz)-ORIGIN)@BASIS.T
def world(p):return ORIGIN+np.array(p)@BASIS

def register(label,train,along,across,checks):
    a=np.column_stack((np.ones(len(train)),along,across))
    # A mark seen at a steep angle cannot be treated as a face-on
    # square. Fit two independent axes on the measured pavement.
    stations=plane(camera(train))
    coef=np.linalg.lstsq(a,stations,rcond=None)[0]
    def residual(obs,uv):
        xz=world(uv@coef)
        y=terrain().sample(xz)
        d=project(POSE,np.column_stack([xz[:,0],y,xz[:,1]]),CENTRE19)-obs
        errors=np.linalg.norm(d,axis=1)
        return [len(d),round(float(np.mean(errors**2)**.5),3),round(float(max(errors)),3)]
    rows=np.array([[1,i,j] for x,i,j in checks])
    check=residual([x for x,i,j in checks],rows)
    print(label,'pitch',np.linalg.norm(coef[1:],axis=1).round(4),
          'V0 (n, RMS, max)',residual(train,a),'held',check)
    return coef[0],np.linalg.inv(coef[1:])

@lru_cache
def grids():
    near=register('south near',S[:10]+[S[10],S[16]],
                  list(range(10))+[1,9],[0]*10+[1,1],
                  [(a,i,1)for a,i in zip(S[11:16],[2,3,4,7,8])])
    row=[(a,i,1)for a,i in zip(S[17:26],[17,*range(20,28)])]
    row+=[(a,i,0)for a,i in zip(S[27:31],[21,22,23,26])]
    row+=[(a,i,-1)for a,i in zip(S[31:],[24,25,26])]
    test=[2,6,10,14]
    coordinates=zip(*(r for i,r in enumerate(row) if i not in test))
    far=register('south far',*coordinates,[row[i] for i in test])
    north=register('north',N[:27]+N[27:33],
                   [*range(10),*range(8),*range(9),*range(38,44)],
                   [0]*10+[1]*8+[2]*9+[2]*6,
                   [(a,i,1) for a,i in zip(N[33:],range(38,42))])
    return near,far,north

def area(s,e,l,r):
    return sh.Polygon(world([[s,l],[s,r],[e,r],[e,l]]))

def paint():
    data=lines()
    def stripe(name,width):
        return sh.LineString(camera(data[name])).buffer(width/2,cap_style='flat',join_style='mitre')
    # The right-hand run is interrupted by loading traffic. The old
    # diagonal strokes remain faintly visible within the blue line.
    blue=sh.union_all([stripe('Bn',.101),stripe('Bn2',.097),stripe('Br',.083)])
    thin=stripe('Yr',.064)
    worn=sh.union_all([stripe('Wr1',.079),stripe('Wr2',.081),stripe('Wl7',.076),stripe('Wl8',.074)])
    whites=sh.union_all([stripe('Wl'+str(n),.086) for n in [1,2,3,4,5,6,9]])
    bright=sh.LineString(camera(data['Bs'][:3])).buffer(.101/2,cap_style='flat')
    # Ink codes live on a separate dated mesh and never leak into the
    # January or May views. Keep the physical kerb as the outer limit.
    return [(2,blue.union(bright)),(3,stripe('Bs',.084)),(-1,thin),(4,worn),(1,whites)]


def regions():
    whole,old=corner.regions()
    panels=[]
    south=area(2.22,39.88,-5.6,-.018)
    north=area(2.6,39.84,7.6,14.5)
    fresh=area(2.4,86.4,-.06,10.846)
    road=[]
    for key,shape,ink,edge in old:
        if key in ('diamond','cross','saxonGrid'):
            for name,mask in [('south19',south),('north19',north)]:
                part=shape.intersection(mask)
                if part.area>.000001:panels.append((name,part,0,None))
                shape=shape.difference(mask)
        if key=='setts':
            road.append(shape.intersection(fresh))
            shape=shape.difference(fresh)
        panels.append((key,shape,ink,edge))
    street=sh.union_all(road)
    drain=camera(lines()['drain'])
    print('Measured road',round(street.area,3),'drain XYZ')
    print(np.column_stack([drain[:,0],terrain().sample(drain),drain[:,1]]).round(5))
    assert street.contains(sh.Polygon(drain))
    for ink,profile in paint():
        part=street.intersection(profile)
        print('Ink',ink,'m²',round(part.area,3))
        assert part.area>.004
        street=street.difference(profile)
        panels.append(('road19',part,ink,None))
    panels.append(('road19',street,0,None))
    for name in ['south19','north19']:
        print(name,round(sum(p.area for k,p,*_ in panels if k==name),3))
    assert abs(sum(q.area for key,q,_,_ in panels)-whole.area)<.003
    return whole,panels


def surface(key,x,y,z,edge,steep,ink):
    if key=='road19':
        item=corner.surface('setts',x,y,z,edge,steep,0)
        return (*item[:5],round(item[5]*.655),ink)
    if key not in ('south19','north19'):
        return corner.surface(key,x,y,z,edge,steep,ink)
    pos=plane([x,z])
    near,far,north=grids()
    if key=='south19':
        # Two courses per repeat of the rectified G7 threshold. Give
        # the two directions a smooth join across the partially hidden run.
        p=np.clip((pos[0]-12.8)/7.9,0.,1.)
        t=p*p*(3-2*p)
        a,b=(1-t)*(pos-near[0])@near[1]+t*(pos-far[0])@far[1]
        u,v=.5*a-.006,.5*b+.012
        shade=198
    else:
        # Turn the measured two-tone square stone sample through 45°.
        # A single diamond spans two half units in the repeat.
        a,b=(pos-north[0])@north[1]
        u,v=.25+.5*(a+b),.75+.5*(a-b)
        shade=204
    return (round(x,5),round(y,5),round(z,5),round(u,5),round(v,5),shade,ink)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    args=parser.parse_args()
    args.directory.mkdir(parents=True,exist_ok=True)
    grids()
    grade.KEYS=(*grade.KEYS,'bankMosaic','south19','north19','road19')
    grade.OUT=args.directory
    grade.regions=regions
    grade.surface=surface
    grade.main()
    (args.directory/'paving.bin').replace(args.directory/'paving19.bin')
