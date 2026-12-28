"""Photographic materials for the southern wing, in metres.

Use the original inputs with hashes in hill_media.json. The 2026 lookout
provides the balcony finishes. A second, 2007 perspective on the passage
provides the unobstructed sashes, cornices and lower rusticated stonework.
The IPR orthographic images remain local.
"""
from hill_ipr import *
from hill_checks import new
from hill_match import MEDIA,near,far,H,L,project
from hashlib import sha256
from functools import lru_cache

@lru_cache
def photo(key):
    source=MEDIA[key]
    path=Path(source['file'])
    if sha256(path.read_bytes()).hexdigest()!=source['sha256']:
        raise ValueError('Recalibrate changed image '+key)
    return cv2.imread(str(path))

def sample(im,pixels,mode=cv2.INTER_LANCZOS4):
    return cv2.remap(im,np.asarray(pixels,'f4'),None,mode,borderMode=cv2.BORDER_REFLECT)
def patch(img,pts,w,h):
    mat=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),np.float32(pts))
    return cv2.warpPerspective(img,mat,(w,h),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)

@lru_cache
def camera(key):
    return {'hA24':near,'hV2':far,'hG64':new}[key]()[:2]
def screen(xyz,key='hA24'):
    q,xc=camera(key)
    return project(q,MEDIA[key]['size'],xyz)+[xc,0.]
def panel(name,x0,x1,lo,hi,d,width,height,key='hA24'):
    # No horizontal mirroring along the returns. Triangle rays and
    # camera convention match the actual Lambert material's flipY=false.
    u,y=np.meshgrid(np.linspace(x0,x1,width),np.linspace(hi,lo,height))
    x,z=world(name,u,d)
    pixels=screen(np.stack((x,y,z),-1),key)
    return sample(photo(key),pixels)
def inspect():
    for i,(name,x0,x1,lo,hi,dist,w,h)in enumerate([
      ('L1',0,25,64,88,-.742,800,768),('H0',24,36,74,84,.79,900,750),
      ('H0',24,36,74,84,.36,900,750),('H0',0,40,64,86,.812,1800,990),
      ('H0',18,42,64,76,1.772,1200,600)]):
        test=panel(name,x0,x1,lo,hi,dist,w,h)
        cv2.imwrite(str(FRONT/f'skin{i}.jpg'),test,[1,96])
if __name__=='__main__':inspect()

def wing():
    # The lower middle window is hidden by the terrace. Preserve its
    # exposed jambs. Restore the missing face from the same row to its
    # right, keeping the rail, platform and parapet out of the masonry.
    a=panel('L1',0,25,64,88,-.742,800,768)
    a[:425,:42]=a[:425,82:40:-1]
    a[425:,:27]=a[425:,55:28:-1]
    a[424:,85:149]=a[424:,90:154].copy()
    a[632:672,482:517]=a[632:672,518:553]
    a[623:632,482:508]=a[623:632,520:546]
    a[710:,121:149]=a[710:,119:91:-1]
    right=a[539:672,484:559].copy()
    clean=np.hstack((right[:,::-1],right))
    for x in [202,345,484]:
        a[539:672,max(149,x-75):x+75]=clean[:,max(0,149-x+75):]
    a[633:672,149:198]=a[633:672,521:570]
    a[634:672,149:254]=a[634:672,354:459]
    a[673:,149:560]=cv2.resize(a[673:,588:742],(411,95))
    # The small pitched cap hides the right jamb of the glazed door.
    # Keep the actual left stile, fanlight and brass guard. Use the
    # matching half leaf, not a strip of blank wall across the opening.
    stile=a[547:671,723:765].copy()
    stile[:22,-6:]=stile[:22,-12:-6]
    a[:,745:]=a[:,745:690:-1].copy()
    a[547:671,723:]=np.hstack((stile,stile[:,::-1]))[:,:77]
    a[397:470,738:]=a[397:470,662:600:-1].copy()
    a[462:523,689:]=a[462:523,587:476:-1]
    return a

