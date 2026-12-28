"""Photographic components. Controls in source pixels, with EXIF upright."""
import json
import numpy as np
import cv2
from PIL import Image
from inputs import OUT,Photos,pack
from surfaces import tone,quadrangle

def build(output=OUT):
    photos=Photos()
    sheets={'wood':[],'high':[],'lime':[]}
    controls={}
    def put(tag,k,width,rect,w,h,gain=1.,rgb=(1,1,1),gray=None,retain=.74):
        sheet=sheets[section]
        key=f'in{k}L'
        p=photos.patch(key,width,quadrangle(rect),w,h)
        if gray is None:
            p=np.clip(p.astype('f')*gain*np.array(rgb),1,253).astype('uint8')
        else:p=tone(p,gray,gain,retain)
        sheet.append((tag,p,(0,0,1,1)))
        controls[tag]=[section,list(rect) if np.ndim(rect)==1 else [0,0,w,h]]
    section='high'
    # Ondraness's central panel, painted half-dome and marbled shafts.
    put('reredos',13,800,(130,186,668,1168),1108,2020,1.115,(.99,1.026,1.044))
    put('fresco',13,800,(108,68,694,317),1227,536,1.159,(.98,1.03,1.078))
    put('marble',13,800,[(56,457),(91,459),(79,771),(44,767)],83,602,1.087,(1.,1.024,1.019))
    put('roseCap',13,800,(35,327,129,419),185,179)
    put('ignatius',19,840,(242,177,597,1021),633,1504,.922,(.956,1.026,1.136))
    put('francis',29,800,(164,79,609,1070),724,1610,.929,(.962,1.023,1.113))
    put('northShrine',46,840,(212,1,574,538),667,991,1.113)
    put('southShrine',5,840,(625,540,770,774),311,505,1.259)
    # From the south aisle the leaf moulding, arch and right barley
    # sugar column of this shrine are visible, as well as the next step.
    put('southPainting',26,927,(176,656,247,798),156,318,1.003,(.984,1.018,1.079))
    put('alabaster',26,927,[(182,812),(308,814),(307,851),(182,849)],274,79,1.06)
    put('goldSaint',5,1850,(1309,1515,1399,1696),103,211,1.278)
    put('giltRail',5,1850,[(1053,1751),(1124,1743),(1128,1790),(1054,1799)],
        136,81,1.477)
    put('bishopSeat',5,1850,(622,1671,742,1799),172,182,1.43)
    put('book',5,1850,(1247,1676,1297,1717),92,81,1.27)
    put('roses',5,1850,(998,1643,1075,1707),141,111,1.428)
    put('cloth',5,1850,(805,1706,972,1723),328,38,1.31,gray=(214,207,194),retain=.659)
    put('northFrame',45,840,(221,0,608,613),714,1129,1.028)
    put('southFrame',43,840,(341,172,519,454),323,514,1.187)
    # The Trompe-l'œil curtain is above the north frame and visible in 2017.
    put('curtain',21,840,(349,644,490,862),277,426,1.16)
    put('grille',19,840,(228,929,356,1017),253,169,1.033)
    section='wood'
    put('pipes',16,840,(87,89,743,398),1378,650,1.042)
    put('positive',16,840,(326,244,539,474),440,476,1.029)
    put('cherubs',16,840,(352,453,524,582),340,254,1.015)
    put('organCurl',16,840,[(84,508),(356,504),(351,545),(81,663)],565,193,.954)
    put('soundboard',17,800,(169,0,461,360),617,767,1.043)
    put('rostrum',17,800,(116,282,411,845),651,1240,1.073)
    put('pulpitPanel',17,800,[(245,372),(406,380),(402,498),(240,490)],326,251,1.084)
    put('stair',17,800,(369,484,668,976),642,1056,1.058)
    put('confess',47,840,[(152,155),(657,139),(639,549),(137,535)],1069,872,1.195)
    put('pediment',47,840,[(250,85),(536,78),(538,144),(248,149)],559,130,1.095)
    put('saint',43,840,(609,253,684,351),151,197,1.138)
    put('cassock',7,840,(217,325,298,501),152,330,1.112)
    put('pew',5,840,(30,825,143,836),221,38,1.321,gray=(123,71,41),retain=.992)
    put('benchCarving',41,1080,[(319,667),(491,695),(492,808),(319,808)],302,224,
        1.378,gray=(85,49,28),retain=1.263)
    put('carvedEnd',8,1120,[(265,1241),(331,1233),(333,1291),(265,1301)],141,132,
        2.34,gray=(87,51,29),retain=1.828)
    put('rail',41,1080,[(308,581),(456,598),(456,661),(308,642)],265,111,
        1.139,gray=(88,50,26),retain=1.127)
    put('stations1',6,1160,[(45,422),(124,456),(123,542),(47,515)],148,117,1.485)
    put('stations2',6,1160,[(271,566),(328,566),(327,599),(273,600)],135,89,1.581)
    put('stations3',6,1160,(804,568,850,602),139,87,1.542)
    put('stations4',6,1160,[(1111,467),(1153,451),(1153,519),(1114,535)],83,131,1.537)
    put('stations5',41,1500,[(1188,516),(1251,510),(1252,566),(1189,569)],110,93,1.994)
    put('stations6',8,1120,(226,1025,272,1061),99,74,2.119)
    # Stone diamonds. Rectify two tile runs from in5; shift every repeat
    # by a pair of stones to retain the alternation at the boundary.
    put('marquetry',5,840,[(376,1044),(492,1080),(365,1130),(247,1086)],308,308,
        1.852,gray=(138,127,108),retain=1.43)
    put('veneer',7,840,[(343,1133),(419,1124),(498,1142),(418,1155)],158,112,
        1.48,gray=(210,202,187),retain=.29)
    section='lime'
    put('frontGlass',40,1280,[(523,399),(636,403),(642,463),(518,461)],
        196,104,1.874,gray=(142,141,128),retain=.57)
    put('limestone',41,1500,[(1055,337),(1121,334),(1120,663),(1049,662)],
        146,649,1.551,gray=(210,199,181),retain=.84)
    put('base',8,1120,[(452,878),(503,884),(502,1118),(447,1121)],
        123,569,1.857,gray=(204,192,174),retain=.64)
    put('ceiling',31,840,(30,71,792,504),1676,952,1.094,gray=(202,194,180),retain=.87)
    put('crossRibs',18,840,(107,92,722,482),868,546,1.044,gray=(211,200,182),retain=.62)
    put('angel',25,840,(125,258,711,922),1113,1257,1.096,gray=(210,203,191),retain=.936)
    put('fluted',33,927,[(101,12),(182,12),(139,571),(43,571)],148,863,1.237,gray=(215,207,197),retain=.937)
    put('leaves',44,1260,[(324,164),(477,118),(494,165),(332,204)],251,84,2.246,gray=(212,200,184),retain=.793)
    put('straps',25,840,(201,166,607,246),727,143,1.144,gray=(206,195,184),retain=.719)
    put('urns',25,840,(270,67,583,111),538,82,1.036,gray=(145,132,113),retain=.767)
    put('capital',25,840,(280,902,552,1038),462,232,1.12,gray=(185,174,159),retain=.628)
    put('dome',30,950,(287,47,651,350),643,539,1.214,gray=(227,211,187),retain=.812)
    put('seraph',33,840,(173,132,662,391),800,421,1.14,gray=(201,194,183),retain=.918)
    put('medal',36,840,(354,267,460,371),193,193,1.13,gray=(201,191,172),retain=.833)
    put('arms',44,1260,(510,584,596,665),162,151,1.946,gray=(179,170,150),retain=1.373)
    put('ribbon',26,927,[(203,11),(259,11),(251,320),(196,320)],123,692,1.413,gray=(219,207,188),retain=.713)
    put('clear',17,800,(556,307,745,470),385,334,.981,(.935,.972,.987))
    put('drumGlass',44,840,(343,286,397,330),103,99,1.098,(.952,.973,1.011))
    put('rose',21,840,(333,160,509,338),307,311,1.07,gray=(203,186,167),retain=.914)
    mapping={}
    for name,items in sheets.items():
        # The shared packer inserts a six pixel guard band. Find a
        # fitting size in 64 pixel increments, then encode only once.
        w=3072 if name=='high' else 2560
        rows=[]
        for tag,p,_ in sorted(items,key=lambda row:-row[1].shape[0]):
            height,width=p.shape[:2]
            fit=[r for r in rows if r[0]+width+6<=w]
            if fit:row=max(fit,key=lambda r:r[0])
            else:
                y=rows[-1][1]+rows[-1][2]+12 if rows else 6
                row=[6,y,height]
                rows.append(row)
            row[0]+=width+12
        h=((rows[-1][1]+rows[-1][2]+69)//64)*64
        assert h<=4096
        sheet,patches=pack(photos,items,(w,h))
        sheet.export(output,name,93)
        print(name,w,h)
        for k,p in patches.items():
            a,b=p.uv(0,1)
            c,d=p.uv(1,0)
            mapping[k]=[name,list(np.round([a,b,c-a,d-b],8)),controls[k][1]]
    (output/'uv.json').write_text(json.dumps(mapping,indent=1)+'\n')
    print('Photographs sampled:',len(photos.checked),sorted(photos.checked))

if __name__=='__main__':build()
