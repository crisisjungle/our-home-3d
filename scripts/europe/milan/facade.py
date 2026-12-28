"""Reproject the Milan west front carvings. Each independent photograph
retains its licence. See CREDITS.txt and the SHA-256 manifest facade.json.
Run from the repository root with a temporary source-image directory.
"""
from pathlib import Path
import argparse
import json
import cv2 as cv
import numpy as np
from glass import read
import engravings
import bronze
from photos import OUT, FRONT, COMMONS, fetch, save

SOURCES = json.loads(Path(__file__).with_suffix('.json').read_text())
# Position from left to right when standing on the square. Keys refer to
# the two registers of relief at each buttress. Locations were checked on
# the full Skarkkai photograph as well as against Vallardi's written guide.
CENTRES = (-31.46,-28.52,-18.66,-9.18,-6.15, 6.15,9.18,18.66,28.52,31.46)
# Quadrilaterals in the 240 x 180 working proofs of Yair Haklai's plates.
DETAILS = {
    0: (41, [[64,25],[184,25],[196,128],[52,130]]),
    1: (36, [[69,38],[176,34],[184,128],[62,130]]),
    2: (4,  [[31,6],[217,1],[230,152],[28,149]]),
    4: (0,  [[36,25],[182,20],[186,145],[33,147]]),
    8: (12, [[33,13],[195,16],[201,144],[32,143]]),
    9: (13, [[81,48],[188,44],[192,146],[80,150]]),
    10:(23, [[40,34],[208,22],[211,148],[40,151]]),
    11:(2,  [[34,19],[206,17],[208,146],[34,143]]),
    13:(11, [[16,30],[193,19],[198,146],[17,152]]),
    14:(38, [[52,40],[182,38],[183,116],[50,120]]),
    16:(37, [[16,26],[221,25],[230,147],[10,147]]),
    18:(20, [[35,17],[209,16],[210,147],[36,143]]),
    19:(3,  [[61,23],[170,26],[175,106],[63,105]]),
    20:(64, [[14,40],[220,42],[231,153],[19,153]]),
    21:(21, [[14,41],[187,39],[188,144],[15,150]]),
}
# A single frontal view at 3595 x 2724 covers all four of these scenes.
# Coordinates exclude the projecting returns, plinths and heads below.
KAUFMANN = {
    3: [[390,1587],[599,1586],[599,1771],[390,1771]],
    5: [[2572,1577],[2781,1576],[2782,1760],[2572,1761]],
    6: [[3004,1576],[3214,1574],[3215,1758],[3004,1759]],
    15:[[2574,1162],[2776,1162],[2776,1303],[2574,1304]],
}
# Three scenes lack a current close-up. Their finer contours are taken
# from the corresponding engravings in the Getty copy of Vallardi (1871).
SMALL = {
    7:(43,43,173,158), 12:(25,38,123,127), 17:(53,27,161,111),
}
ATLAS=(2048,4016)


def rectify(src, points, size):
    w,h=size
    dst=np.float32([[0,0],[w,0],[w,h],[0,h]])
    return cv.warpPerspective(src,cv.getPerspectiveTransform(np.float32(points),dst),size,flags=cv.INTER_LANCZOS4)


def relief_crops():
    for i,(plate,quad) in DETAILS.items():
        yield i,'reliefCat64' if i==20 else 'panCat'+str(plate),np.float32(quad)*4
    for i,quad in KAUFMANN.items():
        yield i,'kaufmann',np.float32(quad)


