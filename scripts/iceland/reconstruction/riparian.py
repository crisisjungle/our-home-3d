"""Shoreline keypoints from the 2021 orthophoto (NATT, CC BY 4.0).

Stone and blade records anchor individual patches. The turf between them
is sampled on the terrain's triangles. Heights and fine relief are estimates.
"""
import base64,json,zlib
import numpy as np
import cv2
from banks import Ground,EDGES,distance,COVE
from banks import channels,level,smooth,WEB,WALKS

PITCH=.0625
def field():
    from orthomosaic import resample,SRC
    e,n=np.meshgrid(np.arange(-22.,107.,PITCH)+.5*PITCH,np.arange(58.,-24.,-PITCH)-.5*PITCH)
    summit='cove' if (SRC/'cove-local.tif').exists() else 'upper'
    layers=['valley','falls-probe','lower-probe','falls-check','lower-detail',summit]
    if (SRC/'east-verge-local.tif').exists():layers.append('east-verge')
    rgb=resample(e.shape,layers,-22.,58.,PITCH)
    assert (rgb[:,:,3]>245).mean()>.99
    red,green,blue=rgb[:,:,:3].astype('f').transpose(2,0,1)
    value=.26*red+.57*green+.17*blue
    foliage=smooth(.108,.522,(green-blue)/(green+14))*smooth(-.27,-.028,(green-red)/(21+value))
    h=Ground(True).height(e,n)
    high=h-level(e,n)
    coast,(delta,spur,skerry),gravel=channels(e,n)
    water=np.minimum.reduce([coast,-delta,-spur,-skerry])
    dy,dx=np.gradient(h,PITCH)
    slope=np.hypot(dx,dy)
    near=np.minimum(abs(water),np.maximum(0,-np.maximum(*gravel)))
    # Exclude people, the riverbed, the two separately reconstructed rock
    # walls, all bridges and the surfaced trails including their shoulders.
    path=np.zeros(h.shape,np.uint8)
    for _,_,width,points in WALKS['splices'].values():
        px=(np.array(points)-[-22.,58.])/[PITCH,-PITCH]
        cv2.polylines(path,[np.rint(px).astype('i4')],False,1,round((width+.69)/PITCH))
    dry=(high>.105)&(near<8.6)&(value>20)&(value<211)&(h>0)&(slope<1.8)&(path==0)
    dry&=~(((red>151)&(red>1.41*green))|((blue>119)&(blue>green*1.16)))
    dry&=~((e<12.)&(e> -15.)&(abs(n+1.76)<10.))
    dry&=~((e>=49.)&(e<64.3)&(n<23.)&(n> -1.7))
    island=(abs(delta)<1.18)&(n<2.5)
    return e,n,high,value,foliage,dx,-dy,near,dry,slope,island

def gauss(arr,width):
    return cv2.GaussianBlur(arr,(0,0),width/PITCH)

def margin(veg,light):
    """A continuous wet edge on the south and west of the grass island."""
    # Each 50 cm triangle of Ground is split into 25 coplanar triangles
    # before adding the cushion of vegetation. Sample a little inland to
    # stop white water in the photograph from bleaching the roots.
    x,z=np.meshgrid(np.arange(125,441),np.arange(37,-104,-1))
    e=x*.1;n=z*.1
    high=Ground(True).height(e,n)-level(e,n)
    d=distance(e,n,EDGES['inside'][0])
    dy,dx=np.gradient(cv2.GaussianBlur(d,(0,0),2.1),.1)
    shift=.19*smooth(.39,-.12,high)
    i=((e+shift*dx+22.)/PITCH-.5).astype('f')
    j=((58.-n+shift*dy)/PITCH-.5).astype('f')
    green=cv2.remap(veg,i,j,cv2.INTER_LINEAR)
    value=cv2.remap(light,i,j,cv2.INTER_LINEAR)
    rng=np.random.default_rng(2914)
    def lumps(sigma):
        a=cv2.GaussianBlur(rng.standard_normal(d.shape),(0,0),sigma)
        return a/a.std()
    clump=lumps(3.4)
    # Fresh, brighter colonies spill over the matted peat in patches.
    # Water glints in an oblique pixel should not become pale grass.
    growth=cv2.dilate(green,np.ones((7,7),'u1'))
    green=np.maximum(green,.62*growth)
    toe=smooth(.495,.123,high)
    green=np.clip(green+.144*clump+.094*lumps(1.2)-toe*.69*smooth(-.48,-1.64,clump),0.,1.)
    band=smooth(-.34,-.074,high)*smooth(.747,.398,high)*smooth(3.1,1.8,n)
    band*=smooth(-.42,-.07,d)*smooth(1.44,.76,d)
    relief=.049+.093*green+.036*clump+.028*lumps(.86)+.014*rng.standard_normal(d.shape)
    lift=band*np.clip(relief,.04,.225)-.017
    # Include a buried ring around every raised cell. All exposed edges
    # of the mesh then meet *below* the ground, even at a notch.
    live=lift>.003
    keep=cv2.dilate(live.astype('u1'),np.ones((3,3),'u1'))>0
    lift[~live]=-.017
    return np.stack([x*10,z*10,np.rint(lift*1000),np.rint((high+lift)*1000),
        np.ones_like(x),np.rint(green*255),np.rint(value)],axis=-1)[keep].astype('i2')

