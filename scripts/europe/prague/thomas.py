"""Thomas tower. Compare silhouettes at two independent camera poses.
The dimensions below are not a substitute for a conservation survey.
The city record gives an eight-sided roof and a 62 m tower. Use the
IPR river datum for the wall and fit the narrower roof to Kychot 2010.
https://virtualni.praha.eu/veze/kostel-sv-tomase
"""
from letenska import WEB,project,least_squares,np,thomas,frame,load,towerSouth,cv2
def outline(poses,key):
    # silhouette classified only where foreground finials and traces
    # of other roofs lie outside the tower.
    p,size,_=poses[key]
    q=load(key)
    scale=q.shape[1]/640
    ys=np.arange(95,306,4)if key=='tom4' else np.arange(320,601,4)
    out=[]
    for y in ys:
        center=240 if key=='tom4' else 210
        x0=center-60
        row=q[round(y*scale):round(y*scale)+2,round(x0*scale):round((center+60)*scale),:].astype('f').mean((0,2))
        def outer(z):
            threshold=np.median(z[:12])*.861
            indices=np.where(z<threshold)[0]
            return indices[0] if len(indices) else np.nan
        a=x0+outer(row)/scale
        b=x0+(len(row)-outer(row[::-1]))/scale
        if np.isfinite(a+b)and abs((a+b)*.5-center)<6:out.append((y,a,b))
    return np.asarray(out)
def silhouette(pose,Y,m):
    p,size,_=pose
    ring=np.arange(8)*np.pi/4+np.pi/8
    t,ex,ez,h,a=m
    # Fixed octagon rotated with the footprint from SW to SE.
    def points(u,r):
        return np.asarray([towerSouth(4.552+r*np.cos(i)+u*ex,(1-u)*46.+h*u,-3.9+r*np.sin(i)+u*ez) for i in ring+a])
    A=project(p,size,points(0,t))
    B=project(p,size,points(1,.05))
    x=A[:,0]+(Y[:,None]-A[:,1])*(B[:,0]-A[:,0])/(B[:,1]-A[:,1])
    return np.c_[x.min(1),x.max(1)]
def compare():
    poses=thomas()
    obs={k:outline(poses,k)for k in poses}
    def width_residual(k,m):
        a=obs[k]
        x=silhouette(poses[k],a[:,0],[m[0],0,0,m[1],0])
        return (x[:,1]-x[:,0])-(a[:,2]-a[:,1])
    fitted=least_squares(lambda m:width_residual('tom4',m),[2.5,68.1],loss='soft_l1').x
    print('2010 fit, base radius and top of metal',fitted.round(4))
    for k,o in obs.items():
        # Compare the old four-sided IPR envelope with the visible edge
        # of the new regular octagon. Ignore the two occluded lower eaves.
        p,size,_=poses[k]
        a=project(p,size,[towerSouth(u,43.54,d)for u in [0,9.105]for d in [0,-7.797]])
        b=project(p,size,[[-447.60,69.64,-252.85]])
        x=a[:,0]+(o[:,0,None]-a[:,1])*(b[:,0]-a[:,0])/(b[:,1]-a[:,1])
        old=x.max(1)-x.min(1)-(o[:,2]-o[:,1])
        new=width_residual(k,[2.494,68.086])
        print(k,len(o),'median and RMS widths (px), old and new',
              [(np.median(abs(v)).round(3),np.sqrt(np.mean(v*v)).round(3))for v in [old,new]])
        # Tom5 has a few low-contrast rows with metallic reflections.
        assert np.median(abs(new))<2.0 and np.sqrt(np.mean(new*new))<8.1
    return poses

def tower_material():
    # West and front patina from the central copper bays. Neither the
    # sunset nor the gold bead of the oriel is baked into the glass.
    a=load('tom5')
    out=np.zeros((1024,768,3),'u1')
    # Rectify courses individually. The apex converges to a fine point.
    v,u=np.mgrid[:890,:184].astype('f4')
    # Interpolate in elevation rather than homography of the taper.
    # Rows of sheet metal keep their heights towards the ball.
    t=v/889.
    def facet(a0,b0,a1,b1):
        x0=a0+t*(a1-a0)
        x1=b0+t*(b1-b0)
        return cv2.remap(a,x0+(x1-x0)*u/183.,1100+714*t,cv2.INTER_CUBIC)
    r=facet(603,619,536,613)
    s=facet(624,642,618,698)
    out[:890,:184]=r
    out[:890,192:376]=np.minimum(255,s.astype(float)*1.21).astype('u1')
    # Eave return, same copper. The west panel has a small vent at the
    # left. Keep its opening free and model it with a projecting hood.
    eave=frame(a,[(546,1837),(561,1837),(553,1908),(399,1930)],184,118)
    out[899:1017,:184]=eave
    # West oculus, unobscured in 2010. Keep the original dark muntins.
    glass=frame(load('tom4'),np.array([(192.8,439.8),(212.94,437.8),(212.6,461.1),(192.7,464.1)])*1.5,144,144)
    out[900:1024,200:324]=glass[10:134,10:134]
    # Paired stucco and original louvres. No sky or other rooftop.
    shaft=frame(a,[(393,1989),(679,1944),(680,2235),(398,2261)],380,398)
    out[:398,384:]=cv2.resize(shaft,(384,398))
    south=frame(a,[(697,1946),(855,2014),(855,2280),(696,2232)],384,398)
    out[410:808,384:]=np.clip(south.astype(float)*1.18,0,255).astype('u1')
    cv2.imwrite(str(WEB/'prague/mala/thomas.webp'),out,[cv2.IMWRITE_WEBP_QUALITY,97])
if __name__=='__main__':
    compare()
    tower_material()
