"""Register Uoaei1's 2017 panorama. The fly camera is outside the tower.

Landmarks are in local IPR metres and photo pixels scaled to 1920 × 731.
Retain the central 19-point fit as a check on earlier measurements.
The full stitched plate also observes the two towers on the left.
"""
from pathlib import Path
import json
import numpy as np
from scipy.optimize import least_squares

TIES = np.array([
    # St Nicholas, St Vitus and St Thomas tips
    [-562.6,82.60,-148.50,656.5,133],[-576.8,84.81,-162.20,711,153],
    [-788.25,165.92,-461.55,1264.4,120],[-836.05,153.99,-477.85,1225.6,167],
    [-828.4,153.91,-457.40,1199.5,162],[-446.99,71.653,-252.95,1648,176],
    # IPR 77503 gables and eaves
    [-393.95,30.61,-110.15,727,532],[-391.65,30.42,-142.85,1336,532],
    [-392.20,24.76,-136.60,1242,632],[-396.60,24.76,-137.40,1204,624],
    [-397.65,24.59,-127.95,1046,632],[-394.6,25.43,-102.15,515,675],
    [-393.55,24.69,-118.5,910,664],
    # Six masonry caps. The tops of the individual pipes are held out.
    [-406.0548,31.40,-114.4237,740.6,502.2],[-405.5829,31.47,-120.5666,852.1,502.1],
    [-404.1925,31.51,-129.5113,1008,500.2],[-403.7976,31.51,-139.7488,1160.5,495.8],
    [-399.1552,31.49,-110.8996,706,510],[-399.2568,30.401,-143.6611,1255.3,516.4]
], dtype='f8')
PHOTO = dict(source='https://commons.wikimedia.org/wiki/File:Praha_Hrad%C4%8Dany_from_Mal%C3%A1_Strana_Bridge_Tower_20170430.jpg',
             file='prague/roofline/tower/l29.jpg',author='Uoaei1',license='CC BY-SA 4.0',date='30 April 2017')


def axes(q):
    t,p,k=np.deg2rad(q[[3,4,6]])
    c,s=np.cos(t),np.sin(t)
    u,v=np.cos(p),np.sin(p)
    f=np.array([c*u,v,s*u])
    r=np.array([-s,0,c])
    a=np.array([-c*v,u,-s*v])
    return np.array([r*np.cos(k)+a*np.sin(k),r*np.sin(k)-a*np.cos(k),f])


def project(q,pts,center):
    p=(np.array(pts)-q[:3])@axes(q).T
    return p[...,:2]/np.maximum(1e-5,p[...,2:])*q[5]+center+q[7:]


def match():
    # This very wide crop is not optically centred. Fit two principal
    # point offsets, with a prior on the measured tower gallery position.
    init=np.array([-338.,35.3,-93.,-153.34,2.52,1363.,.55,0.,0.])
    reg=np.array([9,9,.85,.003,.003,.003,.14,.006,.012])
    def err(q):
        return project(q,TIES[:,:3],[960.,365.5])-TIES[:,3:]
    def cost(q):
        return np.r_[err(q).ravel(),(q-init)*reg]
    q=least_squares(cost,init,loss='soft_l1',f_scale=5.).x
    return q, np.linalg.norm(err(q),axis=1)


def view():
    from projection import solve,plate,cylindrical
    pose,diff=solve(TIES,axes)
    axis,up,shift,fov,cylinder=plate(pose,axes)
    w,h=1440,548
    eye=pose[:3]
    # The free camera is rectilinear and points at the ray passing
    # through the centre pixel of the cylindrical photograph.
    centre=axis+up*pose[8]/pose[5]
    direction=centre/np.linalg.norm(centre)
    free=eye+direction*3.45
    fly=dict(eye=free.round(7).tolist(),target=(free+24*direction).round(7).tolist(),
             up=up.round(8).tolist(),fov=29)
    rms=float(np.sqrt(np.mean(diff**2)))*w/1920
    peak=float(np.max(diff))*w/1920
    crests=json.loads(Path(__file__).with_name('crests.json').read_text())
    gaps=cylindrical(pose,crests['world'],axes)-np.array(crests['v29'])*1920/8623
    check=float(np.mean(np.sum(gaps*gaps,axis=1))**.5)*w/1920
    return dict(key='roof29',title='小城桥塔上望向红瓦与城堡',
        read='沿近处拱形玻璃天窗向右看，四扇老虎窗分列斜脊两旁。左端山脊上有斯特拉霍夫修道院的双塔，右边是城堡里的圣维特大教堂。',
        frame=[w,h],n=len(diff),eye=eye.round(7).tolist(),target=(eye+20*axis).round(7).tolist(),
        up=up.round(8).tolist(),fov=round(fov,7),hShift=0,shift=round(shift,9),cylinder=cylinder,
        nearClip=3.4,rms=round(rms,3),peak=round(peak,3),photo=PHOTO,fly=fly,
        stat=f'2017 年桥塔全景按柱面投影复核。宽 {w} 像素时，21 处标记拟合的均方根偏差为 {rms:.2f} 像素，最大 {peak:.2f} 像素。另查近处四个窗顶约 {check:.2f} 像素。自由飞行从塔墙外开始。')


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    row=view()
    if args.output:
        args.output.write_text(json.dumps([row],ensure_ascii=False,indent=2)+'\n')
    print('roof29',row['frame'],row['n'],row['rms'],row['peak'])
    # Legacy central perspective expectations still apply to match().
    _,check=match()
    assert np.mean(check**2)**.5*548/731<5 and max(check)*548/731<9
    assert row['rms']<3.1 and row['peak']<7.6
