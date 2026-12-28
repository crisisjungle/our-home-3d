"""Perspective measurements for Duomo interior, from Commons. Rebuild from published thumbnails."""
import hashlib, json, sys, subprocess
from pathlib import Path
import cv2 as cv
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[2]
target=root/'web/europe/inside'
source=Path(sys.argv[1])
target.mkdir(exist_ok=True,parents=True)
catalog=json.loads((Path(__file__).with_name('plates.json')).read_text())

def open_image(name):
    rec=catalog[name]
    f=source/(name+'.jpg')
    if not f.exists():
        subprocess.run(['curl','-fsSL','--retry','2','--max-time','90',rec['thumbnail'],'-o',f],check=True)
    if hashlib.sha256(f.read_bytes()).hexdigest()!=rec['sha256']:
        raise ValueError(f'Changed image {name}. Recheck the control points against the current photograph.')
    return np.array(Image.open(f).convert('RGB'))

def rectify(name,corners,w,h):
    img=open_image(name)
    hom=cv.getPerspectiveTransform(np.float32(corners),np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv.warpPerspective(img,hom,(w,h),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REFLECT)
def save(name,img):
    Image.fromarray(np.uint8(np.clip(img,0,255))).save(target/(name+'.webp'),quality=92,method=6)
def crop(name,box,w,h):
    return np.array(Image.fromarray(open_image(name)).crop(box).resize((w,h),Image.Resampling.LANCZOS))

from inlay import inlays
inlays(open_image,save)
marble=rectify('mx0',[(703,54),(952,0),(952,436),(703,419)],320,512)
save('candoglia',np.hstack([marble,marble[:,::-1]]))
# Extract a web BETWEEN the projecting diagonal ribs. Curved lower border measured at 3 points.
v,u=np.indices((512,512),dtype=np.float32)/511
r=(u-.5)*2
x=541-10*v+r*(13+180*v)
y=138+v*(177+64*np.abs(r)**1.4)
save('volta',cv.remap(open_image('iw60'),x,y,cv.INTER_CUBIC))
save('niches',np.hstack([crop('ap68',box,160,384) for box in [(89,204,202,494),(759,211,871,494)]]))
for k in ['sg81','sg85','sg91','sg8','sg104','sg95','sg97','sg98','sg99','sg101','fm1']:
    save(k,open_image(k))
save('sacristy',crop('fm0',(0,0,960,700),768,560))
save('passion',rectify('fm4',[(127,207),(819,193),(911,593),(38,615)],800,460))
save('madonna',rectify('fm5',[(233,133),(791,25),(888,712),(69,691)],640,650))
save('shrine',rectify('mx0',[(367,128),(532,86),(535,385),(378,383)],240,370))
# Pairs of a Life and a Miracle, in the exhibition documented in December 2007.
pairs=[
 ('quad32',[(309,145),(678,145),(725,391),(269,391)],[(355,415),(642,415),(664,608),(330,608)]),
 ('quad3',[(255,106),(669,91),(723,339),(164,361)],[(265,384),(613,375),(646,607),(220,609)]),
 ('iw53',[(249,85),(620,88),(651,327),(225,329)],[(304,357),(574,357),(590,524),(289,529)]),
 ('iw54',[(76,148),(408,112),(424,354),(28,377)],[(107,389),(340,375),(361,547),(79,552)]),
 ('iw52',[(267,136),(676,129),(741,400),(224,403)],[(318,434),(632,434),(651,637),(299,637)])]
for name,top,low in pairs:
    save(name,np.vstack([rectify(name,top,512,352),rectify(name,low,512,352)]))
save('mensa',rectify('iw44',[(174,539),(672,540),(679,691),(178,691)],600,196))
save('cloth',crop('iw44',(165,506,720,538),640,36))
save('stall',rectify('iw44',[(615,326),(864,249),(863,430),(615,469)],512,355))
save('reliquary',crop('iw44',(91,147,158,300),164,345))
