"""Street detail atlas, run with the same external image cache as fabric.py."""
from fabric import np,cv,Image,register,out
def neutral(a,power=.76):
    g=a.mean(2).astype('f')
    g=cv.medianBlur(g,3)
    l=cv.GaussianBlur(g,(0,0),27)
    return np.clip(1+(g/(l+1)-1)*power,.24,1.72)
def padded(a):
    # Mip-safe mirror at the four exterior edges.
    a=np.hstack((a,np.fliplr(a)))
    a=np.vstack((a,np.flipud(a)))
    return np.pad(a,((8,8),(8,8)),mode='wrap')
def pack(a,repeat=False):
    a=np.pad(a,((8,8),(8,8)),mode='wrap') if repeat else padded(a)
    f=cv.GaussianBlur(a,(5,5),1.3)
    dx=(np.roll(f,2,axis=1)-np.roll(f,-2,axis=1))
    dy=(np.roll(f,2,axis=0)-np.roll(f,-2,axis=0))
    return np.uint8(np.dstack((a*128,128+dx*146,128+dy*146)).clip(0,255))
s=376
street=register('sett5',[(204,94),(784,92),(930,595),(39,595)],s,s)
# The pavement photographed beside the brass line. Homography first,
# then use the actual joints of each strip for the wrapping boundary.
square=register('sett0',[(31,0),(417,0),(647,267),(52,267)],558,510)
runs=[(0,74,79,59,451,429),(73,151,97,72,452,427),
      (149,230,51,20,461,437),(228,309,69,39,435,402),
      (308,392,69,46,410,375),(392,474,80,53,423,400),
      (475,557,105,72,422,402)]
rows=[]
for i,(a,b,l,r,L,R) in enumerate(runs):
    m=cv.getPerspectiveTransform(np.float32([(a,l),(b,r),(b,R),(a,L)]),
        np.float32([(0,0),(78,0),(78,388),(0,388)]))
    row=cv.warpPerspective(square,m,(78,388),flags=cv.INTER_CUBIC)
    rows.append(row)
def tile_runs():
    rng=np.random.default_rng(340086966)
    seq=list(range(7))+[4,0,6,3,5,2,1]
    blocks=[]
    for j in seq:
        strip=np.vstack([rows[j],rows[(j+2)%7]])
        blocks.append(np.roll(strip,int(rng.integers(0,740)),axis=0))
    sample=cv.resize(np.hstack(blocks),(752,752),interpolation=cv.INTER_AREA)
    return pack(neutral(sample,.92),True)

mosaic=register('stone0',[(265,172),(610,171),(641,528),(235,528)],s,s)
# Pavers being laid in an arc from the bottom-right foreground. Use this
# grain with the manual's 10 cm fan pattern where the phase is undocumented.
fan=register('sett1',[(547,390),(716,330),(853,481),(485,529)],s,s)
def fans(a):
    pix=np.indices(a.shape).astype('f')
    x,y=(pix+.5)*1.2/s
    # Radius to the current arc; fan width controls the joint alignment.
    dx=x-.6
    r=np.hypot(dx,y+1.02)
    count=np.floor(r*10)
    width=2*(y+1.02)*np.arctan(.6/1.02)
    angle=np.arctan2(dx,y+1.02)
    u=angle*(count+.5)+np.mod(count,2)*.49
    gaps=np.minimum(np.abs(u-np.round(u)),np.abs(10*r-np.round(10*r)))
    weight=np.minimum(1.,gaps*13)
    return (.55+.45*weight)*a
