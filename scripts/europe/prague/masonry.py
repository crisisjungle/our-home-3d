"""Close-range stonework registered to Karlův most, municipal ID 1000484.

The main bridge remains the Prague Multipatch mesh. Unwrap the 13 intact
vaults exposed in that dataset along their actual 3-D lengths. Restore a
narrow facing to the arch edges and close the gap between the surveyed
triangular cutwaters and the host's 30 independently measured sculptural
bases. The widths and profiles here are photographic estimates.
"""
from pathlib import Path
import subprocess
import json
import cv2
import numpy as np
from landmarks import bridge_profile

ROOT=Path(__file__).resolve().parents[3]
PHOTO = {
    0:'https://images.unsplash.com/photo-1791181909783-b8ac6ef3523e',
    25:'https://images.unsplash.com/photo-1755532883130-b91238c7e597',
}


def source(key,draft):
    low=Path(f'refs/arch/low{key}.jpg')
    f=Path(f'refs/arch/ref{key}.jpg')
    if draft and low.exists():
        return cv2.imread(str(low))
    if not f.exists():
        f.parent.mkdir(exist_ok=True,parents=True)
        part=f.with_suffix('.tmp')
        subprocess.run(['curl','-fsSL','--max-time','600','--retry','2','-o',str(part),
                        PHOTO[key]+'?fm=jpg&w=3900&q=94'],check=True)
        part.replace(f)
    im=cv2.imread(str(f))
    if im is None or im.shape[1]!=3900 or abs(im.shape[0]/im.shape[1]-({0:9/16,25:2/3})[key])>.002:
        raise ValueError('Bridge photo changed. Recheck the control points.')
    return im


def photographs(pkg,draft):
    # All rectangles, depth bands and opening controls use the actual
    # photographs reduced to a 2400 px wide proof. The export resamples
    # the 3900 px source directly, not the proof.
    arch=source(0,draft)
    pier=source(25,draft)
    def rectangle(img,offset,points,size,balance,amount):
        src=np.float32((np.float32(points)+offset)*(img.shape[1]/2400.))
        w,h=size
        H=cv2.getPerspectiveTransform(src,np.float32([[0,0],[w,0],[w,h],[0,h]]))
        data=cv2.warpPerspective(img,H,(w,h),flags=cv2.INTER_CUBIC)
        return neutral(data,balance,amount)
    def neutral(a,target,amount):
        # Remove the low sunset cast. Keep the observed rubblestone and joints.
        avg=np.mean(a,axis=(0,1))
        col=(a.astype('f4')+10)/(avg+10)
        luma=np.mean(col,axis=2,keepdims=True)
        col=col*.40+luma*.60
        result=np.clip((col-1)*amount+1,.16,1.9)*target
        return np.clip(result,0,255).astype('u1')
    # Seval Torun, an oblique view of the downstream cutwaters.
    offset=[200,380]
    b=rectangle(pier,offset,[(58,759),(637,633),(645,1045),(50,1201)],
                (1024,704),[113,127,141],.74)
    pkg.image('pierStone',b,93)
    a=rectangle(pier,offset,[(138,51),(334,60),(331,386),(136,368)],
                (360,574),[101,114,127],.84)
    pkg.image('column',a,93)
    a=rectangle(pier,offset,[(227,470),(395,448),(576,617),(60,700)],
                (768,512),[86,99,108],.80)
    pkg.image('hood',a,91)
    # Wolfgang Weiser, the spandrel and alternating courses of the arch.
    offset=[0,345.45]
    # The top course on either side of the drain forms two continuous
    # samples. Remove the broad illumination gradient so the recorded
    # white streaks do not repeat across every spandrel.
    panels=[]
    for points in [[(6,80),(528,113),(527,166),(5,152)],
                   [(614,119),(1020,144),(1021,219),(615,177)],
                   [(8,155),(334,170),(334,222),(9,239)]]:
        a=rectangle(arch,offset,points,(880,106),[115,127,140],1.55)
        mean=cv2.GaussianBlur(a,(0,0),12.3)
        panels.append(cv2.addWeighted(a,1.18,mean,-.86,86.))
    pkg.image('span',np.concatenate(panels,axis=0),94)
    # Another part of Weiser's photo shows the diagonal timber logs.
    wood=rectangle(arch,[1125,804],np.float32([(478,136),(640,271),
                      (613,301),(450,170)])*.5,(216,46),[113,127,141],2.2)
    pkg.image('timber',wood,94)
    # Transform the voussoirs into a uniform strip by arc length, preserving
    # their measured radiating joints. Do not include sky or river pixels.
    from scipy.interpolate import PchipInterpolator
    control=np.array([(74,449),(112,414),(161,378),(230,335),(300,299),
        (371,270),(453,244),(526,230),(576,225),(642,233),(710,250),
        (778,272),(851,313),(913,356),(962,406),(997,448)])
    curve=PchipInterpolator(*control.T)
    xs=np.linspace(control[0,0],control[-1,0],1200)
    ys=curve(xs)
    raw=np.vstack([xs,ys]).T
    length=np.cumsum(np.r_[0.,np.linalg.norm(np.diff(raw,axis=0),axis=1)])
    a=np.interp(np.linspace(0,length[-1],1800),length,xs)
    t=np.arctan(curve.derivative()(a))
    d=np.linspace(49.,4.8,84)[:,None]
    u=a[None,:]+d*np.sin(t)
    v=345.45+curve(a)[None,:]-d*np.cos(t)
    uv=(np.stack((u,v),axis=-1)*(arch.shape[1]/2400.)).astype('f4')
    result=cv2.remap(arch,uv,None,cv2.INTER_CUBIC)
    pkg.image('wedge',neutral(result,[132,147,163],.90),95)


