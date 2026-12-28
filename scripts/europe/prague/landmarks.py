"""Integrated-mesh inserts for the cathedral skyline and Charles Bridge.

The separate building data generalize domes as cones. The 2023 oblique
survey preserves the actual silhouettes. Use it above measured roof lines,
keeping each object's original registration and the bridge's open arches.
"""
import json
import numpy as np
import cv2
from survey import surface
from photos import decompress, PATCH, pack_atlas

# Municipal feature ID : splice height above the local vertical origin.
SPLICE = {'70215':75.7,'76469':28.,'77005':28.,'79878':35.,'78361':21.,
          '78667':23.,'81184':22.,'80697':24.,'79239':23.}
# Profiles measured on the 1000484 multipatch. These are not flat roads.
ROAD = np.array([[-310,-74,8.59],[-305,-72,8.81],[-285,-64.3,9.55],[-275,-60.6,10.5],
                 [-265,-57.85,10.79],[-235,-50,11.95],[-185,-35.5,12.52],
                 [-171,-31.5,13.02],[-155,-27.1,13.02],[-121,-18.6,13.02],
                 [-75,-10.2,13.02],[-35,-3,13.02],[-5,2.35,13.02],[45,11.2,13.02],
                 [75,17.3,13.02],[105,24.1,12.97],[115,26.4,12.89],[125,28.7,12.12],
                 [135,31.2,11.63],[145,33.8,11.35]])
PIERS=np.array([-298,-271,-241,-211,-181,-150,-121,-90,-60,-30,0,31,61,91,120])


def bridge_profile(x):
    return (np.interp(x,ROAD[:,0],ROAD[:,1]),np.interp(x,ROAD[:,0],ROAD[:,2]))


def cut_below(p,q,g,heights):
    below=p[:,:,1]<=heights[g,None]
    whole=below.all(axis=1)
    crossing=np.flatnonzero((~whole)&below.any(axis=1))
    pts=[];uv=[];owners=[]
    for k in crossing:
        poly=p[k]
        tex=q[k] if q is not None else np.empty((3,2))
        out=[]
        for i in range(3):
            j=(i+1)%3
            if below[k,i]:out.append((poly[i],tex[i]))
            if below[k,i]!=below[k,j]:
                t=(heights[g[k]]-poly[i,1])/(poly[j,1]-poly[i,1])
                out.append((poly[i]+(poly[j]-poly[i])*t,tex[i]+(tex[j]-tex[i])*t))
        for j in range(1,len(out)-1):
            a,b,c=out[0],out[j],out[j+1]
            pts.append([a[0],b[0],c[0]])
            uv.append([a[1],b[1],c[1]])
            owners.append(g[k])
    xyz=np.concatenate((p[whole],np.asarray(pts).reshape(-1,3,3)))
    tex=None if q is None else np.concatenate((q[whole],np.asarray(uv).reshape(-1,3,2)))
    return xyz,tex,np.concatenate((g[whole],np.asarray(owners,dtype=g.dtype)))


def prepare(p,group,info):
    height=np.array([SPLICE.get(i,500.) for i,d,s in info])
    objects=[]
    for k in np.flatnonzero(height<500):
        faces=p[group==k]
        x0,y0,z0=faces.min(axis=(0,1))
        x1,y1,z1=faces.max(axis=(0,1))
        rect=np.floor([x0-4,z0-4,x1+5,z1+5]).astype(int)
        roof=surface([faces],rect,.25)
        grown=cv2.dilate(roof,np.ones((15,15),'f4'))
        objects.append((k,rect,grown,height[k]))
    bridge=next(k for k,item in enumerate(info) if item[0]=='1000484')
    return height,objects,bridge


def classify(faces,objects,bridge):
    x,y,z=faces.mean(axis=1).T
    owners=np.full(len(x),-1,int)
    for k,(a,b,c,d),field,base in objects:
        if x.max()<a or x.min()>c or z.max()<b or z.min()>d:continue
        valid=(x>a)&(x<c)&(z>b)&(z<d)&(y>base-1.1)
        ii,jj=np.rint((x[valid]-a)*4).astype(int),np.rint((z[valid]-b)*4).astype(int)
        owners[np.flatnonzero(valid)[field[jj,ii]>base-.9]]=k
    if x.max()>-310 and x.min()<143 and z.min()<46 and z.max()>-94:
        center,level=bridge_profile(x)
        lateral=np.abs(z-center)
        dx=np.min(np.abs(PIERS[:,None]-x[None,:]),axis=0)
        above=y-level
        # The decorative groups are carried on masonry corbels beyond the
        # parapets. Their source is the oblique survey, not a statue library.
        band=(x>-305)&(x<136)&(lateral>3.6)&(lateral<8.8)
        pedestal=(dx<3.9)&((above>.56)|((above>-1.4)&(lateral>5.05)))
        owners[band&pedestal&(above<9.0)]=bridge
    return owners


