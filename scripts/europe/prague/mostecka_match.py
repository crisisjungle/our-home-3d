"""Solve four rectilinear stills and two independently timed video views.
Distances in metres, Euler angles and vertical FOV in degrees. The input
points are hand-read jambs, sills and cornices in the named source frames.
Run from the Prague scratch directory. Never export broadcast pixels.
"""
import json
import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
from mostecka_art import OUT

walls={p['name']:p for p in (json.loads(line.strip().rstrip(',')) for line in
                            (OUT/'images.js').read_text().splitlines() if line.startswith('  {'))}

def point(key,u,v,d=.114):
    r=walls['house'+str(key)] if isinstance(key,int) else walls[key]
    p=np.array(r['line']).reshape(-1,2)
    edges=np.diff(p,axis=0);width=np.linalg.norm(edges,axis=1)
    n=u*.001*sum(width); i=min(len(edges)-1,np.searchsorted(width.cumsum(),n))
    dx,dz=edges[i]/width[i]
    x,z=p[i]+np.array([dx,dz])*(n-sum(width[:i]))+np.array([-dz,dx])*d
    return x,r['eave']-(r['eave']-r['floor'])*v*.001,z
def station(u,y,d=-.115):
    dx,dz=np.array([-49.12,-7.62])/np.hypot(49.12,7.62)
    return (-487.83+dx*u+dz*d,y,-118.96+dz*u-dx*d)
def project(q,pts,center):
    x,y,z,theta,beta,f,roll=q
    a,b=np.deg2rad((theta,beta));c,s=np.cos(a),np.sin(a);u,v=np.cos(b),np.sin(b)
    view=np.array([[c*u,v,s*u],[-s,0,c],[-c*v,u,-s*v]])
    depth,rise,tilt=view@(np.array(pts)-q[:3]).T
    k=np.deg2rad(roll);R=np.array([[np.cos(k),-np.sin(k)],[np.sin(k),np.cos(k)]])
    actual=R@np.array([rise,-tilt])/np.maximum(1.,depth)*f
    return actual.T+center
def pose(q,w,h):
    x,y,z,t,p,f,r=q
    a,b=np.deg2rad([t,p])
    target=[x+12*np.cos(a),y+12*np.tan(b),z+12*np.sin(a)]
    return dict(eye=q[:3].round(5).tolist(),target=np.round(target,5).tolist(),fov=round(2*np.rad2deg(np.arctan(h/2/f)),4),roll=round(r,4))
def solve(name,w,h,ties,start):
    center=np.array([w/2,h/2]);q0=np.array(start)
    pts=np.array([a for a,b in ties]);rgb=np.array([b for a,b in ties])
    def res(q):
        error=(project(q,pts,center)-rgb).ravel()
        if name.startswith('ct'):
            return np.r_[error,(q-q0)*[.45,12,.5,.04,.1,.004,1.5]]
        return np.r_[error/w*1000,(q-q0)*[.4,14,.4,.04,.09,.004,1.8]]

    lo=[-560.,8.42,-171.,-180.,0.,350.,-8.]
    hi=[-324.,13.5,-79.6,180.,55.,5100.,8.]
    if name=='s55':hi[0]=-337.48
    if name in ('e2','u0'):lo[1]=12.135
    q0=np.clip(q0,lo,hi)
    if name.startswith('ct'):
        q=least_squares(res,q0,loss='soft_l1',f_scale=5.).x
    else:
        q=least_squares(res,q0,bounds=(lo,hi),loss='soft_l1',f_scale=18.5).x
    residual=project(q,pts,center)-rgb
    de=np.linalg.norm(residual,axis=1)
    rms=np.mean(de*de)**.5
    print(name,w,h,'px',len(ties),'ties, RMS',round(rms,2),'px, maximum',round(max(de),2),'px')
    return pose(q,w,h),pose(q,w,w*680/1152)


