"""Shore reconstruction from the August 2021 Kirkjufellsfoss orthomosaic.

The outlines constrain the horizontal position. Depth, cross fall and surface
heights interpolate the terrain/bed model and the two photographed drops.
All distances are in local metres. Do not pass image brightness off as lidar.
"""
import base64,json,zlib
from pathlib import Path
import cv2,numpy as np
from geo import Ground,ROOT

WEB=ROOT/'web/iceland'
EDGES=json.loads(Path(__file__).with_name('river-edge.json').read_text())
BRINK=json.loads(Path(__file__).with_name('brink-profile.json').read_text())
COVE=json.loads(Path(__file__).with_name('cove.json').read_text())
REACH=np.asarray(json.loads((WEB/'river.json').read_text()))
WALKS=json.loads((WEB/'walks.json').read_text())
LANDING=WALKS['bridgeSection']['deck']-.04
def smooth(a,b,x):
    v=np.clip((x-a)/(b-a),0.,1.)
    return v*v*(3.-2.*v)

def limits(e):
    return (np.interp(e,*np.asarray(EDGES[side]).T) for side in ('north','south'))

def rim(n):
    return np.interp(n,*np.asarray(BRINK['lip']).T)

def bench(e,n,y,water,delta,wet,lumps,grit):
    """Recover the bar, talus and erosion scar across the upper pool.
    Keep ground below the separate rocks, especially at the contact of
    the eroded peat with its loose apron. Stop short of the public walk.
    """
    east,edge,lip,toe=np.asarray(COVE['scar']).T
    d=n-np.interp(e,east,edge)
    base=np.interp(e,east,toe)
    top=np.interp(e,east,lip)
    near=np.interp(e,[11,15,19,24,29,36,40],[.89,.72,.63,.55,.41,.34,.41])
    wear=np.exp(-((n+1.74+.53*np.cos(.96*e-.18*n))/.81)**2)
    floor=water+near-.082*wear+.044*np.cos(e*1.58+.51*n)+.14*smooth(-6.,-.33,n)
    # From the drone view the grassy island gives way to a low area
    # strewn with pebbles, not a second mound as high as the rim.
    turf=np.interp(e,[16.,18.,20.,22.,25.,32.,38.],[.16,2.47,4.22,1.81,1.95,1.46,1.05])
    clear=smooth(turf-.73,turf+1.1,n)
    bar=water+.176+.29*smooth(1.61,12.5,n)
    bar+=.208*smooth(34.,17.,e)+.081*np.cos(.638*e+.61*n)
    floor+=clear*(bar-floor)
    floor=np.minimum(floor,water+np.maximum(.025,1.15*delta))
    rubble=base-.28+.082*d+.091*np.sin(.69*e+1.49*n)
    # Along the western edge there is a little inlet west of the cube.
    rubble-=.27*smooth(19.3,14.8,e)
    floor+=smooth(-6.4,-.61,d)*(rubble-floor)
    floor=np.minimum(floor,water+np.maximum(0.,-wet)*.97)
    outcrop=np.exp(-((e-30.67)/4.69)**4)
    meadow=top+.395*np.maximum(d-.5,0.)+.29*smooth(.5,1.9,d)
    meadow+=outcrop*(.64*smooth(.91,3.11,d)+.42*smooth(2.1,4.39,d))
    saddle=16.58-.112*(e-15.)+.43*outcrop
    meadow=np.minimum(meadow,saddle)
    grade=smooth(.04,.87,d)
    floor+=grade*(meadow-floor)
    floor+=.69*lumps+.94*grit
    mask=smooth(13.12,17.84,e)*smooth(41.,34.,e)
    mask*=smooth(.32,-.14,wet)*smooth(25.,19.83,n)
    y=y+(floor-y)*mask
    # The grass folds over the upper edges of both shelves. Preserve
    # each south-facing break, then grade its backing into the hillside.
    # The 2 m input samples are too far apart to resolve the little knoll
    # under the two pale fallen blocks east of the scar.
    seat=(11.06+.214*(n-5.83)+.035*np.maximum(0.,n-10.))*np.ones_like(n)
    turn=smooth(23.18,31.65,e)*smooth(38.82,33.83,e)
    turn*=smooth(4.59,8.68,n)*smooth(16.,12.34,n)
    y+=turn*np.maximum(0.,seat+.62*lumps-y)
    for side in ['east','west']:
        for x,z,t,rx,r,rz,_,_ in COVE[side]:
            # Exposure at the face falls off more steeply than the turf
            # behind it, where only the grass-covered top is visible.
            a=(e-x)/(.95+rx)
            b=(n-z)/np.where(n<z,.68+rz,1.23+rz)
            radius=np.hypot(a,b)
            near=smooth(1.68,.36,radius)
            grade=t-r*.81+.72*r*smooth(-.95,.84,b)-.22*radius+.43*lumps
            y+=near*np.maximum(0.,grade-y)
    return y

