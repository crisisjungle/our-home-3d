"""Prepare a few native-resolution landscape frames with exact SfM times."""
import os,subprocess,json
from pathlib import Path
from PIL import Image
import numpy as np
from geo import Ground,decompose
from depth import centre

def frames():
    folder=Path('work/sfm')
    native=folder/'hd'
    native.mkdir(exist_ok=True)
    shots={'caio':(Path(os.environ['I'])/'aerial/Caio-Cezar-34476928.mp4',[1,7,13,18,23,27]),
           'caio2':(Path('refs/video/clips/Caio-34476925.mp4'),[1,9,18])}
    flight=json.loads((folder/'metric.json').read_text())
    selected=[]
    track={}
    for scene,(movie,indices) in shots.items():
        files=[native/f'{scene}_{i:03}.png' for i in indices]
        temp=native/f'{scene}_s%02d.png'
        if not all(v.exists() for v in files):
            select='+'.join(f'eq(n,{i-1})' for i in indices)
            subprocess.run(['ffmpeg','-threads','5','-nostdin','-loglevel','error','-y','-i',str(movie),
                '-vf',f"fps=1,select='{select}'",'-fps_mode','vfr','-threads','5',str(temp)],check=True)
            for j,f in enumerate(files):Path(str(temp)%(j+1)).rename(f)
        for v in flight['views']:
            name,frame=v['name'].split('_')
            if name!=scene:continue
            M=np.array(v['M'])
            center=centre(M)
            ray=M[2,:3]
            roll=decompose(M[:,:3]-np.array([[1200],[675],[0]])*ray)[2]
            f=flight['focal']
            p=[*center,*(center+650.*ray),2.*np.degrees(np.arctan(675./f)),-roll]
            track.setdefault(name,[]).append([round(float(z),7) for z in p])
            if int(frame[:3]) not in indices:continue
            file=files[indices.index(int(frame[:3]))]
            with Image.open(file) as im:
                assert im.size==(3840,2160)
            full=np.diag([1.6,1.6,1.])@M
            selected.append(dict(file=str(file),M=full.tolist(),kind='autumn',gain=1.,name=v['name'][:-4]))
    (folder/'hd.json').write_text(json.dumps(selected,indent=1)+'\n')
    (folder/'survey.json').write_text(json.dumps({key:[arr[0],arr[-1],2,arr] for key,arr in track.items()},indent=1)+'\n')
    return selected
def cross_check():
    """Reserve the frames for measuring the fixed model, never texture input."""
    native=Path('work/sfm/check')
    native.mkdir(parents=True,exist_ok=True)
    for clip in (20,24):
        times=json.loads(Path(f'refs/air14/data/time{clip}.json').read_text())
        movie=Path(f'refs/air14/clips/Caio-344769{clip}.mp4')
        assert all(t['frame']==14+30*i for i,t in enumerate(times))
        def source(t):
            return native/(Path(t['name']).stem+'.png')
        if not all(source(t).exists() for t in times):
            subprocess.run(['ffmpeg','-threads','5','-nostdin','-loglevel','error','-y','-i',str(movie),
                '-vf','fps=1','-threads','5',str(native/f'caio{clip}_%03d.png')],check=True)
        for t in times:
            with Image.open(source(t)) as im:
                assert im.size==(3840,2160)

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hold',action='store_true')
    if parser.parse_args().hold:cross_check()
    else:frames()

