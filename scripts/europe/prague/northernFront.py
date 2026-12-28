"""North block opposite the Marian Column. IPR footprints 79003, 78651.
Use independent photographs of the same buildings across the foreground
lamp and the Hus monument. Photos are in external cache/reference. Dimensions
in metres. Station zero is 648,-159 in the project grid and increases ENE.
"""
from northEnd import read, OUT, HERE, smooth, blend
import cv2 as cv
import numpy as np
from scipy.interpolate import PchipInterpolator
import sys
from pathlib import Path
import zlib,json
from scipy.optimize import least_squares
from northEnd import basis

def plate(name,width,region=None):
    im=read(name)
    if region is None:region=(0,0,im.shape[1],im.shape[0])
    x,y,w,h=region
    scale=width/(w-x)
    return im[y:h,x:w],scale

def register(photo,x,y,marks,columns):
    """One row per measured ledge, divided at the same piers.
    Coordinates are [level, px at each column, image row at each column].
    """
    m=sorted(marks,key=lambda row:row[0])
    out=[]
    for j in (1,2):
        v=np.stack([r[j] for r in m],0)
        col=PchipInterpolator([r[0] for r in m],v)(y)
        k=np.interp(x,columns,np.arange(len(columns)))
        a=np.clip(k.astype(int),0,len(columns)-2);f=(k-a)
        out.append(col[:,a]*(1.-f)+col[:,a+1]*f)
    texture,scale=photo
    return cv.remap(texture,(out[0]/scale).astype('f4'),(out[1]/scale).astype('f4'),
                    cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)

def to_map(tex,key):
    cv.imwrite(str(OUT/(key+'.webp')),tex,[cv.IMWRITE_WEBP_QUALITY,95])
    print(key,tex.shape)

def photometry(tex,white):
    return np.uint8(np.clip(tex.astype('f4')*(226./np.array(white)),0.,255.))

def measure(tex,gain=1):
    # Lift deep shadows a little; keep existing hand-painted details.
    return np.uint8(np.clip(tex.astype('f4')*gain+np.maximum(0.,1-tex.astype('f4')/96)*7.,0,255))

def sample(tex,x,y,X,Y):
    return cv.remap(tex,((X-x[0])*((len(x)-1)/(x[-1]-x[0]))).astype('f4'),
                    ((Y-y[0])*((len(y)-1)/(y[-1]-y[0]))).astype('f4'),cv.INTER_CUBIC,
                    borderMode=cv.BORDER_REPLICATE)

def cover(raw,x,y,X,Y,uv,box,s=.048):
    """Patch foreground fixtures with an exposed section on that same face."""
    a,b,c,d=box
    left,right=np.searchsorted(x,[a-s,b+s])
    top,bot=np.searchsorted(-y,[-d-s,-c+s])
    sl=np.s_[top:bot,left:right]
    u,v=uv(X[sl],Y[sl])
    mask=np.minimum(np.minimum(X[sl]-a,b-X[sl]),np.minimum(Y[sl]-c,d-Y[sl]))
    raw[sl]=blend(raw[sl],sample(raw,x,y,u,v),.5+.5*mask/s)

