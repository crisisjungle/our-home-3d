#!/usr/bin/env python3
"""Photos and moving-camera fit at the axial dedication tablet (V20).

The frame numbers are the player's displayed times, read by hand. No
video frame is stored in the build. Local units: u to viewer's right, h up,
d from the wall towards the choir, in metres. The geometry is constrained
by the glass, tiled grid, and cross-links to Dall'Orto's 2007 photograph.
"""
from pathlib import Path
import json,sys
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
here=Path(__file__).resolve().parent
out=here.parents[2]/'web/europe/inside/ambulatory'
op=json.loads((out/'opening.json').read_text())
width,sill,z=op['width'],op['sill'],op['z']-1.28
frame=np.float64([[0,0,-1],[0,1,0],[1,0,0]])
datum=np.r_[149.684,0.,0.]
source='https://www.youtube.com/watch?v=cOk9BnCo3ls&t='
def proj(p,xyz):
    tx,ty=(436.5,245.5) if len(p)==7 else p[7:9]
    M=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    q=(np.atleast_2d(xyz)-p[:3])@M
    uv=q[:,:2]/(-q[:,2:])
    if len(p)>9:uv*=1+p[9]*np.sum(uv**2,axis=1)[:,None]
    return uv*[p[6],-p[6]]+[tx,ty]
def ray(p,xy,value=0,axis=2):
    tx,ty=(436.5,245.5) if len(p)==7 else p[7:9]
    M=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    t=(np.atleast_2d(xy)-[tx,ty])/[p[6],-p[6]]
    u=t
    if len(p)>9:
        for i in range(8):u=t/(1+p[9]*np.sum(u*u,axis=-1)[:,None])
    dir=np.c_[u,-np.ones(len(u))]@M.T
    return p[:3]+dir*((value-p[axis])/dir[:,axis:axis+1])
def rect(x,y,w,h,d):
    return [[x-w,y+h,d],[x+w,y+h,d],[x+w,y,d],[x-w,y,d]]
def template(P):
    (axis,lower,upper,half,inset,side,S,T,L,R,seat,pad,leg,edge,niche,height,top,outer,lintel,ledge,
     arm,base,sconce)=P
    r={}
    def add(key,*xyz):r[key]=[axis+xyz[0],*xyz[1:]]
    def rectangle(key,points):
        for j,q in enumerate(points):add(key+str(j),*q)
    rectangle('p',rect(0,lower,half,upper-lower,inset))
    rectangle('slab',rect(0,seat,pad,leg-seat,.291))
    for a,s in [('l',-1),('r',1)]:
        add('foot'+a,s*edge,0,.483)
        add('knee'+a,s*edge,lower-.064,.494)
        add('flute'+a,s*edge,upper+.046,.501)
        add('lion'+a,s*edge,upper-.216,.659)
        add('marble'+a,s*(half-.228),upper-.225,inset+.018)
        add('bar'+a,s*side,upper-.067,.046)
        add('barlo'+a,s*side,lower+.083,.046)
        add('cross'+a,s*(edge+.35),upper-.067,.046)
        add('crosslo'+a,s*(edge+.35),lower+.083,.046)
        add('black'+a,s*S,T,.154)
        add('wing'+a,s*L,T-.129,.302)
        add('cornice'+a,s*R,upper+.282,.197)
        add('cap'+a,s*top,height-.283,.525)
        add('stem'+a,s*niche,upper+.206,.425)
        add('niche'+a,s*niche,height-.511,.432)
        add('upper'+a,s*outer,upper+.628,.49)
        add('lip'+a,s*3.72,ledge,.16)
    add('crest',0,height,.535)
    add('bust',0,lintel,.416)
    add('chin',0,lintel-.54,.573)
    add('lion',0,upper,.417)
    add('lamp',0,arm,sconce)
    add('lampFoot',0,0,sconce+.227)
    add('base',0,base,sconce+.183)
    add('tongue',0,arm-.382,sconce)
    add('foot',0,.315,sconce)
    # Glass feet and the dividing rods at the resolution of the walk.
    def gv(j,i):return [(j-6)*width/12.,sill+i*1.20,z+(.11 if j%4==0 else .066)]
    for j in range(13):
        for i in range(11):r['g%d.%d'%(j,i)]=gv(j,i)
    return r
