"""Registered surface crops for 70087, III. nádvoří.

The year varies by source. Use Y19/Q67 and the municipal image for the
colour of the slate and plaster. Q37 retains the layout of the tile courses
on the small lower roof. Repeated areas are samples from the same surfaces.
"""
import argparse
import json
from vitus_castle_art import IPR
import cv2
import numpy as np
from vitus_royal_match import coord,wall,gallery,q67,project,LINES,MEDIA,HERE,SOUTH
from vitus_royal_match import q114, WEST_AXES, WEST_BAYS, RETURN_AXES, RETURN_BAYS
from vitus_west_art import photo,emit,fetch_and_verify

SOURCES={**json.loads((HERE/'vitus_exterior_media.json').read_text()),**MEDIA}
def warp(pic,uv):
    return cv2.remap(pic,np.float32(uv),None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)

def tiles():
    # Q37 full frame. A 1.388 x 3.38 m plan strip clear of the
    # dormers and flue shadows contains 7 x 13 courses. This part
    # survives in the colour orthophoto between the two zinc valleys.
    cam=gallery('q37')[0]
    v,u=np.mgrid[.31:3.69:.0125,11.9:13.288:.0125]
    a=coord[6](0,0)
    world=a+(coord[6](1,0)-a)*u[...,None]-(coord[6](0,0,1)-a)*v[...,None]
    world[...,1]=90.08+.753*v
    return warp(photo(SOURCES,'q37'),project(cam,(1920,1275),world))

def terrace():
    # Above the curved portico, world Y=76.997. This strip covers two
    # roof panel joints without the statues, balusters, flag or pole.
    d,u=np.mgrid[4.055:.935:-.025,37.363:42.44:.025]
    a=coord[6](0,0)
    world=a+(coord[6](1,0)-a)*u[...,None]+(coord[6](0,0,1)-a)*d[...,None]
    world[...,1]=76.997
    return warp(photo(SOURCES,'q37'),project(gallery('q37')[0],(1920,1275),world))

def stack():
    # Staining and vertical gradient on the wider of the two-light wood
    # flues. This narrow strip excludes the sheet flashing and the sky.
    u,v=np.meshgrid(np.linspace(0,1,60),np.linspace(0,1,118))
    return warp(photo(SOURCES,'q105'),np.stack([589+31*u+15*v,710-7*u+95*v],-1))

def slate():
    # Y19 above the presidential windows. The leading edge slopes by
    # 40 px over the 307 px sample, with dark diagonal sheet joints.
    u,v=np.meshgrid(np.linspace(0,1,311),np.linspace(0,1,166))
    return warp(photo(SOURCES,'y19'),np.stack([256+291*u-19*v,50+41*u+121*v],-1))

def facade(k,pic,scale=32):
    w=np.linalg.norm(np.subtract(*LINES[k]))
    x,h=np.meshgrid(np.linspace(0,w,round(w*scale)),np.linspace(89.96,72.17,round(17.79*scale)))
    world=np.stack([wall(k,i,0) for i in x[0]])[None]+h[...,None]*[0,1,0]
    return warp(pic,project(q67()[0],(1920,1282),world))

def south(pic):
    # Q67. Warp each return within the splayed bay separately and carry
    # the parallel billet courses through the shared corner. Visitors
    # obscure one sill. Its neighbour is visible on the same facade.
    x,h=np.meshgrid(np.linspace(0,25.097,804),np.linspace(89.96,72.17,570))
    m=np.array(SOUTH)
    along=[0,1.449,5.63,6.165,7.19,8.987,10.95,12.52,12.946,15.878,18.867,21.835,24.31,25.097]
    px=np.interp(x,along,[831,861,919,930,944,974,1008,1025,1047,1097,1155,1211,1252,1263])
    top=np.interp(x,along,[638,637,631,629,622,621,618,620,619,615,611,606,604,604])
    bot=np.interp(x,[0,8.987,21.835,25.097],[976,978,981,981])
    levels=[top,*[np.interp(x,m[:,0],m[:,i]) for i in (2,3,4)],bot]
    levels[1]+=np.interp(x,[0,12.,25.097],[-5,-5,-8])
    edges=[89.96,87.88,83.79,79.098,72.17]
    py=np.zeros_like(x)
    for i,(a,b) in enumerate(zip(edges,edges[1:])):
        py+=(levels[i]+(levels[i+1]-levels[i])*(h-a)/(b-a))*((h<=a)&(h>b-1e-6))
    uv=np.stack([px,py],-1)
    # Remove the temporary bench and person occlusions by sampling the
    # same sill and adjacent uninterrupted footing. Benches are in 3D.
    for a,b,lo,du in [(1177,1229,942,56),(889,943,961,-189),(949,997,960,-133)]:
        mask=(px>a)&(px<b)&(py>lo)
        uv[mask,0]-=du
        if du<0:uv[mask,1]+=3.
    return warp(pic,uv)
