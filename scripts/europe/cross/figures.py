"""The personifications and court figures on the Charles IV pedestal.

Coordinates in each Joker Island photograph resized to 240 by 320. Trace
only the bronze in front of the niches. The relief is built from explicit
physical sections and distinct ellipsoidal volumes for the face, limbs,
books, bowl and hands. Depth on concealed sides is necessarily estimated.
The surrounding columns, baldachins and open tracery are separate meshes.
"""
from math import sin, cos, pi
import cv2
import numpy as np
from scipy.spatial import Delaunay


# silhouette, then optional cut-outs, then raised motifs. Each motif gives
# centre, horizontal/vertical radii in the image and relief in metres.
SEATED = [
    (48, [ # South. Theology with her open book.
        (98,105),(100,79),(104,61),(112,50),(121,51),(130,57),(137,82),(139,99),
        (154,107),(161,119),(173,124),(175,132),(210,135),(204,146),(171,142),
        (178,183),(181,210),(181,239),(187,282),(195,293),(205,300),(141,301),
        (130,297),(113,302),(34,302),(45,294),(51,276),(53,238),(57,204),
        (59,192),(59,175),(54,169),(49,165),(53,139),(67,129),(73,115),(84,105)],
        [],[(118,70,20,22,.077),(86,131,31,14,.115),(85,157,17,33,.079),
            (150,137,45,12,.218),(166,139,12,18,.049),(83,198,29,24,.089),
            (144,200,27,28,.087),(126,285,17,18,.074)]),
    (46, [ # East. Medicine with a bowl and serpent.
        (100,71),(99,49),(107,37),(108,28),(126,18),(135,28),(143,45),
        (140,62),(134,72),(163,88),(175,104),(192,120),(202,136),(198,156),
        (195,181),(195,224),(201,271),(210,289),(221,296),(205,300),
        (89,299),(69,294),(56,301),(28,302),(35,294),(43,261),(40,247),
        (33,236),(39,197),(43,169),(51,138),(37,140),(35,125),(32,112),
        (39,105),(65,107),(76,94),(87,78)],
        [],[(121,48,21,25,.082),(58,118,28,14,.163),(70,107,14,16,.073),
            (95,176,32,51,.173),(164,157,21,13,.097),(132,274,34,25,.083)]),
    (42, [ # North. Arts with staff and laurel.
        (102,80),(104,53),(101,44),(106,30),(117,27),(132,20),(142,29),(142,42),
        (137,57),(142,78),(154,82),(165,92),(180,118),(194,135),(201,183),
        (204,217),(216,266),(203,264),(199,290),(221,305),(125,307),(112,302),
        (89,308),(47,307),(52,296),(56,249),(56,204),(49,201),(49,143),(58,120),
        (73,104),(70,51),(65,44),(68,37),(61,32),(66,26),(73,32),(76,42),
        (78,50),(80,105),(87,94)],
        [[(57,202),(66,203),(56,240)],[(72,57),(77,58),(79,98),(76,103)]],
        [(124,55,18,26,.101),(79,118,16,17,.162),(86,182,21,31,.093),
         (165,201,22,42,.121),(174,143,18,16,.108),(183,283,24,23,.081)]),
    (45, [ # West. Law holding the tablets.
        (114,81),(111,60),(110,52),(114,42),(128,35),(134,41),(142,54),(140,74),
        (149,81),(165,86),(174,106),(183,137),(192,165),(181,188),(184,203),
        (189,256),(195,298),(209,304),(193,306),(166,303),(135,311),(120,309),
        (103,301),(87,306),(48,299),(36,297),(36,271),(38,218),(47,194),(55,183),
        (63,138),(70,128),(71,115),(81,109),(83,102),(96,104),(104,92)],
        [],[(126,57,19,19,.093),(90,138,20,31,.103),(96,106,18,11,.108),
            (124,140,29,19,.117),(160,125,18,21,.083),(74,219,39,38,.138),
            (139,232,21,55,.101)]),
]
COURT = [
    (28, [ # SE. Archbishop Arnošt z Pardubic.
        (84,91),(97,77),(110,75),(105,44),(108,31),(120,16),(131,25),
        (140,42),(136,53),(130,69),(130,78),(145,80),(153,56),(150,49),
        (165,45),(173,52),(171,64),(165,69),(158,67),(153,82),(151,91),
        (161,105),(156,122),(173,133),(170,151),(163,162),(161,185),
        (157,203),(157,234),(153,247),(153,282),(139,284),(107,294),(80,296),
        (85,254),(85,214),(87,181),(82,139),(82,113),(79,102)],
        [[(158,53),(167,52),(167,62),(158,64)]],
        [(122,53,13,20,.042),(138,101,14,12,.076),(155,144,13,16,.093),
         (126,191,26,38,.041),(97,264,12,30,.041)]),
    (26, [ # NE. Armoured man, one foot raised.
        (81,94),(101,79),(118,70),(118,57),(111,53),(111,41),(116,28),
        (130,23),(145,31),(147,51),(143,71),(150,74),(172,80),(178,97),
        (185,111),(180,133),(174,139),(166,139),(161,168),(164,196),
        (155,240),(155,264),(177,272),(181,280),(159,277),(142,276),
        (141,244),(136,205),(125,196),(113,208),(115,245),(121,271),
        (133,285),(132,295),(120,298),(112,283),(104,241),(95,205),
        (81,216),(76,203),(78,183),(78,154),(70,131),(62,117),(66,104)],
        [],[(128,50,17,17,.056),(84,124,16,24,.072),(144,169,17,32,.097),
            (172,125,10,12,.09),(150,232,13,47,.081),(114,244,13,39,.056)]),
    (29, [ # NW. Matyáš z Arrasu.
        (81,99),(87,84),(105,81),(102,62),(107,49),(117,40),(131,43),
        (137,53),(137,73),(134,80),(148,85),(159,98),(157,113),
        (164,122),(163,135),(157,141),(163,180),(160,213),(168,240),
        (151,246),(145,255),(144,274),(150,282),(141,285),(128,276),
        (128,254),(114,254),(113,270),(106,288),(90,290),(96,269),
        (91,259),(82,261),(84,224),(80,166),(87,135),(74,127),(75,107)],
        [],[(123,62,16,21,.054),(109,132,16,12,.061),(147,129,13,17,.067),
            (117,187,17,37,.062),(106,261,11,17,.039)]),
    (27, [ # SW. Cardinal Jan Očko z Vlašimi.
        (85,81),(102,68),(104,47),(93,43),(98,32),(116,26),(127,34),(135,44),
        (132,49),(136,67),(148,71),(157,85),(164,116),(157,132),
        (144,143),(146,160),(151,182),(150,211),(156,276),(155,285),
        (137,281),(119,287),(100,285),(82,288),(84,264),(82,236),(82,197),
        (80,150),(81,132),(71,122),(73,107)],
        [],[(116,53,13,18,.054),(95,102,11,12,.071),(131,157,17,17,.086),
            (112,235,10,34,.043)]),
]


