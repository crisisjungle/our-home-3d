"""Material crops in original camera coordinates for the west portals.

Run outside the repository. No image of the whole building is used in
place of its silhouette. Only the foreground-free part of the three
gables, two west belfries, and lower window and door surrounds survive.
"""
import argparse
import json
import cv2
import numpy as np
from vitus_portal import MEDIA,portal
from vitus_west_art import emit,photo,fetch_and_verify,VITUS,LICENSES
from vitus_west_match import rotation
LICENSES['Unsplash License']='https://unsplash.com/license'

def upper():
    src=photo(MEDIA,'d55')
    # Keep a guard strip below the skyline. Feather towards the original
    # scan at the outside edge of every upright, rather than sample sky.
    poly=[[80,481],[108,427],[143,344],[170,305],[210,260],
       [244,205],[282,150],[318,114],[344,91],[369,78],[396,51],
       [401,89],[404,141],[403,199],[439,168],[476,121],[540,196],
       [553,135],[564,86],[576,46],[590,58],[627,95],[647,142],
       [665,139],[691,197],[725,271],[782,352],[811,422],[849,474]]
    mask=np.zeros(src.shape[:2],'u1')
    cv2.fillPoly(mask,[np.asarray(poly,'i4')*2],255)
    a=cv2.GaussianBlur(mask,(0,0),4.2)
    # The original brown-orange sandstone is intentionally retained.
    return np.dstack((src,a))[60:960].copy()


def lower():
    src=photo(MEDIA,'d80')
    u,v=np.meshgrid(np.arange(1920),np.arange(1176,2324))
    s=u.copy()
    t=v.copy()
    # The central doors are wholly supplied by U31. Mask out the lorry
    # on the right, using the clean opposite jamb for this short return.
    mask=(v>=2033)&(u>949)&(u<np.minimum(1432,1254+(v-2024)*.71))
    s[mask]=1893-u[mask]
    t[mask]=np.minimum(2153,2030+(v[mask]-2030)%126)
    # Visible heads at the lowest edge: continue only the stone plinth,
    # never a person, over the hidden areas. Keep each side's own door.
    for i,j,a,b in [(0,167,56,122),(167,318,211,285),(318,527,303,393),
          (527,731,482,570),(731,1340,474,521),(1340,1590,1464,1551),
          (1590,1739,1619,1702),(1739,1920,1769,1841)]:
        low=2187 if i>=318 and i<731 else 2210
        if i==0 or i==1739:low=2112
        use=(v>=low)&(u>=i)&(u<j)
        s[use]=a+np.mod(u[use]-a,b-a)
        t[use]=low-6-np.mod(v[use]-low,50)
    albedo=src[t,s].astype(float)
    # Lift the deeply shadowed vestibules without whitening the tops.
    a=np.mean(albedo,axis=2)
    gain=.939+.26*np.clip((144-a)/99,0,1)
    return np.clip(albedo*gain[...,None],0,255).astype('u1')


# The two independent perspective views are approximately 180 pixels per
# metre. Each row gives the measured endpoints in the 70 % working image.
# The doorway, two rows of jambs and outer granite bay meet on this grid.
Y=[73.02,74.28,76.488,78.432,79.018,81.212,82.704,83.91,86.41]
Z=[-2.65,-1.88,-1.44,-.858,0,.858,1.44,1.88,2.65]
POSITIONS={
'j0':[
 [184,245,294,332,398,465,500,539,565],
 [186,252,298,336,399,464,498,537,561],
 [193,257,302,337,398,461,496,532,556],
 [197,260,304,337,396,455,485,514,545],
 [199,262,306,338,395,453,483,511,543],
 [207,263,308,335,390,447,479,506,540],
 [210,264,305,337,383,433,469,503,531],
 [220,261,291,329,374,423,455,497,520],
 [227,264,296,325,364,409,442,486,511]],
'w0':[
 [130,177,223,260,325,390,426,473,535],
 [136,181,227,264,327,392,432,479,537],
 [144,191,236,272,335,397,433,481,535],
 [155,202,243,280,343,406,440,484,531],
 [158,201,246,282,344,408,441,486,530],
 [171,205,253,294,351,413,448,491,535],
 [180,219,258,303,366,422,455,499,532],
 [190,236,280,319,375,431,467,501,527],
 [220,259,299,326,384,440,473,503,525]],
}
HEIGHTS={'j0':[801,711,563,443,404,267,157,82,-34],
         'w0':[882,801,625,506,467,327,221,139,12]}
