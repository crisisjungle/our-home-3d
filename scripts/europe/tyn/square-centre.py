"""Staroměstské náměstí street floor between the east arcade, the
Hus monument, the Marian column and the meridian. Run after square.py
imagery, with access to the original IPR 2023/2026 mosaics. This only
works on the surface colour, so the surveyed elevation is unchanged.
"""
from square import cv2,np,zdir,base,patch,asset
from scipy.ndimage import gaussian_filter
from pathlib import Path

def export():
    # Use the 2026 image for the majority of the square. Ask for two
    # independent captures at the same coordinates to prevent vehicles,
    # shadows, balloons and people appearing printed on the surface.
    V,U=np.mgrid[12.:76.:.05,-37.:39.8:.05]
    H,W=U.shape
    assert (W,H)==(1536,1280)
    first=patch(asset('aerial26'),U,V).astype('f')
    second=patch(asset('tilt23'),U,V).astype('f')
    # Both years have different illumination across the open square.
    # Calculate exposure locally, before detecting changes in the stone.
    def shade(A):
        lum=A.mean(2)
        avg=cv2.GaussianBlur(np.clip(lum,23.,157.),(0,0),42)
        err=np.clip(lum/avg,.67,1.45)
        ratio=lum/np.maximum(1.,avg)
        trust=np.exp(-((ratio-1.)*4.)**2)
        smooth=lambda v:cv2.GaussianBlur(v,(0,0),17.)
        mean=smooth(lum*trust)/np.maximum(smooth(trust),.0001)
        deg=lum/np.maximum(1.,mean)
        present=A.max(2)-A.min(2)
        return deg,mean,present
    # Refer both exposures to similar nearby stones. A person has
    # greater chromatic variation than the pavement, including in the
    # lamppost shadows which point in a different direction in 2023.
    a,ia,ca=shade(first);b,ib,cb=shade(second)
    badA=(((a<.758)|(a>1.244))&(abs(a-b)>.109))|(ca>32)
    badB=(b<.75)|(b>1.25)|(cb>33)
    expand=lambda bad,s:cv2.dilate(np.uint8(bad),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(s,s)))>0
    van=(abs(U-5.017)<3.627)&(abs(V-16.616)<2.143)
    column=(U>6.78)&(U<17.9)&(V>37.34)&(V<47.91)&(abs(V-41.27-.776*(U-12.03))<1.51)
    # Position of the two plinths, not their projected silhouettes.
    hus=np.hypot(U+24.55,V-47.587)
    mary=np.maximum(abs(U-16.556),abs(V-46.33))
    invalid=(hus<11.83)|(mary<3.69)
    badA=expand(badA,16)|van|column
    badB=expand(badB,11)
    damaged=badA&badB&~invalid
    good=(~badA)&(hus>15.23)&(mary>4.56)&(V>18.)&(U<36.)&(ia>88.)
    # Recover low-frequency differences in stone colour exclusively
    # from observations on the retained apron. The lower and upper
    # margins of this image are outside the terrain mask.
    smooth=lambda im,r:cv2.GaussianBlur(im,(0,0),r)
    guide=smooth(good.astype('f'),26)
    avg=smooth(good*first.mean(2),26)/np.maximum(guide,.002)
    t=np.clip((guide-.1)/.43,0.,1.)
    avg=np.clip(avg*t+124*(1.-t),105,143)
    norm=(np.where(badA,b,a).clip(.67,1.359)-1.)
    # At the upper layer of the road check for a bright edge in the
    # alternate year as well. Use adjacent, equally oriented joints
    # only when both camera rays are obstructed.
    n,lab,boxes,_=cv2.connectedComponentsWithStats(damaged.astype('uint8'))
    include=(hus>=14.3)&(mary>=3.45)&(U>=-36.5)&(U<=36.26)&(V>=18.18)&(V<=73.338)
    taboo=(badA|~good|badB).astype('f')
    donorMask=cv2.integral(taboo)
    repair=damaged.copy()
    for i,(x,y,w,h,cnt) in enumerate(boxes[1:],1):
        select=lab[y:y+h,x:x+w]==i
        if not np.any(select&include[y:y+h,x:x+w]):continue
        if w>96 or h>96:continue
        # Search only clear, adjacent apron patches. Never shift the
        # brass line or a drain into a hole.
        x0=np.arange(max(x-146,0),min(W-w,x+146),3)
        y0=np.arange(max(y-146,0),min(H-h,y+146),3)
        x0,y0=np.meshgrid(x0,y0)
        d=(x0-x)**2+(y0-y)**2
        cost=donorMask[y0+h,x0+w]-donorMask[y0,x0+w]-donorMask[y0+h,x0]+donorMask[y0,x0]
        ind=(cost*9500+d).argmin()
        if cost.flat[ind]>0:continue
        u,v=x0.flat[ind],y0.flat[ind]
        norm[y:y+h,x:x+w][select]=(a[v:v+h,u:u+w]-1.)[select]
        repair[y:y+h,x:x+w][select]=False
    # A few long obstructions extend onto the side of the road. For
    # those, individual 1.6 m sections are short enough to source from
    # the same part of the street without sampling a drain or the dial.
    for y in range(0,H,32):
        for x in range(0,W,32):
            sel=repair[y:y+32,x:x+32]&include[y:y+32,x:x+32]
            if not sel.any():continue
            U0,V0=np.meshgrid(np.arange(0,W-32,6),np.arange(0,H-32,6))
            area=donorMask[V0+32,U0+32]-donorMask[V0+32,U0]-donorMask[V0,U0+32]+donorMask[V0,U0]
            key=((U0-x)**2+(V0-y)**2+area*1e7).argmin()
            u,v=U0.flat[key],V0.flat[key]
            assert area.flat[key]==0
            norm[y:y+32,x:x+32][sel]=(a[v:v+32,u:u+32]-1.)[sel]
    # Limit the falloff between surveys under the cast shadow of
    # adjacent buildings. A gentle exposure correction restores grey.
    chroma=first-first.mean(2,keepdims=True)
    tint=np.clip(chroma-[1.5,3.1,-4.6],-7,7)
    tint[badA]=0
    result=avg*(1.+norm*.898)
    rgb=np.uint8(np.clip(result[...,None]+tint,0.,255.))
    # Exact support of the retained material in the fragment shader,
    # excluding the separate emblem, grass border and staircase meshes.
    counts=[int(np.sum(s&include))for s in [~badA,badA&~badB,damaged]]
    print('ground from 2026 / 2023 / neighbour',counts)
    cv2.imwrite(str(zdir/'centre.png'),rgb)
    cv2.imwrite(str(zdir/'available.png'),np.uint8(np.where(badA,np.where(badB,10,99),245)))
    cv2.imwrite(str(zdir/'centre-source.jpg'),np.uint8(first))
    cv2.imwrite(str(zdir/'centre-older.jpg'),np.uint8(second))
    dest=base.parents[2]/'web/europe/fabric/oldSquare.webp'
    cv2.imwrite(str(dest),rgb,[cv2.IMWRITE_WEBP_QUALITY,95])
    return rgb
if __name__=='__main__':export()