def schier():
    name='sro8L'
    main=plate(name,1340,(651,887,4950,3034))
    x=np.linspace(1.1,31.46,2048)
    y=np.linspace(30.25,5.51,1664)
    X,Y=np.meshgrid(x,y)
    c=[1.1,2.81,7.229,11.888,16.169,20.276,25.039,29.076,31.46]
    raw=register(main,x,y,[
        (6.04,[92,127,219,335,422,504,594,674,722],[689,688,685,681,677,675,672,670,668]),
        (11.54,[99,131,219,335,424,504,589,673,721],[543,543,543,544,544,546,547,547,549]),
        (16.32,[101,134,223,336,424,506,590,673,720],[407,408,411,416,421,425,431,434,436]),
        (21.18,[103,137,222,336,421,505,595,672,719],[282,282,289,296,301,304,311,317,318]),
        (26.42,[105,137,225,340,422,506,593,669,716],[145,149,162,174,184,189,195,202,205]),
        (29.83,[106,138,229,338,425,505,595,668,715],[65,68,79,94,98,112,122,135,141])],c)
    # Nelson Pérez's view supplies the architecturally important bay at
    # the left which is hidden by the four near lamp shades in sro8L.
    alt=register(plate('sro12L',1260,(0,129,1920,997)),x,y,[
        (6.06,[-79,-44,35,146,219,297,378,446,496],[538,537,536,535,533,533,532,531,530]),
        (11.54,[-79,-44,37,146,224,300,385,451,496],[422,423,424,425,426,428,431,432,433]),
        (16.32,[-78,-45,40,149,227,303,388,456,496],[316,319,325,330,334,337,343,347,349]),
        (21.18,[-78,-45,50,150,229,303,388,456,496],[210,215,229,236,243,247,253,258,259]),
        (26.42,[-78,-46,52,150,230,303,387,453,496],[119,122,132,143,150,157,162,169,174]),
        (29.83,[-78,-46,53,150,230,301,387,453,496],[56,62,72,81,89,98,104,113,119])],c)
    side=register(plate('sro11D',913),x,y,[
        (6.03,[-38,5,90,186,272,330,405,458,485],[616,615,611,606,596,594,590,586,584]),
        (11.54,[-34,8,96,193,267,332,400,457,485],[458,459,465,470,475,479,482,486,489]),
        (16.32,[-30,12,107,194,268,336,402,454,484],[332,337,347,361,370,379,388,396,399]),
        (21.18,[-22,15,110,195,272,335,397,453,482],[206,211,235,255,272,283,298,312,315]),
        (26.42,[-24,14,113,201,273,336,395,450,478],[81,94,120,149,172,194,209,225,233]),
        (29.83,[-25,15,114,204,271,331,394,450,475],[25,35,62,94,112,130,160,177,195])],c)
    alt=photometry(alt,[202,215,218])
    side=photometry(side,[212,213,222])
    raw=photometry(raw,[238,244,249])
    # Mask boundaries land on pilasters, not over windows.
    replace=smooth((X-4.61)/.44)*smooth((13.911-X)/.49)*smooth((26.619-Y)/.25)
    raw=blend(raw,side,replace)
    raw=blend(raw,alt,smooth((X-4.23)/.55)*smooth((14.466-X)/.56)*smooth((16.05-Y)/.49))
    raw=blend(raw,side,smooth((X-22.84)/.51)*smooth((20.329-Y)/.67))
    # Cast sculptures are separate geometry below. Remove the baked
    # passers-by on the pavement by using adjacent exposed stone strips.
    clean=sample(raw,x,y,2*16.13-X,Y)
    raw=blend(raw,clean,smooth((X-22.95)/.18)*smooth((Y-11.8)/.09)*smooth((16.46-Y)/.125))
    # The photograph of the portal closer to the building shows the
    # gate, metal monograms and edgings independent of the crowd.
    gate=register(plate('sro2L',873,(0,1365,1920,2800)),x,y,[
        (6.17,[332,386,417,496,542,580,613],[596,592,586,580,579,575,575]),
        (7.98,[332,386,415,495,542,580,614],[461,460,456,452,447,444,442]),
        (9.77,[332,386,413,500,541,575,614],[302,308,314,321,332,339,346]),
        (11.57,[332,386,412,478,543,574,614],[159,165,166,174,181,186,193]),
        (13.25,[332,386,424,482,537,575,614],[75,87,94,104,112,120,123])
      ],[13.57,14.37,15.02,16.72,17.32,18.021,18.671])
    gate=photometry(gate,[240,218,197])
    door=sample(gate,x,y,15.09+(X-15.04)*.61,np.maximum(7.62,Y))
    gate=blend(gate,door,smooth((X-15.01)/.055)*smooth((17.304-X)/.05)*smooth((10.31-Y)/.41))
    raw=blend(raw,gate,smooth((11.48-Y)/.163)*smooth((X-13.71)/.205)*smooth((18.598-X)/.18))
    # No pedestrians or vehicles baked into the ground floor. Reuse the
    # clear sections of the same jamb or pane only below obstructions.
    bands=[(1.1,4.39,8.93),(4.391,9.73,8.65),(9.73,13.75,8.52),
           (13.75,18.57,7.99),(18.57,23.36,9.13)]
    for left,right,top in bands:
        col=np.searchsorted(x,[left,right])
        a,b=col[0],min(len(x),col[1]+1)
        part=raw[:,a:b]
        v=np.argmin(abs(y-top))
        width=max(7,int(44 if top<8.33 else 30))
        edge=part[v-width:v]
        line=np.percentile(edge,47,axis=0)
        for j in range(v,len(y)):
            k=.782+.19*np.clip((y[j]-6.27)/.177,0,1)
            part[j]=np.uint8(np.clip(k*(line*.84+edge[(j-v)%width]*.16),0,255))
    # Two small lamp heads overlap the shop's name; use the opposite
    # springing and the outer part of that same ground-floor arch.
    cover(raw,x,y,X,Y,lambda u,v:(14.785-u,v),(4.29,7.211,9.80,10.84))
    cover(raw,x,y,X,Y,lambda u,v:(u+.76,v),(10.564,11.278,5.54,9.159))
    # sro2 is the winter evening observation with the shop still open.
    # The left edge of the photo bisects the window. Only the visible
    # section is used, including the shelves and the pale stone base.
    stage=plate('sro2L',873,(0,1365,1920,2800))
    stage=photometry(stage[0],[231,210,192]),stage[1]
    for q,w in [(7.33,1.755),(11.78,1.021)]:
        bay=register(stage,x,y,[
          (6.168,[6,43,81,102],[604,602,602,598]),
          (8.267,[5,44,85,103],[468,466,464,463]),
          (9.18,[3,48,84,103],[376,377,374,372])],
          [q-w,q-w*.29,q+w*.57,q+w])
        raw=blend(raw,bay,smooth((9.13-Y)/.059)*smooth((w-np.abs(X-q))/.041)*smooth((Y-6.165)/.045))
    # Interpolate across a parked van using the clear part of the first
    # right-hand window. Exclude the signpost left of the iron gate.
    cover(raw,x,y,X,Y,lambda u,v:(u-.589,v),(20.09,20.606,5.513,10.183))
    cover(raw,x,y,X,Y,lambda u,v:(u-.61,v),(17.053,17.62,5.51,9.341))
    # The edge of the 2013 view starts in the pier between the two
    # right-hand shop bays. Register the original lettering at full scale.
    sideShop=read('sro13L')[1114:,:566].copy()
    sideShop[186:,225:261]=sideShop[186:,183:219]
    sideShop[118:,432:562]=sideShop[118:,302:432][:,::-1]
    sideShop[114:243,432:456]=sideShop[114:243,350:374][:,::-1]
    shop=register((sideShop,1),x,y,[
       (7.81,[0,148,285,398,547],[332,331,329,328,326]),
       (9.19,[0,149,285,399,549],[232,233,230,225,223]),
       (11.47,[0,148,285,407,552],[28,34,42,48,56])],
       [22.601,25.039,27.221,29.076,31.46])
    raw=blend(raw,photometry(shop,[184,196,197]),smooth((X-22.601)/.234)*smooth((11.5-Y)/.149))
    case=register(stage,x,y,[
       (6.18,[689,730,773],[491,486,484]),
       (7.74,[688,734,773],[431,431,431]),
       (8.58,[687,732,773],[395,394,394])],[23.237,25.039,26.782])
    raw=blend(raw,case,smooth((X-23.237)/.057)*smooth((26.782-X)/.043)*smooth((8.163-Y)/.064))
    cover(raw,x,y,X,Y,lambda u,v:(29.147+.718*(u-2.74),v),(1.583,3.899,5.519,9.202))
    # Cut out the old photo of the statues. The two close surveys
    # (sro21 and sro20) have separate geometry in front of these windows.
    cover(raw,x,y,X,Y,lambda u,v:(u-8.92,v),(13.266,15.08,11.84,14.983))
    cover(raw,x,y,X,Y,lambda u,v:(u+8.93,v),(17.111,20.16,11.84,14.981))
    cover(raw,x,y,X,Y,lambda u,v:(u-4.022,v),(15.013,17.10,12.566,16.11))
    raw=blend(raw,sample(raw,x,y,32.25-X,Y),smooth((X-4.234)/.23)*smooth((11.3-X)/.195)*smooth((Y-26.38)/.186))
    # Reuse the photographed narrow top cornice where a pair of lamp
    # highlights overexposes a 50 cm strip.
    raw=blend(raw,sample(raw,x,y,28.93+.41*np.sin(X),Y),smooth((X-5.23)/.11)*smooth((11.93-X)/.05)*smooth((Y-25.76)/.08)*smooth((26.61-Y)/.11))
    to_map(measure(raw),'schier')
    return raw

