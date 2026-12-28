"""Fetch only Prague map sheets and I3S nodes needed by the local scene.

Run from a temporary scratch directory, never from the source tree.
Derived datasets: data base © IPR Praha, CC BY 4.0.
"""
import concurrent.futures
from pathlib import Path
import math
import sqlite3
import subprocess
import xml.etree.ElementTree as ET
import json
from threading import Lock
from zipfile import ZipFile

IPR = 'https://www.arcgis.com/sharing/rest/content/items/'
SERVICE = ('https://tiles.arcgis.com/tiles/SBTXIEUGWbqzUecw/arcgis/rest/services/'
           'praha2023_merged_WM/SceneServer/layers/0/')
SOURCES = {
    'buildings': '7e6316e95cfe4f36ae06bbfb687bf34b',
    'bridges': 'ae7594eb61f347a39b97315a02445e21',
    'terrain': '4e61cff9fad14031868f60e12d2a06ac',
    'summer': '325519f7f44a4172bb0925e217be2ba7',
}
# n and e in Web Mercator are only used for conservative network culling.
# The final geometry is transformed to an azimuthal equidistant local CRS.
OX=6378137*math.radians(14.4115)
OY=6378137*math.log(math.tan(math.pi/4+math.radians(50.0865)/2))
K=math.cos(math.radians(50.0865))
SHEETS = ['BD3_Prah_7-1_mp','BD3_Prah_6-1_mp','TER_Prah_7-1_shp','TER_Prah_6-1_shp',
          'mosty_mp (Celá Praha)']
PHOTOS = ['Prah_7-1-'+a+b for a in '1234' for b in '1234']+['Prah_6-1-'+a+b for a in '13' for b in '13']
REGION = (-1280,-800,1280,800)
LANDMARKS = [(-784,-481,76,47),(-596,-161,48,37),(147,35,42,33),(-313,-75,50,45),
             (791,-135,45,36),(630,-67,43,44),(603,-156,35,38),(-26,-343,12,11)]


def parallel(func, values, workers=4):
    with concurrent.futures.ThreadPoolExecutor(workers) as pool:
        return list(pool.map(func,values))


def request(url):
    # Retry with a fresh stdout buffer. curl --retry on stdout can otherwise
    # concatenate an interrupted compressed tile and its replacement.
    for attempt in range(4):
        try:
            return subprocess.check_output(['curl','-fsSL','--compressed','--max-time','120',url])
        except subprocess.CalledProcessError:
            if attempt==3: raise


def surveys():
    refs = {}
    for name,key in SOURCES.items():
        xml = ET.fromstring(request(IPR+key+'/info/metadata/metadata.xml'))
        for rec in xml.findall('.//onLineSrc'):
            refs[rec.findtext('orName')] = rec.findtext('linkage')
    def download(key):
        url = refs[key]
        file = Path(('mosty' if key.startswith('mosty_') else key)+'.zip')
        if not file.exists():
            partial = file.with_suffix('.zip.part')
            for trial in range(4):
                r=subprocess.run(['curl','-fsSL','--max-time','1500','-C','-','-o',str(partial),url])
                if r.returncode==0:
                    with ZipFile(partial) as store:
                        if store.testzip() is not None:
                            raise ValueError(f'Corrupt archive {partial}')
                    partial.replace(file)
                    break
            else:
                raise OSError(f'Failed to download {key}')
        print(key,file.stat().st_size)
    parallel(download, SHEETS+PHOTOS, 3)


def bounds(n):
    obb=n['obb']
    e,north,_=obb['center']
    return (e-OX)*K,(OY-north)*K,math.hypot(*obb['halfSize'])*K


def visible(n,zone):
    x,z,r=bounds(n)
    return x+r>zone[0] and x-r<zone[2] and z+r>zone[1] and z-r<zone[3]


def keep_landmark(n):
    x,z,r=bounds(n)
    return any(abs(x-a)<w+r*.95 and abs(z-b)<h+r*.95 for a,b,w,h in LANDMARKS)


def keep_bridge(n):
    x,z,r=bounds(n)
    return -330-r*.9<x<160+r*.9 and abs(z-x*.21-2)<24+r*.8


