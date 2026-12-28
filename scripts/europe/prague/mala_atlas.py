"""Orthorectified Prague fronts for 35/21 and 36/22.

Only the façade planes visible in licensed images are sampled. The arcades
are modelled separately and have unoccupied piers, floors and reveals.
"""
from mala_beseda import *
from mala_survey import BASE
from PIL import Image
from scipy.ndimage import map_coordinates

def sample(img,xy):
    return cv2.remap(img,np.float32(xy),None,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def rect(img,corners,w,h):
    xy=np.float32([[0,0],[w,0],[w,h],[0,h]])
    M=cv2.getPerspectiveTransform(np.float32(corners),xy)
    return cv2.warpPerspective(img,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def read(k):
    obj=next((TEMP/'refs').glob(k+'-*.jpg'))
    return cv2.imread(str(obj))
def save(name,a):
    im=np.clip(a,0,255).astype('u1')
    Image.fromarray(im[:,:,::-1]).save(BASE/(name+'.webp'),quality=91,method=6)
def blend(t):
    t=np.clip(t,0.,1.)
    return t*t*(3.-2.*t)

def front():
    cams,q=solve()
    u,y=np.meshgrid((np.arange(1920)+.5)/56-1.,36-(np.arange(1344)+.5)/56)
    ims={}
    for k,p in cams.items():
        # The wall is slightly recessed behind the pilaster faces. Preserve
        # the true station spacing. Only soften the transition at each band.
        z=blend((y-14.5)/.66)*blend((26.25-y)/.86)
        d=-.32+(.057 if k=='b22'else -.025)*z
        v=y+.09*blend((21.5-y)/1.1)*blend((y-14.48)/.8)
        x,w=np.moveaxis(B.grid(u,d),-1,0)
        xyz=np.stack([x,v,w],axis=-1)
        im=sample(photo(k),camera(p,k,xyz)).astype('f4')
        if k=='b32':
            im=(im*np.array([1.226,1.009,.902])-10.5)*.945+15.
        else:
            im=im*np.array([.933,.998,1.043])*1.115
        ims[k]=im
    weight=blend((u-14.)/1.94)
    # Use the clean bays seen from the opposite side of each hanging banner.
    patches=blend((y-15.27)/.7)*blend((20.45-y)/.7)
    weight=np.clip(weight+patches*blend((u-9.3)/1.6)*blend((16.54-u)/.74)
             -patches*blend((u-21.45)/.8)*blend((26.65-u)/.8),0.,1.)
    # The published restored gable is clearer in the 2017 frame.
    weight+=blend((y-26.72)/.41)*(1.-weight)*blend((u-5.97)/1.44)
    # Below the arcade spring there are cars. The geometry there uses the
    # visible ashlar and reveals of the actual arcade, not those pixels.
    img=ims['b32']*(1.-weight[...,None])+ims['b22']*weight[...,None]
    # The original streetlights occlude the second and third sills. The
    # fourth bay has the same two casements and unobstructed stone band.
    # Transfer only between equivalent courses of this actual elevation.
    for a,b in [(425,688),(708,983),(1298,1549)]:
        t=ims['b22'][861:1181,1011:1281]
        strip=cv2.resize(t.astype('f4'),(b-a,len(t)),interpolation=cv2.INTER_CUBIC)
        f=np.minimum(np.arange(b-a),np.arange(b-a)[::-1])
        alpha=blend((f-1.)/13.)[None,:]*blend(np.minimum(np.arange(len(t)),np.arange(len(t))[::-1])[:,None]/20.)
        img[861:1181,a:b]=(1.-alpha[...,None])*img[861:1181,a:b]+alpha[...,None]*strip
    img[y<14.8]=[130,138,148]
    save('beseda',img)

def vecino():
    # Upper wall of 36/22. Oblique 2017 view corrected to the measured
    # width. Remove only a street lantern in the image plane by mapping
    # the same six-pane casement and painted surround from the other end.
    f=read('f5')
    q=rect(f,[(268,339),(1792,308),(1798,847),(272,866)],1568,560)
    # Centre of the lamp at u~1.99, over the narrow blank between windows.
    other=q[:,::-1]
    for left,top,right,bot in [(102,187,272,291),(169,287,210,560)]:
        copy=other[top:bot,left:right]
        q[top:bot,left:right]=copy
    save('flavin',q)
    f1=read('f1')
    fresco=rect(f1,[(173,78),(764,81),(811,1372),(146,1376)],528,1136)
    save('koruna',fresco)

def detail():
    out=np.zeros((1024,1536,3),'u1')
    f=read('f5')
    # The roof above the upper floor includes four glazed openings in the
    # actual tile course. Its centre is hidden below the curved dormer.
    whole=rect(f,[(345,179),(1769,114),(1825,276),(239,312)],1536,304)
    out[0:304]=whole
    dorm=rect(f,[(830,45),(1175,42),(1170,278),(835,280)],528,392)
    out[312:704,:528]=dorm
    # Slate-blue ceramic or copper sheeting from the curved roof at 35/21.
    # Here and below, crop only a clear surface. The silhouette comes from
    # the two views and the independent IPR elevations.
    b=read('b22')
    out[312:512,540:1052]=rect(b,[(1263,411),(1347,359),(1348,428),(1261,491)],512,200)
    out[312:512,1064:]=rect(f,[(773,190),(851,186),(835,264),(759,265)],472,200)
    # Positive stone profile and underside from the actual piers.
    out[520:1024,540:828]=rect(f,[(614,1025),(665,1026),(665,1134),(615,1133)],288,504)
    out[520:1024,836:1080]=rect(b,[(1323,1959),(1375,1951),(1370,2133),(1322,2134)],244,504)
    # The north arcade of 76178, under the visible arch rather than the
    # traffic signs in front of it. Retain the warm window tone under cover.
    out[520:1024,1088:]=rect(f,[(779,993),(904,994),(898,1101),(781,1102)],448,504)
    out[712:1024,:528]=rect(f,[(1732,361),(1780,361),(1782,783),(1736,786)],528,312)
    save('hallParts',out)
    passage=read('b11')
    glass=rect(passage,[(201,281),(310,371),(308,683),(199,753)],380,644)
    save('passage',glass)
if __name__=='__main__':front();vecino();detail()
