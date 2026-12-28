"""Dudva and Lupyan roof plates. All points use local Florence coordinates.

The original camera is fitted once. Cropping changes the principal point
and field of view, never the camera pose. Holdouts were excluded from the
least-squares solve. They can still guide texture placement, and are not
an independent distance survey.
"""
from pathlib import Path
import argparse
import hashlib
import json

from PIL import Image
import numpy as np
from scipy.optimize import least_squares

from bernardo import camera_axes, pinhole
from tribune_surfaces import BASE,C,S,courses
from vela_layers import SEAMS,CAPSEAMS

HERE=Path(__file__).resolve().parent
text=(BASE/'cupole.js').read_text().split('const ribs=')[1].split('\n]')[0]
PROFILE=np.array(json.loads(text.strip()[:-1]+']'))


def radius(y):
    return np.interp(y,*PROFILE.T)


def position(r,y,k,z=0,center=(108,0)):
    a=np.pi*k/4
    return [center[0]+r*np.cos(a)-z*np.sin(a),y,center[1]+r*np.sin(a)+z*np.cos(a)]


def rms(e):
    return float(np.sqrt(np.mean(np.sum(e**2,axis=1))))


# Dark centre of each round aperture measured in the 4000 x 3000 plate
# reduced to width 1200. Listed from bottom row upwards, image left to right.
HOLES={
    4:[[167.447727,634.625],[235.003191,635.130851],[302.379231,635.286923],
       [195.630822,499.908904],[247.681132,500.070283],[299.511039,499.996753],
       [243.552062,369.276919],[274.588168,369.455725],[305.293173,369.701292]],
    3:[[420.930283,623.454509],[476.742954,609.934421],[527.703502,598.082879],
       [403.706327,492.944694],[448.155804,488.338839],[491.156886,483.379767],
       [369.884985,367.724636],[398.43976,368.09832],[425.142401,367.598389]],
}