def insurance():
    x=np.linspace(31.457,63.764,2280);y=np.linspace(35.48,5.31,2112)
    X,Y=np.meshgrid(x,y)
    # Bevel of the 1890s building and the narrower three-axis neighbour.
    W=[31.457,33.322,36.377,39.37,41.082,44.1,48.202,52.485,56.73,60.612,63.764]
    raw=register(plate('iro20D',740),x,y,[
        (5.78,[-24,6,39,137,195,252,330,411,485,550,614],[496,496,494,493,492,490,487,482,480,475,471]),
        (12.04,[-4,16,85,154,197,254,331,413,484,553,608],[359,360,361,361,363,364,365,366,366,367,368]),
        (17.09,[14,39,101,163,203,259,333,412,484,547,599],[250,251,252,253,254,259,263,266,271,275,278]),
        (22.13,[24,51,114,174,207,260,333,409,479,541,591],[160,160,165,169,171,176,182,187,195,199,206]),
        (27.21,[38,74,127,180,213,262,335,407,477,535,583],[86,89,93,97,100,104,108,116,123,129,134]),
        (30.7,[50,80,136,183,219,267,337,406,473,532,580],[35,38,43,49,52,60,63,75,85,91,97]),
        (33.43,[55,82,137,189,221,267,338,405,472,532,573],[4,5,7,9,12,12,12,13,17,28,41])],W)
    pink=register(plate('sro13L',720),x,y,[
        (5.91,[210,239,283,331,360],[557,554,552,550,548]),
        (12.04,[210,238,283,331,359],[453,453,455,455,455]),
        (17.09,[210,240,284,327,357],[335,338,344,348,351]),
        (22.13,[210,241,283,326,357],[241,251,262,274,281]),
        (27.21,[212,242,284,325,354],[149,159,172,182,190]),
        (30.7,[213,243,280,322,350],[94,104,119,132,143]),
        (35.3,[214,243,279,321,348],[6,20,31,46,59])],W[:5])
    front=register(plate('iro24D',801),x,y,[
        (5.94,[145,215,300,398,475,574,635],[543,540,539,538,535,533,531]),
        (12.04,[161,219,304,396,478,569,628],[391,391,391,391,391,391,392]),
        (17.09,[176,229,307,394,482,561,614],[287,287,287,287,287,287,286]),
        (22.13,[183,241,313,394,477,561,607],[197,198,200,201,199,199,198]),
        (27.21,[192,248,314,394,475,552,602],[126,126,125,125,125,125,125]),
        (30.7,[203,254,317,394,474,543,594],[74,75,77,80,78,75,74]),
        (33.43,[211,254,320,395,475,541,584],[25,23,13,9,13,24,28])],W[4:])
    gate=register(plate('iro22L',337),x,y,[
        (5.94,[4,56,105,177,220,281,324],[440,438,436,433,433,433,432]),
        (12.04,[15,65,110,174,218,277,322],[341,342,344,345,345,345,345]),
        (17.09,[25,72,118,174,218,273,313],[253,255,257,260,263,266,269])],W[4:])
    raw=photometry(raw,[203,221,238])
    raw=blend(raw,photometry(front,[198,223,241]),smooth((Y-15.92)/.55)*smooth((X-41.041)/.33))
    raw=blend(raw,photometry(pink,[144,164,177]),smooth((41.244-X)/.34))
    gallery=register(plate('iro61L',640),x,y,[
      (17.09,[0,60,102,176,222,303,384,433,520,580,640],[412,411,409,407,399,402,396,392,384,379,376]),
      (22.13,[0,57,101,183,231,304,382,423,522,591,640],[219,221,218,227,208,213,203,213,188,188,194]),
      (24.57,[0,51,109,173,224,307,390,433,526,586,640],[142,141,142,142,143,138,136,128,118,119,120]),
      (27.21,[0,58,87,191,236,305,396,424,498,600,640],[68,62,55,44,74,79,55,21,24,22,18])],
      [46.075,46.984,48.211,50.171,50.842,52.485,54.192,54.906,56.718,58.028,59.03])
    raw=blend(raw,photometry(gallery,[238,240,243]),smooth((Y-17.013)/.213)*smooth((27.226-Y)/.264)
              *smooth((X-46.071)/.274)*smooth((59.027-X)/.133))
    gate=photometry(gate,[195,218,229])
    raw=blend(raw,gate,smooth((X-46.82)/.22)*smooth((58.33-X)/.37)*smooth((11.85-Y)/.12))
    # Side portal behind the traffic sign. Use the opposite pier of the
    # same doorway. A line of cars touches both shop windows below.
    h=sample(raw,x,y,104.97-X,Y)
    raw=blend(raw,h,smooth((X-47.06)/.14)*smooth((49.38-X)/.12)*smooth((10.09-Y)/.31))
    for left,right,top in [(31.4,41.19,7.46),(41.19,47.28,8.41),(58.01,63.8,7.92)]:
        a,b=np.searchsorted(x,[left,right])
        part=raw[:,a:b]
        v=np.argmin(abs(y-top))
        edge=np.median(part[v-27:v],axis=0)
        for j in range(v,len(y)):
            k=.875+.095*np.clip((y[j]-6.09)/.164,0,1)
            part[j]=np.uint8(np.clip(k*(edge*.914+part[v-25+(j-v)%25]*.086),0,255))
    cover(raw,x,y,X,Y,lambda u,v:(121.416-u,v),(60.954,61.754,5.31,9.636))
    cover(raw,x,y,X,Y,lambda u,v:(121.596-u,v),(62.266,63.789,5.31,11.418))
    cover(raw,x,y,X,Y,lambda u,v:(105.271-u,v),(47.659,49.046,5.31,10.328))
    # Do not bake the street curb, the yellow traffic poles, and
    # the road markings into the base of the portal.
    cover(raw,x,y,X,Y,lambda u,v:(u,6.69+np.abs((v-6.27)*.492)),(47.18,58.132,5.311,6.498))
    cover(raw,x,y,X,Y,lambda u,v:(72.601-u,v),(31.46,32.318,5.31,9.867))
    to_map(measure(raw),'insurance')
    return raw