def upper_bed(e,n,terrain):
    """Recess the sampled bed behind the surveyed basalt receiver.
    The central photo face is up to four metres west of the DEM shoulder.
    Do not extrude the dry crown down through the pool under the overhang.
    """
    apron=smooth(-6.7,-3.34,e)*smooth(13.3,9.9,e)*smooth(-19.89,-15.3,n)*smooth(17.1,14.02,n)
    # Restrict the cut to the foot of the cliff. The deep pool narrows
    # towards the south bank, where the 2021 aerial shows an exposed
    # gravel tongue. Do not lower the bar or its backing into the basin.
    apron*=1.-smooth(-6.46,-8.53,n)*smooth(4.16,7.66,e)
    noise=.63*np.cos(2.9*e+1.54*n)+.37*np.sin(1.74*n-3.46*e)
    front=rim(n)
    z=18.99+.12*noise+.116*np.sin(3.*n-.6*e)
    # The backs of both flanks have continuous dry ground. The western
    # slope returns to the existing river and the abutments in four metres.
    for i in [0,3]:
        nn,ee,hh,_=np.array(BRINK['walls'][i]).T
        fringe=smooth(7.44,8.14,n) if i else smooth(-9.79,-10.27,n)
        border=np.interp(n,nn,ee)
        front+=(border-front-.37)*fringe
        height=np.interp(n,nn,hh)-.135+noise*.106
        z+=(height-z)*fringe
    # The vertical faces have a recess below the upper slab. Keep the
    # DEM strictly behind them so its interpolated diagonal triangles
    # do not cover the rock when seen from upstream or the south bank.
    central=smooth(-2.39,-1.2,n)*smooth(5.42,4.14,n)
    setback=np.interp(n,[-2.13,-.82,0.,1.56,3.44,4.45,5.47],
                       [.64,1.13,1.43,1.54,2.16,1.68,.27])
    front-=central*setback
    front-=.71*smooth(-8.98,-8.4,n)*smooth(-7.01,-7.57,n)
    # Keep a backing a fraction of a metre below the cap even where the
    # height field itself cannot represent the overhanging return.
    downstream=e-front
    dry=smooth(7.39,8.23,n)+smooth(-9.66,-10.37,n)
    bottom=np.minimum(terrain,9.46+noise*.23+1.84*smooth(9.5,14.,n))
    cut=smooth(-.32-.43*dry,.75-.57*dry,downstream)
    candidate=z+cut*(bottom-z)
    back=smooth(-2.2,-1.3,downstream)
    side=smooth(-9.7,-11.2,n)+smooth(7.5,8.6,n)
    y=terrain+apron*(1.-.74*side*(1.-back))*(candidate-terrain)
    # The old 2 m grid has a shelf extending across the north side of
    # the plunge pool. A notch in the turf and a fan of loose basalt
    # meet the 2021 shore here. Fit a continuous grade behind the notch.
    shore=np.interp(e,[4.2,5.,5.8,6.6,8.8,11.2,14.9,16.5,19.],
                    [9.,10.3,11.2,12.2,13.4,13.1,10.8,9.5,6.6])
    slope=np.interp(e,[4.8,5.6,6.9,8.4,11.,13.,16.,19.],
                    [1.16,.99,.811,.71,.614,.529,.458,.394])
    d=n-shore
    low=10.84+.092*noise+.13*np.sin(.67*e+.12*n)
    low+=np.clip(d,-1.44,.56)*.67
    high=11.27+.075*noise+np.maximum(0.,d-.42)*slope
    high+=.13*np.sin(.72*e+1.41*n)+.26*smooth(.86,1.24,d)
    high-=.29*smooth(7.,13.8,e)*np.exp(-((d-1.41)/1.16)**2)
    # Meet the graded path, which bends north-east above this cut.
    path=np.interp(e,[1.18,5.26,9.43,17.], [19.4,22.25,23.6,24.8])
    high=np.minimum(19.73-.135*(e-3.)+.066*noise,high)
    grade=low+(high-low)*smooth(.18,1.24,d)
    cove=smooth(-.38,.83,downstream)*smooth(18.3,12.4,e)
    cove*=smooth(-2.57,-1.29,d)*smooth(np.minimum(path-1.88,22.55),np.minimum(path-4.7,17.28),n)
    y+=cove*(grade-y)
    # A strip of grassy talus clothes the last part of the rotated
    # sidewall. The south photographs show a distinct break at 15–17 m.
    q=.525*(e-5.1)+.8511023*(n-12.)
    r=.8511023*(e-5.1)-.525*(n-12.)
    foot=np.interp(q,[.4,3.5,5.7,7.2,8.02,9.5,11.7,14.8],
                   [12.44,13.94,14.97,15.48,17.12,17.61,17.58,17.29])
    step=foot-.76*np.maximum(.0,r-.21)+.083*noise
    blend=smooth(.4,3.85,q)*smooth(15.7,12.04,q)*smooth(-1.65,-.81,r)*smooth(4.,.94,r)
    return y+blend*np.maximum(0.,step-y)

