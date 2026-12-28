"""Local materials for the third courtyard and the cathedral roof.

Each derivative is sampled from one source photograph only. --fetch uses
the same scratch layout and SHA checks as vitus_west_art.py. Run
vitus_exterior_match.py separately for the inspection stations.
"""
import argparse
import cv2
import numpy as np
from vitus_west_art import emit,fetch_and_verify,photo,HERE,VITUS,json
from vitus_exterior_match import solve,MEDIA,FRAMES,project,pavement

def sampled(img,xy):
    return cv2.remap(img,np.asarray(xy,'f4'),None,cv2.INTER_LANCZOS4,
                     borderMode=cv2.BORDER_REFLECT)

# Recorded centres of empty or unobstructed 3.5 m squares in V60. Keys in
# the generated lookup are the paving grid, not the nave frame. The drain
# at the end is only reused at the two other confirmed circular inlets.
SQUARES={
    -10:[0,1,2],
    -9:[-4],
    -8:[-4,-2,-1,3],
    -7:[-4,-3,-2,-1,3],
    -6:[-4,-3,-2,-1,0,3],
    -5:[-5,-4,-3,-1,0,1,2,3],
    -4:[-5,-3,-1,1,2,3],
    -3:[-6,2],
    -2:[-6,-5],
    -1:[-6,-5,1,2],
     0:[-2,1,2],
     1:[1],
     2:[-6,-5,-4,-2,0,1],
     3:[-6,-5,-2,-1],
     4:[-6,-4,-2,-1],
     5:[-3,-2,-1],
}
def paving():
    q=solve('v60')[0]
    img=photo(MEDIA,'v60')
    coord=[(x,z)for z,xs in SQUARES.items()for x in xs]+[(0,-4)]
    # Atlas cells include nine pixels of their own border on each side,
    # extending the centre of the dark band beyond the UV cut.
    size,pad,cols=180,9,9
    ij=(np.arange(size)+.5-size*.5)/(size-2*pad)
    ts=np.stack(np.meshgrid(ij,ij),axis=-1)
    atlas=np.zeros((size*((len(coord)+cols-1)//cols),size*cols,3),'u1')
    for i,c in enumerate(coord):
        xy=(ts+c)*3.5
        stone=sampled(img,project(q,(960,637.5),pavement(xy))*4.)
        row,col=divmod(i,cols)
        atlas[row*size:(row+1)*size,col*size:(col+1)*size]=stone
    layout={'squares':coord,'pad':pad/size,'columns':cols}
    return atlas,layout

def slate(key):
    # Orthorectify down the slope in metres. Correlation of adjacent
    # lozenges after registration gives (190,-6)/(6,342) in W14 and
    # (141,1)/(-4,247) in V19, measured at 82 px per metre. Samples are
    # high-frequency luminance only. The base colour, full lozenges,
    # weathering and shadows still come from the IPR integrated mesh.
    west=key=='w14'
    q=solve(key)[0]
    mul=2 if west else 4
    n=384 if west else 288
    u,v=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n)
    if west:
        x=(306+u*380+6*v)/82-2
        t=(115-u*12+v*342)/82
        # The snow stop is not a tile: sample the adjacent period.
        mask=((x+2)*82-488)**2+(t*82-311)**2<23**2
        x[mask]-=190/82
        t[mask]+=6/82
        k=2.364
    else:
        x=(1410+u*282-4*v)/82+63
        t=(102+u*2+247*v)/82
        k=2.427
    z=t/np.sqrt(1+k*k)
    y=124.22+np.minimum(x,40)*.012-k*z
    xy=project(q,FRAMES[key][1],np.dstack([x,y,z]))*mul
    crop=sampled(photo(MEDIA,key),xy)
    gray=cv2.cvtColor(crop,cv2.COLOR_BGR2GRAY).astype('f4')
    detail=np.clip(gray/cv2.GaussianBlur(gray,(0,0),2.85 if west else 2.2),.38,1.53)
    return np.repeat(np.rint(128.*detail)[...,None].astype('u1'),3,axis=2)

def belfry():
    img=photo(MEDIA,'w14')[:2596,:1836]
    frame=img[1040:2596,120:1710].copy()
    # W14 is strongly backlit. Restore the colour of the stone and tracery
    # with a monotone curve and a little local contrast. Sky and the nave
    # ridge are masked out. The same mask is used over real survey faces.
    lum=cv2.cvtColor(frame,cv2.COLOR_BGR2GRAY).astype('f4')
    low=cv2.GaussianBlur(lum,(0,0),2.0)
    corrected=np.sqrt(np.maximum(lum-2,0)/255)*255+.57*(lum-low)
    rgb=corrected[...,None]*[.892,.966,1.07]+(frame-lum[...,None])*.68
    mask=np.zeros(frame.shape[:2],'u1')
    for points in (
        [(167,525),(369,525),(372,557),(398,658),(419,663),(422,1288),
         (74,1288),(78,1015),(103,869),(119,781),(130,765),(144,660),(164,646)],
        [(642,580),(779,581),(792,626),(807,638),(815,702),(815,883),
         (581,829),(586,770),(621,765),(624,639),(638,637)]):
        cv2.fillPoly(mask,[np.int32(points)*2-[120,1040]],255)
    # Sparse outliers include white sky between two pinnacles. Fade to the
    # survey underneath rather than project this light through the structure.
    mask[:24]=0
    mask[-8:]=0
    feather=cv2.GaussianBlur(mask,(0,0),13).astype('f4')
    alpha=np.minimum(feather,mask)*(1-np.clip((lum-92.)/56.,0,1))
    return np.uint8(np.dstack((np.clip(rgb,0,255),np.rint(alpha))))

def copper():
    # The veined tail and body are UV-mapped on separate curved surfaces.
    # Reject grey roof slates and the dark pinnacle behind the tail.
    crop=photo(MEDIA,'v19')[1220:1610,184:696].copy()
    b,g,r=cv2.split(crop.astype('f4'))
    copper=np.clip((g-r-1.)/9.,0,1.)*np.clip((g-b+7.)/8.,0,1.)
    copper=cv2.GaussianBlur(copper,(5,5),.95)
    return np.uint8(crop*copper[...,None]+(1-copper[...,None])*[91,121,102])


def vane_post():
    # Y, observed centreline, projected radius. Read on V19 at native 3840.
    # Rows are the same meridians used to turn the polygonal support.
    bounds=[
      (595,2341,39),(593,2328,38),(589,2304,34),(587,2294,35),
      (558,2210,37),(557,2202,39),(554,2194,36),(535,2048,27),(534,2040,34),
      (532,2031,47),(528,2017,52),(522,1999,66),(517,1970,68),(508,1943,57),
      (506,1930,25),(477,1814,19),(467,1755,17),(464,1742,22),(462,1730,36),
      (460,1722,40),(459,1717,30),(455,1709,26),(453,1701,21),(451,1698,28),
      (450,1687,40),(444,1665,47),(440,1646,38),(437,1627,27),(435,1619,15)]
    u,v=np.meshgrid(np.linspace(-1,1,172),np.linspace(0,len(bounds)-1,700))
    x,y,r=[np.interp(v,np.arange(len(bounds)),a)for a in zip(*bounds)]
    stem=sampled(photo(MEDIA,'v19'),np.stack((x+u*r,y-.246*u*r),axis=2)).astype('f4')
    b,g,r=cv2.split(stem)
    # Limit background darkening around the copper pole. The raw image
    # includes grey and brown stone beyond the left rim of the shaft.
    keep=np.clip((g-r+5.)/21.,0.,1.)*np.clip((g-18.)/40.,0.,1.)
    keep=cv2.GaussianBlur(keep,(5,5),1.3)[...,None]
    return np.uint8(stem*keep+(1.-keep)*(.3*stem+.7*np.array([86.,112.,92.])))


def casting(reverse=False):
    # Y6, blue sky around the figures and pale background in the aperture
    # between the forelegs. The independent 3D form owns the silhouette.
    layer=photo(MEDIA,'y26' if reverse else 'y6').astype('f4')
    b,g,r=cv2.split(layer)
    lum=.212*r+.716*g+.072*b
    if reverse:
        # The horse's back in Y26 lies in front of ochre masonry.
        a=np.maximum(np.clip((28.-r+b)/14.,0.,1.),np.clip((85.-lum)/39.,0.,1.))
        a*=np.clip((214.-lum)/48.,0.,1.)
        a[:,:312]=a[:,-255:]=a[-92:]=0.
    else:
        a=np.clip((215.-lum)/58.,0.,1.)*np.clip((218.-b)/43.,0.,1.)
    # The sculptural detail is more important than strong highlights in
    # one direction. Compress the direct sun, then keep fine incised lines.
    tone=(lum+8)**.76*2.28+np.clip(lum-cv2.GaussianBlur(lum,(0,0),2.5),-38,38)*.59
    bronze=tone[...,None]*[.987,.993,1.018]+(layer-lum[...,None])*.159
    ground=np.array([59.,60.,62.])
    out=ground+(bronze-ground)*cv2.GaussianBlur(a,(5,5),.91)[...,None]
    out=np.uint8(np.clip(out,13,172))
    out[:6]=out[-6:]=ground
    out[:,:6]=out[:,-6:]=ground
    return out


def make():
    stone,layout=paving()
    out=[
        ('diorite','y4','image','Prachatice diorite on the lower plinth of Saint George',photo(MEDIA,'y4')[727:890,400:780],94),
        ('casting','y6','image','Saint George · tonal detail of the bronze in the courtyard',casting(),92),
        ('reverse','y26','image','Saint George · saddle, back and reverse of the casting',casting(True),91),
        ('westBelfry','w14','image','Towers from the east · masked stonework below the open spires',belfry(),88),
        ('vanePost','v19','image','South transept · copper finial and shaft',vane_post(),94),
        ('vane','v19','image','Verdigris on the south transept cockerel',copper(),95),
        ('granite','v60','image','Third courtyard · 3 by 3 slabs, dark bands and inlet',stone,91),
        ('naveSlate','w14','image','Nave slate · registered high frequencies',slate('w14'),96),
        ('choirSlate','v19','image','Choir slate · registered high frequencies',slate('v19'),96),
    ]
    emit('exterior',MEDIA,out,'Pražský hrad · katedrála sv. Víta, III. nádvoří\nReprojection, cropping and tonal adjustment of the credited images. Each derivative retains the stated licence.')
    (VITUS/'exterior/layout.json').write_text(json.dumps(layout,separators=(',',':'))+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--fetch',action='store_true')
    fetch_and_verify(MEDIA,p.parse_args().fetch)
    make()