def votives():
    """Vilím Amort, Stará a Nová doba, 1896.
    Two separate silhouettes. Left is the inclined figure. Right extends
    his hand. The relief at the back is inferred, not a measured scan.
    """
    mesh=(174,144)
    masks=[
      [[55,402],[81,393],[86,363],[95,344],[92,304],[103,293],[111,252],[114,211],
       [106,188],[112,173],[123,165],[112,137],[118,119],[138,114],[155,123],
       [165,146],[182,141],[193,143],[205,156],[217,185],[224,209],[237,222],
       [238,257],[272,265],[287,273],[298,298],[294,329],[284,342],[254,340],
       [246,370],[260,402],[253,418],[85,430],[74,421],[67,409]],
      [[28,150],[50,145],[77,147],[126,146],[160,132],[168,130],[162,101],
       [174,89],[200,83],[219,89],[227,97],[223,114],[229,132],[257,130],
       [263,145],[252,157],[277,191],[282,207],[272,219],[262,219],[269,237],
       [306,248],[315,258],[304,270],[316,301],[319,328],[337,349],[366,372],
       [364,384],[343,397],[333,417],[189,390],[165,379],[153,327],[121,324],
       [110,309],[112,282],[122,260],[139,250],[142,239],[170,232],[181,222],
       [153,206],[136,182],[131,166],[99,166],[67,161],[50,166],[40,163],[38,153]]]
    holes=[[[[123,301],[136,249],[143,269],[139,288],[131,328],[116,343]],
            [[142,239],[140,223],[154,240],[164,244],[145,246]]],[]]
    atlas=[];data=[]
    for i,(img,mask,box) in enumerate(zip(['sro21L','sro20L'],masks,
                                            [(51,102,307,435),(21,78,371,426)])):
        x1,y1,x2,y2=box
        gray=np.zeros((512,384),np.uint8)
        cv.fillPoly(gray,[np.int32(mask)],255)
        for hole in holes[i]:cv.fillPoly(gray,[np.int32(hole)],0)
        tex=cv.resize(read(img),(768,1024),interpolation=cv.INTER_AREA)
        high=cv.resize(gray,(768,1024),interpolation=cv.INTER_LINEAR)
        # Fade away seams where the unknown back of the side of the head
        # curves into the photograph. Avoid sampling the pale wall.
        local=cv.cvtColor(tex,cv.COLOR_BGR2GRAY)
        # The back wall is pale grey. Narrow the manually traced
        # silhouette near its outer edge using pixels of exposed wall.
        dist=cv.distanceTransform(np.uint8(high>132),cv.DIST_L2,5)
        field=cv.distanceTransform(np.uint8((high>132)&((local<119)|(dist>29))),
                                   cv.DIST_L2,5)
        color=tex.astype('f4')*[1.403,1.51,1.46]+10.
        tint=np.float32([67,78,87])
        color=tint+(color-tint)*smooth((field-1.)/5.8)[...,None]
        frame=np.uint8(np.clip(color,0,255))[y1*2:y2*2,x1*2:x2*2]
        atlas.append(cv.resize(frame,(640,646),interpolation=cv.INTER_LANCZOS4))
        y,x=np.mgrid[y2:y1:complex(0,mesh[1]+1),x1:x2:complex(0,mesh[0]+1)].astype('f4')
        thick=cv.remap(field,2*x,2*y,cv.INTER_LINEAR)
        img_l=cv.cvtColor(tex,cv.COLOR_BGR2GRAY)
        image=cv.remap(img_l.astype('f4'),2*x,2*y,cv.INTER_LINEAR)
        image-=cv.GaussianBlur(image,(0,0),3.6)
        relief=cv.GaussianBlur(np.minimum(1,thick/115.)**.55,(0,0),2.51)
        volume=np.uint8(np.clip(231*relief+image*.639+6.,2.,255.)*(thick>2.1))
        data.append(volume.tobytes())
    to_map(np.hstack(atlas),'amort')
    (OUT/'amort.bin').write_bytes(zlib.compress(b''.join(data),9))

