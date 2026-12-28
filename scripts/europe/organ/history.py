"""Milan, southern tornacoro. Vallardi, Tavola XL, second register.
The author gives a metric bar on this sheet. Use it for horizontal scale.
The vertical fit uses the mouldings as photographed in 2016 and 2018.
The profiles bound a shallow depth approximation, not a scan of the angels.
"""
from atlas import *
import subprocess

# Coordinates from (54,1210) at the plate's native 300 dpi. Follow the
# carried stone, head, wrists, wings, feet and the hanging ends separately.
angels=[
[(26,364),(27,353),(37,341),(36,326),(26,318),(26,308),(35,304),
 (28,276),(37,191),(22,142),(20,96),(29,83),(45,78),(34,61),(36,42),
 (43,28),(63,27),(78,39),(80,66),(92,61),(89,34),(96,28),(106,38),
 (111,14),(115,46),(133,64),(125,117),(116,128),(117,190),(123,244),
 (119,315),(127,361),(114,384),(69,388),(61,381),(62,362)],
[(455,391),(448,305),(443,250),(435,213),(440,168),(427,118),(433,77),
 (442,55),(445,11),(459,8),(503,18),(515,18),(521,26),(523,34),
 (548,35),(558,43),(544,77),(541,128),(534,188),(533,229),(540,330),
 (532,343),(519,359),(499,354),(490,361),(487,391)],
[(1010,367),(1008,350),(1014,337),(1010,304),(1026,237),(1034,201),
 (1017,192),(1000,155),(995,108),(1000,92),(1009,84),(994,66),
 (994,53),(1024,24),(1042,17),(1059,23),(1089,20),(1121,36),(1122,51),
 (1105,83),(1112,106),(1122,144),(1131,204),(1123,211),(1116,251),
 (1119,286),(1124,352),(1115,375),(1088,372),(1081,377),(1020,375)],
[(1438,375),(1441,319),(1437,310),(1434,278),(1439,248),(1434,239),
 (1437,175),(1428,151),(1431,85),(1406,74),(1406,58),(1437,26),
 (1439,3),(1447,0),(1455,26),(1436,60),(1460,66),(1467,33),(1475,19),
 (1488,17),(1501,27),(1508,28),(1510,19),(1529,34),(1534,63),
 (1526,70),(1536,92),(1535,151),(1522,188),(1528,246),(1526,255),
 (1525,290),(1533,366),(1527,375)]
]
# Independent raised fields for the embracing pair, retinue, dream,
# angel and the drapery. Only the oblique photo covers the first relief.
bodies=[
[(606,330),(605,309),(596,300),(599,268),(582,247),(600,205),(592,177),
 (598,150),(625,119),(638,120),(641,99),(653,92),(664,105),(665,129),
 (652,133),(678,144),(706,134),(713,154),(686,179),(696,202),(688,229),
 (708,251),(706,279),(685,299),(679,313),(687,328),(659,327),(646,307),
 (635,327)],
[(721,315),(736,297),(742,262),(750,203),(765,151),(789,121),(794,98),
 (812,95),(824,117),(817,132),(834,150),(863,165),(874,166),(855,180),
 (815,187),(815,236),(805,282),(821,326),(741,331)],
[(831,119),(836,94),(853,89),(879,117),(902,133),(916,160),(922,202),
 (954,247),(944,280),(936,308),(851,313),(829,277),(843,236),(836,190),
 (875,168),(837,154)],
[(1156,326),(1168,291),(1159,267),(1164,204),(1182,189),(1170,174),
 (1238,149),(1267,135),(1298,131),(1308,164),(1331,193),(1338,222),
 (1321,254),(1312,280),(1275,282),(1240,263),(1220,273),(1199,323)],
[(1160,64),(1186,83),(1251,82),(1276,105),(1265,126),(1222,139),
 (1201,129),(1190,106)],
[(1341,326),(1325,250),(1339,194),(1335,169),(1355,146),(1366,149),
 (1378,179),(1382,238),(1372,307)]
]
fields=[(14,132,21,388),(144,396,37,344),(420,559,7,390),
 (577,975,43,338),(990,1133,12,376),(1156,1389,37,332),(1400,1535,0,375)]

def elevation():
    pg=root/'vall159.pgm'
    if not pg.is_file():
        subprocess.run(['pdftoppm','-f','159','-l','159','-r','300','-singlefile','-gray',
                        str(milan/'Vallardi.pdf'),str(pg.with_suffix(''))],check=True)
    a=cv.imread(str(pg),0)
    assert a.shape[0]==3000 and 1988<=a.shape[1]<=1991,a.shape
    return a[1210:1616,54:1590].astype('f')