def level(e,n):
    """Same control datums as the flow ribbons; ignore centimetric waves."""
    z=np.interp(e,REACH[:,0],REACH[:,3])
    upper=rim(n)
    lower=57.-.43*(n-6.)
    z=np.where((e>=-6)&(e<17),np.where(e<upper,19.78-.29*np.clip((e+6)/np.maximum(.1,upper+6),0,1),10.86),z)
    z=np.where((e>=47)&(e<72),np.where(e<lower,9.5-.54*np.clip((e-47)/np.maximum(.1,lower-47),0.,1.),
                 2.29-.19*smooth(65,72,e)),z)
    return z

def distance(e,n,poly):
    """Signed distance in a north-up regular grid. Positive on the inside."""
    pitch=float(e[0,1]-e[0,0])
    step=pitch/4 if pitch>=.18 else pitch
    ratio=round(pitch/step)
    mask=np.zeros(((len(n)-1)*ratio+1,(e.shape[1]-1)*ratio+1),np.uint8)
    pts=(np.asarray(poly)-[e[0,0],n[0,0]])/[step,-step]
    cv2.fillPoly(mask,[np.rint(pts).astype('i4')],1)
    def dist(field):
        return np.maximum(0.,cv2.distanceTransform(field,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)[::ratio,::ratio]-.5)
    return (dist(mask)-dist(1-mask))*step

def channels(e,n):
    # The lower shelf turns back on itself at its tip. Preserve the
    # single-valued flow domain under it. Use the longer contour for
    # the terrain and its orthophoto, including the exposed gravel.
    east=[x for x in EDGES['south'] if x[0]<75.]+EDGES['verge']
    east+=[x for x in EDGES['south'] if x[0]>98.]
    outline=EDGES['north']+east[::-1]
    coast=distance(e,n,outline)
    islands=[distance(e,n,p) for p in EDGES['inside']]
    gravel=[distance(e,n,p) for p in EDGES['gravel']]
    return coast,islands,gravel

