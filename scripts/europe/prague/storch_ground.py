"""The curb and two mosaic runs below the six southern elevations.

Run from the Prague study directory after storch_ipr and storch_match.
IPR 2023 had construction fencing, 2026 has a different set of cafe
umbrellas. Do not carry either onto the paving colour field.
"""
import json
import cv2
import numpy as np
from scipy.optimize import least_squares
from storch_roof import triangles,terrain
from storch_register import HERE,WEB,WIDTH,axes,world,source
from storch_ipr import pixel,air_pixel,read,FRONT

# Packed 1536 x 1248 sheet. First 864 rows in world coordinates,
# followed by four patches with narrow wrap guards for trilinear filtering.
X,Z,W,H,PPM=696.,-99.,1536,864,17
P=np.arange(W,dtype='f4')
Q=np.arange(H,dtype='f4')
x,z=np.meshgrid(X+(P+.5)/PPM,Z+(Q+.5)/PPM)

def to_local(i):
    a,b,n=axes(i)
    u=(x-a[0])*b[0]+(z-a[1])*b[1]
    d=(x-a[0])*n[0]+(z-a[1])*n[1]
    return u.astype('f4'),d.astype('f4')

def exposure(img,y):
    # Broad shifts and individual discoloured stones are retained.
    # Derive the local exposure from street-height pixels exclusively.
    color=np.float32(img)
    def blur(a,s):return cv2.GaussianBlur(a,(0,0),s)
    L=color.mean(-1)
    valid=np.float32((L>14.)&(color.max(-1)-color.min(-1)<36)&(abs(y)<.195))
    mean=blur(L*valid,17.7)/np.maximum(.001,blur(valid,17.7))
    err=L/np.maximum(mean,1.)-1.
    trust=valid*np.exp(-np.square(err/.284))
    k=blur(L*trust,9.5)/np.maximum(.001,blur(trust,9.5))
    return np.clip(L/np.maximum(k,1.)-1.,-.29,.29),trust

def grade():
    tri=triangles('terrain')[0]
    a,c=tri[:,:,0],tri[:,:,2]
    nearby=(a.min(1)<788)&(a.max(1)>695)&(c.min(1)<-47)&(c.max(1)>-100)
    y=terrain([(0,q)for q in tri[nearby]],X,Z,W,H,PPM)[0]
    m,height=read()
    v=pixel(x,z)
    diff=cv2.remap(height,v,None,cv2.INTER_LINEAR)-y
    old=cv2.remap(m,v,None,cv2.INTER_CUBIC)
    pts=air_pixel(x,y,z)
    new=cv2.remap(cv2.imread(str(FRONT/'aerial26.png')),pts,None,cv2.INTER_CUBIC)
    a,wa=exposure(old,diff)
    b,wb=exposure(new,diff)
    # Reject the contrasting aerial shadows and moving people.
    agree=np.clip(1.27-abs(a-b)*4.,.15,1.)
    delta=(a*wa+b*wb*1.25)*agree/np.maximum(1.27,wa+1.25*wb)
    return m,np.clip(1.+delta*1.85,.612,1.359)

def border(src,i,l,r,z0,z1,prior):
    u,d=np.meshgrid(np.arange(l,r,.0125),np.arange(z1,z0,-.0125))
    q=world(i,u,0,d)
    im=cv2.remap(src,pixel(q[...,0],q[...,2]),None,cv2.INTER_CUBIC)
    sel=abs(d-(prior[0]*u+prior[1]))<.33
    k=cv2.GaussianBlur(im.mean(-1)*sel,(0,0),3.7).argmax(0)
    observed=d[k,0]
    fitted=least_squares(lambda p:observed-u[0]*p[0]-p[1],prior,
                         loss='soft_l1',f_scale=.057).x
    print('border',i,fitted.round(5),'median error in d',
          np.round(np.median(abs(observed-u[0]*fitted[0]-fitted[1])),3))

