"""Put the two measured roof bays in the street datum.

The earlier FZ2 and FMc solves are still the local frames for the paving,
the lamp brackets, the underside of the arches and the figures. Here one
similarity per bay preserves those relative fits. Centre spacing stays 9.6 m.
The four courses are the rail over the little capitals, iron at the spring,
cusp of the steep slope and top of the finial. Read in the original colour
frames, before rectification. The angular picks are not survey elevations.
"""
import json
import subprocess

from survey import here, np, pose, project, least_squares

# Second element is the column, counted from left to right in ZN49.
# Work at 4x for the nearly frontal exposure.
front = []
for t, v, us in [
    (0, 1175, [2100, 2204, 2302, 2396, 2500, 2601]),
    (1, 1130, [2100, 2203, 2301, 2396, 2500, 2599]),
    (2, 1002, [2103, 2201, 2299, 2397, 2497, 2594]),
    (3, 903, [2106, 2202, 2297, 2397, 2493, 2590]),
]:
    front.extend((3, i-2.5, t, u/4, v/4) for i, u in enumerate(us))

# Only the unoccluded portion of each oblique row is marked. In ZN48
# adjacent ribs overlap towards the right hand end of each bay.
oblique = []
for j, zoom, us, gables, rail in [
    (1, 5, [3177, 3244, 3317, 3393, 3464], [1018, 977, 946, 900, 857],
     [1211, 1176, 1142, 1106, 1074]),
    (2, 6, [3191, 3256, 3321, 3388], [1557, 1518, 1481, 1447],
     [1760, 1730, 1697, 1668]),
    (3, 5, [2244, 2287, 2334, 2379], [1525, 1495, 1466, 1442],
     [1675, 1654, 1632, 1611]),
]:
    for i, (u, g, r) in enumerate(zip(us, gables, rail)):
        oblique.extend([(j,i-2.5,2,u/zoom,g/zoom), (j,i-2.5,0,u/zoom,r/zoom)])

# The seventh bay seen from the street is never used to fit the similarity.
east = []
for t, vs in enumerate([
    [1261, 1259, 1258, 1255, 1253, 1251],
    [1221, 1219, 1218, 1215, 1214, 1212],
    [1130, 1129, 1127, 1125, 1123, 1121],
    [1056, 1055, 1054, 1051, 1049, 1046],
]):
    for i, u in enumerate([1267,1331,1392,1457,1519,1583]):
        east.append((6,i-2.5,t,u/4,vs[i]/4))

previous = [1., -29.791, 25.835]


def residual(p, key, points):
    scale, z, sill = p
    span, i, tag, u, v = np.asarray(points).T
    t = tag.astype(int)
    xyz = np.stack([6.4+9.6*span-i*1.274*scale,
                    sill+scale*np.choose(t,[1.168,1.96,3.953,5.377]),
                    z+np.choose(t,[-.02,0.,-.096,0.])],1)
    return project(pose(key),xyz)-np.stack([u,v],1)


def fit():
    def delta(p):
        return np.r_[residual(p,'ZN49',front).ravel(), residual(p,'ZN48',oblique).ravel()]
    scale,z,y = least_squares(delta,previous,loss='soft_l1',f_scale=1.9).x
    return [round(scale,5),round(z,3),round(y,3)]


def report():
    q = fit()
    path = here.parents[3]/'web/europe/milan/north-datum.json'
    frame = json.loads(path.read_text())
    np.testing.assert_allclose(q,[frame[k] for k in ('scale','z','sill')],atol=1e-6)
    print('Scale, Z, terrace Y',q,'spacing %.4f m, foot %.4f m' % (1.274*q[0],q[2]-.475*q[0]))
    for key, data, limit in [('ZN49',front,2.),('ZN48',oblique,2.),('ZN20',east,5.)]:
        def rms(v):
            return np.linalg.norm(residual(v,key,data))/np.sqrt(len(data))
        print('%s  %d marks   %.2f -> %.2f px' % (key,len(data),rms(previous),rms(q)))
        assert rms(q)<limit

    # Compare non-collinear points in each bay against the actual runtime
    # camera. The similarity must not change a single local viewing ray.
    cmd = """import {lowerView,fromBay} from './web/europe/milan/north-frame.js'
import data from './scripts/europe/milan/lowerGallery.json' with {type:'json'}
console.log(JSON.stringify(data.map((a,i)=>[a,lowerView(a),[-2,0,2].map(x=>{
    const c=i?64:44.8,p=[c+x,27+.53*x,-28+.12*x*x]
    return [p,fromBay(p,c)]
})])))"""
    rows = json.loads(subprocess.check_output(['node','--input-type=module','-e',cmd],cwd=here.parents[3]))
    for before,after,checks in rows:
        assert before[3:]==after[3:]
        for a,b in checks:
            np.testing.assert_allclose((np.array(a)-before[1])*q[0],np.array(b)-after[1],atol=1e-9)


if __name__=='__main__':
    report()
