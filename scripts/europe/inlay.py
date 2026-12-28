"""Duomo stone fields. Photogrammetric samples from two different bays.

The Cesa Bianchi graphite survey (1893, Civiche Raccolte, 4y010-23709)
shows the relationship of the smaller quatrefoil repeat and the two square
motifs. We read this geometrically, none of its pixels enter the maps.
Normalise the two longitudinal plates to a width of 960. Each correspondence
is a tile centre or a small four-petal flower in the corner of four tiles.
"""
import cv2 as cv
import numpy as np

def fit(points):
    u=np.float32(points)
    H,_=cv.findHomography(u[:,2:],u[:,:2],0)
    rms=np.sqrt(np.mean((cv.perspectiveTransform(u[None,:,2:],H)[0]-u[:,:2])**2))
    if rms>.021:raise ValueError('Re-check the inlay correspondences')
    return H

def inlays(open_image,save):
    a14=[(0,0,484,380),(0,1,483,255),(0,2,480,190),
       (-1,0,15,381),(1,0,950,380),(-1,1,176,254),(1,1,794,255),
       (-1,2,245,190),(1,2,718,190),(-1,3,290,151),(1,3,666,151),
       (.5,.5,665,305),(.5,-.5,804,505),(-.5,.5,298,305),(-.5,-.5,185,505)]
    a15=[(0,0,492,630),(0,1,489,310),(0,2,487,192),
       (-1,1,57,307),(1,1,925,308),(-1,2,199,193),(1,2,779,193),
       (.5,1.5,660,239),(.5,.5,775,421),(-.5,1.5,317,239),(-.5,.5,219,421)]
    h14,h15=fit(a14),fit(a15)
    if not open_image:return a14,a15
    # Independent observations: course 3.66 and course 2.66, respectively.
    # At a bay of 9.60 m use 5 + 1/3 tile pitches. The small figures are
    # spaced at half a pitch. The runner spans about 2/3 pitch.
    for H,pts,expected in [
      (h14,[(312,133.5),(395,133.5),(480,133.5),(563,133.5),(646,133.5)],3+2/3),
      (h15,[(240,149),(362,149),(486,149),(612,149),(736,149)],2+2/3)]:
        v=cv.perspectiveTransform(np.float32([pts]),H)[0]
        repeat=np.median(np.diff(v[:,0]))
        print('Fillet centre',round(v[:,1].mean(),3),'small repeat',round(repeat,3))
        assert abs(v[:,1].mean()-expected)<.045 and abs(repeat-.5)<.03
    n=640
    def panel(img,H,k):
        A=np.float64([[n,0,(n-1)/2],[0,-n,(k+.5)*n-.5],[0,0,1]])
        A=A@H@np.diag([960/img.shape[1],960/img.shape[1],1])
        return cv.warpPerspective(img,A,(n,n),flags=cv.INTER_LANCZOS4).astype(float)
    x,y=open_image('floor14L'),open_image('floor15L')
    a,b,c,d=panel(x,h14,0),panel(x,h14,1),panel(y,h15,1),panel(y,h15,2)
    # Equalise exposure between bays without symmetrising the marble veins.
    for q in [a,b,c,d]:
        q*=np.array([224,209,185])/np.percentile(q,[87],axis=(0,1))
    # The four separate medallions share a small, symmetric joint. At the
    # centre of each tile retain the original grain, stains and fissures.
    i,j=np.indices((n,n))
    seam=np.clip((np.maximum(abs(i-n/2+.5),abs(j-n/2+.5))-.41*n)/(.081*n),0,1)[...,None]
    # An edge of a neighbouring red fillet crosses the outer shell of
    # the last square in plate 15. Preserve only the unobscured centre.
    blend=np.clip((np.maximum(abs(i-n/2+.5),abs(j-n/2+.5))-.25*n)/(.075*n),0,1)[...,None]
    d=d*(1-blend)+a*blend
    def align(t,u):
        joint=(u+u[::-1]+u[:,::-1]+u[::-1,::-1])*.25
        return t*(1-seam)+joint*seam
    atlas=np.vstack([np.hstack([align(a,a),align(c,c)]),np.hstack([align(b,c),align(d,a)])])
    # A complete quatrefoil, rectified separately so its four quarters
    # remain sharp across the UV seams. The source shows a black joint.
    p=148
    J=cv.getPerspectiveTransform(np.float32([(350,780),(565,780),(512,902),(268,901)]),
              np.float32([[0,0],[p,0],[p,p],[0,p]]))
    jewel=cv.warpPerspective(y,J,(p,p),flags=cv.INTER_LANCZOS4).astype(float)
    jewel*=np.array([214,201,176])/np.percentile(jewel,[95],axis=(0,1))
    yi,xi=np.indices((p,p))-p//2
    a=np.clip((p/2-np.maximum(abs(xi),abs(yi)))/7,0,1)[...,None]
    for q in (0,n):
        for t in (0,n):
            k=(yi+q,xi+t)
            atlas[k]=atlas[k]*(1-a)+jewel*a
    save('intarsia',atlas)
    # The central ventilation disc interrupts the red strip on plate 15.
    uu,vv=np.meshgrid(np.linspace(-1,1,288),np.linspace(-1,1,288))
    vent=cv.remap(y,np.float32(973+136*uu),np.float32(297+30*vv),cv.INTER_CUBIC)
    save('floor-grille',vent.astype(float)*1.59)
    field=open_image('floor5L')
    def runner(corners):
        src=np.float32(corners)*field.shape[1]/500
        H=cv.getPerspectiveTransform(src,np.float32([[0,0],[640,0],[640,480],[0,480]]))
        return cv.warpPerspective(field,H,(640,480),flags=cv.INTER_LANCZOS4,borderMode=cv.BORDER_REPLICATE).astype(float)
    a=runner([(82,95),(359,95),(413,228),(34,228)])
    b=runner([(34,228),(413,228),(496,487),(-43,487)])
    for t in (a,b):
        t*=np.array([224,209,185])/np.percentile(t,[87],axis=(0,1))
    edge=(a[0:24]+b[-24:][::-1])*.5
    opacity=np.linspace(1,0,len(edge))[:,None,None]
    a[:24]=a[:24]*(1-opacity)+edge*opacity
    b[-24:]=b[-24:]*(1-opacity[::-1])+edge[::-1]*opacity[::-1]
    save('carpet',np.vstack([a,b]))

