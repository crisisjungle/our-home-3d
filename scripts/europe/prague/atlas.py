"""Build the georeferenced vertical imagery and observed facade atlases."""
from pathlib import Path
import json
import numpy as np
import cv2
from photos import Bake, wall_charts, pack_atlas, PATCH
from survey import surface

# The photogrammetric source has different sample distances by LOD. These
# are destination texel spacings in the atlas, not claimed survey accuracy.
WIDTH, HEIGHT, STEP = 4096, 3792, .220
FOCUS = [
    (-848.,-382.,.129,4096,3560),
    (-462.,-271.,.108,3904,4096),
    (112.,28.,.127,4096,4096),
    (476.,-292.,.114,3976,3792),
]
LANDMARKS = [
    (-882,-539,190,117),  # St Vitus
    (-657,-212,124,112),  # St Nicholas
    (734,-185,114,91),    # Tyn
    (555,-206,128,195),   # Old Town Hall and St Nicholas
    (-369,-120,124,99),   # Lesser Town gate
    (106,-13,95,103),     # Old Town gate
    (-268,-76,207,92), (-66,-34,185,82),  # Charles Bridge
    (-561,-532,224,94),  # Klárov, below the castle
]


def landmarks():
    starts=[(0,0),(1900,0),(2520,1170),(0,1170),(1280,1170),
            (3140,0),(1280,2160),(0,3120),(1850,3120)]
    return [[*box,*xy] for box,xy in zip(LANDMARKS,starts)],4060


def sharpen(color,ratio=.36):
    lo=cv2.GaussianBlur(color,(5,5),.93)
    return cv2.addWeighted(color,1+ratio,lo,-ratio,0)


def roof(tex,source,site,x,z,pitch,w,h,output,orthos):
    color,y,quality = tex.overhead(x,z,pitch,w,h)
    if orthos:
        from ortho import enhance
        color,record = enhance(color,quality,y,x,z,pitch)
        source.setdefault('registration',{})[site]=record
    # A true overhead pass keeps the spire over its base even in off-nadir
    # photographs. Fill small occlusions locally. Record gaps in the report.
    miss=(quality==0).astype('u1')
    if miss.any():
        color = cv2.inpaint(color,miss,2,cv2.INPAINT_TELEA)
    if site:
        destination = {'survey':int((quality>0).sum()),'total':int(w*h),
                       'coverage':round(float((quality>0).mean()),6)}
        source['counts'][site] = destination
        if site.startswith('map'):
            target=Path(site+'.npz')
            temporary=Path(site+'-next.npz')
            np.savez(temporary,y=y,photo=color)
            temporary.replace(target)
    return sharpen(color)


