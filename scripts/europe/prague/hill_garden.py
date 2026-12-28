"""On-site gravel, pavement and tub positions in the Garden on the Ramparts.

Pixels refer to a plan in the Hall frame, 5 cm per pixel, extending from
u = -52..-3 and d = 23..62. Do not distribute the full orthophoto. Use
the small material patches measured on this particular terrace.
"""
from hill_ipr import *
from hill_art import screen,photo
from ortho import mosaic

# The true 2023 DSM and the summer sheet show the same staggered palms.
# A24 shows the smaller terracotta containers upside down in May. Ignore
# the obscured corner pots. These are not inferred by continuing a grid.
palms=[[460,272],[677,227],[374,400],[592,358],[809,311],
       [515,490],[723,448],[647,576],[852,531],[555,710],[773,666]]
vases=[[343,301],[561,257],[779,215],[482,387],[698,341],
       [386,514],[614,475],[824,431],[530,604],[744,557],[664,687],[873,644]]
# Every centre and angle is a pair of endpoints on a visible wooden back.
seats=[[[851,193],[860,228]],[[861,253],[870,289]],[[874,322],[883,356]],
       [[316,409],[306,376]]]
bins=[[890,384]]
# The trunk projects to G65 x=120.4 near floor level. Centre estimated
# from that sight line and the crown of the tree on the 2023 surface.
stem=[716,-51]
# A24 points at the foot of the pots, not the ends of the leaves.
supports=[[0,321,979],[1,289,1028],[2,249,963],[3,204,1008],
          [4,148,1072],[5,130,987],[6,64,1045]]

def plan():
    source=FRONT/'east26.png'
    if not source.exists():
        im,ok=mosaic(BBOX['east'],.05,reduced=1)
        if np.mean(ok)<.999:raise RuntimeError('Missing Prah 7-1 orthophotos')
        cv2.imwrite(str(source),im,[16,3])
    im=cv2.imread(str(source))
    u,d=np.meshgrid(np.arange(1120)*.05-52,np.arange(1220)*.05+1)
    x,z=world('H0',u,d)
    sx,sz,*_=BBOX['east']
    pt=np.stack(((x-sx)/.05,(z-sz)/.05),-1).astype('f4')
    p=cv2.remap(im,pt,None,cv2.INTER_LINEAR)
    cv2.imwrite(str(FRONT/'whole26.jpg'),p,[1,99])
    survey,elevation=load('east')
    uv=xy('east',x,z)
    mesh=cv2.remap(survey,uv,None,cv2.INTER_LINEAR)
    y=cv2.remap(elevation,uv,None,cv2.INTER_LINEAR)
    mesh[y>62]=0
    cv2.imwrite(str(FRONT/'whole23.jpg'),mesh,[1,99])
    terrace=p[440:,:980]
    cv2.imwrite(str(FRONT/'garden-photo.jpg'),terrace,[1,99])
    return terrace,p,mesh,y,cv2.remap(survey,uv,None,cv2.INTER_LINEAR)

