"""Observation tables for the tilt above V20, after dedication.py.
Hand-read 873 x 491 player image. Seeks not resolving excluded.
Columns are the 13 vertical stone boundaries. j=0 at sill, j=4 at
the main gable. h=6.31 is the photographed centre of a small rose.
"""
from viscontiMatch import *
def measurements():
    poses={}
    def f(t,prior,lines,check=[],extras=[]):
        m=[]
        for h,seq in lines.items():
            v=np.array(seq).reshape(-1,3)
            for j,x,y in v:
                m.append([j,h,(j-6)*width/12,h+bottom,glass,x,y,int((j,h)in check)])
        for i,(u,v,d,x,y) in enumerate(extras):m.append([13+i,v,u,v+bottom,glass+d,x,y,1])
        poses[t]=(np.array(prior),np.array(m))
    # 37:27. The mitre of the monument obscures the centre of the sill.
    f(2247,[-.211,1.456,7.49,-.013,.372,.011,711],{
        0:[1,128,161,2,193,161,3,258,159,4,326,160,5,387,158,7,518,156,8,580,157,9,646,155,10,710,155,11,773,154],
        1.2:[0,85,78,2,198,79,4,328,77,6,447,76,8,571,76,10,693,76,12,818,74],
        2.4:[0,96,3,2,215,1,4,329,0,6,449,0]},
        [(2,0),(9,0),(2,1.2),(10,1.2)])
    # 37:32. Pause above the lower panels. The leaders at the heads of
    # the 8 movable panes are held back, so both configurations can be tested.
    f(2252,[.023,1.43,7.46,-.007,.775,.008,710],{
        0:[0,59,459,1,117,457,2,181,457,3,246,455,4,311,454,5,376,453,7,506,450,8,571,449,9,637,449,10,700,447,11,761,446,12,815,445],
        1.2:[0,84,376,1,137,376,2,198,374,3,257,373,4,316,373,5,381,372,6,441,371,7,502,370,8,560,369,9,619,369,10,679,368,11,741,366,12,795,365],
        2.4:[0,113,306,2,214,304,4,328,301,6,440,302,8,553,300,10,665,299,12,767,298],
        3.6:[0,130,246,2,227,244,4,335,244,6,441,242,8,541,241,10,648,241,12,741,239],
        4.8:[0,146,196,2,243,194,4,341,193,6,438,193,8,535,192,10,633,191,12,729,189],
        6.31:[1,206,139,3,305,138,9,570,138,11,661,137],
        7.2:[4,354,111,6,434,110,8,519,110],
        8.4:[4,355,72,6,435,72,8,514,72],
        9.6:[0,198,39,2,272,39,4,357,39,6,433,39,8,509,39,10,590,39,12,669,39],
        10.8:[2,278,11,4,357,10,6,431,10,8,507,10,10,583,10]},
        [(i,1.2)for i in range(2,11)]+[(1,0),(11,0),(9,6.31),(4,7.2),(6,3.6),(2,9.6)])
    # 37:37. Highest fully settled angle before the operator pans south.
    f(2257,[.232,1.48,7.29,.011,1.124,.001,711],{
        3.6:[1,185,491,3,290,491,4,355,491,6,455,491],
        4.8:[0,170,439,2,248,437,4,360,438,6,452,440,8,552,443,10,648,447,12,740,451],
        6.31:[1,222,380,3,318,382,9,593,386,11,673,391],
        6.0:[4,368,395,6,455,396,8,541,400],
        7.2:[4,371,354,6,455,357,8,537,360],
        8.4:[4,378,319,6,455,320,8,532,323],
        9.6:[0,254,287,2,323,288,4,389,290,6,455,291,8,524,294,10,592,296,12,664,298],
        10.8:[0,263,260,2,327,259,4,392,264,6,455,264,8,522,266,10,582,267,12,653,267],
        12.0:[0,269,237,2,333,239,4,396,241,6,454,241,8,518,243,10,580,245,12,641,246],
        12.86:[0,276,219,2,335,221,4,399,220,8,517,222,10,578,223,12,633,224]},
        [(0,4.8),(11,6.31),(4,8.4),(6,9.6),(10,10.8),(4,12.),(2,12.86)],
        [(-4.153,15.175,.044,319,187),(4.153,15.175,.044,594,192),(0,18.297,.061,457,148)])
    # 37:42, the settled later image at this player second. Only
    # crossings that are still visible in this frame are included.
    f(2262,[-.02,1.474,7.399,-.517,.763,.002,722],{
        0:[7,139,413,8,209,438,9,272,454,10,331,474,11,385,485],
        1.2:[5,33,283,6,102,308,7,171,330,8,230,352,9,289,375,10,341,398,11,389,411,12,432,426],
        2.4:[4,6,195,5,69,216,6,132,244,7,195,262,8,251,284,9,302,304,10,351,323,11,396,342,12,436,357],
        3.6:[4,41,132,5,100,158,6,157,182,7,211,203,8,264,228,9,311,248,10,357,266,11,399,286,12,437,299],
        4.8:[3,15,60,4,76,84,5,129,108,6,177,132,7,231,156,8,278,175,9,323,197,10,364,216,11,403,235,12,440,250],
        6.31:[3,47,3,9,331,145,11,411,177],
        6.0:[4,107,43,5,154,66,6,198,87,7,242,109,8,289,130],
        7.2:[4,129,3,6,220,48,8,302,88],
        8.4:[6,232,15,8,312,54],
        9.6:[8,324,24,10,384,65,12,451,97],
        10.8:[10,393,34,12,458,68]},
        [(i,1.2)for i in range(5,11)]+[(7,0),(7,2.4),(11,3.6),(5,4.8),(3,6.31),(6,8.4),(12,9.6)])
    return poses
