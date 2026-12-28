#!/usr/bin/env python3
"""The three apse-window bays. See crossFilm.py for the placement.
Pass the external study root, never a generated tour, as argv[1].
"""
from plates import *
def crucifix():
    # The apparent tapered cream ground is a rectangle between four
    # independent bronze rails. Model the cross as relief on that plate.
    H=paste('tunica','da146',455,[[87,114],[381,28],[415,585],[48,572]],916,1310)
    # Second negative, facing the embroidery, not another instance.
    # The brocade repeats so often that unseeded descriptors coincide.
    # Use manually identified corners, then local interpolation of the
    # motion of the collar and the tapered sleeves in the second plate.
    from scipy.interpolate import RBFInterpolator
    pairs=[
       [417,250,367,92],[547,251,530,96],[486,315,447,151],[463,366,442,208],
       [436,429,407,283],[469,427,455,281],[454,445,429,306],[459,484,438,362],
       [412,392,378,248],[518,415,522,264],[552,477,570,357],
       [177,512,35,398],[179,600,36,518],[421,503,405,389],[471,512,471,404],
       [538,479,551,361],[792,516,894,410],[785,600,907,517],
       [313,613,222,533],[380,635,340,555],[587,632,634,548],[640,611,691,529],
       [644,618,703,543],[778,495,867,376],[779,472,859,336],[187,498,53,371],
       [405,487,368,358],[733,565,817,466],[278,551,176,455]
    ]
    m1,m2=np.split(np.float32(pairs),2,axis=1)
    u,v=np.meshgrid(np.arange(916),np.arange(720))
    Y,X=np.mgrid[0:721:6,0:925:6]
    a=RBFInterpolator(m1,m2*2,smoothing=3.76)(np.column_stack((X.ravel(),Y.ravel())))
    grid=np.float32(a.reshape((*X.shape,2)))
    warp=cv.remap(grid,np.float32(u/6),np.float32(v/6),cv.INTER_CUBIC)
    hit=cv.remap(image('da147'),warp,None,cv.INTER_LANCZOS4)
    base=patches['tunica'][:720]
    weight=np.clip(np.minimum.reduce([u-176,791-u,v-281,663-v])/37.,0,1)
    keep=np.zeros((720,916),dtype='u1')
    cv.fillPoly(keep,[np.int32([[436,324],[516,324],[524,446],[538,479],[641,499],[719,509],
         [777,520],[771,592],[637,604],[602,612],[584,618],[576,639],[577,667],
         [397,667],[389,637],[377,619],[326,609],[189,589],[185,522],[324,511],[423,505],
         [432,477],[412,417],[418,365]])],255)
    weight*=cv.GaussianBlur(keep,(19,19),4.6)/255.
    weight[:,709:]*=np.clip((770-u[:,709:])/71.,0.,1.)
    src=hit.astype('f4')*[.91,.92,.96]
    base[:]=np.clip(base*(1-weight[:,:,None])+src*weight[:,:,None],0,255).astype('u1')
    paste('bert','da144',512,[(133,7),(372,6),(417,655),(102,657)],586,1229)
    paste('synod','da148',532,[(109,76),(408,90),(432,542),(100,549)],662,975,1.02)
    paste('leo','da143',545,[(127,120),(438,119),(448,265),(105,264)],1038,453,1.18)
    paste('bosio','da149',474,[(44,46),(398,42),(435,243),(31,248)],911,478)
    paste('corrado','da150',466,[(127,87),(383,83),(394,263),(111,258)],883,555)
    if __import__('os').environ.get('PROOF'):
        for k,v in patches.items():
            Image.fromarray(v).save(work/('milan/choirWalls/'+k+'.jpg'),quality=96)
if __name__=='__main__':
    crucifix()
    pack('apseTablets',2560)
