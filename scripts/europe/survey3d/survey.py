"""Photogrammetric fragment of the western front. Author auriea (2016).
CC BY 4.0 https://sketchfab.com/3d-models/fragment-of-milan-cathedral-dd95733ddb0e46039c211ec94d6eef5e
Public Objaverse asset by ID, no external model in the game. Supply the .glb
as an argument. See README.md in this directory. Occlusions and free boundaries are not measurements.
"""
from pathlib import Path
import hashlib,json,struct,sys
import numpy as np
import cv2 as cv
def load(path):
    buf=Path(path).read_bytes()
    assert hashlib.sha256(buf).hexdigest()=='5ebfb1df499433bad9e019aec6c9d78a6ef5acf8e47f5432213cc933eca52739'
    n=struct.unpack_from('<I',buf,12)[0]
    d=json.loads(buf[20:20+n])
    base=20+n+8
    def read(i):
        a=d['accessors'][i]
        b=d['bufferViews'][a['bufferView']]
        k={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
        offset=base+b.get('byteOffset',0)+a.get('byteOffset',0)
        dt={5125:'<u4',5126:'<f4'}[a['componentType']]
        return np.frombuffer(buf,dt,a['count']*k,offset).reshape(-1,k)
    pos,uv,faces=[],[],[]
    count=0
    for mesh in d['meshes']:
        for geo in mesh['primitives']:
            vertices=read(geo['attributes']['POSITION'])
            pos.append(vertices[:,[0,2,1]]*np.float64([1,1,-1]))
            uv.append(read(geo['attributes']['TEXCOORD_0']))
            faces.append(read(geo['indices']).reshape(-1,3)+count)
            count+=len(vertices)
    image=d['bufferViews'][d['images'][0]['bufferView']]
    b=base+image['byteOffset']
    img=cv.imdecode(np.frombuffer(buf[b:b+image['byteLength']],np.uint8),cv.IMREAD_COLOR)
    return np.concatenate(pos),np.concatenate(uv),np.concatenate(faces),img

import subprocess as sp
from scipy.optimize import least_squares
import base64, argparse
# X across the door, Y vertical, Z is projection towards the piazza.
R=140
OX,OY,W,H=-3,-.25,int(20.7*R),int(14.1*R)
def raster(tri,maxEdge=.425):
    r=sp.run(['./depth',str(W),str(H),str(R),str(OX),str(OY),str(maxEdge)],
        input=np.asarray(tri,'<f4').tobytes(),stdout=sp.PIPE,check=True)
    return np.frombuffer(r.stdout,'<f4').reshape(H,W).copy()
def region(image,l,r,b,t):
    return image[int((b-OY)*R):int((t-OY)*R),int((l-OX)*R):int((r-OX)*R)]
# Two near-parallel bronze planes. The side gate is closed in the scan.
def datum(P):
    x,y,z=P.T
    # Scan centre mirrors the raw glTF axes. Use oblique coordinate strips
    # in addition to the centre gate because bronze relief is not planar.
    left=(x>-145)&(x<-97)&(y>37)&(y<149)&(z>67)&(z<75)
    right=(x>55)&(x<88)&(y>26)&(y<91)&(z>78)&(z<84)
    same=left|right
    A=np.c_[x[same],y[same],np.ones(same.sum()),right[same].astype(float)]
    b=z[same]
    fit=least_squares(lambda t:b-A@t,np.linalg.lstsq(A,b,rcond=None)[0],loss='soft_l1',f_scale=.38)
    h,j,k,delta=fit.x
    w=np.array([-h,-j,1])
    w/=np.linalg.norm(w)
    e=np.cross([0.,1.,0.],w)
    e/=np.linalg.norm(e)
    up=np.cross(w,e)
    return np.stack([e,up,w]),k*w[2],delta*w[2]
def measured(P,roll=.0,metre=13.661,uc=285,vc=937):
    A,d,delta=datum(P)
    cs,sn=np.cos(roll),np.sin(roll)
    M=np.array([[cs,sn,0],[-sn,cs,0],[0,0,1]])@A
    # The glTF orthographic review image is square, extent 381.36056.
    mid=(np.min(P,0)+np.max(P,0))*.5
    px=np.max(np.ptp(P,axis=0))*1.07/1200
    centre=mid+np.array([uc-600,600-vc,0])*px
    centre[2]=(d-A[2,0]*centre[0]-A[2,1]*centre[1])/A[2,2]
    print('plane',A[2].round(6),'distance',round(d,3),'side plane',round(delta/metre,4))
    # Bring the median surface of the main bronze leaves to the existing
    # portal datum. The eye-level seam itself has a lip, so omit it.
    q=(P-centre)@M.T/metre
    region=(np.abs(q[:,0])<1.51)&(np.abs(q[:,0])>.11)&(q[:,1]>2)&(q[:,1]<8)&(np.abs(q[:,2])<.35)
    q[:,2]+=.257-np.median(q[region,2])
    return q
def picture(a,name):
    # dark blue at deep bronze, warm colours on limestone and white on crest
    b=cv.applyColorMap(np.clip(((a[::-1]+.07)/4.23)*255,0,255).astype('uint8'),cv.COLORMAP_TURBO)
    b[a[::-1]<-12]=[40,40,40]
    cv.imwrite(name+'.jpg',b,[int(cv.IMWRITE_JPEG_QUALITY),96])

def section(D,x1,x2,y1,y2,low,high):
    a=region(D,x1,x2,y1,y2)
    mask=(a>low)&(a<high)
    if not mask.any():raise ValueError('No surface for section')
    return round(float(np.median(a[mask])),3)
def locate(D,x1,x2,y1,y2):
    # Locate a wall border at half the two-metre depth jump. The scan
    # smooths edges near the ground, so use rows away from the foot.
    a=region(D,x1,x2,y1,y2)
    i=np.where(np.median(a,axis=0)>2.47)[0]
    origin=int((x1-OX)*R)/R+OX
    return np.round(origin+i[[0,-1]]/R,3).tolist()
def facade(D):
    # Cross sections run along known moulding returns. Rounded position
    # in Y is chosen by hand. X and Z are medians over a narrow strip.
    def profile(rows,limit=4.3):
        out=[]
        for y in rows:
            l,r=locate(D,4.11,11.52,y-.011,y+.011)
            if y<.287:
                # The cast shadow at the bottom of a plinth extends onto
                # the pavement. Limit the radius to that of the stone.
                l,r=max(l,4.501),min(r,11.092)
            z=section(D,5.125,10.47,y-.011,y+.011,3.37,limit)
            out.append([y,l,r,z])
        return out
    toe=profile([.075,.175,.324,.369,.456,.546,.866,.971,1.036,1.093,1.168,1.264,1.308,1.383,1.52,1.624])
    cap=profile([4.344,4.4,4.467,4.54,4.611,4.665,4.71,4.775])
    w1,w2=locate(D,4.4,11.1,1.88,3.445)
    reveal=section(D,7.732,7.862,2.04,3.38,2.87,3.341)
    stone=section(D,5.108,5.298,2.,3.313,3.26,3.68)
    upper=section(D,6.753,6.876,7.113,10.,3.281,3.75)
    faces={}
    # The upper row covers the bearing panels only. The eight figure
    # groups, feet, surrounds, bosses and pedestal stones remain separate.
    for k,c in [(5,6.211),(6,9.329),(15,6.211),(16,9.329)]:
        upperPanel=k>10
        w,h,y=(1.474,1.044,5.862) if upperPanel else (1.534,1.355,2.756)
        nx,ny=(51,36) if upperPanel else (53,47)
        xs=np.linspace(c-w/2,c+w/2,nx+1)
        ys=np.linspace(y+h/2,y-h/2,ny+1)
        x0,y0=np.meshgrid((xs-OX)*R-.5,(ys-OY)*R-.5)
        data=cv.remap(cv.GaussianBlur(D,(0,0),1.11),x0.astype('f'),y0.astype('f'),cv.INTER_LINEAR)
        assert np.isfinite(data).all() and data.min()>2.98 and data.max()<4.02
        # 3 mm coding step. Actual scan uncertainty is much higher.
        grid=np.uint8(np.clip(np.rint((data-3.107)/.003),0,255))
        faces[str(k)]=dict(x=c,y=y,w=w,h=h,n=nx,m=ny,grid=base64.b64encode(grid.tobytes()).decode())
    return dict(bed=[w1,w2,reveal,stone,upper],foot=toe,cap=cap,faces=faces)

def report(D,B):
    # Fixed rectangular zones avoid the projection holes, people, trees,
    # open leaves and most self-occlusions. Errors in metres, not pixels.
    zones=[
        ('bronze',-1.51,1.51,2.,8.),
        ('jamb',3.27,3.83,1.89,8.),
        ('stepped pedestal',2.544,4.138,.062,1.665),
        ('beads and fillets',2.52,3.23,1.831,8.779),
        ('lion and paws',2.517,3.97,9.126,9.674),
        ('south surround',2.49,4.125,.11,9.81),
        ('shoulder',4.088,4.384,2.,8.8),
        ('foot',5.01,10.27,.178,1.55),
        ('lower case',5.125,10.46,1.686,3.62),
        ('middle groove',7.686,7.851,1.874,3.4),
        ('lower relief',5.481,6.908,2.11,3.407),
        ('cornice',5.04,10.35,4.312,4.776),
        ('upper relief',8.656,10.018,5.432,6.332),
        ('bearing figures',4.917,10.59,5.026,7.322),
        ('statues',5.168,10.46,7.45,10.138),
        ('all paired piers',5.02,10.544,.179,10.219)]
    print('                            reference    render  median |error|  p90 |error|')
    for label,*bounds in zones:
        a,b=[region(im,*bounds) for im in (D,B)]
        sel=(a>-.09)&(b>-.1)
        err=np.abs(a[sel]-b[sel])
        print('%22s %12.3f %10.3f %12.3f %12.3f'%(label,np.median(a[sel]),np.median(b[sel]),np.median(err),np.quantile(err,.9)))

if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('glb',type=Path)
    args.add_argument('--model',type=Path)
    args.add_argument('--export',action='store_true')
    args.add_argument('--views',action='store_true')
    opt=args.parse_args()
    p,_,faces,_=load(opt.glb)
    P=measured(p)
    D=raster(P[faces])
    if opt.views:picture(D,'observed')
    if opt.export:
        data=facade(D)
        outfile=Path(__file__).resolve().parents[3]/'web/europe/milan/pier-survey.json'
        outfile.write_text(json.dumps(data,separators=(',',':'))+'\n')
        print(data['bed'],data['foot'],data['cap'])
    if opt.model:
        B=raster(np.fromfile(opt.model,'<f4').reshape(-1,3,3),0)
        if opt.views:picture(B,'calculated')
        report(D,B)
