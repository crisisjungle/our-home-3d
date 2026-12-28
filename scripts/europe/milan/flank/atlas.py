"""Build the north elevation swatches and the small carved silhouettes.

Supply --source a directory containing 48.jpg, 49.jpg, 20.jpg (survey.py),
1.jpg (Kaz Ish; galleria/raffaele/street.json), 174.jpg and AT16.jpg (northwest).
Coordinates are local metres. A rectified square is never substituted for a
window. Surfaces of the masonry, bosses and faces are packed individually.
"""
import argparse
import base64
import os
from PIL import Image
from survey import cv, np, json, cameras, pose, project, original, here, Path, lru_cache, hashlib
from via import images

root = Path(os.environ.get('MILAN_FLANK', 'flank'))
dest = here.parents[3] / 'web' / 'europe' / 'milan'
shape = (3072, 3328)
slots = {}
frames = {int(k[2:]): pose(k) for k in cameras}
frames[1] = np.array(images['1']['pose'])
frames[1][1] -= 1
sources = {int(k[2:]): v for k,v in cameras.items()}


@lru_cache(maxsize=4)
def source(i):
    if i in sources:
        return original(root, 'ZN' + str(i))
    src = images['1'] if i == 1 else corner
    buf = (root / f'{i}.jpg').read_bytes()
    assert hashlib.sha256(buf).hexdigest() == src['sha256']
    return cv.imdecode(np.frombuffer(buf,np.uint8),cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)


def sample(i, xyz):
    a = source(i)
    xy = project(frames[i],xyz)
    if i != 1:
        xy = (xy+.5) * (np.array(sources[i]['size']) / sources[i]['work']) - .5
    if xy.min() < -.5 or (xy - a.shape[1::-1]).max() > -.5:
        raise ValueError((i, 'outside source', xy.min((0,1)), xy.max((0,1))))
    return cv.remap(a, np.float32(xy), None, cv.INTER_CUBIC)


def rect(i, x, y, z, w, h, k=80):
    # Looking south. Increasing image columns run west.
    nw,nh = round(w*k),round(h*k)
    px = x + w*(.5 - (np.arange(nw)+.5)/nw)
    py = y + h*(.5 - (np.arange(nh)[:,None]+.5)/nh)
    return sample(i,np.stack(np.broadcast_arrays(px,py,z),axis=-1))


