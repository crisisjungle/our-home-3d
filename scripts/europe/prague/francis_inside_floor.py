"""Independent checks on the inscribed slab and the iron ventilation grille.

The slab is offset from the central axis. Its far edge is visible in
three prints. In I4 a cord crosses the stone, I6 crops off the foot and
I16 shows all four edges. The grille only appears unoccluded in I16.
"""
import numpy as np
from scipy.optimize import least_squares

from francis_inside_match import project
from francis_inside_vault import cameras


def corners(p):
    x,z,w,h=p
    return np.array([[x+a*h,0.,z+b*w]for a,b in [(.5,-.5),(.5,.5),(-.5,.5),(-.5,-.5)]])


SLAB={
    4:(1920,[[797,2044],[1000,2044],[1016,2095],[777,2095]]),
    6:(1920,[[680,2417],[1109,2416]]),
    16:(3840,[[1658,3429],[2017,3429],[2029,3482],[1640,3482]]),
}
GRILLE={
    16:(3840,[[1406,4201],[2175,4201],[2214,4437],[1315,4436]]),
}


def fit(data,seed):
    rays=cameras()
    def deviation(p):
        world=corners(p)
        return np.vstack([project(rays[k],world[:len(uv)])-np.multiply(uv,600/w)
                          for k,(w,uv) in data.items()])
    result=least_squares(lambda p:deviation(p).ravel(),seed,loss='soft_l1',f_scale=1.59)
    err=deviation(result.x)
    return result.x,len(err),np.sqrt(np.mean(np.sum(err**2,axis=1)))


if __name__=='__main__':
    for name,obs,seed in [('slab',SLAB,[18.2,-.18,1.21,1.84]),('grille',GRILLE,[8.25,0,.93,.93])]:
        shape,n,rms=fit(obs,seed)
        print(name,'centre X Z and dimensions W H',shape.round(4),n,'marks',
              round(rms,3),'px / 600 px')