# Absolute priors use the stone coping and plate dimensions as checks,
# never assumed metres from a laser survey. Particularly uncertain depths
# are regularized at the scale of a single marble course.
initial=np.array([0.,1.19,3.591,.744,.227,2.275,2.116,4.071,1.236,2.576,.523,.618,.961,1.004,.578,5.314,.736,.51,4.78,4.444,2.04,.258,1.144])
spread=np.array([.069,.127,.171,.092,.101,.204,.258,.179,.136,.249,.094,.09,.092,.132,.101,.23,.103,.12,.213,.134,.226,.078,.366])

# p = corners of the black frame at the pale tablet, slab = jasper below.
# Black = outer end of an upper black scroll, wing = toe of a broken gable.
frames={}
def record(id,prior,sigma,sets,hold=None):
    a,b,c=[],[],[]
    for names,values in sets:
        w=names.split()
        assert len(w)*2==len(values),(w,values)
        a.extend(w)
        b.extend(np.float64(values).reshape(-1,2))
    hold=(hold or '').split()
    assert all(k in a for k in hold)
    frames[id]=(np.array(prior),np.array(sigma),a,np.float64(b),np.array([k in hold for k in a]))
stone='p0 p1 p2 p3'
plinth='slab0 slab1 slab2 slab3'
brass='blackl blackr wingl wingr'
legs='flutel fluter kneel kneer footl footr'
bust='crest capl capr steml stemr bust'
def allFrames():
    record(156,[-.07,1.42,5.82,-.009,.227,.001,904,346,460,.008],
        [.36,.361,1.101,.098,.123,.034,175,36,39,.091],[
        (stone,[235,324,456,318,467,692,231,692]),
        (plinth,[258,728,438,729,439,798,257,797]),
        (legs,[200,312,487,305,196,706,500,705,187,894,507,894]),
        (bust,[341,28,230,74,454,64,269,283,421,277,342,136]),
        (brass,[17,259,682,237,151,264,535,254]),
        ('barl barr barlol barlor',[27,345,682,331,12,677,693,671]),
        ('crossl crossr crosslol crosslor',[164,344,535,332,156,678,547,673]),
        ('lionl lionr marblel marbler',[199,346,486,332,269,359,421,352]),
        ('g3.0 g4.0 g5.0 g7.0 g8.0 g9.0',[45,80,148,75,246,68,451,58,559,55,674,54])
        ],'marblel marbler lionl lionr')
    record(158,[-.11,1.404,5.267,-.015,.185,.006,855,336,516,-.04],
        [.44,.406,1.181,.12,.14,.045,86,31,34,.081],[
        (stone,[224,373,487,364,512,811,219,813]),
        (plinth,[250,857,475,856,481,945,250,947]),
        ('flutel fluter kneel kneer',[181,353,531,347,175,830,554,825]),
        (bust,[348,50,224,98,476,88,267,325,443,319,346,168]),
        ('wingl wingr',[124,292,589,278]),
        ('lionl lionr marblel marbler',[185,389,537,366,268,410,433,403]),
        ('g4.0 g5.0 g7.0 g8.0',[134,136,246,126,469,113,559,108])
        ],'marblel marbler lionl lionr')
    record(155,[-.072,1.253,5.415,-.042,.237,.009,820,512,340,-.06],
        [.32,.28,.978,.074,.143,.022,72,28,32,.068],[
        (stone,[406,201,657,195,677,617,399,619]),
        ('slab0 slab1',[431,662,648,660]),
        ('flutel fluter kneel kneer',[365,180,685,174,354,636,718,632]),
        ('steml stemr bust',[454,156,616,152,523,11]),
        (brass,[170,126,898,111,312,130,751,114]),
        ('barl barr barlol barlor',[179,225,898,213,145,597,940,592]),
        ('crossl crossr crosslol crosslor',[326,223,740,214,313,600,769,596]),
        ('lionl lionr marblel marbler',[369,216,699,203,444,238,618,234])
        ],'marblel marbler lionl lionr')
    def frame(t,p,sets,hold='',sig=None):
        record(t,p,sig if sig is not None else [.58,.112,.928,.108,.09,.023,74],sets,hold)
    frame(2237,[.241,1.581,7.92, .328,.057,.008,713],[
        (stone,[592,82,737,64,739,300,589,304]),
        (plinth,[604,324,726,327,728,374,605,366]),
        ('flutel kneel kneer footl footr',[566,69,567,307,761,310,565,417,761,430]),
        ('blackl wingl cornicel',[454,48,543,48,432,72]),
        ('lamp lampFoot foot',[645,227,651,450,650,402])
        ],'foot slab2 slab3')
    frame(2239,[-.49,1.58,7.922,.056,.071,.003,730],[
        (stone,[426,108,557,105,565,329,424,329]),
        (plinth,[439,351,550,350,551,394,441,394]),
        (legs,[404,94,584,86,405,335,586,332,402,448,591,449]),
        (brass,[284,54,709,47,373,74,613,64]),
        ('barl barr cornicel cornicer',[289,117,698,109,260,83,737,70]),
        ('steml stemr',[447,85,539,81]),
        ('lamp lampFoot foot tongue',[493,254,498,469,496,429,496,293]),
        ('lipl lipr',[155,30,813,13])
        ],'foot tongue slab2 slab3')
    frame(2242,[-.18,1.56,7.93,-.006,.272,.003,733],[
        (stone,[389,230,519,227,526,450,393,452]),
        ('flutel fluter kneel kneer',[370,217,541,208,370,458,550,456]),
        (bust,[453,48,389,77,521,70,416,201,496,201,453,113]),
        (brass,[251,177,659,176,343,193,570,191]),
        ('barl barr cornicel cornicer',[250,235,657,232,222,199,688,197]),
        ('lamp tongue',[462,372,463,421]),
        ('lipl lipr',[107,144,801,138]),
        ('g1.0 g2.0 g3.0 g4.0 g5.0 g7.0 g8.0 g9.0 g10.0 g11.0',[124,67,188,65,244,66,316,63,382,62,517,61,577,62,643,63,708,62,774,59])
        ],'tongue g2.0 g9.0')
    frame(2245,[-.15,1.584,7.921,-.004,.535,.008,727],[
        ('crest capl capr steml stemr bust',[451,289,385,314,513,310,408,439,491,438,452,342]),
        ('blackl blackr',[245,414,660,412]),('lipl lipr',[100,381,796,374]),
        ('g1.0 g2.0 g3.0 g4.0 g5.0 g7.0 g8.0 g9.0 g10.0 g11.0',[122,305,187,305,251,303,319,303,382,302,509,300,573,300,636,301,698,301,762,302]),
        ('g0.1 g2.1 g4.1 g6.1 g8.1 g10.1 g12.1',[97,228,203,226,327,226,448,226,568,225,688,225,796,224]),
        ('g0.2 g2.2 g4.2 g6.2 g8.2 g10.2 g12.2',[119,162,221,162,338,161,446,161,553,159,661,159,779,157]),
        ('g0.3 g2.3 g4.3 g6.3 g8.3 g10.3 g12.3',[129,99,232,99,344,99,445,98,545,98,652,98,761,96]),
        ('g0.4 g2.4 g4.4 g6.4 g8.4 g10.4 g12.4',[143,45,244,45,346,45,441,45,537,45,640,45,749,45])
        ],'g2.3 g4.3 g6.3 g8.3 g10.3')
    frame(2271,[-.19,1.553,7.53,-.462,-.012,.014,707],[
        ('p1 p2',[162,13,157,268]),
        ('slab1 slab2',[136,291,134,327]),
        ('fluter kneer footr',[197,4,182,274,182,387]),
        ('barr',[302,54]),
        ('lamp lampFoot foot tongue',[76,187,74,422,77,375,79,232])
        ],'foot tongue')