def tile(i, corners, w, h):
    M = cv.getPerspectiveTransform(np.float32(corners),
        np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    return cv.warpPerspective(source(i),M,(w,h),flags=cv.INTER_LANCZOS4)


def tint(rgb, goal=172, contrast=.8, colour=.72, floor=41):
    # Remove broad changes of exposure while preserving narrow panel lines,
    # the ochre to violet shift in the blocks, veins and rain streaks.
    f = np.float32(rgb)
    y = f @ np.float32([.114,.587,.299])
    g = np.median(y)
    high = np.percentile(y,91)
    avg = .45*g + .55*high
    ratio = max(.45,min(1.7,164/max(29,avg)))
    blur = cv.GaussianBlur(y,(0,0),max(3,min(y.shape)*.193))
    t = ((y-blur) + .79*(blur-avg))*contrast*ratio
    chroma = f - y[:,:,None]
    shift = np.median(chroma[y>=g],axis=0)
    c = (chroma-shift*.73)*colour*ratio
    return np.uint8(np.clip(goal + t[:,:,None] + c + [-8,0,8],floor,247))


def add(tag, data):
    assert tag not in slots and data.dtype == np.uint8
    slots[tag] = data


def put(path):
    # Reserve the same 1024 × 1088 on every build for the bronze returns.
    # They share a WebGL sampler with the north stone to stay under 16.
    W,H = shape
    canvas = np.full((H,W,3),168,np.uint8)
    free = [(1040,0,W-1040,H),(0,1104,W,H-1104)]
    pad = 7
    coords = {}
    for tag,img in sorted(slots.items(), key=lambda t:(-max(t[1].shape),-t[1].size,t[0])):
        h,w = img.shape[:2]
        a,b = w + 2*pad,h + 2*pad
        def score(item):
            x,y,u,v = item
            return min(u-a,v-b), max(u-a,v-b), y,x
        choices = [q for q in free if q[2]>=a and q[3]>=b]
        if not choices:
            raise RuntimeError((tag, a,b,len(coords),len(slots),'occupied MP',
                                round(sum((w+2*pad)*(h+2*pad) for x,y,w,h in coords.values())/1e6,2)))
        x,y,_,_ = min(choices,key=score)
        canvas[y:y+b,x:x+a] = cv.copyMakeBorder(img,pad,pad,pad,pad,cv.BORDER_REPLICATE)
        coords[tag] = [x+pad,H-y-pad-h,w,h]
        after = set()
        for l,t,u,v in free:
            r,s=l+u,t+v
            if x>=r or y>=s or x+a<=l or y+b<=t:
                after.add((l,t,u,v))
                continue
            if l<x: after.add((l,t,x-l,v))
            if t<y: after.add((l,t,u,y-t))
            if r>x+a: after.add((x+a,t,r-x-a,v))
            if s>y+b: after.add((l,y+b,u,s-y-b))
        free = []
        for q in sorted(after, key=lambda a:-a[2]*a[3]):
            l,t,u,v=q
            if min(u,v)>=2*pad+1 and not any(
                    i<=l and j<=t and i+k>=l+u and j+m>=t+v for i,j,k,m in free):
                free.append(q)
    path.mkdir(exist_ok=True,parents=True)
    Image.fromarray(canvas[:,:,::-1]).save(path/'flank.webp',quality=94,method=6)
    registry = {tag:coords[tag] for tag in sorted(coords)}
    text = '{\n' + ',\n'.join('  '+json.dumps(k)+':'+json.dumps(box,separators=(',',':'))
                                for k,box in registry.items())+'\n}\n'
    (path/'flank.json').write_text(text)
    # Height is an estimate from the local contrast of a very small crop.
    # The true silhouette and dimensions come from the independent outlines.
    fields = {}
    for tag, data in slots.items():
        if tag in shapes or tag.startswith(('central','west','east','cornerProphet','bearer','upper')):
            w,h=22,36
        elif tag.startswith(('highPanel','lowPanel')) or tag=='westUpper':
            w,h=72,54
        elif tag in ['baldachin','cusp','cornerSeat','trefoil','jamb','seat','beast','windowCrest']:
            w,h=32,44
        else:
            continue
        a=cv.resize(cv.cvtColor(data,cv.COLOR_BGR2GRAY),(w,h),interpolation=cv.INTER_AREA)
        g=cv.GaussianBlur(a.astype('f'),(3,3),.635)
        micro=g-cv.GaussianBlur(g,(0,0),2.75)
        z=np.clip(127.5+1.914*micro+.426*(g-np.median(g)),1,254).astype(np.uint8)
        fields[tag]=[w,h,base64.b64encode(z[::-1].tobytes()).decode('ascii')]
    (path/'flank-depth.json').write_text(json.dumps(fields,sort_keys=True,separators=(',',':'))+'\n')
    print(len(coords),'patches',sum(q[2]*q[3] for q in coords.values()),'pixels',shape)


def wall(j, u=0):
    return 6.4 + 9.6*j - u


def pier(j, u=0):
    return 11.2 + 9.6*j - u

corner = dict(file='174.jpg', size=[3264,2448], author='Yair Haklai',
              sha256='39eb47b4ef1ed7987baf69f7479705d5a17343434668374060625b3e14cd1829',
              url='https://upload.wikimedia.org/wikipedia/commons/1/16/'
                  'Exterior_of_the_Duomo_%28Milan%29-North_west-Detail.jpg')
jambs = json.loads((here/'jambs.json').read_text())
shapes = json.loads((dest/'flank-profiles.json').read_text())


def mend(image, segments):
    # Wires running into Via San Raffaele and the very edge of a lamp.
    mask = np.zeros(image.shape[:2],np.uint8)
    for a,b,c,d,r in segments:
        cv.line(mask,(a,b),(c,d),255,r)
    return cv.inpaint(image,mask,3,cv.INPAINT_TELEA)


def figures():
    # Inverse projection at 80 pixels per metre. The nominal jamb surface
    # is slightly inset. Use only the statue, excluding the bracket behind it.
    observed = set()
    for label,(i,*boxes) in jambs.items():
        u = -1.606 if label.endswith('e') else 1.606
        j = 39-int(label[:2])
        if i == 20:
            u -= .204
        for q,box in enumerate(boxes):
            ident = label + str(q)
            if not box:
                continue
            observed.add(ident)
            x,y,r,d = box
            x0 = wall(j,u) + (53-(r+x)/2)/80
            y0 = 18.5-(y+d)/160
            pic = rect(i,x0,y0,-29.675,(r-x)/80,(d-y)/80)
            if ident == '33e1':
                pic = mend(pic,[(0,40,r-x,65,5)])
            if ident == '33w0':
                pic = mend(pic,[(0,135,r-x,127,6)])
            if ident == '36e1':
                # The lamp blocks the bottom left. Preserve the visible
                # right edge, with no luminous area mapped onto the feet.
                mask = np.zeros(pic.shape[:2],np.uint8)
                cv.fillPoly(mask, [np.int32([[0,65],[17,86],[27,121],[28,143],[0,143]])],255)
                pic = cv.inpaint(pic,mask,5,cv.INPAINT_TELEA)
            colour = tint(pic,187 if i!=20 else 180,1.05 if i!=20 else 1.45,.57)
            add(ident,cv.resize(colour,(76,154),interpolation=cv.INTER_CUBIC))
    assert observed == set(shapes)

# Facing a pier from the western side. The plane is vertical; horizontal
# pixels no longer correspond to easting in this view.
def western(j, centre, y, w, h, scale=70, offset=1.356):
    a,b = round(w*scale),round(h*scale)
    yy = y + h*(.5 - (np.arange(b)[:,None]+.5)/b)
    zz = centre + w*((np.arange(a)+.5)/a - .5)
    return sample(48,np.stack(np.broadcast_arrays(pier(j)-offset,yy,zz),axis=-1))


def buttresses():
    # Four central piers are seen head-on, one obliquely. The two eastern
    # stations are from SV1 / ZN20 at lower angular resolution.
    photos = [48,49,49,49,49,1,20]
    mid = [-.082,.032,.098,.007,-.11,.066,-.301]
    body = [(16,12,122,221),(41,7,133,214),(9,26,149,223),(34,26,112,223),
            (36,37,121,231),(23,31,117,249),(42,31,130,257)]
    for j,i in enumerate(photos):
        centre = pier(j,mid[j])
        x,y,u,v = body[j]
        image = rect(i, centre, 8.271 if j<5 else 8.25, -32.14, 1.48, 2.75, 100)
        add('central'+str(j), tint(image[y:v,x:u],179,.94 if j!=6 else 1.36,.58))
        # The west faces are readable on ZN48. No mirror attribution to
        # the other side. Only the legible eastern face on ZN49 is sampled.
        side = [(40,39,134,234),(30,50,118,238),(37,44,128,238),(37,48,116,240),
                (25,58,118,261),(40,78,139,268),(18,99,103,269)][j]
        a,b,c,d = side
        image = western(j,-30.812,8.49,1.54,2.83,95)[b:d,a:c]
        add('west'+str(j),tint(image,173,.82,.67))
        crest = rect(i, pier(j, [.163,-.015,.01,-.046,-.022,.084,-.252][j]),
                     21.129 if j<5 else 20.855, -32.049,3.13,3.043,66)
        # Separated shield bearers and their companions. The plinth is
        # stepped and the two brackets run diagonally across the corners.
        oblique = [[(0,43,18,152),(125,203,7,144)],
                    [(5,61,17,153),(154,203,29,147)],
                    [(10,56,15,147),(145,205,25,151)],
                    [(9,54,4,139),(151,204,16,148)],
                    [(10,55,14,140),(144,203,13,149)],
                    [(0,42,11,132),(128,184,10,129)],
                    [(3,44,6,127),(132,189,2,127)]]
        for q,(l,r,t,b) in enumerate(oblique[j]):
            add('upper'+str(j)+'ew'[q],tint(crest[t:b,l:r],170,1.026,.71))
        if j<5:
            # Unoccupied run of masonry between the three cusped
            # canopies and the two brackets above.
            panel = rect(i,pier(j),18.072,-32.02,.967,4.246,82)
            add('stave'+str(j),tint(panel,181,.91,.82))
    add('east1',tint(rect(49,pier(1,-1.601),8.44,-30.82,.817,2.08,84),177,.92))
    # The lamp covers the second central canopy, so use the unobstructed
    # neighbour as the carving study rather than copying the lamp.
    add('baldachin',tint(rect(49,pier(2,.054),14.114,-32.218,.99,3.092,109),174,.92))
    add('cusp',tint(rect(49,pier(2,-1.172),14.117,-32.12,.543,3.246,100),173,.98))
    add('seat',tint(rect(49,pier(2,.065),7.034,-32.129,.971,1.058,102),165,.937))
    add('beast',tint(rect(49,pier(2,1.16),22.766,-32.261,1.27,.981,93),176,.893))


def corners():
    # The west-facing reliefs are already in west-detail.js. Select only
    # the two returns around the north corner. Positions are in working
    # pixels (960 and 2272) before the final resampling.
    up = np.array([
        [[85,499],[180,473],[179,613],[85,640]],
        [[315,424],[419,395],[420,552],[316,573]]
    ])
    low = np.array([
        [[1827,1227],[1896,1220],[1901,1299],[1835,1303]],
        [[1986,1212],[2064,1208],[2076,1295],[1994,1296]]
    ])
    for j in [0,1]:
        add('highPanel'+str(j),tint(tile(174,up[j]*3.4,233,184),173,1.034,.82))
        add('lowPanel'+str(j),tint(tile(48,low[j]*(4542/2272),184,155),178,1.014,.84))
    for j,(x,y,r,d) in enumerate([(0,407,74,698),(166,334,230,642),
                                   (228,322,292,635),(414,242,530,575)]):
        add('bearer'+str(j),tint(tile(174,np.array([[x,y],[r,y],[r,d],[x,d]])*3.4,162,426),
            181,.977,.68))
    add('cornerRibbon',tint(tile(174,np.array([[511,1],[540,1],[552,235],[525,230]])*3.4,
                                  87,553),167,.92,.62))
    for j,q in enumerate([[[1793,879],[1842,873],[1848,985],[1801,990]],
                         [[1933,849],[1994,841],[2003,949],[1941,954]]]):
        add('cornerProphet'+str(j),tint(tile(48,np.array(q)*(4542/2272),139,245),182,.957,.76))
    # Stone tone for the corner figure. Strip the slow illumination gradient
    # so only a fraction of the warm, side-lit surface carries over to night.
    raw = (root / 'AT16.jpg').read_bytes()
    assert hashlib.sha256(raw).hexdigest() == '3a009567d18eabd23c0b91c49aa8254296260eb60f8ac3c942d22e6d7e08bc6a'
    stone = cv.imdecode(np.frombuffer(raw,np.uint8),cv.IMREAD_COLOR | cv.IMREAD_IGNORE_ORIENTATION)
    plate = cv.resize(stone,(1200,1800),interpolation=cv.INTER_AREA)[294:1634,324:824]
    warm = tint(plate,173,.931,.716,50).astype('f')
    light = cv.GaussianBlur(warm,(0,0),45)
    add('mantle',np.clip(warm*.94 - light*.273 + [51,55,59],45,241).astype(np.uint8))
    add('westUpper',tint(tile(174,np.array([[709,483],[905,505],[909,693],[714,675]])*2.72,
                                      368,283),176,1.064,.88))
    add('westConsole',tint(tile(174,np.array([[749,235],[871,252],[861,427],[760,407]])*2.72,
                                        185,239),167,1.023,.83))
    add('cornerSeat',tint(tile(174,np.array([[629,207],[716,218],[707,336],[640,323]])*3.4,
                                  172,212),177,.94,.65))


def register_tone():
    # An independent stain field shared between blocks and carved details.
    # Work on masonry, never copy glass, the crowds/Metro sign, or lamps.
    w,h=1184,432
    x,y=np.meshgrid(-3.6+(np.arange(w)+.5)/16.,25.75-(np.arange(h)+.5)/16.)
    u=np.abs((x-6.4+4.8)%9.6-4.8)
    z=np.where(x<2.865,-33.312,np.where(u<3.455,-29.764,-32.06))
    xyz=np.stack([x,y,z],axis=-1)
    pix=np.zeros((h,w,3))
    total=np.zeros((h,w))
    def ramp(d):
        return np.clip(.5+d,0,1)
    for i in (48,49,20,1):
        img=source(i)
        p=project(frames[i],xyz)
        if i!=1:
            p=(p+.5)*np.divide(sources[i]['size'],sources[i]['work'])-.5
        q=(p+.5)/img.shape[1::-1]
        edge=np.minimum(q,1-q).min(axis=2)
        conf=np.clip((edge-.016)*24,0,1)
        data=cv.remap(img,np.float32(p),None,cv.INTER_CUBIC)
        data=cv.medianBlur(data,3)
        raw=cv.GaussianBlur(np.float32(data),(0,0),1.19)
        if i==48:
            conf*=ramp((18.6-x)*.63)+.58*ramp(x-35.5)*ramp(41.66-x)*ramp(u-1.31)
            # No indirect imprint of openings from the acute angle.
            conf*=np.where((x>=10)&(x<17.5)&(y>5.01)&(y<20.98)&(u<1.47),.25,1.)
            lo,hi,chroma=52,196,1.23
        elif i==49:
            conf*=ramp((x-16.23)*1.7)*ramp((53.62-x)*.46)
            conf*=np.where((x>36.08)&(x<40.94)&(y<16.5),0.,1.)
            lo,hi,chroma=48,194,1.29
        elif i==20:
            conf*=ramp(x-59.61)*ramp(y-3.739)
            conf*=np.where((y>12.)&(y<15.5)&(x>66.9),0,1)
            lo,hi,chroma=83,246,1.13
        else:
            conf*=ramp(x-51.91)*ramp(66.29-x)
            conf*=np.where((y>10.451)&(y<13.211)&(x>55.65)&(x<58.47),0,1)
            lo,hi,chroma=72,237,1.26
        luma=raw@np.float32([.114,.587,.299])
        neutral=np.clip((luma-lo)/(hi-lo),0,1.36)
        dye=np.clip((raw-luma[:,:,None])*chroma,-37,35)
        # Retain broad honey / violet shifts and the darker water tracks.
        # Values are sRGB ratios around a neutral stone, not final lighting.
        value=(94+109*neutral)[:,:,None]+dye
        pix+=value*conf[:,:,None]
        total+=conf
    field=pix/np.maximum(.0001,total[:,:,None])
    blank=(total<.03)|(y<1.605)|((u<1.205)&(x>3.41)&(y>5.147)&(y<20.997))
    field[blank]=[158,169,181]
    # Continue only the slow tint through gaps between views. Metal bars
    # and the seven glass planes use independent materials.
    a=1.-blank.astype('f')
    k=cv.GaussianBlur(a,(0,0),18)[:,:,None]
    cut=1/(1+np.exp(-.511*(total-.3)*12))
    mix=cv.GaussianBlur((a*cut),(0,0),2.71)[:,:,None]
    surround=(cv.GaussianBlur(field*a[:,:,None],(0,0),18)+[44.,47.,49.])/(k+.28)
    field=field*mix+surround*(1-mix)
    blur=cv.GaussianBlur(field,(0,0),1.523)
    return np.uint8(np.clip(blur*.863+.137*field,74,231))


def fields():
    # Use only the masonry and its respective lancet. The glass remains
    # the transmissive plate from inside/aisles. Top carving and arch rings
    # use different surfaces: the repeated depth breaks remain real geometry.
    for j,i in enumerate([48,49,49,49,49,49,20]):
        x = wall(j)
        add('arch'+str(j), archivolt(j,i))
        # The last bay crops the right edge, beyond the first five gables.
        span=7.683 if j!=1 else 6.824
        strip=rect(i,x,24.09,-29.962,span,2.962,76)
        add('frieze'+str(j),tint(strip,177,.93,.83))
    # Separate hooked leaf, double cusped lancet, gable and capital.
    add('hood',tint(rect(49,wall(4,-2.92),17.535,-29.819,1.154,2.269,100),179,.97))
    add('jamb',tint(rect(49,wall(4,-1.595),15.356,-29.805,.635,1.082,105),173,.9))
    add('windowCrest',tint(rect(49,wall(3,.016),21.77,-30.031,.533,.77,111),176,.92))
    add('windowLeaves',tint(rect(49,wall(4,-1.688),19.68,-29.824,.441,1.563,102),174,.94))
    add('trefoil',tint(rect(49,wall(4,-.697),23.625,-29.88,1.228,1.391,104),172,.949))
    # The wall dies are all narrower than a metre. Avoid projecting
    # the lamp, the metro sign or a statue onto their neighbours.
    dies=[(48,0,-2.429,.438),(49,2,2.83,.446),(49,2,2.787,.481),
          (49,3,2.774,.505),(49,4,-2.938,.513),(49,4,2.911,.469),(20,6,2.541,.38)]
    for j,(i,k,dx,w) in enumerate(dies):
        die=rect(i,wall(k,dx),10.264,-29.788,w,10.94,80)
        if j==6:
            die=mend(die,[(0,272,die.shape[1],278,6)])
        add('die'+str(j),tint(die,177,1.18 if i==20 else .89,.8))
    # The unbroken run of the lower socle and the carved cornice of V39.
    for j in range(3):
        add('plinth'+str(j),tint(rect(48,wall(j,-.552),2.285,-30.007,4.724,2.217,88),169,.946,.87))
        add('slope'+str(j),tint(rect(48,wall(j,-.223),4.946,-29.855,2.527,.643,84),169,.81))
    add('brackets',tint(rect(48,wall(0),3.933,-30.118,4.594,1.098,96),167,.95,.79))

def archivolt(j,i):
    # Read the outer edge and inner bead separately. In the oblique
    # photograph their peaks differ by nearly 40 cm in the rectified
    # plane. A single planar texture would pull glass over the stone.
    ox,oy,ix,iy = [(145,40,170,124),(150,46,126,132),(154,29,142,116),
                   (147,30,145,117),(146,39,158,128),(142,39,165,127),
                   (126,31,137,119)][j]
    u=(np.arange(757)+.5)/757*2-1
    v=(np.arange(143)[:,None]+.5)/143
    def arch(x,y,r):
        h=265-y
        radius=(r*r+h*h)/(2*r)
        angle=np.arctan2(h,radius-r)*(1-np.abs(u))
        return np.stack([x+np.sign(u)*(r+radius*(np.cos(angle)-1)),
                         265-radius*np.sin(angle)],axis=1)
    edge=arch(ix,iy,82.5)[None]*v[:,:,None]+arch(ox,oy,137.5)[None]*(1-v[:,:,None])
    X=wall(j,(edge[:,:,0]-148.5)/64)
    Y=22.866-edge[:,:,1]/64
    xyz=np.stack(np.broadcast_arrays(X,Y,-29.937),axis=-1)
    return tint(sample(i,xyz),178,.82 if i!=20 else 1.187,.74)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=root)
    parser.add_argument('--out',type=Path,default=dest)
    args=parser.parse_args()
    root=args.source
    figures()
    buttresses()
    corners()
    fields()
    add('patina',register_tone())
    put(args.out)
