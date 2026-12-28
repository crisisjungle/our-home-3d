"""Build a small street material mask and local OSM furniture coordinates.

Run after domes/streets.py. Supply the original Overpass response or a path
in /tmp for a new download. The input query is in italian.ql. Both inputs are
© OpenStreetMap contributors, ODbL 1.0. See web/europe/place/CREDITS.txt.
"""
from pathlib import Path
import json,sys,subprocess,gzip,numpy as np,cv2 as cv
sys.path.insert(0,str(Path(__file__).parent/'domes'))
from streets import parts,local,rings
source=Path(sys.argv[1])
if not source.exists():
    query=Path(__file__).with_suffix('.ql')
    subprocess.run(['curl','-fsSL','--get','--max-time','180','--data-urlencode',
        'data@'+str(query),'https://overpass.openstreetmap.fr/api/interpreter','-o',source],check=True)
out=Path(__file__).resolve().parents[2]/'web/europe/place'
ground=json.loads((out.parent/'domes/piazzas.json').read_text())
imperial=json.loads(Path(__file__).with_name('imperiali.json').read_text())
bounds=dict(fiore=(-86,-87,239,88),agnese=(-96,-174,48,175),loreto=(-132,-55,122,123))
layout=dict(fiore=(8,8),agnese=(1984,8),loreto=(8,1088))
scale=6
furniture={k:[] for k in bounds}
for i in json.loads(source.read_bytes())['elements']:
    tags=i.get('tags',{})
    kind=tags.get('amenity')or tags.get('barrier') or tags.get('footway')or tags.get('highway')
    point=i['type']=='node'
    if point and kind=='crossing':continue # The full zebra is mapped as a way.
    lon=i['lon'] if point else parts(i)[0]['geometry'][0]['lon']
    label='fiore' if lon<12 else 'agnese' if lon<12.48 else 'loreto'
    info=dict(id=i['id'],kind=kind)
    if i['type']=='relation':
        outer=rings([local(label,t) for t in parts(i) if t['role']=='outer'])
        p=info['outer']=max(outer,key=len)
        info['inner']=rings([local(label,t) for t in parts(i) if t['role']=='inner'])
    else:
        p=local(label,{'geometry':[i]} if point else i)
        if kind=='fountain':info['outer']=p[:-1]
        else: info['line']=p
    if 'name' in tags:info['name']=tags['name']
    x,z=np.array(p).T
    X,Z,A,C=bounds[label]
    if min(x)>A or min(z)>C or max(x)<X or max(z)<Z:continue
    furniture[label].append(info)
def write(data):
    return '{\n'+',\n'.join('  "'+key+'":[\n    '+',\n    '.join(json.dumps(d,ensure_ascii=False,separators=(',',':')) for d in rows)+'\n  ]' for key,rows in data.items())+'\n}\n'
(out/'street-objects.json').write_text(write(furniture))
# R/G/B = dark basalt setts, gravel, asphalt. Absence of all three means
# dressed stone. A stores kerb shadow (below 128) or weathered paint.
atlas=np.zeros((2176,2880,4),dtype=np.uint8)
sets=(255,0,0,128)
stone=(0,0,0,128)
gravel=(0,255,0,128)
asphalt=(0,0,255,128)
colors={'sett':sets,'cobblestone':sets,'unhewn_cobblestone':sets,'asphalt':asphalt,
    'fine_gravel':gravel,'paving_stones':stone,'concrete':stone,'concrete:plates':stone}