def terrace():
    # The source shows two distinct sets of flags along the crossfall.
    # Output axes are along the real west-east line and across the deck.
    u,t=np.meshgrid(np.linspace(14.5,32.615,994),np.linspace(5.126,1.547,186))
    x,z=world('H0',u,11.491-(u-.241)*.121+t)
    img=sample(photo('hA24'),screen(np.stack((x,np.full_like(x,69.661),z),-1)))
    # Twilight/shadow gradients are included in the geometry.
    return img

def old_clay():
    # 14 channels and 4 overlapping courses on the small lean-to roof
    # beneath the Hall. Start and end *within* matching curved crests.
    # This retains the lower edge, the joint shadows and the seams.
    src=patch(photo('hA24'),[(1292,901),(1405,952),(1275,1066),(1168,989)],436,244)
    tile=patch(src,[(9,43),(409,34),(407,194),(9,204)],352,176)
    f=tile.astype('f4')
    for a in (f,f.swapaxes(0,1)):
        delta=a[-1]-a[0]
        for j in range(5):
            a[j]+=.5*delta*(1-j/5)
            a[-1-j]-=.5*delta*(1-j/5)
    return np.uint8(np.clip(f,0,255))

def return_wall(key,rows,width,height):
    # Resample each surveyed course at its own projected width. The
    # buttresses are wider at the foot than at the Renaissance sill.
    im=cv2.imread(str(FRONT/(key+'wall.jpg')))
    y,left,right=np.asarray(rows).T
    u,v=np.meshgrid(np.linspace(0,1,width),np.linspace(y[0],y[-1],height))
    x=np.interp(v,y,left)*(1-u)+np.interp(v,y,right)*u
    return sample(im,np.stack((x,v),-1))

def returns():
    front=return_wall('L0',[(143,49,366),(298,59,355),(519,58,362),
             (611,43,378),(797,28,396),(947,17,399),(986,17,390)],365,847)
    side=return_wall('LW',[(143,53,548),(315,52,551),(524,41,559),
             (692,53,575),(862,57,585),(951,65,584)],513,813)
    # Lower west wall is hidden behind a tree and torn in I3S. Hold
    # the upper surveyed window positions. Sample the obscured foot
    # from the ashlar further round the same tower instead of keeping
    # the black hole or introducing another speculative window.
    # A slit is still legible at (185,839) in LWwall. Keep its position
    # and the band course above it. Fill the scan hole further right with
    # uncontaminated ashlar. The two buttress edges are not repeated.
    row,col=np.mgrid[:813,:513]
    x=abs((col+67)%106-53)
    y=np.clip(row-550,0,260)
    material=front[557+y,101+x]
    corner_start=394-(row-574)*.0932
    q=np.clip(113-(col-corner_start)*.81,12,113).astype(int)
    quoin=front[557+y,q]
    material=np.where((col>corner_start)[:,:,None],quoin,material)
    shade=(.35+.11*np.cos((row-592)*.012)+.071*np.sin(col*.016))
    shade+=.23*np.clip((col-375.)/103.,0,1)
    material=material*shade[:,:,None]
    hole=np.maximum(np.clip((col-202.)/53,0,1),np.clip((91-col)/42,0,1))
    hole*=np.clip((row-548)/42.,0,1)
    hole=np.maximum(hole,np.clip((row-767.)/41.,0,1))
    side[:]=np.uint8(side+(material-side)*hole[:,:,None])
    return {'ludwigEnd':front,'ludwigWest':side}

def passage():
    def strip(k,left,right,lo,hi):
        return panel(k,left,right,lo,hi,-.034,round(25*(right-left)),round(25*(hi-lo)),'hG64')
    a=strip('S5',0,axes('S5')[2],58.56,90.08)
    c=strip('S6',0,axes('S6')[2],58.56,90.08)
    d=strip('S4',0,axes('S4')[2],58.56,90.08)
    # The photographed hedge and obsolete ivy stop before these patches.
    # The sides of the doorway have an unobstructed run of 24 courses.
    room=strip('ST',0,axes('ST')[2],64.07,90.08)
    g=photo('hG64')
    upper=a[:436].copy()
    upper[-22:,-33:]=upper[-22:,-35:-68:-1]
    dark=return_wall('S8',[(550,38,170),(682,36,172),(939,36,183)],148,399)
    return dict(southA=upper,southB=c[:421],southSplay=room,
        southStone=a[448:643,64:171],southBase=a[654:743,30:186],
        southSlot=a[500:553,12:47],southBlind=a[503:552,177:213],
        southBar=d[503:601,291:325],southFrame=c[223:325,34:76],
        southDoor=dark,passage=c[455:759,6:107],
        passageTrim=patch(g,[(761,905),(944,898),(932,936),(774,941)],158,35))