# Each row traces the return visible in an independent oblique view.
# Values are (height fraction, image row, inner edge, outer edge).
# Under the arms and on hidden sides, sample only the adjacent folds.
SIDES=[
    (11,(0,390,177,875),[(0,850,37,82),(.2,760,37,96),(.36,659,39,104),
        (.42,637,74,124),(.57,573,103,141),(.64,536,20,112),
        (.72,505,71,128),(.78,478,81,116),(.87,449,76,108),(.96,418,82,105),(1,412,83,98)]),
    (11,(482,445,720,904),[(0,876,646,556),(.19,798,696,577),(.41,686,649,553),
        (.55,643,584,527),(.64,603,609,523),(.72,562,544,507),(.76,543,548,514),
        (.82,521,549,524),(.92,483,571,538),(1,468,551,539)]),
    (10,(474,295,720,765),[(0,742,690,570),(.2,656,703,567),(.415,570,675,560),
        (.52,516,634,553),(.63,465,625,533),(.72,421,619,539),
        (.78,399,601,567),(.92,353,614,579),(1,329,612,591)]),
    (10,(0,349,223,773),[(0,747,44,139),(.18,666,50,142),(.37,593,63,141),
        (.5,551,92,171),(.63,507,131,191),(.762,468,155,199),
        (.82,431,157,181),(.92,396,144,187),(1,380,144,165)]),
]


