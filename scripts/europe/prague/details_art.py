"""Clock and west portal. Keep separate derivative photographs and licences."""
from pathlib import Path
import argparse
import json
import cv2
import numpy as np
from scipy.optimize import least_squares
import vitus_art as art

HERE=Path(__file__).resolve().parent
SOURCE=json.loads((HERE/'details_media.json').read_text())


def project(points,matrix):
    return cv2.perspectiveTransform(np.array([points],'f8'),matrix.reshape(3,3))[0]


def clock_frame():
    # South wall of IPR 80697 from (654.85,-51.85) to (663.35,-55.90).
    # Façade line is the reference plane, with depth increasing to the SE.
    # Reading on the 34 px/m orthographic IPR image, see the module notes.
    # y=15.534 astronomical spindle and y=12.07 calendar spindle.
    # The circular edge of the 2.20 m Mánes calendar is a scale reference.
    r1,r2=1.338,1.10
    a,b=15.534,12.07
    upper=np.array([[456,606],[515,615],[565,636],[608,670],[635,713],[652,770],
                    [650,827],[629,883],[594,923],[546,944],[490,942],[434,918],
                    [393,878],[362,837],[345,777],[346,719],[368,659],[401,626]])
    lower=np.array([[514,1071],[544,1075],[600,1101],[632,1145],[647,1191],
                    [649,1246],[632,1294],[605,1328],[554,1351],[511,1348],
                    [466,1332],[428,1297],[410,1251],[409,1190],[431,1132],[457,1097]])
    centers=np.float32([[501,770],[527,1211]])
    world=np.float32([[0,a],[0,b],[-r1,a],[r1,a],[-r2,b],[r2,b],[0,a+r1],[0,b-r2]])
    image=np.float32([[501,770],[527,1211],[345,750],[650,808],[408,1203],[650,1222],[492,607],[539,1350]])
    initial=cv2.findHomography(image,world)[0]

    def residual(h):
        H=np.append(h,1.)
        d=project(centers,H)-world[:2]
        c=project(upper,H)-world[0]
        v=project(lower,H)-world[1]
        return np.r_[d.ravel()*3,np.linalg.norm(c,axis=1)-r1,np.linalg.norm(v,axis=1)-r2]

    fit=least_squares(residual,initial.ravel()[:8],max_nfev=400)
    if not fit.success or abs(fit.fun).max()>.10:
        raise ValueError('Check the astronomical clock against the survey')
    print('Clock ring fit in metres, RMS %.4f and max %.4f'%
          (np.sqrt(np.mean(fit.fun[4:]**2)),abs(fit.fun[4:]).max()))
    return np.append(fit.x,1).reshape(3,3)


def portal():
    # Two photographs of the same Gothic portal, seen at different
    # angles. Register the archivolts, finial, panels and ironwork
    # against the rectified frontage, avoiding mixing the two textures.
    original=np.float32([[190,34],[192,108],[190,143],[48,131],[332,131],[186,153],
                         [135,183],[246,183],[90,197],[292,197],[185,245],[96,350],
                         [265,350],[89,450],[270,450],[33,370],[347,370]])
    projected=np.float32([[188,51],[186,155],[184,196],[56,174],[316,174],[183,208],
                          [132,237],[226,237],[97,249],[264,249],[177,294],[102,389],
                          [242,389],[102,472],[243,472],[66,408],[279,408]])
    matrix=cv2.findHomography(original,projected)[0]
    image=art.photo('q10')
    ratio=390/image.shape[1]
    h=np.diag([4,4,1])@matrix@np.diag([ratio,ratio,1])
    return cv2.warpPerspective(image,h,(1260,2080),flags=cv2.INTER_LANCZOS4)


