"""Make the local San Raffaele texture sheets using the licensed originals.

Run from a scratch directory with numbered original photographs in rf/.
No photographed pavement users are put into meshes. Source pixel bounds,
ray projection parameters and patch layout stay available for verification.
"""
from projection import *
import argparse
from PIL import Image

patches={}
panels={}
projectors={}
def put(key,pixels):
    assert key not in patches
    patches[key]=pixels
def crop(key,i,rect,w):
    l,t,r,b=rect
    q=photograph(i)[t:b,l:r]
    h=round(q.shape[0]*w/q.shape[1])
    put(key,cv.resize(q,(w,h),interpolation=cv.INTER_AREA))
    o,m,f,c,k1,k2=camera(i)
    projectors[key]=dict(i=i,o=o.round(6).tolist(),m=m.round(8).ravel().tolist(),f=round(f,5),c=c.round(3).tolist(),k=[round(k1,7),round(k2,7)],rect=rect)
def cut(key,i,ext,z,w,h=None,mask=None):
    a,y,b,H=ext
    if h is None:h=round(w*abs((H-y)/(b-a)))
    x,Y=rectangle(ext,w,h)
    xyz=np.stack((x,Y,x*0+z),-1)
    if mask is not None:mask(xyz)
    put(key,sample(i,xyz))
    panels[key]=ext
def pieces(dest):
    from herms import heads
    for name,image in heads(dest):put(name,image)
    # Stone faces, capitals and projective regions above the lintels.
    crop('innerMask',15,[361,1175,1452,2496],443)
    crop('outerMask',10,[1778,818,2998,1899],483)
    crop('outerBack',15,[2500,1248,3695,2900],470)
    crop('left',12,[456,1990,1841,2780],726)
    crop('pierL',14,[487,1208,1192,1997],661)
    crop('pierR',14,[2700,1228,3400,1982],664)
    crop('inside',16,[480,26,2320,1705],1104)
    crop('finial',13,[112,545,3931,3009],1416)
    crop('attic',12,[821,565,3278,2320],1560)
    # The real handrail crosses the left half of the door. Only this part
    # of the wood is sampled from the opposite leaf. Model the rail separately.
    def rail(p):
        x,y=p[...,0],p[...,1]
        m=(y<1.24)&(x<-.57)
        x[m]=-x[m]
    cut('oak',16,[-.888,.453,.888,3.625],.01,744,mask=rail)
    # No cars or seated visitors on the lower side leaves.
    cut('oakSide',14,[3.746,.477,5.071,3.298],.01,308)
    cut('lining',16,[1.323,1.67,1.49,4.27],.085,74)
    cut('stone',14,[2.773,.61,3.032,.871],.355,91)
    cut('shale',16,[.233,.298,.796,.344],.208,230)
    cut('cove',16,[.992,1.28,1.174,3.78],.122,83)
    cut('fascia',14,[1.821,1.248,2.176,3.171],.357,146)
    cut('fasciaL',14,[-3.101,1.247,-2.756,3.167],.357,139)
    cut('lion',16,[1.727,3.123,2.323,3.827],.397,300)
    cut('lionL',16,[-2.339,3.146,-1.72,3.81],.403,301)
    cut('granite',16,[1.844,3.951,2.165,4.382],.381,157)
    cut('urn',14,[2.077,1.273,2.858,2.321],.12,192)
    cut('urnL',14,[-2.827,1.267,-2.064,2.321],.12,201)
    cut('capital',12,[1.719,10.868,2.343,11.379],.65,216)
    cut('red',12,[1.919,7.37,2.145,10.652],.69,77)
    cut('back',12,[-2.704,7.38,-2.264,10.656],-.02,130)
    cut('wing',14,[3.594,3.605,5.221,4.453],.174,372)
    cut('grille',14,[3.713,4.682,5.122,5.38],.026,322)
    cut('fret',14,[1.824,6.168,3.092,6.446],.734,286)
    cut('marble',12,[-.453,8.314,.441,9.793],-.161,283)
    cut('shaft',12,[.641,8.076,.745,9.71],.255,37)
    cut('front',14,[2.702,.514,3.0,.951],.316,84)
    cut('dentil',13,[-.94,11.844,.94,12.061],.267,820)

def pack(out,border=6):
    # First-fit decreasing height. Keep five mip levels usable around
    # small narrow bands with replicated stone at the boundary.
    def choose(w):
        layout={}
    
        lanes=[]
        y=0
        used=0
        for name,img in sorted(patches.items(),key=lambda p:-p[1].shape[0]):
            H,W=img.shape[:2]
            dx,dy=W+2*border,H+2*border
            for lane in lanes:
                if lane[0]+dx<=w:break
            else:
                lane=[0,y];lanes.append(lane);y+=dy
            layout[name]=[lane[0]+border,lane[1]+border,W,H]
            lane[0]+=dx
            used+=W*H
        h=(y+15)//16*16
        return (w*h if h<=4096 else 1<<31,w,h,used,layout)
    _,w,h,used,layout=min(choose(w) for w in range(3072,4097,32))
    assert h<=4096,h
    atlas=np.full((h,w,3),142,dtype=np.uint8)
    for name,(x,y,W,H) in layout.items():
        atlas[y-border:y+H+border,x-border:x+W+border]=cv.copyMakeBorder(patches[name],border,border,border,border,cv.BORDER_REPLICATE)
    meta=dict(size=[w,h],patch=layout,source=projectors,plane=panels)
    (out/'raffaele.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')
    Image.fromarray(atlas[:,:,::-1]).save(out/'raffaele.webp',quality=92,method=6)
    print(len(layout),'pieces',w,h,round(used/(w*h),3))
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dest',type=Path)
    dest=parser.parse_args().dest
    pieces(dest)
    pack(dest)
