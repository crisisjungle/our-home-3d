"""Three rows west of the gate, four to the east on Valdštejnská.

Run in the Prague survey cache with the 5 cm orthophotos, the display
terrain and Uoaei1's April 2017 original in ../tiled/stone0-full.jpg.
Local XZ are metres. Image coordinates refer to pixel centres.
"""
from pathlib import Path
import json
import hashlib
import cv2 as cv
import numpy as np
from scipy.optimize import least_squares
from PIL import Image
from ortho import mosaic

here=Path(__file__).resolve().parent
output=here.parents[2]/'web/europe/fabric'
B=np.array([[.797,-.604],[.604,.797]])
origin=np.array([-244.82,-503.97])
cache=Path('zps')

def registered():
    # Unwrap a narrow strip in the direction of the street. No vehicle,
    # shadow, neighbouring roof or published aerial pixel becomes a tile.
    x0,z0=-319,-549
    a,valid=mosaic((x0,z0,-189,-438),.05,1)
    u,v=np.meshgrid(np.arange(-574,470)*.05,np.arange(-118,98)*.05)
    ref=np.stack([u,v],-1)@B+origin
    xy=(ref-[x0,z0])/.05-.5
    ok=cv.remap(valid,xy.astype('f4'),None,cv.INTER_NEAREST)
    # The sheet boundary crosses one pixel of this oblique strip. Do
    # not use a point or its matching patch if it straddles that seam.
    assert ok.mean()>.99998
    return cv.remap(a,xy.astype('f4'),None,cv.INTER_CUBIC),ok

def grid(photo,i):
    # Look for a repeated dark square in a white ring on a ~20 px lattice.
    photo,ok=photo
    light=cv.cvtColor(photo,cv.COLOR_BGR2GRAY).astype('f')
    dist=np.abs(np.indices((19,19))-9).max(0)
    stamp=np.float32((dist>=2.47)&(dist<=7.84))
    corr=cv.matchTemplate(light,cv.GaussianBlur(stamp,(9,9),1.2),cv.TM_CCOEFF_NORMED)
    peaks=(cv.dilate(corr,np.ones((13,13),'u1'))==corr)&(corr>.294)
    peaks&=cv.erode(ok,np.ones((23,23),'u1'))[9:-9,9:-9]>0
    y,x=np.nonzero(peaks)
    x=x+9.-184
    y=y+9.
    if i==0:
        a=np.round((x-7.5)/20.25)
        b=np.round((y-105.1-a*.21)/20.05)
        mask=(x>=-133)&(x<=340)&(b>=-1)&(b<=1)&(abs(7.5+20.25*a-x)<5.5)&(abs(105.1+a*.21+20.05*b-y)<5.)
    else:
        a=np.round((x-449.5)/20.21)
        b=np.round((y-93.5-a*.24)/20.39)
        mask=(x>=440)&(x<=780)&(b>=-1)&(b<=2)&(abs(449.5+20.21*a-x)<5.5)&(abs(93.5+a*.24+b*20.39-y)<5.)
    u,v=np.c_[a,b][mask],np.c_[x,y][mask]
    ox=np.c_[u,np.ones(len(u))]
    check=(u[:,0]+u[:,1]*3)%5==2
    def error(p):return ox@p.reshape(3,2)-v
    z=np.linalg.lstsq(ox[~check],v[~check],rcond=None)[0]
    z=least_squares(lambda p:error(p)[~check].ravel(),z.ravel(),loss='soft_l1',f_scale=.77).x.reshape(3,2)
    residual=np.linalg.norm(error(z),axis=1)*.05
    survey=dict(observed=len(u),test=int(check.sum()),rms_m=round(float(np.sqrt(np.mean(residual[check]**2))),5))
    z[2]-=[390,118]
    world=z*.05@B
    world[2]+=origin
    survey.update(pitch_m=np.linalg.norm(world[:2],axis=1).round(6).tolist(),axes=world.round(8).tolist())
    print(survey)
    return survey

