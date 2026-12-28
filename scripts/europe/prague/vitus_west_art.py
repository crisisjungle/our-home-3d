"""Registered architectural materials for the western entrance of St Vitus.

Work outside the repository. Run with --fetch first if the source JPEGs from
the manifest are not already in the scratch directory. The paintings remain
attributed to the individual Commons files. No image is produced via synthesis.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import time
import cv2
import numpy as np

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
VITUS=ROOT/'web/europe/prague/vitus'
MEDIA=json.loads((HERE/'vitus_west_media.json').read_text())
LICENSES={'CC BY-SA 4.0':'https://creativecommons.org/licenses/by-sa/4.0/',
          'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/',
          'CC BY-SA 3.0':'https://creativecommons.org/licenses/by-sa/3.0/',
          'CC BY 3.0':'https://creativecommons.org/licenses/by/3.0/',
          'CC BY-SA 2.0':'https://creativecommons.org/licenses/by-sa/2.0/',
          'CC BY 2.0':'https://creativecommons.org/licenses/by/2.0/',
          'CC0':'https://creativecommons.org/publicdomain/zero/1.0/'}


def fetch_and_verify(records,fetch):
    if Path.cwd().is_relative_to(ROOT):
        raise SystemExit('Run from a scratch directory such as /tmp/ai-runs/home/europe/prague')
    for key,data in records.items():
        file=Path(data['file'])
        if fetch and not file.exists():
            file.parent.mkdir(parents=True,exist_ok=True)
            temp=file.with_suffix('.part')
            subprocess.run(['curl','--fail','--location','--silent','--show-error','--max-time','60',
                            '--user-agent','PragueChurchReference/1.0 (architectural research)',
                            data['url'],'-o',str(temp)],check=True)
            temp.replace(file)
            time.sleep(6)
        if not file.is_file() or hashlib.sha256(file.read_bytes()).hexdigest()!=data['sha256']:
            raise SystemExit(f'Missing or changed {key} · {file}. Check the original plate before resampling.')


def photo(records,key):
    d=records[key]
    pic=cv2.imread(d['file'])
    if tuple(pic.shape[1::-1])!=tuple(d['size']):
        raise ValueError('Source dimensions differ from control frame '+key)
    return pic


def emit(folder,records,plates,title):
    out=VITUS/folder
    out.mkdir(exist_ok=True)
    lines=['// Generated using scripts/europe/prague/vitus_'+folder+'_art.py']
    registry=[]
    labels=[title,'']
    for key,source,kind,desc,img,quality in plates:
        path=out/(key+'.webp')
        if not cv2.imwrite(str(path),img,[cv2.IMWRITE_WEBP_QUALITY,quality]):
            raise ValueError(path)
        lines.append("import "+key+" from './"+key+".webp'")
        registry.append(f"  {key}: [{key},'{kind}'],")
        d=records[source]
        labels.extend([f'{path.name} · {desc}',f"{d['author']} · {d['license']}",
                       d['source'],LICENSES[d['license']],''])
        print(path.name,img.shape[:2],path.stat().st_size)
    lines.extend(['','export const '+folder+'Plates={',*registry,'}',''])
    (out/'index.js').write_text('\n'.join(lines))
    (out/'CREDITS.txt').write_text('\n'.join(labels))


def west():
    # G1 is perspective-corrected but retains a small aspect change. Select
    # eight equally-spaced rosette centres in addition to the central aperture,
    # then normalise the radii separately. Pixel coordinates below are on G1
    # at 1280 px width. The JPEG used in the final plate is 3840 px wide.
    g=photo(MEDIA,'g1')
    u,v=np.meshgrid(np.linspace(-5.2,5.2,1102),np.linspace(31.62,18.64,1352))
    t=(v-23.84)/5.2
    x=633+2.8*t+50.30*u
    y=1643-242.4*t-.009*(x-633)
    rose=cv2.remap(g,(x*3).astype('f4'),(y*3).astype('f4'),cv2.INTER_LANCZOS4)
    # Exact crop rectangle shared by the individual pipe and glass UVs.
    pipes=photo(MEDIA,'o0')[20:1020,390:1526]
    bust=photo(MEDIA,'o8')[1367:1535,1040:1150]
    emit('west',MEDIA,[
        ('roseSpandrel','g1','glass','Rectified Creation rose, spandrel lights and lower trefoils',rose,93),
        ('grenPipes','o0','pipe','Individual pipe and crystal reflections, cropped and cylindrical projection',pipes,93),
        ('loftBust','o8','image','Stone bust above the western arch, cropped and projected on its niche',bust,92),
    ],'St Vitus Cathedral, Prague · west gallery. Adapted materials under each indicated licence.')


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--fetch',action='store_true')
    fetch_and_verify(MEDIA,ap.parse_args().fetch)
    west()
