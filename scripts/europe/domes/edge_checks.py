"""Check Italy/Prague paving joins from local WebGL readbacks.

Read the actual rendered substrate and final street pixels, without
photographic filters. Pixel colour distance here describes a material
change across a join, not the geometric accuracy of a city survey.
"""
from argparse import ArgumentParser
from pathlib import Path
import json
import cv2 as cv
import numpy as np


WEB = Path(__file__).resolve().parents[3]/'web/europe'
ROOT = Path('/tmp/ai-runs/home/europe/domes/study/edges')
CITIES = ['Fiore','Trajan','Navona']
STEPS = [(0,-1),(1,0),(0,1),(-1,0)]


def inspect(directory,tag):
    audit = json.loads((directory/(tag+'-audit.json')).read_text())
    maps = [cv.imread(str(directory/f'{tag}-joint{i}.png')).astype('f') for i in (0,1)]
    scores = []
    for k,(name,sides) in enumerate(zip(CITIES,audit['heights'])):
        idx = int(k>0)
        x0,z0,x1,z1,q = audit['rects'][idx]
        im = maps[idx]
        assert im.shape[:2]==((z1-z0)*q,(x1-x0)*q)
        for d,side,offset in zip('NESW',sides,STEPS):
            raw = np.array(side,dtype=object)
            a = np.array(raw[:,2:].tolist(),float)
            both = ~np.isnan(a[:,1,1])&~np.isnan(a[:,2,1])
            jump = np.absolute(a[:,1,0]-a[:,2,0])
            xz = raw[:,:2].astype(float)
            def sample(t):
                pts = (xz+np.array(offset)*t-[x0,z0])*q-.5
                return cv.remap(im,np.float32(pts.reshape((-1,1,2))),None,cv.INTER_LINEAR)[:,0]
            delta = np.linalg.norm(sample(-.5)-sample(.5),axis=1)
            scores.append((name+' '+d,both,jump,np.percentile(delta,[50,90])))
    print(tag,'views',len(audit['samples']),'pairs',sum(len(t[1]) for t in scores))
    print('worst 2 mm cross-section',round(1000*max(audit['seams']),3),'mm')
    return audit,scores


def verify(directory,prior,current):
    before,a = inspect(directory,prior)
    after,b = inspect(directory,current)
    assert before['eyes']==after['eyes'] and before['rects']==after['rects']
    assert before['raw']==after['raw'] and after['reset']==0
    for i in range(len(after['rects'])):
        old,new = [(directory/f'{tag}-raw{i}.png').read_bytes() for tag in (prior,current)]
        assert old==new, f'Original Prague changed in region {i}'
    for i,eye in enumerate(after['eyes']):
        if len(eye)<6 or not eye[5]:
            continue
        old,new = [(directory/f'{tag}-{i}.jpg').read_bytes() for tag in (prior,current)]
        assert old==new, f'Original Prague changed at eye {i}'
    print('Original Prague and round-trip positions unchanged')
    print('                     40 cm span     RGB median and 90%    paths open')
    for (name,pair,jump,col),(key,active,step,now) in zip(a,b):
        print(f'{name:12} {max(jump)*1000:5.1f}→{max(step)*1000:5.1f} mm  '
              f'{col[0]:5.1f}→{now[0]:4.1f}  {col[1]:5.1f}→{now[1]:4.1f}    {pair.sum():3}→{active.sum():3}')
        assert name==key
        assert now[0]<12 and (now[0]<=col[0] or name in ('Trajan W','Navona E'))
        assert not any(pair&~active), f'Lost walking paths on {name}'
        assert max(step)<.045
    g = after['grade']
    print('graded triangles',g,'garden',after['beds'])
    assert g['count']>3500 and g['count']==g['visible'] and g['curb']>0
    assert max(g[s] for s in ('worst','lookup','below','walk'))<.00001
    assert max(after['seams'])<.013
    assert after['beds'] and after['beds'][0]['north']>0
    assert max(max(q['below'],q['walk']) for q in after['beds'])<.00001
    # The original registration of the museum is the control for the
    # full-size building after rigid displacement on the composite map.
    assert before['sourceDistrict']==after['sourceDistrict']
    for new,original in zip(after['district'],after['sourceDistrict']):
        assert new['id']==new['found']==original['found'] and new['walk'] is None
        assert new['surface']>=new['top']-.00001
        if new['id']=='86516':
            assert abs(original['top']-38.45)<.00001 and 39.19<new['top']<39.32
        else:
            assert abs(original['top']-new['top'])<.00002
        motion = np.hypot(original['x']-new['x'],original['z']-new['z'])
        expected = 11.4 if new['id'] in ('74591','74835') else 0
        assert abs(motion-expected)<.00001
        print('IPR',new['id'],'plan move %.2f, original → composite %.5f → %.5f m'%(
            motion,original['top'],new['top']))
    retained = after['retained']
    print('Retained street geometry',retained)
    assert retained['registered']==87 and retained['triangles']>14000
    assert retained['positions']>15000 and retained['nonfinite']==retained['outside']==0
    assert retained['rail']>50 and retained['railMax']<.00001
    for old,new in zip(before['crossings'],after['crossings']):
        assert len(old)==len(new)
        assert all(b is not None for a,b in zip(old,new) if a is not None)
        assert all(b is not None for b in new[1::3])
        print('Centre and both sides at ±1.5 m',len(new)-new.count(None),'/',len(new))
    print('IPR ground before and after DMR 5G adjustment')
    for (x,z,a),(_,_,b) in zip(before['terrainHeights'],after['terrainHeights']):
        print(f'  ({x},{z}) {a:.2f}→{b:.2f} m')
    poses = {p['index']:p for p in after['samples']}
    for i in [*range(14,29),40,41,43,44,45,*range(57,64),73,74,77,78,79,84,85,87,96,97,98]:
        assert poses[i]['landing'] is not None, f'Check foot placement of eye {i}'


