"""Fetch only the attributed, missing Wikimedia Commons files. Stop on
changed digest or HTTP error. Keep the masters outside the source tree.
"""
from pathlib import Path
import argparse
import hashlib
import subprocess
import time
from materials import Photos, RECORDS

def fetch(cache,reference):
    cache.mkdir(parents=True,exist_ok=True)
    photos=Photos(cache,reference)
    for key,meta in RECORDS.items():
        try:
            photos.locate(key)
            continue
        except FileNotFoundError:
            pass
        print('Wikimedia Commons',key,flush=True)
        image=subprocess.check_output([
            'curl','--silent','--show-error','--fail','--location','--max-time','90',
            '--user-agent','PragueArchitectureStudy/1.0 (local reproducer; Wikimedia Commons)',
            meta['thumbnail']])
        if hashlib.sha256(image).hexdigest()!=meta['sha256']:
            raise ValueError(f'{key} has changed, inspect {meta["page"]} before re-tracing')
        (cache/(key+'.jpg')).write_bytes(image)
        time.sleep(2)
    print('Verified',len(RECORDS),'original image digests.')

if __name__=='__main__':
    root=Path('/tmp/ai-runs/home/europe')
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=root/'domes/cross/im')
    cli.add_argument('--reference',type=Path,default=root/'reference')
    opts=cli.parse_args()
    fetch(opts.cache,opts.reference)
