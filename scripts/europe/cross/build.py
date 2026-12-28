"""Reconstruct the bronze and stone inserts using the registered Commons files."""
from pathlib import Path
import argparse
import json
import numpy as np
from calibration import estimate
from materials import OUT, Photos, Mesh, Sheet, RECORDS
from figures import figures
from king import king
from ornaments import sheet
from credits import publish

def generate(cache,reference,output):
    photos=Photos(cache,reference)
    for key in RECORDS:
        photos.locate(key)
    output.mkdir(parents=True,exist_ok=True)
    _,views=estimate()
    art=sheet(photos,views[-1])
    art.export(output,'reliefs',93)
    (output/'regions.json').write_text(json.dumps(art.regions,indent=2)+'\n')
    atlas=Sheet(photos,4096,2048)
    mesh=Mesh()
    mesh.back=atlas.add('ke7L',(720,960),(158,697,204,807),(139,336),(1138,1353),label='body',finish='patina')
    mesh.back.rect=(0,0,1,1)
    figures(atlas,mesh)
    king(atlas,mesh)
    atlas.export(output,'figures',91)
    mesh.export(output)
    publish(output)

if __name__=='__main__':
    root=Path('/tmp/ai-runs/home/europe')
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--cache',type=Path,default=root/'domes/cross/im')
    cli.add_argument('--reference',type=Path,default=root/'reference')
    cli.add_argument('--output',type=Path,default=OUT)
    a=cli.parse_args()
    generate(a.cache,a.reference,a.output)
