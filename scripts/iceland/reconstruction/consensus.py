"""Conservative bundle updates for poorly registered film and cliff views.

Compare the shared high-frequency signal, allowing a slow exposure field
in each training image. Independently calculate every view's gradient at
one common iterate. Suppress updates on which training cameras disagree.
Only the unmodified references are used for scores. The last view stays
out of all gradients, exposures, weights and clamping.
"""
from pathlib import Path
import json,time
import cv2
import numpy as np
from fit import init,solve,combine,score,write_ply


def observation(s,view,sigma):
    ref=view['ref']
    mask=ref[:,:,3]
    predicted=solve(s,view)
    smooth=lambda x:cv2.GaussianBlur(x,(0,0),sigma)
    change=ref[:,:,:3]-predicted[:,:,:3]
    area=np.maximum(.001,smooth(mask))
    drift=smooth(change*mask[:,:,None])/area[:,:,None]
    diff=change-.94*drift
    # Downweight a displaced edge or a sky pixel at the rim rather than
    # fitting isolated bright strokes. Retain these pixels for scoring.
    robust=1./np.sqrt(1.+np.mean(diff*diff,axis=2)/.0049)
    target=np.empty_like(ref)
    target[:,:,:3]=np.clip(ref[:,:,:3]-.94*drift,.0,1.)
    target[:,:,3]=mask*robust
    return dict(view,ref=target)


def gradients(s,views):
    g=np.zeros((len(s),10),'f')
    magnitude=np.zeros_like(g)
    for v in views:
        img,grad=solve(s,v,True)
        h=np.empty_like(g)
        h[:,:7]=grad[:,:7]
        h[:,7:]=np.sum((grad[:,7:]*s[:,7:]).reshape(-1,3,3),axis=2)
        # Disagreement in either sign or magnitude weakens an update,
        # including a colour observation present in a single camera.
        g+=h
        magnitude+=h*h
        del img,grad
    effective=g*g/np.maximum(1.e-10,magnitude)
    weight=np.clip((effective-.96)/1.04,.0,1.)
    return g*weight/len(views)


def train(name,iters=9,setup=None,export=False):
    cv2.setNumThreads(4)
    source=name.split('-')[0]
    out=Path('models')/(name+'-robust')
    out.mkdir(exist_ok=True,parents=True)
    p,rot,scale,pitch,views,G,use=setup if setup is not None else init(Path('work')/name,source,name.endswith('-hd'))
    raw=views[:-1]
    test=views[-1]
    anchor=p.copy()
    s=combine(p,rot,scale)
    stats=dict(samples=len(p),pitch=float(pitch),iterations=iters,views=[v['key'] for v in raw],
               trainBefore=[score(s,v,None) for v in raw],testBefore=score(s,test,out/'before.png'))
    print(name,stats['testBefore'],flush=True)
    obs=[observation(s,v,9.) for v in raw]
    lr=np.array([.008*pitch]*3+[.006]*3+[.006]+[.009]*3,'f')
    reg=np.array([.067/pitch**2]*3+[.34]*3+[.15]+[.077]*3,'f')
    moment=np.zeros_like(p)
    square=np.zeros_like(p)
    start=time.perf_counter()
    for k in range(iters):
        g=gradients(s,obs)
        g+=reg*(p-anchor)
        moment*=.74
        moment+=.26*g
        square*=.96
        square+=.04*g*g
        rate=lr*(.074+.926*(1.-k/iters)**1.24)*np.sqrt(1.-.96**(k+1))/(1.-.74**(k+1))
        p-=rate*moment/(np.sqrt(square)+.00017)
        np.clip(p[:,:3],anchor[:,:3]-.105*pitch,anchor[:,:3]+.105*pitch,out=p[:,:3])
        np.clip(p[:,3:6],.003,.997,out=p[:,3:6])
        np.clip(p[:,6],.22,.985,out=p[:,6])
        np.clip(p[:,7:],-.17,.17,out=p[:,7:])
        s=combine(p,rot,scale)
        print('step',k+1,round(time.perf_counter()-start,2),flush=True)
    if not np.isfinite(s).all():raise ValueError('Invalid splats')
    stats.update(trainAfter=[score(s,v,None) for v in raw],testAfter=score(s,test,out/'after.png'))
    (out/'scores.json').write_text(json.dumps(stats,indent=2)+'\n')
    print('final',name,stats['testAfter'],flush=True)
    np.savez_compressed(out/'layer.npz',splats=s,xyz=G,mask=use)
    if export:write_ply(out/'point_cloud.ply',s)


if __name__=='__main__':
    import sys
    for case in sys.argv[1:]:
        train(case)

