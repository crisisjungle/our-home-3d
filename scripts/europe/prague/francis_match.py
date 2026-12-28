"""Křižovnické náměstí. Fit the principal photographic viewpoints to
IPR elevations and the mapped south elevation of church 80666.

UV ties in F161, F126 were recorded on reduced contact prints. Residuals
and FOV values below always use the source image width, before cropping.
"""
import argparse
import json
import os
import subprocess
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
from francis_ipr import ROOT, xyz, local
from kinsky_match import basis

SIZE={161:(1920,2560),127:(1280,1418),43:(960,1469),126:(960,1297)}
# Standing in the square, left to right. d=0 is the eave, not the wall.
NICHES=[(-9.221,-3.12),(-5.619,-1.019),(.303,-1.124),(6.122,-1.025),(9.69,-3.018)]
PILASTERS=[(-10.703,-3.804),(-7.39,-.916),(-3.688,-.935),(4.191,-.92),(7.797,-.936),(11.182,-3.834)]
ANGELS=[(-10.917,27.49,-4.923),(-7.273,27.50,-1.43),(.292,28.065,-1.539),
        (7.763,27.51,-1.513),(11.241,27.46,-4.871)]


def project(q,key,p):
    m=(p-q[:3])@basis(q).T
    return (q[5]*m[...,:2]/np.maximum(.05,m[...,2:]))+np.asarray(SIZE[key])*.5


def pose(q,key,aspect=None):
    w,h=SIZE[key]
    if aspect is not None:h=w/aspect
    right,down,look=basis(q)
    return dict(aspect=w/h,eye=q[:3].round(5).tolist(),target=(q[:3]+16*look).round(5).tolist(),
                up=(-down).round(7).tolist(),roll=round(float(q[6]),5),
                fov=round(2*np.rad2deg(np.arctan(h/2/q[5])),6))


def monastery_ties():
    # Additional control on the two visible pairs of windows at 79794.
    # Elevations and exposure from monasteryFit.feature(). Keeping the
    # shared architecture table avoids a separate monastery model here.
    from monasteryFit import feature
    with Path(__file__).with_name('monastery.json').open() as data:
        survey=json.load(data)['architecture']
    windows=[
        (2,2,[111,1012,198,983,115,1079,198,1052]),
        (2,1,[118,1163,199,1127,121,1224,202,1186]),
        (2,0,[124,1291,206,1256,128,1349,209,1316]),
        (3,2,[290,952,356,927,291,1011,358,986]),
        (3,1,[292,1090,358,1061,296,1146,360,1117]),
        (3,0,[297,1212,362,1179,299,1276,363,1240]),
    ]
    for i,j,pts in windows:
        for (side,top),xy in zip([(0,1),(1,1),(0,0),(1,0)],np.asarray(pts).reshape(4,2)):
            yield feature((2,i,j,side,top),survey),xy
    for what,xy in [('roof',[414,858]),('belt',[413,990])]:
        yield feature((2,what,1),survey),xy


