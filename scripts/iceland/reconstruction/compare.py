"""Score the same stationary views of the original build and the new one.
All masks are computed once in baseline coordinates. This measures image
agreement in a fixed local reconstruction, not absolute geographic error.
"""
from pathlib import Path
import argparse
import json,cv2
import numpy as np
from geo import Ground, axes
from depth import depth,backproject

def airborne():
    """Fixed poses for the two additional clips. Same 4K pixel convention."""
    directory=Path('refs/air14/data')
    records=[]
    for i in (20,24):
        times=json.loads((directory/f'time{i}.json').read_text())
        for row,t in zip(json.loads((directory/f'c{i}.json').read_text()),times,strict=True):
            assert t['name']==row['name']
            name=Path(row['name']).stem
            file=Path('work/sfm/check',name+'.png')
            records.append(dict(name=name,file=str(file),M=np.diag([1.6,1.6,1.])@row['M']))
    return records

def replay(folder, air, autumn, hold):
    """Decode only calibrated seconds in a pair of continuous recordings.

    The 4K originals are at 30000/1001 fps. The corresponding rendered
    camera runs at 30. aerial.cjs verifies the source frame numbers. The
    last key is an exclusive end pose so is never counted here.
    """
    lenses=json.loads((Path(__file__).parents[1]/'compare'/'views.json').read_text())
    take='Fall' if autumn else ''
    routes=[('C','caio20',20),('D','caio24',24)] if hold else [('A','caio',28),('B','caio2',25)]
    for label,scene,key in routes:
        run=folder/('fly'+label+take)
        stats=json.loads((run/'survey.json').read_text())
        info=stats['info'][scene+take]
        poses=lenses[scene][3]
        assert not stats['errors'] and info['count']==(len(poses)-1)*30
        assert info['sky']==(3 if autumn else 2)
        a=cv2.VideoCapture(str(air/f'Caio-344769{key}.mp4'))
        b=cv2.VideoCapture(str(run/'survey.mp4'))
        try:
            assert a.isOpened() and b.isOpened()
            for i,pose in enumerate(poses[:-1]):
                if not np.allclose(info['cameraPath'][i*30],pose,atol=1.e-8,rtol=0):
                    raise ValueError(f'Camera drift at {scene} + {i}s')
                for stream,number in ((a,14+i*30),(b,i*30)):
                    while stream.get(cv2.CAP_PROP_POS_FRAMES)<number:
                        if not stream.grab():raise ValueError(f'Unexpected end of {label}')
                ok,raw=a.read()
                valid,test=b.read()
                assert ok and valid
                e,n,z,x,y,h,fov,roll=pose
                f=1080/np.tan(np.radians(fov*.5))
                rotation=axes(np.arctan2(x-e,y-n),np.arctan2(h-z,np.hypot(x-e,y-n)),-roll)
                K=np.array([[f,0,1920],[0,f,1080],[0,0,1.]])
                P=K@rotation@np.c_[np.eye(3),-np.array([e,n,z])]
                yield dict(name=f'{scene}_{i+1:03}',M=P,images=(raw,test))
        finally:
            a.release()
            b.release()


def measure(folder,hold=False,autumn=False,air=None):
    info=Path('work/sfm/hd.json')
    folder=Path(folder)
    names=replay(folder,air,autumn,hold) if air else (airborne() if hold else json.loads(info.read_text()))
    records=[]
    cv2.setNumThreads(4)
    reference=Ground().points(-312,848,288,2392,1.)[::-1].copy().astype('f')
    for v in names:
        name=v['name']+('Fall' if autumn else '')
        if air:
            raw,test=v['images']
        else:
            raw=cv2.imread(v['file'])
            test=cv2.imread(str(folder/(name+'.jpg')))
        if test is None:raise ValueError('Missing comparison image '+name)
        h,w=test.shape[:2]
        if (w,h)!=(1920,1080):raise ValueError('Use the 1920×1080 reference cameras')
        if raw is None or raw.shape[:2]!=(2160,3840):
            raise ValueError('Missing native frame '+name)
        photo=cv2.resize(raw,(w,h),interpolation=cv2.INTER_AREA)
        M=(np.diag([.5,.5,1])@np.asarray(v['M'])).astype('f')
        D=depth(reference,M,w,h)
        E,N,H=backproject(M,D).transpose(2,0,1)
        # Keep the sky, near-vertical silhouette, buildings and moving water
        # out of the comparison. Never estimate an extra shift on the result.
        terr=(D<3700.)&(E>-140)&(E<684)&(N>220)&(N<1870)
        inside=cv2.erode(terr.astype('uint8'),np.ones((51,51),np.uint8)).astype(bool)
        masks={'mountain':inside&(H>158.),'meadow':inside&(H>24.)&(H<113.)&(E>32.)&(E<380.)&(N<989.)}
        band=lambda a:np.log(9.+cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype('f'))
        def pyramid(a):
            v=band(a)
            x,y,z=[cv2.GaussianBlur(v,(0,0),s) for s in [1.3,5.,18.]]
            return [x-y,y-z]
        pa,pb=pyramid(photo),pyramid(test)
        row={'view':name}
        for region,m in masks.items():
            if m.sum()<2000:continue
            cor=[]
            for p,q in zip(pa,pb):
                a=np.clip(p[m],-.42,.42)
                b=np.clip(q[m],-.42,.42)
                cor.append(float(np.corrcoef(a,b)[0,1]))
            row[region]={'pixels':int(m.sum()),'fine':cor[0],'medium':cor[1]}
        # Discontinuity in the blue channel along the top of the mountain.
        # Use a shared ROI and ignore the lower slopes behind far mountains.
        x=np.arange(w)
        y=np.argmax(terr,axis=0)
        i=(y>36)&(y<.42*h)&(H[y,x]>215.)
        x=x[i]
        y=y[i]
        def silhouette(img):
            blue=img[:,:,0].astype('f')
            signs=cv2.GaussianBlur(blue,(5,5),1.09)
            k=np.argmax(signs[y+np.arange(-33,31)[:,None],x]-signs[y+np.arange(-30,34)[:,None],x],axis=0)
            return y+k-31
        a=silhouette(photo)
        b=silhouette(test)
        diff=a-b
        row['ridge']={'columns':len(x),'mean':float(np.abs(diff).mean()),'signed':float(diff.mean()),'p90':float(np.percentile(abs(diff),90))}
        records.append(row)
    summary={f'{r}-{m}':round(float(np.mean([v[r][m] for v in records if r in v])),5)
             for r,l in (('mountain',['fine','medium']),('meadow',['fine','medium']),('ridge',['mean','signed','p90'])) for m in l}
    print(folder,summary)
    out='scores.json'
    if air:
        assert len(records)==(19 if hold else 43)
        out='scores-'+('CD' if hold else 'AB')+('-fall' if autumn else '-day')+'.json'
    (folder/out).write_text(json.dumps(dict(summary=summary,frames=records),indent=2)+'\n')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hold',action='store_true')
    parser.add_argument('--autumn',action='store_true')
    parser.add_argument('--air',type=Path,help='source folder for aerial.cjs playback scoring')
    parser.add_argument('folders',nargs='+')
    args=parser.parse_args()
    for path in args.folders:measure(path,args.hold,args.autumn,args.air)