# Noble and dark stones vary in size. Four light corner blocks and six
# graphite centres plus selected joint intersections, at width 1344.
# Withhold six secondary joints from this perspective fit.
observations=np.array([
    [-1,-1,210,102],[0,-1,666,101],[1,-1,1127,100],
    [-1,0,121,533],[0,0,669,530],[1,0,1227,529],
    [-.5,-.5,418,294],[.5,-.5,916,291],
    [-.5,.5,375,810],[.5,.5,970,813],
    [-.125,-.125,601,464],[.125,-.125,738,463],
    [-.125,.125,598,596],[.125,.125,740,593],
    [-.375,-.375,479,347],[.375,-.375,861,345],
    [-.375,.375,460,735],[.375,.375,890,735],
    [-.375,-.625,488,242],[.375,-.625,852,240],
    [-.375,.625,444,893],[.375,.625,903,890],
])
def pose(west):
    axes=np.array(west['axes'])
    # The orientation sign and an integer lattice shift cannot be inferred
    # from a repeating design alone. Choose a nearby cell using the EXIF fix.
    eyeCell=np.array([11.,0.])
    anchors=observations[:,:2]
    base=eyeCell@axes[:2]+axes[2]
    road=np.c_[np.r_[-axes[0,0],.003,-axes[0,1]],np.r_[-axes[1,0],-.0003,-axes[1,1]]]
    xyz=anchors@road.T
    def lens(p):
        x,y,z,yaw,tilt,roll,f=p
        forward=np.array([np.sin(yaw)*np.cos(tilt),-np.sin(tilt),np.cos(yaw)*np.cos(tilt)])
        right=np.array([-np.cos(yaw),0,np.sin(yaw)])
        up=np.cross(right,forward)
        r=right*np.cos(roll)+up*np.sin(roll)
        u=np.cross(r,forward)
        return np.array([x,y,z]),forward,r,u
    def err(p):
        pos,fw,r,u=lens(p)
        loc=xyz-pos
        im=np.column_stack([loc@r,-loc@u])*p[6]/(loc@fw)[:,None]+[672,448]
        return im-observations[:,2:]
    # Use the same perspective projection as the interactive display.
    hold=np.array([10,13,18,19,20,21])
    train=np.delete(np.arange(len(xyz)),hold)
    p0=[-.51,1.66,-.64,.63,1.15,0.,956.]
    p=least_squares(lambda t:np.r_[err(t)[train].ravel(),(t[6]-956)/18.],p0,loss='soft_l1',f_scale=3).x
    pos,fw,r,up=lens(p)
    eye=pos+[base[0],5.746,base[1]]
    e=err(p)
    def score(rows):return round(float(np.sqrt(np.mean(np.sum(e[rows]**2,axis=1)))),4)
    print('lens',p.round(4),'rms',score(train),score(hold),'residual',e.round(1))
    site=dict(eye=eye.round(6).tolist(),target=(eye+fw*3).round(6).tolist(),up=up.round(8).tolist(),fov=round(360/np.pi*np.arctan(448/p[-1]),6),
        width=1344,marks=len(train),rms=score(train),check=len(hold),checkRms=score(hold))
    print(site)
    # Map physical measurements on the paving to photo centres, without
    # projecting any of the gate, sky or moving people onto the terrain.
    D=np.column_stack((road,-pos))
    h=np.vstack([r,-up,fw])@D
    proj=np.array([[p[6],0.,672.],[0.,p[6],448.],[0.,0.,1.]])@h
    return site,proj


# Boundary vertices in the oblique survey strip, relative to its
# left image edge. In particular, the two doors are left unpaved.
edges=[
 [(54,94),(178,91),(484,82),(529,82),(520,139),(282,138),(50,134)],
 [(624,84),(690,77),(893,69),(961,69),(964,149),(816,147),(631,144)]
]