def arc(name):
    ties=[]
    if name=='e2':
        anchors=[
        (0,27.96,1833,393),(0,15.972,1842,1549),(0,10,1835,2127),
        (.53,13.352,1851,1748),(3.098,15.168,2021,1604),(5.666,13.352,2201,1741),
        (.53,10,1851,2121),(5.666,10.141,2201,2138),
        (7.497,13.41,2358,1729),(10.198,15.187,2626,1543),(12.899,13.41,2864,1722),
        (12.899,10.27,2856,2189),
        (14.088,13.542,3057,1705),(16.437,15.223,3375,1455),(18.785,13.542,3792,1672),
        (14.088,10.32,3057,2190),(18.785,10.415,3795,2221)]
        ties.extend([(point(21,290,-356),(1241,797)),(point(21,0,0),(1050,1199)),
                                                        (point(21,440,660),(1342,1756)),(point(21,588,660),(1484,1751)),
                                                        ((-486.434,31.274,-117.955),(1750,29)),
                                                        ((-490.113,18.681,-128.86),(868,1050)),
                                                        ((-489.219,13.33,-128.738),(792,1719)),
                                                        ((-483.01,9.736,-116.45),(1557,2130)),
                                                        ((-466.83,9.267,-111.47),(1165,2097))])
        ties.extend((point('pet',u,617),(x,y))for u,x,y in [(125,1986,1362),(191,2078,1346),(354,2345,1315),(417,2466,1292),
                                (526,2651,1261),(592,2802,1235),(722,3088,1189),(783,3237,1172),(895,3540,1128),(966,3761,1082)])
        initial=[-505.7,12.55,-133.72,48.,14.,2511.,0.]
        dims=(3840,2560)
    else:
        anchors=[(0,27.96,505,349),(0,15.972,473,1036),(0,10,445,1397),(19.676,27.96,1536,153),(19.676,15.972,1594,1014),(19.676,10.55,1619,1380),
        (.53,13.352,478,1201),(3.098,15.168,601,1075),(5.666,13.352,719,1197),
        (.53,10,465,1380),(5.666,10.141,706,1393),
        (7.497,13.41,788,1195),(10.198,15.187,935,1072),(12.899,13.41,1103,1181),
        (12.899,10.27,1113,1396),
        (14.088,13.542,1205,1178),(16.437,15.223,1357,1048),(18.785,13.542,1514,1171),
        (14.088,10.32,1206,1392),(18.785,10.415,1517,1390)]
        ties.extend([(( -486.434,31.274,-117.955),(452,146)),(point(21,735,-365),(301,450)),
                                                            ((-483.01,9.736,-116.45),(239,1328))])
        ties.extend((point('pet',u,617),(x,y))for u,x,y in [(125,580,955),(191,646,951),(354,809,936),(417,877,929),
                        (526,998,924),(592,1072,923),(722,1214,910),(783,1293,905),(895,1424,899),(966,1519,892)])
        initial=[-502.85,12.49,-141.89,83.,14.,1471.,0.]
        dims=(1920,1440)
    ties.extend((station(u,y),(x,v))for u,y,x,v in anchors)
    return solve(name,*dims,ties,initial)
def palace():
    ties=[]
    for v,anchors in [
    (0,[(0,408,569),(498,662,418),(766,954,262),(1000,1282,21)]),
    (185,[(104,440,658),(237,512,612),(367,586,578),(498,680,533),(635,785,481),(766,922,416),(896,1111,309),(1000,1306,224)]),
    (413,[(104,434,754),(237,513,710),(367,586,680),(498,673,648),(635,773,608),(766,904,560),(896,1100,489),(1000,1309,435)]),
    (666,[(104,441,856),(237,507,843),(367,581,828),(498,661,811),(635,760,798),(766,898,774),(896,1101,744),(1000,1315,701)]),
    (781,[(104,439,904),(237,509,886),(367,581,876),(498,650,855),(635,758,869),(766,898,862),(896,1097,840)]),
    (1000,[(0,393,1009),(1000,1305,1130)])]:
        ties.extend((point(3,u,v),(x,y))for u,x,y in anchors)
    ties.extend([((-375.8,7.112,-83.62),(910,1114)),((-358.1,7.052,-80.94),(525,1034)),
                (point('lane3',216,165),(1542,283)),(point('lane3',222,640),(1564,767)),
                (point('lane3',135,766),(1460,849)),(point(5,0,1000),(1677,1199)),
                (point(5,0,729),(1667,793))])
    return solve('g10',1920,1440,ties,[-388.15,8.86,-96.42,41.,17.,1570.,0])