def fit_camera(ref,course,F0,width,height):
    """Recover the local camera relative to the runner, using floor coordinates.
    This does not determine a unique numbered bay or prove the absolute scale.
    """
    from scipy.optimize import least_squares
    xy=np.array(ref)
    def project(w):
        f,x,y,z,yaw,dip,roll=w
        s,c=np.sin(yaw),np.cos(yaw)
        h,v=np.cos(dip),np.sin(dip)
        left=(xy[:,1]-course)*1.8-x
        right=xy[:,0]*1.8-z
        p=c*right-s*left
        fwd=c*left+s*right
        r=h*y-v*fwd
        d=h*fwd+v*y
        return np.column_stack((width/2+f*(p*np.cos(roll)-r*np.sin(roll))/d,
                   height/2+f*(p*np.sin(roll)+r*np.cos(roll))/d))
    def residuals(w):
        return np.r_[(project(w)-xy[:,2:]).flatten(),(w[0]-F0)/100,(w[2]-1.52)/.15]
    out=least_squares(residuals,[F0,-(course+1.5)*1.8,1.47,0,0,.4,0],loss='soft_l1',x_scale='jac')
    f,x,y,z,yaw,dip,roll=out.x
    print('Local XYZ and angles',np.round(out.x,5),'vertical FOV',round(np.degrees(2*np.arctan(.5*height/f)),4),
        'median px',round(np.median(np.linalg.norm(project(out.x)-xy[:,2:],axis=1)),3))
    return out.x

if __name__=='__main__':
    a,b=inlays(None,None)
    fit_camera(a+[(i*.5,11/3,u,133.5) for i,u in enumerate([312,395,480,563,646],-2)],11/3,800,960,767)
    fit_camera(b+[(i*.5,8/3,u,149) for i,u in enumerate([240,362,486,612,736],-2)],8/3,800,960,729)
