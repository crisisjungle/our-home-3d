#!/usr/bin/env python3
"""Old Týn School. Registration in metres facing east from the square.

Use IPR Praha's 79966 front corners for the scale. Fit the two 2012
Olympus views at 1000 x 750 and the 2017 Canon frame at 1224 x 816.
All three share the same nine finials, six windows and four doorways.
Only the first two have the same awnings, menus and planters. The point
pairs on the pavement relate the optical height to the foot of the wall.
"""
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
import json
def pose(p):
    x,y,z,a,b,c,f=p[:7]
    forward=np.r_[np.cos(a)*np.cos(b),np.sin(b),np.sin(a)*np.cos(b)]
    r=np.r_[-np.sin(a),0.,np.cos(a)]
    top=np.cross(r,forward)
    return np.stack((r*np.cos(c)+top*np.sin(c),top*np.cos(c)-r*np.sin(c),forward),axis=1)
def uv(p,a):
    q=(np.atleast_2d(a)-p[:3])@pose(p)
    b=q[:,:2]/q[:,2:3]
    return [500.,375.]+b*(1.+p[7]*(b*b).sum(axis=-1,keepdims=True))*[p[6],-p[6]]
def ray(p,xy):
    x=(np.atleast_2d(xy)-[500,375])/[p[6],-p[6]]
    b=x
    for _ in range(8):b=x/(1.+p[7]*(b*b).sum(axis=1,keepdims=True))
    return np.c_[b,np.ones(len(x))]@pose(p).T
def floor(p,xy):
    D=ray(p,xy)
    g=np.r_[-.0141,1,-.021]
    return p[:3]+D*((7.717+.0141*29.82-g@p[:3])/(D@g))[:,None]
def point(p,xy,x):
    D=ray(p,xy)
    return p[:3]+D*((x-p[0])/D[:,0])[:,None]
def front(x,y,z):
    s,c=np.sin(.0149),np.cos(.0149)
    return [-29.81+c*x-s*z,y,s*x+c*z]

def marks(frames,peaks,portals,cornices):
    windows=[]
    for l,t,r,b,x,y in frames:
        windows.extend([[l,t],[r,t],[x,b],[y,b]])
    return np.vstack((windows,peaks,portals,cornices))
m110=marks([
    [165,368,228,460,217,154],[253,368,316,460,310,246],
    [343,366,405,460,404,338],[523,364,590,460,591,523],
    [616,363,683,459,688,619],[711,361,778,458,786,718]],
    [[197,164],[254,112],[311,69],[359,107],[452,126],[545,94],[611,51],[680,94],[753,138]],
    [[219,526],[374,525],[570,525],[720,525]],
    [[119,483],[138,294],[829,482],[805,284]])
m109=marks([
    [200,384,263,474,260,197],[289,387,350,476,348,286],
    [374,389,434,477,434,372],[536,392,594,479,596,537],
    [617,394,673,480,675,619],[695,396,749,481,752,698]],
    [[215,176],[270,128],[328,89],[378,133],[465,159],[553,137],[611,99],[672,146],[733,194]],
    [[262,538],[403,536],[576,535],[702,537]],
    [[161,495],[167,309],[786,502],[776,330]])
m75=marks([
    [184,571,275,702,273,183],[312,569,401,700,400,311],
    [437,568,526,698,526,437],[680,565,768,696,770,681],
    [803,564,892,695,894,805],[930,562,1018,694,1022,933]],
    [[193,253],[275,172],[357,103],[437,170],[572,201],[708,158],[805,84],[904,156],[1005,230]],
    [[277,791],[486,784],[745,778],[938,779]],
    [[133,734],[136,461],[1075,728],[1067,455]])
# Rescale Canon measurements into a common camera system, leaving the
# principal point fixed at the centre (612,408). Unit is one scaled pixel.
m75=(m75-[612,408])*(1000./1224.)+[500,375]
marks3=np.asarray([m110,m109,m75])
# Adjacent black-painted flower boxes and standing menu boards. The small
# gap between both menu signs is the unimpeded walkway to the passage.
# Ground contacts at the front edges, the two menu sign feet and lamp feet
# can be identified in both frames. Some right hand edges behind passers-by
# have deliberately been left out.
foot1=np.array([[50,734],[105,736],[241,738],[378,739],[436,740],[475,741],[673,739],[714,735],[770,734],[961,731]])
foot2=np.array([[250,715],[295,716],[402,712],[512,709],[553,708],[581,706],[720,699],[749,697],[790,696],[900,691]])
# Relative coords on a view normal to the facade, anchored to the IPR
# parcel. The eaves in the survey are behind the decorative screen.
def onwall(z,y,dx=-.077):
    x=-29.811+dx-.01505*np.asarray(z)
    return np.column_stack((x,y,z))
