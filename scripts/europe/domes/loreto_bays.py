"""Control points for the two diagonal chapels that flank Loreto's sanctuary.

Coordinates are local to the centre of the opening. Positive u points
towards the altar, v to the observer's right. Two images at 500 px width.
The rear paintings and the ceiling textures also inform the model. Their
agreement with it should not be used as a survey of the actual building.
"""
import argparse
from pathlib import Path
import json
import hashlib
import numpy as np
from scipy.optimize import least_squares
from bernardo import pinhole, camera_axes

HERE=Path(__file__).resolve().parent
# Common metrical estimates. The absolute scale of the plan uses the existing
# internal nave radius. Walls in the plan are irregular thick black strokes.
# Use the same shell for all four conches and let their relief vary by bay.
shell=dict(spring=6.194, barrel=.706, radius=1.929, clear=4.24,
           dado=1.825, shelf=1.635, top=5.027, bottom=2.504, head=8.261)
# Metrical trace of the rear outline, measured in the embedded 395 x 718
# raster. Only numeric marks are retained. The altar interrupts the middle
# of each semicircular wall, so sample beyond the altar at v = 0.
plan=[[1,312,406],[3,315,643],[5,74,644],[7,78,406]]
sx=123.5/7.36


def plan_check():
    points=[]
    for i,x,y in plan:
        a=i*np.pi/4
        dx=(x-195.)/sx
        dz=(y-523.)/sx
        points.append(round(float(dx*np.sin(a)-dz*np.cos(a)-7.36),3))
    return dict(planMarks=plan,depths=points,mean=round(float(np.mean(points)),3),
                oldDepth=3.26,newDepth=round(shell['radius']+shell['barrel'],3))


def marks():
    out=[]
    s,e,r,w=[shell[k]for k in ['spring','barrel','radius','clear']]
    w/=2
    top,bot,dado=[shell[k]for k in ['top','bottom','dado']]
    def put(name,u,y,v,mag,cr,sd=3):
        out.append((name,u,y,v,mag,cr,sd))
    def curve(name,y,angle,inset,M,C,sd=3):
        put(name,e+(r-inset)*np.cos(angle),y,(r-inset)*np.sin(angle),M,C,sd)
    for j,z in enumerate([-1,1]):
        put('portal',-.035,s,w*z,[(118,218),(433,214)][j],[(125,182),(420,230)][j])
        put('rim',-.146,s,(w+.363)*z,[(86,217),(466,213)][j],[(84,180),(437,235)][j],5)
        put('barrel',e-.146,s,(r+.123)*z,[(128,235),(422,229)][j],[(125,193),(401,246)][j],5)
        put('dome',e,s,(r-.045)*z,[(147,246),(401,240)][j],[None,(376,245)][j],4)
        put('bust',-.14,shell['head'],2.054*z,[(130,81),(422,78)][j],[(126,35),(406,89)][j],3.3)
        put('plinth',-.28,2.048,(w+.032)*z,[(89,537),(469,534)][j],[(104,531),(450,536)][j],6)
        put('return',e,dado,(r-.032)*z,[(126,548),(419,547)][j],[None,(397,561)][j],6)
        curve('upper',top,.391*z,.078,[(224,356),(315,354)][j],[(168,337),(251,346)][j])
        curve('lower',bot,.391*z,.078,[(222,512),(318,510)][j],[(168,507),(250,515)][j])
        curve('jamb',top+.15,.679*z,.08,[(194,345),(344,344)][j],[(140,328),(285,335)][j],4)
        curve('column',dado,.679*z,.067,[(194,554),(349,554)][j],[(136,562),(290,564)][j],4)
        curve('corner',dado,1.265*z,.077,[(145,552),(401,550)][j],[(119,562),(364,560)][j])
        curve('arch',4.684,1.072*z,.046,[(159,362),(384,363)][j],[None,(337,356)][j],5)
        curve('sill',2.564,1.072*z,.046,[(158,502),(387,504)][j],[None,(336,507)][j],5)
    # Only use the symmetric crowns for the frontal view. In the oblique
    # image the highest projected point is not directly over the centre.
    for n,x,h,p in [('inner',-.035,w,(276,86)),('outer',-.146,w+.363,(276,56)),
                    ('rear',e-.146,r+.123,(271,119)),('vault',e,r-.045,(272,133))]:
        put(n,x,s+h,0,p,None,4)
    curve('cornice',s-.137,0,.06,(272,299),(211,279))
    curve('shelf',shell['shelf'],0,.484,(269,566),(218,578))
    curve('centre',top,0,.078,(269,358),(214,343))
    return out


