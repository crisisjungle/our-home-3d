"""Photographic details for the interior of Prague's cathedral.

Run from the scratch directory. Original images remain outside the worktree.
Individual crops keep their source keys and license. Never make a mixed
atlas from images licensed under different conditions.
"""
from pathlib import Path
from functools import lru_cache
import argparse
import json
import subprocess
import cv2
import numpy as np

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
WEB=ROOT/'web/europe/prague'
SOURCE=json.loads((HERE/'vitus_media.json').read_text())
INDEX={}
COLOR={}
# Extract only the actual carved profiles. Back walls and the sky visible
# through the cusps must not turn into a photographic rectangle.
SILHOUETTES={
    'altar':(230,[[(0,309),(0,202),(14,166),(31,184),(40,134),(46,55),(52,137),(60,164),
      (70,111),(76,166),(82,172),(89,8),(97,0),(117,0),(125,96),(137,167),(146,119),
      (154,159),(159,119),(163,57),(169,110),(177,156),(191,107),(201,173),(214,141),(220,201),(229,236),(230,309)]]),
    'altarSouth':(171,[[(0,310),(0,218),(11,148),(20,206),(24,97),(31,166),(43,142),(50,190),
      (61,87),(70,159),(77,52),(82,0),(94,0),(101,50),(114,154),(129,144),(135,91),(142,143),
      (148,173),(151,136),(163,201),(170,242),(170,310)]]),
    'organ':(410,[[(15,260),(17,193),(31,169),(38,121),(54,89),(61,115),(75,78),(83,72),
      (102,11),(122,40),(137,106),(149,147),(159,181),(164,190),(173,183),(182,215),
      (182,240),(211,240),(222,192),(234,184),(244,224),(257,199),(256,165),(271,101),
      (281,71),(294,22),(316,0),(332,68),(349,70),(358,137),(373,126),(384,235),(389,261)]])
}


@lru_cache(maxsize=4)
def photo(key):
    item=SOURCE[key]
    path=Path(item['file'])
    if not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        tmp=path.with_suffix('.part')
        subprocess.run(['curl','-fsSL','--max-time','480','-o',str(tmp),item['url']],check=True)
        tmp.replace(path)
    image=cv2.imread(str(path))
    if image is None or image.shape[1::-1]!=tuple(item['size']):
        raise ValueError(f'Confirm {key} before applying the measured image controls')
    return image


def add(name,key,a,kind='image',scale=1.,quality=93):
    assert name not in INDEX
    a=np.clip(a.astype('f4')*scale,0,255).astype('u1')
    assert a.shape[0]>10 and a.shape[1]>10 and a.any()
    if name in SILHOUETTES:
        mask=np.zeros(a.shape[:2],np.uint8)
        width,paths=SILHOUETTES[name]
        for path in paths:
            edge=np.rint(np.asarray(path)*a.shape[1]/width).astype('i4')
            cv2.fillPoly(mask,[edge],255,lineType=cv2.LINE_AA)
        a=cv2.cvtColor(a,cv2.COLOR_BGR2BGRA)
        a[:,:,3]=mask
    file=name+'.webp'
    if not cv2.imwrite(str(OUTPUT/file),a,[cv2.IMWRITE_WEBP_QUALITY,quality]):
        raise OSError(file)
    INDEX[name]=dict(source=key,kind=kind,size=a.shape[1::-1])
    COLOR[name]=a


def rect(key,coords,ref=0,size=None):
    """Four corners in preview pixels, clockwise from top left."""
    a=photo(key)
    x=np.asarray(coords,dtype='f4')*(a.shape[1]/ref if ref else 1.)
    if x.shape==(4,):
        u,v,w,h=x
        x=np.array([[u,v],[w,v],[w,h],[u,h]],'f4')
    if not size:
        size=(round(np.linalg.norm(x[1]-x[0])),round(np.linalg.norm(x[3]-x[0])))
    w,h=size
    dst=np.array([[0,0],[w-1,0],[w-1,h-1],[0,h-1]],'f4')
    return cv2.warpPerspective(a,cv2.getPerspectiveTransform(x,dst),size,flags=cv2.INTER_CUBIC)