def verge(e,n,veg,luma,high,dry,slope):
    # Sampled vegetation coverage below the east steps. One byte per
    # 12.5 cm cell. Do not mistake the worn centre or standing water
    # for living turf. Retain the side paths visible between patches.
    west=66
    north=14
    nx,ny=248,184
    x=round((west+22.)/PITCH)
    y=round((58.-north)/PITCH)
    tile=np.s_[y:y+2*ny,x:x+2*nx]
    cover=smooth(.09,.91,veg[tile])*smooth(1.75,.68,slope[tile])
    cover*=smooth(.06,.37,high[tile])*smooth(183.,145.,luma[tile])
    cover*=smooth(-9.,-5.8,n[tile])*smooth(14.,10.2,n[tile])
    cover*=smooth(66.,72.,e[tile])*smooth(97.,92.,e[tile])
    # Fine isolated stems reach into bare patches, well short of the
    # gravel walk. Vary the continuous fringe before quantisation.
    cover=(.42*cover+.58*gauss(cover,.29))*dry[tile]
    grid=cv2.resize(cover,(nx,ny),interpolation=cv2.INTER_AREA)
    encoded=base64.b64encode(zlib.compress(np.uint8(np.rint(grid*31.)),9)).decode()
    print('East bank, equivalent m²',round(grid.sum()*.125**2,2))
    return dict(west=west,north=north,pitch=.125,nx=nx,ny=ny,cover=encoded)

