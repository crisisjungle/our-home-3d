"""Two focal lengths on the second chapel at Nome di Maria.

011 and 012 are by Mattis, 6 May 2015. The longer lens is a check on the
relative sizes of the two paintings, not an independent architectural survey.
Model units in this file are local to twinBay(index=6). The axes are positive
toward the altar, up, and right. Marks are in the original portrait frames
reduced to width 500 and 950. All centre/edge points also guide the model.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from intarsia import camera_axes

HERE = Path(__file__).resolve().parent


def pair(u,y,v,l,r,start,end=None):
    return [[u,y,-v,l,start],[u,y,v,r,start if end is None else end]]

# Cornice, capital and pedestal ends, the stepped shoulders of the carved
# frame, canvas, top of the altar, marble communion rail and floor riser.
wide=([[3.34,6.95,0,250,45],[3.25,6.644,0,250,68],
       [3.31,6.399,0,250,91],[2.235,1.924,0,251,461]] +
    pair(3.068,6.139,2.033,76,427,104,106)+
    pair(3.068,1.052,2.033,74,427,536,541)+
    pair(3.25,5.614,1.041,162,339,154,153)+
    pair(3.31,5.375,.983,169,335,174,174)+
    pair(3.31,2.509,.983,169,335,413,414)+
    pair(2.42,1.447,1.387,125,379,503,505)+
    pair(2.026,1.124,1.328,124,378,536,538)+
    pair(.896,.776,1.324,112,390,575,578)+
    [[.016,.148,1.632,435,656],[.016,0,1.632,435,674]])
# Flame centres and the gilt rim around the small panel are not in this solve.
wide_extra = (pair(2.594,3.17,.858,174,328,350,349)+
    pair(2.594,3.17,.529,203,298,351,350)+
    pair(2.235,1.924,.414,212,290,460,461)+
    pair(2.594,1.483,1.162,146,356,501,502))
detail=([[3.31,6.399,0,481,86],[3.25,6.644,0,481,15],
         [2.235,1.924,0,482,1335]]+
    pair(3.25,5.614,1.041,191,772,292,288)+
    pair(3.31,5.375,.983,200,768,365,363)+
    pair(3.31,2.509,.983,201,770,1171,1168)+
    pair(2.235,1.924,.414,347,615,1336,1335)+
    pair(2.594,1.483,.858,212,752,1475,1472)+
    pair(2.594,1.483,.529,314,648,1475,1472))
detail_extra=(pair(2.594,3.17,.858,224,746,950,945)+
    pair(2.594,3.17,.529,317,637,951,951)+
    [[2.235,2.376,0,482,1192],[2.235,1.472,0,482,1472]])

def to_world(v):
    return np.array([12.41+v[2],v[1],-7.81-v[0]])

def pinhole(q,pts,w,h):
    front,up=camera_axes(q)
    delta=np.asarray(pts)[:,:3]-q[:3]
    basis=np.array([np.cross(front,up),-up])
    return [w/2,h/2]+(delta@basis.T)*(q[5]/(delta@front))[:,None]

def solve(fit,extra,w,h,lens):
    # Nominal lens and sensor values constrain the focal length only loosely.
    # Different crops and vertical corrections can change the effective value.
    f=h*lens/22.3
    first=np.array([-10.49,1.64,-.065,.0047,.095,f,-.003])
    sigma=[.75,.072,.125,.025,.031,f*.087,.017]
    def res(q,pts):
        return pinhole(q,pts,w,h)-np.asarray(pts)[:,3:5]
    def equations(q):
        return np.r_[res(q,fit).ravel()*500/w/2.36,(q-first)/sigma]
    q=least_squares(equations,first).x
    front,up=camera_axes(q)
    fov=np.degrees(2*np.arctan(h*.5/q[5]))
    camera=np.r_[to_world(q[:3]),to_world(q[:3]+front*12),fov,0,up[2],up[1],-up[0]].round(9).tolist()
    def rms(pts):
        return round(float(np.sqrt(np.mean(np.sum(res(q,pts)**2,axis=1)))),4)
    return q,camera,rms(fit),rms(extra),res(q,fit),res(q,extra)

# Traces are in 011 at 1000 x 1500. The pew hides much of the left edge.
# Row 1 is the outer dark scribe adjacent to pink, row 2 its inner edge.
# The two lateral grey bands are approximated as straight stones at the
# measured foot of the image. Their continuation near the rail is uncertain.
pink_outer=[[790,1432],[765,1444],[745,1456],[720,1472],[698,1483],[687,1495]]
pink_inner=[[720,1432],[704,1444],[686,1456],[657,1472],[638,1483]]
pink_left=[[208,1434],[249,1484],[271,1494]]
grey_inner=[[864,1428],[809,1456],[779,1472],[749,1484],[727,1497]]
grey_outer=[[870,1462],[853,1472],[833,1484],[803,1497]]
curve=[[864,1365],[809,1382],[778,1395],[684,1404],[561,1411],[327,1399]]
top=[[280,1421],[381,1421],[624,1424],[774,1426]]
bottom=[[287,1491],[613,1492],[671,1494]]


def floor(q):
    def on_plane(marks):
        front,up=camera_axes(q)
        p=np.asarray(marks)/2
        rays=(front+((p[:,:1]-250)*np.cross(front,up)-(p[:,1:]-375)*up)/q[5])
        return q[:3]-q[1]*rays/rays[:,1:2]

    def line(marks,axial=False):
        u,_,v=on_plane(marks).T
        return np.polyfit(v,u,1) if axial else np.polyfit(u,v,1)

    u,_,v=on_plane(curve).T
    bow=np.polyfit(v,u,2).round(3)
    model=np.c_[np.polyval(bow,v),np.zeros_like(v),v]
    diff=pinhole(q,model,500,750)*2-curve
    arc_error=np.sqrt(np.mean(np.sum(diff**2,axis=1)))
    # Intersections of the fitted borders, in the local horizontal frame.
    def corner(one,two):
        a,b=one
        c,d=two
        v=(a*d+b)/(1-a*c)
        return [(c*v+d),v]
    right,left=line(pink_outer),line(pink_left)
    near,far=line(bottom,True),line(top,True)
    outline=[corner(r,h) for r,h in [(left,far),(right,far),(right,near),(left,near)]]
    inside=line(pink_inner)
    thickness=np.mean([np.polyval(right-inside,h) for h in [-2,-2.5,-3]])
    data=dict(outline=np.asarray(outline).round(3).tolist(),
              bandWidth=round(float(thickness/np.sqrt(1+right[0]**2)),3),
              arc=bow.tolist(),
              side=[line(g).round(3).tolist() for g in (grey_inner,grey_outer)])
    return data,round(float(arc_error),4)


def plates():
    rows=[]
    sources=json.loads((HERE/'photographs.json').read_text())
    for i,(F,E,w,h,lens,title,read) in enumerate([
        (wide,wide_extra,500,750,35,'圣伯尔纳铎小堂的石栏',
         '沿地面的粉红石带看向白石栏，栏柱之间能看到后面两张红椅。木椅参照 2015 年的摆法，照片里被长凳挡住的几段石缝按两侧走向补齐。'),
        (detail,detail_extra,950,1500,69,'圣伯尔纳铎的异象',
         '里乔利尼在 1751 年画下圣母向写作中的圣伯尔纳铎显现。画下还有一幅椭圆的圣文森特·费雷尔像。横移时，烛台会先于画框移动。')]):
        q,camera,r,rr,_,_=solve(F,E,w,h,lens)
        scale=2 if not i else 1
        key=f'nomein_{7+i}'
        source=key+'-raw'
        image=next(s for s in sources if s['id']==source)
        credit={k:image[k] for k in ['page','title','author','license']}
        row=dict(id='nome',key=key,source=source,index=7+i,inside=True,walkable=True,
                 size=[w*scale,h*scale],camera=camera,marks=len(F),rmsPx=round(r*scale,4),
                 title=title,read=read,credit=credit)
        if not i:
            data,arc_error=floor(q)
            row.update(checks=len(E),checkRmsPx=round(rr*scale,4),
                       arcSamples=len(curve),arcRmsPx=arc_error)
        else:
            row.update(bernardChecks=len(E),bernardRmsPx=rr)
        rows.append(row)
    return rows,data


def rail_check(photos, renders):
    """Compare the visible ridge only, not the brightness of the whole church.

    In the central section of 011 the stems are partly behind chairs. The
    93rd percentile in three-row strips retains the white stone highlight
    while ignoring isolated compression artefacts. Values are sRGB codes.
    """
    from PIL import Image

    for p in [photos/'nomein_7-raw.jpg', renders/'view-nomein_7.jpg']:
        with Image.open(p) as im:
            rgb = np.asarray(im.convert('RGB').resize((1000, 1500)), dtype=float)
        strip = rgb[1184:1232, 366:550].mean(axis=2).reshape(16, -1)
        profile = np.percentile(strip, 93, axis=1)
        print(p.name, 'ridge row', 1185 + 3*np.argmax(profile),
              'highlight', round(float(np.max(profile)), 1), 'of 255')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true')
    parser.add_argument('--photos',type=Path,help='offline cache with the two Mattis originals')
    parser.add_argument('--renders',type=Path,help='compare rail against --inside --stations nome')
    args=parser.parse_args()
    if args.renders and not args.photos:
        parser.error('--renders requires --photos')
    rows,ground=plates()
    if args.photos:
        images=json.loads((HERE/'photographs.json').read_text())
        for r in rows:
            name=r['source']
            p=args.photos/(name+'.jpg')
            info=next(s for s in images if s['id']==name)
            assert hashlib.sha256(p.read_bytes()).hexdigest()==info['sha256'],str(p)
    for name,item in [('bernardo',rows),('bernardo_floor',ground)]:
        path=HERE/(name+'.json')
        if args.write:
            path.write_text(json.dumps(item,ensure_ascii=False,indent=2)+'\n')
        elif item!=json.loads(path.read_text()):
            raise ValueError('Check updated control points before rebuilding '+path.name)
    for r in rows:
        print(r['key'],r['size'],r['marks'],r['rmsPx'],'px',
              'check',r.get('checkRmsPx',r.get('bernardRmsPx')),'px')
    print('floor',rows[0]['arcSamples'],rows[0]['arcRmsPx'],'px')
    if args.renders:
        rail_check(args.photos, args.renders)


if __name__=='__main__':
    main()