def paving():
    # First visible black square and the centre of the silver cenotaph
    # determine the repeat of the 3:1 staggered stones. Each slot in the
    # output is sampled from the same slot in the actual inlaid pattern.
    # The public image has a very shallow angle, avoid stretching one
    # common tile over the whole nave.
    H=np.array([[33.9196329,49.061698,503.006143],
                [30.8120274,-13.2547805,1459.86995],
                [.0290805949,-.00949962365,1.]])
    n=60
    v,u=np.mgrid[0:n,0:n].astype('f4')/n
    tiles=[[] for _ in range(10)]
    for j in range(-1,5):
        for i in range(17):
            if j==4 and i>7 or j==3 and i>12:continue
            q=np.stack([u*.928+.036+i,v*.928+.036+j,np.ones_like(v)],axis=-1)@H.T
            patch=cv2.remap(photo('u5'),(q[:,:,:2]/q[:,:,2:]).astype('f4'),None,cv2.INTER_CUBIC)
            tiles[(i-3*j)%10].append(patch)
    rows=[]
    # Keep natural stone joints and local brightness variation while
    # removing the cast shadow of the pew on the sampled left edge.
    rng=np.random.default_rng(1909)
    for j in range(20):
        row=[]
        for i in range(20):
            index=(i-3*j)%10
            options=tiles[index]
            a=options[rng.integers(len(options))]
            b=np.rot90(a,rng.integers(4)).astype('f4')
            b*=1.39
            b[0,:,:]*=.87
            b[:,0,:]*=.87
            row.append(b)
        rows.append(np.concatenate(row,axis=1))
    add('tiles','u5',np.concatenate(rows),'floor',quality=96)

    # Two by two stone flags at the foot of the choir. Recover both
    # vanishing points from the original photograph before tiling.
    q=np.array([[144,40],[527,56],[537,119],[83,95]])/3+[580,990]
    a=rect('c1_5',q,size=(168,168))
    add('choirFloor','c1_5',a,'floor',.74,97)
    # The coloured marble in the Wenceslas chapel is a separate pavement.
    # Four whole slabs in the foreground, photograph taken through the door.
    q=np.array([[135,166],[517,125],[677,289],[265,359]])*[555/743,342/460]+[220,938]
    a=rect('c8_33',q,size=(339,339))
    add('chapelFloor','c8_33',a,'floor',1.04,97)


def stone():
    # Undistort the courses on the actual north facing aisle wall.
    a=rect('g3_6',[[5,420],[112,473],[112,639],[5,610]],size=(194,316))
    tone=cv2.GaussianBlur(a.astype('f4'),(0,0),16)
    ashlar=a.astype('f4')/np.maximum(12,tone)
    ashlar*=np.array([144.,153.,164.])
    ashlar=np.clip(ashlar.mean(axis=2,keepdims=True)/154,.78,1.24)*np.array([145,155,170])
    a=np.concatenate([ashlar,ashlar[:,::-1]],axis=1)
    add('ashlar','g3_6',np.concatenate([a,a[::-1]],axis=0),'stone',quality=98)

    # Stone rings of the wall shafts. Correct the cylindrical shading
    # already present in the photograph before lighting the 3-D column.
    a=rect('u5',[[194,300],[220,305],[186,1068],[133,1062]],size=(56,824))
    raw=a.astype('f4')
    filtered=cv2.GaussianBlur(raw,(0,0),3.9,sigmaY=42)
    raw=(1.23*raw/np.maximum(filtered,24.)-.225)*[155,161,172]
    q=np.concatenate([raw,raw[:,::-1]],axis=1)
    add('column','u5',np.concatenate([q,q[::-1]],axis=0),'stone',quality=98)

    # Choir vault plaster, without the transverse cables or bosses.
    a=rect('u32',[[1038,46],[1080,46],[1071,116],[1015,113]],size=(108,79))
    tone=cv2.GaussianBlur(a.astype('f4'),(0,0),7.)
    a=a.astype('f4')/np.maximum(tone,15.)*[169,184,197]
    a=np.concatenate([a,a[:,::-1]],axis=1)
    add('lime','u32',np.concatenate([a,a[::-1]],axis=0),'stone',quality=97)

    # Warm oak panels of the westernmost pew and the marble foundation
    # of the cenotaph of Saints Adalbert, Radim and Radla.
    add('capital','u5',rect('u5',[[124,111],[310,136],[308,188],[145,166]],size=(205,57)),scale=1.33)
    a=rect('u5',[1510,1220,1567,1361])
    a=np.concatenate([a,a[:,::-1]],axis=1)
    add('oak','u5',np.concatenate([a,a[::-1]]),'stone',2.04)
    add('pew','u5',rect('u5',[[1485,1186],[2076,1181],[2087,1412],[1489,1417]]),scale=1.62)
    add('inscription','u5',rect('u5',[858,1250,1083,1372]),scale=1.49)