def vaults():
    # Multipatch face runs. Two runs are split by a distant polygon in the
    # file. Retain their actual connectivity, rather than fitting a circle.
    return [np.r_[2463:2497],np.r_[2429:2461,2507:2509],np.r_[2511:2545],
            np.r_[2547:2581],np.r_[538:566,746:752]]+[
            np.arange(j,j+34) for j in [568,604,640,676,712,984,876,1168]]


class Strips:
    def __init__(self):
        self.points=[]
        self.uv=[]

    def grid(self,xyz,uv):
        rows,cols=xyz.shape[:2]
        for row in range(rows-1):
            for col in range(cols-1):
                for a,b in [([0,1,0],[0,0,1]),([1,1,0],[0,1,1])]:
                    ii=np.add(a,row),np.add(b,col)
                    self.points.append(xyz[ii])
                    self.uv.append(uv[ii])

    def emit(self,pkg,key,owner):
        pkg.mesh(key,np.array(self.points),np.array(self.uv),np.full(len(self.points),owner))


def arch_lining(pkg,tri,lat,owner):
    ring=Strips()
    spans=Strips()
    used=np.zeros(len(tri),bool)
    for r in vaults():
        used[r]=True
        edges=[]
        pos=tri[r].reshape(-1,3)
        for side in (-1.,1.):
            pts=np.unique(pos[lat[r].reshape(-1)*side>0],axis=0)
            if len(pts)!=18 or not 8.8<pts[:,1].max()<10 or pts[[0,-1],1].max()>.8:
                raise ValueError('The measured arch topology changed. Recalibrate 1000484.')
            t=pts[-1]-pts[0]
            t[1]=0
            t/=np.linalg.norm(t)
            out=np.array([-t[2],0,t[0]])*side
            d=np.gradient(pts,axis=0)
            gradient=-d[:,1,None]*t+np.outer(d@t,[0.,1.,0.])
            gradient/=np.linalg.norm(gradient,axis=1)[:,None]
            length=np.cumsum(np.r_[0.,np.linalg.norm(np.diff(pts,axis=0),axis=1)])
            along=length/length[-1]
            # Projection, width and reveals estimated relative to the opening
            # on the frontal photograph. Ends return into the existing stone.
            profile=np.array([[0,-.08,1],[0,.08,1],[.59,.08,.395],[.63,.105,.35],
                              [.85,.105,.19],[.90,.065,.13],[1.02,.065,0],[1.02,-.11,0]])
            q=pts[None,:,:]+gradient[None,:,:]*profile[:,None,0:1]+out*profile[:,None,1:2]
            uv=np.stack(np.broadcast_arrays(along[None,:],profile[:,None,2]),axis=-1)
            ring.grid(q,uv)
            edges.append((pts,along))
        # Reuse the exact surveyed soffit triangles. Unwrap only their UVs.
        station={tuple(point):[s,side] for side,(pts,steps) in enumerate(edges)
                 for point,s in zip(pts,steps)}
        spans.points.extend(tri[r,::-1])
        spans.uv.extend([[station[tuple(p)] for p in face]for face in tri[r,::-1]])
    ring.emit(pkg,'archRim',owner)
    spans.emit(pkg,'vault',owner)
    return used