def tower():
    def marks(v):
        points=[(*position(0,h,0),u,y) for h,u,y in [(116,313,32),(112.8,314,68),(111.24,315,86)]]
        for k,u,y in [(4.5,265.2,291.1),(3.5,325.7,290.7),(2.5,384.7,292.1)]:
            points.append([*position(7.59,90.58,k),u,y])
        for k,u,y in [(4.5,98,721),(3.5,368,722),(2.5,577,664)]:
            points.append([*position(27.62,56.65,k),u,y])
        for k,obs in HOLES.items():
            for j,(u,y) in enumerate(obs):
                h=v[j//3]
                z=v[3+j//3]*(1-j%3)
                points.append([*position(radius(h)*C+.11,h,k,z),u,y])
        return np.asarray(points)

    def err(q):
        points=marks(q[7:])
        return pinhole(q[:7],points[:,:3],1200,900)-points[:,3:]

    # Three common row heights and three shared row spacings are constrained
    # by the outside pair on each row. Eye at Giotto's east parapet.
    extra=[10,13,16,19,22,25]
    use=np.setdiff1d(np.arange(27),extra)
    init=np.array([16.092,85.1,31.61,-.04,-.114,905.501,-.011,62.84,73.08,83.39,5.38,4.32,2.8])
    def loss(q):
        return np.r_[err(q)[use].ravel(),(q-init)/[.035,.063,2,.036,.05,28,.032,.57,.57,.57,.32,.32,.32]]
    q=least_squares(loss,init,loss='soft_l1',f_scale=2,x_scale='jac').x
    # Report against centimetre / millimetre rounded geometry, not the
    # unconstrained profile fitted before quantization.
    q[7:]=q[7:].round(3)
    print('Aperture heights and spacings',q[7:].round(3))
    h=np.arange(55.15,90.91,.001)
    p=np.stack([108-radius(h)*C,h,np.zeros_like(h)],axis=1)
    v=pinhole(q[:7],p,1200,900)[:,1]
    levels=np.interp(SEAMS,v[::-1],h[::-1])
    distance=np.r_[0,np.cumsum(np.hypot(np.diff(h),np.diff(radius(h))*C))]
    steps=-np.diff(np.interp(levels,h,distance))
    print('West courses',len(steps),'length',steps.sum().round(3),
          'P10/median/P90',np.percentile(steps,[10,50,90]).round(3))
    shell=(BASE/'vele.js')
    if shell.exists():
        src=shell.read_text().split('const courses=')[1].split('\n]')[0]
        assert np.array_equal(json.loads(src.strip()[:-1]+']'),levels.round(3))
    e=err(q)
    return q[:7],e[use],e[extra],{}


def south():
    # Original 5637 x 3758 photograph reduced to width 1180.
    frame=1180,1180/1.5
    data=[]
    def spot(r,h,k,x,y,weight):
        data.append([*position(r,h,k+2,center=(108,29.49)),x,y,weight])
    spot(0,43.089,1.5,512.25,138.68,1.3)
    spot(.998,42.374,1.5,515.9,151.19,1.5)
    spot(.931,42.032,1.5,517.3,158.85,1.7)
    for k,x,y in [(1.5,584.1,319.35),(.5,779.55,354.0)]:
        spot(11.1765/C,31.645,k,x,y,2.4)
    for k,x,y in [(1.5,578.45,406.8),(.5,750.5,433.17)]:
        spot(11.24,28.178,k,x,y,3.25)
    for k,x,y in [(1.5,583.35,343.61),(.5,779.23,375.12)]:
        spot(11.193/C,30.589,k,x,y,3.05)
    points=np.array(data)
    # Horizontal intersections with silhouette and arris at fixed image Y.
    edge=np.c_[[578.5,599.5,615.5,625.5,635.5,644.5,652.5,660,666.5,673,
                679.5,684.5,689,693.5,699,703,707,710.5,714,717.5,720.5,
                723.5,726,728.5,731.5,734,736.5,739,741.5,744],169.5+6*np.arange(30)]
    arris=CAPSEAMS[:,:2]
    lanes=[]
    for k,samples,step in [(.5,edge,3),(1.5,arris,4)]:
        ray=np.array([position(r,h,k+2,center=(108,29.49)) for r,h in courses()])
        lanes.append((ray,samples,np.arange(len(samples))%step==1))

    def resid(q):
        e=pinhole(q,points[:,:3],*frame)-points[:,3:5]
        values=[]
        for ray,uv,use in lanes:
            v=pinhole(q,ray,*frame)
            part=v[v[:,1].argmin():]
            values.append((np.interp(uv[:,1],part[:,1],part[:,0])-uv[:,0],use))
        return e,values

    init=np.array([-2,1.605,49,-.146,.263,2745,-.018])
    def loss(q):
        e,values=resid(q)
        (x,i),(y,j)=values
        return np.r_[(e[:7]/points[:7,5:]).ravel(),(q-init)/[15,.17,16,.15,.16,89,.035],x[i]/3,y[j]/3.9]
    q=least_squares(loss,init,x_scale='jac',loss='soft_l1',f_scale=2).x
    e,values=resid(q)
    return q,e[:7],e[7:],dict(zip(['silhouette','arris'],values))


def plate(item,params,measured,crop,size,title,read):
    q,controls,holdout,curves=params
    left,top,right,bottom=crop
    width,height=right-left,bottom-top
    w,h=item['frame']
    raw=w/measured
    zoom=size[0]/width
    assert np.isclose(size[1]/height,zoom)
    front,up=camera_axes(q)
    def fov(v):
        return np.degrees(2*np.arctan(.5*v/(raw*q[5])))
    cam=np.r_[q[:3],q[:3]+front*(80 if w==4000 else 115),fov(height),0,up].round(9).tolist()
    report=dict(key=item['id'].removesuffix('-raw'),id='fiore',
        source=item['id'],inside=False,walkable=False,
        title=title,read=read,credit={k:item[k] for k in ('title','author','page','license')},
        sha256=item['sha256'],original=item['frame'],crop=crop,size=size,camera=cam,
        fov=cam[6],hShift=round(1-(w-2*left)/width,10),shift=round(1-(h-2*top)/height,10),
        fullFov=round(float(fov(h)),9))
    for label,prefix,points in [('marks','rms',controls),('holdout','holdoutRms',holdout)]:
        report[label]=len(points)
        report[prefix+'OriginalPx']=round(rms(points)*raw,4)
        report[prefix+'CropPx']=report[prefix+'OriginalPx']
        report[prefix+'Px']=round(rms(points)*raw*zoom,4)
    for name,(e,use) in curves.items():
        report[name+'Samples']=int(use.sum())
        report[name+'Holdout']=int((~use).sum())
        report[name+'HoldoutRmsXPx']=round(float(np.sqrt(np.mean(e[~use]**2)))*raw*zoom,4)
    report['capture']=item['capture']
    return report


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--photos',type=Path)
    cli.add_argument('--output',type=Path,default=HERE/'vele.json')
    args=cli.parse_args()
    src={p['id']:p for p in json.loads((HERE/'photographs.json').read_text())}
    rows=[
        plate(src['c3_9-raw'],tower(),1200,[0,0,2100,3000],[630,900],
          '从乔托钟楼看穹顶的瓦缝',
          '顺着两道白色石肋看向檐沟。西面和西南面各有三排圆孔，水迹沿瓦面向下延伸。西侧有一座白石小门。栏后游客按实景分组摆放，远山和街景仍有差异。'),
        plate(src['d1_6-raw'],south(),1180,[1605,384,4005,2352],[600,492],
          '南后殿小穹顶的转角',
          '沿陶色顶饰往下看，两坡的瓦缝在转角处交汇，石栏下方能看到一串尖拱。顶端几排和檐口下缘有遮挡，左侧墙体与右下斜撑的位置仍有偏差。'),
    ]
    if args.photos:
        for row in rows:
            path=args.photos/(row['source']+'.jpg')
            assert hashlib.sha256(path.read_bytes()).hexdigest()==row['sha256']
            with Image.open(path) as original:
                assert list(original.size)==row['original']
                exif=original.getexif()
                meta=exif.get_ifd(34665)
                assert row['capture']=={'camera':str(exif[272]),'date':str(meta[36867]),
                    'focalMm':float(meta[37386]),'equivalent35mm':int(meta[41989])}
    args.output.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')
    for r in rows:
        print(r['key'],'fov',r['fov'],'RMS original / plate',r['rmsOriginalPx'],r['rmsPx'],
              'holdout',r['holdout'],r['holdoutRmsPx'])


if __name__=='__main__':
    main()
