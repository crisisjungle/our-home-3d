"""Rectify the photographed materials of the Wohlmut loft.

All control lists refer to the widths passed to rect(). Each texture
uses one identified photograph and its own licence. See vitus_west.md.
"""
import argparse
import cv2
import numpy as np
from vitus_north_floor import pavement
from vitus_west_art import emit,fetch_and_verify,photo,HERE,json
MEDIA=json.loads((HERE/'vitus_north_media.json').read_text())


def rectify(image,width,pts,w,h):
    src=np.float32(pts)*(image.shape[1]/width)
    dst=np.float32([[0,0],[w,0],[w,h],[0,h]])
    return cv2.warpPerspective(image,cv2.getPerspectiveTransform(src,dst),(w,h),flags=cv2.INTER_LANCZOS4)


def upper(image):
    # Both sculptural groups are traced separately. Keep the central window
    # open and separate from the lower middle rank. N4 at 1200 pixels wide.
    left=[(108,991),(107,923),(87,908),(82,883),(96,852),(94,815),(108,786),
          (122,771),(133,740),(152,731),(165,725),(162,693),(159,660),(153,638),
          (133,599),(175,582),(194,562),(236,542),(241,520),(256,498),(243,479),
          (219,429),(251,422),(276,410),(287,396),(290,384),(269,348),(282,336),
          (309,349),(314,329),(300,291),(309,275),(320,265),(330,238),(343,257),
          (353,281),(357,311),(347,326),(354,360),(378,359),(406,370),(383,381),
          (377,399),(400,426),(408,448),(453,475),(432,489),(406,497),
          (418,536),(431,547),(446,597),(435,624),(448,656),(450,698),(451,989)]
    left_angel=[(180,588),(206,564),(216,540),(201,514),(188,488),(164,475),
                (161,458),(182,462),(224,484),(247,511),(271,510),(286,537),(284,568),(250,568)]
    left_lower=[(123,746),(126,722),(99,707),(73,714),(61,704),(85,695),(98,678),
                (120,676),(135,688),(147,671),(160,687),(183,674),(196,700),(197,744)]
    left_inner=[(395,581),(397,535),(435,532),(465,543),(489,541),(510,546),
                (488,558),(471,560),(435,581),(445,623),(432,651),(408,610)]
    right=[(731,978),(732,907),(737,844),(731,783),(734,737),(736,686),(724,664),
           (750,635),(744,608),(739,594),(734,571),(745,536),(746,490),(734,474),
           (716,458),(753,444),(789,406),(806,411),(817,394),(800,363),(793,343),
           (827,355),(827,328),(832,290),(843,269),(854,259),(858,227),(865,221),
           (872,246),(893,272),(880,297),(893,315),(887,342),(905,332),(937,320),
           (938,341),(911,355),(921,379),(954,396),(995,403),(958,439),(942,473),
           (934,495),(974,522),(1000,540),(1032,554),(1011,577),(1006,611),
           (1001,655),(1026,695),(1070,712),(1092,723),(1071,771),(1099,790),
           (1114,848),(1099,889),(1087,914),(1092,970)]
    right_angel=[(930,548),(917,515),(933,478),(964,480),(1002,450),(1039,433),
                 (1043,442),(1023,454),(992,485),(983,502),(977,533),(965,551)]
    right_inner=[(766,587),(729,566),(710,546),(679,520),(663,510),(704,515),
                 (747,536),(768,513),(785,548)]
    right_lower=[(1026,713),(1008,667),(1021,650),(1059,675),(1069,662),
                 (1093,683),(1111,679),(1138,651),(1128,682),(1095,706),(1080,711)]
    middle=[(452,988),(452,852),(467,835),(478,827),(483,768),(462,748),(491,751),
            (527,731),(536,690),(548,681),(553,718),(576,737),(569,771),(551,785),
            (551,913),(581,906),(592,875),(600,861),(613,890),(622,904),(648,908),
            (649,786),(630,749),(673,737),(687,721),(702,735),(730,743),(706,782),
            (706,837),(731,861),(731,982)]
    x,y,w,h=50,210,1100,780
    dst=rectify(image,1200,[(x,y),(x+w,y),(x+w,y+h),(x,y+h)],2090,1482)
    alpha=np.zeros(dst.shape[:2],dtype='u1')
    for polygon in (left,left_angel,left_lower,left_inner,right,right_angel,right_lower,right_inner,middle):
        cv2.fillPoly(alpha,[np.rint((np.array(polygon)-[x,y])*1.9).astype('i4')],255,lineType=cv2.LINE_AA)
    # The thin edges of the gold figures can fall across the white lights.
    x1,y1=np.meshgrid(np.arange(dst.shape[1])/1.9+50,np.arange(dst.shape[0])/1.9+210)
    exposed=(y1<466)|((x1>448)&(x1<730)&(y1<822))
    alpha[exposed&(dst[:,:,0]>137)&(dst[:,:,0]*1.08>dst[:,:,2])]=0
    # Avoid a white fringe around gilt ornaments when the mip levels change.
    clean=cv2.cvtColor(dst,cv2.COLOR_BGR2BGRA)
    clean[:,:,3]=alpha
    clean[alpha==0,:3]=[28,37,42]
    return clean