def controls(key):
    rows=[]
    scale=1.
    def add(u,h,d,x,y):
        rows.append((xyz(u,h,d),[x*scale,y*scale]))
    def listat(points,pixels):
        for p,q in zip(points,pixels):
            if q:add(*p,*q)
    def course(items,h,pixels):
        # The end pilasters sit on the returns of the curved wall.
        listat([(u,h-.21 if h>20 and abs(u)>10 else h,d) for u,d in items],pixels)
    def circle(t,h,rx,rz,x,y):
        a=np.deg2rad(t)
        add(.218+rx*np.sin(a),h,-14.89+rz*np.cos(a),x,y)
    def tower(top,base,crown):
        for y,p in [(51.47,top),(49.88,base)]: add(.24,y,-14.865,*p)
        # A low sightline hits the front rim of the lantern. Only
        # the tower panorama sees its central shoulder unobstructed.
        add(.24,47.7,-14.865 if key==43 else -12.69,*crown)
    central=[(.30,27.465,-.245),(.30,24.39,-.973),(.30,21.28,-.929),
             (.30,14.1,-.645),(.30,13.225,-.596),(.30,12.33,-1.253),(.30,8.86,-1.30)]
    if key==161:
        initial=[*xyz(.4,9.46,20.),-75.,18.,1810.,0.]
        scale=1920/896
        listat(central,[(438,319),(438,423),(438,525),(432,778),(433,810),(432,845),(432,995)])
        listat(ANGELS,[(117,385),(194,335),(439,316),(679,339),(759,387)])
        course(NICHES,18.04,[(119,653),(220,631),(434,636),(644,632),(751,656)])
        course(NICHES,15.41,[(117,744),(218,727),(433,728),(646,729),(751,745)])
        course(NICHES[1:4:2],19.572,[(224,580),(641,581)])
        course(NICHES[1:4:2],13.797,[(211,790),(649,792)])
        course(NICHES[1:4:2],11.675,[(209,869),(650,869)])
        course(PILASTERS,20.722,[(77,583),(171,543),(293,543),(573,543),(697,543),(789,585)])
        course(PILASTERS,11.36,[(53,881),(143,881),(281,881),(582,881),(718,881),(814,883)])
        tower((449,34),(449,68),(448,85))
        circle(0,35.69,7.44,8.68,438,213)
        for t,p in [(-22.5,(352,210)),(22.5,(532,207))]:
            circle(t,35.69,8.2,9.4,*p)
        for t in [(-8.68,23.18,-.05,115,449),(9.028,23.18,-.05,751,450),
                  (-3.99,8.031,3.95,219,1056),(4.95,8.031,3.95,649,1057),
                  (-2.438,8.766,1.75,310,1011),(3.398,8.766,1.75,549,1010)]:add(*t)
    elif key==127:
        initial=[*xyz(-3.,9.45,23.),-68.,18.,1200.,0.]
        listat(central,[(699,384),(705,518),(707,642),(716,961),(716,1007),(718,1050),(716,1243)])
        listat(ANGELS,[(251,443),(382,382),(692,379),(985,423),(1059,487)])
        course(NICHES,18.04,[(278,796),(434,771),(710,780),(968,790),(1073,826)])
        course(NICHES,15.41,[(277,917),(432,894),(710,899),(970,900),(1082,923)])
        course(NICHES[1:4:2],19.572,[(436,703),(959,719)])
        course(NICHES[1:4:2],13.797,[(430,977),(976,980)])
        course(NICHES[1:4:2],11.675,[(429,1084),(978,1078)])
        course(PILASTERS,20.722,[(218,697),(356,653),(527,651),(879,669),(1029,673),(1109,721)])
        course(PILASTERS,11.36,[(202,1099),(338,1098),(524,1098),(891,1093),(1056,1089),(1136,1085)])
        tower((627,43),(627,77),(627,84))
        for t in [(-8.68,23.18,-.05,296,526),(9.028,23.18,-.05,1090,568),
                  (-3.99,8.031,3.95,516,1325),(4.95,8.031,3.95,1026,1315),
                  (-2.438,8.766,1.75,589,1269),(3.398,8.766,1.75,900,1259)]:add(*t)
    elif key==43:
        initial=[155.,41.8,33.,-29.,-18.,1180.,0.]
        listat(central,[(796,698),(776,775),(775,851),(765,1027),(761,1054),(759,1072),(758,1161)])
        listat(ANGELS,[(506,742),(661,740),(768,703),(853,664),(821,650)])
        course(NICHES,18.04,[(574,1013),(689,994),(765,944),(833,902),None])
        course(NICHES,15.41,[(573,1078),(687,1053),(762,995),(831,952),None])
        course(NICHES[1:4:2],19.572,[(690,951),(836,870)])
        course(NICHES[1:4:2],13.797,[(686,1100),(830,985)])
        course(NICHES[1:4:2],11.675,[(684,1151),(829,1031)])
        tower((494,43),(493,109),(494,154))
        for t,x,y in [(-90,368,523),(-45,517,530),(0,650,528)]:
            circle(t,33.51,6.79,8.19,x,y)
        for t,x,y in [(-90,368,627),(-45,517,637),(0,650,625)]:
            circle(t,29.45,6.79,8.19,x,y)
        for t in [(-8.68,23.18,-.05,673,884),(9.028,23.18,-.05,890,766),
                  (-3.99,8.031,3.95,828,1259),(4.95,8.031,3.95,919,1157),
                  (-2.438,8.766,1.75,799,1212),(3.398,8.766,1.75,858,1147)]:add(*t)
        rows.extend(monastery_ties())
    elif key==126:
        initial=[*xyz(1.5,9.48,20.),-79.,17.,1200.,0.]
        scale=1297/752
        listat(central,[(262,319),(262,379),(262,434),(262,573),(262,590),(262,611),(262,683)])
        listat(ANGELS,[(86,356),(128,329),(261,316),(397,324),(447,353)])
        course(NICHES,18.04,[(89,503),(145,496),(262,497),(379,494),(434,500)])
        course(NICHES,15.41,[(89,554),(145,547),(262,547),(379,546),(435,552)])
        course(NICHES[1:4:2],19.572,[(148,467),(377,462)])
        course(NICHES[1:4:2],13.797,[(142,579),(383,578)])
        course(NICHES[1:4:2],11.675,[(141,626),(384,624)])
        course(PILASTERS,20.722,[(68,463),(113,446),(191,446),(334,445),(406,441),(458,455)])
        tower((274,151),(274,168),(274,181))
    else:
        raise KeyError(key)
    return np.array([r[0] for r in rows]),np.array([r[1] for r in rows]),np.array(initial)