def trim(pkg,cap,owner):
    # Follow only the exterior half of the surveyed parapet perimeter,
    # preserving its uneven elevation and its actual line through the turns.
    e=np.concatenate((cap[:,[0,1]],cap[:,[1,2]],cap[:,[2,0]]))
    e=e[np.arange(len(e))[:,None],np.argsort(e[:,:,0],axis=1)]
    unique,counts=np.unique(e.round(5),axis=0,return_counts=True)
    edges=unique[(counts==1)&(np.ptp(unique[:,:,0],axis=1)>.6)]
    profile=np.array([[0.,-.08,0],[0.,.06,.15],[-.13,.06,.41],
                      [-.17,.10,.55],[-.235,.10,.73],[-.29,.045,.92],[-.29,-.06,1.]])
    obj=Strips()
    for pair in edges:
        x,y,z=pair.mean(axis=0)
        sign=np.sign(z-bridge_profile(x)[0])
        ends=edges[(edges[:,0,0]<x)&(edges[:,1,0]>x)]
        if len(ends)<2:continue
        allz=np.array([np.interp(x,a[:,0],a[:,2])for a in ends])
        if (allz*sign).max()-sign*z>.04:continue
        t=pair[1]-pair[0]
        d=np.array([-t[2],0.,t[0]])*sign
        d/=np.linalg.norm(d)
        u=(pair[:,0]*.981+pair[:,2]*.193+330)/512.
        p=pair[None,:,:]+d*profile[:,None,1:2]+np.array([0,1.,0])*profile[:,None,0:1]
        uv=np.stack(np.broadcast_arrays(u[None,:],profile[:,None,2]),axis=-1)
        obj.grid(p,uv)
    obj.emit(pkg,'drip',owner)


def pillars(pkg,owner):
    parts=json.loads((ROOT/'web/europe/statuary/parts.json').read_text())
    # Mid-pier cuts of the 2023 mesh, 0.8 to 3.6 m below the street. Where
    # a cut is occluded, use the plinth footprint and the nearest clear view.
    width=[3.86,2.70,2.55,2.68,2.71,2.34,2.80,2.24,2.19,2.30,
           2.18,2.14,2.14,3.30,3.23,2.27,3.77,2.64,2.18,2.42,
           2.79,2.51,1.98,2.30,3.90,2.82,3.29,2.54,3.41,2.27]
    obj=Strips()
    for i,(slot,x,y,z,w,h,d,*rest) in enumerate(parts):
        before=parts[i if i<2 else i-2]
        after=parts[i if i>=28 else i+2]
        theta=np.arctan2(after[3]-before[3],after[1]-before[1])
        along=np.array([np.cos(theta),0.,np.sin(theta)])
        out=np.array([-np.sin(theta),0.,np.cos(theta)])*(-1 if slot%2 else 1)
        r=width[i]/2
        outer=d*.5+.085
        inner=-abs(z-bridge_profile(x)[0])+4.40
        inner=min(inner,-.73)
        # Mortar cap returns gently into the plinth. No stone crosses the
        # walking surface, lamp locations or host sculpture coordinates.
        top=y-(.41 if slot==15 else .58)
        levels=np.array([[3.1,0.],[top-.28,0.],[top-.22,.053],[top-.08,.053],[top,0.]])
        rows=[]
        for Y,over in levels:
            a=r+over
            b=outer+over
            footprint=np.array([[-a,inner],[-a,b-.12],[-a+.13,b],[a-.13,b],[a,b-.12],[a,inner]])
            rows.append([x,Y,z]+footprint[:,0,None]*along+footprint[:,1,None]*out)
        rows=np.array(rows)
        length=np.cumsum(np.r_[0,np.linalg.norm(np.diff(rows[0],axis=0),axis=1)])
        uv=np.stack(np.broadcast_arrays(length[None,:]/13,(top-levels[:,None,0])/12),axis=-1)
        obj.grid(rows,uv)
        # The outer corners can extend beyond the much narrower sculpture
        # base and therefore also need an upper surface.
        end=rows[-1]
        for j in range(1,len(end)-1):
            face=end[[0,j,j+1]]
            obj.points.append(face)
            obj.uv.append(np.stack([((face-[x,y,z])@along+5)/13,
                                    ((face-[x,y,z])@out+5)/12],axis=1))
    obj.emit(pkg,'plinth',owner)