def downtown(n):
    x,z,_=bounds(n)
    return (-975<x<-60 and -580<z<280) or (40<x<940 and -635<z<435)


def streets(n):
    x,z,_=bounds(n)
    return ((-933<x<-290 and -597<z<-46) or (-470<x<290 and -300<z<368)
            or (190<x<824 and -470<z<355))


def skyline(cache,base):
    def page(i):
        return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
    def children(nodes):
        todo=[i for n in nodes for i in n.get('children',[])]
        links={n['index']:n for data in parallel(page,sorted(set(i//64 for i in todo))) for n in data}
        return [links[i]for i in todo]
    def central(n):
        x,z,r=bounds(n)
        return abs(x)+r<1256 and abs(z)+r<774
    def ring(n):
        x,z,r=bounds(n)
        return abs(x)<2450 and abs(z)<2130
    def vista(n):
        x,z,r=bounds(n)
        return ((-1710<x<720 and -1450<z<-650) or (-1690<x<-1090 and -740<z<785))

    large=[n for n in base if not ring(n)]
    mid=children([n for n in base if ring(n)])
    fine=children([n for n in mid if vista(n)])
    return large+[n for n in mid if not vista(n) and not central(n)]+[n for n in fine if not central(n)]


def nearview(cache,districts):
    def page(i):
        return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
    def selected(n):
        x,z,r=bounds(n)
        return ((-655<x<-292 and -204<z<65) or
                (-310<x<-74 and -246<z<216) or
                (66<x<235 and -268<z<410) or
                (140<x<399 and 197<z<303) or
                (568<x<803 and -213<z<-21) or
                (320<x<408 and 222<z<356) or
                (-829<x<-613 and -498<z<-383))
    todo=[j for n in districts if selected(n) for j in n.get('children',[])]
    links={n['index']:n for data in parallel(page,sorted(set(i//64 for i in todo))) for n in data}
    return [links[i] for i in todo if selected(links[i])]



def refine_window(cache,areas,zone):
    """Retain near-view facades even when the node centre falls outside."""
    def page(i):
        return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
    def children(base):
        children=[j for n in base if visible(n,zone) for j in n.get('children',[])]
        links={n['index']:n for data in parallel(page,sorted(set(i//64 for i in children))) for n in data}
        return [links[i] for i in children if visible(links[i],zone)]
    fine=children(areas['city'])
    near=children(fine)
    close=children(near)
    current={n['index'] for n in areas['detail']+areas['closeup']}
    areas['closeup'] += [n for n in close if n['index'] not in current]


def outlook(cache):
    """The 44880 line of sight, stopping at the highest available LOD."""
    def page(i):
        return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
    todo=[0]
    targets=[]
    for d in range(17):
        pages=sorted(set(i//64 for i in todo))
        links={n['index']:n for data in parallel(page,pages) for n in data}
        children=[]; keep=[]
        for idx in todo:
            n=links[idx]
            x,z,r=bounds(n)
            t=(x-456)*(-.361)+(z-2216)*(-.933)
            s=(x-456)*.933-(z-2216)*.361
            if z+r<766 or t+r<-4 or abs(s)>.186*t+57+r*1.12: continue
            if d>=13 and (t>1160 or (d>=14 and t>580) or (d>=15 and t>264) or d>=16 or not n.get('children')):
                keep.append(n)
            else:children+=n.get('children',[])
        targets+=keep
        todo=children
    return targets


def inner(cache,already):
    def page(i):
        return json.loads(cache.download(f'nodepages/{i}?f=json'))['nodes']
    todo=[0]
    used={n['index'] for n in already}
    keep=[]
    for d in range(17):
        links={n['index']:n for data in parallel(page,sorted(set(i//64 for i in todo))) for n in data}
        more=[]
        for i in todo:
            n=links[i]
            x,z,r=bounds(n)
            t=(x-497)*(-.36)+(z-2331)*(-.933)
            s=(x-497)*.933-(z-2331)*.36
            if t+r<0 or t-r>152 or abs(s)>.21*t+14+r*1.10:continue
            if d==16:
                if i not in used:keep.append(n)
            else:more+=n.get('children',[])
        todo=more
    return keep


class MeshData:
    """Bounded, restartable cache in one SQLite file, checkpointed on close."""
    def __init__(self):
        self.db=sqlite3.connect('cache.sqlite',check_same_thread=False)
        self.lock=Lock()
        self.db.executescript('''
        PRAGMA journal_mode=WAL;
        PRAGMA wal_autocheckpoint=256;
        PRAGMA journal_size_limit=2097152;
        PRAGMA max_page_count=262144;
        CREATE TABLE IF NOT EXISTS data (id TEXT PRIMARY KEY, b BLOB NOT NULL);
        ''')
    def close(self):
        self.db.execute('PRAGMA wal_checkpoint(TRUNCATE)')
        self.db.close()
    def read(self,path):
        with self.lock:
            row=self.db.execute('SELECT b FROM data WHERE id=?',(path,)).fetchone()
        if row:return row[0]
        raise FileNotFoundError(f'{path} is absent. Run sources.py in this scratch directory.')
    def download(self,path):
        try:return self.read(path)
        except FileNotFoundError:pass
        body=request(SERVICE+path)
        if not body or (len(body)<1024 and b'"error"' in body):
            raise ValueError(f'Invalid mesh resource {path}')
        with self.lock:
            self.db.execute('INSERT OR REPLACE INTO data VALUES(?,?)',(path,body))
            self.db.commit()
        return body
    def levels(self):
        def page(i):
            return json.loads(self.download(f'nodepages/{i}?f=json'))['nodes']
        todo=[0]
        areas={}
        for d in range(17):
            pages=sorted(set(i//64 for i in todo))
            links={n['index']:n for data in parallel(page,pages) for n in data}
            visible_nodes=[links[i] for i in todo if visible(links[i],(-4060,-3940,4060,3940))]
            if d==10:areas['distant']=visible_nodes
            if d>=10:
                visible_nodes=[n for n in visible_nodes if visible(n,(-1450,-980,1350,980))]
            if d==13:
                areas['city']=[n for n in visible_nodes if visible(n,(-1390,-910,1390,910))]
            if d==14:
                areas['core']=[n for n in visible_nodes if downtown(n)]
                visible_nodes=[n for n in visible_nodes if keep_landmark(n) or keep_bridge(n)]
            if d>=15:
                visible_nodes=[n for n in visible_nodes if keep_landmark(n) or keep_bridge(n)]
                areas['fine' if d==15 else 'detail']=visible_nodes
            todo=[j for n in visible_nodes for j in n.get('children',[])]
        targets=[j for n in areas['core'] if streets(n) for j in n['children']]
        pages=sorted(set(i//64 for i in targets))
        links={n['index']:n for data in parallel(page,pages) for n in data}
        used={n['index'] for n in areas['fine']}
        areas['districts']=[links[i] for i in targets if i not in used and streets(links[i])]
        areas['closeup']=nearview(self,areas['districts'])
        refine_window(self,areas,(-143,-279,-64,-149))
        refine_window(self,areas,(-538,-532,-349,-429))
        areas['distant']=skyline(self,areas['distant'])
        areas['outlook']=outlook(self)
        areas['outlook']+=inner(self,areas['outlook'])
        return areas
    def populate(self):
        info=json.loads(request(SERVICE+'?f=json'))
        if info['version']!='praha2023-merged' or info['nodePages']['nodesPerPage']!=64:
            raise ValueError('The source mesh revision changed. Inspect it before rebuilding.')
        index=self.levels()
        Path('nodes.json').write_text(json.dumps(index))
        def add(n):
            resource=n['mesh']['geometry']['resource']
            for part in ['geometries/1','textures/0']:
                self.download(f'nodes/{resource}/{part}')
        for label,nodes in index.items():
            print(label,len(nodes),flush=True)
            parallel(add,nodes)


if __name__=='__main__':
    if Path.cwd().is_relative_to(Path(__file__).resolve().parents[3]):
        raise SystemExit('Change to a scratch directory outside the repository first.')
    cache=MeshData()
    try:cache.populate()
    finally:cache.close()
    surveys()
