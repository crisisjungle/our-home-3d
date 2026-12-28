"""Acquire and verify six aerial negatives covering the southern crop.

The earlier crops of the same frames start at scan row 7000, north of the
ground in question. Preserve the originals and their published resolutions.
"""
from pathlib import Path
import sys
import subprocess
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor

HERE = Path(__file__).resolve().parent
SHOTS = json.loads((HERE/'negatives.json').read_text())['plates']


def fetch(args):
    folder, name, full = args
    record = SHOTS[name]
    info = record['tif' if full else 'webp']
    length = info['size']
    url = record['url_full' if full else 'url_qv_rot']
    path = folder/(name+('.tif' if full else '.webp'))
    if not path.exists():
        part = path.with_suffix(path.suffix+'.part')
        subprocess.run(['curl', '-fsSL', '--max-filesize', str(length), '--max-time', '300',
                        '--connect-timeout','20', '--retry', '2', '-C', '-', '-o', str(part),
                        '-A', 'KirkjufellSurvey/1.0 (public field research)', url], check=True)
        assert part.stat().st_size == length
        part.replace(path)
    assert path.stat().st_size == length
    with path.open('rb') as f:
        sha = hashlib.file_digest(f, 'sha256').hexdigest()
    assert sha == info['sha256']
    print(path.name, sha, path.stat().st_size, flush=True)


if __name__=='__main__':
    folder=Path(sys.argv[1])
    folder.mkdir(exist_ok=True, parents=True)
    jobs = [(folder, i, full) for full in (False, True) for i in SHOTS]
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(fetch, jobs))