def glass():
    # Lancets measured in the Commons previews, to avoid introducing
    # any new iconography. Keep the lead cames and stone tracery.
    cuts=[
        ('beatitudes','g0_3',[5,29,194,373],1.27),
        ('judgment','g1_3',[[37,86],[160,86],[161,264],[38,264]],1.11),
        ('pentecost','g2_3',[9,18,192,456],1.31),
        ('andrew','g4_5',[14,19,185,313],1.26),
        ('sepulchre','g8_1',[10,37,189,409],1.64),
        ('schwarz','g10_2',[33,66,169,313],1.22),
        ('thun','g11_3',[12,21,189,386],1.32),
        ('roseSpandrel','g3_7',[57,193,140,296],1.1),
    ]
    for name,k,patch,factor in cuts:
        add(name,k,rect(k,patch,200),'glass',factor,96)
    add('mucha','u12',rect('u12',[[61,53],[227,53],[269,402],[15,402]],280,(1110,1740)),'glass',1.25,97)

    # The axial window and the two adjacent windows share a single,
    # independently photographed 3-D reference. No mirrored saints.
    bands=[
        (0,[[369,136],[394,147],[393,253],[363,249]]),
        (1,[[402,142],[435,142],[435,251],[402,251]]),
        (2,[[444,147],[469,136],[475,249],[444,253]]),
    ]
    for i,xy in bands:
        coords=np.array(xy)-[282,0]
        add(f'east{i}','u7',rect('u7',coords,280,(202,646)),'glass',1.33,97)
    for i,coords in enumerate([
        [[414,382],[486,404],[482,561],[408,539]],
        [[514,385],[595,385],[595,562],[514,562]],
        [[622,406],[694,378],[700,538],[627,562]],
    ]):
        # Clerestory subsidiary windows above the balustrade.
        low=np.array([coords[3],coords[2],coords[2],coords[3]],'f4')
        low[:2]+=np.array([0.,20.])
        low[2:]+=np.array([0.,101.])
        add(f'low{i}','u32',rect('u32',low,1100,(162,155)),'glass',1.17)
    add('clerestory','c1_3',rect('c1_3',[[101,69],[150,120],[146,206],[88,177]],330,(202,499)),'glass',1.04)
    add('lowerPane','c1_3',rect('c1_3',[[92,184],[142,218],[141,246],[91,211]],330,(152,116)),'glass')
    add('naveGlass','c1_10',rect('c1_10',[[229,111],[279,73],[296,174],[214,234]],540,(168,364)),'glass',1.25)
    add('galleryNorth','c1_10',rect('c1_10',[[183,250],[312,177],[320,198],[176,302]],540,(428,103)),scale=1.09)
    add('crests','c1_10',rect('c1_10',[[165,335],[323,233],[328,260],[161,367]],540,(380,81)),scale=.95)
    add('baptist','g6_5',rect('g6_5',[1,3,499,260]),'glass',1.12)
    add('relics','g7_1',rect('g7_1',[[38,103],[257,134],[243,512],[39,560]]))
    add('sigismund','g5_5',rect('g5_5',[4,4,242,311]))