def geometry(w):
    sill,h,width,low,upper=w[:5]
    window=w[5:11]
    z1,y1,z2,y2=w[11:20],w[20:29],w[29:33],w[33:37]
    zs=(window[:,None]+width*np.array([-.5,.5,.5,-.5])).flatten()
    ys=sill+h*np.tile([1.,1.,0.,0.],6)
    return np.vstack((onwall(zs,ys,-.149),onwall(z1,y1,.026),
        onwall(z2,y2,-.105),onwall(np.repeat([-14.241,5.627],2),[low,upper,low,upper],-.156)))
rough=np.r_[12.865,2.689,1.903,12.153,17.694,[-12.246,-9.563,-6.914,-1.769,.851,3.586],
     [-13,-11.21,-9.37,-7.67,-5.01,-2.2,-.11,2.06,4.36],
     [22.18,23.91,25.33,23.9,23.22,24.0,25.75,24.1,22.6],
     [-11.23,-6.89,-1.352,2.77],[10.851,10.964,11.03,10.999]]
scl=np.r_[.644,.162,.117,.613,.512,np.repeat(.311,6),np.repeat(.533,9),np.repeat(1.1,9),
          np.repeat(.281,4),np.repeat(.633,4)]
f1=15/17.3*1000;f2=21/17.3*1000;f3=67/22.3*1000
# Eye heights are starting guesses. Keep the two hand-held shots close
# allowing for the camera's small change in pitch.
c0=np.array([[-53.62,9.12,-2.5,-.035,.26,.002,f1,-.085],
             [-67.17,9.04,2.91,-.171,.21,.0,f2,-.045],
             [-107.,8.98,-3.,-.025,.128,0.,f3,.0]])
cs=np.array([[4.,.219,9.,.35,.23,.08,32.,.065],
             [4.,.219,9.,.35,.23,.08,39.,.069],
             [6.,.285,14.,.3,.21,.05,105.,.172]])
mask=np.ones((3,41),bool)
for row,omit in enumerate([[1,11,15,20,28,34,38],[4,18,21,24,30,31,35,40],[0,2,7,10,14,19,22,33]]):mask[row,omit]=False
def rms(v):return np.sqrt(np.mean(np.sum(v*v,axis=-1)))
def split(a):return a[:24].reshape(3,8),a[24:61],a[61:].reshape(-1,2)
def err(c,w):
    pts=geometry(w)
    return np.array([uv(p,pts) for p in c])-marks3
def ground(xz):
    x,z=xz.T
    return np.column_stack((x,7.717+(x+29.82)*.0141+z*.021,z))
def fit(a):
    c,w,b=split(a);G=ground(b)
    e=err(c,w)
    d=uv(c[0],G)-foot1
    h=uv(c[1],G)-foot2
    return np.r_[e[mask].ravel(),(c-c0).ravel()/cs.ravel()*2.,(w-rough)/scl*1.35,
            (c[0,1]-c[1,1])*18,d.ravel()*.8,h.ravel()*.8,
            (b[:,0]-np.mean(b[:,0]))*3.2,
            (w[33]-w[34])*6,(w[34]-w[36])*6.]
sol=least_squares(fit,np.r_[c0.ravel(),rough,floor(c0[0],foot1)[:,[0,2]].ravel()],loss='soft_l1',f_scale=3.5)
c,w,b=split(sol.x)
G=ground(b)
E=err(c,w)
if __name__=='__main__':
    print('poses',c.round(5))
    print('building',w.round(3))
    print('ground contacts',G.round(2))
    for i,r in enumerate([1,1,1.224]):
        print(i,'fit',r*rms(E[i,mask[i]]),'held out',r*rms(E[i,~mask[i]]))
    print('pavement',rms(uv(c[0],G)-foot1),rms(uv(c[1],G)-foot2))

# The hipped roofs sit *behind* the scallops. Check the projection of the
# finials in untouched film frames, not the heights of the IPR ridges.
# For the 10 March 2023 observation coordinates are in a 3x enlargement
# of the 640 x 360 preview. Report residuals in original pixels.
aerial=marks([[498,743,545,814,548,501],[569,748,615,820,618,570],
    [638,754,682,825,686,641],[779,765,826,834,828,780],
    [852,772,898,847,900,853],[925,778,975,852,975,925]],
    [[498,553],[540,507],[585,469],[635,514],[716,534],[796,515],[855,475],[915,525],[975,577]],
    [[553,870],[667,879],[814,890],[925,902]],
    [[473,836],[464,678],[1012,870],[1010,709]])