def mosaic(src):
    # Fold the legible checker centres onto the same 17 x 17 coarse
    # lattice. The squares are observed. The joint count is inferred.
    marks=[]
    angle=np.arctan(.14545291)
    s,c=np.sin(angle),np.cos(angle)
    for k in [1.749,.794,-.16]:
        for j in range(4 if k>1 else 7 if k>0 else 10,15):
            a,b=np.meshgrid((np.arange(192)+.5)/192.-.5,(np.arange(192)+.5)/192.-.5)
            u=.344+j*.946+a*.946
            d=k-b*.947
            q=world(0,c*u-s*d,0,s*u+c*d)
            val=cv2.remap(src,pixel(q[...,0],q[...,2]),None,cv2.INTER_CUBIC).mean(-1)
            marks.append(val/np.percentile(val,82))
    field=np.float32(np.median(marks,axis=0))
    m=cv2.resize(field,(17,17),interpolation=cv2.INTER_AREA)
    def blur(a):
        return cv2.GaussianBlur(np.pad(a,4,mode='wrap'),(7,7),1.03)[4:-4,4:-4]
    q=m.copy()
    for _ in range(17):q=np.clip(q+.776*(m-blur(q)),.225,1.507)
    print('mosaic samples',len(marks))
    return np.clip(q**1.62,.285,1.17)

def sett():
    # SX10, the joint lines in front of the nearest doorway. Keep
    # inside the stone polygon below the shoes, left of the reveal.
    sample=np.float32([[348,1203],[729,1242],[703,1334],[142,1269]])
    to=np.float32([[0,0],[367,0],[367,367],[0,367]])
    crop=cv2.warpPerspective(source(110),cv2.getPerspectiveTransform(sample,to),
                             (368,368),flags=cv2.INTER_LANCZOS4).astype('f4')
    mean=crop.mean(-1)
    r=mean/np.maximum(cv2.GaussianBlur(mean,(0,0),23.),21.)
    # R stores relative brightness. The two slopes use the same
    # convention as the older Prague pavement sheet.
    return np.uint8(np.clip(np.stack([.50+np.gradient(r,axis=0)*.41,
         .50+np.gradient(r,axis=1)*.32,.502+(r-1.)*.58],axis=-1)*255.,0.,255.))

def layer():
    src,detail=grade()
    border(src,0,1.,14.87,2.35,5.322,[.14545291,2.57385])
    border(src,1,8.7,14.03,4.827,5.879,[.0454116,4.9632])
    check=mosaic(src)
    # u positive towards Celetná, v towards the Old Town Hall
    u=.310723*(x-742.21)+.950501*(z+126.66)
    v=-.950501*(x-742.21)+.310723*(z+126.66)
    def band(t,r=.037):return np.clip(.5+t/(r*2.),0.,1.)
    def mix(a,b,f):return a+(b-a)*f
    ca=np.interp(v,[0.,4.,8.,11.,14.,15.8,18.,21.,25.,28.,30.,32.,35.,37.,40.,44.,49.,54.],
                   [42.801,41.53,40.32,39.58,38.92,37.99,37.63,37.22,37.23,37.44,37.25,36.83,35.97,35.392,34.987,34.16,33.74,32.6])
    # Sloping end of the broad alternation below 603. Visible darker
    # road at the back of A19, pale curb at the end of the 2023 lane.
    margin=ca-u
    stone=mix(.117,.151,band(margin))
    pale=band(v-3.255)*band(17.64-v)*band(margin-.685)
    stripe=band(.589-abs(u-34.629))
    field=band(v-4.56)*band(16.55-v)
    value=mix(field,1.-field,stripe)
    stone=mix(stone,mix(.165,.355,value),pale)
    stone=mix(stone,.212,band(.205-abs(v-17.882))*band(margin-.485))
    stone=mix(stone,.196,band(.212-abs(margin-.296))*band(24.8-v))
    stone=mix(stone,.092,band(.046-abs(margin-.033))*band(24.75-v))
    # Each bright border turns independently, with the interruption
    # in front of the arched entrance of U Kamenného beránka.
    for i,slope,outer,start,end,dx,dy in [(0,.14545291,2.547,.03,15.185,.344,1.749),
          (1,.0454116,4.958,8.732,14.71,9.23,4.158)]:
        p,t=to_local(i)
        c=1./np.sqrt(1.+slope*slope)
        a,b=c*(p+t*slope),c*(t-p*slope)
        ix=np.int32(np.floor(((a-dx)/.946+.5)%1.*17))
        iy=np.int32(np.floor(((dy-b)/.950+.5)%1.*17))
        mask=band(a-start)*band(end-a)*band(outer+.126-b)
        floor=check[iy,ix]*.324
        rail=band(.117-abs(b-outer))
        if i==1:rail=np.maximum(rail,band(.112-abs(a-start-.141)))
        floor=mix(floor,.132,band(b-outer+.34))
        stone=mix(stone,mix(floor,.374,rail),mask)
    # South sidewalk of Celetná. Direct SX10 pavement evidence at the
    # door, mostly hidden by temporary scaffolding in the 2023 mesh.
    a,b=to_local(5)
    limit=np.interp(a,[0,8,15,20,22.3],[2.14,2.48,2.818,2.48,2.18])
    apron=band(limit-b)*band(22.29-a)
    inner=mix(.125,.294,band(.289-abs((a-.145)%.952-.476))*
              band(.286-abs((b-.105)%.952-.476)))
    stone=mix(stone,inner,apron)
    stone=mix(stone,.105,band(1.38-a)*band(5.21-b))
    stone=mix(stone,.151,band(.063-abs(b-4.247))*band(22.34-a))
    # Near-wall occlusion is detached from aerial sunlight. Only the
    # permanent building and the modeled tables leave a contact shadow.
    shade=np.ones_like(x)
    for i in range(6):
        a,b=to_local(i)
        near=np.hypot(np.maximum(-a,np.maximum(0.,a-WIDTH[i])),b)
        shade*=1.-.291*np.exp(-near*2.11)
    for i,a,b,du,dd in CANOPIES:
        p,t=to_local(i)
        r=np.maximum(abs(p-a)-du,abs(t-b)-dd)
        shade*=1.-.313*band(-r,.714)
    for i,a,b,pairs in TABLES:
        p,t=to_local(i)
        uu,vv=abs(p-a),abs(t-b)
        near=np.maximum(uu-.764,vv-(.602 if pairs else .339))
        shade*=1.-.431*band(-near,.364)
    value=np.clip(stone*detail*shade,.027,.547)
    # BGR on disk. WebGL decodes this part by x^2.2 in the fragment.
    # Blank areas are below the walls or outside the clipped plan.
    # Keep a 0.9 m guard for low mip levels at the boundary.
    mask=np.zeros((H,W),'u1')
    polygon=[[782.1,-82.8],[759.45,-80.65],[749.8,-78.2],[735.8,-74.55],
             [724.45,-69.45],[715.85,-63.05],[714.95,-63.75],[705.6,-55.7],
             [700.59,-61.5],[703.11095,-80.84311],[748.83765,-95.7914],[751.83,-86.74],
             [763.06,-88.28],[776.13,-89.71],[780.71,-90.76]]
    cv2.fillPoly(mask,[np.int32((np.asarray(polygon)-[X,Z])*PPM)],255)
    value[cv2.dilate(mask,np.ones((34,34),'u1'))==0]=.132
    return np.uint8(np.clip(255*(value[...,None]*[.921,.985,1.])**(1/2.2),0,255))