def roofmaps(tex,source,output,orthos):
    for i in range(6):
        x = (i%3-1)*855-WIDTH*STEP*.5
        z = (i//3-.5)*810-HEIGHT*STEP*.5
        key = 'map'+str(i)
        print(key,flush=True)
        color=roof(tex,source,key,x,z,STEP,WIDTH,HEIGHT,output,orthos)
        source['tiles'].append([round(x,3),round(z,3),STEP,WIDTH,HEIGHT])
        output(key,color,88)
    source['focus'] = FOCUS
    for i,(x,z,pitch,w,d) in enumerate(FOCUS):
        key='focus'+str(i)
        print(key,flush=True)
        color=roof(tex,source,key,x,z,pitch,w,d,output,orthos)
        output(key,color,90)
    patches,h = landmarks()
    color = np.zeros((h,4096,3),'u1')
    for x,z,w,d,u,v in patches:
        a=roof(tex,source,None,x,z,.1,w*10,d*10,output,False)
        color[v:v+d*10,u:u+w*10,:] = a
    source['details'] = [patches,4096,h]
    output('detail',color,90)


def walls(tex,p,group,kind,source,output,resolution,height,tyn_id):
    print('wall visibility',flush=True)
    _,_,probes,_=wall_charts(p,group,kind,resolution,height)
    pages,heights=pack_atlas(probes,4096)
    coverage=np.zeros(len(probes))
    for i,h in enumerate(heights):
        a=probes[pages==i]
        _,test=tex.sample(4096,h,a,False)
        integral=cv2.integral((test<99).astype('u1'))
        u,v=a['x'],a['y']
        right,bottom=u+a['w'],v+a['h']
        hits=integral[bottom,right]-integral[bottom,u]-integral[v,right]+integral[v,u]
        coverage[pages==i]=hits/(a['w']*a['h'])
    ids,ch,parts,coords = wall_charts(p,group,kind,resolution,height,coverage)
    pages,heights=pack_atlas(parts,4096)
    source['wallPages'] = heights
    centers = np.column_stack((parts['x'],parts['y']))
    uv = coords + centers[ch,None,:]
    uv[:,:,0] /= 4096
    uv[:,:,1] /= np.array(heights)[pages[ch],None]
    # When a steep roof is invisible from the side, keep its registered
    # overhead image instead of estimating it as a blank plaster wall.
    visible=(np.abs(parts['normal'][:,1])<.16)|(coverage>=.28)
    keep=visible[ch]
    np.savez('walls.npz',ids=ids[keep],uv=uv[keep],pages=pages[ch[keep]])
    # The municipal model includes party walls that were entirely hidden
    # behind neighbouring buildings during the aerial surveys. Estimate
    # exposed plaster from the same building's observed light masonry. Do not
    # stretch dark eaves or a few pixels of an adjoining window across them.
    owners=np.zeros(len(parts),int)
    owners[ch]=group[ids]
    avg=np.zeros((group.max()+1,4),'f8')
    base=np.zeros_like(avg)
    local=np.zeros((len(parts),4),'f8')
    for i,h in enumerate(heights):
        print('walls',i,h,flush=True)
        a=parts[pages==i]
        owner=owners[pages==i]
        color,score=tex.sample(4096,h,a)
        px=int((a['w']*a['h']).sum())
        hit=int((score<99).sum())
        closed=int(((score>=99)&(score<100)).sum())
        direct=(score<99).astype('u1')
        b,g,r=cv2.split(color)
        light=((r>99)&(r<242)&(g>r*.78)&(b>r*.60)&(b<g*1.13)&(g>94)&(direct>0)).astype('u1')
        for index,part,k in zip(np.flatnonzero(pages==i),a,owner):
            x,y,w,d=map(int,(part['x'],part['y'],part['w'],part['h']))
            tile=color[y:y+d,x:x+w]
            valid=direct[y:y+d,x:x+w]
            mask=light[y:y+d,x:x+w]
            cells=cv2.countNonZero(valid)
            n=cv2.countNonZero(mask)
            if cells:
                tone=cv2.mean(tile,mask=valid)[:3]
                avg[k,:3] += np.multiply(tone,cells)
                avg[k,3] += cells
            if n:
                tint=cv2.mean(tile,mask=mask)[:3]
                base[k,:3]+=np.multiply(tint,n)
                base[k,3]+=n
                local[index,:3]=tint
            local[index,3]=cells/(w*d)
        source['counts']['wall'+str(i)]={'total':px,'observed':hit,'dilated':closed,
                                          'hidden':px-hit-closed}
        weight=np.clip((100.-score)*1.06,0,1)
        weight[score<99]=1.
        np.savez('wall'+str(i)+'.npz',color=color,weight=(weight*255).astype('u1'))
    mean=avg[:,:3]/np.maximum(avg[:,3,None],1)
    plaster=base[:,:3]/np.maximum(base[:,3,None],1)
    plaster[base[:,3]==0]=[140,151,162]
    mean[avg[:,3]==0]=[133,149,157]
    for i,h in enumerate(heights):
        a=parts[pages==i]
        owner=owners[pages==i]
        sheet=np.load('wall'+str(i)+'.npz')
        color,weights=sheet['color'],sheet['weight']
        for index,part,k in zip(np.flatnonzero(pages==i),a,owner):
            x,y,w,d=map(int,(part['x'],part['y'],part['w'],part['h']))
            tile=color[y:y+d,x:x+w]
            visible=weights[y:y+d,x:x+w]
            confidence=local[index,3]
            if confidence>=.999:continue
            target=plaster[k]*.74+mean[k]*.26
            if local[index,0]>0:
                blend=min(.55,confidence)
                target=target*(1.-blend)+local[index,:3]*blend
            if confidence<.085 and w>6:
                tile[:]=target
                continue
            kappa=visible[:,:,None].astype('f4')/255
            if confidence<.3 and w>6:
                kappa*=min(1.,.09+(confidence-.08)*4.8)
            tile[:]=tile*kappa+target*(1.-kappa)
        import tyn
        tyn.lower(color,i,p,group,tyn_id,dict(ids=ids,pages=pages[ch],uv=uv))
        output('wall'+str(i),sharpen(color,.54),90)

def escarpment(tex,tri,source,output):
    """Use local planes for exposed stone quays and castle retaining walls.

    A single atlas stores wall data for steep faces in the existing TIN.
    Zero UV identifies a regular face retaining the overhead imagery.
    """
    n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    norm=np.linalg.norm(n,axis=1)
    include=(np.abs(n[:,1])<norm*.49)&(norm>.08)&(np.ptp(tri[:,:,1],axis=1)>.22)
    ids=np.flatnonzero(include)
    t=tri[ids]
    normal=n[ids]/norm[ids,None]
    along=np.column_stack((normal[:,2],np.zeros(len(t)),-normal[:,0]))
    along/=np.linalg.norm(along,axis=1)[:,None]
    down=np.cross(normal,along)
    u=np.einsum('ijk,ik->ij',t,along)
    v=np.einsum('ijk,ik->ij',t,down)
    depth=np.einsum('ij,ij->i',t[:,0],normal)
    left,top=u.min(axis=1),v.min(axis=1)
    width,height=np.ptp(u,axis=1),np.ptp(v,axis=1)
    x,y,z=t.mean(axis=1).T
    shore=(np.abs(x)<356)&(y<14)
    focus=shore&(np.abs(z)<289)
    pitch=np.where(focus,.091,np.where(shore,.177,.253))
    # Slender triangles are charted individually to preserve the surveyed
    # orientation. If the DTM is revised, respect WebGL's 4k atlas target.
    for attempt in range(10):
        parts=np.zeros(len(t),PATCH)
        cols,rows=np.ceil(width/pitch).astype(int),np.ceil(height/pitch).astype(int)
        du,dv=width/cols,height/rows
        parts['w'],parts['h']=cols+4,rows+4
        parts['base']=along*(left-1.5*du)[:,None]+down*(top-1.5*dv)[:,None]+normal*depth[:,None]
        parts['along'],parts['down'],parts['normal']=along,down,normal
        parts['du'],parts['dv']=du,dv
        parts['reach']=np.where(shore,1.85,1.55)
        pages,heights=pack_atlas(parts,4096)
        if len(heights)==1:break
        pitch*=1.09
    else:raise ValueError("Terrain walls exceed the atlas size")
    w,h=4096,heights[0]
    pixel,score=tex.sample(w,h,parts)
    direct=(score<99).astype('u1')
    level=np.abs(normal[:,1])
    count=0
    uv=np.zeros((len(tri),3,2),'f4')
    for i,part in enumerate(parts):
        a,b,c,d=[part[k] for k in ('x','y','w','h')]
        tile=pixel[b:b+d,a:a+c]
        valid=direct[b:b+d,a:a+c]
        weight=score[b:b+d,a:a+c]
        confidence=cv2.countNonZero(valid)/(c*d)
        # Use the underlying imagery for vegetated slopes where no vertical
        # sample exists. Bare quays instead use a local neutral masonry tone.
        if confidence<.16 and level[i]>.19:continue
        if confidence<.16:tile[:]=(101,109,114)
        elif confidence<.995:
            mean=cv2.mean(tile,mask=valid)[:3]
            alpha=np.minimum(1.,(100.-weight)*1.02)[:,:,None]
            tile[:]=alpha*tile+(1.-alpha)*mean
        count+=1
        uv[ids[i],:,0]=(a+2+(u[i]-left[i])/du[i])/w
        uv[ids[i],:,1]=(b+2+(v[i]-top[i])/dv[i])/h
    np.save('cliff.npy',uv)
    print('quay',w,h,count,'faces',flush=True)
    source['counts']['quay']={'triangles':count,'observed':int(direct.sum())}
    output('quay',sharpen(pixel,.43),88)


def build(cache,nodes,p,group,kind,output,height,ground,tyn_id,draft=False):
    tex=Bake()
    meta={'counts':{},'tiles':[]}
    try:
        for name,bias in [('city',2.3),('core',1.55),('fine',.8),('districts',.8),('detail',0.),('closeup',0.)]:
            loc=nodes.get(name,[])
            if draft:
                loc=[n for n in loc if cache.db.execute('SELECT 1 FROM data WHERE id=?',
                      (f"nodes/{n['mesh']['geometry']['resource']}/textures/0",)).fetchone()]
            print(name,len(loc),flush=True)
            tex.add(cache.read,loc,bias)
        roofmaps(tex,meta,output,not draft)
        walls(tex,p,group,kind,meta,output,.43,height,tyn_id)
        escarpment(tex,ground,meta,output)
    finally:
        tex.close()
    Path('atlas.json').write_text(json.dumps(meta,indent=2))
    return meta