def prepare(pkg,tri,owner,deck,cap,matched,draft=False):
    if len(tri)!=2589:raise ValueError('Recalibrate the Charles Bridge face runs.')
    x,y,z=tri.transpose(2,0,1)
    lat=z-bridge_profile(x)[0]
    photographs(pkg,draft)
    lining=arch_lining(pkg,tri,lat,owner)
    trim(pkg,tri[cap],owner)
    pillars(pkg,owner)
    footings(pkg,tri,owner)
    # Retain the aerial colour on the outer vertical wall and enrich it
    # with the real foreground stone. The angled pier receives its own UVs.
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    face=((np.abs(n[:,1])<np.linalg.norm(n,axis=1)*.26)&(np.ptp(lat,axis=1)<1.20)&
          (np.abs(lat.mean(axis=1))>4.16)&(np.abs(lat.mean(axis=1))<5.86))
    side=face&matched&~(deck|lining)
    remaining=~(side|deck|lining)
    pts=tri[remaining,::-1]
    # Transverse closure faces inside the old bridge reached all the
    # way up to the 20 cm kerbstones. Keep their upper edges under the
    # current continuous paving. Do not alter the visible outer piers.
    height=bridge_profile(pts[:,:,0])[1]
    inside=np.any((np.abs(lat[remaining,::-1])<4.1)&(np.abs(pts[:,:,1]-height)<.51),axis=1)
    joint=inside[:,None]&(np.abs(pts[:,:,1]-height)<.51)
    pts[:,:,1][joint]=height[joint]-.52
    normal=n[remaining]
    # Horizontal along-facade coordinates and true Y give the lower pier
    # regular bedding joints. The sloped cutwater cap uses the plan instead.
    theta=np.mod(np.arctan2(normal[:,2],normal[:,0]),np.pi)
    u=pts[:,:,0]*np.sin(theta[:,None])-pts[:,:,2]*np.cos(theta[:,None])
    uv=np.stack(((u+380)/800,(pts[:,:,1]+9)/32),axis=-1)
    pkg.mesh('cutwater',pts,uv,np.full(len(pts),owner))
    return side


def footings(pkg,tri,owner):
    # At the seven sites of the large upstream timber guards the municipal
    # survey records the cutwater corners but omits the small chamfered
    # water-line courses clearly visible in the frontal photograph.
    q=tri.reshape(-1,3)
    body=Strips()
    for station in [-121,-90,-60,-30,0,31,61]:
        mask=(np.abs(q[:,1]-3.664)<.003)&(np.abs(q[:,0]-station)<7.6)
        perimeter=np.unique(q[mask],axis=0)
        if len(perimeter)!=(9 if station==61 else 6):
            raise ValueError('Check the surveyed corners of the cutwaters')
        center=perimeter.mean(axis=0)
        spoke=perimeter-center
        angles=np.argsort(np.arctan2(spoke[:,2],spoke[:,0]))
        points=perimeter[np.r_[angles,angles[0]]]
        centerline=points-center
        perimeter_length=np.cumsum(np.r_[0.,np.linalg.norm(np.diff(points,axis=0),axis=1)])
        for profile in [[[-.11,1.063],[.39,1.063],[.92,1.012],[1.01,.984]],
                        [[3.48,.998],[3.55,1.035],[3.67,1.035],[3.71,.965]]]:
            shape=np.asarray(profile)
            rows=center+centerline[None,:,:]*shape[:,None,1:2]
            rows[:,:,1]=shape[:,None,0]
            uv=np.stack(np.broadcast_arrays(perimeter_length[None,:]/64.,shape[:,None,0]/5.),axis=-1)
            body.grid(rows,uv)
    body.emit(pkg,'footing',owner)
