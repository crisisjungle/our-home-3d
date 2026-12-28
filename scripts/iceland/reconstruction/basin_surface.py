"""Reconstruct the central and northern piers of lower Kirkjufellsfoss.

Use east as a function of north and elevation. A regular plan height map
cannot hold the overhang behind the right-hand jet. The centimetre survey
is resampled to a 4 cm runtime mesh. Measurements outside the two exposed
piers (opposite bank, bright spray, the stream bed) do not enter the fit.

The control sections are a coarse support envelope read from the NATT 2021
orthophoto and downstream stereo. Unobserved backs, the area permanently
hidden by water and the submerged toe are modelled, not observations.
"""
from pathlib import Path
import json,zlib,base64
import numpy as np
from scipy.ndimage import gaussian_filter,median_filter,map_coordinates,distance_transform_edt
from basin_match import DIR

ROOT=Path(__file__).resolve().parents[3]
DEST=ROOT/'web/iceland'
# North station, height at the crest, then eastings at key heights.
LEVELS=[2.,3.8,4.85,5.6,6.3,7.,7.7,8.4,9.,9.6,10.2]
GUIDE=np.array([
 [-1.28,9.66, 60.55,60.3,60.05,59.55,59.33,59.13,58.27,54.17,52.1,50.46,49.7],
 [-.61,10.18, 60.83,60.61,60.31,59.45,58.43,57.65,55.86,53.64,52.21,51.22,50.58],
 [-.11,10.26, 60.75,60.12,60.21,59.67,58.07,57.5,55.12,53.87,53.22,52.2,50.81],
 [.31,10.16,  60.83,60.31,60.04,59.38,57.9,57.04,55.5,54.05,53.81,53.29,53.09],
 [.94,10.24, 60.72,60.52,60.23,59.51,58.11,57.37,55.7,54.48,54.13,54.63,54.42],
 [1.61,10.26,60.63,60.06,59.84,59.24,58.6,57.6,57.36,55.91,55.51,55.32,55.08],
 [2.13,10.23,60.46,60.26,59.66,59.02,58.29,57.47,57.41,56.84,56.49,55.86,55.77],
 [2.72,10.23,60.39,60.03,59.76,58.89,58.17,57.47,57.23,56.98,56.61,56.,55.7],
 [3.28,10.12,60.27,59.97,59.63,59.08,58.47,57.47,57.17,57.07,56.47,55.49,54.98],
 [3.67,9.95,60.22,59.94,59.53,59.,58.46,58.09,58.10,57.75,56.35,54.99,54.33],
 [3.87,9.11,60.13,59.93,59.31,59.02,58.37,58.11,58.21,57.91,56.12,54.65,54.21],
 [4.14,8.43,60.07,59.78,59.27,58.91,58.61,58.26,58.22,58.19,57.63,56.44,55.85],
 [4.63,8.62,60.29,59.86,59.67,59.02,58.75,58.47,58.21,58.14,57.74,57.3,56.7],
 [4.91,8.55,60.56,60.21,59.87,59.21,58.84,58.53,58.19,58.05,57.67,57.24,57.03],
 [5.21,8.18,60.67,60.43,60.02,59.37,58.92,58.51,58.36,58.10,57.84,57.51,57.03],
 [5.52,8.26,60.91,60.64,60.31,59.68,59.45,59.18,58.57,58.1,57.97,57.54,57.19],
 [5.86,8.35,61.24,60.99,60.81,60.14,59.95,59.95,59.21,58.36,58.11,57.76,57.24],
 [6.21,8.50,61.37,61.09,60.91,60.68,60.11,59.94,59.94,58.15,58.49,57.76,57.24],
 [6.68,8.73,61.6,61.33,61.16,60.91,60.52,59.91,59.87,58.46,58.52,57.8,57.38],
 [7.14,8.73,61.65,61.33,61.24,61.12,60.65,60.08,59.76,59.12,58.67,57.95,57.51],
 [7.58,9.08,61.58,61.45,61.31,61.13,60.65,60.33,59.88,59.36,58.96,58.19,57.74],
 [7.91,8.88,61.47,61.18,61.14,61.16,60.63,60.27,60.09,59.56,58.93,58.18,57.81],
 [8.17,8.56,61.22,60.99,60.91,60.84,60.96,60.78,60.09,59.47,59.03,58.24,57.82],
 [8.52,8.46,61.01,60.93,60.96,61.07,61.14,61.01,60.66,60.05,59.21,58.41,57.99],
 [8.84,8.47,61.11,61.07,61.02,61.09,61.56,61.37,61.28,60.68,59.93,58.97,58.55],
 [9.22,8.41,61.09,60.95,60.82,60.95,61.67,61.77,61.61,60.82,60.35,59.66,59.13],
 [9.61,8.43,61.05,60.36,60.47,60.86,61.58,61.87,61.43,60.94,60.41,59.78,59.42],
 [9.98,8.26,60.86,60.17,60.25,60.7,61.56,61.65,61.42,60.71,60.11,59.82,59.28],
 [10.26,8.05,60.86,60.13,60.31,60.49,61.17,61.05,60.91,60.51,60.32,59.93,59.22],
 [10.5,7.88,60.82,60.38,60.48,60.42,60.63,60.41,60.29,60.16,59.84,59.61,59.34],
 [10.88,7.98,60.69,60.43,60.22,60.21,60.15,60.31,60.27,60.10,59.86,59.6,59.28],
 [11.29,8.01,60.55,60.22,59.77,59.54,59.36,59.31,59.48,59.21,59.1,58.91,58.72],
 [11.52,7.81,59.88,59.62,59.03,59.01,58.99,59.01,59.24,59.19,59.11,58.93,58.79],
])
PITCH=.04
NORTH=GUIDE[0,0]
TOP=10.48
ROWS,COLS=225,321
Z,N=np.mgrid[:ROWS,:COLS]
Z=TOP-Z*PITCH
N=NORTH+N*PITCH

