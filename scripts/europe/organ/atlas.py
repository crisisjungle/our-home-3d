"""Project public photographs on the 2018 south choir organ at Milan.
The survey plane is at z=11.70. Coordinates here are cm, relative to
its lower left, or metres in the original photogrammetric frame.
"""
from survey import *
from scipy.ndimage import gaussian_filter,percentile_filter
from PIL import Image
C,F=reference()
p=C[81]
out=here.parents[2]/'web/europe/inside/organ'
density=1.68
def u8(a):return np.clip(a+.5,0,255).astype('uint8')
def lerp(a,b,r):return a+(b-a)*np.clip(r,0,1)[...,None]
@lru_cache(maxsize=2)
def pic(i):return image(i,0)

def standard(i,X,Y,d=11.7):
    u=(d-p[2])/(11.7-p[2])
    return sample(C[i],i,pic(i),p[0]+(X-p[0])*u,p[1]+(Y-p[1])*u,d,cv.INTER_CUBIC).astype('f')

def lay():
    # Reproject a strip at a time for peak memory. Orthogonal
    # confirmation of the cornice and pillars on the other dates.
    result=[]
    for j in range(12):
        X,Y=xy((-4.5,j*2,4.5,j*2+2),168)
        h,w=X.shape
        if j==0:
            a=standard(81,X,np.maximum(Y,.592)+.04,11.64)
            # Visitors obscure the bottom course on the two 2016 views.
            # Keep the exposed flutes down to the foot of the pilasters.
            b=standard(81,X,1.81-Y*.76,11.67)
            a=lerp(a,b,(.799-Y)*19)
            # The red cord is built separately in 3D.
            b=standard(81,X,Y+.401,11.58)
            line=1.088-.293*(1-np.square((np.abs(X)-2.07)/.823))
            a=lerp(a,b,np.minimum((.074-abs(line-Y))*49,(.81-abs(np.abs(X)-2.06))*51))
            a*=np.clip(.66+Y*.84,.68,1.)[...,None]
        elif j<4:
            a=standard(81,X,Y)
            if j>0:
                # Recover chiselled edges from the closer plate. Reject
                # clipped white areas and the sides of the box.
                b=standard(84,X,Y,11.72)
                hf=b-cv.GaussianBlur(b,(0,0),1.44)
                good=np.minimum((Y-2.923)*11,(8.31-Y)*10)
                good=np.minimum(good,(4.24-np.abs(X))*8)
                a=lerp(a,a+.44*hf,np.minimum(good,(247.-b.max(2))*.125))
        elif j<7:
            a=standard(81,X,Y)
            b=standard(83,X,Y,11.2)
            a=lerp(a,b,.87*np.clip((Y-8.69)*2.05,0,1))
        elif j==7:
            a=standard(83,X,Y,11.2)
            b=standard(73,X,Y,11.42)
            a=lerp(a,b,np.minimum((Y-14.134)*.51,(3.498-np.abs(X))*2.98))
        else:
            a=standard(73,X,Y,11.71 if j<10 else 11.383)
            b=standard(82,X,Y,11.78)
            a=lerp(a,b,np.clip((np.abs(X)-3.14)*2.89,0,1)*np.clip((17.287-Y)*.75,0,1))
        result.append(a)
    raw=np.vstack(result[::-1])
    cv.imwrite(str(root/'organ-plate.jpg'),u8(raw))
    return raw

