"""Stereoscopic inserts for V20. Outline coordinates in the two
rectified proofs of the outside, 100 px/m at D=.17 m. An outline
closes a body behind the visible silhouette when the oblique exposure
does not resolve an edge. Last two numbers bound front depth in metres.
See CREDITS for the original paired photographs and licence.
"""
from viscontiExterior import *
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification
from struct import pack
parts=[]
def outline(name,coords,a,b,frame=56,thick=.195,level=1,holes=()):
    build=lambda x:np.asarray(x,dtype='f').reshape(-1,2)
    parts.append((name,build(coords),a,b,frame,thick,level,list(map(build,holes))))

# The Annunciation group beneath the two side arches. The lectern,
# side columns and rail are intentionally separated from the mantle.
outline('standing',[176,1275,183,1263,188,1197,186,1191,187,1151,
    194,1126,200,1114,208,1109,215,1110,222,1117,217,1131,216,1145,225,1158,
    238,1159,243,1169,236,1179,235,1200,234,1230,233,1263,222,1270,
    210,1275,199,1277,192,1276,187,1281],.121,.416)
outline('desk',[241,1177,245,1168,274,1141,279,1148,281,1155,
    280,1181,273,1192,274,1212,277,1221,279,1227,267,1232,
    264,1212,262,1197,264,1193,260,1178,251,1184],.077,.211)
outline('reading-post',[149,1210,175,1211,178,1218,174,1225,
    173,1288,149,1285,151,1224,148,1217],.116,.406)
outline('pierlets',[245,1287,249,1228,245,1223,246,1213,251,1210,258,1210,
    263,1221,262,1225,259,1231,260,1286],.093,.359)
outline('pierlet',[267,1288,267,1231,264,1225,265,1216,272,1211,279,1213,282,1223,
    280,1233,281,1286],.104,.36)
outline('mantle',[989,1287,994,1248,1002,1214,993,1206,991,1202,996,1199,1001,1201,
    1018,1189,1022,1180,1028,1165,1020,1152,1025,1145,1034,1143,1041,1149,1044,1160,
    1053,1169,1063,1187,1057,1206,1061,1221,1066,1254,1082,1261,1087,1275,
    1064,1285,1040,1287,1021,1282],.103,.313)
outline('wing',[1040,1159,1056,1158,1066,1141,1068,1129,1073,1124,1084,1125,1092,1133,
    1095,1148,1095,1172,1093,1188,1094,1198,1087,1193,1084,1199,1077,1195,
    1070,1196,1063,1190,1052,1183],.079,.178,thick=.098)
outline('ribbon',[988,1285,993,1279,1001,1244,999,1215,997,1204,1003,1198,
    1014,1198,1017,1213,1025,1228,1025,1252,1023,1270,1029,1282,1016,1287],
    .201,.325,thick=.057)
for i,c in enumerate([224,1028]):
    outline('shelf'+str(i),[c-76,1281,c-54,1282,c-32,1275,c-14,1278,c-6,1266,c+11,1268,
       c+25,1275,c+36,1274,c+53,1282,c+72,1276,c+78,1292,c+40,1299,c+13,1304,
       c-38,1304,c-65,1298,c-75,1292],.167,.374,thick=.241)
for i,c in enumerate([389,868]):
    outline('mitre'+str(i),[c-49,1299,c-44,1273,c-35,1252,c-27,1238,c-11,1229,c-7,1223,c-11,1210,
        c-10,1197,c-2,1190,c+5,1196,c+11,1208,c+9,1218,c+9,1229,c+25,1232,c+39,1247,
        c+48,1274,c+52,1295,c+27,1302,c-5,1309,c-27,1306],.113,.289,thick=.159)
for i,(c,y,w,h) in enumerate([(190,1354,19,21),(264,1351,18,23),(344,1351,19,24),(419,1350,21,24),
    (547,1338,22,28),(706,1338,22,28),(829,1350,20,23),(901,1350,20,23),(987,1350,16,22),(1061,1347,16,22)]):
    outline('arms'+str(i),[(c+u*w,y+v*h)for u,v in [(-1,-.91),(-.31,-.9),(0,-1),(.62,-.97),(1,-.91),(.91,.12),(.72,.51),(0,1),(-.6,.66),(-.87,.22)]],.063,.154,thick=.094)