def relief(sheet, mesh, row, side, standing):
    key, outline, holes, features = row
    photo=sheet.add('ke'+str(key)+'L', (240,320), (0,0,240,320), (490,654),
                    (1136+side*506, 8+standing*670), finish='patina')
    mask=np.zeros((321,241),np.uint8)
    for contour,color in [(outline,255)]+[(h,0) for h in holes]:
        cv2.fillPoly(mask,[np.int32(contour)],color)
    dist=cv2.distanceTransform(mask,cv2.DIST_L2,5)
    vv,uu=np.mgrid[0:320:5,0:240:5]
    uu=uu+(vv//5%2)*2
    inside=dist[vv,uu]>2
    # Every boundary is sampled as a polyline, including the cropped
    # straps, gaps under arms and the hollow of the crozier.
    edges=[]
    for contour in [outline]+holes:
        for a,b in zip(contour,contour[1:]+contour[:1]):
            n=max(1,int(np.linalg.norm(np.subtract(a,b))/4.4))
            edges.extend(np.linspace(a,b,n,endpoint=False))
    uv=np.concatenate([np.array(edges),np.c_[uu[inside],vv[inside]]])
    uv=np.unique(uv,axis=0)
    raw=Delaunay(uv).simplices
    tri=uv[raw]
    samples=np.concatenate([tri.mean(1)[:,None,:], (tri+np.roll(tri,1,axis=1))/2],1)
    px=np.rint(samples).astype(int)
    accept=np.all(mask[px[:,:,1],px[:,:,0]]>0,axis=1)
    faces=raw[accept]
    u,v=uv.T
    r=dist[np.rint(v).astype(int),np.rint(u).astype(int)]
    falloff=np.sqrt(np.clip(r/(18 if standing else 26),0,1))
    base=3.047 if standing else 2.056
    total=1.078 if standing else 1.387
    t=(v.max()-v)/(v.max()-v.min())
    scale=total/(v.max()-v.min())
    x=(u-(122 if standing else 120))*scale
    y=base+total*t
    # The folds curve around the body. At the edge of the silhouette
    # the skirt must turn back towards the chair before it meets the
    # side photograph. The faces stay close to the centre of each head.
    if standing:
        back=1.033+.006*t
        depth=.053+falloff*.164
    else:
        width=np.interp(t,[0,.22,.395,.48,.619,.732,.789,.844,.94,1],
                            [.473,.409,.401,.385,.396,.317,.256,.128,.121,.044])
        centre=np.interp(t,[0,.46,.735,.81,1],[0,0,0,.017,.016])
        section=np.sqrt(np.maximum(0,1-((x-centre)/width)**2))
        # Lower folds wrap the projecting knees. The backs of the
        # figures disappear into the moulded sides of the thrones.
        back=.789+.13*t**3
        depth=np.interp(t,[0,.12,.28,.404,.535,.68,.83,1],
                         [.675,.64,.665,.67,.344,.282,.241,.238])
        depth*=.441+.427*section+.132*falloff
        depth+=falloff*.043-.11*t**3
        if side==0:
            book=np.clip((v-128)/6,0,1)*np.clip((151-v)/9,0,1)*np.clip((u-111)/15,0,1)
            depth+=book*np.clip((u-156)/45,0,1)*.46
        if side==1:
            depth+=np.clip((72-u)/36,0,1)*np.clip((154-v)/34,0,1)*.24
    for a,b,sx,sy,d in features:
        s=((u-a)/sx)**2+((v-b)/sy)**2
        depth+=d*(.91 if standing else .712)*np.sqrt(np.maximum(0,1-s))
    h=photo.light(u,v)
    depth+=.018*(h-.41)*falloff
    z=back+depth
    angle=side*pi/2+(pi/4 if standing else 0)
    c,s=cos(angle),sin(angle)
    def rotate(xx,yy,zz):
        return np.c_[c*xx+s*zz,yy,c*zz-s*xx]
    front=rotate(x,y,z)
    rear=rotate(x*(.637 if standing else .589),y,back)
    mid=rotate(x*1.131,y,back+depth*.51)
    if standing:
        # Narrow standing figures partially recessed into corner bays.
        def photo_at(border,k):
            a=u[border]+(122-u[border])*.247*k
            return photo.uv(a,v[border])
    else:
        source,crop,rows=SIDES[side]
        plate=sheet.add('ke'+str(source)+'L',(720,960),crop,(306,663),
                        (1324+side*328,1352),finish='patina')
        heights,rp,ip,op=np.array(rows).T
        def photo_at(border,k):
            height=t[border]
            i=np.interp(height,heights,ip)
            o=np.interp(height,heights,op)
            u0=i+(o-i)*(.08+.82*k)
            return plate.uv(u0,np.interp(height,heights,rp))
    mesh.relief(front,mid,rear,faces,photo.uv(u,v),h,standing,photo_at)


def figures(sheet,mesh):
    for group,items in enumerate((SEATED,COURT)):
        for i,row in enumerate(items):
            relief(sheet,mesh,row,i,group)