def shingle():
    """Isolated stones exposed by low water south of the upper pool.

    Retain bright centres next to dark rims on the native, finer grid.
    The spot diameter is a horizontal estimate. There is no independent
    elevation for each pebble. Omit the person on the tip of the bar.
    """
    from orthomosaic import resample
    pitch=1./64
    west,north=6.,-7.
    xx,yy=np.meshgrid(np.arange(768),np.arange(768))
    e=west+(xx+.5)*pitch;n=north-(yy+.5)*pitch
    image=resample(e.shape,['cove'],west,north,pitch).astype('f')
    r,g,b,valid=image.transpose(2,0,1)
    luma=.26*r+.62*g+.12*b
    area=distance(e,n,EDGES['gravel'][0])
    inside=(area>.065)&(valid>230)&(luma<198)&(b<g*1.08)&(g<r*1.11)
    inside&=(((e-10.23)/.48)**2+((n+14.19)/.56)**2>1.)
    # Use measured chroma and local mineral contrast. Fill any holes
    # from nearby gravel. No sky, people, water or sun glints in the map.
    from scipy.ndimage import distance_transform_edt
    ground=Ground(True)
    inside&=(ground.height(e,n)>10.82)
    safe=cv2.erode(inside.astype('u1'),np.ones((3,3),'u1'))
    dist,nearest=distance_transform_edt(safe==0,return_indices=True)
    row,col=nearest
    # Only extrude the nearest mineral a couple of pixels. Long Voronoi
    # fills produce radial seams over the excluded patch. The colour
    # of its centre is inferred from a separate, dry patch on this bar.
    substitute=image[278+yy%93,354+xx%96,:3]
    blend=smooth(1.,5.,dist)[:,:,None]
    material=image[row,col,:3]*(1.-blend)+substitute*blend
    value=material@np.float64([.26,.62,.12])
    light=cv2.GaussianBlur(value,(0,0),12.)
    tone=(material-value[:,:,None])*.59+(.55*(light-89)+1.23*(value-light)+109)[:,:,None]
    relief=value-cv2.GaussianBlur(value,(0,0),3.31)
    matte=np.dstack([tone,128.+2.89*relief])
    dst=WEB/'shingle.webp'
    tmp=dst.with_suffix('.part.webp')
    packed=np.uint8(np.rint(np.clip(matte,0.,255.)))
    assert cv2.imwrite(str(tmp),cv2.cvtColor(packed,cv2.COLOR_RGBA2BGRA),[cv2.IMWRITE_WEBP_QUALITY,93])
    tmp.replace(dst)
    # Drape a short-relief skin over 1/16 metre subdivisions of the
    # ground triangles. Bury the edge. Preserve the sloping wet toe.
    q=np.arange(193)/16.
    x,z=np.meshgrid(west+q,north-q)
    rise=ground.height(x,z)-level(x,z)
    edge=distance(x,z,EDGES['gravel'][0])
    active=smooth(-.39,.23,edge)*smooth(-.26,-.043,rise)*smooth(.71,.46,rise)
    detail=cv2.GaussianBlur(relief,(0,0),.93)
    d=cv2.remap(detail,((x-west)/pitch-.5).astype('f'),((north-z)/pitch-.5).astype('f'),cv2.INTER_LINEAR)
    offset=-.018+active*np.clip(.033+.00086*d,.022,.057)
    plate=np.rint(1000*offset).astype('i1')
    assert np.max([plate[0],plate[-1],plate[:,0],plate[:,-1]])<0
    field=dict(west=west,north=north,width=len(q),step=.0625,
               offsets=base64.b64encode(zlib.compress(plate.tobytes(),9)).decode())
    centres=[]
    for radius in [1.84,2.76,4.55,6.6]:
        near=cv2.GaussianBlur(luma,(0,0),.47*radius)
        far=cv2.GaussianBlur(luma,(0,0),1.36*radius)
        residual=near-far
        k=2*round(radius)+1
        peak=cv2.dilate(residual,np.ones((k,k),'u1'))
        good=(residual==peak)&(residual>5.9)&inside
        for y,x in zip(*np.where(good)):
            centres.append((residual[y,x]*radius**.65,y,x,radius,near[y,x]))
    claimed=np.zeros(e.shape,'u1')
    keep=[]
    for strength,y,x,rad,lum in sorted(centres,reverse=True):
        if claimed[y,x]:continue
        keep.append([round(e[y,x]*100),round(n[y,x]*100),round(rad*pitch*1130),
                     0,-1,0,round(lum)])
        cv2.circle(claimed,(x,y),round(2.01*rad+.73),1,-1)
    records=np.array(keep,'i2')
    if len(records):
        east,north=records[:,:2].astype(float).T/100
        records[:,3]=np.rint((ground.height(east,north)-level(east,north))*1000)
    print('Dry shingle centres',len(records))
    return records,field