def pier_figures(dst, photo, load):
    # Individual silhouettes in the original Kaufmann photograph. Crops
    # retain their native proportions, including the stagger of the feet.
    tiles = {}

    def add(key, left, top, w, h, x, y, source=photo, enlarged=None):
        width, height = w, h
        if enlarged:
            # Landmarks on both Salamone proofs are in a 960 x 638 view.
            # Keep these coordinates separate from the stored resolution.
            w,h = enlarged
            # Antialias before resampling the quadruple-resolution originals.
            kx,ky = np.float32(source.shape[1::-1])/[960.,638.]
            x0,y0 = round(left*kx),round(top*ky)
            x1,y1 = round((left+width)*kx),round((top+height)*ky)
            sample = cv.resize(source[y0:y1,x0:x1],enlarged,interpolation=cv.INTER_AREA)
        else:
            sample = source[top:top+h, left:left+w]
        sample = sample.astype('f')
        gray = cv.cvtColor(sample, cv.COLOR_BGR2GRAY)
        local = gray - cv.GaussianBlur(gray, (0, 0), 4.3)
        # The sun grazes the south sides. Guard against both clipped
        # white folds and the very dark cast shadow behind the figures.
        center = 153. if enlarged else 192.
        light = 42. * np.tanh((gray-center)/73.) + .42*local
        tone = np.float32([175., 190., 201.])+light[:, :, None]+.195*(sample-gray[:, :, None])
        if key.startswith('base'):
            # The flower is cropped in three of the four views. Do not
            # mirror the missing petals. Soften into plain marble before
            # the projection stops at the edge of the photograph.
            iy,ix = np.indices((h,w),dtype=np.float32)
            feather = np.minimum(np.minimum(ix,w-1-ix),np.minimum(iy,h-1-iy))
            mix = np.clip((feather-1.)/18.,0.,1.)[:, :, None]
            tone = tone*mix+np.float32([159.,172.,185.])*(1.-mix)
        dst[y-3:y+h+3, x-3:x+w+3] = cv.copyMakeBorder(
            np.uint8(np.clip(tone, 50, 249)), 3, 3, 3, 3, cv.BORDER_REPLICATE)
        tiles[key] = [x,y,w,h,width,height]

    for i,c in enumerate([312,648,757,1100,2457,2841,2957,3292]):
        add('bearer'+str(i), c-80, 1010, 160, 362, 8+i*167, 2424)
    for i,c in enumerate([493,945,2671,3106]):
        add('corbel'+str(i), c-85, 947, 170, 204, 1344+i*176, 2424)
    for i,(x,y) in enumerate([(394,670),(831,670),(2574,670),(3026,663)]):
        add('saint'+str(i),x,y,180,330,8+i*186,2800)
    # Faces and the underside of each pedestal, genuinely observed from
    # the pavement. The left edge of two pedestals is outside the frame.
    north,south = load('salNorth'),load('salSouth')
    for i,(index,x,y) in enumerate([(1,311,463),(2,463,452),(5,312,306),(6,492,296)]):
        add('mask'+str(index),x,y,106,102,1344+i*175,2637,
            north if i<2 else south,(159,153))
    for i,(x,y) in enumerate([(0,342),(702,340),(0,222),(718,218)]):
        add('base'+str(i),x,y,224,224,760+i*320,2800,
            north if i<2 else south,(312,312))
    for i,(index,x,y,w,h) in enumerate([(1,279,462,136,130),(2,422,449,168,138),
                                        (5,250,302,207,170),(6,450,295,230,186)]):
        add('arm'+str(index),x,y,w,h,1288+(i%2)*208,525+(i//2)*174,
            north if i<2 else south,(199,165))
    return tiles


def frontal(src,index,size):
    x=CENTRES[index%10]
    r=84 if index<10 else 76
    h=4.25 if index<10 else 7.21
    half=1.15 if index<10 else 1.22
    i,j=np.indices(size[::-1],dtype=np.float32)
    x0,y0,x1,y1=SMALL[index]
    x=x-half+(x0+(x1-x0)*j/size[0])/r
    y=h-(y0+(y1-y0)*i/size[1])/r
    u=(456.5+10.46*x/(1+.00275*y)-.02*y)*4.05
    v=(578.-10.32*y/(1+.00275*y))*4.05
    return cv.remap(src,u,v,cv.INTER_LANCZOS4)


def stone(im):
    # Approximate frontal diffuse colour in photos taken at different
    # times. Preserve ochre veins, tool marks, shadow and undercut.
    photo=im.astype(np.float32)
    light=cv.cvtColor(photo,cv.COLOR_BGR2GRAY)
    field=cv.GaussianBlur(light,(0,0),27.)
    center=float(np.median(field))
    color=photo-light[:,:,None]
    neutral=light-(field-center)*.49
    gain=31./max(12.,np.std(neutral))
    out=np.float32([166,182,192])+(neutral-neutral.mean())[:,:,None]*gain+color*.35
    return np.uint8(np.clip(out,19.,246.))


def relief(im,steps):
    # Smooth before decimating. This is a shading-derived bas-relief,
    # not a claim of photogrammetric depth or of measured chisel marks.
    w,h=steps
    a=cv.cvtColor(im,cv.COLOR_BGR2GRAY).astype(np.float32)
    r=max(1.,a.shape[1]/w*.43)
    gray=cv.GaussianBlur(a,(0,0),r)
    base=cv.GaussianBlur(gray,(0,0),4.51*r)
    u=np.clip(.63*(gray-83.)/131.+.37*((gray-base)/104.+.5),0,1)
    grid=cv.resize(u,(w+1,h+1),interpolation=cv.INTER_AREA)
    return ''.join(format(c,'x') for c in np.uint8(np.clip(15.*grid+.5,0,15)).flat)


def main(root):
    root.mkdir(parents=True,exist_ok=True)
    (root/'frontWork').mkdir(exist_ok=True)
    def load(key):
        return read(root,key,SOURCES)

    tiles={}
    atlas=np.full((*ATLAS[::-1],3),160,np.uint8)
    def add(name,image,origin,steps):
        w,h=image.shape[1],image.shape[0]
        x,y=origin
        atlas[y-3:y+h+3,x-3:x+w+3]=cv.copyMakeBorder(image,3,3,3,3,cv.BORDER_REPLICATE)
        tiles[name]={'rect':[x,y,w,h],'grid':steps,'depth':relief(image,steps)}

    # The main bronze door itself is 5.00 by 10.30 metres. Using the
    # same original for the carved jambs eliminates parallax mismatches.
    main=load('portalCat17')
    raw=(36,19,464,692)
    crop=lambda x0,y0,x1,y1:main[round(y0*5550/782):round(y1*5550/782),round(x0*3550/500):round(x1*3550/500)]
    primary=cv.resize(crop(*raw),(2592,4076),interpolation=cv.INTER_AREA)
    inserts=bronze.inserts(primary,load)
    save('portal',primary,84)
    tiles['bronze']=bronze.estimate(main,load)
    # The carved jambs and upper panel now use the registered depth grids
    # in jamb.json and creation.json. Preserve the original optical colour.
    # These four small heads are from a different register than the masks
    # on the gate posts. Pixel coordinates are in a 1,070 px wide proof.
    balcony=load('portalCat10')
    def upper_tile(key,box,where,size,grid):
        x,y,w,h=box
        scale=balcony.shape[1]/1070
        shot=balcony[round(y*scale):round((y+h)*scale),round(x*scale):round((x+w)*scale)]
        sample=cv.resize(shot,size,interpolation=cv.INTER_AREA)
        add(key,sample,where,grid)
    for ix,c in enumerate([205.8,344.8,725.8,865.7]):
        upper_tile('lion'+str(ix),(c-39,30.25,78,80.95),
                   (8+369*ix,3149),(356,365),(48,48))
    upper_tile('roses',(424.5,0,222,51.5),(1487,3149),(550,128),(70,16))
    upper_tile('echo',(389.5,66,289,105.5),(1487,3288),(550,200),(18,8))
    upper_tile('teeth',(392.5,48.2,283,23.8),(8,3525),(1417,119),(164,14))
    # The curled fleece above Eve hides the face unless seen from
    # the piazza floor. Use that exact view for the underside of the head.
    eight=load('portalCat8')
    def cut_eight(x,y,w,h,size):
        k=eight.shape[1]/2650.
        source=eight[round(y*k):round((y+h)*k),round(x*k):round((x+w)*k)]
        q=cv.resize(source,size,interpolation=cv.INTER_AREA)
        return np.uint8(np.clip(q.astype('f')*1.614+7,13,232))
    add('cherub',cut_eight(1032,201,490,473,(365,344)),(8,3655),(54,47))
    rail=load('portalCat13')
    snip=rail[round(26/850*rail.shape[1]):round(63/850*rail.shape[1]),
              round(86/850*rail.shape[1]):round(757/850*rail.shape[1])]
    add('coping',cv.resize(snip,(580,48),interpolation=cv.INTER_AREA),(1448,3531),(75,5))
    # Separate photographs of three bays. The southernmost Gothic window
    # remains based on the full west view until a closer source is verified.
    for key,src,ref,box,origin,size,grid in [
        ('upper','reliefCat74',(500,723),(81,120,414,693),(8,8),(696,1192),(62,102)),
        ('north','reliefCat87',(500,785),(112,240,411,701),(720,8),(552,844),(48,74)),
        ('inscription','reliefCat3',(500,782),(48,114,429,595),(1288,8),(403,508),(40,50)),
    ]:
        im=load(src)
        x0,y0,x1,y1=box
        points=np.float32([[x0,y0],[x1,y0],[x1,y1],[x0,y1]])/ref*np.float32(im.shape[:2][::-1])
        add(key,rectify(im,points,size),origin,grid)
    # The open door on the north side has a strip of Ambrosian scenes
    # still visible at its right edge in lienyuan lee's close view.
    edges=np.float32([[209,85],[350,44],[389,650],[147,665]])*3.84
    add('ambrose',rectify(load('d2'),edges,(322,856)),(1710,8),(26,68))

    full=fetch(root/'front.jpg',COMMONS+FRONT)
    plates=engravings.render(root)
    photos={i:(key,quad) for i,key,quad in relief_crops()}
    assert sorted([*photos,*SMALL])==list(range(22))
    kaufmann=load('kaufmann')
    figures=pier_figures(atlas,kaufmann,load)
    # Each statue is unwrapped in its own photo register and transposed
    # into the last unused area beside the cherub. Keep the gutters.
    for key,x in [('nicheN',390),('nicheS',1217)]:
        band=cv.imread(str(root.parent/'survey3d'/(key+'.png')))
        assert band is not None and band.shape[:2]==(818,348), 'Run survey3d/niches.py'
        h,w=band.shape[1],band.shape[0]
        y=3655
        atlas[y-3:y+h+3,x-3:x+w+3]=cv.copyMakeBorder(
            band.transpose(1,0,2),3,3,3,3,cv.BORDER_REPLICATE)
        figures[key]=[x,y,w,h,w,h]
    for i in range(22):
        origin=(12+408*(i%5),1216+300*(i//5))
        size=(392,283)
        if i>=20:
            size=(516,296)
            origin=((722,879),(1289,879))[i-20]
        if i in photos:
            key,quad=photos[i]
            shot=kaufmann if key=='kaufmann' else load(key)
            fragment=stone(rectify(shot,quad,size))
        else:
            fragment=engravings.register(stone(frontal(full,i,size)),i,plates)
        add(str(i),fragment,origin,(36,26))

    save('west-carvings',atlas,87)
    meta={'size':ATLAS,'portal':raw,'returns':inserts,'figures':figures,'tiles':tiles}
    (OUT/'west-carvings.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('path',type=Path)
    main(parser.parse_args().path)
