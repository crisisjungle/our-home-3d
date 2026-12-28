"""Observed inscriptions, bronze details and paving at Křižovnické náměstí."""
import cv2
import numpy as np
from materials import Sheet,patina
from calibration import project

def rectify(src, width, quad, size):
    w,h=size
    src=np.asarray(src)
    p=np.float32(quad).reshape(4,2)*(src.shape[1]/width)
    q=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    matrix=cv2.getPerspectiveTransform(p,q)
    return cv2.warpPerspective(src,matrix,size,flags=cv2.INTER_CUBIC)


def match(p,ref):
    a,b=np.percentile(p,[21,92],axis=(0,1))
    c,d=np.percentile(ref,[21,92],axis=(0,1))
    return np.clip((p-a)*(d-c)/np.maximum(7,b-a)+c,0,255).astype('u1')


def overlay(base,extra,polygon,feather=3):
    mask=np.zeros(base.shape[:2],np.uint8)
    cv2.fillPoly(mask,[np.int32(polygon)],255)
    t=cv2.GaussianBlur(mask,(0,0),feather)[:,:,None]/255
    return np.uint8(np.clip(base*(1-t)+extra*t,0,255))


def front(photos):
    # No single photograph clears all of the projecting bosses. Keep
    # the gold letters in situ, using the second frontal and the sloping
    # view to replace the small areas behind the crosses where possible.
    size=(650,461)
    a=rectify(photos.load('ke139L'),690,[47,110,599,57,582,437,27,475],size)
    b=rectify(photos.load('ke83L'),720,[290,896,450,895,449,1004,288,1005],size)
    c=photos.load('ke11L')
    # The diagonal camera sees the 'o' hidden by the stem, and the
    # bottom of the preceding 'm'. Bring the rows into local registration.
    M=np.float32([[1.66602,.19898,-631.96],[.94723,1.94401,-1019.15]])
    side=cv2.warpAffine(c,M,size)
    out=b.copy()
    # Keep the two isolated dots in 'Auctori', ignore the finial
    # and use only unlettered metal where the frame blocks every view.
    bronze=np.roll(b,154,axis=1)
    bronze[88:384,180:357]=cv2.resize(b[329:451,392:605],(177,296))
    out=overlay(out,bronze,[(265,123),(318,123),(293,188),(294,221),(376,223),
                             (373,249),(302,250),(301,346),(263,349),(267,240),
                             (198,257),(198,226),(272,219)],4)
    out=overlay(out,bronze,[(182,348),(362,344),(370,418),(176,418)],3)
    # Use the side view only inside the two letter contours.
    s=side.astype('f')
    sat=np.clip((s[:,:,0]-s[:,:,2]-16)/29,0,1)
    tint=s[:,:,1]/255
    gilt=np.float32([245,202,133])*tint[:,:,None]
    dark=cv2.GaussianBlur(np.roll(sat,4,axis=0),(0,0),1.1)
    fill=out*(1-dark[:,:,None]*.66)*(1-sat[:,:,None])+gilt*sat[:,:,None]
    out=overlay(out,fill,[(270,150),(307,150),(307,227),(270,227)],2)
    out=overlay(out,bronze,[(174,225),(389,226),(386,260),(167,260)],2)
    out=overlay(out,a,[(117,232),(155,229),(190,255),(126,261)],3)
    out=overlay(out,fill,[(254,274),(304,264),(325,263),(325,343),(248,344)],2)
    out[409:461]=out[347:399]
    return out


def back(photos):
    # Both towerlets obscure the date. Keep just the readable fragments.
    a=rectify(photos.load('ke10L'),960,[562,-35,748,54,747,180,562,75],(650,461))
    b=rectify(photos.load('ke9L'),960,[267,194,396,71,394,184,265,298],(650,461))
    b=cv2.warpAffine(b,np.float32([[.929,0,54],[.031,1.08,-10]]),(650,461))
    out=overlay(a,b,[(470,183),(632,172),(642,303),(482,301)],3)
    # On this overexposed, backlit side the background is brighter
    # than the casting in front. Isolate the surviving gilding.
    raw=out.astype('f')
    yellow=(raw[:,:,0]+raw[:,:,1])/2-raw[:,:,2]
    keep=np.zeros_like(yellow)
    for polygon in [
        [(244,75),(459,75),(459,181),(244,181)],
        [(67,192),(645,192),(644,306),(70,306)],
        [(84,323),(147,323),(100,404),(83,429)],
        [(228,326),(444,325),(398,418),(225,432)]]:
        cv2.fillPoly(keep,[np.int32(polygon)],1)
    mask=np.clip((yellow-9)/15,0,1)*keep
    bronze=cv2.resize(front(photos)[342:411,382:614],(650,461)).astype('f')
    t=(raw[:,:,1]/255)**1.25
    gold=np.float32([254,203,114])*t[:,:,None]
    shadow=cv2.GaussianBlur(np.roll(mask,5,axis=0),(0,0),2)
    result=bronze*(1-.83*shadow[:,:,None])*(1-mask[:,:,None])+gold*mask[:,:,None]
    return np.uint8(cv2.resize(result[46:438],(650,461)))


def pavement(photos,cam,axis):
    # Camera derived from the tower photograph. Only use empty pavement
    # on the west side. The crowds are outside this strip.
    Z,X=np.mgrid[-6:6:.0125,-6:6:.0125]
    plane=np.stack([X,axis*np.ones_like(X),Z],-1).reshape(-1,3)
    uv=project(plane,cam,[1920,1280]).reshape(*Z.shape,2).astype('f')
    return cv2.remap(photos.load('ke101L'),uv,None,cv2.INTER_CUBIC)


def sheet(photos,high):
    art=Sheet(photos,2048,1536)
    art.put('front',front(photos),(8,8))
    art.put('back',back(photos),(674,8))
    art.add('ke83L',(720,1078),(261,901,277,999),(72,443),(1341,8),label='lancet',finish='patina')
    art.add('ke83L',(720,1078),(259,825,494,840),(596,45),(1437,8),label='rim')
    art.add('ke8L',(720,960),(285,379,360,421),(278,164),(1437,75),label='west',finish='patina')
    art.add('ke7L',(720,960),(189,81,512,100),(557,43),(1437,255),label='frieze',finish='patina')
    art.add('ke7L',(720,960),(227,125,250,333),(74,546),(1341,473),label='mould',finish='patina')
    art.add('ke7L',(720,960),(158,699,207,815),(133,312),(1440,318),label='shaft',finish='patina')
    art.add('ke7L',(720,960),(389,719,468,816),(201,247),(1588,318),label='bronze',finish='patina')
    crest=rectify(photos.load('ke9L'),1440,[855,93,1077,237,1077,375,855,220],(261,165))
    art.put('east',patina(crest),(1738,75))
    # Photo slab samples for the two steps, the border and surrounding field.
    grade=pavement(photos,high,0)
    stone=pavement(photos,high,.2)
    deck=pavement(photos,high,.52)
    art.put('square',grade[90:905,14:165],(8,487))
    art.put('white',stone[272:295,416:475],(212,487))
    art.put('edge',stone[740:764,449:519],(212,684))
    def granite(sample):
        gray=np.mean(sample,axis=2,keepdims=True)
        return np.uint8(np.clip((sample*.398+gray*.602)*.745,0,255))
    art.put('step',granite(deck[603:643,428:481]),(212,739))
    art.put('granite',granite(deck[413:531,325:361]),(290,484))
    art.add('ke7L',(720,960),(219,659,532,686),(629,65),(388,578),label='chair',finish='patina')
    return art
