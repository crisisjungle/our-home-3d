"""RoMa, hand-selected strips through the lower tier at Kirkjufellsfoss.
Crop rectangles are in 448 x 252 centre-crop units. Recompute coordinates
before matching to retain original resolution and avoid image resampling.
Only fixed rock, dry soil and stable landmarks will be used as geometry.
"""

from pathlib import Path
from itertools import combinations
from PIL import Image
from alcove_match import IMAGES, model, save, check

DIR=Path("work/basin15")
IMAGES = {**IMAGES, **{int(k): v for k,v in {"23":["refs/air14/candidates/g023.jpg","44270ff4453d38566bf15c59b5a443900a127663d712727d46a06a14adbe2cb8"],"35":["refs/orbits/others-35-url.jpg","2bec4bfc590fc35078d2f7df1a918bc9ee60895facc64508c0dd0edcb4240b75"],"105":["refs/air14/candidates/g105.jpg","5a9eb3f929dd9a49474f01c9c20a829b4790c17f33deff427c29ddbb1d025343"],"106":["refs/air14/candidates/g106.jpg","91446dc4073ee6c71bb2f5df674129d19c5233d3ce7da01e1a3c6c37c8ad5320"],"114":["refs/air14/candidates/g114.jpg","5a0a933f3a7e8b08e762d96d71ab4eb06f7c9101637a2902c5243134cc40121e"]}.items()}}
# Each crop includes a margin for the common surface on adjacent images.
# Left bank, centre shelf, north wall and far bank. In camera 105 the
# lower face is almost edge on, outside the two forward looking sets.
BAND={
    83: (12,61,317,217),84: (86,87,363,235),68:(61,21,406,180),
    35: (34,60,358,222),137: (33,46,409,214),23:(20,34,402,198),
    106: (3,47,412,235),114: (52,116,408,247),
    105:(1,110,228,224)
}
CENTRE={
    83:(90,86,256,189),84:(130,100,307,221),68:(132,44,312,144),
    35:(97,86,263,185),137:(107,75,282,191),23:(118,55,288,185),
    106:(79,67,300,215),114:(97,127,305,246),
    105:(49,119,207,199)
}
LEDGE={
    83:(123,94,209,153),84:(166,121,254,184),68:(176,45,270,110),
    35:(132,104,226,167),137:(129,67,243,144),23:(158,56,249,124),
    106:(117,93,225,163),114:(137,145,227,210)
}
def jobs():
    for name,d in [('band',BAND),('core',CENTRE),('ledge',LEDGE)]:
        for i,j in combinations(d,2):
            if name=='ledge' and not (i in (83,84,68,23) and j in (84,68,35,23,106,114)):continue
            if (i not in (83,84,68,23,106) and j not in (23,106)) or (j==105 and i not in(83,35,84,68,106)):continue
            yield f'{name}-{i}-{j}',i,j,d[i],d[j]

def bounds(k,r):
    with Image.open(IMAGES[k][0])as im:w,h=im.size
    return tuple(round((a-(126 if j%2 else 224))*w/448+(h if j%2 else w)/2)for j,a in enumerate(r))

if __name__=='__main__':
    import argparse
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument('--device',default='cpu',choices=['cpu','mps','cuda'])
    arg.add_argument('--only',nargs='*')
    opt=arg.parse_args()
    DIR.mkdir(exist_ok=True,parents=True)
    net=model(opt.device)
    for k,i,j,a,b in jobs():
        path=DIR/(k+'.npz')
        if (opt.only and k not in opt.only)or path.exists():continue
        save(net,path,check(*IMAGES[i]),check(*IMAGES[j]),bounds(i,a),bounds(j,b))

