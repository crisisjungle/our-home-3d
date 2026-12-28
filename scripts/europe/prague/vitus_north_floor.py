"""N14 – independent registration of fourteen black marble inlays.

The nearest rectified cells are kept where seen. Outside the photograph,
repeat whole stones from corresponding positions in the measured lattice.
This does not recover the individual veining of the unseen paving.
"""
from scipy.optimize import least_squares
import cv2
import numpy as np
import json
from vitus_west_match import BASE,project

CELLS=np.float32([[0,0],[3,-1],[-3,1],[1,3],[-2,4],[4,2],[2,-4],[5,-5],
                  [-5,-5],[-8,-5],[-9,-2],[-12,-3],[-1,-3],[6,-2]])
MARKS=np.float32([[692,1187],[751,1151],[622,1229],[828,1214],[769,1264],[879,1179],[641,1132],[697,1106],
                  [387,1176],[265,1204],[276,1258],[106,1274],[572,1165],[804,1121]])


def fit():
    s=json.loads((BASE/'north.json').read_text())['dimensions']
    mid,z,bay=s['centre'],s['front'],s['bay']
    ctrl=[[0,6.6,.05,155,130],[bay,6.6,.05,633,265],[bay,5.01,-.51,619,469],
          [0,3.7,-.5,159,540],[bay,3.7,-.51,646,585],
          [bay/2-.64,0,.35,415,1110],[bay/2+.64,0,.35,619,1078],
          [bay*1.5-.64,0,.35,811,1030],[bay*1.5+.64,0,.35,934,1019],
          [1.37,5.22,.14,374,363],[bay-1.37,5.22,.14,528,405],
          [bay+1.37,5.22,.14,769,462],[1.37,0,-.5,343,1088]]
    d=np.array(ctrl)
    def residual(q,report=False):
        cam=q[:8];pitch=q[8];xc,zc=q[9:]
        tiles=np.c_[CELLS[:,0]*pitch+xc,np.zeros(len(MARKS)),CELLS[:,1]*pitch+zc]
        m=project(cam,(960,1280),d[:,:3]+[mid,0,z])-d[:,3:]
        p=project(cam,(960,1280),tiles)-MARKS
        if report:
            print('Estimated tile step and origin',q[8:])
            for label,a in [('door constraints',m),('ground',p)]:
                print(label,len(a),'rms',np.mean((a**2).sum(axis=1))**.5)
        return np.r_[m.reshape(-1)/8,p.reshape(-1)/2,(cam[1]-1.65)/.09,(cam[-1]-640)/22,cam[5]/.03,(pitch-.25)/.07]
    q=least_squares(residual,[51,1.64,-7.8,2.31,.1,0,840,640,.25,57.5,-11.65],
                    loss='soft_l1',f_scale=1.8,x_scale='jac').x
    residual(q,True)
    return q


def pavement(image):
    # The slab outlines are substantially sharper than the outlying
    # dimensional controls. Use their own homography to retrieve the grain.
    h=cv2.findHomography(CELLS,MARKS,0)[0]
    edge=33
    v,u=np.mgrid[:edge,:edge].astype('f4')/edge-.485
    patches={}
    groups={}
    for j in range(-6,7):
        for i in range(-17,17):
            q=cv2.perspectiveTransform(np.stack((u+i,v+j),axis=2),h)
            a,b=q.min((0,1));c,d=q.max((0,1))
            if a<2 or c>934 or d>1279 or b<1099:continue
            tile=cv2.remap(image,q*2,None,cv2.INTER_CUBIC)
            if j==-6 and i< -4:continue
            if j< -5 and i>4:continue
            patches[i,j]=tile
            k=(i+3*j)%10
            if i>=-5 and j>=-5:
                groups.setdefault(k,[]).append(tile)
    if len(groups)!=10:raise ValueError('Missing position in the inlay pattern')
    out=[]
    for j in range(-11,23):
        row=[]
        for i in range(-40,26):
            if j<-5:
                # The dark band is a metre in front of the doors. Preserve
                # both boundary joints by sampling the entire strip at once.
                a=-10+i%8
                q=cv2.perspectiveTransform(np.stack((u+a,v+j),axis=2),h)
                t=cv2.remap(image,q*2,None,cv2.INTER_CUBIC)
            elif (i,j) in patches:t=patches[i,j]
            else:
                options=groups[(i+3*j)%10]
                t=options[(7*i+3*j+i*j+3*(i//5))%len(options)]
            row.append(t)
        out.append(np.concatenate(row,axis=1))
    return np.concatenate(out)


if __name__=='__main__':fit()
