"""Re-register three views in ČT Náš Karel IV. / Karlův most.

Only measured locations and frame times are stored. The display at
1318×743 includes a small player overlay in the top 65 pixels. Seeking
was checked twice (feature clock, after preroll). No video or soundtrack
is copied into the project.

Run francis_match.py --verify first to locate lamps in the current city.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from francis_match import SIZE, project, pose, xyz, ROOT
from landmarks import bridge_profile

HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'salvator'))
from register import stations,world

URL='https://www.ceskatelevize.cz/porady/11377586330-nas-karel-iv/216411033110003/cast/468604/'
TITLE='Česká televize · Náš Karel IV. · 3/10 Karlův most · Staroměstská mostecká věž'
TIME={166:166.707,290:290.697,293:293.647}
for k in TIME:SIZE[k]=(1318,743)
MODEL=HERE.parents[2]/'web/europe/salvator/model.json'
G=json.loads(MODEL.read_text())
SAL=stations(G)
for side,sign in [('L',-1),('R',1)]:
    SAL['doorSpring'+side]=world(G,1.2536*sign,10.067,.775)


def gate(t,u,y):
    # Same interpolated throat as the two surveyed frames in gates.js
    return [145.05+11.275*t-.264*u,y,35.05+3.10*t+.965*u]


def lamp(heads,i,h=0.):
    x,y,z=heads[i]
    return [x,y-h,z]


def film_shot(key,q,errors,label,observations,**extra):
    p=pose(q,key)
    out={k:p[k] for k in ('eye','target','up','fov')}
    rms=np.sqrt(np.mean(np.sum(errors**2,axis=1)))
    out.update(key='ct'+str(key),label=label,marks=len(errors),rms=round(float(rms),3),
        source=URL,title=TITLE,seconds=TIME[key],duration=320,
        episodeOffset=1187,size=SIZE[key],checks=observations,**extra)
    return out


def river(heads):
    # Telephoto from water level. Independent IPR 80666 and 81184 axes.
    rows=[]
    def drum(a,h,r,t,u,v):
        q=np.deg2rad(a)
        p=xyz(.223+r*np.sin(q),h,-14.897+t*np.cos(q))
        rows.append((p,[u,v]))
    for h,u,v in [(52.05,534,264),(51.47,534,278),(49.88,534,299),
                  (47.7,534,323),(44.497,534,361)]:
        drum(0,h,0,0,u,v)
    for a,h,u,v in [(-45,29.47,582,553),(-45,33.21,582,501),(-135,33.21,443,501)]:
        drum(a,h,6.79,8.1,u,v)
    for x,h,z,u,v in [(151.3,54.16,34.85,952,139),(150.02,54.43,38.38,1005,139),
                      (149.05,48.23,43.35,1084,230),(146.23,37.80,29.19,872,371),
                      (148.75,37.80,45.3,1110,369)]:
        rows.append(([x,h,z],[u,v]))
    for i,u,v in [(16,4,147),(14,373,362),(12,566,477)]:
        rows.append((lamp(heads,i),[u,v]))
    points,pixels=map(np.asarray,zip(*rows))
    initial=np.array([-145.,3.22,9.,1.,7.,4600.,0.])
    def residual(q):
        regularity=(q-initial)*[.01,1.6,.053,.03,.03,.0002,3.]
        return np.r_[(project(q,290,points)-pixels).ravel(),regularity]
    q=least_squares(residual,initial,loss='soft_l1',f_scale=6.).x
    return film_shot(290,q,project(q,290,points)-pixels,'伏尔塔瓦河上望铜穹顶与老城桥塔',
        ['圣方济各堂的穹顶、采光亭和十字架','老城桥塔双尖与南侧塔尖','桥南侧三盏煤气灯'])


def opening():
    # Two tangent circular arcs from the throat behind the far archivolt.
    w,h=3.31,5.91-.82*.69
    r=(h*h+w*w)/(2.*w)
    a=np.linspace(-1.,1.,601)
    theta=np.arccos(1.-w/r)*(1.-np.abs(a))
    u=np.sign(a)*(w-r*(1.-np.cos(theta)))
    height=13.53+r*np.sin(theta)
    return np.asarray([gate(.895,x,y)for x,y in zip(u,height)])


def passage():
    marks={'ridge':[778,219],'eaveR':[867,269],'niche':[780,301],'mary':[780,341],
      'ledge':[779,369],'handrail':[780,412],'dentil':[779,443],'centre':[779,466],
      'archL':[655,489],'archR':[904,489],'door':[779,552],'springL':[729,514],
      'springR':[831,514],'doorSpringL':[757,573],'doorSpringR':[801,573]}
    points=np.array([SAL[k]for k in marks])
    pixels=np.array(list(marks.values()))
    rim=opening()
    tests=np.array([[626,404],[656,321],[713,268],[787,205],[864,159],
                    [941,191],[1014,247],[1051,294],[1066,331]])
    def optical(parameters):
        x,dy,dz,*rest=parameters
        z,y=bridge_profile(x)
        return np.array([x,y+dy,z+dz,*rest])
    def residual(parameters):
        q=optical(parameters)
        arc=project(q,166,rim)
        ids=cKDTree(arc).query(tests)[1]
        return np.r_[(project(q,166,points)-pixels).ravel(),
                     .68*(arc[ids]-tests).ravel(),(q[6]-.15)*4.]
    initial=[132.,1.28,4.,-2.,6.,1430.,0.]
    bounds=([116.,.96,-4.35,-14.,-6.,440.,-4.],
            [139.,2.15,4.35,17.,15.,2440.,4.])
    r=least_squares(residual,initial,bounds=bounds,loss='soft_l1',f_scale=14.,xtol=1e-12)
    q=optical(r.x)
    # The hanging tie is independent of the camera fit. It first becomes
    # visible in this shot high above the far opening, crossing the ribs.
    rod=project(q,166,np.array([gate(.297,0.,16.951)]))[0]
    print("Cross tie (pixels)",rod.round(2),"error",round(np.linalg.norm(rod-[704.,128.]),3))
    # The rim is a shape constraint. It is not counted as fixed landmarks.
    arc=project(q,166,rim)
    delta=cKDTree(arc).query(tests)[0]
    return film_shot(166,q,project(q,166,points)-pixels,'透过老城桥塔看圣救主堂',
        ['圣救主堂山墙与圣母龛','栏杆下的三座拱门','桥塔拱顶框景'],
        rimSamples=len(tests),rimRms=round(float(np.sqrt(np.mean(delta**2))),3))


def deck(heads):
    marks={'ridge':[768,249],'eaveL':[648,311],'niche':[768,345],'mary':[768,391],
      'ledge':[767,442],'handrail':[767,503],'cupGold':[681,68],
      'onionN':[477,195],'onionS':[777,207]}
    rows=[(SAL[k],v) for k,v in marks.items()]
    for i,u,v,a,b in [(23,155,195,141,629),(21,448,321,451,615),
        (19,541,404,546,620),(17,602,453,605,628),
        (15,641,491,None,None),(13,670,515,None,None),
        (18,1279,416,1276,630),(16,1192,466,None,None),
        (14,1134,494,None,None),(12,1086,524,None,None)]:
        rows.append((lamp(heads,i),[u,v]))
        if a is not None:rows.append((lamp(heads,i,3.04),[a,b]))
    rows.append((gate(0,0,19.44),[1028,502]))
    points,pixels=map(np.asarray,zip(*rows))
    initial=np.array([-190.,14.,-32.5,9.1,1.55,8850.,0.])
    def residual(q):
        z,y=bridge_profile(q[0])
        regularity=(q-initial)*[.015,1.6,.023,.03,.03,.0002,9.]
        return np.r_[(project(q,293,points)-pixels).ravel(),regularity,
                     (q[1]-y-1.55)*9.,max(0.,abs(q[2]-z)-4.19)*213.]
    q=least_squares(residual,initial,loss='soft_l1',f_scale=13.).x
    return film_shot(293,q,project(q,293,points)-pixels,'桥面长焦看圣救主堂与老城桥塔',
        ['桥上十盏灯的灯帽与五处基脚','老城桥塔西面拱顶','圣救主堂山墙、穹顶和两座葱形塔'])


def rows():
    heads=json.loads((ROOT/'lampHeads.json').read_text())
    return [passage(),river(heads),deck(heads)]


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--verify',action='store_true')
    args=parser.parse_args()
    result=rows()
    (HERE/'bridgeFilm.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    path=ROOT/'views.json'
    views=json.loads(path.read_text())
    for entry in result:
        key=entry['key']
        print(key,entry['eye'],entry['marks'],entry['rms'],entry.get('rimRms'))
        views[key]={**entry,'aspect':1318/743}
    path.write_text(json.dumps(views,indent=2,ensure_ascii=False)+'\n')
    if args.verify:
        subprocess.run(['node',str(HERE/'francis_check.cjs'),*(e['key']for e in result)],check=True)
