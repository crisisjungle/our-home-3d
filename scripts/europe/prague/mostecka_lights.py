"""Select Prague public lighting statistics in the project's local frame.
Run in the temporary workspace. The archive is refreshed by the city and
is not a permanent snapshot. Verify changes against the local photographs.
"""
import csv
import io
import json
from pathlib import Path
from subprocess import run
from zipfile import ZipFile
from survey import convert

URL='https://opendata-storage.praha.eu/enoproxio/Verejne_osvetleni_MHMP.zip'


def posts(archive=Path('most/mhmp.zip')):
    if not archive.exists():
        archive.parent.mkdir(parents=True,exist_ok=True)
        run(['curl','-fsSL','--max-time','120',URL,'-o',str(archive)],check=True)
    with ZipFile(archive) as source:
        with source.open('exportVO.csv') as f:
            for row in csv.DictReader(io.TextIOWrapper(f,encoding='cp1250'),delimiter=';'):
                try:
                    x,z=convert(float(row['SOURADNICE_X']),float(row['SOURADNICE_Y']))
                except ValueError:
                    continue
                if -1280<x<1280 and -780<z<780:
                    yield [row['CISLO_SLOUP'],round(float(x),2),round(float(z),2),
                           row['DRUH_SLOUP'],row['NAZEV_SLOUP_UPRAVENO'].strip('* ').strip()]


if __name__=='__main__':
    data=list(posts())
    Path('most/posts.json').write_text(json.dumps(data,ensure_ascii=False))
    for row in data:
        k,x,z,kind,street=row
        if 'Mostecká' in street or -492<x<-321 and abs(z-.295*x-16)<9:print(*row)
