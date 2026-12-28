"""Register exposed Candoglia courses at V01–05 on the existing wall.

First run wall-review.cjs DIR --neutral. The grey response is lit by the
normal interior lights. This removes a second application of their falloff
when deriving a local reflectance and a broad exposure field from a photo.
Keep the exposed marble and the existing stone behind the masked objects.
"""
from pathlib import Path
import argparse, ast, io, json, subprocess
import cv2 as cv
import numpy as np
from PIL import Image

BASE=Path(__file__).resolve().parents[3]
DEST=BASE/'web/europe/inside/aisles'
PHOTO=BASE/'web/europe/photographs/milan'
VIEWS={v['key']:v for v in json.loads(subprocess.check_output(
    ['node','-e',"console.log(JSON.stringify(require('./scripts/europe/pairs.cjs').filter(v=>v.indoor&&v.id==='milan')))"],
    cwd=BASE))}
KEYS=[['south1'],['south2'],['south3'],['south4'],['south5','brentano','editto']]
SOURCE=['re4','da33','rn6','re11','re28','c155','c156']
# Each rectangle has sufficient space for its transition to the old wall.
# 128 texels/m, horizontal spans in 1/64 m units from the bay centre.
HALF=[160,208,152,192,280]
PPM=128
H,W=608,4096
GUTTER=10
# Coordinates are measured on each photograph rescaled to 440px width.
# Exclude monuments, raised framing, rosettes, visitors, floor, windows,
# the adjoining pier and all uncertain object boundaries.
def box(x,y,r,b):
    return [(x,y),(r,y),(r,b),(x,b)]
CUT={
 'south1':[
  box(0,0,440,19),box(177,0,258,96),box(82,83,352,164),
  box(47,170,390,362),box(188,149,259,379),
  [(35,375),(405,375),(429,401),(429,432),(418,434),(418,550),(33,550),(27,426),(29,390)],
  box(0,389,43,438),box(35,519,105,632),box(344,520,416,627),box(0,584,440,690)],
 'south2':[
  box(0,0,440,101),[(61,81),(381,83),(373,222),(354,245),(93,249),(68,219)],
  [(86,218),(166,213),(152,273),(157,517),(183,531),(183,578),(88,578),(89,521),(106,512),(105,271)],
  [(279,219),(357,219),(338,269),(347,507),(369,526),(365,577),(273,577),(277,519),(296,508),(290,266)],
  [(0,536),(440,519),(440,660),(0,660)]],
 'south3':[box(0,36,440,540),box(174,0,272,55),box(0,632,440,700)],
 'south4':[box(0,0,440,7),box(420,164,440,194),box(172,0,267,32),box(64,32,348,74),
  [(18,68),(422,64),(397,98),(410,231),(430,246),(402,257),(405,300),(36,300),
   (34,251),(11,244),(28,230),(41,93)]],
 'south5':[
  box(0,0,440,12),[(133,162),(138,73),(159,36),(190,25),(238,27),(260,52),(270,162)],
  [(75,153),(329,145),(329,202),(298,209),(308,379),(107,387),(111,210),(86,205)],
  [(64,371),(338,368),(384,505),(392,564),(33,570),(38,486)],
  [(9,550),(417,535),(393,580),(412,706),(424,742),(401,795),(3,789),(0,700),(26,692),(23,573)],
  box(0,778,440,830)],
 'brentano':[
  # This entire strip, including the five check points, is withheld.
  box(0,102,38,602),box(0,59,47,105),box(382,51,440,102),
  [(49,89),(389,91),(403,625),(13,629)]],
 'editto':[
  box(0,0,440,65),[(123,81),(311,81),(337,576),(87,576)],
  [(369,0),(440,0),(440,666),(360,666),(376,561),(435,545),(385,137)],
  box(315,492,440,523),box(0,636,440,676)]
}
# Correlate Vimercati's left and right seams with the adjoining Editto.
# The intervening Brentano left edge is deliberately absent from this fit.
VIM=[(20,6),(73,57),(137,114),(198,179),(258,225),(314,289),
     (382,348),(466,445),(524,525),(609,584),(697,689),(782,775)]