def crown(y,im):
    v,u=np.mgrid[0:y.shape[0],0:y.shape[1]]
    near=((u-691)/107)**2+((v-354)/114)**2<1
    valid=near&(y>63.)&(y<72.5)
    n,parts,stats,_=cv2.connectedComponentsWithStats(valid.astype('u1'),8)
    ok=parts==np.argmax(stats[1:,-1])+1
    cells=[]
    for i in range(249,470,13):
        for j in range(585+i//13%2*6,793,13):
            tile=np.s_[i-6:i+7,j-6:j+7]
            inside=ok[tile]
            if inside.sum()<88:continue
            height=np.median(y[tile][inside])
            rgb=np.median(im[tile][inside],0)[::-1]
            # Only mature foliage. Omit the cut through a neighbouring
            # bright wall where scan triangles bridge across the void.
            if rgb[1]<rgb[0] or rgb[1]>115:continue
            cells.append([j,i-440,round(height.item()*100),*np.int32(rgb).tolist()])
    assert len(cells)>=80
    return cells

def court(p,mesh):
    # Coverage limits of the field between the gallery and the gravel.
    # In this crop (0,0) is 8 m to the right, 20.4 m up the local plan.
    # Keep the diagonal flags, the change in direction and the triangle
    # of cut slabs, not a single strip repeated across the entire court.
    mask=np.zeros(p.shape[:2],'u1')
    cv2.fillPoly(mask,[np.int32([[267,513],[416,324],[566,293],[595,363],
                                [679,442],[742,491],[746,567],[271,651]])],255)
    s=np.s_[32:672,160:800]
    v,u=np.mgrid[32:672,160:800]
    # Visible square field on the 2023 surface. Successive correlation
    # maxima were (+15,+6), (+29,+13), (-8,+16) at 5 cm per sample.
    # Continue only the phase of this field in the obscured corner.
    x=(u-476)*.9085+(v-442)*.4179
    y=(v-442)*.9085-(u-476)*.4179
    x=abs(np.mod(x+32.03,128.12)-64.06)-32.03
    y=abs(np.mod(y+16.72,66.88)-33.44)-16.72
    sx=(476+x*.9085-y*.4179).astype('f4')
    sy=(446+x*.4179+y*.9085).astype('f4')
    field=cv2.remap(mesh,sx,sy,cv2.INTER_LINEAR).astype('f4')
    field=np.clip(field-field.mean((0,1)), -37,28)*.72+[182,192,197]
    im=p[s].astype('f4')
    # Preserve only relief which appears in the two different surveys.
    # Avoid shadow edges or dirt from other parts of the building.
    detail=im-cv2.GaussianBlur(im,(0,0),4)
    im+=np.clip(2.03*detail,-23,18)
    raw=mesh[36:676,160:800].astype('f4')
    high=raw-cv2.GaussianBlur(raw,(0,0),3.4)
    im+=np.clip(high,-25,25)*np.where(high*detail>0,.463,.081)
    weight=np.clip(cv2.distanceTransform(mask,cv2.DIST_L2,3)[s]/14,0,1)
    weight*=np.clip((p[s].mean(2)-128)/34,0,1)
    im=field+(im-field)*weight[:,:,None]
    return np.uint8(np.clip(im,51,238))

def local(q):
    return np.array(q)*.05+[-52,23]

def register():
    terrace,summer,mesh,heights,im=plan()
    leaves=crown(heights,im)
    print('crown',len(leaves),'plan cells')
    q=local(palms)
    u,d=q.T
    x,z=world('H0',u,d)
    # Estimate local ground from the 2023 neighbourhood and use the
    # actual walk surface at runtime. The individual flowerpots are
    # movable; this residual is not a building-camera control statistic.
    height=load('east')[1]
    base=np.array([np.percentile(height[int(v)-21:int(v)+22,int(w)-21:int(w)+22],12)
                   for w,v in xy('east',x,z)])
    estimated=screen(np.stack([x,base,z],-1))
    offsets=np.array([estimated[i]-[a,b]for i,a,b in supports])
    print('garden ground',base.round(2),'median abs difference',np.median(abs(offsets),0).round(2))
    print('A24 points',estimated[:7].round(2))
    # Four unoccupied patches. No projected people or pots in the
    # original top-down survey are carried into the ground shader.
    gravel=terrace[181:229,527:619]
    stone=terrace[6:129,331:536]
    grass=terrace[217:260,899:941]
    # The garden surface at the near end is sharp enough in A24 to
    # retain the loose grit. At this lens angle 50x22 px cover 2.49 m
    # in both directions on the inclined terrace.
    grit=photo('hA24')[1049:1071,190:240]
    rgb=np.zeros((1024,640,3),'u1')
    for i,patch in enumerate([gravel,stone,grass,grit]):
        target=rgb[i*96:i*96+96]
        target[:]=cv2.resize(patch,(640,96),interpolation=cv2.INTER_CUBIC)
    rgb[384:]=court(summer,mesh)
    # A single contact map in the unused alpha channel. The court
    # extends north of the gravel. No projected visitors in this mask.
    v,u=np.mgrid[0:1024,0:640]
    x=(u+.5)*980/640
    z=(v+.5)*1140/1024-360
    alpha=np.ones_like(x)
    def occlude(cx,cz,r,strength):
        dist=(x-cx)**2+(z-cz)**2
        alpha[:]*=1-strength*np.exp(-dist/(2*r*r))
    for cx,cz in palms+vases+bins:
        occlude(cx,cz,4.25,.674)
        occlude(cx,cz,9.62,.156)
    occlude(*stem,5.75,.623)
    occlude(*stem,33.,.158)
    occlude(689,-84,64,.265)
    a,R,w=axes('H0')
    for offset,distance in [[.14,.161],[2.24,1.106],[4.255,.16]]:
        cx,cz=(R@(np.array(world('S6',offset,distance))-a)-[-52,23])*20
        occlude(cx,cz,11,.143)
    for a,c in seats:
        v=np.subtract(c,a)
        n=np.linalg.norm(v)
        d=np.array([-v[1],v[0]])/n
        for u in np.linspace(.02,.98,9):
            occlude(*(a+v*u+d*4.35),5.12,.085)
        for u in [3.78/n,1-3.78/n]:
            for side in [.54,8.68]:
                occlude(*(a+v*u+d*side),2.71,.376)
    rgba=np.dstack((rgb,np.uint8(np.clip(255*alpha+.5,1,255))))
    cv2.imwrite(str(OUT/'gravel.webp'),rgba,[cv2.IMWRITE_WEBP_QUALITY,98])
    def coords(pts):return local(pts).round(3).tolist()
    doc=dict(palms=coords(palms),vases=coords(vases),seats=coords(seats),bins=coords(bins),
             stem=coords(stem),leaves=leaves)
    (OUT/'garden.json').write_text(json.dumps(doc,separators=(',',':'))+'\n')

if __name__=='__main__':register()