def corner(schier):
    # Width from the two IPR vertices at the bevel, 4.177 metres.
    xx=np.linspace(0,1,450);yy=np.linspace(26.74,5.51,1950)
    X,Y=np.meshgrid(xx,yy)
    short=register(plate('sro8L',657,(383,1000,2379,3048)),xx,yy,[
        (6.12,[64,132,192],[675,674,672]),(11.54,[82,134,191],[531,533,534]),
        (16.32,[90,136,188],[392,397,398]),(21.18,[93,134,189],[239,240,243]),
        (26.74,[90,134,192],[117,114,110])],[0,.5,1])
    long=register(plate('sro7L',321),xx,yy,[
        (10.58,[30,169,321],[550,548,549]),(11.54,[14,169,321],[354,352,352]),
        (12.53,[19,171,311],[305,292,304]),(16.29,[36,170,303],[99,84,93]),
        (17.22,[54,170,286],[56,46,54])],[0,.5,1])
    shade=register(plate('sro14L',396),xx,yy,[
        (10.55,[55,199,355],[560,558,555]),(11.54,[52,200,353],[456,452,453]),
        (12.53,[53,199,344],[388,378,384]),(16.29,[39,196,329],[104,75,114]),
        (17.21,[59,193,316],[21,6,31])],[0,.5,1])
    term=smooth((Y-16.24)/.201)+.41*smooth((11.62-Y)/.13)
    long=blend(photometry(long,[197,211,221]),photometry(shade,[232,237,239]),term)
    raw=blend(photometry(short,[238,244,249]),long,smooth((Y-10.57)/.12)*smooth((17.23-Y)/.14))
    first=sample(schier,np.linspace(1.1,31.46,2048),np.linspace(30.25,5.51,1664),1.1+3.428*X,Y)
    raw=blend(raw,first,smooth((10.852-Y)/.147))
    to_map(raw,'bevel')

