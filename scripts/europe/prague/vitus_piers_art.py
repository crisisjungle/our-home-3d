"""Crossing photographs. Controls refer to a width of 960 except N10.

Each pair stays on its own CC BY-SA 2.0 plate. The body, base and nimbus
are sampled independently. Masks for hardware and robes live in piers.js.
"""
import argparse
import cv2
import numpy as np
from vitus_north_art import rectify
from vitus_west_art import emit,fetch_and_verify,photo,HERE,json

MEDIA=json.loads((HERE/'vitus_piers_media.json').read_text())
PAIRS={
 'c9':('SE',(284,80,694,550)),
 'c10':('NE',(152,690,706,1232)),
 'c11':('NW',(162,600,809,1230)),
 'c12':('SW',(140,590,824,1150)),
}

def plates():
    rows=[]
    for file,(direction,bounds) in PAIRS.items():
        img=photo(MEDIA,file)
        x,y,w,h=[round(i*img.shape[1]/960) for i in bounds]
        tile=img[y:h,x:w]
        scale=min(.88,990/tile.shape[1])
        tile=cv2.resize(tile,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
        rows.append(('pier'+direction,file,'image','Two figures and consoles on '+direction+' pier, cropped for profile UVs',tile,88))

    # The south-west portrait has a second, orthogonal view in N7.
    img=photo(MEDIA,'n7')
    rows.append(('pierDrape','n7','image','South-west figure from the south, robe and corbel profile',img[1246:1623,178:305],96))
    img=photo(MEDIA,'n10')
    shields=rectify(img,3840,[(2972,1324),(3099,1324),(3238,1793),(3106,1793)],154,568)
    rows.append(('pierArms','n10','image','Three arms east of the crossing, perspective correction',shields,96))
    img=photo(MEDIA,'c15')
    shrine=rectify(img,960,[(382,1),(576,1),(586,841),(378,841)],430,1640)
    shrine=np.uint8(np.clip(shrine*np.array([.78,1.04,1.27]),0,255))
    rows.append(('pierMadonna','c15','image','Canopy, painted figure and bracket on the corner, cropped and straightened',shrine,94))
    v=rectify(img,960,[(649,918),(753,896),(771,1178),(671,1188)],231,582)
    v=np.uint8(np.clip(v*np.array([.878,1.07,1.208]),0,255))
    rows.append(('pierRelief','c15','image','Stone figure on the west return, perspective correction',v,94))
    # D1 preserves the left-hand lion, washed out in D6.
    img=photo(MEDIA,'d1')
    arms=rectify(img,1920,[(496,1060),(756,1162),(759,1366),(492,1266)],379,246)
    arms=np.uint8(np.clip(arms*np.array([.81,.843,.892]),0,255))
    rows.append(('pierHeraldry','d1','image','South crossing arms, perspective and exposure correction',arms,94))
    return rows

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--fetch',action='store_true')
    fetch_and_verify(MEDIA,parser.parse_args().fetch)
    emit('piers',MEDIA,plates(),'Prague · St Vitus Cathedral · crossing, per-image licences retained')
