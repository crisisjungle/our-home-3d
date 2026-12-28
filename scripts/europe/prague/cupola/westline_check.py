"""Compare the west IPR layer with the previous skyline, original survey
and 2017 photograph. Use the registered cylindrical projection without
fitting any parameters here. Run in the external cache directory.
"""
import argparse
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

from westline import HERE, EYE, RECT, F, source, select, stems
from sources import MeshData
from strahov import sector
from survey import surface

sys.path.insert(0,str(HERE.parent/'roofline'))
from projection import cylindrical, solve, plate, MONASTERY, RANGE, SOURCE, SIZE
from registration import axes, TIES

SCENE = HERE.parents[3]/'web/europe/prague'
COLUMNS = 418
TOP = 175
BOTTOM = 294


def project(groups, pose, restrict):
    # Exact lens at every vertex. The tenths of a pixel from triangle
    # interpolation at this distance are common to both release variants.
    for triangles in groups:
        t = triangles[triangles[:,:,0].min(1)<-1279.97]
        view = t-pose[:3]
        ahead = -(t[:,:,0]-EYE[0])
        mask = ahead.min(1)>900
        if restrict:
            u = -F*(t[:,:,2]-EYE[2])/np.maximum(1,ahead)
            mask &= ((u.max(1)>RECT[0]+.01*RECT[2]) & (u.min(1)<RECT[0]+.99*RECT[2]))
        if not mask.any():
            continue
        view = view[mask]
        d = np.linalg.norm(view,axis=2)
        pixels = cylindrical(pose,t[mask].reshape(-1,3),axes).reshape(-1,3,2)
        yield np.stack([pixels[:,:,0]*1440/SIZE[0],1./d,pixels[:,:,1]*548/SIZE[1]],axis=-1)


def skyline(groups, pose, restrict=True):
    d = surface(project(groups,pose,restrict),(.5,TOP+.5,COLUMNS-.5,BOTTOM-.5),1)
    assert d.shape[1]==COLUMNS
    assert (d.max(0)>0).all(),np.where(d.max(0)<=0)
    return TOP+np.argmax(d>0,axis=0)


def photo_edge(file):
    with Image.open(file) as im:
        assert im.size==tuple(SOURCE)
        sky = np.asarray(im.crop((0,980,2520,1800)).convert('L'))
    # Read actual photographic pixels. A two-pixel dark run helps reject
    # isolated JPEG noise. Exclude the blue-grey sky above the ridge.
    dark = (sky[:-1] < 160) & (sky[1:] < 160)
    assert dark.any(axis=0).all()
    u = ((np.arange(COLUMNS)+.5)*SOURCE[0]/1440).astype(int)
    return (980+dark.argmax(0)[u])*548/SOURCE[1]


def errors(a,b):
    delta = a-b
    return np.round([np.abs(delta).mean(),np.sqrt(np.mean(delta**2)),np.abs(delta).max()],3)


def crosscheck(poses,peaks):
    # Two existing rectilinear poses, no local readjustment. The V20
    # tower tips and V10 flag & cupola are read in original photo pixels.
    for key,shape,observed,points in [
        ('l20',[4839,3025],[[40,1146],[146,1155],[89,1203]],peaks[:3]),
        ('crown10',[1920,2888],[[278,962],[828,973]],peaks[3:]),
    ]:
        q = poses[key]
        frame = np.array([q['w'],q['h']])
        centre = .5*frame*(1-np.array([q.get('hShift',0),q.get('shift',0)]))
        forward = np.subtract(q['target'],q['eye'])
        forward /= np.linalg.norm(forward)
        side = np.cross(forward,q['up'])
        side /= np.linalg.norm(side)
        basis = np.column_stack([side,np.cross(forward,side),forward])
        image = (points-q['eye'])@basis
        focus = q['h']*.5/np.tan(.5*np.deg2rad(q['fov']))
        pix = centre + image[:,:2]*focus/image[:,2:]
        photo = frame*np.asarray(observed)/shape
        delta = pix-photo
        print(key,'signed projected offsets (px)',np.round(delta,2))
        print(key,'first two marks, horizontal span (px), model vs photo',
              np.round([pix[1,0]-pix[0,0],photo[1,0]-photo[0,0]],2))


def verify(file,photo,compare,frames):
    pose,_ = solve(TIES,axes)
    old = list(sector(SCENE/'data/city.bin',['distant']))
    packaged = list(sector(file))
    marks = np.vstack([MONASTERY[:3],RANGE[-2:]])
    print('Export triangles',sum(map(len,packaged)))
    for name,group in [('Previous distant mesh',old),('Westline',packaged)]:
        vertices = np.concatenate(group).reshape(-1,3)
        # Use the same ten-metre search disc for both. The older LOD has
        # only neighbouring roof vertices in place of the small turret.
        peaks = []
        for x,_,z,_,_ in marks:
            local = vertices[np.hypot(vertices[:,0]-x,vertices[:,2]-z)<10]
            peaks.append(local[local[:,1].argmax()])
        peaks = np.array(peaks)
        print(name,'peak heights',np.round(peaks[:,1],2))
        px = (cylindrical(pose,peaks,axes)/SIZE-marks[:,3:]/SOURCE)*[1440,548]
        print('V29 errors (px), two controls then three other tops',
              np.round(np.linalg.norm(px,axis=1),2))
        if name=='Westline':
            assert np.max(np.abs(peaks[:3,1]-marks[:3,1]))<.05
        if frames:
            crosscheck(json.loads(frames.read_text()),peaks)
    prev,now = skyline(old,pose,False),skyline(packaged,pose)
    if photo:
        observed = photo_edge(photo)
        for k,v in [('all',slice(None)),('monastery',slice(105,200)),('hillside',slice(0,105)),
                    ('roofs',slice(200,418))]:
            print(k,'photo MAE / RMS / max px, old',errors(prev[v],observed[v]),
                  'new',errors(now[v],observed[v]))
    if compare:
        cache = MeshData()
        try:
            plan = select(cache)
            original = [p for _,p,_,_ in source(cache,plan)]
        finally:
            cache.close()
        print('Survey nodes / triangles',sum(map(len,plan.values())),sum(map(len,original)))
        print('Three missing shaft segments, impact on silhouette in px',
              errors(skyline(original,pose),skyline(original+[stems()],pose)))
        axis,up,_,_,_ = plate(pose,axes)
        for dx in [0.,-3.5,3.5,-6.,6.]:
            moved = pose.copy()
            moved[:3] += dx*np.cross(axis,up)
            ref = skyline(original+[stems()],moved)
            actual = skyline(packaged,moved)
            print('move',dx,'m, packed vs full MAE / RMS / max px',errors(actual,ref))
            assert np.max(np.abs(actual-ref))<=1


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mesh',type=Path,default=SCENE/'cupola/westline.bin')
    parser.add_argument('--photo',type=Path,help='full 8623 px l29.jpg')
    parser.add_argument('--frames',type=Path,help='mala_capture frames.json with l20 and crown10')
    parser.add_argument('--survey',action='store_true',help='compare uncompressed municipal geometry')
    args = parser.parse_args()
    verify(args.mesh,args.photo,args.survey,args.frames)