def fit(j):
    size=[500,759-9*j]
    controls=[m for m in marks() if m[4+j]]
    xyz=np.array([m[1:4] for m in controls])
    uv=np.array([m[4+j] for m in controls])
    sd=np.array([m[6] for m in controls])
    if j:
        start=np.array([-10.44,1.648,-4.08,.359,.213,873.,.005])
        sigma=[1.37,.128,.94,.093,.129,157,.051]
    else:
        start=np.array([-8.11,1.658,-.175,.003,.273,621.,-.008])
        sigma=[1.18,.083,.46,.041,.125,39,.035]
    def error(p):
        return pinhole(p,xyz,*size)-uv
    def residual(p):
        u=(p[0]+7.36-(-1)**j*p[2])*np.sqrt(.5)
        # Keep the eye in the cross aisle or beyond the first bank of pews.
        shift=max(0,abs(u)-.307) if not j else max(0,u+4.934)
        return np.r_[(error(p)/sd[:,None]).ravel(),(p-start)/sigma,shift/.004]
    q=least_squares(residual,start,x_scale='jac').x
    return q,error(q),size


def to_world(p,j,vector=False):
    x,y,z=p
    x+=0 if vector else 7.36
    base=0 if vector else 10
    d=(-1)**j
    return np.array([base+(x-d*z)*np.sqrt(.5),y,(z+d*x)*np.sqrt(.5)])


def camera(q,j,height):
    front,up=camera_axes(q)
    fov=np.degrees(2*np.arctan(height*.5/q[5]))
    eye=to_world(q[:3],j)
    target=to_world(q[:3]+front*11,j)
    return np.r_[eye,target,fov,0,to_world(up,j,True)].round(9).tolist()


def rail_dimensions(j):
    # Front face, elevation, offset, half gap, outer envelope, post pitch.
    # Fit only the rail layout after fixing the camera. The rear two
    # chapels have no suitable frontal overview; use the Magi as an estimate.
    values=([-.263,1.158,-.032,.573,2.113,.197],[-.251,.923,-.066,.502,2.189,.201])[j]
    return dict(zip(['front','height','mid','gap','edge','pitch'],values))


def rail(q,j,size):
    # Not supplied to the fit. The top front endpoints are the least
    # obscured. In the frontal view an observer hides the right pedestal.
    x,H,c,u,v,p=rail_dimensions(j).values()
    pts=np.array([[x,H,z]for z in [c-v,c-u,c+u,c+v]])
    obs=np.array([[86,610],[221,611],[470,619]] if not j else
                 [[103,641],[253,638],[331,636],[451,631]])
    if not j:
        pts=pts[[0,1,3]]
    return pinhole(q,pts,*size)-obs


def arch(q,j,size):
    # Read points on the arch and measure the closest curve. The crown in
    # the oblique view is deliberately checked as a curve, not as a corner.
    t=np.linspace(0,np.pi,7201)
    p=np.stack([-.035*t**0,shell['spring']+shell['clear']/2*np.sin(t),
                shell['clear']/2*np.cos(t)],axis=-1)
    curve=pinhole(q,p,*size)
    samples=np.asarray(([[126,172],[157,129],[203,102],[247,89],
                  [312,91],[369,115],[407,156],[429,196]] if not j else
                 [[132,150],[151,109],[176,82],[213,63],[242,57],
                  [285,61],[325,80],[373,121],[404,170],[417,208]]))
    return np.min(np.linalg.norm(curve[:,None,:]-samples[None,:,:],axis=-1),axis=0)


