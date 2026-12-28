"""Western courtyard. D80, D55 and D162 are separate photographs.

W is in the local cathedral frame, in metres. The western wall depths
are from the 2023 municipal survey at the photographic controls of
vitus.py. The original IPR tower baseline is retained. Pixel centres
below are half size. Cameras and residuals written to vitusPortal.json
are full size. Only the registered public viewpoint is constrained,
so a scaffold or a lorry never enters the calibration as a landmark.
"""
import json
import numpy as np
from vitus_square import MEDIA,record,solve,HERE,world

W={
    'tL':[-3.3898, 103.309, -10.84],
    'tR':[-3.4998, 103.309, 10.7],
    'tl':[-3.1606, 94.054, -10.84],
    'tr':[-3.3599, 94.054, 10.7],
    'crown':[-5.6204, 89.4, -0.0667],
    'plL':[-5.5903, 83.8667, -10.7333],
    'plR':[-5.6931, 83.8667, 10.8],
    'medal':[-5.6409, 85.7333, -0.0667],
    'sL':[-7.094, 89.577, -14.62],
    'sR':[-7.467, 89.533, 14.506],
    's2L':[-7.193, 89.52, -7.282],
    's2R':[-7.457, 89.512, 7.01],
    'gL':[-5.511, 86.1333, -10.7333],
    'gR':[-5.6725, 86.1333, 10.8],
    'bL':[-4.1201, 78.4667, -10.8],
    'bR':[-4.0048, 78.4667, 10.8],
    'bottomL':[-3.91, 73.105, -10.84],
    'bottomR':[-3.91, 73.105, 10.7],
    'rose':[-3.6084, 97.0833, -0.0833],
    'roseL':[-4.1327, 97.0417, -5.7917],
    'roseR':[-4.0869, 97.0417, 5.625],
    'roseT':[-3.6878, 102.5833, -0.0833],
    'roseB':[-3.6915, 91.375, -0.0833],
    'gable':[-4.1521, 106.0417, -0.0833],
    'doorL':[-3.8692, 78.4706, -2.1765],
    'doorR':[-3.8931, 78.4706, 2.0588],
    'tight':[-3.946, 82.4706, -0.0588],
    'angL':[-3.839, 80.3529, -1.8824],
    'angR':[-3.8082, 80.3529, 1.7059],
    'doorM':[-4.0873, 78.4412, -0.0588],
    'spN':[-0.15, 153.54, -10.94],
    'spS':[-0.17, 153.68, 10.72],
    'crest':[-3.31, 126.68, 0.01],
}
D80={
    'spN':[344, 88],
    'spS':[593, 86],
    'crest':[469, 205],
    'tL':[249, 441],
    'tR':[694, 437],
    'tl':[214, 597],
    'tr':[726, 591],
    'rose':[472, 532],
    'roseL':[346, 524],
    'roseR':[598, 524],
    'roseT':[471, 440],
    'roseB':[471, 631],
    'gable':[470, 391],
    'crown':[471, 636],
    'plL':[142, 790],
    'plR':[803, 780],
    'medal':[471, 728],
    'sL':[42, 619],
    'sR':[896, 609],
    's2L':[256, 618],
    's2R':[686, 612],
    'gL':[158, 724],
    'gR':[788, 719],
    'bL':[133, 964],
    'bR':[816, 958],
    'bottomL':[89, 1145],
    'bottomR':[857, 1141],
    'doorL':[405, 964],
    'doorR':[542, 962],
    'doorM':[474, 964],
    'tight':[474, 838],
    'angL':[414, 905],
    'angR':[532, 904],
}
D55={
    'spN':[396, 43],
    'spS':[574, 39],
    'crest':[476, 115],
    'tL':[281, 281],
    'tR':[638, 280],
    'tl':[235, 402],
    'tr':[672, 404],
    'rose':[456, 357],
    'roseL':[348, 351],
    'roseR':[565, 354],
    'roseT':[462, 284],
    'roseB':[447, 440],
    'gable':[465, 244],
    'crown':[444, 452],
    'plL':[130, 585],
    'plR':[741, 592],
    'medal':[433, 537],
    'sL':[84, 429],
    'sR':[814, 429],
    's2L':[260, 430],
    's2R':[619, 430],
    'gL':[155, 528],
    'gR':[730, 535],
}
D162={
    'spN':[404, 70],
    'crest':[454, 103],
    'tL':[314, 278],
    'tR':[589, 198],
    'tl':[297, 376],
    'tr':[613, 299],
    'rose':[440, 304],
    'roseB':[425, 365],
    'gable':[441, 213],
    'crown':[415, 375],
    'plR':[646, 423],
    'medal':[410, 441],
    'sR':[697, 281],
    's2L':[278, 392],
    's2R':[531, 324],
    'gR':[632, 384],
    'tight':[419, 515],
}
INITIAL={
    'd80':[-25.68, 74.2, -0.03, 3.15, 0.482, -0.008, 672.0, 750.0],
    'd55':[-26.05, 74.307, 2.53, 3.081, 0.827, 0.047, 621.0, 323.0],
    'd162':[-23.54, 74.07, 10.61, 2.77, 0.687, 0.01, 495.0, 359.0],
}

MARKS={'d80':D80,'d55':D55,'d162':D162}

def portal(key):
    w,h=MEDIA[key]['size']
    control={k:(W[k],px)for k,px in MARKS[key].items()}
    # An unconstrained D55 solve is 0.6 m behind palace 70087. Enforce
    # a positive margin in front of its IPR plane, x=-26.75 at z=2.56.
    sig=[.015,.096,4.,.2,.197,.051,115.,72.] if key=='d55' else [
        5.2,.238,5.,.122,.122,.047,94.,56.]
    q,p,rms,e=solve((w/2,h/2),INITIAL[key],sig,lambda p:control,tolerance=3.74)
    q[6:8]*=2
    return q,p,rms*2,e*2

WALK={
    'd80':([-855.497556,74.337044,-458.81189],[-4.,88.,-.08],78.),
    'd55':([-854.59166,74.346784,-456.3755],[-3.5,100.6,-.08],66.),
    'd162':([-851.026905,74.372701,-449.124854],[-4.2,97.1,-.08],72.)
}

if __name__=='__main__':
    views={}
    for key, (eye,target,fov)in WALK.items():
        walk={'eye':eye,'target':np.round(world(target),7).tolist(),'fov':fov}
        views[key]=record(key,lambda:portal(key),MEDIA[key]['size'],walk,local=True)
        if key=='d162':views[key]['night']=1
    (HERE/'vitusPortal.json').write_text(json.dumps(views,ensure_ascii=False,indent=2)+'\n')
