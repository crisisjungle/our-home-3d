"""Duomo interior, presbytery photographs by Zairon (CC BY-SA 4.0).

Run with the same input directory and environment as marble.py. Distances
in the tables below are pixels in the cited 960 px or 500 px reference.
The new UVs can be inspected independently of the five source photographs.
"""
import cv2 as cv
import numpy as np
from photoplates import photo as load,warp,finish
def photo(n):return load('ccs%dL'%n)
def coord(n):
    return np.float32([1920./500,photo(n).shape[0]/(615 if n==21 else 673 if n==24 else 670)]) if n in (21,25,24) else np.float32([2,2])
def plane(n,a,w,h):
    x,y=coord(n)
    return warp('ccs%dL'%n,a,w,h,1920/x,photo(n).shape[0]/y)
def arc(n,origin,r,top,bottom,span,w,h):
    # Undo the foreshortening of the readable part of the curved drum.
    v,u=np.indices((h,w),np.float32)
    theta=(u/(w-1)-.5)*span
    x=origin+r*np.sin(theta)
    y=top[0]+(bottom[0]-top[0])*v/(h-1)+(top[1]+(bottom[1]-top[1])*v/(h-1))*(1-np.cos(theta))
    sx,sy=coord(n)
    return cv.remap(photo(n),x*sx,y*sy,cv.INTER_LANCZOS4)
parts=[
 ('stories',arc(23,490,294,(417,21),(481,22),1.89,1024,140),[1.12,1.11,1.04]),
 ('sermon',arc(23,487,298,(390,31),(418,21),1.58,802,54),1.08),
 ('soffit',arc(23,487,298,(480,22),(507,22),1.65,824,52),1.2),
 ('cover',arc(23,490,316,(77,40),(97,39),1.93,1024,42),1.16),
 ('canopy',plane(23,[(334,104),(447,103),(465,130),(417,139)],240,64),1.48),
 ('ambrose',plane(19,[253,312,300,424],94,224),.84),
 ('staff',plane(19,[651,307,704,424],106,234),.79),
 ('incense',plane(19,[338,351,382,438],88,174),1.36),
 ('wing',plane(19,[580,349,627,438],94,178),1.31),
 ('bracket',plane(23,[266,531,401,718],235,326),1.94),
 ('teacher',plane(23,[419,522,506,697],174,350),2.31),
 ('pedestal',plane(19,[255,426,293,514],76,176),1.44),
 ('kneel',plane(21,[248,363,273,442],92,302),1.46),
 ('crown',plane(19,[462,48,491,120],58,144),1.72),
 ('partner',plane(19,[414,173,446,215],64,84),.91),
 ('tablet',plane(21,[(290,457),(308,459),(307,500),(291,499)],74,155),1.36),
 ('relief',plane(21,[194,461,213,505],112,196),1.08),
 ('carving',plane(21,[355,459,365,496],44,159),1.25),
 ('flight',plane(21,[271,490,292,500],100,45),1.35),
 ('rose',arc(19,478,71,(248,13),(262,9),1.7,247,34),1.04),
 ('mould',arc(19,478,75,(217,12),(243,6),1.62,244,54),.95),
 # The centre rosette belongs to one of eight curved panels, bounded by ribs.
 ('redemption',plane(19,[447,143,509,217],128,152),[.89,.867,.79]),
 ('pillar',plane(19,[436,296,447,425],30,261),1.11),
 ('satin',plane(20,[(605,398),(627,395),(639,646),(592,645)],82,456),1.02),
 ('throne',plane(24,[(214,467),(233,467),(232,508),(215,507)],77,176),1.09),
 ('stand',plane(16,[(445,644),(515,644),(516,660),(445,658)],145,44),1.04),
 ('stair',plane(16,[(83,680),(331,675),(331,687),(91,692)],456,36),1.08),
 ('balcony',plane(24,[(283,503),(303,503),(303,527),(283,526)],95,93),1.04),
 ('ornament',plane(16,[(253,509),(353,519),(352,548),(255,537)],213,78),1.35),
 ('pilgrim',plane(20,[(482,404),(500,408),(500,479),(482,477)],51,178),1.49),
 ('front',plane(16,[(191,144),(313,208),(302,381),(183,348)],280,457),1.01),
 ('pipe',plane(16,[(416,262),(451,279),(446,465),(414,457)],110,389),1.08),
 ('balusters',plane(16,[(178,367),(339,408),(339,441),(179,402)],343,86),1.16),
 ('lintel',plane(16,[(196,101),(334,176),(331,202),(193,139)],314,79),1.19),
 ('port',plane(16,[(140,94),(186,139),(171,329),(137,293)],113,395),1.27),
 ('starboard',plane(16,[(351,221),(415,221),(412,382),(330,381)],167,343),.89),
 ('south',plane(25,[(27,173),(124,170),(137,403),(26,404)],350,648),.81),
 ('small',plane(25,[(417,104),(499,92),(499,336),(421,351)],254,617),1.39),
 ('case',plane(25,[(163,183),(248,122),(250,399),(165,422)],235,692),1.07),
 ('organwood',plane(25,[(119,549),(231,505),(232,594),(125,618)],286,186),1.49)
]
if __name__=='__main__':finish(parts,'choir',1536)
