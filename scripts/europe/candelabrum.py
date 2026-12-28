"""Trivulzio candelabrum. Measure detail plates at width 625 with no crop.
All image-derived tiles retain their own licence in plates.json.
Run with the same photo cache as photoplates.py.
"""
from photoplates import warp,finish,out
import cv2 as cv
import numpy as np
tiles=[]
def fragment(role,n,area,size,gain=1):
    tiles.append((role,warp('can%dL'%n,area,*size,625),gain))
fragment('collar',56,[229,486,373,580],(420,276),1.07)
fragment('drum',56,[232,287,352,355],(348,192))
fragment('reed',56,[(274,589),(329,589),(334,670),(277,680)],(168,250),1.14)
fragment('cord',56,[(336,131),(367,144),(331,258),(306,253)],(96,374),1.14)
fragment('leaf',56,[165,655,281,731],(324,212),1.04)
fragment('armlet',60,[223,336,249,373],(87,111),1.07)
fragment('tray',60,[86,146,145,182],(181,111),1.18)
fragment('chest',57,[225,0,372,168],(347,398),1.29)
fragment('goldStone',57,[(391,374),(585,226),(629,343),(433,482)],(470,282))
fragment('edge',57,[(414,269),(603,122),(615,159),(408,317)],(390,93))
fragment('openwork',61,[6,2,543,629],(504,582),1.06)
fragment('knot',61,[135,627,364,765],(277,168))
fragment('arabesque',60,[293,706,347,759],(163,161),1.03)
fragment('neck',60,[258,688,282,758],(71,213),1.10)
fragment('wing',60,[(194,774),(244,776),(228,843),(193,815)],(151,186),1.13)
fragment('head',64,[199,64,368,247],(367,396),1.22)
fragment('tuft',64,[104,103,223,263],(235,307),1.12)
fragment('boy',63,[124,119,242,265],(240,300),1.19)
fragment('lion',64,[109,69,479,369],(443,363),1.15)
fragment('faces',63,[124,72,506,367],(453,354),1.12)
fragment('foot',63,[149,302,457,354],(420,67))
fragment('feathers',60,[(146,759),(181,739),(200,788),(168,800)],(110,164),1.48)
# Small bas-relief displacement maps from local tone. The extrusion is
# approximate: it cannot recover cast relief hidden by the frontal light.
grids=[]
for key in ['openwork','arabesque','lion','faces','head','tuft','boy','collar','goldStone']:
    img=next(rgb for tag,rgb,_ in tiles if tag==key)
    tone=cv.resize(cv.cvtColor(img,cv.COLOR_RGB2GRAY),(37,37),interpolation=cv.INTER_AREA).astype(float)
    high=tone-cv.GaussianBlur(tone,(9,9),2.5)
    grids.append(np.uint8(np.clip((.72*tone+high)*1.3,0,255))[::-1])
(out/'emboss.bin').write_bytes(np.stack(grids).tobytes())
finish(tiles,'candles',1536,True)