# The three medallions above the fourfoil. The upper one lies far
# in front of the twinned scrolls in the centre.
outline('centre',[582,454,586,439,595,425,602,429,611,422,616,408,622,399,629,398,
    636,406,641,417,644,410,650,411,648,381,658,391,662,410,665,426,658,446,
    645,453,629,456,607,459,591,455],.127,.312)
outline('eagle',[597,576,597,557,600,533,608,521,616,517,610,499,619,490,628,494,
    631,507,628,519,643,530,650,548,652,575,642,581,629,588,613,575],.061,.169,thick=.125)
# Figures set into the returns and archivolt. Use separate outlines for
# each side, even at the bottom where the niches are partly in shadow.
outline('angel-L',[369,450,364,428,369,410,378,423,393,420,434,408,
   445,401,433,387,431,376,436,369,451,365,454,372,462,378,
   468,378,481,364,486,355,493,354,496,369,486,388,478,403,472,417,475,427,
   464,428,455,422,447,428,424,451,390,467,379,460],.348,.872,thick=.349)
outline('angel-R',[747,404,745,390,751,374,762,361,777,359,782,367,793,363,809,371,
   814,382,802,390,803,398,827,397,841,405,855,425,847,437,836,459,
   820,449,813,461,798,454,787,442,774,441,759,425,755,407],.348,.872,thick=.352)
outline('arch-seat-L',[355,471,359,455,369,445,380,447,389,464,402,474,404,490,398,504,
  381,506,370,491,368,482,353,482],.272,.737,thick=.427)
outline('arch-seat-R',[816,437,839,433,845,428,859,439,879,427,895,432,894,443,885,453,
   882,476,875,502,856,501,847,492,843,469],.21,.698,thick=.405)
outline('vault-cap',[560,300,579,292,603,283,617,264,629,265,
   642,277,663,276,679,294,674,308,665,311,671,335,663,345,644,332,617,322,
   582,344,572,343,570,335,576,320,564,316],.272,.773,thick=.325)
outline('return-L',[81,1198,92,1170,85,1134,84,1062,89,1047,102,1038,99,1029,107,1016,
   118,1015,124,1022,120,1036,120,1043,130,1047,129,1058,124,1076,135,1110,129,1146,
   139,1180,136,1212,121,1209,103,1196],.392,.798,thick=.31)
outline('return-R',[1114,1203,1116,1161,1113,1148,1111,1128,1116,1098,1112,1092,1118,1084,
   1118,1069,1126,1054,1118,1038,1123,1032,1137,1028,1145,1044,1142,1051,
   1153,1064,1158,1087,1164,1115,1166,1177,1166,1198,1148,1196],.386,.843,thick=.319)
outline('side-cap-L',[86,1191,106,1196,130,1195,143,1209,146,1227,140,1239,135,1265,
   140,1281,112,1317,100,1334,92,1330],.306,.762,thick=.417)
outline('side-cap-R',[1113,1207,1142,1197,1169,1202,1167,1329,1140,1345,1114,1348,
   1111,1325,1113,1281,1108,1248],.279,.775,thick=.41)
outline('knight-L',[91,522,87,473,85,450,78,403,84,380,96,368,94,351,103,339,117,340,
   124,350,121,363,125,372,135,387,139,383,148,389,149,398,136,402,128,426,
   137,453,136,516,139,524,135,533,113,529],.464,.887,48,.347)
outline('knight-R',[1102,516,1105,475,1098,468,1100,442,1109,418,1110,401,1122,382,1120,370,
   1127,354,1145,351,1152,357,1149,375,1159,391,1163,410,1156,470,
   1152,503,1154,521,1131,519,1116,528,1105,525],.427,.868,48,.347)
outline('bishop-L',[87,1246,89,1167,78,1150,87,1125,104,1102,117,1096,111,1057,123,1063,
   136,1057,137,1078,130,1091,138,1102,146,1130,158,1134,164,1144,159,1151,145,1149,
   142,1165,144,1208,138,1249,110,1256],.278,.77,48,.352)
outline('bishop-R',[1094,1258,1094,1191,1092,1154,1096,1110,1109,1100,1104,1089,1097,1083,
   1101,1065,1106,1063,1122,1079,1123,1090,1147,1102,1158,1125,1159,1143,1146,1162,
   1149,1194,1148,1231,1150,1252,1134,1260],.27,.751,48,.358)