def build(output):
    art.SOURCE=SOURCE
    art.OUTPUT=output
    art.INDEX.clear()
    art.photo.cache_clear()
    output.mkdir(exist_ok=True,parents=True)
    # The western landing is in shadow in the Prague survey. Use an
    # unobstructed daytime photograph for the riser and slab exposures.
    image=art.rect('c9_6',[4,550,451,558],455,(940,20))
    art.add('thresholdStone','c9_6',image,'stone',.863,97)
    image=art.rect('c9_6',[17,575,438,599],455,(875,62))
    art.add('landingStone','c9_6',image,'stone',.716,96)

    # The original ambient shadows in the narrow ornament are retained.
    # Keep the calendar, figurines and vault on the same local UV grid.
    H=clock_frame()
    size=364
    xy=np.array([[size,0,size*3.6],[0,-size,size*21.4],[0,0,1]])
    src=art.photo('q8')
    matrix=xy@H@np.diag([960/src.shape[1],960/src.shape[1],1])
    image=cv2.warpPerspective(src,matrix,(round(size*7.2),round(size*11.23)),flags=cv2.INTER_LANCZOS4)
    art.add('clockFace','q8',image,'projection',1.035,95)

    # The curved wooden sounding board has a blue underside studded
    # with golden stars. Use the actual underside visible in q8.
    image=art.rect('q8',[[463,207],[531,209],[529,282],[463,272]],960,(259,223))
    art.add('vaultPaint','q8',image,'stone',1.08,95)
    image=art.rect('q8',[[342,121],[434,146],[434,163],[343,144]],960,(345,59))
    art.add('clockCopper','q8',image,'stone',1.03,96)
    # The photograph of the upper dial has no wire across its face.
    # The hands are shown as recorded, not as a live time display.
    image=art.rect('q2',[[132,32],[840,33],[895,766],[76,766]],960,(1396,1396))
    art.add('astrolabe','q2',image,'projection',1.005,97)
    image=art.rect('q0',[[274,1418],[498,1401],[494,1704],[280,1685]],960,(521,607))
    art.add('clockGate','q0',image,'projection',1.04,94)
    # Return the courses under the side cornices all the way to street level.
    image=art.rect('q0',[[142,1362],[223,1345],[226,1666],[136,1657]],960,(212,584))
    art.add('leftStones','q0',image,'projection',1.015,94)
    image=art.rect('q0',[[564,1348],[866,1304],[864,1735],[562,1721]],960,(556,714))
    art.add('rightStones','q0',image,'projection',.955,94)
    image=art.rect('q0',[[234,1423],[281,1415],[283,1681],[212,1671]],960,(129,537))
    art.add('gatePost','q0',image,'projection',1.08,94)
    import clock_paving
    art.add('clockPaving','q0',clock_paving.atlas(art.photo('q0')),'projection',1.,96)
    image=art.rect('q0',[[589,1311],[647,1296],[651,1511],[593,1506]],960,(152,391))
    art.add('clockStone','q0',image,'stone',1.02,94)
    image=art.rect('q6',[[403,145],[742,82],[784,558],[366,560]],960,(785,985))
    art.add('clockWall','q6',image,'projection',1.04,94)
    # Two further walls of IPR #80697. Controls in q15 follow the
    # actual Wölflin house cornice, two rows of windows and both doors.
    image=art.rect('q15',[[65,767],[414,843],[398,1276],[6,1268]],960,(830,1040))
    art.add('wolflin','q15',image,'projection',1.08,96)
    art.add('wolflinGate','q10',portal(),'projection',.762,96)
    image=art.rect('q15',[[434,891],[464,882],[466,1279],[409,1282]],960,(156,838))
    art.add('returnClock','q15',image,'projection',1.25,96)
    # Late Gothic chapel on the right of the clock. The lower courses,
    # dark bronze tablet and shields have separate photographed views.
    image=art.rect('q6',[[751,55],[913,32],[951,490],[782,501]],960,(559,1543))
    art.add('hallChapel','q6',image,'projection',1.015,96)
    image=art.rect('q15',[[668,1104],[709,1109],[726,1278],[679,1280]],960,(145,419))
    art.add('hallTablet','q15',image,'projection',1.43,96)
    # The second timepiece on the tower is a separate dial. The crop
    # uses the spring of the upper loggia and the central window's jambs.
    image=art.rect('q17',[[359,232],[523,312],[544,825],[337,768]],960,(548,1748))
    art.add('hallTower','q17',image,'projection',1.20,97)
    # The lower red arches are obscured by pedestrians. Retain the IPR
    # material there and use only the crested window and upper storey.
    image=art.rect('q19',[[84,774],[363,803],[363,1102],[25,1101]],960,(420,422))
    art.add('councilHouse','q19',image,'projection',.922,96)
    # Forecourts at both ends of Charles Bridge. Crop above occupied
    # ground level. The local stone strips cover the lower jambs.
    image=art.rect('b84',[[188,1228],[719,1228],[732,1758],[173,1758]],960,(611,591))
    art.add('oldBridgeGate','b84',image,'projection',1.29,97)
    image=art.rect('b84',[197,1001,373,1184],960,(252,261))
    # The white mortar in this early morning exposure is lit directly.
    # In the covered passage reduce that contrast to the shaded sample.
    image=np.clip(31+image.astype('f4')*.721,0,255).astype('u1')
    art.add('oldBridgeStone','b84',image,'stone',1.162,95)
    image=art.rect('b84',[[191,924],[703,921],[720,1282],[188,1282]],960,(536,373))
    art.add('oldTowerPlaque','b84',image,'projection',1.31,97)
    # Screen facing the Old Town, documented by Slyronit. The two
    # shield courses and saints on the upper scan share these controls.
    image=art.rect('bg1',[[129,749],[653,738],[661,1142],[94,1145]],960,(578,438))
    art.add('oldTownGate','bg1',image,'projection',1.432,97)
    image=art.rect('bg1',[[158,484],[651,457],[656,793],[127,803]],960,(615,384))
    art.add('oldTownSaints','bg1',image,'projection',1.434,97)
    # Both sets of projecting coats of arms in their actual order. The
    # arch aperture is cut geometrically before applying each exposure.
    image=art.rect('c137',[[557,963],[849,960],[891,1214],[544,1217]],960,(410,344))
    art.add('lesserGate','c137',image,'projection',1.359,96)
    image=art.rect('c127',[[39,54],[402,67],[412,133],[29,119]],465,(744,146))
    art.add('lesserShields','c127',image,'projection',1.31,96)
    image=art.rect('c127',[[124,290],[333,294],[348,437],[96,440]],465,(464,315))
    art.add('lesserInner','c127',image,'projection',1.44,96)
    image=art.rect('c161',[618,905,669,950],960,(117,102))
    art.add('lesserStone','c161',image,'stone',.886,94)
    image=art.rect('uLesser',[[429,1016],[778,1019],[789,1323],[421,1322]],1100,(720,626))
    art.add('lesserEntrance','uLesser',image,'projection',1.034,97)
    image=art.rect('uLesser',[[432,972],[778,972],[779,1069],[431,1069]],1100,(698,196))
    art.add('lesserCrests','uLesser',image,'projection',1.1,97)
    # Eastern front of the taller bridge tower above the single window.
    # The three Gothic blind canopies stand on the original scan.
    image=art.rect('c139',[[553,440],[774,454],[773,781],[552,766]],960,(288,412))
    art.add('malaArcade','c139',image,'projection',1.019,96)
    image=art.rect('uLesser',[[816,872],[1045,871],[1046,1048],[817,1048]],1100,(464,359))
    art.add('malaWindow','uLesser',image,'projection',1.148,97)
    image=art.rect('c134',[[329,1171],[729,1125],[734,1387],[321,1427]],960,(502,326))
    # Remove the amber cast of the lamp without changing the arrangement
    # of the stones. The window is entirely outside the sample.
    image=np.clip(image.astype('f4')*[1.30,1.148,1.036],0,255).astype('u1')
    art.add('malaCourse','c134',image,'stone',1.031,96)
    image=art.rect('c139',[[566,821],[727,828],[729,930],[564,929]],960,(278,234))
    art.add('malaLower','c139',image,'projection',.971,96)
    image=art.rect('uLesser',[782,908,914,1032],1100,(267,252))
    art.add('malaBand','uLesser',image,'stone',1.037,96)
    image=art.rect('c139',[[474,469],[548,436],[553,681],[477,691]],960,(122,281))
    art.add('malaSide','c139',image,'projection',1.00,95)
    # C127 preserves the door inside the gateway, hidden from the bridge.
    image=art.rect('c127',[[69,839],[201,906],[163,1184],[3,1219]],960,(185,366))
    art.add('malaDoor','c127',image,'projection',1.63,97)
    image=art.rect('uLesser',[9,856,114,941],1100,(213,177))
    art.add('judithCourse','uLesser',image,'stone',1.048,96)
    image=art.rect('uLesser',[[4,799],[424,808],[427,1145],[2,1142]],1100,(860,694))
    art.add('judith','uLesser',image,'projection',.994,97)
    # Mostecká 56/1, IPR 78694. Historic customs house attached to
    # Judith's tower. Both independent faces and the carved door are
    # taken from the actual property. Do not project the crowd in h0.
    image=art.rect('h5',[[52,260],[881,201],[919,636],[27,566]],960,(3136,1284))
    art.add('saskaWindows','h5',image,'projection',1.166,98)
    image=art.rect('h8',[[50,91],[357,95],[345,477],[55,474]],410,(719,897))
    art.add('saskaDoor','h8',image,'projection',1.113,98)
    image=art.rect('h6',[[155,182],[588,177],[590,512],[155,508]],960,(548,422))
    art.add('saskaSide','h6',image,'projection',.861,98)
    image=art.rect('h6',[[228,389],[282,389],[282,516],[228,516]],960,(91,210))
    art.add('saskaStone','h6',image,'stone',.83,97)
    image=art.rect('h3',[[741,845],[958,774],[956,994],[752,1023]],960,(292,287))
    art.add('malaBase','h3',image,'stone',1.17,98)
    # The fan paving outside the customs house. The first row and
    # both kerbs determine the perspective. Do not copy lamps or signs.
    image=art.rect('h5',[[225,627],[801,667],[789,719],[191,678]],960,(2320,450))
    low=cv2.GaussianBlur(image.astype('f4'),(0,0),53.4)
    image=122.*(image+15.)/(low+15.)
    art.add('mostecka','h5',image,'stone',1.,98)
    image=art.rect('h5',[[375,616],[815,649],[813,664],[370,631]],960,(1808,102))
    art.add('mosteckaCurb','h5',image,'stone',1.01,96)
    # Four adjacent frontages, including the projecting bay above
    # the shop and the north-facing portal of the Štorch house.
    for name,key,points,size,gain in [
        ('storch','a33',[[353,300],[412,276],[402,482],[340,478]],(158,409),1.122),
        ('balconyHouse','a33',[[416,276],[535,246],[531,480],[405,479]],(235,423),1.17),
        ('roseHouse','a19',[[355,662],[664,488],[674,1140],[344,1175]],(378,615),.767),
        ('greenHouse','a33',[[696,251],[859,245],[864,489],[688,485]],(248,399),1.074),
        ('cornerHouse','a33',[[868,246],[959,242],[959,486],[871,491]],(157,410),1.05),
    ]:
        image=art.rect(key,points,960,size)
        art.add(name,key,image,'projection',gain,96)
    art.finish()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=art.WEB/'details')
    args=parser.parse_args()
    if Path.cwd().is_relative_to(art.ROOT):
        raise SystemExit('Use the scratch directory to keep original photographs outside the repository')
    build(args.output)
