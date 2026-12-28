"""Locate groups of scree on the lower steps of the southern face.

A shadow is not a depth measurement. Locate candidate clasts from the
colour and local contrast of the long-lens image on the visible side of
the stepped terrain. Estimate their *apparent* radii in the cross-slope
direction. The short axis, thickness and degree of burial remain priors.
Do not use the screen positions of the interpolated features as survey
controls or independent validation.
"""
from pathlib import Path
import base64
import json
import zlib

import cv2
import numpy as np
from scipy.ndimage import map_coordinates

from albedo import south_plates
from geo import ROOT,Ground
from depth import depth

WEB=ROOT/'web/iceland'
PITCH=.2
WEST,NORTH,W,H=96.,1040.,2120,3160

def detect():
    tile=next(t for t in json.loads((WEB/'detail.json').read_text()) if t['kind']=='foothills')
    data=zlib.decompress(base64.b64decode(tile['cover']))
    cover=np.frombuffer(data,np.uint8).reshape(tile['ny'],tile['nx'],2)
    image=next(i for i in south_plates() if i['id']==82)
    left,top,width,height=704,1824,4304,1560
    M=np.array([[1.,0,-left],[0,1.,-top],[0,0,1.]])@image['P']
    g=Ground(details=True)
    grid=g.points(55.,568.,367.,1167.,.5)[::-1].copy()
    Z=depth(grid,M,width,height)
    photo=cv2.imread(image['file'])[top:top+height,left:left+width]
    gray=cv2.cvtColor(photo,cv2.COLOR_BGR2GRAY).astype('f')/255.
    blue,green,_=cv2.split(photo.astype('f')/255.)
    log=np.log(gray+.086)
    blur=lambda x,s:cv2.GaussianBlur(x,(0,0),s)
    cool=blur((blue+.12)/(green+.12),1.25)
    # The light-facing facet of a chip has a smaller green excess than
    # grass, and has a local shadow. Match several angular sizes. Use a
    # common score before selecting the winning scale at each location.
    quality=np.zeros_like(gray)
    radius=np.zeros_like(gray)
    focal=np.linalg.norm(np.cross(M[0,:3],M[2,:3]))
    for px in (1.9,3.2,5.4,9.1):
        center=blur(log,px*.57)
        zone=blur(log,px*1.85)
        detail=center-zone
        contrast=np.sqrt(np.maximum(0.,blur((log-zone)**2,px*1.43)))
        score=detail+.43*contrast+.28*(cool-.73)
        win=score>quality
        quality[win]=score[win]
        radius[win]=px
    high=quality==cv2.dilate(quality,np.ones((5,5),np.uint8))
    y,x=np.where(high&(Z<1800.)&(quality>.142)&(cool>.51))
    z=Z[y,x]
    X=(np.column_stack(((x+.5)*z,(y+.5)*z,z))-M[:,3])@np.linalg.inv(M[:,:3]).T
    e,n,h=X.T
    uv=[(tile['n']-n)/tile['pitch'],(e-tile['e'])/tile['pitch']]
    lip,fan=[map_coordinates(a,uv,order=1).astype('f')/255. for a in cover.transpose(2,0,1)]
    rising=np.hypot(g.height(e+.55,n)-g.height(e-.55,n),g.height(e,n+.55)-g.height(e,n-.55))/1.1
    band=np.maximum(lip,.82*fan)
    # The first minimum on either side of a highlight estimates the
    # exposed width. A long run in only one direction can be grass or
    # the top of a ledge. Bound it by the isotropic detection scale.
    sx=blur(log,.78)
    th=sx[y,x]-np.clip(.46*quality[y,x],.072,.272)
    span=np.zeros_like(z)
    for sign in (-1,1):
        within=np.ones(len(y),bool)
        for d in range(1,11):
            within&=sx[y,np.clip(x+d*sign,0,width-1)]>th
            span+=.5*within
    width=np.sqrt((radius[y,x]+.68)*(span+.84))
    size=np.clip(1.12*width*z/focal,.117,.865)
    rank=quality[y,x]*(.43+1.04*band)*np.clip(.79+1.51*size,.85,1.37)
    use=(band>.094)&(rank>.134)&(h>27.)&(h<203.)&(rising<2.87)
    print('Local peaks',len(x),'on apron',use.sum(),'score',np.percentile(rank[use],[5,25,50,75,95]).round(3))
    # Greedy non-maximum suppression in metres, independent of the lens.
    cells={}
    points=[]
    order=np.flatnonzero(use)
    for k in order[np.argsort(-rank[order],kind='stable')]:
        a,b,r=e[k],n[k],size[k]
        key=int(a/2),int(b/2)
        near=(p for i in range(key[0]-1,key[0]+2) for j in range(key[1]-1,key[1]+2)
              for p in cells.get((i,j),()))
        if any((a-u)**2+(b-v)**2<(.92*(r+s)+.07)**2 for u,v,s in near):
            continue
        cells.setdefault(key,[]).append((a,b,r))
        bright=np.clip(.34*gray[y[k],x[k]]+.38*quality[y[k],x[k]]+.08,.18,.84)
        points.append((a,b,r,bright,lip[k],fan[k]))
    points=np.asarray(points)
    print('Selected',len(points),'radius',np.percentile(points[:,2],[5,25,50,75,95]).round(3))
    return points[np.lexsort((points[:,0],points[:,1]))]

def pack(out):
    # The colour plates do not need their alpha. Keep the separate
    # per-camera confidence mask to the right completely unaffected.
    samples=detect()
    e,n,r,bright,lip,fan=samples.T
    q=np.zeros((len(e),8),np.uint8)
    ticks=np.rint(np.stack([e-WEST,NORTH-n],1)*80.).astype('<u2')
    q[:,:4]=ticks.view('u1')
    q[:,4:]=np.round(samples[:,2:]*255.).astype('u1')
    code=base64.b64encode(zlib.compress(q.T.copy().tobytes(),9)).decode()
    records=dict(count=len(e),west=WEST,north=NORTH,scale=80,clasts=code)
    (WEB/'apron.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
    shadow=np.zeros((H,W),np.float32)
    for u,v,size in zip((e-WEST)/PITCH,(NORTH-n)/PITCH,r/PITCH):
        # Contact penumbra expands slightly past the stone. Centre on the
        # hillside, independent of the rotating camera and changing sky.
        w=round(size*2.8)+1
        i,j=int(u),int(v)
        if min(i,j,W-1-i,H-1-j)<w:continue
        y,x=np.ogrid[j-w:j+w+1,i-w:i+w+1]
        d=((x+.5-u)**2+(y+.5-v)**2)/size**2
        shadow[j-w:j+w+1,i-w:i+w+1]+=np.exp(-.795*d)
    valley=cv2.GaussianBlur(shadow,(0,0),4.1)
    opacity=np.minimum(.615,.62*shadow+.5*valley)
    out[:H,:W,3]=np.rint(255.-255.*opacity).astype('u1')
    return [WEST,NORTH,1./PITCH,W,H]

if __name__=='__main__':
    cv2.setNumThreads(4)
    samples=detect()
    np.save('work/foothills/apron.npy',samples)