EDI=[82,121,159,205,238,275,313,372,420,481,560,642]
def projection(k,z=28.8):
    v=VIEWS[k];c=v['camera']
    eye=np.array(c['eye'])
    fwd=np.array(c['target'])-eye
    fwd/=np.linalg.norm(fwd)
    right=np.cross(fwd,[0,1,0]);right/=np.linalg.norm(right)
    up=np.cross(right,fwd)
    w,h=v['frame'];b=v.get('bearing',0.)
    cs,sn=np.cos(b),np.sin(b)
    f=h*.5/np.tan(np.radians(v['fov'])*.5)
    cx=w*.5*(1-v['hShift']);cy=h*.5*(1-v['shift'])
    mat=np.array([[f,0,cx],[0,-f,cy],[0,0,1]])@np.array([cs*right+sn*up,-sn*right+cs*up,fwd])
    return mat@np.array([[1,0,-eye[0]],[0,1,-eye[1]],[0,0,z-eye[2]]])
def heights(k,x,y):
    inv=np.linalg.inv(projection(k))
    pts=np.stack([np.full(len(y),x),y,np.full(len(y),440/VIEWS[k]['frame'][0])])
    xyz=inv@pts
    return xyz[1]/xyz[2]
def datum():
    a,b=map(list,zip(*VIM))
    left,right=heights('south5',20,a),heights('south5',416,b)
    ed=heights('editto',22,EDI)
    # The lower Vimercati bands diverge by more than 10 cm, and the
    # consoles hide the run. Do not force them to coincide or infer that
    # they continue past a change of bedding.
    return ((left+right+2*ed)*.25)[:9]
def cloud(k):
    im=np.asarray(Image.open(PHOTO/(k+'.webp')).convert('RGB'))
    h,w=im.shape[:2];mask=np.ones((h,w),np.uint8)
    for p in CUT[k]:
        cv.fillPoly(mask,[np.int32(np.round(np.array(p)*w/440))],0)
    mask=cv.erode(mask,np.ones((9,9),np.uint8))
    mask[:,[0,1,-2,-1]]=0;mask[[0,1,-2,-1]]=0
    return im,mask
def project(k,X,Y):
    im,mask=cloud(k)
    w=im.shape[1]
    z=np.where((Y>.013)&(Y<.559),28.6945,28.8)
    mat=projection(k)
    a,b,c=mat
    frame=VIEWS[k]['frame'][0]
    y=Y.copy()
    if k in ('editto','south5'):
        target=datum()[::-1]
        if k=='south5':
            # The roll in this archival photograph is not in the 3D
            # camera. Correct only the stone UVs, not the camera or relief.
            u=(a[0]*X+a[1]*Y+a[2])/(c[0]*X+c[1]*Y+c[2])*(440/frame)
            t=np.clip((u-20)/396,0,1)
            left,right=map(list,zip(*VIM))
            y+=(1-t)*np.interp(Y,target,heights(k,20,left)[:9][::-1]-target)
            y+=t*np.interp(Y,target,heights(k,416,right)[:9][::-1]-target)
        else:
            y+=np.interp(Y,target,heights(k,22,EDI)[:9][::-1]-target)
    depth=(projection(k,29.8)-mat)[:,2]
    def p(v,i):
        return v[0]*X+v[1]*y+v[2]+depth[i]*(z-28.8)
    scale=(w/frame)/p(c,2)
    u=np.float32(p(a,0)*scale-.5);v=np.float32(p(b,1)*scale-.5)
    # Prefilter when the stone texel covers several source pixels.
    ratio=np.sqrt(np.abs(np.gradient(u,axis=1)*np.gradient(v,axis=0)))
    safe=cv.remap(mask,u,v,cv.INTER_NEAREST)>0
    pixel_size=np.median(ratio[safe])
    src=cv.GaussianBlur(im,(0,0),max(.4,.42*pixel_size))
    color=cv.remap(src,u,v,cv.INTER_CUBIC).astype('f')
    return safe,color
