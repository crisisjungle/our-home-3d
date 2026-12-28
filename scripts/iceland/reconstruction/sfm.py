"""Recover a single pinhole flight from two overlapping 4K drone clips.

From the external data directory, use ffmpeg -i INPUT -vf fps=1,scale=2400:-2
-q:v 2 work/{caio,caio2}/input/%03d.jpg (clip IDs 34476928, 34476925).
Stationary cloudbanks would produce a second, incorrect rigid reconstruction,
so most of the upper sky is masked and sky features are rejected during georef.
"""
from pathlib import Path
import cv2
import numpy as np
import pycolmap as c
import sys

def prepare(run,step=1):
    frames=run/'frames'
    frames.mkdir(parents=True,exist_ok=True)
    cv2.setNumThreads(4)
    clahe=cv2.createCLAHE(clipLimit=2.3,tileGridSize=(17,9))
    for scene in ('caio','caio2'):
        for f in sorted(Path('work',scene,'input').glob('*.jpg'))[::step]:
            target=frames/(scene+'_'+f.name)
            if target.exists():continue
            im=cv2.imread(str(f),0)
            assert im.shape==(1350,2400)
            im=clahe.apply(im)
            cv2.imwrite(str(target),im,[cv2.IMWRITE_JPEG_QUALITY,98])
    return frames

def run(folder,step):
    frames=prepare(folder,step)
    db=folder/'photo.db'
    out=folder/'map'
    out.mkdir(exist_ok=True)
    if not db.exists():
        cam=c.ImageReaderOptions(camera_model='SIMPLE_PINHOLE',camera_params='1974.05,1200,675')
        fe=c.FeatureExtractionOptions(use_gpu=False,num_threads=6)
        fe.sift.max_num_features=6200
        fe.sift.peak_threshold=.005
        c.extract_features(db,frames,camera_mode=c.CameraMode.SINGLE,reader_options=cam,
                           extraction_options=fe,device=c.Device.cpu)
        match=c.FeatureMatchingOptions(use_gpu=False,num_threads=7)
        c.match_exhaustive(db,matching_options=match,device=c.Device.cpu)
    opts=c.IncrementalPipelineOptions(num_threads=7,min_model_size=6,min_num_matches=35,
                                       random_seed=821,ba_refine_focal_length=True,ba_refine_extra_params=False)
    opts.mapper.init_min_tri_angle=4.0
    opts.mapper.filter_min_tri_angle=1.0
    opts.mapper.filter_max_reproj_error=2.3
    opts.mapper.ba_local_min_tri_angle=3.
    results=c.incremental_mapping(db,frames,out,options=opts)
    for idx,recon in results.items():
        print(idx,recon.summary(),list(recon.cameras.values()))
    if not results:raise ValueError('no viable reconstruction')

if __name__=='__main__':
    run(Path(sys.argv[1] if len(sys.argv)>1 else 'work/sfm'),int(sys.argv[2]) if len(sys.argv)>2 else 1)

