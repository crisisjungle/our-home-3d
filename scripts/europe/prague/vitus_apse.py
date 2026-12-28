"""Survey and image controls for the Romanesque apse, municipal id 70151.

Run vitus_castle_ipr.py george first, then this script in the scratch tree.
E18 is a local cross-check of the semicircle, adjoining east windows and
the gable. The perimeter of the little surrounding court is not in the fit.
"""
import numpy as np
from scipy.optimize import least_squares
import cv2
from vitus_castle_match import axis,solve,project,record,MEDIA,BASE,HERE,json
from vitus_west_art import photo

def circle_fit():
    a=np.load(BASE/'georgeTopY.npy')
    t=np.array([3.30,8.55])
    t/=np.linalg.norm(t)
    def plane(u,d):
        return np.array([-619.95,-533.075])+u[...,None]*t+d[...,None]*[t[1],-t[0]]
    d,u=np.mgrid[0.:5:.01,-4.5:4.6:.05]
    section=cv2.remap(a,np.float32((plane(u,d)-[-668,-545])*20),None,cv2.INTER_LINEAR)
    for height in [71.8,75,78,80,80.64]:
        k=(section>=height).sum(axis=0)
        sel=(k>101)&(k<500)
        points=np.stack([u[0,sel],k[sel]*.01],axis=1)
        f=lambda p:np.linalg.norm(points-p[:2],axis=1)-p[2]
        r=least_squares(f,[.5,0,4],loss='soft_l1',f_scale=.04)
        print(height,'xz',plane(*r.x[:2]).round(3),'radius',round(r.x[2],4),
              'median/p95',np.percentile(np.abs(r.fun),[50,95]).round(3))


def cylinder(angle,h,r=4.403):
    a=angle-np.arctan2(3.3,8.55)
    return np.stack((-620.674+np.cos(a)*r,h,-532.219+np.sin(a)*r),axis=-1)


def points(p):
    beta,gamma,sill,crown,w,cap,center,center2,arrise,glass_h,glass_b,d,e,stair=p
    out={'crest':([-619.8,89.5,-532.7],[511,128]),
         'eave':([-621.6,84.62,-537.35],[702,454]),
         'tip':([-633.007,111.478,-538.03],[486,7])}
    for i,b,x,y,h,l,r in [(1,beta,465,548,770,422,514),(2,gamma,668,582,796,641,697)]:
        out['foot'+str(i)]=cylinder(b,sill),[x,h]
        out['crown'+str(i)]=cylinder(b,crown),[x,y]
        out['jamb1'+str(i)]=cylinder(b+w,crown-.535),[l,y+40]
        out['jamb2'+str(i)]=cylinder(b-w,crown-.535),[r,y+40]
    out['arc']=cylinder(beta,cap,r=4.568),[473,406]
    out['arc2']=cylinder(gamma,cap,r=4.568),[652,436]
    # E18 sees the two eastern planes. The northern face is seen almost
    # edge-on, concealed behind its angle buttress.
    a=axis([-614.55,-528.25],[-613.6,-525.8])
    b=axis([-613.6,-525.8],[-614.7,-523.75])
    out['eaveS']=a(0,83.42,-.127),[351,121]
    out['eaveE']=a(2.62,83.42,-.022),[158,20]
    out['chapelS']=a(center,glass_h,d),[220,245]
    out['chapelB']=a(center,glass_b,d),[198,575]
    out['chapelE']=b(center2,glass_h,e),[21,194]
    out['chapelFootE']=b(center2,glass_b,e),[-3,546]
    out['buttress']=a(2.466,arrise,-.218),[159,67]
    out['step']=a(.548,stair,-.117),[275,926]
    return out


def start_e18():
    return solve((960,1280),[-602.42,70.06,-526.03,.344,.433,-.013,1310.,680.],
        [.23,.107,.067,.211,.22,.038,243.,185.],points,
        [.692,.029,75.89,78.982,.13,80.83,1.31,1.11,82.7,80.54,76.69,.0,.0,73.37],
        [.069,.041,.19,.19,.012,.089,.16,.16,.21,.35,.31,.18,.14,.32],tolerance=5.4)


