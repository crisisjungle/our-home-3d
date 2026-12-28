"""Fit the 4 + 6 + 3 hipped dormers at Cihelná 103/3.
Positions initialise the solver only. Inward distance is positive here.
A soft outline approximates the smoothed edges in the city survey. In the
viewer those become independently constructed cheeks, hips and glazing.
"""
import numpy as np
from scipy.optimize import least_squares
from scipy.special import expit
from plates import axis
from heights import surface

seeds=[
    [(2.609,1.423),(7.604,1.412),(12.52,1.415),(16.143,1.423)],
    [(6.403,1.41),(8.821,1.432),(12.618,1.448),(17.587,1.423),(22.232,1.341),(26.662,1.324)],
    [(-.076,.877),(3.41,1.339),(5.707,1.584)],
    [(2.236,1.105)]
]

def fit_hips(xyz,eave,table):
    first,second,last=xyz[eave][:,[0,2]]
    frames=[[first,second],[second,last],xyz[[5,4]][:,[0,2]], np.array([[-115.6,-224.5],[-115.6,-219.5]])]
    result=[]
    for key,frame in enumerate(frames):
        u,v,L=axis(*frame)
        for center,d in seeds[key]:
            s,z=np.mgrid[center-1.19:center+1.195:.052,d-.31:d+1.44:.049]
            P=frame[0]+s[:,:,None]*u-z[:,:,None]*v
            H=surface(P[:,:,0],P[:,:,1],table)
            check=(np.floor(P[:,:,0]/.79)+3*np.floor(P[:,:,1]/.79))%5==0
            # Fit the lower surface from strips alongside each opening.
            A=np.stack([np.ones_like(s),z,s-center],axis=-1)
            valid=(abs(s-center)>1.094)&~check
            fit=np.linalg.lstsq(A[valid],H[valid],rcond=None)[0]
            if abs(fit[1]-.829)>.192 or abs(fit[2])>.184:
                fit=np.array([14.84,.836,0.])
            floor=A@fit
            i0=17.952 if key!=1 or center<21 else 17.793
            prior=np.array([center,d,.966,i0,.657,.779,0.,0.])
            sigma=np.array([.143,.084,.066,.15,.154,.179,.087,.137])
            def residual(p):
                a,b,w,h,fall,run,theta,delta=p
                x,z0=(s-a)*np.cos(theta)+(z-b)*np.sin(theta), (z-b)*np.cos(theta)-(s-a)*np.sin(theta)
                cheek=np.where(x<delta,(x+w)/(w+delta),(w-x)/(w-delta))
                ridge=h-fall+fall*np.minimum(cheek,z0/run)
                top=floor+np.maximum(ridge-floor,0.)*expit((w-abs(x))/.031)*expit(z0/.028)
                return np.r_[np.ravel((top-H)[~check]),.391*(p-prior)/sigma]
            res=least_squares(residual,prior,bounds=(prior-sigma*1.64,prior+sigma*1.64),loss='soft_l1',f_scale=.076)
            result.append([key,*res.x.round(4).tolist()])
    return result
