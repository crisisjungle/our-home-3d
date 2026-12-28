"""Surfaces facing the third courtyard at Staré proboštství, IPR 71271.

Use the municipal patch from vitus_provost_ipr.py before running this file.
The mesh and the summer photo agree in colour ranges but their view axes
differ. Use the 3D patch for the location of tile seams and stacks.
"""
import argparse
from pathlib import Path
import cv2
import numpy as np
from vitus_west_art import emit,fetch_and_verify,photo,HERE,VITUS,json

BASE=Path('vri')
MEDIA=json.loads((HERE/'vitus_provost_media.json').read_text())
IPR={'author':'data base © IPR Praha','license':'CC BY 4.0',
     'source':'https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e'}


def hip_detail(source):
    # The east hip is the closest plane in the tower view M72. Cross-
    # project that face in world metres. Don't project a chimney shadow
    # or a chimney itself onto the adjoining roof.
    from vitus_provost_match import solve,project
    original=photo(MEDIA,'m72')
    camera=solve('m72',False)[0]
    out=cv2.resize(source,None,fx=2,fy=2,interpolation=cv2.INTER_LANCZOS4)
    grid=np.array([[490,116,85.74],[442,339,92.99],[669,443,85.74]],'f8')
    p=np.column_stack([grid[:,:2],np.ones(3)])
    v,u=np.mgrid[116:444:.5,442:670:.5]
    a,b,c=np.linalg.solve(p,grid[:,2])
    h=a*u+b*v+c
    xy=np.stack((-838+.05*u,h,-453+.05*v),axis=-1)
    pixels=project(camera,(1920,1277),xy)
    front=cv2.remap(original,np.float32(pixels),None,cv2.INTER_LANCZOS4)
    mask=np.zeros(h.shape,'u1')
    cv2.fillPoly(mask,[np.int32((p[:,:2]-[442,116])*2)],1)
    # Self-occluded station of the east chimney and flue.
    cv2.ellipse(mask,(88,450),(36,64),27,0,360,0,-1)
    margin=cv2.distanceTransform(mask,cv2.DIST_L2,3)
    strength=np.clip((margin-8.)/11.,0.,1.)[...,None]
    # Avoid copying the strong late afternoon shadow colour wholesale.
    sl=out[48:704,756:1212]
    low=cv2.GaussianBlur(np.float32(front),(0,0),5.4)
    base=cv2.GaussianBlur(np.float32(sl),(0,0),5.4)
    adjusted=(np.float32(front)-low)*.88+.36*base+.64*low
    sl[:]=np.clip((1.-strength)*sl+strength*adjusted,0,255)
    return out


def roofing():
    h=np.load(BASE/'provTopY.npy')
    source=cv2.imread(str(BASE/'provTop.png'))
    if h.shape!=(720,776) or source.shape!=(720,776,3):
        raise ValueError('Unexpected municipal raster dimensions')
    # Avoid projecting a strip of stone paving at the gutter where the
    # summer orthophoto is displaced by about 2.8 m. The four light chimney
    # caps and clay-colour dormers sit inside their own chart below.
    footprint=np.array([[83,165],[272,615],[669,443],[490,116],[263,211],[220,107]],'i4')
    mask=np.zeros_like(h,dtype='uint8')
    cv2.fillPoly(mask,[footprint],255)
    b,g,r=cv2.split(source.astype('f4'))
    ok=(h>85.3)&(h<94.65)&(mask>0)
    ok&=(r>1.012*b)
    ok=cv2.morphologyEx(ok.astype('u1'),cv2.MORPH_CLOSE,np.ones((5,5),'u1'))>0
    _,nearest=cv2.distanceTransformWithLabels((~ok).astype('u1'),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL)
    corrected=source[ok][nearest-1].astype('f4')
    # Restore contrast lost when the captured tiles span one to two
    # texels each. Only a slight shadow compression on the shaded west hip.
    low=cv2.GaussianBlur(corrected,(0,0),2.13)
    lift=1.+.18*np.clip((96.-low.mean(axis=-1))/58.,0.,1.)
    out=np.clip((corrected+.64*(corrected-low))*lift[...,None],0,255)
    return hip_detail(np.uint8(out[92:636,64:688]))


