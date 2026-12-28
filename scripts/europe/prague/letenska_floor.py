"""Tomášská / Letenská crossing and the two connecting covered walks.

Run in the same temporary Prague workspace as mala_floor.py. Survey
boundaries in metres, 2026 orthophoto co-ordinates at .05 m per pixel.
The dark and light sets at the hotel are taken from the original t35
stone sample. V8 supplies the courses under the arcades. These are
sampled repeats; the stone-by-stone placement is not an observation.
"""
import cv2
import numpy as np
import shapely as sh
from PIL import Image
from mala_survey import TEMP,BASE
from mala_terrain import patch

def plane(a,b):
    e=np.subtract(b,a)
    e=e/np.linalg.norm(e)
    R=np.array([e,[-e[1],e[0]]])
    return lambda p:(p-a)@R.T, lambda p:a+np.asarray(p)@R

def extend(out,road,walk,reserve,old,covered,triangulate,course):
    # Clip to the cadastral road before subtracting rail and platform faces.
    # Never restore a kerb across a track or its 2D projection into a house.
    road=sh.force_2d(road)
    lane=road.intersection(sh.box(-524.5,-257.4,-458.25,-196.)).difference(
        sh.union_all(sh.force_2d([old,reserve])))
    assert lane.intersection(reserve).area<1e-6 and lane.intersection(old).area<1e-6
    from tomasska_road import uv as road_uv
    across=lane.intersection(sh.box(-482.55,-257.4,-473.65,-231.26))
    out.append(('lane',triangulate(lane.difference(across)),lambda p:p@np.array([[.995,-.097],[.097,.995]])/[2.84,1.76]))
    out.append(('tomRoad',triangulate(across),road_uv))
    # Datum: first point in the west return is shared with west/floor.py.
    pf,pu=plane([-517.45,-230.85],[-498.15,-229.4])
    vf,vu=plane([-498.15,-229.75],[-483.30,-228.6])
    tf,tu=plane([-483.30,-228.6],[-480.65,-258.75])
    hf,hu=plane([-472.519,-247.662],[-473.036,-233.679])
    sf,su=plane([-472.726,-233.046],[-460.631,-233.329])
    a=sh.Polygon([pu([0,-.774]),[-517.04,-236.24],[-514.381,-236.061],
        [-514.379,-236.414],[-512.591,-236.328],[-512.581,-235.965],
        [-505.438,-235.556],pu([19.44,-5.716]),pu([19.46,.03]),pu([0,.03])])
    b=sh.Polygon(vu([[-.575,-5.479],[14.98,-5.263],[15.07,-.115],[13.7,.47],[-.54,.21]]))
    # Back wall in KR 100025192700 and 100025227746. The second leg
    # reaches north to the last support visible in the winter street view.
    t=sh.Polygon([[-488.34,-234.24],[-487.14,-247.29],[-486.83,-250.04],[-486.45,-252.91],
          [-485.92,-257.78],[-485.693,-259.61],[-480.626,-259.012],[-481.48,-257.24],[-482.22,-247.1],[-483.15,-235.72],
          [-483.73,-230.02],[-488.17,-230.23]])
    inside=sh.union_all([a,b,t]).difference(road)
    for g,fn in [(a,pf),(b.difference(a),vf),(t.difference(a.union(b)),tf)]:
        # Keep the steep, narrow triangles beside the raised stone steps
        # 100025580899 and 100025697096, also present in query.walk.
        q=triangulate(g.intersection(inside),max_grade=5.)
        q[:,:,1]+=.008
        out.append(('portico',q,lambda p,f=fn:f(p)[:,::-1]/[1.237,2.446]))
    def cut(i,bounds):
        return sh.force_2d(walk[i]).intersection(sh.box(*bounds)).difference(sh.force_2d(covered)).difference(inside)
    south=cut(6360,(-501.,-229.,-458.25,-199.61))
    north=cut(4969,(-524.5,-257.4,-480.,-222.4))
    hotel=cut(6356,(-477.35,-257.4,-458.25,-224.71))
    foot=sh.union_all([south,north,hotel])
    boundary=road.boundary
    kerb=foot.intersection(boundary.buffer(.216,cap_style='flat',join_style='mitre'))
    south,north,hotel=(s.difference(kerb)for s in [south,north,hotel])
    # Fit of the diagonals in the sunlit Beseda area on the 2026 plan.
    # These squares are nearly twice as wide as the platform mosaics.
    south_uv=lambda p:(p+[510.,175.])@np.array([[.82591,.06051],[-.08073,.79944]]).T+[.22455,-.33646]
    out.append(('broad',triangulate(south),south_uv))
    out.append(('checker',triangulate(north),course('W')))
    boxes=hotel.intersection(sh.Polygon(hu([[-.298,.016],[14.10,.016],[14.10,3.1],[-.298,3.1]])))
    base=hotel.intersection(sh.Polygon(su([[.184,-.02],[12.13,-.02],[12.13,4.2],[.184,4.2]])))
    base=base.difference(boxes)
    # Axial border bands at Tomášská, then four courses on Letenská.
    out.append(('boxes',triangulate(boxes),lambda p:(hf(p)+[.197,.01])/[1.11,1.906]))
    out.append(('broad',triangulate(base),lambda p:(sf(p)-[.133,.222])/[1.325,1.296]))
    out.append(('pale',triangulate(hotel.difference(boxes.union(base))),lambda p:hf(p)/.734))
    def uv(pts):
        p=sh.points(pts)
        seg=sh.get_parts(sh.line_merge(foot.boundary))
        q=seg[sh.STRtree(seg).nearest(p)]
        return np.c_[sh.line_locate_point(q,p)/3.37,sh.distance(boundary,p)/.216]
    out.append(('kerb',triangulate(kerb),uv))
    q=patch().raw
    n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])
    m=(np.linalg.norm(n[:,::2],axis=1)>=.36*np.abs(n[:,1]))&(np.linalg.norm(n,axis=1)>1e-7)
    m&=sh.contains_xy(foot.buffer(.086).difference(covered.buffer(.086)),*q[:,:,::2].mean(1).T)
    # The six survey faces around the 10.24 m vertex describe a shop
    # plinth, not a pavement riser. Match maskSchnell in both city modes.
    plinth=(np.linalg.norm(q-[-469.1,10.24,-233.1],axis=2)<.001).any(axis=1)
    assert plinth.sum()==6
    out.append(('kerbFace',q[m&~plinth],None))
    print('Tomášská / Letenská m²',dict(zip(['lane','walk','under','edge'],[round(v.area,2)for v in (lane,foot,inside,kerb)])))

