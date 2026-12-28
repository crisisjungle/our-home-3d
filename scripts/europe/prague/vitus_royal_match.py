"""Stationary views of Prague Castle from the Third Courtyard and gallery.

Coordinate order is the same as in vitus_castle_match.py. Q67 faces the
southern return, immediately west of the Old Provostery. Q37 and Q105 look
from the south tower towards the presidential balcony, roof and Hradčany.
Photographs record different paints, flags, and years. The restored cream
finish on Q67 and C13 is the reference for the present courtyard.
"""
import json
import numpy as np
from vitus_castle_match import axis,solve,project,WING_X
from vitus_square import MEDIA,HERE,record

# Survey 70087. The line at index 5 is a 22.67 m return connecting
# index 6 to the shallow canted bay at index 1. The normal points out.
LINES=[
 ([-834.5,-401.45],[-864.45,-475.8]),
 ([-790.05,-376.95],[-814.85,-373.1]),
 ([-825.55,-381.5],[-834.5,-401.45]),
 ([-814.85,-373.1],[-816.5,-380.35]),
 ([-818.65,-383.75],[-825.55,-381.5]),
 ([-773.05,-391.95],[-790.05,-376.95]),
 ([-740.45,-428.70],[-773.05,-391.95]),
]
coord=[axis(*p) for p in LINES]
def wall(k,u,y,d=0.):
    # 2023 I3S sections, Y = 75.31, 77.32, 79.71, 81.55, 83.76,
    # 85.92, 87.15, 88.47 and 89.70 m. Allow the plaster under
    # projecting cornices to fall behind the 2009 municipal outlines.
    if k==1:
        d+=np.interp(u,[0,5.63,6.73,7.19,10.95,12.52,25.1],
                     [-.513,-1.08,-.311,.015,.015,-.928,-.383])
    if k==0:d-=1.032+.002*u
    if k==2:d-=1.041
    if k==3:d-=.524
    if k==4:d-=.535
    if k==5:d-=.395
    if k==6:d+=-.877+.0102*u
    return coord[k](u,y,d)

# Measured in the 1920 x 1282 exposure, corrected after EXIF orientation.
SOUTH=[
 (1.449,861,681,764,852),(6.165,930,671,755,850),
 (8.987,974,665,753,848),(12.946,1047,659,752,847),
 (15.878,1097,655,748,845),(18.867,1155,651,744,844),(21.835,1211,649,738,842)]
def square(p):
    out={
        'gold':([-817.12,90.95,-416.30],[347,66]),
        'cap1':([-817.15,88.94,-417.15],[299,147]),
        'cap2':([-818.,88.94,-416.25],[373,158]),
        'cap3':([-817.05,88.94,-415.45],[390,192]),
        'provost':([-824.4,72.73,-422.25],[94,1051]),
    }
    for u,px,top,up,prime in SOUTH:
        for h,py in zip([88.154,83.79,79.098],[top,up,prime]):
            out[f'w{u}-{h}']=wall(1,u,h),[px,py]
    for k,u,xy in [(5,0,[410,754]),(5,22.73,[833,771]),(4,3.986,[1336,697]),(4,6.788,[1428,687])]:
        out[f'{k}-{u}']=wall(k,u,83.79),xy
    return out
def q67():
    return solve(MEDIA['q67']['size'],[-842.16,74.2,-427.7,-2.27,.04,-.003,1328.,891.],
                 [2.,.186,2.,.24,.181,.025,230.,99.],square,tolerance=4.)

# Pixel centres in the upper storey. 'tail' uses the 2023 municipal
# elevation and the last two intervals checked against both tower views.
TAIL=[1.219,4.256,7.179,10.416,13.373,16.834,19.723]
WINDOWS={
 'q37':[(257,678),(335,657),(414,633),(493,609),(568,585),(641,564),(713,542),(782,519),
        (850,502),(917,483),(982,462),(1047,442),(1109,422),(1169,406),(1225,389),
        (1273,376),(1325,362),(1381,348),(1432,334),(1483,325),(1531,310),(1578,297)],
 'q105':[(14,1274),(116,1243),(211,1211),(308,1175),(397,1145),(485,1111),(569,1082),
         (652,1052),(730,1024),(806,998),(882,975),(952,948),(1019,923),(1087,897),
         (1147,874),(1200,853),(1258,839),(1316,822),(1374,807),(1433,790),(1484,775),(1538,762)]
}
# Groups of coplanar horizontal patches in the IPR 'roofs' index. The
# three-flue stacks have a different plan from the square rear stacks.
STACKS=[
 (6,11.74,96.03,-5.36),(6,16.82,96.03,-5.16),
 (6,25.42,98.14,-4.58),(6,33.46,98.08,-4.51),(6,33.58,98.38,-11.81),
 (6,43.16,98.38,-5.63),(5,.38,98.35,-7.09),(5,18.31,99.1,-6.48),
 (1,3.29,98.03,-7.05),(1,6.31,98.07,-9.34),(1,14.8,98.02,-8.58)]
FLUES={
 'q37':[(421,305),(554,270),(745,188),(929,148),(865,73),(1114,87),(1233,49)],
 'q105':[(226,827),(380,785),(596,684),(796,636),(725,561),(997,553),(1129,510),
         (1473,438),(1682,434),(1741,415)]
}
def stations(key):
    out={}
    for i,pt in enumerate(WINDOWS[key]):
        p=wall(6,WING_X[i],83.79)if i<15 else wall(5,TAIL[i-15],83.79)
        out['window'+str(i)]=p,pt
    for i,(c,pt) in enumerate(zip(STACKS,FLUES[key])):
        out['stack'+str(i)]=coord[c[0]](*c[1:]),pt
    if key=='q37':
        out['eave0']=coord[6](0,90.08),[176,590]
        out['base0']=coord[6](0,72.4),[289,895]
    out['eave1']=wall(5,22.67,90.08),([1659,200]if key=='q37'else[1610,639])
    out['base1']=wall(5,22.67,72.4),([1594,462]if key=='q37'else[1555,930])
    return out