def plate(key,corners,size):
    # Corners on a 1200 px wide copy. Resample the original only once.
    src=photo(MEDIA,key)
    rect=np.float32([[0.,0.],[size[0],0.],size,[0.,size[1]]])
    h=cv2.getPerspectiveTransform(rect,np.float32(corners)*(src.shape[1]/1200.))
    return cv2.warpPerspective(src,h,size,flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)


def west_face():
    img=plate('m11',[[112,626],[1084,614],[1106,1119],[104,1129]],(2440,1224))
    # Work with bare adjacent stone around the steps. The stair fan,
    # handrail, corner figure and human visitors must not be baked in.
    vents=[(a,b,img[1007:1086,a:b].copy())for a,b in [(1495,1623),(2079,2203)]]
    img[1028:,:]=np.tile(img[1028:,42:166],(1,20,1))[:,:2440]
    for u in (1560,2130):
        tile=img[997:1028,u-82:u+82]
        img[1028:1062,u-82:u+82]=np.repeat(tile[-5:-4],34,axis=0)
    # Restore both grated vents from the unobstructed part of M11.
    for a,b,vent in vents:img[1007:1086,a:b]=vent
    img[322:752,2350:]=img[322:752,5:95][:,::-1]
    img[964:1028,695:1041]=img[964:1028,122:468]
    # The corner of the original has a sliver of sky beyond the gutter.
    img[:149,-39:]=img[:149,:39][:,::-1]
    return img


def south_face():
    img=plate('m0',[[627,283],[1113,366],[1153,731],[640,760]],(2163,1224))
    # Q52 was taken from the other side of the obelisk. The two views
    # have 12 unoccluded shared points across three storeys. Register the
    # fourth bay and the right edge of the fifth with these controls.
    corner=np.float32([[719,95],[1150,97],[1878,104],[719,397],[1150,401],[1878,409],
                       [719,635],[1150,637],[1878,644],[719,904],[1150,905],[1878,911]])
    xy=np.float32([[302,114],[441,127],[667,144],[278,217],[428,225],[659,240],
                   [264,304],[416,311],[651,319],[242,408],[398,411],[647,419]])
    h=cv2.findHomography(corner,xy,method=0)[0]
    delta=cv2.perspectiveTransform(corner[None],h)[0]-xy
    print('Q52 tie points',len(xy),'rms',np.round(np.mean(np.sum(delta**2,axis=1))**.5,2))
    patch=cv2.warpPerspective(photo(MEDIA,'q52')[840:1440,:925],h,(2163,1224),
                              flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP)
    # Match the sunlit and overcast states on the unobstructed overlap.
    for i in range(3):
        lut=lambda im:np.percentile(im[:,532:1255,i],[.3,5,25,50,75,95,99.7])
        x=lut(patch)
        y=lut(img)
        patch[:,:,i]=np.interp(patch[:,:,i],x,y)
    u=np.arange(2163)[None,:,None]
    mix=np.clip((u-1218.)/65.,0.,1.)*np.clip((1853.-u)/33.,0.,1.)
    img=np.uint8(img*(1.-mix)+patch*mix)
    img[1015:,195:409]=img[1015:,416:630]
    img[390:745,:99]=img[390:745,99:198][:,::-1]
    img[300:390,:85]=img[300:390,107:192]
    img[740:790,:86]=img[740:790,92:178]
    img[:,:17]=img[:,17:34]
    img[:,-47:]=img[:,-94:-47][:,::-1]
    # Avoid doubling the short tiled buttress in the south-east corner.
    # The return at the right of the last window has exposed pale stone.
    img[620:,2025:]=np.tile(img[620:,1981:2025],(1,4,1))[:,:138]
    img[620:740,2098:]=img[620:740,1977:1990].repeat(5,axis=1)
    return img


