"""Rebuild the lower strips without carrying people onto the walls.

The glass, sandstone and plaster nearest the measured obstructions are
reused in the hidden portions. This is a local material estimate. Do
not apply it to the numbered architectural control points.
"""
import cv2
import numpy as np
from storch_register import WIDTH

MIN=7.29
# local u, width and door jambs from the corrected A10 / A33 plates.
# These same boundaries define the returns used in fronts.js.
BAYS=[
    [[.484,1.627],[2.039,6.49],[6.606,7.524],[7.958,9.218]],
    [[1.196,3.717],[5.66,8.11],[10.504,13.133]],
    [[1.576,3.971],[6.516,8.333],[9.298,10.969]],
    [[.987,2.651],[4.177,6.222],[7.644,9.984]],
    [[1.797,4.157],[6.35,9.476]],
]

def shops(panels,base,put,calibrated):
    for i,width in enumerate(WIDTH[:5]):
        nx=round(width*42)
        ny=round((base[i]-MIN)*42)
        u,y=np.meshgrid((np.arange(nx)+.5)*width/nx,
                          np.linspace(base[i]-.012,MIN+.012,ny))
        edge=panels['house%d'%i][-6:]
        if edge.shape[1]!=nx:raise ValueError((i,edge.shape,nx))
        # Measured colours in a 14 cm strip immediately above the
        # cutoff. Used also for door/window runs with no exposed leaf.
        reference=np.median(edge[-3:],axis=0)
        winter=calibrated(33,i,u,y)
        normal=calibrated(10,i,u,y)
        def wt(x,s=.07):return np.clip(.5+x/s,0.,1.)
        def mix(a,b,t):return a+(b-a)*t[...,None]
        def sill(x,b,a):return wt(x-b)*wt(a-x)
        shade=.67+.21*wt(y-8.24,.922)+.12*wt(y-base[i]+.289,.416)
        # The left and right jambs have separate continuous verticals.
        # Carry the short clean head strip down in the blocked portions.
        result=reference[None,...]*shade[...,None]
        if i==0:
            clear=wt(u-9.267)
            result=mix(result,normal,clear*wt(y-8.081)*wt(9.342-y))
            # Side window and two timber leaves under the large arch.
            for a,b,c in [(.649,1.566,1.003),(2.14,6.45,4.045),
                             (6.66,7.431,6.956),(8.03,9.115,8.601)]:
                sample=calibrated(10,i,u,np.clip(10.699+.091*(y-9.778),10.604,10.862))
                if c<2 or c>6:sample*=.92
                result=mix(result,sample*shade[...,None],sill(u,a,b)*wt(10.314-y,.29))
        if i==1:
            side=normal.copy()
            side[u>9.677]=winter[u>9.677]
            # Lower-left door head in winter and summer, summer sign and
            # the dark left half of the middle entrance are unobstructed.
            result=mix(result,side,(sill(u,1.143,3.82)*wt(y-10.045)+wt(y-10.202))*.5)
            safe=wt(y-8.05)*sill(u,5.565,6.973)*wt(10.121-y)
            grey=calibrated(33,i,np.minimum(u,13.424-u),y)
            result=mix(result,grey,safe)
            # A33 has clear dressed-stone piers to the right of the bay.
            pale=calibrated(33,i,np.minimum(u,9.768),np.maximum(y,10.22))
            result=mix(result,pale,sill(u,9.389,9.791)*.51)
            # Keep the glazing dark below the top panels. Neither the
            # A10 umbrella nor A33's postcard stand is a wall finish.
            result=mix(result,result*np.float32([.69,.714,.686]),
                       (sill(u,10.524,13.101)+sill(u,1.249,3.661))*wt(9.74-y,.55))
        if i in (2,3):
            ratio=np.clip(np.median(reference,axis=0)/np.maximum(1.,np.median(winter[0],axis=0)),.78,1.43)
            winter*=ratio
            if i==2:
                # A33. A visitor occupies the left door leaf and one
                # right jamb. The menu, two half windows and grids survive.
                result=mix(result,winter,sill(u,.734,11.18)*wt(y-7.998))
                mirror=calibrated(33,i,3.934-.727*(u-1.716),y)*ratio
                result=mix(result,mirror,sill(u,1.723,2.938)*wt(9.93-y)*wt(y-7.998))
                right=calibrated(33,i,8.704+.134*np.cos(y*2.),np.maximum(y,8.034))*ratio
                result=mix(result,right,sill(u,11.148,12.462)*wt(9.873-y))
                # Hidden neighbour near the corner. Stay on the stone.
                result=mix(result,calibrated(33,i,np.maximum(u,.762),np.maximum(y,8.072))*ratio,wt(.775-u))
            else:
                # A33. Three leaves and the two freestanding menus.
                # Remove two people on the central door and the person
                # crossing the right-hand placard, keeping the outer jambs.
                valid=sill(u,.662,3.787)+sill(u,4.791,6.257)+sill(u,7.962,9.827)
                result=mix(result,winter,wt(y-7.852)*np.maximum(valid,wt(y-10.109)))
                other=calibrated(33,i,10.327-u,np.maximum(y,7.93))*ratio
                result=mix(result,other,sill(u,4.183,4.858)*wt(10.013-y))
                post=calibrated(33,i,9.406-u,np.maximum(y,7.93))*ratio
                result=mix(result,post,sill(u,6.286,7.993)*wt(10.06-y))
        if i==4:
            # A33 stops just beyond the stone hood. Do not stretch the
            # black edge or the A10 summer umbrellas over the second bay.
            result=mix(result,winter,sill(u,.523,4.954)*wt(y-7.757))
            r=calibrated(33,i,1.84+(u-6.35)*.725,np.clip(y,7.891,10.562))
            result=mix(result,r,sill(u,6.35,9.476)*wt(10.635-y))
            # Folded parasols obscure the restaurant sign. Its full
            # text was not resolved in A33, so leave that part blank.
            wall=calibrated(33,i,4.573+.183*np.sin(u*2.2),np.clip(y,8.336,12.231))
            result=mix(result,wall,wt(u-4.891)*(1-sill(u,6.35,9.476)*wt(10.635-y)))
        if i==1:
            # A33's blue parasol edge just outside the right arch.
            result=mix(result,normal,sill(u,9.432,10.421)*wt(y-10.017))
            result=mix(result,normal[:1],sill(u,9.526,10.688)*wt(10.073-y))
        # Continue observed stone colour within the shallow return,
        # without extrapolating the doorway over the pavement.
        result=mix(result,reference[None,...],wt(y-base[i]+.066,.141))
        put('shop%d'%i,result)