def footways(terrain,E,N,Y):
    # Extend each centreline transversely, with half a metre of compacted
    # verge. A path on a steep sidehill should be benched into the slope,
    # not tilted towards the precipice. Average all arms at a junction.
    total=np.zeros_like(E)
    grade=np.zeros_like(E)
    for name,(_,_,w,points) in WALKS['splices'].items():
        x,n=np.array(points).T
        h=terrain.height(x,n).astype(float)
        if name=='372165159':h[:5]=LANDING-np.array([0.,.109,.497,1.015,1.684])
        if name=='1281230520':h[-3:]=LANDING-np.array([.82,.453,0.])
        if name=='518422992':h[3:8]=[10.23,10.38,10.21,9.34,8.41]
        if name=='1281226697':h[:]=[4.78,3.79]
        if name=='496973188':h[-2:]=[5.31,4.78]
        if name=='1281226696':h[:2]=[3.79,3.58]
        if name=='473963275':h[-4:]=LANDING-np.array([3.75,2.77,2.04,.453])
        for j in range(1,len(h)):
            dx=x[j]-x[j-1];dn=n[j]-n[j-1]
            a=E-x[j-1];b=N-n[j-1]
            r=np.clip((a*dx+b*dn)/(dx*dx+dn*dn),0.,1.)
            dist=np.hypot(a-r*dx,b-r*dn)
            weight=smooth(.5*w+1.74,.5*w+.12,dist)
            if name in ('372165159','1281230520'):
                weight*=smooth(-.12,.39,np.abs((N+1.935)-.2924*(E+10.38))-4.38)
            design=h[j-1]+r*(h[j]-h[j-1])+.016*np.cos(np.pi*np.minimum(1.,dist/(.72*w)))
            total+=weight
            grade+=weight*design
    estimate=grade/np.maximum(total,.0001)
    amount=smooth(-32.,-25.,N)*smooth(74.,62.,N)*smooth(-39.,-33.,E)*smooth(130.,114.,E)
    Y+=np.minimum(total,1.)*amount*(estimate-Y)
    # Grade across the full width of the steps. Averaging with the
    # approach centreline would leave a hump on treads 2 to 4.
    a,b=np.array(WALKS['splices']['1281226697'][3])
    de,dn=b-a
    r=np.clip(((E-a[0])*de+(N-a[1])*dn)/(de*de+dn*dn),0,1)
    along=np.hypot(E-a[0]-r*de,N-a[1]-r*dn)
    flat=4.78-.99*r-.047*smooth(0.,.16,r)*smooth(1.,.83,r)
    Y+=smooth(1.67,.92,along)*(flat-Y)

