"""Šternberský palác, Malostranské náměstí č.p. 7. Run from Prague cache.

KR 100025194666 fixes the width and depth of the inner plane. The
external arch and the panel heights are photo estimates. The knocker
and heraldic stone use photo outlines, not lidar scans of their backs.
"""
import json
from math import atan2,pi
import numpy as np
from scipy.optimize import least_squares
from letenska import HERE,WEB,load,palace,photo,project,stern,cv2
yaw=pi/2+atan2(1.45,19.3)
def anchors(v):
    x,Y,h,r,arch,foot,d=v[:7]
    def sym(a,y,z,left,right):
        return [(palace(3.54+sign*a,11.38+y,z),q)for sign,q in zip([-1,1],[left,right])]
    return (sym(x,Y,d,(77,86),(499,84))+
        sym(x+.024,h,d,(70,316),(508,314))+
        sym(x+.024,h-.208,d,(71,349),(507,347))+
        sym(x,foot,d,(73,574),(512,572))+
        sym(x+.014,-.04,d,(66,652),(518,655))+
        sym(r,h,d,(142,316),(436,314))+
        sym(.895,h-.202,-5.738,(149,350),(431,348))+
        sym(.895,.37,-5.738,(144,571),(440,569))+
        sym(.733,0.,-5.738,(172,632),(415,628))+
        [(palace(3.54,11.38+arch,-5.784),(289,193)),(palace(3.54,11.38+arch+.089,d),(289,177)),
         (palace(3.54,11.38+Y+.033,d+.016),(288,80)),(palace(3.54,11.38+h-.186,-5.771),(289,346)),
         (palace(3.54,11.38+.014,-5.776),(292,627))])
def door(verbose=False):
    prior=np.array([1.239,3.308,1.93,.861,2.718,.408,-5.326,3.56,13.02,-1.31,yaw,.05,0.,758.,380.])
    sigma=[.055,.103,.066,.034,.082,.051,.026,.212,.19,.7,.057,.043,.011,100.,31.]
    def pose(v):
        u,y,d=v[7:10]
        return np.r_[palace(u,y,d),v[10:]]
    def residual(v):
        q,uv=zip(*anchors(v))
        return project(pose(v),(576,768),q)-uv
    def err(v):
        return np.r_[residual(v).ravel(),(v-prior)/sigma*2.37]
    v=least_squares(err,prior,loss='soft_l1',f_scale=3.2,x_scale='jac').x
    d=residual(v)
    c=pose(v)
    if verbose:
        print('portal',v.round(4),'rms',np.sqrt(np.mean(np.sum(d*d,1))).round(3),d.round().astype(int).T)
        for k,f in stern().items():
            p,q,_=f
            print(k,project(p,q,[a for a,obs in anchors(v)])[np.int32([0,1,2,3,12,13,18])].round().astype(int).tolist())
    c[6:]*=5/3
    return (c,(960,1280),np.linalg.norm(d,axis=1)*5/3),v[:7]

# In the original 2008 detail plates. Keep the openwork between the
# leaves and the cast plate visible instead of retaining the timber.
from shapely import (Polygon, box, points, union_all, constrained_delaunay_triangles,
                     get_coordinates, get_parts, distance)
from vitus_west_match import rotation
import zlib
crest=[(202,224),(207,182),(218,155),(238,134),(266,122),(275,98),(303,87),(337,93),
 (382,72),(408,71),(429,54),(438,52),(442,38),(462,34),(482,37),(491,51),(526,52),(560,78),
 (597,81),(629,72),(649,78),(665,104),(692,108),(724,132),(741,167),(748,218),(741,244),
 (718,297),(698,325),(678,342),(696,347),(716,363),(720,386),(706,406),(662,422),(634,434),
 (614,447),(621,473),(612,497),(588,515),(552,521),(539,540),(511,541),(495,554),(469,554),
 (452,550),(436,547),(417,520),(384,524),(368,515),(355,493),(353,465),(360,447),(338,443),
 (313,441),(294,425),(290,412),(258,413),(246,391),(251,368),(281,350),(254,324),(219,288)]
shield=[(372,174),(428,173),(469,165),(530,172),(560,169),(564,209),(560,246),(563,287),
        (578,301),(559,333),(547,367),(525,387),(480,398),(445,388),(416,367),
        (400,336),(383,317),(377,299),(391,278),(387,252),(376,221)]
knocker=[(342,80),(385,68),(424,94),(440,119),(484,114),(481,78),(493,62),(533,53),(542,68),
 (520,119),(518,165),(541,172),(553,201),(575,207),(602,205),(686,236),(720,244),(744,293),
 (747,349),(759,375),(733,432),(775,450),(807,477),(833,547),(832,565),(822,567),(825,616),
 (846,633),(839,672),(819,695),(813,714),(738,816),(726,823),(742,852),(742,877),(759,890),
 (753,939),(739,957),(695,971),(723,978),(694,983),(638,976),(598,980),(587,999),(537,1006),
 (509,1013),(492,993),(465,990),(393,1007),(343,1000),(355,983),(324,950),(317,922),
 (282,926),(235,909),(210,880),(209,847),(212,806),(226,766),(238,749),(228,718),(200,708),
 (171,722),(144,715),(129,686),(124,655),(139,631),(127,592),(119,562),(130,523),(172,466),
 (165,453),(176,440),(213,422),(199,390),(196,347),(210,328),(208,287),(232,236),
 (284,217),(345,202),(382,195),(418,209),(413,177),(390,122)]