def skew(source,quad,w,h):
    t=cv2.getPerspectiveTransform(np.float32(quad),np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]]))
    return cv2.warpPerspective(source,t,(w,h),flags=cv2.INTER_CUBIC)


def stone():
    source=photo(MEDIA,'j2')
    a=skew(source,[[260,466],[319,458],[257,1177],[120,1173]],128,744)
    b=skew(source,[[381,440],[415,444],[395,1086],[335,1085]],102,744)
    return np.hstack([a,b])


def corner():
    # The visible face of the outer pier on J2. Read each change of
    # section independently to retain the two little gables and their
    # ribs. The upper and lower shots are part of a single exposure.
    src=photo(MEDIA,'j2')
    # Each row is y, followed by x/y pairs on the two projecting spines,
    # centre and edges. End before the portable barrier at courtyard level.
    stations=np.asarray([
      [87.69, 296,234, 307,231, 354,213, 401,192, 421,186],
      [86.14, 281,303, 301,298, 345,282, 396,262, 415,257],
      [83.65, 245,463, 265,457, 320,440, 382,417, 406,417],
      [81.21, 219,595, 240,593, 295,574, 360,552, 392,552],
      [79.18, 197,730, 217,724, 273,703, 342,684, 381,689],
      [78.99, 195,761, 218,755, 273,732, 342,712, 380,718],
      [76.77, 169,946, 194,943, 251,943, 318,941, 350,944],
      [76.59, 166,978, 190,979, 248,978, 313,976, 345,981],
      [74.28, 143,1171, 176,1174, 229,1177, 283,1180, 319,1181],
      [73.76, 139,1219, 173,1222, 226,1224, 279,1227, 319,1230],
    ])[::-1]
    # The bottom 50 cm is partly hidden by the railing. Use the adjacent
    # course just above, with the photographed wear on the lowest blocks.
    h=np.linspace(87.69,73.76,1414)
    s=np.linspace(-1.,1.,340)
    def coord(j):
        values=np.stack([np.interp(s,[-1.,-.74,0.,.74,1.],row[j::2]) for row in stations])
        return np.stack([np.interp(h,stations[:,0],line)for line in values.T],axis=1)
    out=cv2.remap(src,np.float32(coord(1)),np.float32(coord(2)),cv2.INTER_LANCZOS4)
    # Local sky between the far tips of the two gables is outside the
    # width of the pier. Extend only the neighbouring stone to this edge.
    y,x=np.mgrid[:out.shape[0],:out.shape[1]]
    m=(out[...,0].astype(int)>out[...,2].astype(int)+12)&(x<48)
    m|=(x<18)&(y<68)
    out[m]=out[y[m],np.where(y[m]<400,51+x[m]//2,57+x[m]//3)]
    return out


def cornice():
    # D55, from north to south. Eaves and the exposed upper shoulders of
    # each of the four buttresses, separated at the moulded drip course.
    src=photo(MEDIA,'d55')
    quad=[
      [[86,858],[226,858],[197,936],[50,936]],
      [[455,851],[585,849],[566,933],[430,933]],
      [[1179,852],[1316,851],[1329,933],[1186,935]],
      [[1542,857],[1697,856],[1731,935],[1569,935]],
      [[68,960],[179,962],[67,1189],[-58,1189]],
      [[432,964],[543,965],[494,1173],[370,1173]],
      [[1196,964],[1296,964],[1331,1176],[1219,1176]],
      [[1593,968],[1708,970],[1803,1178],[1677,1178]],
    ]
    # The far side of the northmost shoulder leaves the frame first.
    # Stop at the window surround instead of including the sky.
    quad[4]=[[82,969],[184,970],[129,1075],[29,1076]]
    return np.vstack([np.hstack([skew(src,q,188,h)for q in batch])
                      for h,batch in [(112,quad[:4]),(224,quad[4:])]])


def sides(key):
    src=photo(MEDIA,key)
    u=np.linspace(-2.65,2.65,502)
    v=np.linspace(86.41,73.02,1104)
    x=np.stack([np.interp(u,Z,line)for line in POSITIONS[key]])
    px=np.stack([np.interp(v,Y,line)for line in x.T]).T
    py=np.interp(v,Y,HEIGHTS[key])[:,None]+(-.04 if key=='j0'else .05)*(px-px[:,251:252])
    # Both side passages are in use in these two photographs. The
    # transoms and rounded jambs are clear. Stop above all visitors.
    image=cv2.remap(src,np.float32(px/.7),np.float32(py/.7),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    onset=78 if key=='j0' else 0
    end=826 if key=='j0' else 852
    return image[onset:end].copy()


def leaves(source):
    # Closed bronze doors visible between the jambs in the wide shot.
    # The interior fittings seen through the open leaves in J0 and W0
    # are excluded. Continue the dark base just above the visitors.
    north=skew(source,[[220,1936],[326,1932],[258,2212],[153,2217]],112,278)
    south=skew(source,[[1573,1921],[1686,1921],[1743,2232],[1625,2236]],112,278)
    shade=np.hstack([north,south]).astype(float)
    return np.clip(6+235*np.power(shade/255.,.691),0,255).astype('u1')


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--fetch',action='store_true')
    opt=p.parse_args()
    fetch_and_verify({k:MEDIA[k]for k in ('d55','d80','d162','u31','j0','w0','j2')},opt.fetch)
    # Bottom crop deliberately stops on the sill above the first stair.
    u31=photo(MEDIA,'u31')[:2142].copy()
    emit('portal',MEDIA,[
      ('westTracery','d55','image','West towers and openwork. Registered, feathered cut. CC BY-SA 4.0 adaptation.',upper(),95),
      ('northDoor','j0','image','Northern side portal, St Adalbert. Rectified tympanum and shafts. CC BY-SA 3.0 adaptation.',sides('j0'),95),
      ('southDoor','w0','image','Southern side portal, St Wenceslas. Rectified tympanum and shafts. CC BY-SA 3.0 adaptation.',sides('w0'),95),
      ('pierShaft','j2','image','Outer buttress, lower spurs and gabled shafts. Rectified from two elevations on J2.',corner(),96),
      ('pierCrown','d55','image','Four western buttress cornices and blind window heads. Rectified. CC BY-SA 4.0 adaptation.',cornice(),97),
      ('westPier','j2','image','Stone courses on two adjacent faces of the north-west buttress, rectified.',stone(),95),
      ('sideLeaves','d80','image','Recessed bronze leaves taken from the same daytime exposure, with shadows lifted.',leaves(photo(MEDIA,'d80')),96),
      ('westStone','d80','image','Lower portals and piers. Registered crop with occlusions removed on the lower courses.',lower(),94),
      ('bronzeDoors','u31','image','Bronze panels and tympanum. Crop above the original four treads.',u31,95),
    ],'Prague Castle · St Vitus · west entrance from the Second Courtyard\nCropped, colour-corrected architectural material. Original image credits and licences follow.')
    data={}
    for key in ['d80','d55']:
        q=portal(key)[0]
        m=rotation(q)
        data[key]={'eye':np.round(q[:3],8).tolist(),'r':np.round(m[0],9).tolist(),
                   'd':np.round(m[1],9).tolist(),'f':np.round(m[2],9).tolist(),
                   'lens':round(q[6],8),'cy':round(q[7],8)}
    (VITUS/'portal'/'projection.json').write_text(json.dumps(data,indent=2)+'\n')

if __name__=='__main__':main()