def solve(key):
    pts,uv,initial=controls(key)
    weight=np.asarray([.4,6.,.4,.04,.04,.001,.6])
    if key==43:weight=np.asarray([1.35,1.8,1.35,.04,.04,.001,.5])
    def residual(q):
        miss=(project(q,key,pts)-uv)*1000./SIZE[key][0]
        if key==43:
            # Keep the optical centre outside the scanned north wall
            # of tower 81184. The minimum unrestricted residual puts
            # the lens behind the merlons.
            miss[41:]*=.85
            limit=28.80+.275*(q[0]-146.35)
            return np.r_[miss.ravel(),(q-initial)*weight,100.*max(q[2]-limit,0.)]
        return np.r_[miss.ravel(),(q-initial)*weight]
    q=least_squares(residual,initial,loss='soft_l1',f_scale=5.4).x
    if key==126:
        # The unbounded optical fit is behind the opposite museum wall.
        # Use the last clear line parallel to its surveyed north facade.
        start=q.copy()
        start[2]=48.11
        def night(v):
            pose=np.insert(v,2,48.11)
            return np.r_[(project(pose,key,pts)-uv).ravel(),3.2*(v[1]-9.42)]
        q=np.insert(least_squares(night,np.delete(start,2),loss='huber',f_scale=8.0).x,2,48.11)
    return q,project(q,key,pts)-uv


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--verify',action='store_true')
    parser.add_argument('frames',nargs='*')
    args=parser.parse_args()
    views={}
    for key in SIZE:
        q,d=solve(key)
        print(key,len(d),np.round(q,3),'RMS',round(np.sqrt(np.mean(np.sum(d**2,axis=1))),3))
        views[str(key)]=pose(q,key)
    ROOT.mkdir(exist_ok=True)
    (ROOT/'views.json').write_text(json.dumps(views,indent=2)+'\n')
    if args.verify:
        script=Path(__file__).with_name('francis_check.cjs')
        subprocess.run(['node',str(script),*args.frames],check=True)
