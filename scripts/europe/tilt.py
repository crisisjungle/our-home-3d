"""Camera tilt for the central apse. Source 349049517, 640x360 @ 25 Hz.

Pass the local reference clip as the only argument. This exports camera
angles, never frames or textures. The field of view comes from choirfit.py.
"""
import json,sys,cv2 as cv
import numpy as np
from scipy.ndimage import gaussian_filter1d
from pathlib import Path

def angles(clip):
    read=cv.VideoCapture(clip)
    fps=read.get(cv.CAP_PROP_FPS)
    assert abs(fps-25)<.01
    frames=[]
    while True:
        ok,im=read.read()
        if not ok:break
        frames.append(cv.cvtColor(cv.resize(im,(640,360)),cv.COLOR_BGR2GRAY))
    assert len(frames)==564
    index=np.arange(1,len(frames)-1,3)
    F=3203.033
    measurements=[]
    opts=dict(winSize=(23,23),maxLevel=2,criteria=(cv.TERM_CRITERIA_COUNT|cv.TERM_CRITERIA_EPS,19,.008))
    # A gimbal tilt. Restrict optical flow to the architectural features.
    mask=np.zeros_like(frames[0]);mask[9:345,91:526]=255
    mask[145:205,:]=0
    for i,j in zip(index,index[1:]):
        a,b=frames[i],frames[j]
        p=cv.goodFeaturesToTrack(a,410,.0025,6,mask=mask,blockSize=5).reshape(-1,2)
        q,st,err=cv.calcOpticalFlowPyrLK(a,b,p,None,**opts)
        r,s2,e2=cv.calcOpticalFlowPyrLK(b,a,q,None,**opts)
        c=(st[:,0]>0)&(s2[:,0]>0)&(np.linalg.norm(r-p,axis=1)<.35)&(q[:,1]<352)
        # Rectilinear to spherical. Y grows downwards in the video.
        delta=(np.arctan((q[c]-[320,180])/F)-np.arctan((p[c]-[320,180])/F))*[-1,1]
        median=np.median(delta,axis=0);distance=np.linalg.norm(delta-median,axis=1)*F
        inside=distance<1.06
        assert inside.sum()>=25
        measurements.append([*np.median(delta[inside],axis=0),inside.sum(),np.median(distance)])
    d=np.array(measurements)
    print('Correspondences per pair',np.min(d[:,2]),np.median(d[:,2]),'worst median error in pixels',np.max(d[:,3]))
    a=np.vstack([np.zeros(2),d[:,:2].cumsum(axis=0)])
    # At 1.24 s, the axis of the ciborium falls 24 px left of the centre.
    a-=a[10].copy()
    a+=np.array([24/F,np.radians(3.126)])
    a=gaussian_filter1d(a,2.1,axis=0)
    for t in [1.24,6.76,10,14.5,17,20,21.06]:
        i=np.argmin(abs(index/25-t));yaw,theta=a[i]
        print(t,'pitch and yaw',np.round(np.degrees([theta,yaw]),3))
        for x,y in [(120.3,9.49),(150.164,23.673)]:
            z=x-54.822
            print(' landmark',x,'at',round(320-F*np.tan(yaw),1),round(180-F*np.tan(np.arctan2(y-1.528,z)-theta),1))
    return dict(clip=349049517,first=int(index[0]),last=int(index[-1]),step=3,rate=25,
        eye=[54.822,1.528,0],fov=round(float(np.degrees(2*np.arctan(180/F))),5),keys=a.round(8).tolist())

if __name__=='__main__':
    path=Path(__file__).resolve().parents[2]/'web/europe/inside/tilt.json'
    path.write_text(json.dumps(angles(sys.argv[1]),separators=(',',':'))+'\n')