def solveFilm(t,dbg=False):
    p,D=measurements()[t]
    sd=np.r_[.733,.071,.19,.044,.108,.031,45.]
    if t==2262:sd[[0,3,5]]=[1.66,.121,.08]
    X=D[:,2:5]
    hold=D[:,7]>0
    def residual(q):
        return project(np.r_[q,436.5,245.5],X)-D[:,5:7]
    def obj(q):
        v=residual(q)[~hold].ravel()
        # Smooth absolute deviations from marked centres, quadratic
        # prior on standing height and distance from the choir.
        return np.r_[v*np.sqrt(2/(1+np.sqrt(1+(v/3.55)**2))),5.28*(q-p)/sd]
    q=least_squares(obj,p,x_scale='jac').x
    d=residual(q)
    a=np.linalg.norm(d,axis=1)
    cam=threeCamera(np.r_[q,436.5,245.5],[873,491],7)
    cam.update(stamp=t,n=int((~hold).sum()),check=int(hold.sum()),rms=round(R(a[~hold]),3),heldRms=round(R(a[hold]),3))
    print(t,q.round(4),'train',cam['n'],cam['rms'],'test',cam['check'],cam['heldRms'])
    if dbg:
        for h in sorted(set(D[:,1])):
            m=(D[:,1]==h)
            print(h,' '.join('%g:%d,%d'%(i,x,y) for i,(x,y) in zip(D[m,0],np.rint(d[m]).astype(int))))
    return cam,q
def checkVents(t,q):
    # The player is too soft for the metal itself to be identified in
    # most places. Compare the apparent first dark band, not the very
    # thin leading. Report the pixel scale and both hypotheses.
    p,D=measurements()[t]
    ok=(D[:,1]==1.2)&(D[:,0]>=2)&(D[:,0]<=10)&(D[:,7]>0)
    if not ok.any():return np.empty((0,2))
    e=[]
    for a in [0,np.arctan(.4575311)]:
        A=D[ok,2:5].copy()
        A[:,1]=bottom+1.19*np.cos(a)
        A[:,2]=glass+.021996+1.19*np.sin(a)
        delta=project(np.r_[q,436.5,245.5],A)-D[ok,5:7]
        e.append(np.linalg.norm(delta,axis=1))
    e=np.stack(e,axis=1)
    print(t,len(e),'closed/open',np.mean(e*e,0)**.5)
    return e
def movie():
    out=[]
    scores=[]
    for t in measurements():
        c,p=solveFilm(t)
        c['clip']='https://www.youtube.com/watch?v=cOk9BnCo3ls&t='+str(t)+'s'
        out.append(c)
        scores.append(checkVents(t,p))
    scores=np.vstack(scores)
    print('inferred seam',len(scores),np.mean(scores*scores,0)**.5)
    (here/'viscontiFilm.json').write_text(json.dumps(out,indent=2)+'\n')
    return out
if __name__=='__main__':movie()
