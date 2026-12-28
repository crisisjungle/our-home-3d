"""Perspective registration of the Kinský Palace frontage and roof.

Bays and rough statue positions are from the IPR strip and overhead
height field. The camera residuals are in each source's own pixels.
"""
import argparse
import json
import os
import subprocess
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

from kinsky_ipr import FACADES, ROOT

A,B,C=np.asarray(FACADES['main'])
W=np.linalg.norm(B-A)
SPAN=W+np.linalg.norm(C-B)
FIRST=(B-A)/W
LAST=(C-B)/(SPAN-W)
BAYS=[3.12,5.96,9.2,11.70,14.23,17.72,20.36,23.03,26.53,29.02,31.51,34.75,37.52]
SIZE={28:(3840,2560),36:(3840,2560),22:(3840,2560),86:(1920,1439),'NG':(524,350),'CT':(1318,743)}


def plan(u,d):
    u,d=np.broadcast_arrays(np.asarray(u),np.asarray(d))
    q=np.expand_dims(np.where(u>=W,1,0),-1)
    v=(1-q)*FIRST+q*LAST
    return B+v*np.expand_dims(u-W,-1)+v[...,::-1]*np.expand_dims(d,-1)*np.float32([-1,1])


def xyz(u,h,d=0):
    pos=plan(u,d)
    return np.stack(np.broadcast_arrays(pos[...,0],h,pos[...,1]),axis=-1)


def basis(q):
    a,b,r=np.deg2rad([q[3],q[4],q[6]])
    c,s=np.cos(a),np.sin(a)
    u,v=np.cos(b),np.sin(b)
    forward=np.array([c*u,v,s*u])
    side=np.array([-s,0,c])
    up=np.array([-c*v,u,-s*v])
    return np.array([side*np.cos(r)+up*np.sin(r),side*np.sin(r)-up*np.cos(r),forward])


def project(q,key,pts):
    R=basis(q)
    p=(pts-q[:3])@R.T
    return p[...,:2]/np.maximum(.12,p[...,2:3])*q[5]+np.asarray(SIZE[key])*.5


def pose(q,key,aspect=None):
    w,h=SIZE[key]
    if aspect is not None:h=w/aspect
    right,down,look=basis(q)
    return dict(eye=q[:3].round(5).tolist(),target=(q[:3]+16*look).round(5).tolist(),
                up=(-down).round(7).tolist(),roll=round(float(q[6]),5),
                fov=round(2*np.rad2deg(np.arctan(h/2/q[5])),6))


