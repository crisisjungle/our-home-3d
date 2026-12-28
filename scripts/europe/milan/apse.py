"""Repack the three Duomo elevations without resampling the axial plate.

The other Milan material scripts take the /milan study folder. Preserve
that interface, while inclined.py and the DBT scripts use its parent.
"""
import argparse
from pathlib import Path
import subprocess
import sys

def main(path):
    path=path.resolve()
    if not (path/'study-axial/eastPlates.png').is_file():
        raise FileNotFoundError('Prepare study-axial/eastPlates.png with viscontiExterior.exteriorPlates() first')
    route=Path(__file__).resolve().parents[1]/'ambulatory/inclined.py'
    subprocess.run([sys.executable,'-B',str(route),str(path.parent)],check=True)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('path',type=Path)
    main(cli.parse_args().path)