def street():
    rows={'house2east':[(0,0,777,188),(0,610,805,674),(0,997,820,956),(168,240,867,328),(473,248,1006,297),(775,248,1154,252),(168,595,879,606),(476,595,1033,579),(774,595,1227,561)],
    'house4east':[(0,0,509,317),(0,659,510,723),(530,-289,654,67),(1000,667,797,689),
                    (215,252,572,435),(520,255,637,405),(813,259,730,374),(230,578,568,652),(515,578,639,640),(805,578,735,622),
                    (708,737,701,745),(1000,0,779,197)],
    4:[(0,0,404,398),(0,742,380,762),(500,-199,484,211),(1000,718,510,714),
            (184,285,423,532),(495,287,456,500),(794,279,496,467),(184,620,403,693),(499,620,440,679),(800,617,487,657)],
    6:[(0,0,344,487),(500,-218,355,324),(1000,682,368,761)]}
    ties=[(point(k,u,v),(x,y))for k,obs in rows.items()for u,v,x,y in obs]
    return solve('s55',1280,960,ties,[-350.8,8.72,-80.75,-116.,18.,983.,0.])


# Česká televize · Z metropole · Saský dům /cast/803179/
# Frames 6.321 and 289.279 s on a 1318 × 743 viewport.
def east():
    pts=[]
    def push(u,v,a,b,d=.114):pts.append((point(3,u,v,d),(a,b)))
    # Each window pair centre, sill to sill.
    push(1000,1000,1000,748);push(1000,665,929,293)
    for v,anchors in [
        (665,[(896,701,362),(766,524,427),(635,418,471),(498,346,493),(367,296,508),(237,263,518),(104,231,527)]),
        (546,[(896,692,252),(766,519,340),(635,418,398),(498,348,433),(367,300,458),(237,268,482),(104,234,499)]),
        (410,[(896,689,144),(766,514,269),(635,423,333),(498,351,379),(367,303,415),(237,271,440),(104,236,459)]),
        (300,[(766,528,204),(635,427,285),(498,357,336)]),
        (193,[(766,535,138),(635,436,232),(498,368,297),(367,317,335)]),
    ]:
        for u,x,y in anchors:push(u,v,x,y)
    push(896,781,704,458);push(766,781,521,505);push(635,781,411,531)
    push(498,695,338,513,.337);push(0,665,198,539)
    pts.append(((-375.8,10.653,-83.62),(516,497)))
    pts.append(((-358.1,10.768,-80.94),(253,562)))
    return solve('ct6',1318,743,pts,[-386.61,8.95,-89.22,31.,18.,775.,0.])
def west():
    pts=[]
    def push(k,u,v,x,y,d=.115):pts.append((point(k,u,v,d),(x,y)))
    push(11,1000,1000,399,649);push(11,1000,835,405,488);push(11,1000,590,414,252)
    push(11,1000,344,422,71)
    push(11,353,815,152,458);push(11,826,856,357,487)
    push(13,1000,1000,574,622);push(13,1000,772,574,470);push(13,1000,510,575,303);push(13,1000,268,583,166)
    push(13,211,707,447,454);push(13,495,707,503,464);push(13,764,707,544,472)
    push(13,211,449,464,243);push(13,495,449,508,270);push(13,764,449,548,282)
    push(15,478,731,688,481);push(15,1000,1000,749,603);push(15,1000,0,746,310)
    push(15,66,910,592,564);push(15,177,910,615,565);push(15,284,910,646,568)
    push(20,0,1000,1117,602);push(20,0,751,1110,415)
    push(22,0,1000,1015,578);push(22,0,744,1017,445)
    pts.extend([((-405.99,11.249,-92.65),(149,405)),((-421.87,11.72,-97.56),(577,464)),((-436.21,12.27,-101.96),(687,488))])
    return solve('ct289',1318,743,pts,[-401.91,9.37,-96.53,-167.,9.,840.,0.])

if __name__=='__main__':
    views={'e2Fit':arc('e2'),'u0Fit':arc('u0'),'g10Fit':palace(),'s55Fit':street(),
                                'eastfit':east(),'westfit':west()}
    out=Path('most')
    out.mkdir(exist_ok=True)
    for i,key in enumerate(['matched','matched-qa']):
        (out/(key+'.json')).write_text(json.dumps({k:v[i]for k,v in views.items()},indent=1)+'\n')