def paintedPanels():
    pair=[]
    # Use 2018 obliquities of each leaf. The angle of the left shutter
    # changes in other photographs. Keep it out of the fixed cabinet.
    for a in [0,4]:
        Y,X=np.indices((952,446),dtype='f')
        u=.041+.922*X/446
        r=1-u if a==0 else u
        A,B=corners(F)[a:a+2]
        x=A[0]+(B[0]-A[0])*r
        z=A[2]+(B[2]-A[2])*r
        y=A[1]+F[4]*(.94-.90*Y/952)
        v=sample(C[83],83,pic(83),x,y,z,cv.INTER_CUBIC).astype('f')
        v=lerp(v,sample(p,81,pic(81),x,y,z,cv.INTER_CUBIC),np.clip((.077-u)*10,0,.55))
        # Estimate the cold veil from the darkest pixels across strips
        # of the painting. Never infer content from another picture.
        if a==0:
            small=cv.resize(v,(44,90),interpolation=cv.INTER_AREA)
            shade=gaussian_filter(percentile_filter(small,5,size=(28,21,1)),(6,5,0))
            floor=cv.resize(shade,(446,952),interpolation=cv.INTER_CUBIC)
            v=(v-floor*.80)*1.12+6
            # More oblique view through the 2016 left column opening:
            # use only the visible, unobstructed region. Offsets come
            # from shared highlights on the robe and the raised hand.
            w=sample(C[69],69,pic(69),x,y,z,cv.INTER_CUBIC).astype('f')
            tint=cv.GaussianBlur(w,(0,0),2.6)
            cover=np.minimum((X-86)/42,(439-X)/30)
            weight=np.clip(cover,0,1)*np.clip((653-Y)/179,0,1)
            mask=np.clip((X-348-Y*.22)/16,0,1)*np.clip((118-Y)/23,0,1)
            v=lerp(v,(tint-[9,7,6])*2.17,np.maximum(.38*weight,mask))
        else:
            # The lower half of the right leaf is seen almost head-on
            # behind the left shutter from the V19 camera.
            w=sample(C[65],65,pic(65),x,y,z,cv.INTER_CUBIC).astype('f')
            su,sv=mapUV(C[65],x,y,z)
            mix=np.minimum.reduce([(su-27)/14,(202-su)/9,(sv-82+su*.21)/25,(335-sv)/21])
            # Glare visible on one date only is not pigment.
            mix=np.minimum(mix,(su-65)/8)
            v=lerp(v,w*1.66+np.array([12.,6.,5.]),np.clip(mix,0,.846))
            top=np.clip(1-Y/557,0,1)[...,None]
            v=(v-np.array([40.,25.,21.],np.float32)*top)*1.47+[0.,2.,4.]
            v=cv.GaussianBlur(v,(0,0),.48)
        pair.append(v)
    # In the reverse view the open shutter to the right of the pulpit
    # hides a section of the Resurrection. The column masks its top-left.
    raw=image(56,1000)
    co=np.float32([[697,247],[953,241],[1021,735],[724,735]])
    plane=cv.getPerspectiveTransform(np.float32([[0,0],[446,0],[446,952],[0,952]]),co)
    backLeft=cv.warpPerspective(raw,plane,(446,952),flags=cv.INTER_CUBIC|cv.WARP_INVERSE_MAP,borderMode=cv.BORDER_REPLICATE)
    pair.append((backLeft.astype('f')-np.array([32.,28.,24.],np.float32))*1.43+6.)
    return pair