def poly(s):
    return Polygon(np.fromstring(s,sep=' ').reshape(-1,2))
holes=[
 '421 235 443 242 438 267 416 245','531 246 559 252 536 273',
 '296 288 321 278 309 255 369 260 391 304 385 312 324 309 298 297',
 '253 309 281 308 268 351 271 382 285 412 259 414 246 373',
 '308 356 328 349 363 354 330 376 311 376',
 '592 260 654 269 646 289 667 293 639 321 587 325 567 305',
 '672 318 700 315 712 331 700 357 711 392 696 430 680 376',
 '278 446 316 441 290 469','199 507 229 463 252 480 219 521 194 520',
 '165 581 189 564 201 572 197 617 166 616','190 643 211 642 205 664',
 '280 548 293 533 322 557 315 616 303 645 284 640 271 588 285 577',
 '368 682 393 636 402 614 426 628 408 686 421 711 375 697',
 '382 421 403 413 425 427 414 450 384 441',
 '723 482 757 530 706 532 700 504','763 575 777 586 776 612 740 604 714 577',
 '707 645 758 667 690 682','646 567 651 675 620 673 633 637 609 579',
 '577 603 594 606 599 632 582 643','685 726 739 717 692 752',
 '300 748 350 753 331 766','253 797 283 813 264 826 242 821',
 '280 844 317 854 314 883 272 880','650 921 697 897 721 915 697 940 670 938']
base=WEB/'prague/mala'

# Left/right walls of the reveal follow KR, interior detailing is inferred.
# q maps from world-local metres to the exact cropped photo coordinates.
def uvMatrix(p,ref,size,xy):
    R=rotation(p)
    V=np.array(palace(1,0,0))-palace(0,0,0)
    G=R@np.array([V,[0,1,0],np.cross(V,[0,1,0]),np.array(palace(0,0,0))-p[:3]]).T
    H=np.array([[p[6],0,ref[0]/2],[0,p[6],p[7]],[0,0,1.]])@G
    return np.round(np.array([[size[0]/ref[0],0,xy[0]],[0,size[1]/ref[1],xy[1]],[0,0,1.]])@H,10).tolist()

def mesh(shape,x0,y0,size,z0,h,proj,layer,features=()):
    # Subdivide in source space to keep all rings closed at relief breaks.
    bounds=np.array(shape.bounds);u,v,w,t=bounds
    d=np.arange(u,w+size,size);e=np.arange(v,t+size,size)
    cells=box(d[None,:-1],e[:-1,None],d[None,1:],e[1:,None])
    pieces=get_parts(shape.intersection(cells.ravel()))
    tv=get_parts(constrained_delaunay_triangles(pieces))
    face=get_coordinates(tv).reshape(-1,4,2)[:,:3,:]
    assert len(face)>0
    # Use the same split boundary for the outer wall. Interior edges cancel.
    f=face.reshape(-1,2)
    pts,idx=np.unique(f,axis=0,return_inverse=True)
    ix=idx.reshape(-1,3)
    edge=np.concatenate([ix[:,[0,1]],ix[:,[1,2]],ix[:,[2,0]]])
    _,keep,count=np.unique(np.sort(edge,axis=1),axis=0,return_index=True,return_counts=True)
    edge=edge[keep[count==1]]
    s=distance(points(pts),shape.boundary)
    z=z0+h*(.23+.67*np.tanh(s/size))
    for a,b,wx,wy,r in features:
        z+=r*np.exp(-((pts[:,0]-a)/wx)**2-((pts[:,1]-b)/wy)**2)
    q=np.c_[np.array(proj(pts,z)).T,pts+[x0,y0]]
    n=len(q)
    q=np.r_[q,np.c_[np.array(proj(pts,np.full(len(z),layer))).T,pts+[x0,y0]]]
    a,b=edge.T
    ids=np.r_[ix,np.c_[a,b,a+n],np.c_[a+n,b,b+n]]
    print('relief',len(q),len(ids),np.min(z).round(3),np.max(z).round(3))
    return q[ids].reshape(-1,5)

def badge(q,z):
    # The 2008 arms are photographed from just across the tracks.
    tilt=(16.357-11.198)/(10.48-.229)
    off=(320-q[:,1])/4158.
    k=(10.48-z)/(1-off*tilt)
    return 3.342+(q[:,0]-480)*k*np.sqrt(1+tilt**2)/4158,11.198+(tilt+off)*k,z