def gallery(key,inspection=False):
    size=MEDIA[key]['size']
    q=key=='q37'
    start=[-790.27,128.91,-454.99,-2.01 if q else -1.95,-.72 if q else -.595,-.035,
           1648. if q else 1763.,size[1]*.5]
    sig=[2.5,.53,1.74,.152,.178,.081,280.,85.]
    if q and inspection:
        # The tourist is standing behind a rail in Q37. Use a registered
        # station just past the photographed solid rail for inspection.
        start[:3]=[-786.66,129.3,-455.14]
        sig[:3]=[.12,.23,.045]
    return solve(size,start,sig,lambda p:stations(key),tolerance=3.)


# Warren LeMay's 2019 image, full EXIF frame, iPhone 8, 28 mm
# equivalent. X/Y pairs on attic, second and piano nobile windows.
# u=0 is a corner between the two IPR segments, not a jamb.
WEST_AXES=[.184,3.19,6.28,9.42,12.53,15.41,18.42,21.53,24.57,
           27.62,30.86,33.84,37.49,40.53,43.65,47.17,50.33]
RETURN_AXES=[4.013,6.94,9.935,12.945,15.922,18.94]
WEST_BAYS=[
    ([782, 744], [781, 873], [781, 1010]),
    ([848, 760], [850, 881], [852, 1012]),
    ([907, 772], [911, 889], [914, 1015]),
    ([961, 786], [965, 897], [974, 1017]),
    ([1014, 798], [1021, 904], [1029, 1021]),
    ([1062, 808], [1070, 913], [1079, 1023]),
    ([1109, 817], [1119, 919], [1129, 1025]),
    ([1152, 827], [1162, 927], [1171, 1027]),
    ([1191, 837], [1203, 931], [1212, 1029]),
    ([1230, 847], [1241, 934], [1254, 1032]),
    ([1266, 853], [1278, 939], [1290, 1033]),
    ([1300, 860], [1312, 942], [1325, 1034]),
    ([1336, 869], [1348, 948], [1360, 1038]),
    ([1369, 875], [1381, 951], [1391, 1040]),
    ([1399, 883], [1409, 955], [1424, 1040]),
    ([1427, 890], [1439, 958], [1451, 1041]),
    ([1455, 896], [1467, 960], [1482, 1042]),
]
RETURN_BAYS=[
    ([251, 622], [235, 779], [211, 976]),
    ([361, 650], [348, 805], [331, 986]),
    ([461, 673], [451, 821], [439, 993]),
    ([551, 695], [544, 837], [537, 999]),
    ([632, 713], [627, 850], [624, 1002]),
    ([709, 731], [706, 864], [707, 1007]),
]

# Ten zinc covers visible before the obelisk blocks the far corner.
# x, y, d and their pixel centre in the photograph.
WEST_CAPS=[
 (6.02,97.61,-8.04,772,579),(15.5,97.54,-8.71,925,626),
 (24.87,97.47,-9.01,1051,675),(31.87,97.58,-9.43,1125,700),
 (40.46,97.65,-9.43,1216,729),(49.96,97.58,-9.32,1306,752),
 (-1.05,97.37,-7.69,637,537),(59.33,97.64,-9.43,1386,775),
 (64.25,97.60,-9.50,1417,783),(69.88,97.64,-9.57,1454,795),
]
def western_stations(p):
    refs={'obelisk':([-817.12,90.95,-416.30],[1485,534]),
          'edge':([-818.65,90.08,-383.75],[193,365])}
    for k,axes,rows in [(0,WEST_AXES,WEST_BAYS),(2,RETURN_AXES,RETURN_BAYS)]:
        for u,marks in zip(axes,rows):
            for pt,h in zip(marks,[87.88,83.79,79.098]):
                refs[f'bay{k}-{u}-{h}']=wall(k,u,h),pt
    for i,(u,y,d,px,py) in enumerate(WEST_CAPS):
        refs[f'cap{i}']=coord[0](u,y,d),[px,py]
    refs.update({
        'topFrontLeft':([-817.05,88.94,-415.45],[1473,593]),
        'topFrontRight':([-816.25,88.94,-416.35],[1515,587]),
        'footLeft':([-817.05,73.44,-415.0],[1535,1166]),
        'footRight':([-815.85,73.44,-416.35],[1602,1160]),
    })
    return refs
def q114():
    return solve(MEDIA['q114']['size'],[-787.481,74.11,-386.3,.425,.2743,-.038,1553.2,720.],
      [4.4,.31,4.5,.18,.16,.021,77.,28.],western_stations,tolerance=4.)

if __name__=='__main__':
    data={}
    for key in ['q67','q105','q37']:
        walk={'eye':[-842.25,74.364502,-427.85],
              'target':[-806.,78.14,-380.0],'fov':63.3} if key=='q67'else None
        f=q67 if key=='q67'else lambda:gallery(key,True)
        data[key]=record(key,f,MEDIA[key]['size'],walk)
        if key=='q37':
            data['q37']['registration']=record(key,lambda:gallery(key),MEDIA[key]['size'])
    data['q114']=record('q114',q114,MEDIA['q114']['size'],{
        'eye':[-787.032412,73.691107,-385.852445],
        'target':[-827.8,79.705,-403.1],'fov':60.})
    (HERE/'vitusPalace.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
