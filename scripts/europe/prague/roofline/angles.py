"""Perspective cameras on the west gallery of the Lesser Town bridge tower.

The 2017 photograph is a cylindrical stitch (projection.py). These are
ordinary central projections. 2019 is a portrait view of Mostecká, 2016
looks from the south side of the tower across both quarters of the hill.
"""
from pathlib import Path
from hashlib import sha256
import json
import numpy as np
from scipy.optimize import least_squares
from registration import TIES, axes, project
from projection import marks
from verify import shifted20
from PIL import Image

PLATE19 = dict(
    source='https://commons.wikimedia.org/wiki/File:20190817_Widok_z_Wie%C5%BCy_Ma%C5%82ostra%C5%84skiej_w_Pradze_1508_5570.jpg',
    file='prague/roofline/tower/v0.jpg', author='Jakub Hałun', license='CC BY-SA 4.0',
    date='17 August 2019', sha256='70c93c51834b90f7316bdbe7b3fb8034bece83c3ec4897963ec99c19d1a06894')
PLATE16 = dict(
    source='https://commons.wikimedia.org/wiki/File:Prague_07-2016_view_from_Lesser_Town_Tower_of_Charles_Bridge_img6.jpg',
    file='prague/roofline/tower/l20.jpg', author='A.Savin', license='Free Art License',
    terms='https://artlibre.org/licence/lal/en/', date='20 July 2016',
    sha256='826aa487cb35a1851f3c1f3225271f5e0e161d708a045a8862e28b0e47548607')

# Project the midpoint of the two glass mantles 3.643 m above the base.
# IPR elevation from survey.walk(), MHMP gas lamp register and posts.js.
# The two branches barely resolve separately at the rear of the street.
LAMP = np.array([
    [308,-391.51,7.3690,-87.98,477,2752],
    [309,-405.99,7.7216,-92.65,649,2439],
    [310,-421.87,8.0938,-97.56,765,2217],
    [311,-436.21,8.6214,-101.96,836,2075],
    [312,-451.58,9.0066,-106.74,893.5,1975],
    [313,-466.83,9.3917,-111.47,935,1889],
    [314,-483.01,9.8574,-116.45,969,1822],
    [324,-440.19,8.9022,-112.61,1120.5,2026],
    [325,-452.33,9.2384,-116.21,1128,1950],
    [326,-467.45,9.5730,-120.63,1135,1869]])
# Mean of the four corners at the top edge of three masonry flues.
# First two are IPR 78053. The third is IPR 77913.
CAP = np.array([
    [-443.7,27.56,-84.775,302,1606],[-436.325,27.91,-88.1375,416,1612],
    [-461.25,34.01,-94.4,550,1414]])
CENTRE19=np.array([960.,1444.])


def fit19():
    tops=marks(TIES)[[0,1,13,14,17,19,20],:3]
    upper=[[1163.1,730],[1278,771],[1566,1543],[1814,1540],[1541,1563],
           [61.4,1055.2],[137.3,1058]]
    xyz=np.vstack((tops,LAMP[:,1:4]+[0,3.643,0],CAP[:,:3]))
    uv=np.vstack((upper,LAMP[:,4:],CAP[:,3:]))
    start=np.array([-337.60,35.60,-85.4,-168.18,-1.49,3036.,0.,0.,0.])
    def diff(p):return project(p,xyz,CENTRE19)-uv
    def cost(p):
        return np.r_[diff(p).ravel(),(p-start)*[2.33,4.,1.82,.1,.05,.002,.58,.05,.055]]
    q=least_squares(cost,start,loss='soft_l1',f_scale=2.9).x
    return q,np.linalg.norm(diff(q),axis=1)


def view_rays(q,points,center=CENTRE19):
    uv=(np.atleast_2d(points)-center-q[7:])/q[5]
    return np.c_[uv,np.ones(len(uv))]@axes(q)


def camera(q,w,h,center,zoom,near):
    _,down,axis=axes(q)
    eye=q[:3]
    through=axis-q[8]/q[5]*down-q[7]/q[5]*axes(q)[0]
    direction=through/np.linalg.norm(through)
    free=eye+3.45*direction
    fly=dict(eye=free.round(7).tolist(),target=(free+24*direction).round(7).tolist(),
             up=(-down).round(8).tolist(),fov=zoom)
    return dict(eye=eye.round(7).tolist(),target=(eye+axis*20).round(7).tolist(),
                up=(-down).round(8).tolist(),frame=[w,h],nearClip=near,
                fov=round(float(np.degrees(2*np.arctan(center[1]/q[5]))),7),
                hShift=round(float(-q[7]/center[0]),9),shift=round(float(-q[8]/center[1]),9),
                fly=fly)


def rms(d):
    return float(np.sqrt(np.mean(d**2)))


def views():
    q19,d19=fit19()
    q16,d16=shifted20()
    a=rms(d19)/2
    b=rms(d16)*.75
    assert len(d19)==20 and a<2.08 and max(d19)/2<4.12
    assert len(d16)==21 and b<1.87 and max(d16)<10
    return [
        dict(key='roof19',title='从桥塔俯看莫斯特街的人群',photo=PLATE19,
             read='沿街灯看向小城钟楼。右下角的屋脊带着三处红色老虎窗，街对面的浅色方石沿着路缘折向广场。',
             stat=f'2019 年 8 月 17 日实拍。按宽 960 像素计算，用星芒、塔顶、烟道和十盏街灯定位，20 处拟合均方根偏差为 {a:.2f} 像素。人物由扫描角色代演，车辆和被遮挡的路面有估算。',
             n=len(d19),rms=round(a,3),peak=round(float(max(d19))*.5,3),
             **camera(q19,960,1444,CENTRE19,43,3.45)),
        dict(key='roof16',title='夏日红瓦上的烟道和晾台',photo=PLATE16,
             read='先看前方山墙上三根金属烟管，越过天窗看六对高窗。右侧天台的遮阳伞与春季照片收放不同。',
             stat=f'2016 年 7 月广角照片。按宽 1440 像素计算，21 处拟合均方根偏差为 {b:.2f} 像素。另查四个老虎窗峰点，均方根偏差为 1.20 像素。屋面参考不同年份的照片与测绘。',
             n=len(d16),rms=round(b,3),peak=round(float(max(d16))*.75,3),
             **camera(q16,1440,900,[960,600],57,3.2))
    ]


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path)
    parser.add_argument('--output',type=Path)
    opts=parser.parse_args()
    rows=views()
    for row in rows:
        photo=row['photo']
        print(row['key'],row['frame'],row['n'],row['rms'],row['peak'])
        if opts.cache:
            file=opts.cache/photo['file']
            assert sha256(file.read_bytes()).hexdigest()==photo['sha256']
            with Image.open(file) as im: print(file.name,im.size)
    if opts.output:
        opts.output.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