for sign in [1,-1]:
    def side(name,points,a,b):
        outline(name+str(sign),[(x if sign==1 else 1243-x,y)for x,y in points],a,b,48,.37)
    side('gothic',[(91,534),(112,518),(139,531),(141,546),(129,566),(132,653),(118,662),
        (114,648),(103,659),(87,653),(81,662),(81,545)],.243,.724)
    side('jewel',[(82,903),(118,916),(137,930),(139,1042),(109,1029),(90,1027),(80,1032)],.254,.794)
    side('foot',[(85,1254),(112,1245),(148,1253),(148,1269),(137,1283),(132,1315),(121,1338),(97,1337),(88,1324)],.202,.737)
@lru_cache(None)
def source(i):
    p=priors()[i]
    X,Y=np.meshgrid((np.arange(1250,dtype='f')-625)/100.,bottom+(26.8 if i==56 else 14.)-np.arange(1480,dtype='f')/100)
    a=take(p,image(i),X,Y,.17)
    cv.imwrite(str(qa/f'stat{i}.jpg'),a,[1,98])
    return a
@lru_cache(None)
def cloud(i):
    x,y,z=np.concatenate([points(k) for k in ([56,48,46]if i==56 else[48,46])],1)
    u,v,h=priors()[i][:3]-[0,bottom,0]
    k=(h-.17)/(h-z)
    X=u+(x-u)*k
    Y=v+(y-v)*k
    xy=np.array([X*100+625,(26.8 if i==56 else 14.)*100-Y*100]).T
    return cKDTree(xy),xy,z
def regions(no):
    name,path,a,b,i,T,level,holes=parts[no]
    mn=np.floor(path.min(0)).astype(int)-6
    mx=np.ceil(path.max(0)).astype(int)+7
    mask=np.zeros(tuple((mx-mn)[::-1]),np.uint8)
    cv.fillPoly(mask,[np.int32(np.round(path-mn))],1)
    for q in holes:cv.fillPoly(mask,[np.int32(np.round(q-mn))],0)
    accel,xy,d=cloud(i)
    ids=np.array(accel.query_ball_point((mn+mx)*.5,.501*np.linalg.norm(mx-mn)),int)
    ix,iy=np.int32(np.round(xy[ids]-mn)).T
    ok=(ix>=0)&(ix<mask.shape[1])&(iy>=0)&(iy<mask.shape[0])
    ids,ix,iy=ids[ok],ix[ok],iy[ok]
    ok=mask[iy,ix]>0
    return mn,mask,ix[ok],iy[ok],d[ids[ok]]
def ranges():
    for i,q in enumerate(parts):
        a,b=q[2:4]
        mn,mask,x,y,z=regions(i)
        if len(z)<7:continue
        Q=np.percentile(z,[15,50,73,92]).round(3)
        print(i,q[0],len(x),round(np.mean((z>=a)&(z<=b)),2),' '.join(map(str,Q)))

