"""IPR sections through the upper western front of Malá Strana St Nicholas.
All distances in metres. Camera calibration was done at 960 x 1440.
"""
from pathlib import Path
import numpy as np
import cv2 as cv

# Chabe01 · Église St Nicolas Mala Strana Prague 10
pose=(2.8385,.223,44.8048,-.057,-.3025,.0084,1344.3237)
def projection(U,Y,D):
    x,y,z,a,b,c,f=pose
    for axis,r in ((1,a),(0,b),(2,c)):
        i,j=(axis+1)%3,(axis+2)%3
        M=np.eye(3)
        M[i,i]=M[j,j]=np.cos(r)
        M[i,j]=-np.sin(r)
        M[j,i]=np.sin(r)
        if axis==1:V=np.stack([U-x,Y-y,D-z],-1).reshape(-1,3)
        V=V@M.T
    u,v,q=V.T
    return np.stack([480-f*u/q,720+f*v/q],-1).reshape(*U.shape,2)
def plaster(photo,dest):
    ppm=64
    U,Y=np.meshgrid(np.arange(-16,16,1/ppm),37-np.arange(0,26,1/ppm))
    x=np.abs(U)
    D=np.interp(x,[0,1.41,2.46,4.91,5.79,7.63,8.61,10.8,12.1,13.4,14.68,15.41,16],[-.346,-.266,.48,.54,.19,1.029,.607,.51,.602,.843,1.26,.92,.531])
    D=np.where(Y>24,np.interp(x,[0,1.226,2.743,4.728,5.6,7.14,14,16],[-.25,-.09,.528,.457,.123,.8,.634,.367]),D)
    pixels=projection(U,Y,cv.GaussianBlur(D,(0,0),24))
    raw=photo('w79')
    im=cv.remap(raw,np.float32(pixels*raw.shape[1]/960),None,cv.INTER_LANCZOS4)
    # Behind the standing figures and the open balustrade, continue the
    # photographed vertical runs of each pier. Do not repeat the figures.
    A=im.copy()
    sample=16.48-np.maximum(0,(16.48-Y))*.081
    replace=((x<7.4)&(Y<12.96))|((x>4.01)&(x<7.26)&(Y<15.864))
    im[replace]=A[np.rint((37-sample[replace])*ppm).astype(int),np.rint((U[replace]+16)*ppm).astype(int)]
    # End panels below the taller corner saints and the central niche.
    for a,b in [(6.954,7.993),(13.403,14.737)]:
        pick=(x>a)&(x<b)&(Y>25.048)&(Y<28.8)
        im[pick]=A[round((37-24.43)*ppm),np.rint((U[pick]+16)*ppm).astype(int)]
    patch=(x<.804)&(Y<30.562)&(Y>28.)
    im[patch]=A[np.rint((37-Y[patch])*ppm).astype(int),np.rint((16.944+np.abs(U[patch])*.313)*ppm).astype(int)]
    # Extrude nearest stone colour over the sky edge for clean mip maps.
    sky=(im[:,:,0]>221)&(im[:,:,2]>188)&(Y>20)
    sky|=(x>15.342)&(Y>13.2)&(Y<20)
    _,idx=cv.distanceTransformWithLabels(np.uint8(sky),cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
    im=im[~sky][idx-1]
    cv.imwrite(str(dest/'upper.webp'),im,[cv.IMWRITE_WEBP_QUALITY,91])
def upper(photo,mesh,dest):
    plaster(photo,dest)
    # Names refer to visible attributes. Identification of individual
    # saints is not inferred from a small silhouette.
    mesh('keys','w53',[(35,421),(47,425),(59,432),(47,449),(64,465),(68,478),(59,490),(60,526),(53,539),(20,540),(18,511),(13,498),(18,476),(23,459),(30,451),(31,437),(38,432)],89,1.44)
    mesh('halo','w53',[(776,415),(792,416),(798,429),(795,442),(790,447),(799,461),(802,478),(801,522),(763,526),(758,490),(741,478),(747,456),(764,449),(772,437),(766,429)],91,1.54)
    mesh('prelate','w53',[(406,331),(415,333),(421,352),(434,363),(437,387),(431,420),(425,440),(393,442),(394,405),(381,398),(377,384),(389,373),(397,359),(401,349)],113,1.28)
    mesh('insignia','w53',[(374,202),(394,199),(400,191),(412,194),(418,187),(438,201),(457,209),(456,251),(448,267),(422,276),(410,278),(396,272),(371,255),(365,236)],101,1.13)
    mesh('volume','w79',[(99,387),(96,381),(103,378),(114,379),(111,394),(115,406),(109,442),(91,442),(93,408),(85,411),(85,398),(95,395)],94,1.27)
    mesh('southCorner','w79',[(835,354),(847,351),(846,366),(856,378),(859,394),(856,407),(857,415),(839,416),(838,401),(832,382),(836,373),(841,366)],94,1.27)