for site,(x,z,r,s) in bounds.items():
    ox,oy=layout[site]
    w,h=(r-x)*scale,(s-z)*scale
    field=np.empty((h,w,4),np.uint8)
    fallback=stone if site=='fiore' else sets
    field[:]=fallback
    def pts(p):
        return np.int32(np.rint((np.array(p)-[x,z])*scale))
    def stroke(p,col,width):
        cv.polylines(field,[pts(p)],False,col,max(1,round(width*scale)),cv.LINE_AA)
    def outline(k,col):
        poly=[pts(ring) for ring in [k['outer']]+k['holes']]
        cv.fillPoly(field,poly,col)
    # Estimate only widths absent from the OSM records. Walkways laid over
    # a named square take the square's surface, not the default street type.
    defaults={'tertiary':11,'residential':6.7,'footway':2.1,'steps':3,
        'pedestrian':5.1,'service':4.8}
    ways=sorted(ground[site]['ways'],key=lambda k:-defaults.get(k['kind'],4.9))
    for k in ways:
        if k['surface'] not in colors:continue
        if site=='loreto' and k['id'].split('/')[-1] in imperial:continue
        width=k.get('width',defaults.get(k['kind'],4.9))
        line=k['line'];col=colors[k['surface']]
        if width>4.2:
            stroke(line,(*col[:3],54),width+.32)
        stroke(line,col,width)
    for a in ground[site]['areas']:
        if a['surface'] is not None:
            outline(a,colors.get(a['surface'],fallback))
    if site=='loreto':
        def way(i):return imperial[str(i)]['line']
        def segment(i):
            return next(a['line'] for a in furniture[site] if a['id']==i)
        # The six-lane route does not fit the default service-road
        # width. Way 203150441 v7 predates the metro construction.
        stroke(way(203150441),sets,21)
        stroke(way(166261117),sets,7.4)
        stroke(way(1544765581),sets,8.3)
        stroke(way(1544765580),sets,20.5)
        # Enclose the whole arc of the pavement below the Vittoriano,
        # rather than surfacing just the line where pedestrians walk.
        for outlinePath in [segment(124808548)+[[-204,-107]],segment(140031957)[:12]+[[-53,-85],[-91,-78]]]:
            cv.fillPoly(field,[pts(outlinePath)],stone)
        for i,width in [(1119342183,2.5),(1297716847,2.7),(836548365,3.2),(130193811,4.)]:
            stroke(way(i),stone,width)
        # Sidewalk at Palazzo delle Assicurazioni Generali, the round
        # church, and the stone frame around the garden in the old still.
        stroke([[114,-36.7],[48.52,-47.19],[41.94,-4.42],[52.97,3.8]],stone,4.32)
        stroke([[1.89,-12.56],[20.38,-12.28],[40.12,-1.51]],stone,2.93)
        stroke(way(60616316),stone,4.53)
        # Light transverse courses are flush, not white paint. Photographs
        # 2014/2018 also show a second arc in the basalt beside the walk.
        arc=np.array(way(836548365))[11:26]
        normal=(arc-[-62.3329,-62.8149])/57.606
        stroke(arc-6.8*normal,stone,.59)
        for path in [[[-107.74,-37.61],[-97.89,-17.88]],
                     [[-20.11,-51.86],[-26.31,-16.75]],
                     [[-6.26,-55.46],[-13.36,-12.76]],
                     [[-52,-49.02],[-45.99,-15.1]]]:
            stroke(path,stone,.67)
        # On the forum side the upper paths are pale slabs, bordered
        # by gravel at the umbrella pines and access stairs.
        for i in [836548338,43573821,836548340]:
            stroke(way(i),stone,4.61)
        for u,v in [([-21.77,-8.44],[-17.1,-8.75]),([-27.61,-17.17],[-18.31,-12.86])]:
            stroke([u,v],stone,.51)
    # The crossing at the end of the archaeological precinct and the
    # mapped edges of raised pavements. Lines that run out of the plot are
    # clipped by OpenCV without extending the real street.
    for a in furniture[site]:
        if a['kind']=='kerb':stroke(a['line'],(0,0,0,80),.23)
        if a['kind']!='crossing':continue
        line=np.array(a['line'])
        for v,t in zip(line[:-1],line[1:]):
            L=np.linalg.norm(t-v)
            if L<.5 or L>23:continue
            d=(t-v)/L; n=d[::-1]*[1,-1]*1.56
            for j in range(round(L)):
                p=v+d*(j+.5)
                if not x+.3<p[0]<r-.3 or not z+.3<p[1]<s-.3:continue
                corners=[p+n-d*.225,p+n+d*.225,p-n+d*.225,p-n-d*.225]
                cv.fillPoly(field,[pts(corners)],(80,0,175,246),lineType=cv.LINE_AA)
    # Local edge guard for mip levels. Four metre insets on the atlas keep
    # Florence's paving from bleeding across the two Roman maps.
    atlas[oy-6:oy+h+6,ox-6:ox+w+6]=np.pad(field,((6,6),(6,6),(0,0)),mode='edge')
    print(site,w,h,len(ground[site]['areas']),len(ways),len(furniture[site]))
(out/'materials.gz').write_bytes(gzip.compress(atlas.tobytes(),mtime=0))