def drains():
    img = cv.imread(str(WEB/'prague/data/detail.webp'),cv.IMREAD_GRAYSCALE)
    drain = img[2145:2171,1188:1216]
    boxes = [(1180,2100,1280,2200),(1121,2041,1238,2123),(1088,1905,1175,1976)]
    scores = []
    for x,z,r,s in boxes:
        patch = img[z:s,x:r]
        score = max(cv.matchTemplate(patch,np.ascontiguousarray(drain[::i,::j]),
                    cv.TM_CCOEFF_NORMED).max() for i in [-1,1] for j in [-1,1])
        scores.append(float(score))
    print('Drain template response, old and two replacements',np.round(scores,3))
    assert scores[0]>.99 and max(scores[1:])<.65


def phase(directory,tag):
    data = json.loads((directory/f'{tag}-audit.json').read_text())
    im = cv.imread(str(WEB/'fabric/setts.webp'))[:,:,::-1].astype('f')/255.
    image = cv.GaussianBlur(im,(0,0),2.21)
    for i,((l,t,r,b,k,alt),name) in enumerate(zip(data['rects'],('Fiore W','Fiore E','Trajan S'))):
        actual = cv.imread(str(directory/f'{tag}-joint{i}.png'),cv.IMREAD_GRAYSCALE).astype('f')
        px,pz = np.meshgrid(l+(np.arange(actual.shape[1])+.5)/k,t+(np.arange(actual.shape[0])+.5)/k)
        high = lambda a:a-cv.GaussianBlur(a,(0,0),7.5)
        observed = high(np.log(actual+3.))
        margin = [px-326,651-px,318-pz][i]
        results = []
        u = (.02379*px-.99972*pz)
        v = (.99972*px+.02379*pz)
        for x,z in ((u,v),(v,-u),(-u,-v)):
            U,V = 776+752*np.mod(x/1.98,1)-.5,8+752*np.mod(z/1.76,1)-.5
            R,G,B = cv.remap(image,np.float32(U),np.float32(V),cv.INTER_LINEAR).transpose(2,0,1)
            amplitude = np.clip(1+(1.99*R-1)*1.27-.25*(G-.502)+.49*(B-.502),.19,2.13)
            expected = high(np.log(amplitude))
            masks = [(margin>-.96)&(margin<-.08),(margin>.08)&(margin<.96)]
            results.append([np.corrcoef(observed[m],expected[m])[0,1] for m in masks])
        score = np.array(results)
        print(name,'stone phase, outside / inside, then 90° and 180°',score.round(3).tolist())
        # stone-samples.py mirrors at the edges. The reverse direction
        # preserves some joints, but must never fit as well as the true
        # phase. A quarter turn should destroy the correlation.
        assert np.min(score[0])>.64 and np.max(np.abs(score[1]))<.12
        assert np.min(score[0]-score[2])>.25


if __name__=='__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--folder',type=Path,default=ROOT)
    cli.add_argument('--compare',nargs=2,metavar=('OLD','NEW'))
    cli.add_argument('--micro',help='Prefix passed to edge_views.cjs with MICRO=1')
    args = cli.parse_args()
    drains()
    if args.compare:
        verify(args.folder,*args.compare)
    if args.micro:
        phase(args.folder,args.micro)