def stair_stone():
    # M56. Dark seams below the nosings, in original pixels. Rows run
    # bottom to top. A monotone spline keeps each seam on its own riser.
    from scipy.interpolate import PchipInterpolator
    from vitus_provost_match import fit_front,step_arc,project,STEP_XY
    marks=[
        [397,1148,477,1169,637,1197,797,1219,1037,1238,1277,1249,1437,1252,1677,1250,1917,1232],
        [397,1087,477,1111,637,1140,797,1158,1037,1176,1277,1188,1437,1190,1677,1185,1917,1167],
        [477,1058,637,1088,797,1107,1037,1124,1277,1131,1437,1134,1677,1131,1917,1110],
        [557,1029,637,1041,797,1057,1037,1072,1277,1079,1437,1083,1677,1075,1917,1059],
        [637,998,797,1013,1037,1027,1277,1032,1437,1033,1677,1028,1917,1012],
        [637,961,797,976,1037,987,1277,991,1437,992,1677,987,1917,965],
        [717,935,797,941,1037,950,1277,953,1437,953,1677,948,1757,944],
        [797,908,1037,916,1277,918,1437,918,1677,913,1757,909],
        [797,877,1037,883,1277,885,1437,885,1677,880],
        [877,851,1037,852,1277,854,1437,854,1517,853],
        [957,824,1037,825,1277,825,1437,825,1517,825],
        [1117,798,1197,797,1277,797,1437,798],
    ]
    raw=photo(MEDIA,'m56')
    camera,_=fit_front()
    output=[]
    angular=np.linspace(-1.,1.,1536)
    v=np.linspace(0.,1.,26)[:,None]
    for i,r in enumerate(marks):
        # Per-course registration. Where the right portion lies outside
        # the frame reuse the left arc of the same tread, not a different
        # course. The upper pads are directly visible in their entirety.
        u,h=np.vstack((STEP_XY[i]+[0.,6.],np.array(r).reshape(-1,2))).T
        px=project(camera,(1920,1282),step_arc(i,angular))[:,0]
        px+=u[0]-px[0]
        px=np.where(px>u[-1],2*u[-1]-px,px)
        x=np.maximum(px,u[0]+9)
        y=PchipInterpolator(u,h)(x)
        depth=np.clip(16.3+.56*(11-i)+3.4*np.cos(angular*1.42),15,26)
        def sample(start,stop):
            plane=np.float32(np.stack((np.broadcast_to(x,(len(v),len(x))),
                                      (1.-v)*start+v*stop),axis=-1))
            a=cv2.remap(raw,plane,None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
            return np.pad(a,((3,3),(0,0),(0,0)),mode='edge')
        output.append(sample(y+1.,y+.62*depth))
        previous=27-(.27*i)+.245*max(0,10-i)**2
        visible=np.maximum(1.6,previous-depth*.82-10.)
        output.append(sample(y-.43*depth,y-.43*depth-visible))
    return np.vstack(output)


def crest():
    # SIFT matches between the two photographs of the entrance are
    # restricted to the raised armorial and its surrounding pediment.
    # Stored homography maps the M16 doorway crop to M19, in full pixels.
    h=np.array([[2.89596895,-.317576221,362.199052],[-.058689595,2.56677705,113.283578],
                [-.0000581156745,-.000267923092,1.]])
    source=photo(MEDIA,'m19')
    return cv2.warpPerspective(source,h@np.diag([1/3,1/3,1]),(1200,801),
                               flags=cv2.WARP_INVERSE_MAP|cv2.INTER_LANCZOS4)


def east_face():
    # M72 from the southern tower. On this nearly vertical wall the
    # projected error in the uncorrected upper view reaches a storey.
    # Tie the widths and floors of the two bays to the IPR elevations.
    from vitus_provost_match import C,D,solve,project
    q=solve('m72',False)[0]
    axis=(D-C)/np.linalg.norm(D-C)
    photo72=photo(MEDIA,'m72')
    elev=cv2.imread(str(BASE/'provE.png'))
    y,x=np.mgrid[120.:443.:.5,0.:466.:.5]
    def corr(t,left,right):
        return np.interp(t,left,right)
    u=.02*corr(x,[0,28,58,99,176,211,227,251,288,370,384,408,466],
                   [78,104,132,219,349,425,447,509,569,735,758,814,892])
    h=85.12-.02*corr(y,[120,167,198,239,269,338,365,373,444],
                        [0,44,87,155,239,353,406,410,536])
    h-=np.clip((x-281)/98.,0.,1.)*.28
    p=np.dstack([C[0]+u*axis[0],h,C[1]+u*axis[1]])
    xy=project(q,(1920,1277),p)
    east=cv2.remap(photo72,np.float32(xy),None,cv2.INTER_LANCZOS4)
    # Two strips of shadow and the upper windows are obscured by eaves.
    # Retain municipal evidence for the attic and the exposed lower bay.
    retained=cv2.remap(elev,np.float32(np.dstack([x,y])),None,cv2.INTER_CUBIC)
    east=np.clip(np.float32(east)*1.17+9.,0,255)
    # Projected tiled volume is rebuilt in geometry. Cover only the
    # occlusion by using the adjacent unpainted plaster at the same level.
    patch=east[371:471,202:274]
    back=cv2.resize(patch,(221,576),interpolation=cv2.INTER_CUBIC)
    east[70:,548:769]=back
    blend=np.clip((y-154.)/40.,0,1)
    blend*=np.clip((370-y)/4.,0.,1.)+((x<67)&(y>=370))
    blend=np.clip(blend,0.,1.)[...,None]
    east=blend*east+(1.-blend)*np.float32(retained)*1.056
    east[:84,:43]=east[:84,85:128][:,::-1]
    east[491:,127:]=cv2.resize(patch,(805,155))
    east[491:,:128]=np.tile(east[491:,54:84],(1,5,1))[:,:128]
    east[:,909:]=east[:,881:904][:,::-1]
    return np.uint8(np.clip(east,0,255))


def build(fetch):
    fetch_and_verify(MEDIA,fetch)
    records={'ipr':IPR,**MEDIA}
    out=[
        ('provRoof','ipr','image','Clay tiles on the hipped roof, remapped from the Prague 2023 mesh',roofing(),95),
        ('provWest','m11','image','West wall, seven bays, two blind windows and stone basement',west_face(),91),
        ('provSouth','m0','image','South wall and plaque, fourth bay registered from Q52 listed below',south_face(),90),
        ('provEast','m72','image','Masonry remnants, blind pier and two tiers facing the archaeological enclosure',
         east_face(),91),
        ('leanTo','m72','image','Three-slope roof projecting above the archaeological enclosure',
         photo(MEDIA,'m72')[787:912,744:884],96),
        ('portal','m16','image','Portal, broken pediment, cherubs, crest and Latin dedication',photo(MEDIA,'m16')[604:1233,815:1300],94),
        ('treadStone','m56','image','Twelve treads and their risers, separated by the individual nosing lines',
         stair_stone(),91),
        ('arms','m19','image','Entrance mitre, cherubs, arms and Latin dedication',crest(),93),
        ('bracket','m0','image','Niche, upper point and lower ornament of the corner statue',
         photo(MEDIA,'m0')[646:905,969:1063],97),
        ('buttress','y31','image','Stonework, tiled cap, two faces and rendered base of the short south buttress',
         photo(MEDIA,'y31')[186:520,786:884],94),
        ('wenceslas','m66','image','St Wenceslas on the south-west corner, detail of the figure and niche',
         photo(MEDIA,'m66'),92),
    ]
    emit('provost',records,out,'Pražský hrad · Staré proboštství, III. nádvoří\nRectified, cropped and tonally adjusted from the listed sources. Individual licences retained.')
    record=MEDIA['q52']
    with (VITUS/'provost/CREDITS.txt').open('a')as f:
        f.write('\nprovRoof.webp · east hip registered to the tower view M72, CC BY 2.0. '
                'See provEast.webp above for attribution and source.\n')
        f.write('\nprovEast.webp · upper and lower bays from IPR 2023, CC BY 4.0\n'+IPR['source']+'\n')
        f.write('\nprovSouth.webp · fourth bay behind the obelisk\n'+record['author']+' · CC BY 3.0\n'+
                record['source']+'\nhttps://creativecommons.org/licenses/by/3.0/\n')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--fetch',action='store_true')
    build(p.parse_args().fetch)
