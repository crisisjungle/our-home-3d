"""Project the four photographed reliefs of the entry into Milan, 1859.
Only the photographed faces of the die are carried over. Each texture
tile keeps its original licence. Author names and URLs in CREDITS.txt.
"""
import argparse,hashlib,json,subprocess
from pathlib import Path
import cv2 as cv
import numpy as np

ROOT=Path(__file__).resolve().parents[3]
OUT=ROOT/'web/europe/place'
manifest=Path(__file__).with_name('frieze.json')
def read(work,k):
    source=json.loads(manifest.read_text())[str(k)]
    path=work/source['file']
    if not path.exists():
        subprocess.run(['curl','--max-time','570','-fsSL',source['original'],'-o',str(path)],check=True)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=source['sha256']:
        raise ValueError(str(path)+' does not match the registered source.')
    return cv.imread(str(path))
def perspective(image,quad,w,h):
    H=cv.getPerspectiveTransform(np.float32(quad),np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv.warpPerspective(image,H,(w,h),flags=cv.INTER_LANCZOS4)
def amber(image,lift=.76):
    # Compensate for the strong side light. Preserve the original values in
    # the head highlights. The material is relit in the offline renderer.
    lum=cv.cvtColor(image,cv.COLOR_BGR2GRAY).astype(np.float32)
    rgb=image.astype(np.float32)
    mix=.366*rgb+.634*lum[:,:,None]*np.float32([.91,1.,.925])
    return np.clip(9+238*(np.maximum(0,mix)/255.)**lift,0,245).astype('uint8')
def main(work):
    atlas=np.zeros((1088,2048,3),'uint8')+36
    params={}
    def add(name,x,y,tile):
        h,w=tile.shape[:2]
        atlas[y-8:y+h+8,x-8:x+w+8]=cv.copyMakeBorder(tile,8,8,8,8,cv.BORDER_REPLICATE)
        params[name]=[x,y,w,h]

    # On the south side the head of the Carrara lion covers a portion of
    # the scene. Register the second view to the same boots and capes.
    a=read(work,76)
    b=read(work,72)
    scale=a.shape[1]/960
    src=np.array([[350,209],[399,177],[509,172],[573,147],
                  [298,454],[343,455],[410,441],[528,419],[594,415]],np.float32)
    dst=np.array([[492,110],[568,93],[674,111],[719,104],
                  [449,286],[502,286],[591,294],[705,290],[755,290]],np.float32)
    H,_=cv.findHomography((src/3+[89,421])*(b.shape[1]/500),dst*scale)
    second=cv.warpPerspective(b,H,(a.shape[1],a.shape[0]),flags=cv.INTER_CUBIC)
    mask=np.zeros(a.shape[:2],np.uint8)
    cv.fillPoly(mask,[np.int32(np.array([[488,307],[493,267],[515,221],[547,200],
      [554,177],[589,172],[654,178],[701,202],[726,307]])*scale)],255)
    mask=cv.GaussianBlur(mask,(0,0),3.4*scale)[:,:,None].astype(float)/255
    a=np.clip(a*(1-mask)+second*mask,0,255).astype('uint8')
    add('south',8,8,amber(perspective(a,np.float32([[214,46],[792,26],[839,287],[171,301]])*scale,912,352)))

    d=read(work,13)
    part=d[1070:1548,477:1361]
    # Dall'Orto 02628 looks from SW. For the opposite long face, the
    # 2014 shot looks straight past the Milan lion. Its mane hides the
    # front ranks' boots. The 2007 NE view shows that small area in full.
    north=read(work,69)
    f=north.shape[1]/500
    parade=perspective(north,np.float32([[114,401],[365,400],[383,519],[84,519]])*f,960,408)
    other=read(work,5)
    boots=perspective(other,np.float32([[414,330],[572,356],[590,437],[403,424]])*(other.shape[1]/960),960,408)
    source=np.float32([[88,187],[131,154],[181,149],[233,198],[81,277],[164,282],[282,279]])
    target=np.float32([[92,194],[140,161],[180,160],[235,201],[95,298],[170,294],[290,292]])
    H,_=cv.findHomography(source*(4/3),target*(4/3))
    boots=cv.warpPerspective(boots,H,(960,408),flags=cv.INTER_CUBIC)
    m=np.zeros((408,960),'uint8')
    cv.fillPoly(m,[np.int32(np.array([[97,306],[99,210],[150,216],[166,203],[201,205],[229,233],[267,253],[292,306]])*(4/3))],255)
    mix=cv.GaussianBlur(m,(0,0),4)[:,:,None]/255
    combined=(1-mix)*amber(parade,.78)+mix*amber(boots,.762)
    add('north',8,376,np.uint8(combined))
    add('west',984,376,amber(perspective(part,[[92,114],[332,26],[345,346],[84,420]],348,294),.617))
    cornice=np.float32([[104,344],[371,343],[362,398],[114,399]])
    add('eagle',1528,8,perspective(north,cornice*f,488,182))
    wreath=np.float32([[154,330],[309,329],[305,391],[162,392]])
    add('northWreath',8,800,perspective(north,wreath*f,484,194))

    # East end and palm leaves are close to normal incidence. Only the
    # king's arrival date and its opposite are typeset as separate geometry.
    z=read(work,55)
    f=z.shape[1]/960
    add('east',936,8,amber(perspective(z,np.float32([[431,468],[543,468],[562,576],[414,576]])*f,576,352),.658))
    add('palm',1348,376,perspective(z,np.float32([[371,617],[603,617],[604,677],[369,677]])*f,678,180))
    # A flock obscures much of the east bed. The same scales and twisted
    # cord can be read continuously to the right of the Milan lion.
    def bed(k,x,y,left,width):
        part=north[1858:1915,left:1393]
        band=np.concatenate([np.flip(part,axis=1),part],axis=1)
        add(k,x,y,cv.resize(band,(width,68),interpolation=cv.INTER_LANCZOS4))
    bed('scales',8,1010,744,951)
    bed('scalesShort',984,988,923,820)
    add('rope',1348,572,north[1840:1856,740:1306])
    # The wreath and wings of the imperial eagle project below the dentils.
    e=read(work,31)
    add('garland',984,686,perspective(e,
      np.float32([[234,19],[621,19],[621,196],[234,196]])*2+[683,1500],626,286))
    if not cv.imwrite(str(OUT/'procession.webp'),atlas,[cv.IMWRITE_WEBP_QUALITY,91]):
        raise RuntimeError('WebP output failed')
    (OUT/'procession.json').write_text(json.dumps({'size':[2048,1088],'rects':params})+'\n')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('work',type=Path)
    main(parser.parse_args().work)