def granite():
    # Corners of nine adjacent blocks on the carriageway in ks49F.
    # The local patch is small. Retain stone faces and their joints,
    # and lay the rest of the arch courses at an estimated 10 cm pitch.
    from fabric import photo
    im=photo('ks49F')
    faces=[
        [(101,357),(190,357),(188,421),(104,428)],
        [(200,352),(291,349),(291,397),(197,400)],
        [(193,399),(292,397),(288,454),(188,463)],
        [(112,297),(212,297),(193,355),(94,360)],
        [(218,296),(309,297),(291,349),(196,353)],
        [(251,245),(336,253),(310,295),(221,293)],
        [(159,244),(248,244),(217,294),(122,293)],
        [(194,197),(279,200),(246,244),(153,242)],
        [(20,504),(139,487),(149,545),(23,569)]
    ]
    tiles=[]
    for corners in faces:
        m=cv.getPerspectiveTransform(np.float32(np.array(corners)*[224/445,290/576]+[0,1090]),
                                     np.float32([[0,0],[41,0],[41,41],[0,41]]))
        u=cv.warpPerspective(im,m,(42,42),flags=cv.INTER_CUBIC).mean(2)
        tiles.append(np.clip(u/np.median(u),.35,1.55))
    v,u=np.indices((1536,1536),dtype='f')/48
    # Two mirrored spans, with alternating joints in adjacent courses.
    x=u%16-8
    h=np.sqrt(13.28**2-x*x)
    s=v+h-13.28
    t=13.28*np.arcsin(x/13.28)
    r=np.floor(s).astype(int)
    q=t+.5*(r%2)
    rng=np.random.default_rng(180427)
    noise=rng.random((32,52,5))
    block=noise[r%32,np.floor(q).astype(int)+10+np.int32(u//16)*26]
    key=(block[:,:,0]*len(tiles)).astype(int)
    a,b=q%1,s%1
    # Each seam has its own width. Avoid taking a reflected photograph
    # of the next arch across the join at the sides of a span.
    i=(a-.5)*(1+.046*block[:,:,1])
    j=(b-.5)*(1+.041*block[:,:,2])
    corner=np.hypot(np.maximum(abs(i)-.39,0.),np.maximum(abs(j)-.39,0.))
    mask=np.minimum(.101-corner,8-abs(x)-.024)
    m=np.clip(.5+12*mask,0.,1.)
    tile=np.stack(tiles)[key,np.int32(np.clip(20.5+j*39,0,41)),np.int32(np.clip(20.5+i*39,0,41))]
    tone=tile*(.79+.43*block[:,:,3])
    out=m*tone+(1-m)*(.36+.14*block[:,:,4])
    return cv.resize(np.uint8(np.clip(128*out,0,255)),(768,768),interpolation=cv.INTER_AREA)

def star():
    # At the east bridgehead, two copies of the order's insignia flank
    # the steps. Measurements in metres in the plane of the pavement.
    # IPR 5 cm summer ortho + Ludek's view from the bridge tower, F43.
    a=np.zeros((1536,1536),np.uint8)
    def path(points):
        p=np.rint((np.array(points)+2.4)*320).astype(np.int32)
        cv.fillPoly(a,[p],1)
    for turn in np.arange(4)*np.pi*.5+np.pi*.25:
        shape=[[-.041,-.079],[1.16,-.398],[.853,0],[1.16,.398],[-.041,.079]]
        path(np.array(shape) @ np.array([[np.cos(turn),np.sin(turn)],[-np.sin(turn),np.cos(turn)]]))
    phase=np.arange(12)*np.pi/6+np.pi*.25
    radii=np.tile([.792,.457],6)
    path(np.c_[1.09+radii*np.cos(phase),1.075+radii*np.sin(phase)])
    distance=cv.distanceTransform(a,cv.DIST_L2,5)-cv.distanceTransform(1-a,cv.DIST_L2,5)
    # Zero at the edge and positive inside. 0.25 m range per side.
    result=cv.resize(np.clip(128+distance*1.6,0,255),(768,768),interpolation=cv.INTER_AREA)
    return np.uint8(np.dstack((result,granite(),result)))

# Rectangular sample from the unobstructed lower right of the lamplighter
# photograph. ~10 stones by 16 rows. Keep the irregular stone joints.
cross=register('ks49F',[(892,1112),(1129,1147),(1176,1373),(869,1318)],s,s)
data=np.vstack((np.hstack((pack(neutral(street,.87)),tile_runs())),
                np.hstack((pack(neutral(mosaic,1.02)),pack(fans(neutral(fan,.44))))),
                np.hstack((pack(neutral(cross,1.06)),star()))))
Image.fromarray(data).save(out/'setts.webp',quality=97,method=6)
