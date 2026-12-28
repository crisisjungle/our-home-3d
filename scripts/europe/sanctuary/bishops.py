"""Check Milan high-altar silver figures without fetching images or video.

--views FILE writes camera inputs for review.cjs. The projected outline test
needs only recorded plate measurements. Supply --renders DIR [DIR ...] to
measure grayscale against permitted local --plates and/or --frames.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np

from registration import pose, points44

here=Path(__file__).resolve().parent
repo=here.parents[2]
t=json.loads((repo/'web/europe/inside/tilt.json').read_text())


# In tilt.js track time zero starts one frame after the nominal clip origin.
def key(s):
    u=(s*t['rate']-t['first'])/t['step']
    a,b=(np.interp(u,np.arange(len(t['keys'])),col) for col in np.array(t['keys']).T)
    x,y,z=t['eye']
    return dict(eye=[x,y,z],target=[x+100*np.cos(a),y+100*np.tan(b),z+100*np.sin(a)],fov=t['fov'],w=960,h=540)


def c44():
    x,y,z,a,b,r,f,u,v=pose(points44,[91,1.496,-3,-.224,.142,0.,2290,480,358])
    return dict(eye=[x,y,z],target=[x+10*np.cos(a),y+10*np.tan(b),z-10*np.sin(a)],
                fov=360/np.pi*np.arctan(360/f),w=960,h=720,hShift=1-u/480,shift=1-v/360,roll=-r)


def frontal(x,y,z,d,e,f,w=800,h=1024):
    return dict(eye=[x,y,z],target=[120.3,d,e],fov=f,w=w,h=h)


views={'514':dict(eye=[55.466,1.521,0],target=[155.466,7.839,0],fov=12.828,w=960,h=540),
       **{'517_'+str(s):key(s) for s in [1.24,3.5,6.76]},
       'ccs19':dict(eye=[58.733,1.502,0],target=[158.733,1.502+100*np.tan(np.radians(3.203)),0],fov=13.726,w=1920,h=1451),
       'ccs14':dict(eye=[58.986,1.606,0],target=[158.986,1.606+100*np.tan(np.radians(8.311)),0],fov=19.322,w=1280,h=957),
       'ccs16':dict(eye=[91.01119,1.64855,13.83414],
                    target=[91.01119+10*np.cos(.5076),1.64855+10*np.tan(.27482),13.83414-10*np.sin(.5076)],
                    fov=360/np.pi*np.arctan(712/1714.20977),w=1920,h=1424,
                    hShift=1-934.05434/960,shift=1-721.25528/712,roll=-.00138),
       'iw44':c44(),'west':frontal(91,1.63,0,5.84,0,24,1180,1010),'close':frontal(94.7,1.63,-1.3,5.42,0,13.2,1148,883)}
for n,s in [('left',-1),('right',1)]:
    for tag,z in [('',0),('-side',s*13.83),('-in',s*-10.)]:
        views[n+tag]=frontal(91.,1.63,z,4.895,s*4.12,6.1,685,894)
    views[n+'-outer']=frontal(95.,1.63,s*8.5,4.895,s*4.12,6.8,685,894)
for n in ['514','517_1.24','ccs19','iw44','west','left','right']:
    for tag,L in [('dusk',.54),('night',1)]:
        views[n+'-'+tag]={**views[n],'night':L}


def project(cam,xyz):
    eye=np.array(cam['eye'])
    ray=np.array(cam['target'])-eye
    ray/=np.linalg.norm(ray)
    side=np.cross(ray,cam.get('up',[0,1,0]))
    side/=np.linalg.norm(side)
    roll=cam.get('roll',0)
    right=side*np.cos(roll)+np.cross(side,ray)*np.sin(roll)
    down=np.cross(ray,right)
    w,h=cam['w'],cam['h']
    r=np.array(xyz)-eye
    origin=[w*.5*(1-cam.get('hShift',0)),h*.5*(1-cam.get('shift',0))]
    xy=(r@np.stack([right,down]).T)/np.expand_dims(r@ray,-1)
    return origin+xy*h*.5/np.tan(np.radians(cam['fov'])*.5)


def strip(im,cx,y0,y1):
    h=y1-y0
    def crop(x,y,r,v):
        return np.median(im[round(y0+h*y):round(y0+h*(y+v)),round(cx+h*x):round(cx+h*(x+r))])
    return np.array([crop(-.038,.091,.076,.06),crop(-.061,.362,.122,.31),crop(-.065,.84,.13,.086)])


# Horizontal centre, top, bottom in each source frame. None = occluded.
shots={'ccs19':[(550,627,849),(1356,618,849)],
       'ccs14':[(655,1029,1188),(1227,1027,1193)],
       'ccs16':[(880,981,1096),None],
       'iw44':[None,(462,207,407)]}
data={'517_1.24':[(137,210,381),(765,216,393)],
      '517_3.5':[(144,274,440),(771,278,456)],
      '517_6.76':[(142,359,526),(771,361,534)],
      '514':[(342,266,356),(655,266,357)]}
p=repo/'scripts/europe/ambulatory/axialCapitals.json'
cams={
    '12': dict(json.loads(p.read_text())['choir'],w=1920,h=2889),
    '14': dict(views['ccs14'],w=1920,h=1436),
    '16': views['ccs16']}

# Chor 2, 4 and 6. Plinth centre x, plinth base y, mitre top y, then
# (row, leftmost edge, rightmost edge), including the crozier. The Chor 6
# pose in registration.py used axis points but none of these section widths.
found={
    '12': [[530,2440,2210,[(2229,514,542),(2255,524,589),(2276,507,585),(2286,490,584),(2297,489,582),(2313,507,580),(2335,504,580),(2350,503,580),(2388,494,571),(2415,499,568),(2436,499,559)]],
        [1360,2441,2201,[(2229,1345,1376),(2257,1353,1423),(2278,1332,1418),(2289,1310,1415),(2304,1313,1410),(2320,1332,1405),(2340,1331,1399),(2350,1331,1396),(2383,1331,1389),(2410,1340,1384),(2437,1330,1390)]]],
    '14': [[656,1189,1030,[(1046,647,669),(1061,655,699),(1077,643,697),(1087,630,696),(1094,629,694),(1110,642,694),(1126,641,693),(1144,638,689),(1153,636,687),(1177,636,683),(1186,635,678)]],
        [1228,1193,1027,[(1049,1217,1237),(1068,1222,1269),(1078,1209,1268),(1088,1192,1265),(1098,1199,1263),(1111,1211,1261),(1127,1208,1256),(1146,1209,1252),(1156,1210,1249),(1174,1214,1246),(1190,1207,1249)]]],
    '16': [[881,1098,981,[(994,872,900),(1005,874,900),(1019,851,900),(1026,851,899),(1034,864,898),(1047,866,899),(1058,865,896),(1075,864,893),(1084,869,894),(1096,862,900)]],None]
}


# Use a fixed nominal axis in both variants. Remove framing and scale
# when comparing shape, retaining raw pedestal offsets as a separate check.
def outline(side,mesh,key,entry):
    cx,vb,vt,section=entry
    cam=cams[key]
    P=np.array(mesh['p']).reshape(-1,3)
    z=-4.12+8.24*side
    top,foot=project(cam,[[120.30,5.985,z],[120.30,3.787,z]])
    rp=project(cam,P)
    idx=np.array(mesh['tri']).reshape(-1,3)
    edges=np.vstack([idx[:,[0,1]],idx[:,[0,2]],idx[:,[1,2]]])
    A,B=rp[edges[:,0]],rp[edges[:,1]]
    d=[]
    for y,l,r in section:
        t=(vb-y)/(vb-vt)
        mid=top*t+foot*(1-t)
        rows=(A[:,1]>mid[1])!=(B[:,1]>mid[1])
        x = A[rows,0]+(B[rows,0]-A[rows,0])*(mid[1]-A[rows,1])/(B[rows,1]-A[rows,1])
        yhat=cx+(np.array([min(x),max(x)])-mid[0])*(vb-vt)/(foot[1]-top[1])
        d.append(yhat-[l,r])
    return np.array(d),np.round(foot-[cx,vb],1)


def check_mesh(label, meshes):
    errors=[]
    for k,entries in found.items():
        for side,entry in enumerate(entries):
            if not entry:
                continue
            e,offset=outline(side,meshes[side],k,entry)
            errors.extend(e.ravel())
            print(label,'ccs'+k,'LR'[side],'outline RMS, max, foot offset (px)',
                  round(np.sqrt(np.mean(e**2)),2),round(abs(e).max(),2),offset)
    print(label,len(errors),'edges RMS, max (px)',
          round(np.sqrt(np.mean(np.square(errors))),2),round(np.max(np.abs(errors)),2))


def plate(folder,k):
    key=k if k=='iw44' else k+'L'
    path=folder/(key+'.jpg')
    if not path.exists():
        path=folder/(k+'.jpg')
    digest=json.loads((here.parent/'plates.json').read_text())[key]['sha256']
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError(f'Plate {key} has a different SHA-256')
    return path


def measure(args):
    import cv2 as cv
    samples={}
    if args.plates:
        for k in ('ccs12','ccs20','ccs21'):
            plate(args.plates,k)
        for k,points in shots.items():
            samples[k]=(plate(args.plates,k),points)
    if args.frames:
        for k,points in data.items():
            name='349049514-4.5.jpg' if k=='514' else '349049'+k.replace('_','-')+'.jpg'
            samples[k]=(args.frames/name,points)
    for folder in args.renders:
        for k,view in views.items():
            path=folder/(k+'-model.jpg')
            actual=cv.imread(str(path),0)
            if actual is None or actual.shape!=(view['h'],view['w']) or actual.std()<1:
                raise ValueError(f'Missing, blank or resized render {path}')
        errors={}
        for k,(path,points) in samples.items():
            ref=cv.imread(str(path),0)
            if ref is None or (k in data and ref.shape!=(561,996)):
                raise ValueError(f'Check the local frame and its dimensions: {path}')
            render=cv.imread(str(folder/(k+'-model.jpg')),0)
            for side,point in enumerate(points):
                if not point:
                    continue
                z=-4.12+8.24*side
                top,foot=project(views[k],[[120.3,5.985,z],[120.3,3.787,z]])
                original=strip(ref,*point)
                current=strip(render,top[0],top[1],foot[1])
                print(folder.name,k,'LR'[side],'mitre, robe, hem',original,current)
                group='film' if k in data else k
                errors.setdefault(group,[]).append(np.abs(current-original))
                if k in ('517_3.5','517_6.76'):
                    errors.setdefault('later frames',[]).append(np.abs(current-original))
        for group,rows in errors.items():
            err=np.array(rows)
            print(folder.name,group,'mitre+robe MAE',round(err[:,:2].mean(),2),
                  'hem MAE',round(err[:,2].mean(),2))


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--views',type=Path)
    parser.add_argument('--before-mesh',type=Path,help='Optional isolated indexed meshes from an earlier build')
    parser.add_argument('--renders',type=Path,nargs='+')
    parser.add_argument('--plates',type=Path)
    parser.add_argument('--frames',type=Path,help='Optional local 996 x 561 preview frames, for measurement only')
    args=parser.parse_args()
    if args.views:
        args.views.write_text(json.dumps(views))
    if args.before_mesh:
        check_mesh('before',json.loads(args.before_mesh.read_text()))
    check_mesh('current',json.loads(subprocess.check_output(['node',here/'bishops.cjs'])))
    if args.renders:
        measure(args)


if __name__=='__main__':
    main()
