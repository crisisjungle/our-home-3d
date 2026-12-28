"""Get original perspective views from the Icelandic Natural Science Institute.
One manual selection, small area only. No tiles outside the Kirkjufell site.
The local q*.webp files are north-oriented previews, not orthomosaics.
"""
import json, subprocess, sys, urllib.parse, time
from pathlib import Path

DIR=Path('refs/air')
WFS='https://gis.natt.is/geoserver/wfs?'
def fetch(url,path):
    if path.exists(): return
    tmp=path.with_suffix(path.suffix+'.part')
    # Re-open with the current partial length after each interrupted fetch.
    # curl --retry can truncate hours of progress back to its initial offset.
    for retry in range(8):
        if retry:time.sleep(min(60,2**retry))
        code=subprocess.run(['curl','-fsSL','--speed-limit','4096','--speed-time','240',
                    '--max-time','14400','--max-filesize','315000000','-C','-',url,'-o',tmp])
        if not code.returncode:break
        if retry==7 or code.returncode not in (18,28,52,55,56,92):code.check_returncode()
    tmp.rename(path)
    print(path,path.stat().st_size,flush=True)

def metadata():
    DIR.mkdir(parents=True,exist_ok=True)
    photos={}
    for name,bounds in [('peak','-23.308,64.939,-23.307,64.94'),('falls','-23.313,64.926,-23.311,64.927')]:
        fn=DIR/(name+'.json')
        q=dict(service='wfs',version='1.0.0',request='GetFeature',outputFormat='application/json',
                typeName='kortasafn:loftmyndasafn_photo_points_fp',bbox=bounds+',EPSG:4326',srsName='EPSG:4326')
        fetch(WFS+urllib.parse.urlencode(q),fn)
        for v in json.loads(fn.read_text())['features']:
            p=v['properties']
            if p['url_full']:photos[p['heiti'].split('_')[-1]]=p
    return photos

if __name__=='__main__':
    photos=metadata()
    for code in sys.argv[1:]:
        key=code.lstrip('q')
        if code[0]=='q': fetch(photos[key]['url_qv_rot'],DIR/f'q{key}.webp')
        else: fetch(photos[key]['url_full'],DIR/f'original{key}.tif')