def monument(back=False):
    # Exclude the edge bevels, crown and the people at its base.
    # Q67 is the shaded face. Q52 looks back from the other side.
    u,v=np.meshgrid(np.linspace(0,1,96),np.linspace(0,1,800))
    if back:
        px=194+35*u-v*(160.-9*u)
        py=669+9*u+526*v
    else:
        px=307+61*u-v*(26.-23*u)
        py=161+8*u+782*v
    return warp(photo(SOURCES,'q52'if back else 'q67'),np.stack([px,py],-1))

def cross(k,pic,cam):
    # Rectify the 2019 exposure at 43 px/m. Compensate for small local
    # departures from a single municipal wall at the three sill heights.
    a=WEST_AXES if k==0 else RETURN_AXES
    labels=WEST_BAYS if k==0 else RETURN_BAYS
    hs=[87.88,83.79,79.098]
    uv=np.array([[wall(k,x,y)for y in hs]for x in a])
    error=np.array(labels)-project(cam,(1920,1440),uv)
    w=np.linalg.norm(np.subtract(*LINES[k])) if k==2 else 52.
    u,h=np.meshgrid(np.linspace(0,w,round(w*43)),np.linspace(89.96,72.17,765))
    xyz=np.stack([wall(k,x,0.)for x in u[0]])[None]+h[...,None]*[0,1,0]
    delta=np.empty((*h.shape,2))
    for c in [0,1]:
        offsets=np.array([np.interp(u[0],a,error[:,i,c])for i in range(3)])
        for j,y in enumerate(h[:,0]):
            i=0 if y>hs[1]else 1
            t=np.clip((y-hs[i])/(hs[i+1]-hs[i]),-.145,1.332)
            delta[j,:,c]=offsets[i]+t*(offsets[i+1]-offsets[i])
    return warp(pic,project(cam,(1920,1440),xyz)+delta)

