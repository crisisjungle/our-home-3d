"""Extract photographed details from the archival views, without people,
pavement, passing cars or cast tree silhouettes. Run outside the project.
The table coordinates are in the marked image width, not thumb URLs.
"""
import argparse
import json
from pathlib import Path
from hashlib import sha256
import numpy as np
import cv2
from PIL import Image

HERE=Path(__file__).resolve().parent
INDEX=json.loads((HERE/'origins.json').read_text())
S=2048
def extract(root,out):
    loaded={}
    plates={}
    def clip(key,source,reference,control,w,h,gain=1.,gamma=1.):
        info=INDEX[source]
        if source not in loaded:
            fp=root/info['file']
            assert sha256(fp.read_bytes()).hexdigest()==info['sha256'],source
            loaded[source]=cv2.imread(str(fp))
        img=loaded[source]
        if np.isscalar(control[0]):
            x,y,r,b=control
            control=[[x,y],[r,y],[r,b],[x,b]]
        sample=np.float32(control)*(img.shape[1]/reference)
        rect=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
        M=cv2.getPerspectiveTransform(sample,rect)
        q=cv2.warpPerspective(img,M,(w,h),flags=cv2.INTER_CUBIC)
        plates[key]=np.clip((q.astype('f4')/255)**gamma*(255*gain),0,255).round().astype('u1')
    # U Zlatého ořechu. 2018 display and 2017 side boards. Neither the
    # pedestrian at the entrance nor the crossing pole travels with them.
    clip('bluePane','w17',1491,[[558,1261],[639,1270],[638,1461],[556,1457]],119,240,1.05)
    clip('atelier','v157',1920,[[22,1896],[101,1901],[99,2045],[22,2044]],126,239,1.18,.892)
    clip('boardL','w17',1798,[[755,1944],[866,1917],[866,2156],[755,2154]],143,283,1.054)
    clip('boardR','w17',1798,[[899,1921],[976,1950],[976,2156],[899,2156]],123,274,1.054)
    clip('sign29','w17',1798,[508,1846,539,1923],72,139)
    clip('mark29','w17',1798,[1206,1940,1239,1973],66,61)
    clip('lime','w17',1798,[504,2053,734,2233],250,191,1.04)
    clip('ashlar','north',1440,[[925,985],[976,1007],[980,1190],[931,1173]],79,192,.98)
    clip('blueDoor','w17',1798,[[1267,2000],[1342,2000],[1341,2237],[1271,2236]],116,286,1.176,.93)
    clip('redPlate','h29',1080,[425,781,466,804],105,55,1.24)
    clip('house29','v157',1920,[326,1912,340,1933],44,59,1.12)
    # No. 516. Lower window head, door and splayed upper levels
    # are separate surfaces so the plaque keeps the original proportion.
    clip('pod','h31',1120,[[262,801],[337,799],[335,876],[260,876]],141,160,1.16,.84)
    clip('double','h31',1120,[253,974,328,1102],160,270,1.19,.88)
    clip('case','h31',1120,[452,901,601,1053],274,282,1.10,.92)
    clip('caseBase','h31',1120,[454,1058,600,1085],263,49,1.05)
    clip('caseHead','h31',1120,[454,871,600,896],254,43,1.10)
    clip('plaque','tablet',340,[19,24,318,375],304,356,1.08)
    clip('arch31','h31',1120,[792,891,916,1075],234,351,1.18,.89)
    clip('frame31','h31',1120,[812,764,879,838],143,161,1.087)
    clip('curve31','h31',1120,[805,626,880,703],162,166,1.1)
    clip('cartouche31','h31',1120,[749,666,781,707],83,100,1.02)
    clip('glaze','h31',1120,[565,573,628,648],132,159,1.1)
    clip('glazeTall','h31',1120,[[748,460],[801,463],[803,560],[749,558]],101,192,1.08)
    clip('glazeLight','h31',1120,[571,432,632,498],125,142,.95)
    clip('patina','h31',1120,[405,679,623,751],338,117)
    # No. 267. Three different double sashes and the carved corner.
    clip('wUpper','h33',1540,[[431,1107],[477,1133],[477,1207],[428,1184]],109,161,.915)
    clip('wMiddle','h33',1540,[[418,1392],[465,1409],[463,1556],[413,1540]],107,243,1.02)
    clip('wLower','h33',1540,[[405,1700],[454,1707],[452,1886],[399,1881]],104,279,1.01)
    clip('grill','h33',930,[235,1213,261,1238],96,77,1.12)
    clip('house33','h33',930,[177,1118,189,1140],45,76,1.03)
    clip('door33','h33',1860,[[1235,2301],[1253,2301],[1252,2435],[1235,2435]],83,206,1.18)
    clip('dormer','v27',1070,[[137,691],[165,708],[165,741],[137,722]],80,85,.99)
    clip('lower33','corner',830,[[290,521],[347,524],[348,625],[291,624]],131,234,1.03)
    clip('upper33','corner',830,[[289,321],[343,324],[344,407],[289,406]],132,199,.95)
    clip('lion33','corner',830,[278,442,423,512],255,119)
    clip('scroll33','corner',830,[284,278,400,308],198,58)
    clip('bracket33','corner',830,[274,408,417,454],231,77)
    clip('grapes','grapes',365,[48,147,274,455],233,312,1.08)
    clip('grapeGold','grapes',365,[117,348,191,448],134,179,1.02)
    # Štorch house. Four shop bays, two external poster cases,
    # prismatic timber portal and the two traceries on the oriel.
    clip('oak26','h26',1340,[[602,1118],[699,1118],[695,1421],[599,1419]],140,425,1.24,.92)
    clip('billL','h26',1340,[522,1236,574,1319],105,169,.98)
    clip('billR','h26',1340,[720,1237,769,1320],105,169,1.06)
    clip('house26','h26',1340,[548,1143,571,1163],59,47,1.36)
    clip('orient26','h26',1340,[733,1145,755,1164],60,51,1.22)
    clip('shop1','h26',1340,[[232,1057],[343,1057],[315,1398],[197,1389]],132,386,1.18,.92)
    clip('shop2','h26',1340,[[401,1058],[528,1058],[506,1407],[373,1400]],143,386,1.16,.91)
    clip('shop3','h26',1340,[[779,1058],[920,1058],[923,1448],[779,1436]],143,386,1.18,.92)
    clip('shop4','h26',1340,[[985,1058],[1124,1058],[1135,1454],[998,1452]],143,386,1.20,.92)
    clip('oriel','h26',1340,[605,508,700,612],170,215,1.06)
    clip('orielLow','h26',1340,[593,805,700,917],170,233,1.13)
    clip('bay','h26',1340,[[317,572],[426,565],[413,664],[307,671]],207,184)
    clip('bayLow','h26',1340,[[300,855],[402,849],[392,945],[285,951]],205,185,1.05)
    clip('arch26','h26',1340,[924,248,1050,302],175,78,1.02)
    clip('attic26','h26',1340,[925,314,964,398],91,176,.956)
    clip('pebble26','h26',1340,[593,662,712,715],176,80,1.)
    # Clock face records the hands in April 2018. Pedestal ornament
    # was much closer to the camera in the Holmstad photograph.
    clip('clockKerb','v85',950,[[343,1399],[531,1407],[530,1427],[343,1419]],222,25,1.48,.933)
    clip('clock','v157',1920,[[472,1474],[554,1478],[552,1556],[470,1550]],150,150,1.12)
    clip('crest','v85',1340,[696,1626,789,1805],113,207,1.39,.82)
    clip('cross','v157',1920,[[1594,1893],[1648,1889],[1649,1946],[1595,1947]],99,99)
    clip('gallery','v157',1920,[1799,1875,1847,1909],99,64,1.39,.85)
    clip('memorial','w17',1440,[[274,1304],[292,1295],[293,1392],[274,1399]],76,138)
    # U Zlatého klíče 270/3. Curved corner facing the square (V28),
    # shop on the west wall (V29) and individual panes in R9. Narrow
    # pane samples stay between the wires in the original photographs.
    clip('keyStreet','v28',960,[[10,635],[57,641],[57,659],[10,653]],155,62,1.37)
    clip('keyNo','v28',960,[[42,604],[61,606],[61,623],[42,621]],65,56,1.37)
    clip('keyFleck','v28',960,[15,693,71,709],157,46,1.54,.933)
    clip('keyBell','v29',1470,[79,1256,100,1289],55,77,1.17)
    clip('keyDoor','v29',1470,[[110,1165],[166,1179],[166,1408],[111,1397]],92,342,1.041)
    clip('keyStore','v29',1470,[[215,1192],[267,1203],[267,1231],[215,1220]],121,57,1.14)
    clip('keyShade','r9',2560,[1482,633,1496,653],30,54,.925)
    clip('keyPale','r9',2560,[1474,365,1486,412],31,89,.967)
    clip('keyRed','r9',2560,[1481,655,1494,694],30,78,.956)
    clip('keyGauze','v28',960,[132,181,139,233],21,73,1.32)
    # 2007 T3SUCS 7156. Do not pick up the livery or illuminated line
    # number of the second vehicle in V29. The route mirror and
    # designation boards are distinct, as are the two types of glass.
    clip('route20','v28',1920,[[405,1310],[483,1314],[480,1353],[405,1350]],141,72,1.25,.98)
    clip('mirror20','v28',1920,[[205,1366],[224,1365],[224,1400],[205,1403]],53,75,1.08)
    clip('sarka','v28',1920,[[396,1491],[474,1495],[469,1519],[393,1516]],170,53,1.04)
    clip('motor7156','v28',1920,[[386,1608],[469,1611],[469,1647],[386,1644]],161,65,1.11,.97)
    clip('frontGlass','v28',1920,[[356,1384],[509,1390],[509,1471],[359,1465]],234,121,1.13,.96)
    clip('rearGlass','v28',1920,[[406,1395],[508,1396],[508,1461],[406,1457]],168,102,1.06,.95)
    clip('smokeGlass','v28',1920,[[653,1455],[686,1463],[684,1526],[653,1523]],86,89,1.16)
    clip('secondGlass','v28',1920,[[697,1463],[706,1468],[706,1527],[696,1526]],54,86,1.13)
    clip('sixthGlass','v28',1920,[[736,1486],[741,1489],[741,1531],[736,1531]],52,81,1.05)
    clip('skylight','v28',1920,[[654,1404],[684,1414],[684,1459],[654,1451]],93,51,1.14)
    clip('wrap7156','v28',1920,[[688,1548],[735,1548],[735,1655],[686,1676]],151,103,1.175)
    clip('lamp','v28',1920,[508,1619,538,1648],68,68,1.12)
    # Normalize the paint at the edges of the fleet number. Retain the
    # actual photographs of the digits rather than substituting a font.
    q=plates['motor7156'].astype('f4')
    alpha=np.clip((q[:,:,1]-45.)/107.,0,1)[...,None]
    plates['motor7156']=np.clip([35,32,132]+alpha*np.array([48,134,83]),0,255).astype('u1')
    # V27 sees these two signs from the back, V28 shows the faces.
    # Keep the stickers and the slightly worn borders on the P2 board.
    clip('priority28','v28',1920,[[1595,1221],[1678,1303],[1593,1404],[1514,1321]],167,167,1.23,.94)
    clip('noStopping','v28',1920,[[1407,1371],[1449,1376],[1450,1436],[1408,1431]],93,93,1.28)
    clip('crossFar','v28',1920,[[1415,1435],[1444,1437],[1445,1477],[1416,1475]],86,86,1.21)
    # Under the southern arcade: fragments visible between customers,
    # umbrellas or cars. There is no image of the entire restaurant.
    clip('cafeWest','s5',708,[67,777,104,829],89,133,1.22)
    clip('cafeEast','s5',708,[355,777,389,837],83,139,1.24)
    clip('cafeFrame','s5',708,[136,775,175,811],89,99,1.32)
    clip('showcase','s6',829,[473,953,519,990],136,111,1.29)
    clip('throughSix','s6',829,[564,901,679,969],180,112,1.26)
    clip('tap','s7',1350,[427,1544,493,1648],107,155,1.08)
    clip('litLeft','s8',836,[451,1009,475,1134],44,221,1.48)
    clip('litRight','s8',836,[610,1027,644,1145],56,218,1.29)
    clip('bar9','s9rear',694,[446,717,487,791],110,201,1.11)
    clip('glow9','s9rear',694,[154,763,178,795],76,102,1.09)
    # Transfer just the cracked surface on the sloping wall. Fade to
    # the surrounding lime colour at the sides and above the chips.
    cracks=plates['patina'].astype('f4')
    y,x=np.mgrid[0:cracks.shape[0],0:cracks.shape[1]]
    u=x/(cracks.shape[1]-1)
    v=y/(cracks.shape[0]-1)
    alpha=np.minimum(1,np.minimum(u,1-u)*9)*np.minimum(1,v*2.24)
    value=np.clip((cracks.mean(2)-189.)*1.744,-186,0.)
    plates['patina']=np.repeat((255+alpha*value)[...,None],3,axis=2).astype('u1')
    # Shelf with gutters for minification. No resampling after the projection.
    atlas=np.full((S,S,3),[176,191,207],'u1')
    sizes={}
    x=y=r=0
    for key,p in sorted(plates.items(),key=lambda a:-a[1].shape[0]):
        h,w=p.shape[:2]
        if x+w+10>S:x,y,r=0,y+r+10,0
        assert y+h+10<=S,(key,y,h)
        atlas[y:y+h+10,x:x+w+10]=cv2.copyMakeBorder(p,5,5,5,5,cv2.BORDER_REPLICATE)
        sizes[key]=[x+5,y+5,w,h]
        x+=w+10
        r=max(r,h)
    Image.fromarray(atlas[:,:,::-1]).save(out/'details.webp',quality=92,method=6)
    (out/'details.json').write_text(json.dumps(sizes,separators=(',',':'))+'\n')
    print('details',len(sizes),'photos',sorted(loaded),'bottom',y+r)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('root',type=Path)
    p.add_argument('out',type=Path)
    opt=p.parse_args()
    extract(opt.root,opt.out)