def contour(shape,path):
    m=np.zeros(shape,np.uint8)
    cv.fillPoly(m,[np.int32(path)],1)
    return cv.distanceTransform(m,cv.DIST_L2,5)

def blur(u,s):
    return cv.GaussianBlur(u,(0,0),s)

def carve():
    sheet=elevation()
    dark=np.clip((225-sheet)/94,0,1)
    g,mask=np.zeros_like(dark),np.zeros_like(dark)
    branches=[]
    for poly in angels:
        d=contour(dark.shape,poly)
        mask=np.maximum(mask,np.clip((d-1)*.32,0,1))
        centre=np.sqrt(np.clip(1.-np.square(np.maximum(0,1.-d/47)),0.,1.))
        basic=centre*38+np.minimum(d*.91,12)
        g=np.maximum(g,basic)
        branches.append(np.uint8(d>0))
    for poly in bodies:
        d=contour(dark.shape,poly)
        g=np.maximum(g,np.minimum(1,np.sqrt(d/26))*15.2)
    # Convert the engraved contour into a low step followed by a fine
    # groove. Keep that groove shallow enough to preserve the oval faces.
    line=blur(dark,.87)
    r=cv.distanceTransform(np.uint8(line<.193),cv.DIST_L2,5)
    m=np.clip((10-r)*.14,0.,1.)
    detail=np.sqrt(np.clip(r,0,11))*1.12-1.2*line
    height=blur(g,1.58)+blur(detail,1.14)
    height+=np.minimum(8,blur(g,4))*.168
    height[25:357,135:396]=0
    pic=modern()[1].astype('f')
    # Observed relief of the Annunciation. Use value primarily for the
    # shadows in the surface. No extrusion based on colour alone.
    d=cv.resize(cv.cvtColor(pic,cv.COLOR_BGR2GRAY),(252,290),interpolation=cv.INTER_CUBIC)
    a=(d-blur(d,14))*.066
    height[43:333,142:394]=blur(a,2.91)+4.5
    # Screen normal and ambient occlusion with a raised light to the left.
    v,u=np.gradient(blur(height,1.26))
    norm=np.sqrt(1+u*u+v*v)
    shade=(.295*u+.668*v+.688)/norm
    shadows=np.minimum(1,blur(np.maximum(0,blur(g,9)-g),2)*.106)
    attenuation=(1-.073*m-.403*line-.21*shadows)*np.clip(.813+.318*shade,.585,1.09)
    ident=(.91+.096*mask)
    luma=(213.*attenuation+11)*ident
    stone=luma[...,None]*np.array([.922,.973,1.],dtype='f')
    stone[37:344,144:396]=cv.resize(pic,(252,307),interpolation=cv.INTER_CUBIC)*.892
    # Outer strips are retained regardless of whether they are contact
    # edges or folds in the drawing. No hard silhouettes in a cast shadow.
    samples=[];buf=[]
    for i,(l,r,t,b) in enumerate(fields):
        x=max(0,l-2)
        w,h=r-x,b-t
        figure=i%2==0
        nx,ny=int(np.ceil(w/3.41)),int(np.ceil(h/3.41))
        yy,xx=np.indices((ny+1,nx+1),dtype='f')
        xp=x+xx*w/nx
        yp=b-yy*h/ny
        z=cv.remap(blur(height,.88),xp,yp,cv.INTER_CUBIC)
        if figure:
            active=cv.remap(branches[i//2],xp,yp,cv.INTER_NEAREST)
            z=(z.clip(0,100)+11)*active
        else:
            z=z.clip(0,100)+5
        samples.append(dict(x=x,y=t,w=w,h=h,nx=nx,ny=ny,off=sum(map(len,buf)),figure=figure))
        buf.append(u8(z*3.22).tobytes())
    return u8(stone),samples,b''.join(buf)

def build():
    pic,rows,z=carve()
    Image.fromarray(pic[:,:,::-1]).save(out/'vallardi.webp',quality=93,method=5)
    (out/'vallardi.bin').write_bytes(z)
    (out/'vallardi.json').write_text(json.dumps(rows,indent=2)+'\n')
    cv.imwrite(str(root/'frieze.jpg'),pic,[cv.IMWRITE_JPEG_QUALITY,97])
    return len(z)

if __name__=='__main__':build()