def shell(no,display=False):
    name,path,a,b,i,T,level,holes=parts[no]
    mn,mask,x,y,z=regions(no)
    image=source(i)
    luminance=cv.cvtColor(image[mn[1]:mn[1]+mask.shape[0],mn[0]:mn[0]+mask.shape[1]],cv.COLOR_BGR2GRAY)/255.
    dist=distance_transform_edt(mask)-distance_transform_edt(1-mask)
    radius=np.percentile(dist[mask>0],91.)
    # Estimate the exposed face from valid stereo. Treat median absolute
    # deviations in depth as more significant on thin relief plates.
    m=(z>=a)&(z<=b)
    x,y,z=x[m],y[m],z[m]
    base=(a+b)/2
    span=b-a
    # Side jambs in silhouette can have no return in the second image.
    # For these the prior comes from the visible side at the same level.
    def splat(w,values,s):
        weights=np.zeros_like(dist)
        hits=np.zeros_like(dist)
        np.add.at(weights,(y,x),w)
        np.add.at(hits,(y,x),w*values)
        return gaussian_filter(hits,s)/(gaussian_filter(weights,s)+1e-7),gaussian_filter(weights,s)
    smooth,density=splat(np.ones(len(z)),z,3.9)
    spread=np.clip(.144*span,.021,.078)
    confidence=np.exp(-.5*((z-smooth[y,x])/spread)**2)
    kernel=np.clip(1.45+.47*radius**.5,1.2,3.65)
    mean,density=splat(confidence,z,kernel)
    blend=np.clip(density/.213,0,1)
    bulge=np.sqrt(np.minimum(1.,np.maximum(0.,dist/radius)))
    # Round the undercuts towards the sides. Small folds are sharpened
    # by the grey detail only where supported by the photographed body.
    volume=min(T,.8*span)
    height=base+volume*(.32*bulge-.151)
    h0=height*(1.-blend)+mean*blend
    h1=(.36*height+.64*base)*(1.-blend)+mean*blend
    top=(gaussian_filter(h0,1.25)*.73+.27*gaussian_filter(h1,4.17))
    lift=.015*(gaussian_filter(luminance,.79)-gaussian_filter(luminance,3.6))
    top+=lift*bulge+volume*.215*(bulge-.548)
    rounded=T*(.29+.69*bulge)
    back=gaussian_filter(top,5.)-rounded
    if name.startswith('arms'):back=np.minimum(back,.003)
    if name.startswith('mitre') or name.startswith('shelf'):back=np.minimum(back,.005)
    # Cover the narrow supporting posts, not just an isolated patch.
    front=np.maximum(top,.024)
    back=np.maximum(-.008,np.minimum(back,front-.029))
    low=np.floor(back.min()*100.-3.)
    high=front.max()*100+3.71
    levels=np.arange(low,high,dtype='f')
    volume=np.maximum(-dist[:,:,None],np.maximum((back*100)[:,:,None]-levels,levels-(front*100)[:,:,None]))
    F=gaussian_filter(volume.astype('f'),[.858,.858,.893])
    V,I,N,S=marching_cubes(F,level=0.,allow_degenerate=False)
    x,y,d=V[:,1]+mn[0],V[:,0]+mn[1],(V[:,2]+low)*.01
    c=priors()[i][:3]-[0,bottom,0]
    ratio=(c[2]-d)/(c[2]-.17)
    P=np.stack([c[0]+(x*.01-6.25-c[0])*ratio,c[1]+((26.8 if i==56 else 14.)-y*.01-c[1])*ratio,d],1)
    # Reduce away from the silhouette. Retain slender shields even at
    # the lowest detail. Compact millimetre units for the browser.
    if display:
        print(name,len(V),len(z),mask.sum(),round(blend[mask>0].mean(),3),P.min(0).round(3),P.max(0).round(3))
    return P,I,float(mask.sum()),float(np.mean(blend[mask>0]))
# Retain fillets visible between the larger swept mouldings. Use the
# photograph to delimit their width in the plane. The sampled section
# is shallow. It must leave the gaps open to oblique viewpoints.
def fillets(upper=True,proof=False):
    p=priors()[56 if upper else 48]
    dim=99 if upper else 86
    y0,y1=(11.946,23.182) if upper else (4.85,9.842)
    w=9.694
    x,y=np.meshgrid((np.arange(round(dim*w),dtype='f')+.5)/dim-w/2,y1-(np.arange(round((y1-y0)*dim),dtype='f')+.5)/dim)
    D=.17
    a=take(p,image(56 if upper else 48),x,y+bottom,D)
    l=cv.cvtColor(a,cv.COLOR_BGR2GRAY)
    if upper:
        r=np.hypot(x+.035,y-18.26)
        v=np.maximum(0.,y-16.448)
        d=4.839
        h=22.972-16.448
        R=(d*d+h*h)/(2*d)
        cap=d-R+np.sqrt(np.maximum(0.,R*R-v*v))
        inside=(np.abs(x)<cap-.089)&(r>1.431)
        mask=inside&(l>np.where(r<3.98,70,78))&(a[:,:,2]+np.float32(3)>a[:,:,0])
        # Front of the large medallions and their bases are separate
        # volumes. Keep all other arrises down to .015 m on the proof.
        guard=np.zeros_like(l)
        for name,path,_,__,i,*more in parts:
            if i!=56 or name.startswith('arms'):continue
            q=((path[:,0]*.01-6.25+w/2)*dim,(y1-26.8+path[:,1]*.01)*dim)
            cv.fillPoly(guard,[np.int32(np.round(np.stack(q,1)))],255)
        mask&=cv.erode(guard,np.ones((4,4),'u1'))<1
    else:
        B=take(priors()[46],image(46),x,y+bottom,D)
        L=cv.cvtColor(B,cv.COLOR_BGR2GRAY)
        # Only the four fleurons and cusped openings break the grid.
        u=np.minimum(np.abs(np.abs(x)-3.998),np.abs(np.abs(x)-2.4))
        inside=(np.abs(x)<4.72)&(np.abs(x)>1.696)&(u<np.interp(y,[4.852,6.335,7.05,8.15,8.51,9.54,9.799],[.769,.766,.647,.456,.419,.419,.038]))
        mask=inside&((l>41)|((L>98)&(l>24)))
    mask=cv.morphologyEx(np.uint8(mask),cv.MORPH_CLOSE,cv.getStructuringElement(cv.MORPH_CROSS,(3,3)))
    count,label,stats,centres=cv.connectedComponentsWithStats(mask,8)
    ok=stats[:,cv.CC_STAT_AREA]>(10 if upper else 8)
    ok[0]=False
    mask=np.uint8(ok[label])
    mask[[0,-1],:]=0;mask[:,[0,-1]]=0
    if proof:
        b=a.copy()
        b[mask>0]=b[mask>0]//2+np.array([0,32,121])
        cv.imwrite(str(qa/f'fillets{int(upper)}.jpg'),b,[1,97])
    dist=distance_transform_edt(mask)
    radius=gaussian_filter(dist,.62)
    # Depressed sections are set back from the primary rolls, with
    # broad hollow centres where the secondary leaves spring from them.
    top=.037+np.clip((radius+.74)/dim,0,.047)*.714
    if not upper:top=.058+np.minimum(.057,radius/dim)*1.54
    dx=1./dim
    V=np.maximum((1.-mask.astype('f'))*1.08-.77,np.zeros_like(l,dtype='f')-.76)
    idx=np.arange(-1,round(top.max()*dim)+3)
    Z=idx[None,None,:]/dim
    field=np.maximum(V[:,:,None],np.maximum((.002-Z)*dim,(Z-top[:,:,None])*dim))
    field=gaussian_filter(field.astype('f'),[.495,.495,.659])
    pts,F,_,_=marching_cubes(field,level=0,allow_degenerate=False)
    X=(pts[:,1]+.5)/dim-w/2
    Y=y1-(pts[:,0]+.5)/dim
    z=(pts[:,2]-1)/dim
    c=p[:3]-[0,bottom,0]
    t=(c[2]-z)/(c[2]-D)
    P=np.stack((c[0]+(X-c[0])*t,c[1]+(Y-c[1])*t,z),1)
    print('fillet',int(upper),mask.sum(),len(P),len(F))
    return P,F