aerial=(aerial-[960,540])/3+[500.,375.]
# Additional ground-level photo by Yair Haklai (15 October 2011).
oblique=marks([[225,385,275,470,269,220],[294,383,346,470,342,289],
    [368,380,424,470,419,364],[522,375,580,468,584,521],
    [609,372,671,468,671,606],[699,369,762,467,765,696]],
    [[249,187],[295,132],[344,83],[387,120],[470,133],[556,93],[622,39],[689,80],[760,126]],
    [[268,529],[392,528],[559,528],[697,530]],
    [[192,490],[202,319],[799,489],[800,286]])
oblique=oblique-[470,352.5]+[500,375]
def witness(name,M,view,sigma,w,prior):
    keep=np.ones(41,bool)
    keep[24:33]=False
    er=lambda p:uv(p,geometry(w))-M
    p=least_squares(lambda p:np.r_[er(p)[keep].ravel(),(p-view)/sigma*1.6],view,loss='soft_l1',f_scale=2.).x
    return p,np.array([rms(er(p)[keep]),rms(er(p)[~keep]),rms((uv(p,geometry(prior))-M)[~keep])])
prev=rough.copy()
prev[20:29]=[21.5,22.58,23.72,22.51,22.15,22.65,24.07,22.81,21.66]
fly,fs=witness('09.70',aerial,[-113.,48.,45.,-.397,-.305,0.,983.,0.],
          [22.,5.5,21.,.21,.21,.058,198.,.064],w,prev)
side,ss=witness('134',oblique,[-63.,9.02,7.23,-.37,.212,0.,1322.,-.056],
           [6.,.314,6.,.24,.145,.07,82.,.077],w,prev)

# Hotel Pav's walk guide, p.3, first illustration (653 x 435). The arrow
# hides the top of the public passage. Only the unobscured markers enter
# the registration. The image is not distributed with the scene.
def access():
    # window sill corners, springing of the three visible arches, band,
    # mural and two sockets for flags
    sill=geometry(w)[[7,6,11,10,15,14,19,18,23,22]]
    main=onwall([-6.8431,2.6965,-3.13,.387,-4.27,-8.34,-.31],
                [12.226,12.242,10.59,10.59,14.568,14.355,14.34],-.152)
    X=np.vstack((sill,main))
    A=np.array([[0,45],[67,46],[94,47],[165,48],[288,51],[357,52],[384,53],[455,54],[483,55],[553,56],
                [131,113],[486,120],[271,181],[398,184],[226,29],[83,35],[370,40]])+[173.5,157.5]
    guess=np.r_[-46.8,9.24,-1.03,-.01,.132,0.,633.,-.018]
    spread=np.r_[4.,.152,1.6,.26,.109,.08,136.,.048]
    def loss(q):
        band=uv(q,onwall([-5.,2.],[13.36]*2,-.152))
        return np.r_[(uv(q,X)-A).ravel(),band[:,1]-np.r_[73.,79.]-157.5,
                     2.5*(q-guess)/spread]
    res=least_squares(loss,guess,loss='soft_l1',f_scale=2.75)
    p=res.x
    # The photo supplies a second set of points at ground level. Five
    # intervals are resolved independently in the aerial view. This
    # prevents a shallow street camera from inflating a square to 1.68 m.
    x=-36.627+np.arange(6)*1.35
    z=-.795-.017*np.arange(6)
    courses=np.column_stack((x,7.682+(x+29.82)*.0146+.0243*z,z))
    joints=np.array([[339,358],[339,337],[340,319],[341,307],[342,297],[342,289]])+[173.5,157.5]
    def check(k):
        return np.r_[(uv(k,X)-A).ravel(),1.15*(uv(k,courses)-joints).ravel(),
                     (k-p)/np.r_[5.,.41,1.,.08,.122,.066,161.,.052]]
    q=least_squares(check,p,loss='soft_l1',f_scale=2.75).x
    return q,rms(uv(q,X)-A),rms(uv(q,courses)-joints)
ac,acRMS,jointRMS=access()
def tilePoint(xy):
    a=ray(ac,np.atleast_2d(xy)+[173.5,157.5])
    g=np.r_[-.0146,1.,-.0243]
    return ac[:3]+a*((7.682+.0146*29.82-g@ac[:3])/(a@g))[:,None]

def stereo(a,b):
    # Closest point to a pair of measured 2012 viewing rays.
    d=np.stack((ray(c[0],a),ray(c[1],b)),axis=1)
    d=d/np.linalg.norm(d,axis=-1,keepdims=True)
    m=np.eye(3)-d[:,:,None]*d[:,:,:,None]
    return np.linalg.solve(m.sum(axis=1),(m@c[:2,:3,None]).sum(axis=1)).squeeze(-1)