# Each chart projects from a fixed set of rays in the 2018 picture.
# Clamp depths to separate the thin recesses behind the figures, the
# projecting fascia and the ears of the consoles. Interpolate points
# rejected by either stereo check. A chart never crosses a silhouette.
def carving():
    charts=[]
    buf=[]
    def load(t):
        with np.load(root/(t+'.npz')) as data:return data['z'].astype('f'),data['k']
    depth=[load(i)for i in ('marble','cases')]

    def leaf(lo,y,hi,end,d0,d1,guess,step,soft=2.6,side=0):
        nx=int(np.ceil((hi-lo)/step));ny=int(np.ceil((end-y)/step))
        X,Y=np.meshgrid(np.linspace(lo,hi,nx+1),np.linspace(y,end,ny+1))
        i=int(y>=820)
        Z,K=depth[i]
        a=slice(max(0,int((lo-10)*1.51-14)),int((hi-10)*1.51+14))
        top=1965 if i else 870
        b=slice(max(0,int((top-end)*1.51-14)),int((top-y)*1.51+14))
        z=Z[b,a];k=K[b,a]
        mask=np.clip((k-.47)/.35,0,1)**2*np.clip(1-(np.abs(z-np.clip(z,d0,d1))/.157)**1.5,0,1)
        def avg(v,s):return cv.GaussianBlur(v,(0,0),s)
        S=avg(mask,soft)
        broad=(avg(mask*z,soft*2.9)+.011*guess)/(avg(mask,soft*2.9)+.011)
        v=np.clip((avg(mask*z,soft)+.066*broad)/(S+.066),d0,d1)
        d=cv.remap(v,np.float32((X-10)*1.51-a.start-.5),np.float32((top-Y)*1.51-b.start-.5),
                   cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
        if side:d=guess+(d-guess)*np.clip(np.minimum(X-lo,hi-X)/side,.08,1)
        d8=np.rint(np.clip((d-d0)/(d1-d0),0,1)*255).astype('uint8')
        charts.append([lo,y,hi,end,round(d0,4),round(d1,4),nx,ny])
        buf.append(d8.ravel())
    leaf(371,331,533,466,11.32,11.613,11.45,2.55,2.29,4)
    leaf(414,230,490,292,11.56,11.88,11.652,2.25)
    for side in [0,1]:
        def pair(a,b,c,d,*arg):
            if side:a,c=902-c,902-a
            leaf(a,b,c,d,*arg)
        pair(176,331,302,466,11.27,11.6,11.411,2.46,2.13,4)
        pair(301,308,369,475,11.504,11.991,11.733,1.79,2.41,7)
        pair(299,488,361,679,11.422,11.985,11.59,2.04,2.577,5)
        pair(57,556,177,697,11.727,12.343,12.038,1.889,2.82,8.5)
        pair(76,492,163,556,11.755,12.12,11.872,2.288)
        pair(302,216,371,299,11.56,11.978,11.755,1.776)
        pair(39,762,159,845,12.31,12.462,12.363,2.1,1.71)
        pair(302,739,437,818,11.836,11.972,11.888,2.1,1.71)
        pair(203,735,265,817,11.596,11.78,11.677,2.1,1.71)
        pair(71,1518,160,1613,11.21,11.93,11.673,2.58)
    (out/'reliefs.bin').write_bytes(np.concatenate(buf).tobytes())
    (out/'reliefs.json').write_text(json.dumps(charts,separators=(',',':')).replace('],[','],\n[')+'\n')


# In the 1986 cabinet the lower canvas and stone screen have different
# setbacks. The inboard edge is occluded by the Renaissance balcony.
def modern():
    B={int(i):np.array(c) for i,c in json.loads((here/'register.json').read_text())['cameras'].items()}
    def plate(i,a,b,end,top,w,h,z):
        y,x=np.indices((h,w),dtype='f')
        return sample(B[i],i,pic(i),a+(x+.5)*(end-a)/w,top-(y+.5)*(top-b)/h,z,cv.INTER_CUBIC).astype('f')
    picture=plate(65,6.595,9.36,12.68,13.453,446,300,11.538)
    def carving(a,b,end,top,w,h,z=9.76):
        y,x=np.indices((h,w),dtype='f')
        face=plate(70,a,b,end,top,w,h,z)
        r=plate(81,a-.052,b-.007,end-.013,top-.045,w,h,z)
        t=np.clip(np.minimum(6.90-a-(end-a)*(x+.5)/w,(252-r.max(2))*.003)*8,0,.81)
        return lerp(face*1.12+9,r*.943+5,t)
    ann=carving(5.981,3.54,6.952,4.606,188,200)
    angel=carving(5.599,3.336,5.824,4.843,44,295,9.849)
    lintel=carving(5.91,2.545,6.989,2.829,190,50)
    # Only paint the exposed area. No rail, projecting shutter, gold
    # border or speculative continuation of the scene in this atlas.
    x=np.arange(446)[None,:]
    y=np.arange(300)[:,None]
    lo=np.interp(x,[0,44,195,245,265,280,446],[276,262,252,268,310,348,430])
    mask=np.minimum((y-211+x*.312)*.056,(lo-y)*.049)
    picture=lerp(np.array([14,15,22]),picture,mask)
    return picture[:,13:409],ann,angel,lintel

def write(plate):
    atlas=np.zeros((4096,2048,3),dtype=np.uint8)
    atlas[32:4064,16:1528]=u8(plate)
    atlas[32:4064,:16]=atlas[32:4064,16:17]
    atlas[32:4064,1528:1544]=atlas[32:4064,1527:1528]
    atlas[:32]=atlas[32:33];atlas[4064:]=atlas[4063:4064]
    for i,b in enumerate(paintedPanels()):
        y=53+i*1008
        atlas[y-16:y+968,1561:2039]=np.pad(u8(b),((16,16),(16,16),(0,0)),mode='edge')
    for (x,y),tile in zip([(1577,3077),(1577,3410),(1808,3410),(1577,3764)],modern()):
        h,w=tile.shape[:2]
        atlas[y-15:y+h+15,x-15:x+w+15]=np.pad(u8(tile),((15,15),(15,15),(0,0)),mode='edge')
    Image.fromarray(atlas[:,:,::-1]).save(out/'ambulatorio.webp',quality=92,method=5)
    carving()

if __name__=='__main__':write(lay())
