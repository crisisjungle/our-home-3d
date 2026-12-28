"""Register cut-stone details and the porch pavement.

These patches are local UV references for the architectural members.
No single unoccluded photograph exists under the vaults. We use one
surviving pilaster capital, window bay or cornice segment on repeats.
Photographs stay upright and retain the visible wear and tool marks.
"""
import json
import numpy as np
import cv2
from PIL import Image
from sources import OUT,Photos,pack,args


def tone(src,colour,gain,retain=.24):
    # Normalize daylight/shade and sodium-lamp casts to the same stone.
    src=src.astype('f')
    y=cv2.cvtColor(src,cv2.COLOR_RGB2GRAY)[:,:,None]
    mean=np.median(y)
    tint=np.array(colour)
    diff=src-y
    return np.uint8(np.clip(tint+(y-mean)*gain+retain*(diff-np.median(diff,axis=(0,1))),6,250))


def quadrangle(rect):
    if len(np.array(rect).shape)==2:return rect
    x,y,r,b=rect
    return [(x,y),(r,y),(r,b),(x,b)]


def build(photos):
    ash=(176,162,140)
    pale=(206,194,173)
    dark=(127,112,93)
    white=(221,212,194)
    limestone=(183,169,151)
    sandstone=(167,144,126)
    rose=(160,123,108)
    stud=(69,59,47)
    items=[]
    def add(tag,key,width,rect,w,h,colour=ash,gain=1.16,retain=.24):
        p=photos.patch('sv%dL'%key if isinstance(key,int) else key,width,quadrangle(rect),w,h)
        items.append((tag,tone(p,colour,gain,retain),(0,0,1,1)))
    # Bendl's IHS tympanum, upper order and the scallop niche.
    add('ihs',108,1200,(326,193,866,323),896,232,pale,1.06)
    add('putto',108,1200,(341,351,432,382),180,70,pale,1.32)
    add('pair',108,1200,(331,400,440,444),232,98,limestone,1.22)
    add('shell',102,600,(159,58,304,139),388,210,dark,1.21)
    add('niche',108,1200,(506,379,688,440),384,130,ash,1.08)
    add('console',102,600,[(76,41),(150,51),(147,150),(75,146)],192,254,pale,1.16)
    add('scroll',136,570,[(73,34),(152,32),(146,283),(73,283)],182,498,pale,1.16)
    add('blind',135,880,(537,205,743,440),224,240,pale,1.23)
    add('vase',142,560,[(259,189),(347,190),(348,316),(259,315)],204,280,dark,1.04)
    add('leaded',142,560,(152,178,250,260),176,218,(83,88,89),.96,.59)
    add('barHeader',142,560,(154,96,250,151),184,108,ash,1.08)
    add('roundel',108,1200,(386,721,427,762),96,96,ash,1.08)
    # Frieze, archivolts, returned Ionic capitals, keystones and socles.
    add('tritons',117,640,(82,178,589,348),796,264,ash,1.12,.42)
    add('frieze',98,1280,[(268,634),(459,637),(459,671),(266,670)],384,72,pale,1.22)
    add('leaf',98,1280,[(219,634),(264,635),(264,670),(219,668)],104,78,ash,1.05)
    add('garland',134,960,[(282,532),(643,533),(644,608),(280,609)],656,138,pale,1.22)
    add('archKey',98,1280,(704,638,749,687),126,164,ash,1.16)
    add('smallKey',98,1280,(348,691,384,739),104,150,limestone,1.15)
    add('swag',98,1280,(270,710,423,758),346,110,pale,1.28)
    add('capital',129,1200,[(337,508),(451,551),(434,644),(319,613)],186,156,limestone,1.1)
    add('pilaster',129,1072,[(277,953),(331,953),(320,1215),(255,1214)],103,374,pale,1.18)
    add('socle',129,1536,[(341,1916),(493,1916),(485,2032),(320,2036)],218,157,limestone,1.19)
    add('scotia',143,1400,(403,1523,463,1561),138,82,dark,1.07)
    # Door and its black-and-gold emblem, two reclining figures, central
    # glazed transom. Keep people, overhead cables and traffic signs out.
    add('door',127,1600,[(405,1665),(591,1664),(579,1914),(395,1912)],286,392,stud,1.88,.17)
    add('rose',127,1600,(373,1657,393,1810),62,228,rose,1.24)
    add('lozenge','in40L',1280,[(523,399),(636,403),(642,463),(518,461)],196,104,(80,72,63),1.15,.48)
    # Each recumbent figure is cropped separately. The silhouette is
    # traced on this 1280 px frame and lifted off the pitch in doors.js.
    add('northAngel','in40L',1280,(348,460,645,559),464,155,(168,150,130),1.14,.58)
    add('southAngel','in40L',1280,(732,472,1010,590),430,180,(168,150,130),1.14,.58)
    add('emblem','in40L',1280,[(300,475),(1055,508),(1050,643),(304,603)],1004,218,(161,127,109),1.09,1.26)
    add('headrail','in40L',1280,[(433,640),(945,660),(961,755),(425,745)],701,154,(173,137,120),1.25,.68)
    add('lintelStone','in40L',1280,[(631,769),(775,773),(781,801),(639,798)],201,48,(185,149,123),1.23,.77)
    add('canopy','in40L',1280,[(458,235),(860,258),(881,364),(450,343)],624,172,(175,159,138),1.18,.56)
    add('cascade','in40L',1280,[(390,296),(455,304),(406,480),(344,469)],108,270,(156,136,116),1.46,.58)
    add('roseCap','in40L',1280,[(289,719),(437,722),(426,793),(290,790)],229,110,(119,102,88),1.24,.69)
    add('lintel',143,1400,[(203,1396),(353,1396),(358,1433),(202,1430)],238,66,(148,120,102),1.46)
    add('drop',98,1280,(766,770,782,845),64,217,ash,1.29)
    add('cap',143,1536,(619,1493,651,1520),86,64,(93,72,57),1.54)
    # Sample a clear strip of the historic floor from the high tower.
    # Three black / light repeats. Square spacing resolves to ~0.30 m.
    base=photos.patch('ks83L',1920,[(950.1,1191.8),(994.9,1191.6),(996.6,1213.75),(951.1,1214)],240,240)
    # At only seven original pixels across, use these tiles for the
    # low-frequency colour only. Keep 36 distinct samples. The wear grain
    # is registered separately from nearby limestone on the plinth.
    stone=photos.patch('sv129L',1536,[(343,1918),(483,1918),(477,2031),(328,2031)],144,144)
    mono=cv2.cvtColor(stone,cv2.COLOR_RGB2GRAY).astype('f')
    detail=mono-cv2.GaussianBlur(mono,(0,0),4.64)
    chips=np.zeros((6,6,3),float)
    for j in range(6):
        for i in range(6):
            chips[j,i]=np.median(base[j*40+10:j*40+30,i*40+10:i*40+30],axis=(0,1))
    mid=np.median(chips,axis=(0,1))
    table=np.zeros((6*112,6*112,3),np.uint8)
    for j in range(6):
        for i in range(6):
            # Preserve the light/dark alternation even at the edge of a
            # pier shadow. Rotate the local mineral grain between stones.
            sample=chips[j,i]-mid
            dark=(i+j)%2==1
            colour=np.array([88,86,84] if dark else [179,174,164])
            delta=sample*1.32
            norm=(delta-np.mean(delta))*.34+np.clip(np.mean(delta),-11,11)
            x=(i*43+j*17)%31;y=(i*23+j*13)%31
            grain=np.rot90(detail[y:y+112,x:x+112],(i+j*3)%4)
            px=colour+norm+np.clip(grain,-23,23)[:,:,None]*(1.18 if dark else .94)
            table[j*112:j*112+112,i*112:i*112+112]=np.uint8(np.clip(px,0,255))
    items.append(('floor',table,(0,0,1,1)))
    plaster=photos.load('sv136L')[36:766,6:213]
    tint= tone(plaster,(238,238,237),1.52,.33)
    Image.fromarray(tint).save(OUT/'lime.webp',quality=93,method=5)
    add('eastCase',143,1920,(1044,2067,1091,2137),98,140,(79,72,62),1.18,.73)
    add('westCase',127,1920,[(303,2118),(377,2119),(373,2223),(294,2220)],127,191,(137,100,70),1.62,.54)
    # The east belfry, weathered metal and the octagon above the crossing.
    add('louvre',25,1920,(858,1057,931,1168),124,196,(43,40,35),1.17)
    add('belfry',25,1920,[(832,1001),(956,1002),(956,1063),(831,1063)],214,106,pale,1.13)
    add('ionic',25,1920,(777,1002,822,1035),99,73,limestone,1.02)
    add('patina',25,1920,(851,832,945,890),156,105,(84,101,87),.94,.96)
    add('emerald','ks82L',1920,(1027,1102,1047,1137),64,92,(75,113,98),.71,.86)
    add('drum','ks82L',1920,[(744,1276),(773,1276),(773,1335),(744,1332)],86,137,(126,111,91),1.1,.66)
    add('festoon','ks82L',1920,(732,1229,782,1252),101,49,pale,1.21)
    add('verdigris','ks82L',1920,(831,1091,875,1201),135,286,(110,166,156),1.16,.88)
    # Klementinum, immediately left of the porch. Do not sample the
    # lower left where a parked car and the crossing wires are visible.
    add('college','ks85L',1920,[(53,1512),(175,1515),(176,1658),(50,1658)],258,289,(128,83,54),1.09,1.2)
    add('collegeStone','ks82L',1920,(186,1858,221,1941),99,236,(196,169,128),1.21,.77)
    add('collegeEye','ks82L',1920,(282,1502,339,1553),105,88,(204,177,132),1.11,.83)
    add('collegeLeaf','ks82L',1920,(163,1715,224,1753),122,83,(190,162,125),1.19,.71)
    add('collegeCarving','ks82L',1920,(162,1784,226,1814),149,115,(171,146,109),1.34,.78)
    add('collegeScroll','ks82L',1920,[(236,1796),(402,1796),(401,1843),(234,1842)],337,96,(188,163,119),1.17,.94)
    add('collegeWindow','ks82L',1920,(271,1726,314,1783),97,129,(77,65,51),1.03,.67)
    add('collegeDormer','ks82L',1920,(265,1597,313,1636),94,83,(71,63,53),.95,.77)
    add('collegeLabel','ks85L',1920,[(59,1777),(138,1777),(138,1850),(61,1849)],161,151,(81,65,49),1.02,1.32)
    add('collegeVault','ks82L',1920,[(224,1953),(428,1954),(426,2014),(226,2011)],411,118,(98,85,66),1.32,.86)
    add('collegeArch','ks85L',1920,(191,1820,225,1944),77,215,(103,90,78),1.47,.71)
    add('collegeRed','ks82L',1920,(292,2096,349,2135),164,171,(83,34,27),1.35,1.24)
    add('collegeRoof','ks82L',1920,[(153,1461),(217,1467),(205,1486),(164,1481)],143,66,(162,84,52),.97,.74)
    sheet,patches=pack(photos,items,(2048,2660))
    sheet.export(OUT,'sculpted',93)
    limits={}
    for k,p in patches.items():
        a,b=p.uv(0,1)
        c,d=p.uv(1,0)
        limits[k]=list(np.round([a,b,c-a,d-b],8))
    (OUT/'regions.json').write_text(json.dumps(limits,indent=1)+'\n')


if __name__=='__main__':
    opt=args()
    build(Photos(opt.cache,opt.reference))