def controls(key):
    ties=[]
    def add(u,h,a,b,d=.0):
        ties.append((xyz(u,h,d),(a,b)))
    def row(h,points):
        for u,pixel in zip(BAYS,points):
            if pixel:
                d=.123 if 7.35<u<15.95 or 24.6<u<33.4 else -.01
                add(u,h,*pixel,d)
    if key==28:
        initial=[684.,8.45,-150.,-14.4,11.0,3100.,0.]
        row(21.68,[(539,1011),(749,1006),(1000,999),(1201,996),(1411,994),
                   (1703,988),(1928,989),(2157,989),(2456,993),(2663,998),(2873,997),(3142,1003),(3358,1013)])
        row(19.39,[(517,1191),(720,1187),(985,1182),(1193,1179),(1394,1177),
                   (1697,1176),(1924,1176),(2154,1176),(2458,1178),(2670,1179),(2885,1184),(3157,1188),(3371,1193)])
        row(16.59,[(476,1430),(692,1429),(950,1427),(1175,1424),(1386,1424),
                   (1684,1423),(1922,1421),(2156,1422),(2463,1425),(2681,1425),(2895,1426),(3168,1430),(3397,1431)])
        row(13.75,[(447,1668),(669,1669),(937,1662),(1155,1660),(1374,1659),
                   None,(1918,1659),(2154,1660),None,(2693,1664),(2918,1666),(3185,1673),(3425,1679)])
        row(10.33,[(413,1968),(635,1977),None,None,None,(1672,1989),(1917,1991),(2158,1992),
                   None,None,None,(3217,1994),(3459,1995)])
        row(8.04,[(394,2149),(619,2151),None,None,None,(1669,2178),(1914,2179),(2161,2181),
                  None,None,None,(3226,2179),(3471,2178)])
        for t in [(0,22.72,277,928),(40.79,22.72,3603,923),(.72,6.52,193,2281),(40.16,7.08,3690,2259),
                  (11.7,26.4,1210,633),(29.02,26.4,2660,638),(4.44,25.64,693,737,-.53),
                  (36.16,25.64,3201,740,-.6),(20.36,17.77,1921,1340)]:add(*t)
    elif key==36:
        initial=[639.5,63.,-60.,-42.,-17.,8917.,0.]
        row(21.68,[(547,1227),(647,1243),(754,1270),(850,1290),(948,1307),
                   (1104,1339),(1221,1365),(1331,1392),(1487,1416),(1607,1434),(1732,1458),(1907,1478),(2049,1499)])
        row(19.39,[(550,1345),(648,1368),(756,1398),(855,1416),(950,1438),
                   (1109,1479),(1222,1497),(1337,1517),(1489,1540),(1610,1557),(1730,1578),(1907,1605),(2052,1625)])
        row(16.59,[(562,1491),(661,1512),(771,1550),(865,1571),(966,1595),
                   (1119,1620),(1229,1649),(1340,1677),(1493,1700),(1613,1724),(1738,1751),(1913,1787),(2053,1817)])
        for t in [(11.70,26.35,802,1073),(29.02,26.35,1579,1180),
                  (4.51,25.6,590,1031,-.49),(36.16,25.6,1973,1251,-.73)]:add(*t)
    elif key==22:
        initial=[683.,8.76,-88.,-58.,8.,7910.,0.]
        row(21.7,[(541,1680),(705,1655),(891,1619),(1049,1604),(1228,1578),
                  (1484,1554),(1687,1528),(1901,1498),(2192,1462),(2424,1436),(2667,1404),(2993,1370),(3297,1336)])
        row(19.39,[(518,1890),(679,1871),(883,1848),(1047,1823),(1222,1801),
                   (1481,1779),(1683,1764),(1891,1745),(2185,1723),(2424,1698),(2668,1673),(3001,1649),(3302,1612)])
        row(16.6,[(510,2168),(676,2152),(871,2136),(1038,2127),(1201,2108),
                  (1466,2089),(1672,2073),(1888,2052),(2184,2038),(2425,2019),(2678,2004),(3000,1984),(3305,1972)])
        for t in [(11.70,26.38,1008,1175,.342),(29.02,26.38,2376,950,.342),
                  (4.50,25.6,661,1324,-.5),(36.16,25.6,3145,922,-.73)]:add(*t)
    elif key=='CT':
        # Česká televize / Z metropole, Feb 12, 2011. The same lens is
        # held during 00:04–00:16. Points read at 7.183 seconds on the
        # 1318 x 743 browser video, including its narrow side bars.
        initial=[699.,8.12,-170.,23.,5.3,1190.,0.]
        row(16.59,[None,None,None,None,None,None,(726,78),(819,106),
                   (926,134),(994,153),(1051,171),(1115,194),(1167,211)])
        row(13.75,[None,None,None,None,None,None,None,None,None,
                   None,None,(1118,291),(1169,307)])
        row(10.33,[None,None,None,None,None,(623,385),(732,395),
                   None,None,None,None,(1124,427),(1177,430)])
        row(8.04,[None,None,None,None,None,(621,491),None,None,None,None,None,None,(1177,500)])
        for t in [(40.79,7.1,1216,529),(40.79,16.6,1207,220),
                  (11.70,6.6,311,579,.06),(11.70,11.29,308,299,.21),
                  (10.49,9.87,222,382,.30),(12.91,9.87,397,383,.3),
                  (8.72,6.6,117,587,1.53),(9.61,6.6,175,585,1.53),
                  (13.785,6.6,455,572,1.54),(14.68,6.6,511,569,1.54),
                  (8.72,11.16,106,245,1.56),(9.61,11.16,174,249,1.56),
                  (13.785,11.16,452,276,1.56),(14.68,11.16,508,277,1.56),
                  (8.183,13.14,90,96,1.84),(9.911,13.14,220,112,1.72),
                  (11.70,13.14,345,132,2.01),(13.489,13.14,459,153,1.70),
                  (15.217,13.14,557,171,1.84),(16.45,13.14,603,184,.79),
                  (18.437,13.14,705,201,.79),(27.231,13.14,990,257,1.70),
                  (29.02,13.14,1054,264,2.01),(30.809,13.14,1088,272,1.70)]:add(*t)
    elif key=='NG':
        # Twilight photograph on the official National Gallery page,
        # Palac_Kinskych_NG_Slavik_007 viewed in its 524 x 350 preview.
        # The image is a comparison only and is not shipped.
        initial=[686.,8.6,-108.,-38.,8.,421.,0.]
        row(21.68,[(127,196),(135,195),(144,187),(154,184),(163,182),
                   (180,180),(193,175),(208,165),(227,158),(244,156),(262,150),(288,145),(313,137)])
        row(19.39,[(127,207),(135,205),(144,199),(154,196),(163,195),
                   (180,190),(193,187),(208,184),(227,179),(244,173),(262,171),(288,164),(313,161)])
        row(16.59,[(127,226),(136,226),(144,225),(154,223),(164,220),
                   (180,217),(193,214),(208,213),(227,208),(244,207),(262,202),(288,200),(313,195)])
        for t in [(0,22.72,120,183),(0,6.7,120,294),(40.79,22.72,341,110),(40.79,7.1,341,295),
                  (11.7,26.38,150,147,.342),(29.02,26.38,238,110,.342),
                  (11.7,6.65,149,294),(29.02,7.10,243,294)]:add(*t)
    else:
        initial=[690.,8.71,-116.,-50.,10.,2100.,0.]
        row(19.39,[(289,864),(309,859),(339,853),(367,847),(392,841),(447,832),(482,824),(526,815),
                   (590,802),(637,789),(688,780),(780,765),(850,749)])
        row(16.59,[(285,927),(307,921),(339,916),(366,911),(391,904),(447,892),(483,886),(526,878),
                   (591,867),(638,860),(689,853),(782,837),(851,824)])
        for t in [(0,22.72,268,819),(40.79,22.72,928,628),(0,6.64,259,1180),(40.79,7.12,969,1204),
                  (11.70,26.38,349,695),(29.02,26.38,636,586),(4.5,25.6,316,758,-.53),
                  (36.16,25.6,818,553,-.73)]:add(*t)
    return np.array([t[0] for t in ties]),np.array([t[1] for t in ties]),np.array(initial)