def full_paint(platform):
    x0,y0=1050,360
    image=cv2.imread(str(TEMP/'tram26.png'),0)
    ink=image[y0:2480,x0:2074].astype('f4')
    result=np.zeros_like(ink)
    def visible(points,dark,light):
        clip=np.zeros_like(result)
        cv2.fillPoly(clip,[np.int32(points)-[x0,y0]],1.)
        np.maximum(result,clip*np.clip((ink-dark)/(light-dark),0,1),out=result)
    def stripe(origin,step,along,offsets,opacity):
        h=np.array(step)
        for a,b in offsets:
            q=np.array(origin)+np.outer([a,b,b,a],along)+np.outer([-.25,-.25,.25,.25],h)
            cv2.fillConvexPoly(result,np.int32(np.rint((q-[x0,y0])*16)),opacity,shift=4)
    # From S14 and the visible ends of the three south stripes. The
    # projecting roof covers the north half in the orthophoto.
    for j in range(6):
        stripe([1287-1.46*j,668.4+19.91*j],[-1.46,19.91],[19.95,1.36],
               [(0,1.59),(2.09,4.02)] if j<5 else [(2.09,4.02)],.868)
    visible([(1274,717),(1369,724),(1361,784),(1310,774),(1272,750)],177.,226.)
    # Tomas7 and the aerial agree on a broken centre, five stripes to
    # the west of the hotel. Keep the worn paint over the rails separate.
    for j in range(5):
        stripe([1814.5+19.9*j,493.+1.47*j],[19.9,1.47],[-1.37,19.96],[(0,1.64),(2.04,3.94)],.791)
    for j in range(8):
        stripe([1876.-2.19*j,593.5+19.83*j],[-2.19,19.83],[19.9,1.97],
            [(0,1.78),(2.21,4.05)],.53 if j in (2,3,5,6)else .69)
    visible([(1829,390),(1936,396),(1936,412),(1829,406)],133.,196.)
    visible([(1829,459),(1934,468),(1933,482),(1827,472)],130.,189.)
    visible([(1869,211),(1879,211),(1870,467),(1860,466)],128.,188.)
    visible([(1834,706),(1976,716),(1976,737),(1833,727)],72.,155.)
    visible([(1540,910),(1662,912),(1662,931),(1542,921)],150.,200.)
    # Preserve every byte in the previously registered platform region.
    mask=np.uint8(np.clip(result,0,1)*255)
    mask[980-y0:,1310-x0:1660-x0]=platform
    return mask

def materials():
    from mala_materials import join,road_marks
    from velikovsky import frame
    img=cv2.imread('stern/v8.jpg')
    assert img.shape[:2]==(2882,1920)
    # V8 by Aktron. The longitudinal tile joints are staggered. Correct
    # only the low frequency falloff in the photograph, not the grout.
    tile=frame(img,[(734.24,2442.35),(1175.06,2437.16),(1212.73,2819.02),(512.49,2834.98)],448,896)
    low=cv2.GaussianBlur(cv2.resize(tile,(28,56),interpolation=cv2.INTER_AREA),(13,13),4)
    shade=cv2.resize(low,(448,896),interpolation=cv2.INTER_CUBIC).astype('f')
    portico=join(tile.astype('f')*[92,96,101]/np.maximum(19,shade))
    # Four 5x5 stone samples from the platform photo. Use the original
    # physical size of individual stones even when the pattern changes.
    raw=cv2.imread(str(BASE/'checker.webp'))
    dark=np.concatenate([raw[:216,:216],raw[216:,216:]],axis=1)
    light=np.concatenate([raw[216:,:216],raw[:216,216:]],axis=1)
    def course(a):return np.concatenate([a,np.roll(a,216,axis=1)],axis=0)
    a,b=course(dark),course(light)
    broad=join(np.vstack([np.hstack([a,b]),np.hstack([b,a])]))
    boxes=np.tile(b,(3,2,1))[:1296,:779]
    border=np.tile(a,(3,2,1))[:1296,:779]
    boxes[:129]=border[:129]
    boxes[1015:]=border[1015:]
    boxes[:,:170]=border[:,:170]
    for name,tex in [('portico',portico),('broad',broad),('boxes',join(boxes))]:
        Image.fromarray(tex[:,:,::-1]).save(BASE/(name+'.webp'),quality=93,method=6)
    Image.fromarray(road_marks()).save(BASE/'marks.webp',lossless=True,method=6)
if __name__=='__main__':materials()