def west():
    # Remove umbrellas, visitors and the lectern from the rectified
    # sill zone. Retain the alternating solid panels and the two
    # distinct sequences of barred and unbarred ground-floor windows.
    im=photo(SOURCES,'q114')
    q=q114()[0]
    long,turn=[cross(k,im,q) for k in [0,2]]
    # Resample the centres and side margins separately. Keeping the
    # neighbouring reveals as boundaries avoids visible offsets where
    # a closer person obscures both the grille and the foot.
    def window(src,left,right,centre):
        idx=np.interp(np.linspace(0,1,right-left),[0,.13,.87,1],
                      [centre-51,centre-39,centre+39,centre+51])
        return src[:,np.rint(idx).astype(int)]
    cleanlong=long.copy()
    blank=window(long,0,124,669)
    blank[655:,:16]=blank[655:,105:121][:,::-1]
    for i,(x,c) in enumerate(zip(WEST_AXES,[789,666,666,789,537,666,789,666,789,666,1320,1320,1612,1320,1320,1320,1320])):
        l,r=round(x*43)-62,round(x*43)+62
        strip=window(long,0,124,c).copy()
        if c in [789,1320]:strip[693:]=blank[693:]
        if c==666:strip[655:,:16]=blank[655:,:16]
        if c==537:
            strip[632:,:29]=blank[632:,:29]
            strip[632:,95:]=blank[632:,95:]
        if c==1612:
            strip[676:]=window(long,0,124,537)[676:]
            strip[676:,:29]=blank[676:,:29]
            strip[676:,95:]=blank[676:,95:]
        a=0 if l<0 else l
        cleanlong[575:,a:r]=strip[575:,a-l:]
    # Inter-bay strips below eye level. Restore the photographed
    # pilasters, except at the centres of the four copper downpipes.
    mid=long[622:,301:313]
    for x,x1 in zip(WEST_AXES,WEST_AXES[1:]):
        l,r=round(x*43)+62,round(x1*43)-62
        if r<=l:continue
        idx=np.rint(np.linspace(0,mid.shape[1]-1,r-l)).astype(int)
        cleanlong[622:,l:r]=mid[:,idx]
    for x in [204,726,1248]:
        cleanlong[576:,x-6:x+6]=long[576:,x-6:x+6]
    for x in [1491,1640]:
        cleanlong[531:679,x:x+35]=long[531:679,x:x+35]
        cleanlong[679:703,x:x+35]=long[668:676,x:x+35].repeat(3,axis=0)
    cleanturn=turn.copy()
    cleanturn[:,0:63]=turn[:,64:78].repeat(5,axis=1)[:,:63]
    # At the arch, the lower panel is hidden behind a parasol. Continue
    # the same leaf below its transom. Lower light frames have the
    # alternation of blind panels and open windows verified in Y31.
    cleanturn[628:,0:92]=turn[628:,320:338].repeat(6,axis=1)[:,:92]
    cleanturn[657:,92:245]=turn[656:637:-1,92:245].repeat(6,axis=0)[:108]
    cleanturn[636:,245:336]=turn[636:,319:340].repeat(5,axis=1)[:,:91]
    cleanturn[589:,638:747]=turn[589:,374:483]
    cleanturn[589:,747:882]=turn[589:,372:507]
    cleanturn[589:,882:]=cleanlong[589:,round(3.19*43)-58:round(3.19*43)]
    # Continue the natural stone plinth down below the modelled
    # terrain so no photographed pavement remains on the plaster.
    cleanturn[720:,:90]=cleanturn[709:720,:90].repeat(5,axis=0)[:45]
    cleanturn[720:,245:495]=cleanturn[709:720,245:495].repeat(5,axis=0)[:45]
    cleanturn[720:,621:]=cleanturn[709:720,621:].repeat(5,axis=0)[:45]
    cleanlong[722:]=cleanlong[710:721].repeat(4,axis=0)[:43]
    return cleanlong[:,:2218],cleanturn

def main():
    pic=photo(SOURCES,'q67')
    roof=photo(SOURCES,'y25')
    north=photo(SOURCES,'y19')
    # Reeds and dark inset boards of the two types of dormer fronts.
    long,turn=west()
    door=cv2.imread('vri/palace/pWest.png')
    if door is None:raise ValueError('Run vitus_royal_ipr.py in scratch first')
    parts=[
        ('courtPassage','ipr','image','Surveyed lower western recesses beyond the obelisk',door[437:588,1514:1856],96),
        ('courtWest','q114','image','First 51.58 m of the west wing including the reflected Old Provostery',long,95),
        ('courtReturn','q114','image','South end of the west wing, barred gate and alternating blocked windows',turn,95),
        ('graniteFoot','q67','image','Dark polished granite footing, unobstructed section',pic[980:1034,225:345],95),
        ('graniteFront','q67','image','Shaded stone face of the tapered granite obelisk',monument(),95),
        ('graniteSouth','q52','image','Granite shaft from the sunlit opposite side',monument(True),95),
        ('courtPlaster','q105','image','Cream chimney render, rectified below the flashing',stack(),96),
        ('courtTile','q37','image','Rectified red roof below the gallery, repeated tile courses',tiles(),99),
        ('courtTerrace','q37','image','Presidential balcony decking, two panel joints clear of the flag and railing',terrace(),97),
        ('courtSlate','y19','image','Diagonal sheets and exposed joints on the south wing',slate(),98),
        ('courtDormer','y25','image','Low window below the west clay dormer and the cream reveal',roof[514:557,786:840],98),
        ('courtEye','y19','image','Oval dormer vent in patinated metal and timber reveal on the slate',north[235:302,316:401],97),
        ('courtSouth','q67','image','Splayed bay and its seven axes with wooden door pair',south(pic),96),
        ('courtLights','q67','image','Junction of the red and grey roofs with narrow stair lights',facade(4,pic),96),
    ]
    emit('royal',{'ipr':IPR,**SOURCES},parts,'Pražský hrad · Nový královský palác. Architectural crops and rectifications, adapted under the indicated licences.')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    fetch_and_verify({k:SOURCES[k] for k in ['q37','q67','q105','q114','q52','y19','y25']},parser.parse_args().fetch)
    main()