def prepare(H):
    f=Path('../tiled/stone0-full.jpg')
    assert hashlib.sha256(f.read_bytes()).hexdigest()=='d7d1151a5d6c2d0f5ee9870f4eb6d6e26c43fdb42e7cb79c5a69ffe480568bff'
    a=cv.imread(str(f))
    assert a.shape[:2]==(3822,5733)
    s=704
    # Three whole modules across. The two rows are registered to the
    # dark centre squares and staggered pale blocks. Bring the borders
    # onto a continuous repeat by selecting the neighbouring real cells.
    x,y=np.meshgrid((np.arange(s*3)+.5)/s-1.5,(np.arange(s*2)+.5)/s-1.25)
    def get(x,y):
        m=H@np.vstack((x.ravel(),y.ravel(),np.ones(x.size)))
        u,v=(m[:2]/m[2]*a.shape[1]/1344.-.5).reshape(2,*x.shape).astype('f')
        border=np.minimum.reduce([u,v,a.shape[1]-1-u,a.shape[0]-1-v])
        return cv.remap(a,u,v,cv.INTER_AREA,borderMode=cv.BORDER_REFLECT),np.clip(border/109,0.,1.)
    # Preserve the unoccluded full image at the registered position.
    primary,blend=get(x,y)
    recycled,_=get(x-np.round(x),y-np.floor(y+.77))
    tex=np.uint8(primary*blend[...,None]+recycled*(1-blend[...,None]))
    tex=cv.GaussianBlur(tex,(3,3),.5)
    Image.fromarray(tex[:,:,::-1]).save(output/'valdstejn.webp',quality=92,method=5)

def surface(zones):
    import shapely as shp
    from mostecka_grade import terrain
    import zlib
    tris=terrain((-278,-530,-215,-469))
    actual=[]
    for j,sheet in enumerate(zones):
        layout=np.array(sheet['axes'])
        edge=(np.array(edges[j])-[574,118])*.05@B+origin
        poly=shp.Polygon(edge)
        local=np.linalg.inv(layout[:2])
        zone=[]
        for tri in tris:
            xz=tri[:,[0,2]]
            if abs(np.linalg.det(xz[1:]-xz[0]))<.00002:continue
            t=shp.Polygon(xz)
            if not t.intersects(poly):continue
            heights=np.linalg.solve(np.column_stack((xz,np.ones(3))),tri[:,1])
            # All the selected surface pieces are convex or split into
            # constrained triangles by the overlay intersections.
            for part in shp.get_parts(t.intersection(poly)):
                if part.area<.00002:continue
                for face in shp.get_parts(shp.constrained_delaunay_triangles(part)):
                    pts=np.array(face.exterior.coords)[:3]
                    uv=(pts-layout[2])@local
                    if j==0:uv[:,0]-=11
                    else:uv[:,0]+=64
                    xyz=np.column_stack((pts[:,0],pts@heights[:2]+heights[2],pts[:,1]))
                    zone.append(np.column_stack((xyz,-uv)))
        arr=np.vstack(zone)
        xz=arr[:,[0,2]].reshape(-1,3,2)
        area=abs(np.linalg.det(xz[:,1:]-xz[:,:1])).sum()*.5
        # Some pieces can coincide on exported building kerb triangles.
        print('patch',j,round(area,3),'survey',round(poly.area,3),'triangles',len(zone))
        assert abs(area-poly.area)<.014
        sheet.update(area=round(float(area),4),border=edge.round(6).tolist())
        actual.append(arr)
    payload=np.vstack(actual).astype('<f4')
    (output/'valdstejn.bin').write_bytes(zlib.compress(payload.tobytes(),9))

if __name__=='__main__':
    im=registered()
    zones=[grid(im,i) for i in (0,1)]
    camera,H=pose(zones[0])
    surface(zones)
    prepare(H)
    here.joinpath('valdstejn.json').write_text(json.dumps(dict(zones=zones,camera=camera),indent=2)+'\n')
