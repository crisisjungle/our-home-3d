"""Extract San Raffaele's individual interior elements. Only the attribution-
licensed Dall'Orto photographs and the 2021 CC BY-SA organ are sampled.
The two central views used for line measurement never enter the texture.
"""
from projection import *
import argparse
from PIL import Image

cal=json.loads((here/'hall.json').read_text())
meta={int(k):q for k,q in cal['source'].items()}
root=Path(os.environ.get('SAN_RAFFAELE_INTERIOR','ri'))
@lru_cache(maxsize=4)
def original(k):
    b=(root/f'{k}.jpg').read_bytes()
    assert hashlib.sha256(b).hexdigest()==meta[k]['sha256'],meta[k]['info']
    return cv.imdecode(np.frombuffer(b,np.uint8),cv.IMREAD_COLOR|cv.IMREAD_IGNORE_ORIENTATION)
patches={}
def put(name,pic,light=1,balance=(1,1,1),gamma=1):
    # Loosen the cast of the sanctuary lighting before applying in-game lamps.
    p=np.clip(pic.astype('f')*np.asarray(balance)[::-1]*light/255,0,1)
    patches[name]=np.uint8(p**gamma*255+.5)
def rect(name,k,box,w,h=None,**kw):
    x,y,r,b=box
    if h is None:h=round(w*(b-y)/(r-x))
    put(name,cv.resize(original(k)[y:b,x:r],(w,h),interpolation=cv.INTER_AREA),**kw)
def quad(name,k,pts,w,h,**kw):
    H=cv.getPerspectiveTransform(np.float32(pts),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    put(name,cv.warpPerspective(original(k),H,(w,h),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE),**kw)
def paintings():
    # A continuous UV between the two individually traced borders of
    # each fresco. Avoid the two narrow suspension wires in Dall'Orto 6450.
    def web(key,L,R,w,h):
        t,v=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h))
        def side(a):
            d=np.linspace(0,1,len(a))
            return np.stack([np.interp(t,d,q)for q in zip(*a)],-1)
        a,b=side(L),side(R)
        uv=a+(b-a)*v[...,None]
        x,y=uv[...,0],uv[...,1]
        gap=257.8-.118*x
        # Ray samples on the wire itself are not part of the painting.
        skip=abs(y-gap)<3.6
        y[skip]=gap[skip]+np.where(y[skip]>gap[skip],3.7,-3.7)
        xy=(uv+[451,411]).astype('f')
        put(key,cv.remap(original(0),xy,None,cv.INTER_LINEAR),light=2.31,balance=(1.,1.08,1.17),gamma=.846)
    web('eastWeb',[(267,264),(322,184),(365,149),(404,142),(453,148),(514,179),(558,224)],
        [(265,271),(305,244),(358,215),(416,205),(477,204),(524,217),(557,231)],372,189)
    web('northWeb',[(196,141),(251,122),(295,121),(297,146),(265,189),(232,234),(210,271)],
        [(194,148),(171,161),(164,177),(173,198),(187,225),(199,247),(207,274)],288,191)
    web('southWeb',[(480,91),(469,90),(456,98),(471,115),(512,142),(548,175)],
        [(487,95),(506,106),(516,119),(536,145),(544,158),(551,173)],189,152)
    web('westWeb',[(225,107),(287,89),(365,77),(413,74),(421,72)],
        [(225,106),(270,84),(314,72),(368,66),(421,71)],247,54)
    rect('roundel',0,[783,503,877,535],122,122,light=2.271,gamma=.91)