def solution():
    initialFit=[initial]
    bounds={}
    weights=[spread]
    off=len(initial)
    for k,(a,b,n,q,h) in frames.items():
        bounds[k]=slice(off,off+len(a))
        off+=len(a)
        initialFit.append(a)
        weights.append(b)
    X=np.concatenate(initialFit)
    W=np.concatenate(weights)
    P0=lambda p,key:p[bounds[key]]
    def cost(p,log=False):
        res=[(p-X)/W]
        model=template(p[:len(initial)])
        for id,(a,b,names,q,hold) in frames.items():
            pose=P0(p,id)
            expected=proj(pose,[model[k] for k in names])
            rows=expected-q
            for i,k in enumerate(names):
                if k.startswith('lip'):
                    test=ray(pose,q[i],model[k][2])[0]
                    rows[i]=proj(pose,[test[0],model[k][1],test[2]])[0]-q[i]
            if log:
                print(id,pose.round(4),end=' ')
                rms=lambda z:np.sqrt((z*z).sum(axis=1).mean()).round(2)
                print('fit',rms(rows[~hold]),'extra',rms(rows[hold]))
                print(' '.join(k+str(t.round(0).astype(int).tolist()) for k,t in zip(names,rows) if np.linalg.norm(t)>5))
            res.append(rows[~hold].ravel()/(3.7 if id<200 else 3.47))
            if id>200:
                res.append(np.array([max(0,pose[2]-8.368)/.009]))
        # Short tilt up without stepping away from the centre.
        for i,j,sd in [(2239,2242,[.181,.052,.162]),(2242,2245,[.088,.038,.131])]:
            res.append((P0(p,i)[:3]-P0(p,j)[:3])/sd)
        return np.concatenate(res)
    fit=least_squares(cost,X,loss='soft_l1',f_scale=1.84,x_scale='jac',max_nfev=80)
    print(fit.success,fit.nfev,fit.x[:len(initial)].round(5))
    cost(fit.x,True)
    return fit.x[:len(initial)],{i:P0(fit.x,i) for i in frames}