def blur(A,r):
    # Compute broad fields at reduced resolution.
    scale=max(1,int(r*PPM/4))
    if scale==1:
        return cv.GaussianBlur(A,(0,0),r*PPM)
    h,w=A.shape[:2]
    small=cv.resize(A,(w//scale,h//scale),interpolation=cv.INTER_AREA)
    return cv.resize(cv.GaussianBlur(small,(0,0),r*PPM/scale),(w,h),interpolation=cv.INTER_CUBIC)
def legacy(n,X,Y):
    # Preserve the hall's existing marble where a monument or a column
    # masks the wall. Align its courses with the adjacent measured bed
    # joints. No new lining is claimed for a hidden wall.
    src=(BASE/'scripts/europe/ashlar.py').read_text()
    counts=ast.literal_eval(next(t.partition('=')[2] for t in src.splitlines() if t.startswith('heights=')))
    original=np.r_[0,np.cumsum(counts)]*17.55/sum(counts)
    marks={
      1:[48,86,139,175,203,239,263,307,338,364,397,430,487,539,586,612],
      2:[128,153,178,194,219,242,265,304,334,361,381,429,469,501,522],
      4:[28,81,134,187,239,285]
    }
    if n==3:
        rows=np.r_[.254,.699,original[(original>.85)&(original<4.03)],4.172]
    elif n==5:
        rows=np.r_[heights('editto',22,EDI)[9:][::-1],datum()[::-1]]
    else:
        rows=heights('south'+str(n),22,marks[n])[::-1]
    i=np.argmin(abs(original-rows[0]))
    rows=np.r_[original[:i],rows] if rows[0]>.8 else np.r_[0,rows]
    ref=original[:len(rows)]
    warped=np.interp(Y,rows,ref)+np.maximum(Y-rows[-1],0)
    ashlar=np.array(Image.open(DEST.parent/'ashlar.webp').convert('RGB'))
    u=np.float32((X/17.55%1)*ashlar.shape[1]-.5)
    v=np.float32((1-warped/17.55%1)*ashlar.shape[0]-.5)
    raw=cv.remap(ashlar,u,v,cv.INTER_LINEAR,borderMode=cv.BORDER_WRAP).astype('f')
    return np.clip(raw-raw.mean(axis=(0,1)),-60,52)
def flank(color,valid,r):
    # Estimate a slowly varying field from real exposed stone on both
    # sides of an occlusion. Avoid spreading a single bright pixel down
    # the hidden width of a column.
    pack=blur(np.dstack((color*valid[...,None],valid)).astype('f'),r)
    return pack[:,:,:3]/np.maximum(.001,pack[:,:,3:]),np.clip(pack[:,:,3:]/.15,0,1)
def srgb(a):
    return np.where(a<.0031308,a*12.92,1.055*np.maximum(a,0)**(1/2.4)-.055)
def linear(a):
    return np.where(a<.04045,a/12.92,((a+.055)/1.055)**2.4)
def bay(n,neutral,inspect=None):
    extent=HALF[n-1]/64
    x0=6.4+9.6*(n-1)
    Y,X=np.indices((H,round(2*extent*PPM)),dtype='f')
    X=x0+(X+.5)/PPM-extent;Y=(H-Y-.5)/PPM
    color=np.zeros(X.shape+(3,),np.float32)
    xoff=np.abs(X-x0)
    blend=np.zeros(X.shape,np.float32)
    for k in KEYS[n-1]:
        safe,src=project(k,X,Y)
        print(k,round(safe.sum()/PPM**2,3),'m²')
        weight=np.clip(cv.distanceTransform(np.uint8(safe),cv.DIST_L2,5)/10,0,1)
        if k=='brentano':
            # Prefer the more frontal, finer-resolution central frame in
            # the narrow overlap with the wide view from the next plaque.
            weight*=1.7
        color+=src*weight[...,None]
        blend+=weight
    valid=blend>0
    color/=np.maximum(.0001,blend[...,None])
    if inspect:
        Image.fromarray(np.uint8(color[:,::-1])).save(inspect/('exposed%d.png'%n))
    # Limit single-photo flash and deep crush. The existing lighting rig
    # supplies the incident light under the estimated exposure field.
    mix=[.16,.17,.12,.16,.21][n-1]
    anchor=[(91,83,71),(128,114,93),(135,123,107),(149,137,125),(106,95,77)][n-1]
    color=color*(1-mix)+np.float32(anchor)*mix
    near,confidence=flank(color,valid,.13)
    far,trust=flank(color,valid,.52)
    base=far*trust+np.float32(anchor)*(1-trust)
    smooth=near*confidence+base*(1-confidence)
    if n==5:
        # The narrow view has a different exposure than the
        # flash photograph to its left. Interpolate its slow falloff from
        # the observed right stone, sill and framing. Do not read the left
        # test strip or the surface of the relief.
        im,mask=cloud('brentano')
        rows=heights('brentano',425,np.arange(im.shape[0])*.5)
        edge=im[:,838:866].mean(axis=1)
        use=mask[:,838:866].all(axis=1)
        edge=np.stack([np.interp(Y,rows[use][::-1],c[use][::-1]) for c in edge.T],axis=2)
        edge=blur(np.float32(edge),.12)
        central=(np.clip((1.38-xoff)/.57,0,1)*
                 np.clip((Y-1.01)/.42,0,1)*np.clip((4.21-Y)/.52,0,1))[...,None]
        smooth+=(edge-smooth)*central
    stone=legacy(n,X,Y)
    # Restrict photo contrast to the detected surface. Reuse the existing
    # marble in the gaps, including its natural veins and roughness.
    fallback=smooth+.54*stone
    w=np.clip(blend[...,None]*2.,0,1)
    tone=color*w+(1-w)*fallback
    # Install broad low-frequency illumination separately from the stone
    # grain, including the darkening and vertex tint of the real skirt.
    grey=np.asarray(Image.open(neutral/('grey%d.png'%n)).convert('RGB')).astype('f')
    assert grey.shape==(240,480,3)
    coords=(np.float32(239.5-Y*50),np.float32(239.5-(X-x0)*50))
    row=np.where(Y>=.559,np.clip(coords[0],12,211),np.clip(coords[0],212,238))
    response=cv.remap(grey,coords[1],np.float32(row),cv.INTER_LINEAR)
    # A 105.5 mm horizontal return joins skirt and wall. It sees a different
    # incident field from both vertical faces. Its own 12 texel strip in
    # the top gutter continues their existing grain across the arris.
    ledge=np.asarray(Image.open(neutral/('ledge%d.png'%n)).convert('RGB')).astype('f')
    assert ledge.shape==(5,480,3)
    shoulder=cv.remap(ledge,coords[1][:1],np.full_like(row[:1],2,dtype='f'),cv.INTER_LINEAR)
    cap=np.linspace(1.,0.,12,dtype='f')[:,None,None]
    diffuse=linear(np.clip(tone/255,0,1))
    avg=blur(diffuse,.17)
    for a in (diffuse,avg):
        a[:12]=cap*a[-73]+(1-cap)*a[-72]
    response[:12]=shoulder
    normalize=linear(188/255)/linear(np.maximum(25,response)/255)
    ratio=diffuse*normalize
    avg*=normalize
    gain=np.clip(np.log2(np.maximum(.001,avg@np.float32([.26,.64,.10]))/.365),-2.3,4.5)
    stone=srgb(ratio/np.exp2(gain[...,None]))
    out=np.concatenate((stone,((gain+3)/8)[...,None]),axis=2)
    return np.uint8(np.round(255*np.clip(out,0,1)))
def main():
    p=argparse.ArgumentParser()
    p.add_argument('neutral',type=Path)
    p.add_argument('--inspect',type=Path)
    o=p.parse_args()
    if o.inspect:
        o.inspect.mkdir(parents=True,exist_ok=True)
    records=json.loads(Path(__file__).with_name('west.json').read_text())['sources']
    for key,src in zip(sum(KEYS,[]),SOURCE,strict=True):
        assert VIEWS[key]['source']==records[src]['url'],key
    atlas=np.zeros((H,W,4),np.uint8)
    offset=0
    for n in range(1,6):
        q=bay(n,o.neutral,o.inspect);w=q.shape[1]
        assert offset+w+2*GUTTER<=W
        atlas[:,offset:offset+w+2*GUTTER]=np.pad(q,((0,0),(GUTTER,GUTTER),(0,0)),'edge')
        print('atlas',n,offset+GUTTER+w//2,w)
        offset+=w+2*GUTTER
    data=io.BytesIO()
    Image.fromarray(atlas).save(data,format='WEBP',quality=87,method=5,exact=True)
    assert 0 < data.tell() < 950000
    (DEST/'lower-wall.webp').write_bytes(data.getvalue())
if __name__=='__main__':
    main()
