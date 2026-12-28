"""Project underside bearings from Bricks 2 on IPR's summer crown.

The local height field fixes the upper surface and plan. A single panorama
cannot recover all depths. For each vertical sample keep the lower bound
given by the visible silhouette, not an inferred position for every leaf.
"""
import json,sys
from pathlib import Path
import numpy as np
import cv2 as cv
from scipy.ndimage import distance_transform_edt
from heights import surface
from street_camera import solve, proj, court, matrix

# Ends of the branches above the bench. p4 turns into p5 at the left.
profiles={
    4:[[775,175],[843,316],[872,332],[913,346],[938,353],[949,383],[974,389],
       [1046,405],[1106,413],[1190,424],[1237,436],[1368,430]],
    5:[[0,234],[101,315],[149,324],[165,342],[190,379],[212,393],[275,391],[315,402],
       [364,414],[411,418],[467,424],[547,421],[610,412],[663,387],
       [709,426],[749,424],[789,403],[842,376],[884,334],[907,251],
       [927,216],[951,169],[978,141],[1029,115],[1081,104],[1200,-11]]
}
def samples():
    eye=solve()[1]
    top=np.load('heightBank.npz')['y'].astype('f4')*.001
    rgb=cv.imread('iprBank.png')[:,:,::-1]
    # The 34 mm raster only interpolates a much coarser triangulation.
    # Assign material to columns on a 30 cm grid.
    X,Z=np.meshgrid(np.arange(-100.57,-93.33,.303),np.arange(-174.66,-166.35,.303))
    Y=surface(X,Z,top)
    mask=(Y>=9.28)&(Y<16.83)
    edge=distance_transform_edt(mask)*.303
    x,y,z,d=(v[mask] for v in (X,Y,Z,edge))
    lower=np.full_like(x,8.254)
    for i,row in profiles.items():
        p=np.array(row)
        # Intersection of each vertical with the line through the camera
        # at the observed height in the image. Iterate as roll is nonzero.
        R=matrix(eye,i,court)
        # A spray has finite angular width. The two lateral tips as
        # well as its centre must fit the observed lower silhouette.
        for radius in [-.148,0.,.148]:
            prev=lower.copy()
            for _ in range(3):
                ray=np.c_[x,prev,z]-eye[:3]
                uv=proj(eye,i,ray+eye[:3],court)
                u=uv[:,0]+radius*court[0]/np.maximum((ray@R[:,2]),.1)
                bound=(np.interp(u,*p.T)-407.5)/court[0]
                k=R[:,1]-R[:,2,None].T*bound[:,None]
                h=prev-np.sum(k*ray,axis=1)/k[:,1]
                prev=np.where(((ray@R[:,2])>.15)&(u>=p[0,0])&(u<=p[-1,0]),h,prev)
            lower=np.maximum(lower,prev)
    # Opaque returns inside the crown offer no evidence for a flat base.
    # Keep their ends behind the silhouette rather than covering the seat.
    lower+=.062+np.clip((d-.72)*.223,0,.577)
    # Leave space above the seated visitors on the stone ledge.
    r=np.hypot(x+97.621,z+173.171)
    lower=np.maximum(lower,8.684-np.clip(r-.651,0,1.25)*.533)
    color=np.stack([surface(X,Z,a)[mask] for a in cv.blur(rgb,(9,9)).transpose(2,0,1)],1)
    ok=lower+.129<y
    print(len(x),'columns',np.count_nonzero(ok),'retained',np.round(np.ptp(np.c_[x,y,z],0),3))
    print('max',y.max(),'bottom percentiles',np.percentile(lower[ok],[0,25,50,75,100]).round(3))
    cells=np.c_[100*(x+97),lower*100,y*100,100*(z+171),color,d*100]
    return np.rint(cells[ok]).astype(int).tolist()
if __name__=='__main__':
    Path(sys.argv[1]).write_text(json.dumps(samples(),separators=(',',':'))+'\n')