def camera(id,p,fit,check,res=None):
    R=Rotation.from_euler('YXZ',p[3:6]).as_matrix()
    x,y=(873,491) if id>200 else {155:(1024,680),156:(692,923),158:(673,1034)}[id]
    def show(a):return a.round(7).tolist()
    def e(v):return round(float(np.sqrt(np.sum(v*v,axis=1).mean())),3) if len(v) else None
    rec=dict(w=x,h=y,n=len(fit),rms=e(fit),check=len(check),checkRms=e(check),
        eye=show(datum+frame@p[:3]),target=show(datum+frame@(p[:3]-R[:,2]*6)),up=show(frame@R[:,1]),
        fov=round(float(2*np.arctan(.5*y/p[6])*180/np.pi),6))
    if id>200:
        rec['source']=source+str(id)+'s'
        rec['t']=id
    else:rec.update(hShift=round(1-2*p[7]/x,7),shift=round(1-2*p[8]/y,7),radial=round(float(p[9]),7))
    if res:rec.update(**res)
    return rec

def stat(id,p,P,cub=None):
    names,pts,hold=frames[id][2:]
    m=template(P)
    pos=np.array([m[n] for n in names])
    err=proj(p,pos)-pts
    for i,k in enumerate(names):
        if k.startswith('lip'):
            a=ray(p,pts[i],m[k][2])[0]
            err[i]=proj(p,[a[0],m[k][1],a[2]])[0]-pts[i]
    return err[~hold],err[hold]

if __name__=='__main__':
    allFrames()
    p,cams=solution()
    if '--local' in sys.argv:
        np.savez(sys.argv[sys.argv.index('--local')+1],p=p,**{str(i):v for i,v in cams.items()})