def build():
    # Frame corners are clockwise from top left.
    quad('tobias',3,[(9,12),(1050,9),(1044,1697),(6,1696)],686,1104,light=1.26,gamma=.851)
    quad('jerome',5,[(92,198),(1090,32),(1169,1719),(61,1724)],613,933,light=1.11,gamma=.92)
    quad('matthew',28,[(49,184),(316,223),(407,716),(3,718)],376,649,light=1.09,gamma=.92)
    quad('figino',30,[(76,116),(446,53),(498,742),(2,758)],387,637,light=1.11,gamma=.94)
    # Presbytery at left, including the painted upper lunette and Christ.
    quad('elijah',6,[(406,761),(622,863),(635,1184),(405,1142)],296,312,light=2.21,gamma=.72)
    quad('lunette',2,[(880,506),(1203,484),(1251,657),(908,671)],426,213,light=1.48,balance=(1,1.23,1.71),gamma=.76)
    quad('paliotto',6,[(1058,1278),(1144,1272),(1150,1391),(1035,1399)],185,116,light=1.74,gamma=.67)
    quad('angel',6,[(839,1063),(916,1054),(917,1203),(839,1206)],73,140,light=1.57,gamma=.94)
    rect('redeemer',6,[1023,727,1070,816],78,151,light=2.023,gamma=.762)
    rect('tempietto',6,[986,816,1129,969],190,206,light=2.253,gamma=.701)
    quad('altarStone',6,[(849,1221),(888,1219),(890,1296),(848,1298)],133,170,light=2.12,gamma=.751)
    rect('altarFront',6,[997,1121,1085,1268],94,156,light=1.83,gamma=.702)
    # Frescoed webs. Keep the ochre boundaries on their own curves. The two
    # nearest slivers are much less well constrained than the far mural.
    warm=dict(light=1.01,balance=(1.,1.18,1.40),gamma=.89)
    paintings()
    # Decorations on the archivolts, frieze, windows and granite shafts.
    rect('coffer',0,[760,450,786,470],70,70,light=1.77,balance=(1,1.25,1.38))
    rect('band',6,[765,691,1022,794],272,113,light=1.52,balance=(1,1.11,1.18))
    quad('aisle',0,[(121,496),(222,607),(218,664),(116,557)],135,115,light=1.6,gamma=.79)
    quad('column',0,[(220,1039),(268,1039),(252,1375),(194,1375)],58,337,light=1.58,gamma=.84)
    rect('plaster',6,[848,865,931,1026],83,161,light=1.33)
    rect('floor',11,[617,1088,1299,1304],544,178,light=1.926,balance=(.91,1.11,1.22))
    rect('creamFloor',12,[18,1984,355,2047],315,103,light=1.031,balance=(.91,1.02,1.09))
    rect('darkFloor',12,[114,1942,488,1969],352,44,light=1.51)
    quad('redFloor',12,[(86,1726),(288,1727),(215,1898),(16,1898)],205,174,light=1.09)
    rect('rail',6,[445,1591,997,1646],521,62,light=1.47)
    quad('step',6,[(485,1644),(1085,1667),(1082,1714),(482,1682)],551,54,light=1.37)
    # Woodwork and book-rest mouldings on the Dall'Orto photographs.
    rect('oak',0,[433,1811,964,1969],512,175,light=.67,balance=(.78,.85,1.08))
    rect('pew',0,[451,1626,969,1737],460,126,light=.69)
    # Two marble chapel ensembles at the third bay.
    quad('virgin',9,[(492,647),(899,676),(863,1360),(512,1345)],416,722,light=1.035)
    quad('niche',9,[(272,306),(1010,437),(1190,1454),(154,1397)],710,1010,light=1.066)
    quad('inlay',11,[(347,329),(1566,313),(1514,863),(362,857)],912,428,light=1.066)
    rect('pedestal',9,[416,1411,933,1597],416,163)
    quad('mantle',11,[(158,215),(1852,179),(1844,329),(157,347)],688,73,light=1.182)
    quad('cherub',11,[(220,304),(449,336),(388,724),(296,727)],132,214)
    rect('agate',11,[101,431,237,657],134,227,light=1.46)
    rect('red',6,[491,1602,829,1631],281,57,light=1.414)
    # The late twentieth-century organ. The central case, keydesk,
    # pedalboard, pipe fields and reliefs get separate pieces.
    rect('case',12,[333,913,816,1609],476)
    rect('manual',12,[364,1141,783,1229],410)
    rect('pedals',12,[257,1610,892,1774],601)
    rect('pipes',12,[421,370,741,877],320)
    rect('wingPipe',12,[53,425,254,1245],201)
    rect('flatPipe',12,[277,550,397,879],120)
    rect('organWood',12,[438,1342,545,1467],107)
    rect('carved',12,[89,1302,257,1600],166)
    rect('side',12,[51,1305,151,1597],101)
def pack(out,name='sanctuary'):
    b=6
    def stack(w):
        rows=[];h=0;layout={}
        for k,img in sorted(patches.items(),key=lambda p:-p[1].shape[0]):
            Y,X=img.shape[:2];width=X+b*2
            for row in rows:
                if row[0]+width<=w:break
            else:
                row=[0,h];rows.append(row);h+=Y+b*2
            layout[k]=[row[0]+b,row[1]+b,X,Y]
            row[0]+=width
        h=((h+15)//16)*16
        return w*h if h<=3776 else 2**25,w,h,layout
    _,w,h,L=min(stack(j)for j in range(2240,3521,32))
    atlas=np.full((h,w,3),130,np.uint8)
    for k,(x,y,W,H)in L.items():
        atlas[y-b:y+H+b,x-b:x+W+b]=cv.copyMakeBorder(patches[k],b,b,b,b,cv.BORDER_REPLICATE)
    Image.fromarray(atlas[:,:,::-1]).save(out/(name+'.webp'),quality=92,method=6)
    (out/(name+'.json')).write_text(json.dumps(dict(size=[w,h],patch=L),separators=(',',':'))+'\n')
    print(w,h,len(L))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('dest',type=Path)
    build()
    pack(p.parse_args().dest)
