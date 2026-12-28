"""Detail from the exposed south faces. Overlapping the main frame is
intentional. This is a *material* estimate at oblique incidence, not an
extra observation of the other side of the volcano.

Coordinates in the CC0 Joe deSousa image, cropped/scaled as benchmarks.json.
Each strip follows the top and foot of one actual line of column joints.
"""
from pathlib import Path
from PIL import Image
import cv2,json
import numpy as np
from albedo import ramp
from geo import ROOT

# x, crest, foot. Restrict all strips to solid vertical rock.
JOINTS=[
    [(240,537,553),(301,509,536),(374,482,508),(411,473,498),(478,444,472),
     (535,430,454),(612,402,421),(671,388,405),(712,372,390),(768,357,381),(812,347,375),
     (861,346,369),(882,336,354),(913,346,377),(943,345,375)],
    [(129,654,682),(176,626,649),(224,603,636),(274,613,632),(317,602,620),
     (375,577,600),(413,543,586),(443,534,563),(482,545,562),(520,520,549),
     (578,490,532),(631,466,519),(667,482,512),(703,453,511),(737,469,499)],
    [(438,342,356),(493,311,326),(533,292,311),(570,279,296),(638,251,269),
     (734,214,237),(809,195,213),(859,182,199),(884,176,194),(912,183,195)],
    [(440,310,321),(501,279,293),(535,261,276),(609,226,237),(673,200,211),
     (735,176,189),(795,150,171),(826,143,165),(857,145,165),(879,153,166)]]

# Region in faces.webp. Four independent strips. The gap under the last
# row is used for a bed lookup table sampled at four values per metre.
X,Y,W,H=1680,2800,1104,148
PADDING=12
def swatch(im,points):
    x,top,bottom=np.asarray(points).T
    w=round((x[-1]-x[0])*1.6)
    h=H-2*PADDING
    r,c=np.indices((h,w),dtype='f')
    u=x[0]+(c+.5)/1.6
    v=np.interp(u,x,top)*(1.-(r+.5)/h)+np.interp(u,x,bottom)*(r+.5)/h
    tile=cv2.remap(im,np.float32(1760+1.6*u-.5),np.float32(724+1.6*v-.5),cv2.INTER_LANCZOS4)
    lum=np.log(.33*tile[:,:,0]+.52*tile[:,:,1]+.15*tile[:,:,2]+.11)
    blur=lambda s,t:cv2.GaussianBlur(lum,(0,0),s,sigmaY=t)
    half=lum-blur(4.,8.)
    wide=lum-blur(48.,34.)
    vein=blur(1.1,9.)-blur(16.,38.)
    rock=np.stack([.57*wide+.68*half,.78*wide+.4*vein,.64*wide+.21*half],axis=2)
    rock=np.tanh(rock*np.float32(.72/rock.std()))
    # Unrelated joint spacing along adjacent lines. Overlap the ends
    # with a soft crossfade near the first/last 8% of each line.
    m=round(.08*w)
    a=ramp(0.,1.,np.linspace(.0,1.,m,dtype=np.float32))[None,:,None]
    rock[:,:m]=a*rock[:,:m]+(1.-a)*rock[:,-m:]
    return cv2.resize(rock[:,:-m],(W-2*PADDING,h),interpolation=cv2.INTER_CUBIC)

def pack(out):
    lines=json.loads((ROOT/'web/iceland/beds.json').read_text())
    im=np.asarray(Image.open('refs/native/82.jpg').convert('RGB'),np.float32)/255.
    for i,coords in enumerate(JOINTS):
        strip=swatch(im,coords)
        padded=np.pad(np.pad(strip,((0,0),(PADDING,PADDING),(0,0)),mode='wrap'),
                      ((PADDING,PADDING),(0,0),(0,0)),mode='edge')
        out[Y+H*i:Y+H*(i+1),X:X+W,:3]=np.uint8(np.clip(127.5+127*padded,0,255))
    y=Y+4*H+12
    heights=(np.arange(W)+.5)/3.5+166.
    material=np.zeros((W,3),'f')
    # Locate top and base in absolute altitude. There is no quantised
    # floor index. A thin flow may terminate before reaching another slope.
    for i,(top,thickness,strength) in enumerate(lines):
        phase=(top-heights)/thickness
        amount=ramp(-.061,.14,phase)*ramp(1.10,.89,phase)*strength
        nearest=amount>material[:,0]
        material[nearest,0]=amount[nearest]
        material[nearest,1]=np.clip(phase[nearest],0.,1.)
        material[nearest,2]=[2,0,1,1,3,0,2,3,3,2,3,0,1,2,1][i]/3.
    out[y:y+72,X:X+W,:3]=np.uint8(np.rint(255*material))
    return dict(x=X+PADDING,y=4096-Y-PADDING,w=W-2*PADDING,h=H-2*PADDING,
                spacing=H,profile=[X,4096-y-36,166,3.5])

