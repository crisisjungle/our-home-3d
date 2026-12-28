"""Rectify the actual cobbles and limestone parapet of Karlův most.

Dawn photograph by Alberto Rodríguez, Unsplash license. Only the selected
rectified stone samples are exported. The parapet coordinates use a
1360 x 1020 working image. The paving uses the native 4032 x 3024 photo.
"""
from pathlib import Path
import cv2
import numpy as np
from landmarks import ROAD, bridge_profile, PIERS
from sources import request
import pavement

IMAGE='https://images.unsplash.com/photo-1658077255690-cee3844203e9?fm=jpg&q=92&w=2500'


def paving(pkg):
    file=Path('refs/pavement/bridge.jpg')
    if not file.exists():
        file.parent.mkdir(parents=True,exist_ok=True)
        file.write_bytes(request(IMAGE))
    a=cv2.imread(str(file))
    if a is None or a.shape[:2]!=(1875,2500):
        raise ValueError('The source photograph changed. Recheck the control points.')
    def rectify(points,width,height,bgr):
        xy=np.array(points,'f4')+[0,479]
        src=np.asarray(xy*a.shape[1]/1360,'f4')
        dst=np.array([[0,0],[width,0],[width,height],[0,height]],'f4')
        warp=cv2.getPerspectiveTransform(src,dst)
        image=cv2.warpPerspective(a,warp,(width,height),flags=cv2.INTER_CUBIC)
        # Remove the sunrise colour cast. Preserve local stone variation.
        smooth=cv2.resize(cv2.resize(image,(5,3),interpolation=cv2.INTER_AREA),
                          (width,height),interpolation=cv2.INTER_CUBIC)
        ratio=(image.astype('f4')+26)/(smooth.astype('f4')+26)
        corrected=np.clip(ratio*bgr,0,255).astype('u1')
        return corrected
    pkg.image('cobbles',pavement.stones(),88)
    pkg.image('parapet',rectify([(144,95),(371,72),(371,141),(144,211)],512,256,[121,129,138]),92)


# X, upper surface, north and south edge Z. The intervening ramp is
# tied to the original measured Charles Bridge deck at the first sample.
EAST=[[141.,11.31,28.59,38.99],[145.,11.32,29.96,39.67],
      [149.,10.86,32.12,40.38],[153.,10.46,33.52,41.48],
      [156.,10.26,34.15,42.84],[158.,10.07,33.40,43.73],
      [160.,9.73,33.76,44.21],[162.,9.56,34.09,44.59],
      [164.,9.40,34.51,44.93],[166.,9.28,34.93,45.28],
      [168.,9.17,35.32,45.66],[170.,9.04,35.78,46.12],
      # Quay beside IPR 81479. Ground in the bare-earth TIN continues
      # below this ramp for another 15 m beyond the visible river edge.
      [172.,9.01,35.90,45.53],[174.,8.93,35.91,45.99],
      [176.,8.82,35.88,46.45],[178.,8.66,35.27,46.91],
      [180.,8.43,34.16,47.37],[182.,8.27,34.40,47.83],
      [184.,8.12,34.71,48.29],[186.,8.01,35.11,48.75],
      [188.,7.93,35.72,49.21],[190.,7.82,36.19,49.67]]


