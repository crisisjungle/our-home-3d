"""Small material plates for St Vitus facing the Third Courtyard.

Run from the same scratch area as vitus_castle_art.py. Use --fetch only
to recover missing images. U6 and U20 are separate exposures. Controls
refer to the larger U6, 5100 x 3825 and U20, 4200 x 2804.
"""
import argparse
import cv2
import numpy as np
from vitus_square import MEDIA
from vitus_west_art import emit,photo,fetch_and_verify,LICENSES

LICENSES['Unsplash License']='https://unsplash.com/license'


def ashlar():
    # The lowest 1.5 m is hidden by people, temporary signage and the
    # freestanding grille. Extend a nearby stone course only to the sill,
    # and continue the unlit doorway. Do not create a second doorway.
    pic=photo(MEDIA,'u6hi')
    u,v=np.meshgrid(np.arange(2200,3160),np.arange(1840,2610))
    s=u.copy()
    t=v.copy()
    center=(u>=2610)&(u<2992)
    outside=center & ((u<2766)|(u>2812))
    mask=outside & (v>2493)
    poster=outside & (u>2850)&(v>2466)
    t[mask|poster]=2493-np.mod(np.abs(v[mask|poster]-2493),38)
    s[mask|poster]=2627+np.mod(np.abs(u[mask|poster]-2627),102)
    doorway=center & ~outside & (v>2494)
    s[doorway]=2775+np.mod(u[doorway],28)
    t[doorway]=2484+np.mod(v[doorway],10)
    # Keep the small historic iron grille under the blind bay as
    # freestanding geometry. Do not project the foreground onto the stone.
    blind=(u<2501)&(v>2448)
    s[blind]=2245+np.mod(u[blind],168)
    t[blind]=2420+np.mod(v[blind],21)
    for lo,hi,top,safe,width in [(2501,2610,2495,2516,78),(2992,3160,2505,3013,81)]:
        mask=(u>=lo)&(u<hi)&(v>top)
        s[mask]=safe+np.mod(u[mask]-safe,width)
        t[mask]=top-6-np.mod(v[mask]-top,32)
    img=pic[t,s].astype(float)
    # Pencil highlights are already present on the west return. Reduce
    # only sunlit midtones before the municipal Lambert shader.
    luma=np.mean(img,axis=2)
    gain=1.04-.15*np.clip((luma-119)/117,0,1)
    return np.clip(img*gain[:,:,None],0,255).astype('u1')


def returns():
    # Three narrow, foreshortened returns of the south tower. The view
    # across the court in U20 sees these sides better than U6.
    img=photo(MEDIA,'u20hi')
    out=[]
    uv=np.float32([[3,0],[188,0],[188,551],[3,551]])
    for poly,level in [
        ([[1590,2137],[1668,2141],[1682,2632],[1592,2639]],1.36),
        ([[1883,2156],[1968,2135],[1980,2461],[1889,2461]],1.16),
        ([[2282,2158],[2364,2140],[2389,2459],[2303,2462]],1.24)]:
        m=cv2.getPerspectiveTransform(np.float32(poly),uv)
        strip=cv2.warpPerspective(img,m,(192,552),flags=cv2.INTER_CUBIC)
        # Side exposures are late-afternoon and significantly warmer than U6.
        # Transfer only the average cast. Retain the recorded sun shade.
        norm=np.float32([1.27,1.045,.808])
        out.append(np.clip(strip.astype(float)*level*norm,0,255).astype('u1'))
    return np.hstack(out)


def grating():
    pic=photo(MEDIA,'y9')
    src=np.float32([[642,905],[946,897],[951,1090],[647,1097]])
    dst=np.float32([[0,0],[383,0],[383,241],[0,241]])
    m=cv2.getPerspectiveTransform(src,dst)
    return cv2.warpPerspective(pic,m,(384,242),flags=cv2.INTER_CUBIC)


def gate():
    # Lower shafts, the blind arcading on the return and bronze lattice.
    # Do not include heads at y >= 2505 in the unoccluded guide strips.
    return photo(MEDIA,'u6hi')[2225:2505,3095:3655].copy()


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--fetch',action='store_true')
    opt=p.parse_args()
    fetch_and_verify({k:MEDIA[k]for k in ('u6hi','u20hi','y9','q52')},opt.fetch)
    emit('square',MEDIA,[
      ('southAshlar','u6hi','image','South tower, blind niche, pointed window and threshold. Registered crop. Foreground removed at plinth.',ashlar(),96),
      ('southReturns','u20hi','image','Three receding faces beside the Golden Gate, rectified and balanced.',returns(),95),
      ('coveredGrille','y9','image','Covered excavation 71185. One grille bay, inclined metal lip, pier and openwork. CC BY-SA 3.0 adaptation.',grating(),96),
      ('gateBronze','u20hi','image','Golden Gate. Visible fragments of bronze grille and inner door.',photo(MEDIA,'u20hi')[2440:2633,2460:2790].copy(),98),
      ('goldenAshlar','u6hi','image','Golden Gate. Lower shafts, returns and blind arcading.',gate(),96),
    ],'Prague Castle · St Vitus · south tower facing the Third Courtyard\nAdapted details, not complete photographs. Source images identified below.')

if __name__=='__main__':main()
