"""Spandrels, two side niches, capitals, shafts, and Virgin in the Tarchetta.
Control points in Dall'Orto close-up and full view. Relief heights are
estimates. Keep stone joints on their respective planes, not on the figures.
"""
from photoplates import warp,finish
parts=[]
def cut(key,xy,width,height,gain=1.0,source='ed0L',w=576):
    parts.append((key,warp(source,xy,width,height,w),gain))
cut('pilL',[(66,182),(91,182),(78,371),(44,373)],111,614,1.16)
cut('pilR',[(467,179),(493,179),(519,363),(485,363)],111,614,1.16)
cut('colL',[(163,176),(192,176),(188,368),(155,368)],112,625,1.13)
cut('colR',[(367,175),(394,176),(407,365),(375,365)],112,625,1.14)
cut('cpl',[155,140,202,173],158,110,1.18)
cut('cpr',[357,139,405,173],158,110,1.18)
cut('acanthus',[(74,94),(487,88),(490,118),(73,124)],1304,96,1.06)
cut('dentils',[(68,84),(494,78),(494,89),(68,94)],1176,32,1.08)
cut('frieze',[(175,1),(375,0),(385,41),(166,45)],698,144,1.25)
cut('step',[(143,50),(408,47),(401,69),(151,72)],850,68,1.17)
cut('domeL',[100,195,152,231],172,117,1.23)
cut('domeR',[404,192,458,227],172,117,1.23)
cut('left',[97,211,154,333],188,402,1.14)
cut('right',[408,209,457,327],165,390,1.16)
cut('baseL',[106,334,139,364],108,96,1.03)
cut('baseR',[423,327,458,358],108,96,1.03)
cut('marble',[(45,455),(66,453),(65,480),(44,485)],62,95,1.55)
cut('virgin',[(209,166),(348,165),(354,389),(211,390)],456,744,.973)
cut('plinth',[(77,458),(97,458),(98,526),(76,526)],86,286,1.12,'ed1L',439)
cut('base',[(72,546),(357,540),(362,594),(71,594)],1124,198,.715,'ed1L',439)
cut('side',[(104,456),(136,456),(136,524),(103,524)],135,284,1.21,'ed1L',439)
cut('band',[(87,533),(354,529),(355,536),(88,540)],992,28,1.03,'ed1L',439)
cut('slab',[(500,335),(511,335),(512,371),(500,371)],35,108,.96,'im52L',694)
cut('tablet',[(236,332),(287,332),(287,376),(234,376)],148,132,1.00,'im52L',694)
cut('tabletR',[(460,332),(514,332),(516,377),(462,377)],148,132,1.00,'im52L',694)
finish(parts,'tarchetta',1792,True)
# A single carved face. Heights for each overlapping fold are summed, so
# the Child stands clear of the mantle, the plinth and the round pedestal.
import cv2 as cv
import numpy as np
from photoplates import out
depth=np.zeros((410,251),np.float32)
def fold(outline,weight,radius):
    mask=np.zeros_like(depth,dtype=np.uint8)
    cv.fillPoly(mask,[np.array(outline)],255)
    d=cv.distanceTransform(mask,cv.DIST_L2,5)
    depth[:]+=cv.GaussianBlur(np.sqrt(np.minimum(1,d/radius)),(7,7),1.1)*weight
fold([(63,409),(56,301),(52,229),(56,165),(67,101),(95,80),(119,54),(138,55),(151,59),(163,75),(160,96),(136,110),(161,184),(144,228),(152,288),(123,351),(122,402)],126,31)
fold([(116,74),(139,64),(159,71),(155,94),(134,106),(121,99)],72,16)
fold([(114,122),(96,108),(97,96),(133,118),(144,99),(158,91),(171,105),(173,124),(155,132),(161,167),(152,213),(181,238),(184,251),(165,242),(133,218),(133,169),(137,139)],100,14)
fold([(67,116),(76,103),(92,105),(90,153),(135,159),(162,170),(162,180),(128,176),(79,183),(67,173)],118,18)
fold([(67,357),(75,204),(128,183),(122,219),(84,372),(92,406),(78,409)],49,18)
fold([(140,375),(141,349),(152,281),(149,255),(197,254),(191,279),(198,376),(210,387),(211,406),(110,407),(123,380)],92,22)
fold([(113,389),(211,388),(214,407),(111,408)],50,5)
(out/'tarchetta.bin').write_bytes(np.uint8(np.clip(cv.resize(depth,(79,127),interpolation=cv.INTER_AREA)[::-1],0,255)).tobytes())