def prior(n,z):
    col=np.interp(n,GUIDE[:,0],np.arange(len(GUIDE)))
    row=np.interp(z,LEVELS,np.arange(len(LEVELS)))
    return map_coordinates(GUIDE[:,2:],[col,row],order=1,mode='nearest')
def crest(n):
    return np.interp(n,GUIDE[:,0],GUIDE[:,1])
def at(grid,n,z):
    return map_coordinates(grid,[(TOP-z)/PITCH,(n-NORTH)/PITCH],order=1,mode='nearest')
def usable(file):
    q=np.load(DIR/file)
    x=np.concatenate([a[:,:4] for a in q.values()]).astype('d')
    e,n,z,score=x.T
    err=abs(e-prior(n,z))
    valid=(n>-.44)&(n<10.91)&(z>2.27)&(z<crest(n)+.16)&(score>.038)
    return x[valid&(err<np.where(n>4,.68,1.11))]

def deposit(x):
    e,n,z,score=x.T
    idx=np.rint((TOP-z)/PITCH).astype('i')*COLS+np.rint((n-NORTH)/PITCH).astype('i')
    residual=e-prior(n,z)
    # Robust weighted mean of local offsets from the shape guarantee.
    def summed(w):return np.bincount(idx,w,minlength=ROWS*COLS)
    weight=score.copy()
    for width in (.13,.057,.039):
        w=summed(weight)
        value=summed(residual*weight)/(w+1e-9)
        weight=score/np.sqrt(1+((residual-value[idx])/width)**2)
    return value.reshape(N.shape),w.reshape(N.shape)
def solve(x):
    offset,support=deposit(x)
    power=np.minimum(1.,np.sqrt(support*.47))
    # Infer missing parts only over a limited distance. The centimetre
    # residual is not allowed to propagate across a neighbouring channel.
    out=np.zeros_like(offset)
    for s,falloff in [(7.1,.049),(3.5,.061),(1.6,.079),(.79,.064),(.44,.041)]:
        mass=gaussian_filter(power,s)
        old=gaussian_filter(power*offset,s)/(mass+falloff)
        cap=mass/(mass+falloff)
        out=out*(1-cap)+old
    error=(offset-median_filter(out,3))
    trust=power/(power+.16)*np.clip(1.4-np.abs(error)/.18,.02,1.)
    out=out+trust*(offset-out)
    rock=prior(N,Z)+out
    # Trim residuals on extremely slanted or overlapping views.
    for _ in range(2):
        mid=median_filter(rock,3)
        rock=mid+np.clip(rock-mid,-.105,.105)
    return rock,np.clip(gaussian_filter(power,.7)*2.47,0.,1.)
def stats(x,mesh):
    e,n,z,_=x.T
    base=e-prior(n,z);delta=e-at(mesh,n,z)
    def quant(a):return np.round(np.percentile(np.abs(a),[50,90]),4).tolist()
    return {'rays':len(e),'prior':quant(base),'surface':quant(delta)}
def encode(x):
    return base64.b64encode(zlib.compress(x.tobytes(),9)).decode()
def main():
    data=usable('support.npz')
    check=usable('check.npz')
    e,n,z,_=data.T
    hold=(np.floor(n*4)+5*np.floor(z*4))%13==7
    test=solve(data[~hold])[0]
    mesh,weight=solve(data)
    report={'training':stats(data,mesh),'blocks':stats(data[hold],test),'cross':stats(check,mesh),
      'grid':[ROWS,COLS],'measured_nodes':int((deposit(data)[1]>.02).sum())}
    print(report)
    (DIR/'surface.json').write_text(json.dumps(report,indent=1)+'\n')
    np.savez_compressed(DIR/'chart.npz',e=mesh,weight=weight)
    depth=np.rint((mesh-59.)*500).astype('<i2')
    packed=np.diff(depth,axis=1,prepend=np.zeros((ROWS,1),dtype='<i2'))
    heights=np.rint(crest(N[0])*100).astype('<i2')
    obj=dict(credit="Kirkjufellsfoss lower piers. Joe deSousa, Thomas Heins, Waitblock, Eric Kilby, Nicholas Kampouris and Natturufraedistofnun. CC BY-SA 4.0. See THIRD-PARTY.txt.",
      width=COLS,height=ROWS,north=NORTH,top=TOP,pitch=PITCH,
      east=encode(packed),crest=encode(heights),support=encode(np.rint(weight*255).astype('u1')))
    (DEST/'piers.json').write_text(json.dumps(obj,separators=(',',':'))+'\n')
if __name__=='__main__':main()