def rms(errors):
    return round(float(np.sqrt(np.sum(errors**2)/len(errors))),4)


def verify_plan(pdf):
    """Check the four rear wall marks against the original embedded raster."""
    from tempfile import TemporaryDirectory
    from subprocess import run
    from PIL import Image
    digest=hashlib.sha256(pdf.read_bytes()).hexdigest()
    if digest!='2b8a8748004e28f407bb895fcf7e3a99ff6d27cbb0f9dce1e8225a9f5818c0c0':
        raise ValueError('Review the new floor plan before reusing its pixel marks')
    with TemporaryDirectory(dir=pdf.parent) as tmp:
        run(['pdfimages','-j',str(pdf),tmp+'/p'],check=True)
        with Image.open(Path(tmp)/'p-000.jpg') as im:
            assert im.size==(395,718)
            values=np.asarray(im.convert('L'))
    for bay,x,y in plan:
        dx,dz=np.sign(x-195),np.sign(y-523)
        if not (values[y-dz,x-dx]>200 and values[y+dz,x+dx]<70):
            raise ValueError('Check the wall edge in bay '+str(bay))


def analyse(photos=None):
    sources=json.loads((HERE/'photographs.json').read_text())
    names=['loretoin_1-raw','loretoin_9-full','loretoin_13-raw','loretoin_2-raw',
           'loretoin_7-raw','loretoin_6-raw']
    if photos:
        for key in names:
            info=next(r for r in sources if r['id']==key)
            f=photos/(key+'.jpg')
            if hashlib.sha256(f.read_bytes()).hexdigest()!=info['sha256']:
                raise ValueError('Wrong photograph '+str(f))
    result=[]
    study={'plan':plan_check(),'shell':shell,'portraits':[]}
    for j,key in enumerate(names[:2]):
        params,delta,size=fit(j)
        railerr=rail(params,j,size)
        arcerr=arch(params,j,size)
        title=['三贤士小堂的半穹','苦像与八个圣物盒'][j]
        read=['从两位天使上方往上看，弧形肋线隔开半穹的三幅画。两侧是圣伯多禄和圣保禄，正中为《三贤士来朝》。地面和祭台有部分被前排座椅与参观者挡住。',
              '先看木十字架左右成对的圣物盒，再沿弧墙看向右侧壁画。正面细节借助另一幅近照，左侧壁画在照片里只能看清一部分。'][j]
        src=next(r for r in sources if r['id']==key)
        credit={k:src[k] for k in ['page','title','author','license']}
        result.append(dict(id='loreto',key=['loretoin_1','loretoin_9'][j],source=key,index=7+j,inside=True,
                           walkable=True,size=[2*v for v in size],camera=camera(params,j,size[1]),
                           marks=len(delta),rmsPx=rms(2*delta),title=title,read=read,credit=credit,
                           railSamples=len(railerr),railRmsPx=rms(2*railerr),arcSamples=len(arcerr),
                           arcRmsPx=rms(2*arcerr)))
        study['portraits'].append(dict(key=key,size=size,camera=params.round(10).tolist(),
                                        rail=rail_dimensions(j)))
    return result,study


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--photos',type=Path)
    parser.add_argument('--plan',type=Path)
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    if args.plan:
        verify_plan(args.plan)
    rows,study=analyse(args.photos)
    for key,obj in [('loreto_bays',rows),('loreto_conches',study)]:
        p=HERE/(key+'.json')
        if args.write:
            p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
        elif json.loads(p.read_text())!=obj:
            raise ValueError('Check geometry and regenerate '+p.name)
    print(study['plan'])
    for row in rows:
        print(row['key'],row['size'],row['marks'],row['rmsPx'],'px',
              'arch',row['arcRmsPx'],'rail',row['railRmsPx'],'FOV',row['camera'][6])


if __name__=='__main__':
    main()