def north():
    plates=[]
    def add(key,source,desc,img,kind='image',q=92):
        plates.append((key,source,kind,desc,img,q))
    def read(key):return photo(MEDIA,key)
    n4=read('n4')
    add('organ','n4','Cut-out of the three surviving Baroque case groups for relief projection',upper(n4),q=94)
    # Only the uncovered centre of this window is documented. The lower
    # plain leaded lights use the corresponding clear sample, not the organ.
    tracery=rectify(n4,1200,[(516,472),(696,472),(696,689),(516,689)],539,650)
    add('organRose','n4','Central north tracery above the Baroque case, rectified',tracery,'glass')
    crown=rectify(n4,1200,[(554,808),(631,808),(631,850),(554,850)],175,96)
    add('northLead','n4','Lower leaded panes sampled between the two central turrets',crown,'glass')
    # The three groups of lower pipes lie behind different openings.
    bands=[]
    for x,a,b,c,d in [(0,1255,1255,1492,1490),(423,1256,1257,1486,1484),(807,1257,1254,1495,1499)]:
        bands.append(rectify(n4,1200,[(x+13,a),(x+316,b),(x+316,c),(x+13,d)],505,414))
    add('organPipes','n4','Lower Mölzer prospect behind three independent arches',np.concatenate(bands,axis=1))
    # Three musicians' reliefs. Remove curvature here, reinstate it as a
    # real bow on the balustrade in north.js.
    px=np.array([26,196,333,390,495,549,623,714,768,833,940,1034,1127,1160])
    top=np.array([1518,1519,1517,1513,1503,1499,1499,1503,1511,1520,1520,1519,1518,1517])
    bottom=np.array([1591,1590,1590,1585,1570,1566,1566,1574,1587,1591,1592,1592,1592,1590])
    x,y=np.meshgrid(np.linspace(26,1160,1840),np.linspace(0,1,119))
    q=(1-y)*np.interp(x,px,top)+y*np.interp(x,px,bottom)
    music=cv2.remap(n4,(x*3.2).astype('f4'),(q*3.2).astype('f4'),cv2.INTER_LANCZOS4)
    add('organBalcony','n4','Painted balcony with gilded instruments, unrolled along top and bottom edges',music)
    spandrel=rectify(n4,1200,[(20,1114),(1155,1103),(1155,1225),(20,1233)],1830,200)
    add('northShoulders','n4','Figurative paintings in the three upper spandrels',spandrel)
    for name,key,pts,size in [
        ('northDoorW','n11',[(71,78),(283,61),(255,685),(49,683)],(565,1458)),
        ('northDoorC','n19',[(218,122),(397,153),(420,696),(220,705)],(305,836)),
        ('northDoorE','n14',[(349,187),(450,221),(473,634),(373,647)],(344,1195)),
    ]:
        add(name,key,'Individual carved door leaves and wooden tympanum, perspective corrected',
            rectify(read(key),600,pts,*size),q=94)
    add('northPendant','n11','Red sanctuary lamp bowl and repoussé decoration',
        rectify(read('n11'),600,[(314,374),(354,374),(354,427),(314,427)],122,163))
    add('northPavement','n14','Near inlays rectified in place, extended using matching positions in the stone pattern',
        pavement(read('n14')),'floor',93)
    emit('north',MEDIA,plates,'St Vitus Cathedral, Prague · north transept. Adapted materials under each indicated licence.')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--fetch',action='store_true')
    fetch_and_verify(MEDIA,ap.parse_args().fetch)
    north()
