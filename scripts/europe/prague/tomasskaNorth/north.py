"""Register the upper and lower window axes at Tomášská 24/8 and 25/6."""
import sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from vitus_west_match import project,rotation
from scipy.optimize import least_squares
import numpy as np
import json
A=np.array([-470.251,-295.766])
B=np.array([-470.985,-268.266])
axis=(B-A)/np.linalg.norm(B-A)
side=axis[::-1]*[-1,1]

def north(u,y,d=0):
    k=np.interp(u,[0,11.7424,13.632,14.875,27.5098],[0,-.21538,-.25381,-.27598,0])
    x,z=A+u*axis+(k+d)*side
    return [x,y,z]

# 2023 orthogonal section at 40 samples per metre. Ground and upper
# openings are independent of the cadastral break between nos. 24 and 25.
XS=[1.13,3.503,5.985,8.538,11.103,13.674,16.367,18.831,21.26,23.743,26.245]
Y=[10.284,12.345,14.252,16.11,18.079,19.695,22.061,23.57]
def solve():
    init=np.r_[[-480.7,11.1,-288.,3.133,.251,.014,823,638],XS[:6],Y]
    scale=np.r_[[2,.36,2,.22,.31,.082,311,130],[.123]*6,[.18]*8]
    data=[
        [0,[(2,292,1066),(3,508,1065)]],
        [1,[(2,299,916),(3,508,918)]],
        [2,[(1,114,758),(2,304,760),(3,506,762),(4,706,769),(5,890,768)]],
        [3,[(1,123,620),(2,312,624),(3,505,627),(4,697,630),(5,880,632)]],
        [4,[(1,144,484),(2,317,487),(3,504,490),(4,687,496),(5,867,501)]],
        [5,[(1,154,375),(2,321,379),(3,505,382),(4,681,392),(5,855,397)]],
        [6,[(0,28,268),(1,175,269),(2,336,271),(3,505,275),(4,674,278),(5,834,284)]],
        [7,[(0,34,184),(1,183,188),(2,338,191),(3,505,193),(4,668,198),(5,822,204)]]]
    tie=[(12.721,9.44,846,1156),(12.721,12.73,841,891),
         (14.874,24.47,913,139),(5.925,24.50,338,123)]
    def err(v):
        xs=v[8:14];ys=v[14:]
        points=[(north(xs[i],ys[k]),(x,y))for k,line in data for i,x,y in line]
        points.extend((north(u,h),(x,y))for u,h,x,y in tie)
        xyz,obs=zip(*points)
        return project(v[:8],(960,1280),xyz)-obs
    q=least_squares(lambda v:np.r_[err(v).ravel(),(v-init)*4.2/scale],init,loss='soft_l1',f_scale=4)
    return q.x,err(q.x)

def scene():
    q,d=solve()
    n=len(d)
    p=q[:8]; eye=p[:3]
    view=rotation(p)
    rms=float(np.sqrt(np.mean(np.sum(d*d,axis=1))))
    peak=float(np.max(np.linalg.norm(d,axis=1)))
    assert rms<5.2 and peak<16.
    print('v44',n,rms,peak)
    w,h=960,1280
    vec=lambda t:t.round(7).tolist()
    up=vec(-view[1])
    near=eye+[3.57,0,0]
    fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[6]))),7)
    source=json.loads((HERE/'origins.json').read_text())['v44']
    return dict(key='north44',title='共用一扇门的两栋房子',
        read='沿托马什街走到门牌 8 和 6，棕色木门的两边各有一组门牌。最上排窗下面有一圈浅浮雕。照片中的汽车未重建。',
        frame=[w,h],eye=vec(eye),target=vec(eye+view[2]*35),up=up,fov=fov,shift=round(1-2*p[7]/h,9),
        nearClip=3.25,n=n,rms=round(rms,3),peak=round(peak,3),
        photo={k:v for k,v in source.items() if k!='sha256'},
        fly=dict(eye=vec(near),target=vec(eye+35*(view[2]+view[1]*(h*.5-p[7])/p[6])),up=up,fov=fov),
        stat=f'实拍缩到 960 像素宽，{n} 个立面标记的拟合均方根偏差为 {rms:.2f} 像素。机位和北侧六列窗采用同一张照片测量。')
if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    view=scene()
    if args.output:args.output.write_text(json.dumps([view],ensure_ascii=False,indent=2)+'\n')