# Constrain the vertical shift against the IPR retaining wall. The two
# controls below lie on lines and do not enter the reported 2D RMS.
a=axis([-614.68,-523.69],[-606.42,-530.39])
def e18():
    q,p,*_=start_e18()
    x0=np.r_[q,p]
    sigma=np.r_[[.373,.17,.2,.211,.22,.038,243.,185.],[.069,.041,.19,.19,.012,.089,.16,.16,.21,.35,.31,.18,.14,.32]]
    def err(v):
        q,p=v[:8],v[8:]
        pairs=points(p)
        pts,pix=map(np.array,zip(*pairs.values()))
        residual=project(q,(960,1280),pts)-pix
        end=project(q,(960,1280),[a(u,70.663,.052)for u in (1,11)])
        wall=np.interp([50,911],end[:,0],end[:,1])-[1170.,1126.]
        return np.r_[residual.ravel(),wall]
    def objective(v):
        return np.r_[err(v)/5.41,(v-x0)/sigma]
    v=least_squares(objective,x0,loss='soft_l1',f_scale=1.67).x
    er=err(v)
    assert max(abs(er[-2:]))<2., "Retaining wall cap has shifted"
    return v[:8],v[8:],np.mean(np.sum(er[:-2].reshape(-1,2)**2,axis=1))**.5,er[:-2].reshape(-1,2)


def build():
    im=photo(MEDIA,'e18')
    q,_p,_rms,_err=e18()
    # Central panel between the windows. Reproject around the measured
    # cylinder, then apply the actual curved geometry again in the scene.
    v,u=np.mgrid[0:810,0:128]
    pos=cylinder(.273+.261*u/128.,79.39-v*8.303/810)
    xy=project(q,(960,1280),pos)
    panel=cv2.remap(im,np.float32(xy),None,cv2.INTER_LANCZOS4)
    # One bank for the visible panes, pointed arch, plank door and gable.
    out=np.zeros((856,712,3),np.uint8)
    out[:810,:128]=panel
    out[:196,154:207]=im[577:773,443:496]
    out[216:562,154:264]=im[233:579,150:260]
    out[583:818,142:247]=im[921:1156,217:322]
    # The photographed courses slope in the original frame. Rectify
    # from the relevant plane, otherwise masonry on the separate wall
    # intervals would form chevrons.
    def sample(origin,extent,a,b,y,h,n=128,m=128):
        v,u=np.mgrid[0:m,0:n]
        src=np.array(axis(origin,extent)(0.,0.))
        dst=np.array(axis(origin,extent)(1.,0.))
        pts=src+(dst-src)*(a+(b-a)*u[...,None]/n)
        pts[...,1]=y+(h-y)*v/m
        xy=project(q,(960,1280),pts)
        return cv2.remap(im,np.float32(xy),None,cv2.INTER_CUBIC)
    side=([-614.55,-528.25],[-613.60,-525.8])
    out[:128,272:400]=sample([-621.60,-537.35],[-618.30,-528.80],7.44,4.12,87.74,84.68)
    out[135:417,280:358]=im[245:527,320:398]
    out[:694,419:478]=im[181:875,62:121]
    out[:180,496:710]=im[913:1093,509:723]
    out[237:365,505:633]=sample(*side,2.145,.654,82.887,81.34)
    out[572:700,520:648]=sample(*side,2.16,.76,74.73,73.416)
    out[388:485,487:667]=im[381:478,396:576]
    out[498:548,523:627]=im[442:492,482:586]
    # Rectify the front of the retaining wall and its cap independently
    # from the rear church. The two planes are almost seven metres apart.
    a=np.float32([[0,0],[416,0],[416,132],[0,132]])
    b=np.float32([[130,1167],[709,1133],[714,1257],[132,1272]])
    out[710:842,280:696]=cv2.warpPerspective(im,cv2.getPerspectiveTransform(a,b),
        (416,132),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP)
    # Clear patch of the wall joining the chapel door to the buttress.
    out[419:682,270:403]=im[841:1104,328:461]
    return [('apseBlocks','e18','image','Apse coursing, Romanesque and Gothic glazing, door, frieze, gable and retaining wall',out,96)]


if __name__=='__main__':
    circle_fit()
    q,p,rms,err=e18()
    print('E18',q,p,rms)
    out=record('e18',q,(960,1280),len(err),rms)
    # Keep 1.2 m lateral clearance on Jiřská for the walk. The original
    # frame was taken with the camera about 0.31 m from the opposite wall.
    out['walk']={'eye':[-603.18,70.050407,-526.32],
                 'target':[-615.392,76.28,-530.388],'fov':60.1}
    (HERE/'vitusApse.json').write_text(json.dumps({'e18':out},indent=2,ensure_ascii=False)+'\n')
    cv2.imwrite(str(BASE/'apseBlocks.jpg'),build()[0][4])
