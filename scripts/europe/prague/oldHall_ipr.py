"""Reproduce survey checks for 80697 using the local Prague scratch cache.

The files in hall/ are diagnostics. Only the obscured base of the north
return in return.jpg is used in the atlas built by oldHall_art.py.
"""
import struct
import zlib
from oldHall_register import *
from photos import Bake
from sources import MeshData,visible


def tower_frame():
    raw=zlib.decompress((HERE.parents[2]/'web/europe/prague/data/city.bin').read_bytes())
    size=struct.unpack('<I',raw[:4])[0]
    info=json.loads(raw[4:size+4])
    owner=next(i for i,f in enumerate(info['features']) if f[0]=='80697')
    origin=(size+7)&~3
    points=[]
    for key in ('survey1','survey2','survey3'):
        g=info['meshes'][key]
        def raw_array(name,dtype,count):
            return np.frombuffer(raw,dtype,count,origin+g[name])
        positions=raw_array('pos','<i2',3*g['count']).reshape(3,-1).cumsum(1,dtype=np.int16).T
        indices=raw_array('ind','<u4',g['length']).cumsum(dtype='u4').reshape(-1,3)
        o=raw_array('owner','<u2',len(indices))
        points.append(positions[indices[o==owner]].reshape(-1,3)/[g['scale'],100,g['scale']])
    scan=np.vstack(points)
    pts=np.unique(scan[(scan[:,1]>=34.)&(scan[:,1]<=44.84)&(scan[:,0]>649.)&(scan[:,2]<-51)],axis=0)
    def residual(t):
        c,s=np.cos(t[2]),np.sin(t[2])
        xz=(pts[:,::2]-t[:2])@np.array([[c,-s],[s,c]])
        return (np.abs(xz)-t[3:]).max(1)
    solution=least_squares(residual,[656.27,-59.88,-.439,4.57,4.62],loss='cauchy',f_scale=.084).x
    print('IPR',len(pts),'points',solution)
    np.testing.assert_allclose(solution,q,rtol=0,atol=2e-6)


def plate(scene,name,p,dx,depth,top=69,height=64,width=30,step=.024,stand=3.551):
    def vec(v):return np.array([v[0],0,v[1]])
    w=round(width/step);h=round(height/step)
    at=p-width*.5*dx
    shot=([at[0],top,at[1]],vec(dx),[0,-1,0],vec(depth),step,step,stand,0,0,w,h)
    im,score=scene.sample(w,h,[shot])
    cv2.imwrite(str(ROOT/(name+'.jpg')),im,[1,97])
    print(name,im.shape,'depth q50',round(float(np.median(score)),3))


def verify_roof(y):
    # Nearest-centre readback of the calibrated 2023 mesh in the tower
    # frame. Heights and dormers are checked at their absolute elevations.
    def upper(u,d):
        x,z=(q[:2]+north*u+axis*d-[638.,-81.])/.0275
        return float(y[int(z),int(x)])
    for name,u,d,lo,hi in [
        ('left ridge ball',-1.46,-.12,64.9,67.3),('right ridge ball',1.21,-.24,64.9,67.3),
        ('north eaves',11.99,5.21,27.76,28.44),('red cornice',10.3,9.22,29.19,29.92),
        ('chapel top',.71,9.86,32.01,35.5),('chapel hip',-3.79,7.73,25.97,27.06)
    ]:
        h=upper(u,d)
        print(name,round(h,3))
        assert lo<h<hi,(name,h)


def main():
    ROOT.mkdir(exist_ok=True)
    tower_frame()
    extent=[638.,-81.,676.,-43.]
    nodes=json.loads(Path('nodes.json').read_text())
    cache,scene=MeshData(),Bake()
    try:
        for key,bias in [('fine',.8),('detail',0),('closeup',0)]:
            use=[n for n in nodes[key] if visible(n,extent)]
            scene.add(cache.read,use,bias)
        plate(scene,'return',q[:2]+north*12.2+axis*4.086,-axis,north,top=32,height=26,width=15,stand=1.4)
        for i,(dx,dep,d) in enumerate([(north,axis,q[3]),(-axis,north,q[4]),(-north,-axis,q[3]),(axis,-north,q[4])]):
            plate(scene,['east','north','west','south'][i],q[:2]+dep*d,dx,dep)
        plate(scene,'chapel',q[:2]+axis*8.,north,axis,top=36,height=31,width=21,stand=4.5)
        rgb,y,v=scene.overhead(*extent[:2],.0275,1382,1382)
        cv2.imwrite(str(ROOT/'y.jpg'),rgb,[1,97])
        verify_roof(y)
    finally:
        scene.close()
        cache.close()


if __name__=='__main__':main()
