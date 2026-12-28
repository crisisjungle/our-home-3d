"""Rectified extracts of the two registered photographs of 603/15.

Run southRow_ipr.py and southRow_match.py first. Work from the Prague
scratch directory. No movie pixels or generated facades are used.
"""
import json
import cv2
import numpy as np
from southRow_match import solve,seg,project,MEDIA,OUT
from vitus_west_art import LICENSES,photo,fetch_and_verify
from vitus_castle_art import IPR
from southRow_paving import paving,sett_coursing

META=json.loads((OUT/'stations.json').read_text())

def reproject(k,cam,image,columns,top,bottom,work):
    a,b=META['limits'][k]
    h=round(columns*(top-bottom)/(b-a))
    base=seg[k](0,0,META['offset'][k])
    u=np.linspace(a,b,columns)
    y=np.linspace(top,bottom,h)
    # Between the current-day facade plane and the deep setback the
    # far window corners sample the neighbouring one-pixel edge.
    if k==0:
        x=np.interp(u,[a,1.4,7.7,11.56,16.14,b],[.156,1.4,7.71,11.55,16.12,b-.083])
        world=base+(seg[k](1,0)-seg[k](0,0))*x[:,None]
    elif k==2:
        x=np.interp(u,[a,1.379,4.882,b],[.177,1.345,4.845,7.535])
        world=base+(seg[k](1,0)-seg[k](0,0))*x[:,None]
    else:
        world=base+(seg[k](1,0)-seg[k](0,0))*u[:,None]
    xyz=world[None]+y[:,None,None]*[0,1,0]
    xy=project(cam,xyz)*image.shape[1::-1]/np.array(work)
    plate=cv2.remap(image,np.float32(xy),None,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
    return plate,u,y

def front(cam,pic):
    panel,u,y=reproject(0,cam,pic,2016,28.1,12.08,(1200,887))
    # The six-globe lamp is a separate MHMP object. Recover the
    # uninterrupted wall just above the last arch from the neighbouring
    # unobstructed segment. The sign ends to its left.
    keep=(u>14.24)&(u<16.78)
    cols=np.flatnonzero(keep)
    rows=np.flatnonzero(y<12.95)
    panel[rows[:,None],cols]=panel[rows[:,None],np.rint(np.interp(u[keep],[14.24,16.78],[938,1044])).astype(int)]
    return panel

def shop(cam,pic):
    panel,u,y=reproject(2,cam,pic,928,29.74,8.24,(1200,887))
    # At the taller setback pediment, S7 still has a small residual
    # shear after rectification. Re-centre the two scrolls, louvres
    # and circular attic aperture on their individual traced axes.
    # Preserve the lower face and every 3-D survey coordinate.
    keep=y>=24.352
    us=np.interp(u,[.16434,.427,.645,.929,1.251,1.699,3.55,6.036,6.927,7.40385],
         [-.269,-.038,.184,.573,.928,1.371,3.437,5.914,7.061,7.336])
    ys=np.interp(y[keep],[24.352,25.40,26.77,27.586,28.321,29.524,29.74],
         [24.352,25.405,26.74,27.68,28.348,29.683,29.74])
    p=seg[2](0,0,META['offset'][2])+us[:,None]*(seg[2](1,0)-seg[2](0,0))
    xyz=p[None]+ys[:,None,None]*[0,1,0]
    xy=project(cam,xyz)*pic.shape[1::-1]/np.array([1200,887])
    top=cv2.remap(pic,np.float32(xy),None,cv2.INTER_LANCZOS4)
    weight=np.clip((y[keep]-24.352)/.573,0,1)[:,None,None]
    panel[keep]=np.uint8(panel[keep]*(1-weight)+top*weight)
    # The two portable planters near the black panel obscure the wall
    # behind them. Continue its visible stone footing from the left end.
    cols=np.flatnonzero((u>5.717)&(u<6.938))
    rows=np.flatnonzero(y<9.248)
    src=np.rint(np.interp(u[cols],[5.717,6.938],[257,314])).astype(int)
    panel[rows[:,None],cols]=panel[rows[:,None],src]
    return panel

def inlay(pic,roof):
    # The lower edge of S7 preserves four complete crosses in strongly
    # foreshortened perspective. Coordinates were measured at 3x across,
    # 6x down relative to [2860,2740] in the 3840×2839 original. The
    # long edges record the grain and the measured dark double border.
    # Take the local contrast only. IPR determines actual hue, exposure,
    # dimensions, placement and the broad rows between the groups.
    lines=[[(531,142),(1173,198)],[(464,227),(1133,284)],[(390,326),(1092,381)],
           [(310,440),(1044,498)],[(229,545),(989,609)]]
    courses=sett_coursing(roof)
    w=len(courses)
    samples=[]
    target=np.float32([[0,0],[w,0],[w,w],[0,w]])
    for edge,next_edge in zip(lines,lines[1:]):
        corners=np.float32(np.array(edge+next_edge[::-1])/[3,6]+[2860,2740])
        hom=cv2.getPerspectiveTransform(corners,target)
        tile=cv2.warpPerspective(pic,hom,(w,w),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        grey=cv2.cvtColor(tile,cv2.COLOR_BGR2GRAY).astype('f4')
        level=cv2.GaussianBlur(grey,(0,0),16.)
        scale=np.clip((grey-level)/np.maximum(level,39.),-.59,.59)
        # Local variation across each individual sett in S7. Only
        # horizontal texture is resolved at the steep camera angle.
        high=grey-cv2.GaussianBlur(grey,(13,1),1.76)
        tone=cv2.resize(high,(24,24),interpolation=cv2.INTER_AREA)
        tone=cv2.resize(tone,(w,w),interpolation=cv2.INTER_NEAREST)
        samples.append(courses+61*scale+np.clip(1.463*high+2.733*tone,-17.,17.))
    mosaic=np.block([samples[:2],samples[2:]])
    # Also keep a small repeat of the broken stone texture between
    # two frame lines: this never changes the double border or cross.
    patch=cv2.cvtColor(pic[2770:2834,3055:3158],cv2.COLOR_BGR2GRAY).astype('f4')
    grain=patch-cv2.GaussianBlur(patch,(9,1),1.646)
    grain=cv2.resize(grain,(w,w),interpolation=cv2.INTER_CUBIC)
    grain=np.block([[grain,grain[:,::-1]],[grain[::-1],grain[::-1,::-1]]])
    grain=.55*grain+.45*grain.T
    return np.uint8(np.clip(np.dstack([mosaic, mosaic,128.+3.14*grain]),0,255))

def detail(cam,pic,scan):
    # Material parts from the 2020 photograph only. 2013's sign and
    # the umbrellas carried by people in that view do not appear here.
    west,_,_=reproject(0,cam,pic,2260,12.806,7.81,(1200,887))
    lane,_,_=reproject(3,cam,pic,992,13.02,8.325,(1200,887))
    parts={
        'inlay':inlay(pic,scan),
        'smooth':west[58:223,868:997],
        'flue':pic[480:657,2546:2598],
        'course':west[300:369,430:539],
        'base':west[389:441,429:535],
        'toe':west[496:551,2079:2250],
        'digits':west[80:102,1413:1446],
        'paint':lane[165:187,477:647],
        'oak':lane[126:332,330:391],
        'display':lane[153:328,757:827],
        'rear1':pic[2501:2604,407:487],
        'rear2':pic[2468:2626,654:837],
        'rear3':pic[2451:2494,1106:1284],
        'rear4':pic[2450:2588,1999:2073],
        'gold':pic[2478:2515,1796:1838],
        'wc':pic[2224:2257,1869:1946],
        'edge':pic[2418:2462,5:432],
        'reverse':pic[2460:2487,349:404],
        'endName':pic[2351:2395,706:817],
        'endLogo':pic[2406:2428,726:817],
        'canopy':pic[2284:2324,1555:1766],
        'seat':pic[2641:2694,404:451],
        'flowers':pic[2650:2670,3302:3364],
        'vase':pic[2692:2736,3326:3413]
    }
    # Keep enough repeated edge texels between regions to avoid
    # colour bleed on the smaller lettering when mipmapping.
    w=768
    pad=6
    image=np.zeros((1024,w,3),'u1')
    places={}
    x=y=h=0
    for name,a in sorted(parts.items(),key=lambda item:-len(item[1])):
        dx,dy=a.shape[1]+2*pad,a.shape[0]+2*pad
        if x+dx>w:
            x=0
            y+=h
            h=0
        image[y:y+dy,x:x+dx]=cv2.copyMakeBorder(a,pad,pad,pad,pad,cv2.BORDER_REPLICATE)
        places[name]=[x+pad+.5,y+pad+.5,x+dx-pad-.5,y+dy-pad-.5]
        x+=dx
        h=max(h,dy)
    image=image[:y+h]
    coords={k:np.round(np.array(box)/[w,len(image),w,len(image)],7).tolist()for k,box in places.items()}
    (OUT/'parts.json').write_text(json.dumps(coords,indent=2)+'\n')
    return image

def main():
    fetch_and_verify(MEDIA,False)
    _,c,e=solve()
    photo0=photo(MEDIA,'t603')
    photo1=photo(MEDIA,'t603e')
    side,u,y=reproject(3,e,photo1,944,24.686,11.35,(720,960))
    # The shop sign projecting from Celetná changed between the two
    # dates. Only use 2013 for the high windows and the street plaques.
    turn,_,_=reproject(1,e,photo1,389,24.686,12.67,(720,960))
    # 2013 shows only the east half of the wall returning to the shop.
    # The blank plaster left of its single window is out of the frame.
    # A projection of the shop wall blocks most of the lower pane.
    # Keep the photographed far leaf, reflect it about the mullion.
    turn[592:813,171:220]=turn[592:813,269:220:-1]
    turn[:,:153]=turn[:,331:344].repeat(12,axis=1)[:,:153]
    turn[592:813,153:171]=turn[592:813,334:340].repeat(3,axis=1)
    # The projecting sign and doorway heads are built separately.
    # Do not bake their differing 2013 silhouettes on the 2020 wall.
    side[853:928,333:521]=side[853:928,550:644].repeat(2,axis=1)
    side[928:]=side[918:923].repeat(9,axis=0)[:side.shape[0]-928]
    scan=cv2.imread('south/top.png')
    if scan is None:raise ValueError('Missing IPR projection')
    walk=paving(scan)
    roof=scan[135:989,219:1043]
    plates=[
        ('court','t603','Square facade, seven window axes and the attic screens',front(c,photo0),95),
        ('shop','t603','Setback wall, arched shop entrance, street name and shield',shop(c,photo0),95),
        ('returnWall','t603e','Window on the narrow return above the side arch',turn,94),
        ('street','t603e','Four window axes on Celetná and reliefs below the sills',side,95),
        ('pieces','t603','Cafe awnings, shop recesses, direction plates and stone contrast',detail(c,photo0,scan),97),
        ('vault','t603','Pale stone courses in the southern jamb',photo0[2176:2656,2181:2396],96),
        ('linen','t603','White fabric and narrow lettering of the two cafe awnings',photo0[2399:2436,1251:1851],96),
        ('walk','ipr','Crossed mosaic stones at the arcade and two narrower rows along the lane',walk,94),
        ('roof','ipr','Roof of the house north of Celetná, 4 cm aerial projection',roof,97),
    ]
    records={**MEDIA,'ipr':IPR}
    lines=['// Generated by scripts/europe/prague/southRow_art.py']
    credits=['Praha · Dům U bílého jednorožce · Staroměstské náměstí 603/15',
        'Rectifications and detail crops adapted under the corresponding licences.',
        'The two comparison photographs retain their individual credits.','']
    for name,key,tag,tile,quality in plates:
        out=OUT/(name+'.webp')
        if not cv2.imwrite(str(out),tile,[cv2.IMWRITE_WEBP_QUALITY,quality]):
            raise ValueError(out)
        d=records[key]
        lines.append(f"import {name} from './{name}.webp'")
        credits.extend([f'{name}.webp · {tag}',d['author']+' · '+d['license'],d['source'],LICENSES[d['license']],''])
        if name=='pieces':
            credits.extend(['pieces.webp · Inlay contrast also derived from the IPR overhead projection',
                IPR['author']+' · '+IPR['license'],IPR['source'],LICENSES[IPR['license']],''])
        print(name,tile.shape[:2],out.stat().st_size)
    lines.append('export const plates={'+','.join(p[0]for p in plates)+'}')
    (OUT/'photos.js').write_text('\n'.join(lines)+'\n')
    (OUT/'CREDITS.txt').write_text('\n'.join(credits)+'\n')

if __name__=='__main__':
    main()