def pitch():
    # First clear section of red tile above the bevel. Fit the repeated
    # courses as separate bands to allow for the perspective of the photo.
    obs=read('sro8L')[1170:1342,964:1280]
    u,v=np.meshgrid(np.linspace(0,1,446),np.linspace(0,5,224))
    marks=np.float64([[29,52,448,95],[54,99,480,146],[83,145,506,191],
      [107,191,535,232],[130,235,563,274],[156,279,583,317]])
    a,b,c,d=[np.interp(v,np.arange(6),row) for row in marks.T]
    clay=cv.remap(obs,((a+(c-a)*u)/2).astype('f4'),((b+(d-b)*u)/2).astype('f4'),cv.INTER_CUBIC)
    to_map(measure(clay,1.149),'mansard')
    # The upper slope is a standing-seam sheet roof. The opposite
    # observation includes the full slope, though not the closer tiles.
    upper=read('sro8L')[1087:1170,1073:1430]
    u,v=np.meshgrid(np.linspace(0,1,234),np.linspace(0,1,162))
    cu=cv.remap(upper,((101+251*u+153*v)*.5174).astype('f4'),
        ((54+28*u+69*v)*.5174).astype('f4'),cv.INTER_CUBIC)
    to_map(measure(cu,1.3),'sheet')
    # Round columns in the February view. Resample per level for
    # changing perspective, including the two Ionic scrolls at the top.
    u=np.linspace(-1,1,356)
    sy=np.linspace(12.38,6.028,894)
    shaft=register(plate('sro2L',184,(711,1610,943,2525)),u,sy,[
        (6.02,[72,133,161],[723,723,721]),
        (7.121,[74,133,162],[617,613,610]),
        (10.698,[70,118,159],[208,209,207]),
        (10.839,[54,116,168],[184,187,181]),
        (10.996,[45,111,177],[144,143,144]),
        (11.091,[55,115,163],[132,131,131]),
        (11.31,[68,118,159],[106,106,105]),
        (11.481,[66,118,159],[95,94,97]),
        (11.646,[60,115,152],[81,82,82]),
        (12.21,[60,111,149],[28,28,28]),
        (12.38,[47,109,168],[2,2,2])],[-1,0,1])
    shaft=photometry(shaft,[123,114,98])
    shaft[sy<7.24]=cv.resize(shaft[(sy<8.689)&(sy>7.27)][::-1],(len(u),int((sy<7.24).sum())))
    to_map(measure(shaft,1.145),'portico')

if __name__=='__main__':
    corner(schier())
    insurance()
    votives()
    pitch()