def charts(image,geom,uv,group,scale):
    h,w=image.shape[:2]
    if scale<1:
        w,h=int(w*scale),int(h*scale)
        image=cv2.resize(image,(w,h),interpolation=cv2.INTER_AREA)
    points=(uv*[w,h]).clip([0.,0.],[w-.0001,h-.0001])
    pix=points.astype('i4')
    mask=np.zeros((h,w),'u1')
    cv2.polylines(mask,list(pix),True,1,2)
    _,labels,stats,_=cv2.connectedComponentsWithStats(mask)
    index=labels[pix[:,0,1],pix[:,0,0]]
    order=np.argsort(index,kind='stable')
    for select in np.split(order,np.flatnonzero(np.diff(index[order]))+1):
        coords=points[select]
        left,top=np.maximum(0,np.floor(coords.min(axis=(0,1))).astype(int)-2)
        right,bottom=np.minimum([w,h],np.ceil(coords.max(axis=(0,1))).astype(int)+2)
        yield (image[top:bottom,left:right].copy(),geom[select],coords-[left,top],group[select])


def inserts(pkg,read,nodes,objects,bridge,scale=.85):
    result=[]
    for n,p,uv,index,img in decompress(read,nodes):
        geom=p[index]
        group=classify(geom,objects,bridge)
        keep=(group>=0)
        if not keep.any():continue
        pixels=cv2.imdecode(np.frombuffer(img,'u1'),cv2.IMREAD_COLOR)
        result.extend(charts(pixels,geom[keep],uv[index[keep]],group[keep],scale))
    connect_finials(pkg,result,bridge)
    import tyn
    tyn_id=next(i for i,row in enumerate(pkg.header["features"]) if row[0]=="79878")
    tyn.register(result,tyn_id)
    import vitus
    vitus_id=next(i for i,row in enumerate(pkg.header["features"]) if row[0]=="70215")
    vitus.register(result,vitus_id)
    write_pages(pkg,result,'survey',89)


def write_pages(pkg,result,key,quality):
    patches=np.zeros(len(result),PATCH)
    patches['h'],patches['w']=np.asarray([im.shape[:2] for im,p,uv,g in result]).T
    pages,heights=pack_atlas(patches,4096)
    print('inserts',len(result),heights,flush=True)
    pkg.header.setdefault('inserts',{})
    for i,h in enumerate(heights):
        pts=[];coords=[];owner=[]
        atlas=np.zeros((h,4096,3),'u1')
        for j in np.flatnonzero(pages==i):
            im,p,uv,g=result[j]
            x,y,w,d=[patches[key][j] for key in ('x','y','w','h')]
            atlas[y:y+d,x:x+w]=im
            pts.append(p)
            coords.append((uv+[x,y])/[4096,h])
            owner.append(g)
        name=key+str(i)
        pts=np.concatenate(pts)
        g=np.concatenate(owner)
        pkg.mesh(name,pts,np.concatenate(coords),g if key=='survey' else None,
                 scale=10 if key=='outlook' else 20)
        pkg.image(name,atlas,quality)
        pkg.header['inserts'][name]=len(pts)


def connect_finials(pkg,charts,bridge):
    """Join disconnected finial tips to measured supports below them.

    The survey resolves metal bulbs, but the rods between them sometimes
    vanish. No height is extrapolated above the observed highest vertex.
    """
    from scipy.spatial import cKDTree
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    geo=np.concatenate([p for _,p,_,g in charts])
    groups=np.concatenate([g for _,p,_,g in charts])
    rods=[];owners=[]
    for owner in np.unique(groups):
        if owner==bridge:continue
        t=geo[groups==owner]
        pts,inverse=np.unique(t.reshape(-1,3).round(3),axis=0,return_inverse=True)
        tri=inverse.reshape(-1,3)
        edges=np.concatenate([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]],
                              cKDTree(pts).query_pairs(.1,output_type='ndarray')])
        graph=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(pts),len(pts)))
        n,labels=connected_components(graph,directed=False)
        main=np.argmax(np.bincount(labels))
        body=pts[labels==main]
        for j in range(n):
            if j==main:continue
            q=pts[labels==j]
            if len(q)>64 or np.ptp(q[:,[0,2]],axis=0).max()>2.12:continue
            low=q[:,1].min()
            if q[:,1].max()<pts[:,1].max()-26 or low<pts[:,1].min()+1:continue
            x,y,z=q.mean(axis=0)
            select=(np.hypot(body[:,0]-x,body[:,2]-z)<.8)&(body[:,1]<low)
            if not select.any():continue
            points=body[select]
            base=points[np.argmax(points[:,1])].copy()
            if low-base[1]<.08 or low-base[1]>3.24:continue
            tip=q[np.argmin(q[:,1])].copy()
            start=base.copy()
            start[1]-=.17
            tip[1]+=.18
            phi=np.arange(8)*np.pi/4
            delta=np.column_stack((np.cos(phi),np.zeros(8),np.sin(phi)))
            bottom=start+.088*delta
            top=tip+.062*delta
            for i in range(8):
                rods.extend([[bottom[i],top[i],top[i-1]],[bottom[i],top[i-1],bottom[i-1]]])
                owners.extend([owner,owner])
    if rods:pkg.mesh('finials',np.asarray(rods),owner=np.asarray(owners))