def make():
    e,n,high,L,F,dx,dn,near,dry,slope,island=field()
    rng=np.random.default_rng(2508)
    # Each dark or bright centre must have contrast against its immediate
    # surroundings at its own scale. Discard isolated flat sand and water.
    veg=gauss(F,.15)
    rock=dry&(veg<.52)&(near<4.2)&(slope<1.1)
    boulders=[]
    for r in [.146,.243,.405,.64]:
        mid=gauss(L,.43*r)
        context=gauss(L,1.22*r)
        signal=abs(mid-context)*(.53+.47*smooth(.62,.031,veg))
        highpass=gauss(abs(L-mid),r*.72)
        maxima=cv2.dilate(signal,np.ones((7,7),'u1'))
        target=rock&(signal>10.1)&(signal==maxima)&(highpass>6.45)
        target&=~((e>18.)&(e<28.)&(n>1.2)&(n<12.))
        j,i=np.where(target)
        for y,x,val in zip(j,i,signal[target]):
            boulders.append((float(val)*np.sqrt(r),y,x,r))
    out=[]
    def put(x,y,r,angle,key,foliage,light):
        # Stone clearance and turf height above the stream use mm. Only
        # the blades need an azimuth (radians times 2000).
        v=round(high[y,x]*1000) if key==0 else round(2000.*angle)
        out.append([round(100*e[y,x]),round(100*n[y,x]),round(r*1000.),
            v,key,round(foliage*255),round(light)])
    occupied=np.zeros(e.shape,np.uint8)
    # The surveyed shelf, cube and ragged southern rib now have 3D
    # cross-sections of their own. Exclude double detections on them.
    for east,north,top,rx,height,rz,*_ in COVE['island']+COVE['east']+COVE['west']:
        x=int((east+22.)/PITCH);y=int((58.-north)/PITCH)
        cv2.circle(occupied,(x,y),round(1.02*max(rx,rz)/PITCH),1,-1)
    for _,y,x,r in sorted(boulders,reverse=True):
        if occupied[y,x]:continue
        cv2.circle(occupied,(x,y),round(1.08*r/PITCH),1,-1)
        size=r*(.62+.28*rng.uniform())*(1.-.46*smooth(.4,1.1,slope[y,x]))
        put(x,y,size,0,0,veg[y,x],L[y,x])
    # Loose chips concentrated on exposed soil at the ends of the island.
    # The riverbed and the rock ledges in the rapids have separate meshes.
    contrast=abs(L-gauss(L,.17))
    scatter=gauss(contrast,.24)
    shallows=(e>70.)&(e<86.)&(n> -4.4)&(n<18.)&(high<.33)
    chips=(island|shallows)&dry&(high<.56)&(veg<.48)&(L<173)
    chips&=(contrast>4.9)|((high<.244)&(scatter>3.7))
    y,x=np.where(chips)
    for i in rng.permutation(len(x)):
        a=x[i];b=y[i]
        if occupied[b,a]:continue
        r=.053+(.116+.081*smooth(3.,12.,scatter[b,a]))*rng.uniform()**2
        cv2.circle(occupied,(a,b),round((r+.045)/PITCH),1,-1)
        put(a,b,r,0,0,veg[b,a],L[b,a])
    out.extend(margin(veg,L))
    # Grow tufts around the actual clumps rather than sampling a regular
    # lattice. Leave the little bare track on the grass island exposed.
    density=smooth(.36,.91,veg)*smooth(6.,1.05,near)*smooth(1.43,.73,slope)
    density*=.56+.71*smooth(4.,16.,gauss(abs(L-gauss(L,.25)),.22))
    density*=1.+3.2*smooth(.94,.28,near)
    cover=dry&(high>.224)&(rng.uniform(size=e.shape)<density*.054)
    y,x=np.where(cover)
    for a,b in zip(x,y):
        r=rng.uniform(.092,.274)
        turn=.49*np.cos(n[b,a]*.82+e[b,a]*.31)+rng.uniform(-.71,.71)
        put(a,b,r,turn,2,veg[b,a],L[b,a])
    # Shorter clumps spill down the face of the damp ledge. Let bare
    # soil break through where there is little green in the survey.
    density=(.134+.566*veg)*smooth(.286,.071,high)
    roots=island&(high>.013)&(L>28)&(L<176)&(rng.uniform(size=e.shape)<density)
    y,x=np.where(roots)
    for a,b in zip(x,y):
        r=rng.uniform(.081,.169)
        turn=np.arctan2(-dn[b,a],-dx[b,a])+rng.uniform(-.78,.78)
        # Negative scale distinguishes arching roots from upright tufts.
        put(a,b,-r,turn,2,veg[b,a],L[b,a])
    records=np.asarray(out,dtype='<i2')
    print('Anchors',np.bincount(records[:,4]),'total',len(out))
    extra,plate=shingle()
    if len(extra):records=np.concatenate([records,extra])
    return records,verge(e,n,veg,L,high,dry,slope),plate
def ambient(h,w,west,north,pitch,*,points=None,stone_plan=COVE):
    shade=np.zeros((h,w),np.float32)
    data=export() if points is None else points
    for e,n,r,a,k,g,v in data:
        if k==1 or k<0:continue
        x=round((e*.01-west)/pitch)
        y=round((north-n*.01)/pitch)
        radius=max(1,round(abs(r)*.001/pitch*(1.13 if k==0 else .62)))
        cv2.circle(shade,(x,y),radius,.19 if k==0 else .081,-1)
    for e,n,top,rx,height,rz,yaw,_ in stone_plan['island']+stone_plan['east']+stone_plan['west']:
        centre=(round((e-west)/pitch),round((north-n)/pitch))
        axes=(round(1.16*rx/pitch),round(1.18*rz/pitch))
        cv2.ellipse(shade,centre,axes,-np.degrees(yaw),0,360,.44,-1)
    return 1.-cv2.GaussianBlur(shade,(0,0),1.42)

def export():
    data,patch,plate=make()
    with (WEB/'shore.json').open('w') as f:
        json.dump(dict(source='Náttúrufræðistofnun, 17 August 2021, CC BY 4.0',verge=patch,shingle=plate,
                       points=base64.b64encode(zlib.compress(data.tobytes(),9)).decode()),f)
        f.write('\n')
    return data
if __name__=='__main__':export()
