"""Check gate, lintel and jamb positions in the ŠJů 810x1080 frame.
Terms with construction priors constrain depth; explicit unknowns are not
observed survey dimensions. Pixel coordinates at the outside of each shape.
"""
from monasteryFit import xyz,project,camera,np,least_squares,here,json
p=json.loads((here/'monastery.json').read_text())['architecture']
def geo(z):
    mx,my,w,wx,l,r,y,s,d,xx,ww=z[:11]
    def point(a,h,t):return xyz(2,a,h,t+p[0])
    def rect(x0,x1,b,t,d):return [point(x,h,d) for h in [t,b] for x in [x0,x1]]
    def window(q):return rect(q-p[4],q+p[4],p[5],p[6],-.04)
    return np.array([
        *window(p[1]+3*p[2]-p[3]*.5),
        *window(p[1]+3*p[2]+p[3]*.5),
        *rect(wx-ww*.5,wx+ww*.5,p[5],p[6],-.04),
        *rect(mx-.5*w,mx+.5*w,my,my+xx,.179),
        *rect(l,r,y,y+s,d),
        point(l,7.798,d),point(r,7.795,d),
        point(mx,my+xx+w*.984,.281),point(mx,my+xx+w*1.599,.28),
        point(mx,my+xx*.84+1.37*w,.281)
    ])
uv=np.float64([[-46,120],[55,110],[-35,345],[55,340],
    [77,105],[177,89],[76,337],[177,330],
    [477,49],[582,33],[481,309],[589,305],
    [422,520],[575,520],[429,816],[578,827],
    [34,239],[680,169],[34,352],[680,304],
    [34,862],[680,901],
    [516,369],[510,274],[514,348]])
sd=np.array([58,3.4,42,4,3.3,3.3,4.0,3.4,
             3.5,3.5,4,4,3.5,4,6,6,
             3,3,3,3,12,13,4,4,16])
size=[810,1080]
init=np.r_[25.91,6.765,1.49,26.02,24.615,27.459,10.356,.601,4.48,2.83,.974,
           xyz(2,24.12,9.48,9.44),20.,1.03,1.,950.,0.,0.]
reg=np.r_[.122,.093,.196,.156,.24,.56,.208,.15,.227,.28,.084,2,.38,2,8,9,2.2,224,18,16]
def err(X):
    pred=project(geo(X),X[11:],size)
    return np.r_[((pred-uv)/sd[:,None]).ravel(),(X-init)/reg]
sol=least_squares(err,init,bounds=(init-reg*3,init+reg*3),x_scale=reg,max_nfev=300).x
sol=least_squares(err,sol,bounds=(init-reg*3,init+reg*3),x_scale=reg,loss='soft_l1',max_nfev=300).x
delta=project(geo(sol),sol[11:],size)-uv
rms=lambda a:round(float(np.mean((a*a).sum(1))**.5),3)
solution=dict(key="ks45L",params=sol[:11].round(5).tolist(),frame=size,points=len(uv),
    rms=rms(delta),windowError=rms(delta[:12]),windows=12,**camera(sol[11:],size))
(here/'museum.json').write_text(json.dumps(solution,indent=2)+'\n')
print("ks45L",solution)