def studio():
    w=wing()
    close=photo('hA24')
    bay=panel('H0',26.247,33.555,73.9,82.41,.828,586,681)
    pier=panel('H0',24,36,74,84,.79,900,750)
    wall=panel('H0',21.7,26.24,74,80.75,.515,346,516)
    south=photo('hB89')
    eave=cv2.imread(str(FRONT/'H0wall.jpg'))[107:149,29:1436]
    eave[:,276:373]=eave[:,119:216].copy()
    # Remove the tone gradient across the end of the buttress. Preserve
    # its lime plaster texture so it can repeat across the lower wall.
    coat=close[969:1041,1443:1510].astype('f4')
    stucco=np.uint8(np.clip(coat-cv2.GaussianBlur(coat,(0,0),9)+[201,216,226],0,255))

    return dict(
      **returns(),**passage(),wing=w,flags=terrace(),eave=eave,
      sgraffito=wall[68:189,50:170],
      stucco=stucco,
      masonry=w[191:272,99:550],
      brick=w[445:652,111:146],
      trim=patch(close,[(1573,1112),(1663,1145),(1642,1173),(1546,1146)],108,36),
      rubble=w[482:691,23:87],
      window=w[540:633,454:514],
      capital=pier[301:351,444:499],
      flute=pier[352:716,447:494],
      cornice=bay[29:191,79:442],
      pane=bay[218:645,365:414],
      cross=pier[400:431,503:631],
      moulding=pier[332:708,563:586],
      stone=bay[101:132,123:395],
      soffit=patch(close,[(1649,1029),(1703,1046),(1703,1129),(1649,1106)],72,91),
      shelf=patch(close,[(1518,1091),(1594,1115),(1594,1138),(1518,1110)],97,25),
      ferrata=patch(close,[(1805,1116),(1917,1154),(1917,1276),(1805,1230)],132,139),
      jamb=patch(close,[(1715,1056),(1735,1062),(1735,1161),(1715,1154)],27,119),
      railing=patch(close,[(1541,929),(1686,960),(1684,990),(1541,956)],150,31),
      support=patch(close,[(1614,955),(1692,972),(1690,1004),(1620,988)],80,36),
      face=patch(south,[(528,2),(827,18),(827,541),(528,564)],237,413),
      daylight=patch(south,[(584,229),(711,235),(711,511),(584,516)],112,232),
      small=patch(south,[(619,837),(692,831),(692,1062),(619,1065)],69,176))

def save():
    tiles=studio()
    sheet=np.zeros((2560,2048,3),'u1')
    spots={}
    x=y=6
    width=2024
    height=0
    for key,img in sorted(tiles.items(),key=lambda p:-p[1].shape[0]):
        h,w=img.shape[:2]
        if x+w>width:
            x=6;y+=height+12;height=0
        assert y+h+6<=sheet.shape[0]
        sheet[y-6:y+h+6,x-6:x+w+6]=cv2.copyMakeBorder(img,6,6,6,6,cv2.BORDER_REPLICATE)
        spots[key]=[x,y,w,h]
        x+=w+12
        height=max(h,height)
    sheet=sheet[:(y+height+13)//8*8,:width]
    doc={'width':sheet.shape[1],'height':sheet.shape[0],'spots':spots}
    (OUT/'panels.json').write_text(json.dumps(doc,separators=(',',':'))+'\n')
    for key,img,q in [('panels',sheet,94),('clay',old_clay(),96)]:
        assert cv2.imwrite(str(OUT/f'{key}.webp'),img,[cv2.IMWRITE_WEBP_QUALITY,q])
    cv2.imwrite(str(FRONT/'photo.jpg'),sheet,[1,96])
    print(doc['width'],doc['height'],len(spots))

if __name__=='__main__':save()