edges=stereo([[455,642],[685,649],[456,674],[502,579],[505,558],[494,603],
              [491,624],[652,552],[658,577],[893,551],[900,573],[670,604],[943,590]],
             [[573,636],[732,636],[573,658],[565,586],[558,567],[582,608],
              [581,619],[665,562],[678,582],[849,561],[856,578],[702,600],[893,591]])
def camera(p,width,height):
    y=np.arctan(.313);sn,co=np.sin(y),np.cos(y)
    rot=np.array([[co,0.,sn],[0.,1.,0.],[-sn,0.,co]])
    eye=rot@p[:3]+[777.05,0.,-127.30]
    target=eye+rot@pose(p)[:,2]*15.
    up=rot@pose(p)[:,1]
    rnd=lambda a:a.round(8).tolist()
    crop=.986 if p[7]>0 else 1.
    foc=p[6]*width/1000
    return {'w':width,'h':height,'eye':rnd(eye),'target':rnd(target),'up':rnd(up),
            'fov':round(float(2*np.degrees(np.arctan(.5*height*crop/foc))),8),
            'optics':[round(float(p[7]),9),round(float(foc),6),crop]}

if __name__=='__main__':
    base=Path(__file__).resolve().parent
    results={}
    for i,(key,width,height) in enumerate([('sn5',1000,750),('sn4',1000,750),('loft',1224,816)]):
        results[key]={**camera(c[i],width,height),'n':int(mask[i].sum()),'check':int(sum(~mask[i])),
            'rms':round(float(rms(E[i,mask[i]])*width/1000),3),
            'held':round(float(rms(E[i,~mask[i]])*width/1000),3)}
        assert results[key]['rms']<1.8 and results[key]['held']<2.4
    for key,m,ratio,width,height in [('high',fly,fs,640,360),('side',side,ss,940,705)]:
        scale=1000./width
        q=np.copy(m);q[6]*=scale
        results[key]={**camera(q,width,height),'n':32,'check':9,
            'rms':round(float(ratio[0]),3),'held':round(float(ratio[1]),3)}
    assert fs[1]<2.5 and ss[1]<4.5
    print('independent finials',fs[1],ss[1])
    results['contact']=G.round(4).tolist()
    results['menusAndAwnings']=edges.round(4).tolist()
    (base/'school.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
    # Use the fitted horizontal and vertical positions, separately. The
    # pitch of the tiled gables behind the crest stays as in the IPR mesh.
    fields=['sill','height','width','band','cornice']
    model={key:round(float(w[i]),5) for i,key in enumerate(fields)}
    model.update(windows=w[5:11].round(4).tolist(),finials=np.c_[w[11:20],w[20:29]].round(4).tolist(),
                 portals=np.c_[w[29:33],w[33:37]].round(4).tolist())
    (base.parents[2]/'web/europe/tyn/school.json').write_text(json.dumps(model,indent=2)+'\n')

    # Open the locally licensed originals only. Rectify lens distortion
    # and crop edges for a pinhole comparison. Never take a frame from the
    # guide or the preview film into the real-photo atlas.
    import sys
    if len(sys.argv)>1:
        import cv2
        dest=Path(sys.argv[1])/'tyn'
        (dest/'corrected').mkdir(exist_ok=True)
        for key,n in [('sn5',110),('sn4',109),('loft',75),('side',134)]:
            src=cv2.imread(str(dest/'photos'/f'bigschool{n}.jpg'))
            h,L=src.shape[:2]
            q=results[key]
            k,f,crop=q['optics']
            f*=L/q['w']
            x,y=np.meshgrid((np.arange(L)-(L-1)*.5)*crop,(np.arange(h)-(h-1)*.5)*crop)
            s=1+k/f**2*(x*x+y*y)
            xx=x*s+(L-1)*.5
            yy=y*s+(h-1)*.5
            assert xx.min()>-.5 and yy.min()>-.5
            flat=cv2.remap(src,xx.astype('f'),yy.astype('f'),cv2.INTER_LANCZOS4,
                borderMode=cv2.BORDER_REPLICATE)
            cv2.imwrite(str(dest/'corrected'/f'{key}.jpg'),flat,[cv2.IMWRITE_JPEG_QUALITY,96])
    d=tilePoint([[339,358],[339,337],[340,319],[341,307],[342,297],[342,289]])
    assert acRMS<3.59 and jointRMS<1.31
    print('Pavement joints RMS',round(jointRMS,3))
    print('Pavement guide RMS',round(acRMS,3),'five bays',d[:,0].round(3))