def decor():
    add('gallery','u32',rect('u32',[499,667,612,695],1100),scale=1.52)
    add('textNorth','u32',rect('u32',[[400,699],[486,710],[484,760],[398,747]],1100),scale=1.25)
    add('textSouth','u32',rect('u32',[[623,710],[709,694],[710,751],[626,765]],1100),scale=1.29)
    add('crest','c4_7',rect('c4_7',[[95,50],[444,13],[451,90],[96,159]]))
    add('organRose','c2_5',rect('c2_5',[95,115,181,229],280),'glass',.94)
    add('organ','c2_5',rect('c2_5',[4,52,277,228],280),scale=1.08)
    add('organPipes','c2_5',rect('c2_5',[13,281,268,374],280),scale=1.22)
    add('organBalcony','c2_5',rect('c2_5',[4,351,275,375],280),scale=1.3)
    add('mausoleum','c5_12',rect('c5_12',[28,32,466,382]))
    add('mausoleumRail','c5_13',rect('c5_13',[200,403,768,516]),scale=1.53)

    add('altar','c1_4',rect('c1_4',[[135,279],[237,279],[235,413],[137,413]],330,(312,412)),scale=1.31)
    add('altarSouth','c1_5',rect('c1_5',[[126,137],[206,155],[206,285],[127,279]],330,(226,412)),scale=1.13)
    add('sideGlass','c10_18',rect('c10_18',[[49,2],[148,2],[180,288],[55,288]],210,(299,694)),'glass',1.19)
    add('wenceslasTomb','c8_24',rect('c8_24',[[26,130],[118,162],[118,235],[25,169]],210,(319,146)))
    add('wenceslasFront','c8_24',rect('c8_24',[[122,156],[175,135],[175,193],[121,234]],210,(147,135)))
    add('triptych','c0_9',rect('c0_9',[9,116,234,260],240))
    add('kingJohn','c3_18',rect('c3_18',[13,12,188,194],240))
    add('adalbertFace','u5',rect('u5',[896,1040,1151,1212]),scale=1.31)
    add('adalbert','c7_1',rect('c7_1',[225,177,551,374]),scale=1.12)
    add('silver','c6_13',rect('c6_13',[34,15,173,210],280),scale=1.1)
    add('silverLeft','c6_14',rect('c6_14',[78,22,222,191],280),scale=1.1)
    add('silverRight','c6_15',rect('c6_15',[80,27,227,248],280),scale=1.1)
    # The historic outline and paintings are drawn from the actual room.
    add('passion','w13',rect('w13',[[8,36],[491,23],[499,238],[3,252]]),scale=1.23)
    add('crucifix','w85',rect('w85',[17,65,486,359]),scale=1.13)
    add('resurrection','w86',rect('w86',[109,19,383,360]),scale=1.26)
    add('legends','w17',rect('w17',[[63,21],[166,30],[254,283],[42,241]],280,(620,869)),scale=1.45)
    add('wenceslas','w22',rect('w22',[[81,12],[178,10],[185,360],[77,357]],280,(202,594)),scale=1.23)
    add('wenceslasSouth','w18',rect('w18',[[235,102],[279,66],[279,274],[235,284]],280,(234,658)))
    add('chapelWindow','w18',rect('w18',[[197,168],[220,152],[221,292],[195,298]],280,(106,445)),'glass',1.04)


    # Wenceslas Chapel. Right wall and paired vistas into the eastern
    # painting cycle. Separate the photographed altar from the wall.
    add('wenceslasDoor','c8_63',rect('c8_63',[[92,98],[464,101],[460,635],[87,641]],500,(577,854)))
    add('eastPassion','c8_64',rect('c8_64',[[151,204],[342,205],[357,295],[131,295]],500,(1320,624)),scale=1.07)
    add('eastCycle','c8_65',rect('c8_65',[[185,46],[307,46],[394,310],[110,310]],500,(1068,1706)),scale=1.08)
    add('eastSaint','c8_65',rect('c8_65',[[232,201],[272,201],[277,306],[227,306]],500,(354,823)),scale=1.07)
    add('eastLeft','c8_35',rect('c8_35',[[106,25],[192,59],[166,280],[88,267]],550,(191,477)),scale=1.37)
    add('northLegend','c8_38',rect('c8_38',[[115,8],[263,27],[268,336],[104,289]],430,(410,843)))
    add('northStone','c8_33',rect('c8_33',[[114,306],[210,307],[205,384],[110,385]],460,(289,177)),scale=1.31)
    add('southStone','c8_37',rect('c8_37',[[183,287],[293,257],[306,371],[184,352]],355,(370,244)),scale=1.14)
    add('chapelAltar','c8_59',rect('c8_59',[[227,251],[301,252],[301,285],[224,285]]),scale=1.51)
    add('chapelPanel','c8_57',rect('c8_57',[[311,129],[334,144],[337,189],[313,191]],430,(90,152)),scale=1.13)

    # Bronze and carved details on the crossing piers. The exact
    # facing of each figure is resolved in the nave reference (u5).
    for i,(key,box,factor) in enumerate([
        ('u5',[783,728,823,840],1.34),
        ('sc34',[207,463,316,651],.75),
        ('sc34',[433,450,531,660],.73),
        ('u5',[1358,716,1398,843],1.53),
        ('sc18',[43,65,199,284],1.54),
        ('sc18',[228,149,304,351],1.64),
    ]):
        add('saint'+str(i),key,rect(key,box,960 if key=='sc34' else 607 if key=='sc18' else 0),scale=factor,quality=98)
    add('bracket','sc34',rect('sc34',[205,655,302,741],960,(211,196)),scale=1.32)

    # The principal pulpit and its guard rail, from two faces of the woodwork.
    add('pulpitSide','pu15',rect('pu15',[[119,294],[312,417],[312,536],[118,399]],385,(526,266)),scale=1.61)
    add('pulpitFace','pu7',rect('pu7',[[161,247],[231,257],[230,346],[158,341]],385,(221,262)),scale=1.59)
    add('pulpitBack','pu15',rect('pu15',[41,295,112,404],385),scale=1.56)
    add('pulpitFrieze','pu15',rect('pu15',[57,132,118,202],385),scale=1.57)
    add('pulpitCrown','pu15',rect('pu15',[32,32,155,240],385),scale=1.21)
    add('halo','sc18',rect('sc18',[119,32,164,64],607),scale=1.84)
    add('console','sc18',rect('sc18',[92,291,184,384],607),scale=1.53)
    add('pulpitBase','pu7',rect('pu7',[181,343,215,379],385),scale=1.49)


def finish():
    names=list(INDEX)
    script="details_art" if "clockWall" in names else "vitus_art"
    lines=[f"// Generated by scripts/europe/prague/{script}.py."]
    for name in names:
        lines.append(f"import {name} from './{name}.webp'")
    lines.append('export const art = {')
    for k,item in INDEX.items():
        w,h=item['size']
        lines.append(f"  {k}: [{k}, '{item['kind']}', {w}, {h}],")
    lines.append('}')
    (OUTPUT/'index.js').write_text('\n'.join(lines)+'\n')
    print(len(INDEX), 'images,',sum((OUTPUT/(k+'.webp')).stat().st_size for k in names),'bytes')
    print('Unused',sorted(SOURCE.keys()-{item['source'] for item in INDEX.values()}))
    print('Additional files',sorted(p.name for p in OUTPUT.glob('*.webp') if p.stem not in INDEX))


if __name__=='__main__':
    if Path.cwd().is_relative_to(ROOT):
        raise SystemExit('Change to the scratch directory before preparing any assets')
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=WEB/'vitus/data')
    args=parser.parse_args()
    OUTPUT=args.output
    OUTPUT.mkdir(parents=True,exist_ok=True)
    stone()
    paving()
    glass()
    decor()
    finish()