def latch(q,z):
    k=(-5.006-z)/.654
    return 3.998+(q[:,0]-480)*(.654/2653)*k,12.271+(.654/2653*(540-q[:,1]))*k,z

def detail_camera(eye,target,wh,fl):
    # Front-on macro details have no independent scale or external ties.
    d=np.array(target)-eye
    p=np.r_[eye,np.arctan2(-d[2],-d[0]),np.arctan2(d[1],np.linalg.norm(d[::2])),0.,fl,.5*wh[1]]
    return (p,wh,np.zeros(1))
def detail():
    c,v=door(True)
    tex=np.zeros((1800,2048,3),'u1')
    for i,w,h,x,y in [(2,1080,1440,2,2),(3,960,640,1086,4),(4,960,1080,1086,648)]:
        q=load(f'stern{i}')
        tex[y-2:y+h+2,x-2:x+w+2]=cv2.copyMakeBorder(cv2.resize(q,(w,h),interpolation=cv2.INTER_AREA),2,2,2,2,cv2.BORDER_REPLICATE)
    cv2.imwrite(str(base/'stern-portal.webp'),tex,[cv2.IMWRITE_WEBP_QUALITY,94])
    datum={'portal':v.round(5).tolist(),'uv':uvMatrix(*c[:2],(1080,1440),(2,2))}
    (base/'stern-portal.json').write_text(json.dumps(datum,indent=2)+'\n')
    rear=Polygon(crest)
    iron=Polygon(knocker)
    assert rear.is_valid and iron.is_valid and all(poly(s).is_valid for s in holes)
    iron=iron.difference(union_all([poly(s) for s in holes]))
    eagles=mesh(rear,1086,4,24,.195,.096,badge,.061,[
        (349,254,72,176,.046),(610,250,72,205,.049),(465,96,122,87,.043),
        (396,492,60,52,.033),(566,490,43,51,.031)])
    field=mesh(Polygon(shield),1086,4,22,.32,.067,badge,.208)
    knop=mesh(iron,1086,648,31,-5.696,.043,latch,-5.73,[
        (471,165,94,127,.021),(510,359,163,132,.028),(504,885,126,107,.03),
        (252,520,99,195,.023),(705,483,121,202,.029)])
    # Eight physical points. Each arm has a different edge in the photograph.
    tips=np.array([[470,202],[487,249],[527,226],[504,269],[550,279],[500,284],
                   [530,334],[488,310],[478,355],[464,303],[426,334],[444,290],
                   [405,280],[446,269],[418,228],[457,249],[472,277]])
    z=np.r_[[.412,.378]*8,.473]
    pts=np.c_[np.array(badge(tips,z)).T,tips+[1086,4]]
    star=pts[np.array([[16,i,(i+1)%16]for i in range(16)])].reshape(-1,5)
    allp=np.r_[eagles,field,star,knop].astype('<f4')
    assert np.isfinite(allp).all()
    print('portal triangles',len(allp)//3,'piercings',len(iron.interiors))
    (base/'stern-portal.bin').write_bytes(zlib.compress(allp.tobytes(),9))
    k=detail_camera(palace(3.342,11.198,10.48),palace(3.342,16.357,.229),(960,640),4158)
    h=detail_camera(palace(3.998,12.271,-5.006),palace(3.998,12.271,-5.66),(960,1080),2653)
    poses=[]
    for name,pose,title,note in [
        ('stern2',c,'拱廊下的双扇木门','看半圆窗扇、拱心石和右侧铜环。门洞由测绘定位，石框和木门取材于同一张照片。'),
        ('stern3',k,'施滕贝格宫 · 八角星','沿石刻两侧的涡卷向中心看，星芒向外折起，门牌在拱门两侧。'),
        ('stern4',h,'施滕贝格宫 · 镂空门环','看叶纹之间透出的木纹和下方的人脸。沿用实拍的金属亮部，斜看时高光不会随视线移动。')]:
        r=photo(name,pose,title,note)
        if name!='stern2':
            r['stat']='2008 年局部特写。以同一照片勾勒轮廓，按'+('外墙远景推算宽度，石刻的背面和厚度为估计。' if name=='stern3' else '整扇门上的位置和比例估算大小，孔隙和起伏未经实物测量。')
            r.pop('n');r.pop('rms');r.pop('peak')
        else:
            r['stat']='2014 年实拍，宽 960 像素，23 处标记拟合均方根偏差约 '+str(r['rms'])+' 像素。门板和石框也在这张照片上定位。'
        if name=='stern3':
            r['fly']['target']=palace(3.333,16.31,.2)
            r['fly']['fov']=12.
        if name!='stern3':
            r['walk']=True
            if name=='stern4':
                r['fly']={'eye':palace(3.962,12.91,-3.861),'target':palace(3.998,12.262,-5.668),'up':[0,1,0],'fov':17.5}
        poses.append(r)
    (HERE/'stern_portal_views.json').write_text(json.dumps(poses,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':detail()