def approaches(land):
    # The DTM drops beneath the abutments several metres before the public
    # bridge mesh starts. Fit the short missing approaches from the 2023
    # survey on either side. The east gate occludes 12 m of the road.
    west=[(-318.,7.83,4.27),(-316.,7.99,4.30),(-314.,8.13,4.36),(-312.,8.28,4.41),
          (-310.,8.39,4.43),(-308.,8.60,4.44),(-306.,8.67,4.44)]
    # IPR 2023 cross-sections follow both kerbs beyond the closed
    # multipatch. The road's centre bends through the arch and the
    # old bridge mesh in front is slightly higher than the newer DTM.
    east=[(x,y,(s-n)/2) for x,y,n,s in EAST]
    points=[]
    for side,stations in enumerate((west,east)):
        edge=[]
        for j,(x,y,w) in enumerate(stations):
            z=(EAST[j][2]+EAST[j][3])/2 if side else -72+(x+305)*.38
            edge.extend([[x,y,z-w],[x,y,z+w]])
        # At the eastern abutment the bare-earth bank clips the 2023
        # incline by up to 24 cm. Carry the pavement over the bank using
        # that same TIN locally, including the measured bend at x=170.
        if side and land is not None:
            from survey import surface
            x,z=land[:,:,0],land[:,:,2]
            near=(x.min(1)<191)&(x.max(1)>155)&(z.min(1)<51)&(z.max(1)>31)
            top=surface([land[near]],(155,31,191,51),.05)
            top=cv2.dilate(top,np.ones((5,5),'u1'))
            stations=np.asarray(EAST)
            xs=np.arange(156.,190.01,.2)
            heights,north,south=[np.interp(xs,stations[:,0],stations[:,i])for i in (1,2,3)]
            rows=np.linspace(0.,1.,65)
            zz=np.round((north[:,None]+rows*(south-north)[:,None])*20.)*.05
            xx=np.broadcast_to(xs[:,None],zz.shape)
            yy=np.broadcast_to(heights[:,None],zz.shape)
            local=top[np.rint((zz-31)*20).astype(int),np.rint((xx-155)*20).astype(int)]
            lift=np.clip((xx-156)*.45,0.,1.)*np.clip((190.-xx)*.45,0.,1.)
            yy=yy+np.maximum(0.,local+.038-yy)*lift
            # A few very narrow retaining triangles cut diagonally into
            # the deck. Carry the higher bank grade at a bounded slope
            # across their edges rather than introducing a walking step.
            for axis,delta in [(0,.035),(1,.020)]:
                lines=np.moveaxis(yy,axis,0)
                for run in (lines,lines[::-1]):
                    for n in range(1,len(run)):
                        np.maximum(run[n],run[n-1]-delta,out=run[n])
            assert np.max(yy-heights[:,None])<.42
            high=np.stack((xx,yy,zz),axis=-1).reshape(-1,3)
            width=len(rows)
            origin=np.arange(len(high)).reshape(-1,width)[:-1,:-1].reshape(-1,1)
            for tri in ([0,1,width],[1,width+1,width]):
                ix=origin+tri
                points.extend(high[ix])
            stations=stations[stations[:,0]<=156.01]
        for j in range(len(stations)-1):
            for f in [[0,1,2],[1,3,2]]:
                points.append([edge[2*j+i] for i in f])
    return np.asarray(points)


def extract(pkg,p,group,info,wall_ids,draft=False,land=None):
    owner=next(i for i,item in enumerate(info) if item[0]=='1000484')
    indices=np.flatnonzero(group==owner)
    tri=p[indices]
    x,y,z=tri.transpose(2,0,1)
    mid,level=bridge_profile(x)
    lat=z-mid
    relative=y-level
    base=np.cumsum(np.r_[0.,np.linalg.norm(np.diff(ROAD[:,[0,1]],axis=0),axis=1)])
    along=np.interp(x,ROAD[:,0],base)
    normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    vertical=np.abs(normals[:,1]) < np.linalg.norm(normals,axis=1)*.55
    near=(relative.min(axis=1)>-.52)&(relative.max(axis=1)<1.65)
    top=near&(~vertical)&(relative.mean(axis=1)>.60)
    road=near&(~vertical)&(~top)
    edge=near&vertical
    # Keep the original asset ownership and slot masks when updating the
    # road. The coping, the outer faces and the underside are unchanged.
    deck,inner,paved,keep=pavement.repair(tri[road],tri[edge,::-1],approaches(land),EAST)
    mask=np.zeros(len(p),bool)
    for key,select,across in [('deck',road,lat/14+.5),('edge',edge,relative/2+.25),('cap',top,lat/14+.5)]:
        ids=indices[select]
        coords=np.stack(((along+15)/512,across),axis=2)
        t,q=tri[select,::-1],coords[select,::-1]
        if key=='deck':
            t,q=deck,paved
        elif key=='edge':
            t,q=inner,q[keep]
        pkg.mesh(key,t,q,np.full(len(t),owner))
        mask[ids]=True
    paving(pkg)
    pkg.header['profile']=ROAD.tolist()
    pkg.header['eastApproach']=EAST
    import masonry
    face=masonry.prepare(pkg,tri,owner,near,top,np.isin(indices,wall_ids),draft)
    side=np.zeros(len(p),bool)
    side[indices]=face
    mask[indices]=True
    return mask,side


def statue_slots(points):
    x,y,z=points.mean(axis=1).T
    center,_=bridge_profile(x)
    return (np.abs(x[:,None]-PIERS).argmin(axis=1)*2+1+(z>center)).astype('u1')
