"""Read a verified window of an original aerial negative over HTTP.

The NATT files used here have independent LZW-coded scanlines. Network
bytes are limited to the header and complete rows around the study area.
Window hints come from the rotated archive quicklooks. The final bounds
come from independent SIFT registration and must fit in the loaded rows.
"""
import json,re,subprocess,time,sys,warnings
from pathlib import Path
import numpy as np
from PIL import Image
import rasterio as rio
from air import DIR,metadata
from scan import prepare

ROWS={3374:(7800,12100),3375:(7570,11840),2983:(6170,11858),
      2984:(6610,11858),2990:(0,6880),2992:(0,7080),
      3390:(0,4992),3391:(0,5160),950:(0,6496)}
def window(url,path,start,stop):
    tmp=path.with_suffix('.range')
    heads=path.with_suffix('.http')
    attempts=0
    while start<stop:
        end=min(stop,start+4*1024*1024)
        tmp.unlink(missing_ok=True)
        cmd=['curl','-fsSL','--range',f'{start}-{end-1}','--connect-timeout','30','--max-time','810',
             '--speed-limit','4608','--speed-time','105','--max-filesize',str(end-start),
             '-D',heads,'-o',tmp,url]
        status=subprocess.run(cmd)
        response=heads.read_text() if heads.exists() else ''
        amount=tmp.stat().st_size if tmp.exists() else 0
        checked=re.search(rf'content-range:\s*bytes\s+{start}-{end-1}/[0-9]+',response,re.I)
        if checked and amount and amount<=end-start:
            with path.open('r+b' if path.exists() else 'wb') as f:
                f.seek(start)
                f.write(tmp.read_bytes())
            start+=amount
            print(path.stem,'bytes',start,'left',stop-start,flush=True)
            attempts=0
            tmp.unlink(missing_ok=True)
        else:
            attempts+=1
            if attempts>7:raise OSError(f'Range response mismatch for {url}: {start}-{end-1}, status {status.returncode}')
            time.sleep(min(45.,2.**attempts))
    heads.unlink(missing_ok=True)

def run(k):
    fn=DIR/f'original{k}.tif'
    Image.MAX_IMAGE_PIXELS=300_000_000
    if fn.exists():
        with Image.open(fn) as raw:prepare(k,raw)
        return
    a,b=ROWS[k]
    state=DIR/f'rows{k}.json'
    packed=DIR/f'rows{k}.tif'
    prefix=DIR/f'original{k}.tif.part'
    url=metadata()[str(k)]['url_full']
    if not packed.exists():
        if prefix.exists():prefix.replace(packed)
        elif (DIR/f'{k}.head').exists():packed.write_bytes((DIR/f'{k}.head').read_bytes())
        else:window(url,packed,0,150000)
    with Image.open(packed) as im:
        w,h=im.size
        assert im.mode=='L' and im.tag_v2[259]==5 and im.tag_v2[278]==1
        pos,count=im.tag_v2[273],im.tag_v2[279]
        assert 0<=a<b<=h and len(pos)==len(count)==h
    start,end=pos[a],pos[b-1]+count[b-1]
    if state.exists():
        saved=json.loads(state.read_text())
        if saved['rows']!=[a,b] or saved['interval']!=[start,end]:raise ValueError('Window changed')
    else:
        state.write_text(json.dumps(dict(url=url,rows=[a,b],interval=[start,end],header_start=0),indent=2)+'\n')
    print(k,'acquire',start,end,'remaining bytes',end-max(start,packed.stat().st_size),flush=True)
    window(url,packed,max(start,packed.stat().st_size),end)
    # RasterIO only touches verified rows. The all-zero surround is used
    # solely to preserve full-frame pixel coordinates during registration.
    full=np.zeros((h,w),'u1')
    with warnings.catch_warnings():
        warnings.simplefilter('ignore',rio.errors.NotGeoreferencedWarning)
        with rio.open(packed) as src:full[a:b]=src.read(1,window=rio.windows.Window(0,a,w,b-a))
    assert np.percentile(np.max(full[a:b],axis=1),5)>20
    prepare(k,Image.fromarray(full),valid_rows=(a,b))

if __name__=='__main__':
    for k in sys.argv[1:]:run(int(k))
