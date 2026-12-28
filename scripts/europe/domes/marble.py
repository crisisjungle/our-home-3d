"""Floor controls independent of the 3D mesh.

Upright copies use the width stated for each set. For Loreto, two circles
are inlaid in the ochre field under the octagon and have unknown radii.
For Sant’Agnese, the outside of the bronze grille is the unit reference.
The camera of the latter photo is not a navigable church station.
"""
import numpy as np
from scipy.optimize import least_squares

# Nicholas Gemini, upright copy 920 x 690. First row is the outside edge
# of the metal, second the gold outer lip, third around the eagle itself.
ARCS=[
    [(126,366),(134,322),(151,277),(174,238),(202,205),(232,178),(278,146),(311,127),(364,106),(415,92),(460,86),(495,85),(540,91),(588,102),(624,116),(671,143),(710,173),(741,204),(770,249),(794,311),(804,364),(798,420),(775,479),(733,539),(689,582),(645,614),(600,638),(540,658),(463,669),(402,665),(348,652),(306,636),(240,596),(198,555),(160,499),(139,446),(127,397)],
    [(150,374),(163,305),(191,242),(242,188),(299,145),(350,122),(400,108),(473,98),(513,100),(595,118),(644,141),(691,179),(742,244),(763,294),(777,359),(774,416),(741,486),(695,541),(626,588),(570,613),(511,628),(457,633),(403,629),(341,616),(295,598),(249,568),(219,541),(176,484),(157,431)],
    [(249,328),(256,285),(273,248),(300,214),(336,187),(380,166),(424,157),(470,153),(514,159),(561,172),(590,190),(628,225),(656,267),(669,314),(666,366),(652,403),(626,439),(585,473),(549,490),(503,503),(458,507),(419,503),(374,493),(331,472),(304,448),(274,412),(255,376)],
    [(63,401),(68,336),(87,280),(120,222),(157,179),(213,137),(257,109),(294,90),(333,77),(371,67),(419,59),(470,55),(517,58),(571,65),(625,79),(683,105),(739,144),(786,183),(829,236),(856,307),(867,369),(863,426),(843,493),(807,560),(758,615),(711,657),(671,686),(232,684),(185,645),(143,602),(111,559),(85,506),(66,438)],
    [(0,197),(31,163),(76,123),(127,89),(165,66),(210,44),(249,28),(298,13),(351,1),(618,0),(679,13),(741,35),(798,63),(844,94),(889,132),(919,166)]
]
CROSSES=np.array([[474,131],[717,318],[447,559],[219,295]])


def grate():
    def mat(q):
        u,v,a,b,c,d,h,k=q[:8]
        return np.array([[a,b,u],[c,d,v],[h,k,1]])
    def project(H,points):
        p=np.c_[points,np.ones(len(points))]@H.T
        return p[:,:2]/p[:,2:]
    def loss(q):
        h=np.linalg.inv(mat(q))
        radii=[1.,*q[8:]]
        delta=[np.linalg.norm(project(h,pts),axis=1)-r for pts,r in zip(ARCS,radii)]
        # Set rotation from the ray through the two opposed medallions.
        four=project(h,CROSSES)
        return np.r_[np.concatenate(delta),four[0,0],four[1,1],four[2,0],four[3,1]]
    q=least_squares(loss,[464,311,334,-11,17,225,0,-.192,.935,.625,1.19,1.52],
         loss='soft_l1',f_scale=.008,x_scale='jac').x
    h=mat(q)
    distances = loss(q)[:-4]
    print('grille fit', q.round(5))
    print('axes', project(np.linalg.inv(h), CROSSES).round(4))
    print('edge samples', len(distances), 'RMS in outer grille radii', np.sqrt(np.mean(distances**2)),
          'max', np.max(abs(distances)))
    print('uv', (np.diag([1/920,1/690,1])@h).round(8))
    return h,q


# Rita Batacchi, Santa Maria di Loreto, 1280 x 960 working plate.
# 8 samples per edge, converted to the 960 x 720 comparison frame.
RINGS=np.array([
    [(620,678),(697,681),(828,709),(825,729),(697,760),(620,761),(480,741),(446,719)],
    [(620,684),(697,686),(798,706),(798,730),(697,751),(620,751),(499,738),(473,719)],
    [(620,689),(697,693),(753,707),(758,721),(697,740),(620,740),(541,732),(513,715)],
    [(620,695),(697,698),(731,707),(731,721),(697,730),(620,733),(559,725),(540,715)]])*.75


def plane(q,size,uv):
    x,y,z,a,b,f=q
    d=np.array(uv)-np.array(size)*.5
    depth=y*(f*np.cos(b)+d[...,1]*np.sin(b))/(d[...,1]*np.cos(b)-f*np.sin(b))
    h=y*d[...,0]/(d[...,1]*np.cos(b)-f*np.sin(b))
    return np.stack((x+depth*np.cos(a)-h*np.sin(a),z+depth*np.sin(a)+h*np.cos(a)),axis=-1)


def ring_error(q,size,residual):
    m=plane(q[:6],size,RINGS)-[10,0]
    # Nearest point on the perspective ellipse, using the observed ray's
    # intersection with y=0 as initialization. Equal pixel weights at the
    # short and long axes of the conic would bias ground distances.
    a=np.arctan2(m[...,1],m[...,0]).ravel()
    r=np.repeat(q[6:],RINGS.shape[1])
    def err(angle):
        p=np.c_[10+r*np.cos(angle),r*0,r*np.sin(angle),RINGS.reshape(-1,2)]
        return residual(p,size,q[:6])
    for _ in range(4):
        g=(err(a+.0001)-err(a-.0001))*5000
        a-=np.sum(g*err(a),1)/np.sum(g*g,1)
    return err(a)


def fit_loreto(start,sigma,pts,size,lo,hi,residual,debug=False):
    def loss(q):
        return np.r_[residual(pts,size,q[:6]).ravel()/3.5,
                  ring_error(q,size,residual).ravel()/1.6,
                  (q[:6]-start)/sigma]
    q=least_squares(loss,start+[1.57,1.31,.98,.754],
                    bounds=(lo+[.55]*4,hi+[3.]*4),
                    loss='soft_l1',f_scale=1.717,x_scale='jac').x
    drift=ring_error(q,size,residual)
    rms=np.linalg.norm(drift)/np.sqrt(len(drift))
    if debug:
        print('Loreto circle radii (m)',q[6:].round(5),'RMS px',round(rms,4))
        # Ends of the two borders and visible portions of the door side
        # roundel and its opposite. These are checks outside the objective.
        uv=np.array([[558,782],[730,782],[490,835],[815,835],[300,960],
                  [681,923],[465,959],[585,799],[715,799],[615,663],
                  [671,663],[628,624],[630,617],[636,636]])
        print(np.c_[uv,plane(q[:6],size,uv*.75)].round(3))
    return q[:6],dict(floorRadii=q[6:].round(5).tolist(),edgeSamples=len(drift),edgeRmsPx=round(rms,4))


if __name__ == '__main__':
    grate()