def topography(ground):
    G=ground.points(-40,132.25,-42,76.25,.5)[::-1].copy()
    E,N,H=G.transpose(2,0,1)
    Z=level(E,N)
    Y=H.copy()
    coast,(delta,_,skerry),(bar,beach)=channels(E,N)
    # Branches meet a measured rim before spilling over either edge. Keep
    # three independent height fields there (main river, bench and pool).
    upper=E-3.3-.42*N
    lower=E-57+.43*(N-6)
    upstream=smooth(-27.,-16.,E)*smooth(-.95,-4.7,E)
    middle=smooth(4.,9.,upper)*smooth(1.,6.,E)*smooth(-1.32,-5.31,lower)
    downstream=smooth(3.6,8.,lower)*smooth(120,102,E)
    active=np.maximum.reduce([upstream,middle,downstream])
    # Reject the covered strip under the projecting wall. Near a nearly
    # vertical bank the top-down trace follows its top instead of its toe.
    t=.57*(E-61.)+.821645*(N-18.)
    d=.821645*(E-61.)-.57*(N-18.)
    behind=smooth(3.65,.73,d)*smooth(11.,7.4,t)*smooth(-7.5,-4.,t)
    active*=1.-behind
    water=np.minimum(coast,-delta)
    water=np.minimum(water,-skerry)
    # A high frequency contour only at the edge. Do not bake a row of
    # repeated stones or a static white surf line into the height model.
    lumps=.091*np.sin(E*1.16+N*2.344)+.066*np.cos(3.84*E-1.5*N)+.05*np.sin(E*3.94+N*2.61)
    grit=.022*np.sin(E*4.66+N*2.19)+.023*np.sin(N*3.79-E*2.27)
    wet=water+.82*lumps
    gravel=smooth(-.84,.94,np.maximum(bar,beach))
    cut=smooth(1.5,-1.78,wet)
    # Clamp a narrow zone against the edge surveyed in 2021. Beyond
    # the eroded lip retain the elevation and curvature of the real hill.
    ridge=.47+1.19*smooth(.1,3.,-wet)+.42*lumps
    rise=np.maximum(.44,ridge)
    depth=.61+.61*smooth(.9,3.8,wet)
    slope=np.where(wet<=0,np.minimum(-wet*.99,rise),-np.minimum(wet*.74,depth))
    bed=Z+slope+.39*lumps+grit
    falloff=smooth(4.8,.41,np.abs(wet))
    edge=active*smooth(13.,7.,np.abs(water))
    # Only remove an obstruction from the area in which the river is
    # continuous. The islands protruding into the rapids have their own
    # rock meshes. The middle branch on the north side is a dry ledge.
    bank=np.maximum(bed,H)
    river=np.minimum(bed,H)
    river=np.maximum(river,Z-depth-.22+lumps)
    both=river+(bank-river)*cut
    both+=falloff*(bed-both)
    Y+=edge*(both-Y)
    # The cobbles below the scar and the thin overhanging turf south
    # of them are one connected bar. Its outer lip sits much closer
    # to the pool than the slope rising from the northern side.
    hollow=np.exp(-((N+1.47+.06*(E-25.)+.63*np.sin(.54*E))/1.83)**2)
    lip=.396+.239*smooth(.29,1.5,delta)+.122*smooth(-8.,1.,N)
    lip+=.16*smooth(19.,14.3,E)-.141*hollow+.083*np.sin(.93*E-.36*N)+.57*lumps
    meadow=Z+np.minimum(lip,1.39*delta+.12*lumps)+.57*grit
    taper=smooth(2.53,-.83,N-.094*(E-28.))*smooth(43.5,39.,E)
    Y+=smooth(-.37,.17,delta)*taper*(meadow-Y)
    # Preserve the central island and its low notch on the east side.
    step=Z+.35+.39*smooth(.36,2.11,skerry)+.78*lumps
    Y+=smooth(-.12,.82,skerry)*smooth(-.12,-2.12,lower)*np.maximum(0.,step-Y)
    # Bank gravel slopes down to the water. Anchor the beach independently
    # on each side of the stream, so foam can pass in front of it.
    north,_=limits(E)
    shoal=10.86+np.clip(bar*.049+.073,-.11,.217)+.22*lumps+.73*grit
    toe=Z+np.clip((N-north)*.087+.016,-.37,.59)+.18*lumps+grit
    Y+=smooth(-1.25,.72,bar)*(shoal-Y)
    Y+=smooth(-1.31,.78,beach)*(toe-Y)
    # Rejoin the exposed stereo face to the field above. The height field
    # can meet the back of the rock, but must stay below the undercut.
    lip=8.48-.107*t-.189*np.maximum(0.,t-3.4)
    lip+=.49*lumps+.096*np.cos(2.68*t-.72*d)+.16*np.sin(1.3*d+.2*t)
    fill=smooth(-6.42,-4.21,d)*smooth(-.85,-2.16,d)
    fill*=smooth(-6.85,-4.1,t)*smooth(7.38,3.59,t)
    Y+=fill*np.maximum(0.,lip-Y)
    # The flight over the plunge pool shows a tiny apron of pebbles
    # between the water and a grassy mound below the steps. The shore
    # is known in plan only. Roll the mound down to the same water datum.
    blend=smooth(71.7,75.6,E)*smooth(99.,90.,E)*smooth(-3.89,-.04,N)*smooth(23.8,17.4,N)
    bed=Z+np.clip(-.174*wet,-.38,.26)+.31*lumps+.85*grit
    lip=smooth(.72+.67*lumps,3.36+.9*lumps,-wet)
    knoll=np.exp(-((E-82.68-.42*N)/4.9)**2-((N-2.11)/5.4)**2)
    crest=2.83+1.51*knoll+.58*lumps+.69*grit
    # Preserve the drop into the pool below the steeper mound. Keep a
    # lower, rougher gravel strip on the downstream side of the point.
    side=smooth(17.6,8.1,N)
    plateau=bed+.085*np.maximum(.0,-wet)+side*np.maximum(.0,crest-bed-.085*np.maximum(.0,-wet))
    bank=bed+lip*(plateau-bed)
    Y+=blend*smooth(11.9,7.4,-wet)*(bank-Y)
    # The small shore blocks in the two east photographs are visible
    # above the foreground sedges. Both sight lines cross this saddle.
    notch=np.exp(-((E-81.3)/3.02)**4-((N-3.38)/1.86)**2)
    Y-=.48*notch*smooth(.45,1.24,Y-Z)
    # Stone walls and compacted embankments on each side of the bridge.
    # The narrow abutments intersect the edge, never the whole stream.
    transverse=(E+10.44)+.277*(N+1.97)
    along=N+1.97-.277*(E+10.44)
    road=smooth(7.3,1.72,np.abs(transverse))*smooth(25.,13.,np.abs(along))
    deck=LANDING-.067*np.maximum(0.,np.abs(along)-5.)+.1*lumps
    shoulder=road*smooth(3.83,5.38,np.abs(along))
    # The elevated roadway has solid abutments. Beyond the two ends
    # retain the waterline rather than filling in the upper channel.
    shoulder*=np.maximum(smooth(.64,-.32,wet),smooth(4.2,2.25,np.abs(transverse)))
    Y+=shoulder*(deck-Y)
    footways(ground,E,N,Y)
    # The left branch spills a second time over a shelf below the main
    # rim. Three east-bank views (83, 84 and 68) place its back edge
    # upstream of the coarse DEM break. Cut ONLY its downstream face.
    shelf=smooth(-3.15,-2.30,N)*smooth(5.,4.,N)
    shelf*=smooth(60.38,60.95,E)*smooth(67.1,65.78,E)
    edge=61.86-.286*N-.052*N*N
    cap=1.42+np.maximum(0.,3.48-.14*N)*(1.-smooth(edge-.50,edge+.07,E))
    Y+=shelf*np.minimum(0.,cap-Y)
    # Softly grade the protruding crest of the mid-stream rock towards
    # the second lip, leaving the dry upstream part of the island intact.
    spur=smooth(57.35,58.87,E)*smooth(61.03,60.1,E)*smooth(1.,1.5,N)*smooth(3.21,2.58,N)
    Y-=.77*spur*smooth(7.86,9.23,Y)
    Y=bench(E,N,Y,Z,delta,wet,lumps,grit)
    Y=upper_bed(E,N,Y)
    # All offsets are relative to the same terrain triangles used in the
    # browser for navigation. Quantise once, including the gravel bar.
    feather=smooth(-32.,-26.,N)*smooth(65.,56.,N)
    dz=(Y-H)*feather
    unit=max(.052,np.ceil(abs(dz).max()/127*1000.)*.001)
    change=np.rint(dz/unit).astype('i1')
    assert abs(dz-unit*change).max()<=unit*.5001
    assert not any(a.any() for a in [change[:,0],change[:,-1],change[0],change[-1]])
    print('Surveyed shoreline',np.count_nonzero(change),'vertices',
          'range',np.round([dz.min(),dz.max()],2),'clipped',np.count_nonzero(abs(dz)>unit*127))
    for name,field in [('previous',H),('candidate',H+unit*change)]:
        for a,b in [(-16,-4),(12,47),(68,104)]:
            used=(E>=a)&(E<b)&(abs(water)<7.2)&(abs(water)>.31)&(gravel<.1)
            truth=water>0
            flooded=field<Z
            print(name,a,b,'shoreline grid IoU',np.round((used&truth&flooded).sum()/(used&(truth|flooded)).sum(),4))
    return dict(kind='banks',e=-40,n=76,nx=H.shape[1],ny=H.shape[0],pitch=.5,parent=3,unit=unit,
                offsets=base64.b64encode(zlib.compress(change.tobytes(),9)).decode())

def apply(data):
    tail=('escarpment','crown','foothills','myrarhyrna')
    terrace=[d for d in data if d['kind'] in tail]
    records=[d for d in data if d['kind'] not in ('banks','spit','inlet',*tail)]
    ground=Ground()
    ground.details(records)
    from inlet import apply as tide
    return tide(records+[topography(ground)])+terrace

if __name__=='__main__':
    config=WEB/'detail.json'
    records=apply(json.loads(config.read_text()))
    config.write_text(json.dumps(records,separators=(',',':'))+'\n')