def compact(P,I,n):
    if len(I)>n:
        V,F=fast_simplification.simplify(np.array(P,'d'),np.int32(I),target_count=n,agg=6.)
    else:V,F=P,I
    def volume(V,F):
        a,b,c=V[F].transpose(1,0,2)
        return (a*np.cross(b,c)).sum()
    if volume(V,F)<0:F=F[:,::-1]
    assert np.isfinite(V).all() and F.max()<len(V) and F.min()>=0
    return V,F
def export(cache=False):
    import base64
    groups=[[],[],[]]
    offsets=[]
    for j,r in enumerate(parts):
        P,I,size,amount=shell(j)
        n=int(220+size*.211)
        offsets.append([r[0],int(r[4]),len(P),round(amount,3)])
        for k,f in enumerate([.066,.235,1.]):
            V,F=compact(P,I,max(46,int(n*f)))
            groups[k].append((V,F))
    data=[]
    high=len([p for p in parts if p[4]==56])
    assert all((i<high)==(v[4]==56) for i,v in enumerate(parts))
    def edge(flag,limit):
        path=qa/f'decimate{int(flag)}.npz'
        if cache and path.exists():
            with np.load(path) as f:return f['V'],f['F']
        P,I=fillets(flag,True)
        V,F=compact(P,I,limit)
        np.savez(path,V=V,F=F)
        return V,F
    crest=edge(True,44400)
    foot=edge(False,18600)
    for k,group in enumerate(groups):
        group=group.copy()
        if k:
            group.insert(high,crest if k==2 else compact(*crest,11830))
            group.append(foot if k==2 else compact(*foot,4496))
        P=np.concatenate([V for V,I in group])
        n=len(P)
        start=np.cumsum([0]+[len(V) for V,I in group])
        F=np.concatenate([I+offset for (V,I),offset in zip(group,start)])
        assert n<65536
        assert np.isfinite(P).all() and np.max(np.abs(P))<32.
        record=np.int16(np.round(P*1000)).tobytes()+np.uint16(F).tobytes()
        data.append(dict(n=n,split=int(start[high+int(k>0)]),data=base64.b64encode(record).decode()))
        print(k,len(P),len(F),len(record))
    (here.parents[2]/'web/europe/milan/eastRelief.json').write_text(json.dumps(data,separators=(',',':')))
    (qa/'portrait-support.json').write_text(json.dumps(offsets))
if __name__=='__main__':export()