# A19, viewed from the west, and the bracketing IPR surveys.
# Broad canopy envelopes (index, u, d, half width, half depth).
CANOPIES=[(2,6.67,2.893,5.633,2.576),(3,5.163,3.829,5.194,3.113),
          (4,2.853,3.905,2.766,3.466)]
# Spacing from visible seat rows. The hidden tables on the door side
# are intentionally omitted. 1 = two pairs around the shared table.
TABLES=[(i,u,d,1)for i,U,D in [
    (2,[1.373,3.415,5.437,8.136,10.168,12.124],[2.248,4.48]),
    (3,[1.316,3.318,5.289,7.265,9.22],[2.193,5.516]),
    (4,[1.387,3.445,5.503],[2.294,6.291])]
    for u in U for d in D]

def export():
    fabric=WEB.parents[1]/'fabric'
    sheet=cv2.imread(str(fabric/'setts.webp'))
    east=cv2.imread(str(fabric/'eastSquare.webp'))
    patches=[sheet[8:760,776:1528],sheet[776:1528,8:760],east[8:504,776:1272],sett()]
    span=[np.pad(cv2.resize(a,(368,368),interpolation=cv2.INTER_AREA),
                 [(8,8),(8,8),(0,0)],mode='wrap') for a in patches]
    baked=np.vstack([layer(),np.hstack(span)])
    assert baked.shape==(1248,1536,3)
    cv2.imwrite(str(WEB/'pavement.webp'),baked,[cv2.IMWRITE_WEBP_QUALITY,92])
    (WEB/'layout.js').write_text('// Generated by scripts/europe/prague/storch_ground.py\n'+
        'export const tables=[\n'+''.join('  '+json.dumps(q)+',\n'for q in TABLES)+']\n')

if __name__=='__main__':export()
