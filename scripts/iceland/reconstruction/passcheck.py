"""Compare two synchronized replay captures with and without the 3DGS pass.

Image differences include H.264 quantisation. Track local corners in the
no-splat replay, reusing the *same* flow in both recordings. Report temporal
change and residuals only for observations that survive round trip motion.
This is an inspection aid, not a proof of the absence of flicker.
"""
from pathlib import Path
import cv2
import sys, json
import numpy as np

def evaluate(root):
    cv2.setNumThreads(4)
    paths=[root/('move'+str(k)) for k in [0,1]]
    runs=[json.loads((p/'survey.json').read_text()) for p in paths]
    assert runs[0]==runs[1] and not runs[0]['errors']
    captures=[cv2.VideoCapture(str(p/'survey.mp4')) for p in paths]
    result={}
    def pair():
        values=[]
        for cap in captures:
            ok,img=cap.read()
            if not ok:raise RuntimeError('Short recording')
            values.append(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY))
        return values
    def sample(img,p):
        return cv2.remap(img.astype('f'),p,None,cv2.INTER_LINEAR)[:,0]
    for view,shot in runs[0]['info'].items():
        base,on=pair()
        data=[]
        for i in range(1,shot['count']):
            new,b=pair()
            if i%2 or i==1:
                x=cv2.goodFeaturesToTrack(base,1360,.009,14,blockSize=7)
                y,status,_=cv2.calcOpticalFlowPyrLK(base,new,x,None,winSize=(19,19),maxLevel=3)
                z,cycle,_=cv2.calcOpticalFlowPyrLK(new,base,y,None,winSize=(19,19),maxLevel=3)
                ok=(cycle[:,0]>0)&(status[:,0]>0)&(np.linalg.norm(z[:,0]-x[:,0],axis=1)<.365)
                x,y=x[ok],y[ok]
                if len(x)<36:raise ValueError((view,i,len(x)))
                normal=sample(new,y)-sample(base,x)
                detail=sample(b,y)-sample(on,x)
                residual=detail-normal
                data.append([len(x),np.mean(abs(normal)),np.mean(abs(detail)),np.mean(abs(residual)),np.percentile(abs(residual),99)])
            base,on=new,b
        a=np.asarray(data)
        summary=dict(ties=int(a[:,0].sum()),off=float(a[:,1].mean()),on=float(a[:,2].mean()),
            difference=float(a[:,3].mean()),worstFrameP99=float(a[:,4].max()),checkFrame=int(2*np.argmax(a[:,4])+1))
        result[view]=summary
        print(view,summary,flush=True)
    for cap in captures:cap.release()
    (root/'motion.json').write_text(json.dumps(result,indent=2)+'\n')

if __name__=='__main__':evaluate(Path(sys.argv[1]))
