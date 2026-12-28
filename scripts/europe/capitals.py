"""Duomo. Regional pier capitals, all source images CC BY-SA 4.0.
Measurements in pixel coordinates of the individual source images. Separate
patches for niches, finials, life-size stone figures and foliage friezes.
"""
from photoplates import warp,finish
parts=[]
def cut(name,src,rect,gain=1.,scale=1):
    if isinstance(rect[0],tuple):
        (x,y),(r,_),(_,b),_=rect
    else:x,y,r,b=rect
    w,h=round((r-x)*scale),round((b-y)*scale)
    parts.append((name,warp(src,rect,w,h,1280 if src=='mn65' else 1920),gain))
def nave(name,rect,gain=1.,scale=1.2):cut(name,'mn53L',rect,gain,scale)
# West bays. The 11.2 and 20.8 metre pairs in mn53L are not identical.
nave('wPeak',[(550,1026),(600,1031),(594,1106),(552,1103)],1.13,2.2)
nave('wSouth',[558,1102,586,1178],.98,2.0)
nave('wNorth',[1304,1087,1337,1156],1.12,2.0)
nave('wBower',[(432,805),(473,807),(470,872),(429,867)],1.46,2.1)
nave('wCope',[(427,876),(470,879),(461,970),(420,969)],1.17,1.64)
nave('wShield',[(1369,857),(1407,853),(1409,935),(1370,940)],1.06,1.72)
nave('wMould',[(408,981),(460,985),(459,1055),(405,1051)],1.48,2.)
nave('wPilaster',[(1334,831),(1352,829),(1357,949),(1337,954)],1.07,1.37)
# Nearest pair in the same axial image.
nave('knight',[(208,552),(268,559),(254,678),(198,671)],.88,1.45)
nave('herald',[(1464,533),(1513,525),(1521,629),(1470,633)],1.07,1.45)
nave('wNiche',[(217,469),(291,484),(279,554),(207,541)],1.18,1.76)
nave('wFinial',[(199,408),(236,419),(205,531),(174,517)],1.21,1.4)
nave('wFoot',[(197,682),(259,697),(240,775),(180,757)],1.06,1.3)
# A diagonal view of the nave. No invented backs to the figures.
def aisle(name,rect,gain=1):cut(name,'mn65',rect,gain,1.68)
aisle('tabernacle',[(614,164),(672,161),(677,244),(618,245)],1.33)
aisle('leaf',[(608,103),(674,104),(673,124),(608,121)],1.3)
aisle('soldier',[619,222,663,346],1.17)
aisle('drape',[700,244,735,357],.99)
aisle('teacher',[137,374,183,466],1.04)
aisle('book',[213,377,252,468],1.1)
aisle('flowers',[(609,362),(686,363),(686,399),(610,398)],1.64)
aisle('lower',[(613,400),(682,401),(673,433),(614,432)],1.8)
aisle('pin',[(679,137),(694,143),(692,239),(676,236)],1.3)
# The four crossing piers have a wider shaft and a characteristic
# hexagonal canopy. The pair beside the east window has no such roof.
def tib(name,rect,gain=1):cut(name,'ccs13L',rect,gain,1.35)
tib('cupola',[394,140,451,229],1.33)
tib('canopy',[1461,154,1509,229],1.36)
tib('latin',[399,227,448,336],1.08)
tib('other',[331,242,372,341],.99)
tib('tome',[1460,231,1503,338],1.12)
tib('hood',[1537,236,1576,335],.95)
tib('scrolled',[381,349,453,416],1.79)
tib('point',[455,139,466,252],1.36)
def ap(name,rect,gain=1):cut(name,'ccs12L',rect,gain)
ap('trefoil',[537,827,653,979],.83)
ap('east',[551,981,625,1142],.84)
ap('eastSide',[697,1001,751,1152],.93)
ap('west',[1283,974,1351,1142],1.01)
ap('shelf',[562,1148,644,1209],1.47)
ap('sprig',[545,1233,651,1281],1.78)
ap('jamb',[646,946,687,1177],.8)
ap('ogee',[1277,838,1353,925],1.21)
nave('return',[(635,1171),(690,1184),(676,1357),(609,1338)],.997,1.72)
nave('returnR',[(1251,1232),(1294,1236),(1295,1333),(1254,1342)],1.2,1.86)
if __name__=='__main__':finish(parts,'capitals',1024,True)