def solve(key):
    points,uv,start=controls(key)
    weight=np.asarray([.324,1.17,.347,.01,.01,.0015,.6]) if key==36 else np.asarray([.02,7,.02,.02,.02,.001,.9])
    def errors(q):
        miss=(project(q,key,points)-uv)*1000./SIZE[key][0]
        return np.r_[miss.ravel(),(q-start)*weight]
    q=least_squares(errors,start,loss='soft_l1',f_scale=4.).x
    if key=='NG':
        def twilight(q):
            return np.r_[(project(q,key,points)-uv).ravel(),4*(q[1]-8.6)]
        q=least_squares(twilight,start,loss='huber',f_scale=4.).x
    if key==36:
        # A free long-lens fit puts the optical centre behind the clock
        # tower. Restrict it to the north-east edge of the upper gallery.
        eye=[658.88,51.73,-67.93]
        def fixed(x):
            return (project(np.r_[eye,x],key,points)-uv).ravel()
        q=np.r_[eye,least_squares(fixed,q[3:],loss='soft_l1',f_scale=16.).x]
    return q,project(q,key,points)-uv


def verify():
    # Share the full offline WebGL harness, including the IPR roof
    # preparation step. Its 1152 x 680 viewport uses a centred crop of
    # the camera, leaving horizontal focal length unchanged.
    out={f'K{k}':pose(solve(k)[0],k,1152/680) for k in SIZE}
    out.update({
        'Kroof':{'eye':[702.05,38.24,-153.8],'target':[722.41,23.77,-159.02],'fov':58},
        'Kside':{'eye':[718.86,8.67,-126.9],'target':[730.69,15.57,-140.4],'fov':56},
        'Knorth':{'eye':[710.61,8.38,-189.89],'target':[718.75,13.02,-179.83],'fov':59},
        'Kentry':{'eye':[707.16,8.43,-163.96],'target':[717.84,10.32,-167.44],'fov':52},
        'Kattic':{'eye':[710.85,26.14,-157.13],'target':[720.05,25.97,-159.5],'fov':39},
        'Krelief':{'eye':[713.41,17.25,-157.92],'target':[719.69,17.77,-159.5],'fov':31},
        'Kdoor':{'eye':xyz(29.,8.46,6.15).tolist(),'target':xyz(29.,9.48,.12).tolist(),'fov':56.},
        'Kbalcony':{'eye':xyz(18.50,12.8,6.95).tolist(),'target':xyz(20.3,13.34,.34).tolist(),'fov':44.},
        'Kvent':{'eye':xyz(23.,31.47,4.76).tolist(),'target':xyz(20.31,29.92,-5.28).tolist(),'fov':36.},
        'Ksculpt':{'eye':xyz(31.2,26.75,3.67).tolist(),'target':xyz(29.09,25.19,-.54).tolist(),'fov':45.},
        'Kplinth':{'eye':xyz(15.71,8.32,2.38).tolist(),'target':xyz(28.5,9.35,.11).tolist(),'fov':63.},
    })
    script=Path(__file__).resolve().parent/'verify-mostecka.cjs'
    frames=[*out,'n_K28','n_KNG','n_Kdoor','n_Kroof','n_K36']
    subprocess.run(['node',str(script),*frames],env={**os.environ,'MOST_EXTRA':json.dumps(out)},check=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--verify',action='store_true')
    args=parser.parse_args()
    ROOT.mkdir(exist_ok=True)
    views={}
    for key in SIZE:
        q,miss=solve(key)
        print(key,len(miss),q.round(2),round(np.sqrt((miss**2).sum(1).mean()),2))
        views[str(key)]=pose(q,key)
    (ROOT/'views.json').write_text(json.dumps(views,indent=2))
    if args.verify:verify()
