"""Fit four upward-facing cameras to two measured rings in each photograph.

Florence uses the observed vertices of two octagons. The three radial sets
are estimates sampled on each image around the listed photographic centre.
Units are pixels on the stated working copies and local metres. These fits
measure registration to the source views, not independent survey accuracy.
"""
from pathlib import Path
import argparse, json, numpy as np
from scipy.optimize import least_squares

def measured(x,y,radius,angle=0):
    t = angle + np.arange(8)*np.pi/4
    return np.c_[x+radius*np.sin(t), y+radius*np.cos(t)].round(2)

# The eight outer marks in the photograph lie on the front edge of
# the upper handrail. The foot of the mural is behind this lip.
RAIL = 22.75 - .9235 / np.cos(np.pi/8)
FLORENCE = [
 [613,670],[804,479],[804,219],[611,30],[344,30],[153,220],[153,478],[341,670],
 [489,366],[506,349],[506,325],[489,308],[465,308],[447,325],[447,349],[464,366]]
STATIONS=[
 ('fiore','c3_4_8',[960,704],108.,2.523,np.pi/8,[(53.85+.8485,RAIL,RAIL),(90,3.21,3.21)],FLORENCE,790),
 ('agnese','c4_2',[960,987],16.02,1.63,0,[(36.38,9.13,9.13),(48.75,2.08,2.08)],
    np.r_[measured(475,494,[250,249,248,248,247,247,247,248]),
          measured(475,494,[42,44,43,41,41,42,43,44])],950),
 ('loreto','d4_2',[960,949],10.,1.63,0,[(19.33,7.36,7.36),(27.74,1.96,1.96)],
    np.r_[measured(480,477,[402,402,400,401,404,402,394,397]),
          measured(480,477,[70,73,74,74,72,70,68,68])],965),
 ('nome','d5_0_4',[960,640],12.41,1.63,0,[(25.54,7.55,7.81),(35.71,1.55,1.55)],
    np.r_[measured(463,329,[260,274,286,282,263,276,278,269]),
          measured(463,329,[38,37,38,37,35,36,41,39])],860)
]
def fit(rec):
    name,k,s,x0,y,rot,rings,marks,F=rec
    w,h=s
    angles=rot+np.arange(8)*np.pi/4
    pts=np.concatenate([np.c_[x0+r*np.cos(angles),np.full(8,v),rz*np.sin(angles)]for v,r,rz in rings])
    def projection(q):
        dx,z,a,b,f=q
        p=(pts-[x0+dx,y,z])
        t=p[:,0]*np.cos(a)+p[:,2]*np.sin(a)
        u=p[:,2]*np.cos(a)-p[:,0]*np.sin(a)
        v=t*np.cos(b)-p[:,1]*np.sin(b)
        scale=f/(t*np.sin(b)+p[:,1]*np.cos(b))
        return np.c_[w*.5+u*scale,h*.5+v*scale]
    def error(q):
        return (projection(q)-marks).ravel()
    init=[0,0,0,.002,F]
    sol=least_squares(error,init,bounds=([-3.4,-2,-.06,.0002,F*.87],[2,2,.06,.067,F*1.13])).x
    dx,z,a,b,f=sol
    eye=np.array([x0+dx,y,z])
    target=eye+40*np.array([np.cos(a)*np.sin(b),np.cos(b),np.sin(a)*np.sin(b)])
    pix=projection(sol);err=np.linalg.norm(pix-marks,axis=1)
    print(k, np.round(sol,5),'RMS by ring',np.sqrt((err**2).reshape(-1,8).mean(1)).round(3),'peak',round(err.max(),1))
    return dict(id=name,key=k,size=s,camera=np.r_[eye,target,np.degrees(2*np.arctan2(h*.5,f))].round(8).tolist(),marks=len(marks),rmsPx=round(np.sqrt(np.mean(err**2)),3))
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--write', action='store_true', help='replace ceilings.json used by the renderer')
    args=cli.parse_args()
    items=[fit(q) for q in STATIONS]
    output=Path(__file__).with_suffix('.json')
    if args.write:
        output.write_text('[\n  '+',\n  '.join(json.dumps(i,separators=(',',':'))for i in items)+'\n]\n')
    else:
        for computed,stored in zip(items,json.loads(output.read_text()),strict=True):
            np.testing.assert_allclose(computed.pop('camera'),stored.pop('camera'),rtol=0,atol=1e-5)
            assert computed==stored, (computed,stored)
