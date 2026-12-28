"""Reproject fixed Santa Maria di Loreto landmarks from several viewpoints.

Image IDs match photographs.json except for the private QA capture at 5.72 s
of Storyblocks 352443172. Only its point observations are recorded here. The
camera assumes a pinhole, zero roll and a centred crop. This is a framing
check. It is not evidence that the building is geometrically exact.
"""
from pathlib import Path
import argparse
import json
import numpy as np
from scipy.optimize import least_squares
from rome_views import residual, VIEWS


def vertical(x, z, levels, points):
    return [[x,y,z,*p] for y,p in zip(levels,points) if p is not None]


def forum(loreto, nome, trajan):
    return (vertical(10,0,[43,41.279,37.53,36.217,32.312,30.42],loreto)
            + vertical(-7.09,65.7,[52,49.99,44.798,38.821],nome)
            + vertical(-28.05,31.75,[36.843,33.302,29.956,-5.1],trajan))


# Resolution, division of source pixel coordinates, starting camera (eye,
# yaw/pitch in radians and focal length in pixels), prior widths, and the
# x,y,z,u,v observations. Heights refer to named cornices and apertures.
PLATES = {
    'smdl37': ([960,1201],2,[-28.1,1.84,.519,-.021,.389,1143],[5,.9,2,.05,.086,140],
        [[10,43,0,988,131],[10,41.279,0,987,198],[7.29,32.312,0,982,452],
         [4.37,28.771,0,976,497],[1.915,24.88,0,975,590],[1.3,22.3,0,974,689],
         [.4,19.467,0,974,782],[0,.58,0,969,2268],[0,.21,-10,67,2316],
         [0,.21,10,1850,2316],[-.22,10.984,-10,194,1378],[-.22,10.984,10,1749,1378],
         [0,10.984,0,973,1376],[1.28,16.52,-1.069,902,1025],[1.28,16.52,1.069,1048,1025],
         [1.28,13.568,1.069,1047,1173],[-.349,7.851,0,974,1618],[-.35,6.712,0,971,1719],
         [0,5.36,-1.07,879,1825],[0,5.36,1.07,1057,1825]]),
    'smdl70': ([960,745],2,[62.3,1.693,9.88,-2.783,.31,1470],[5,.9,6,.205,.141,683],
        [[42.22,.15,7.28,584,1237],[42.97,.15,1.22,1050,1241],
         [42.22,12.34,7.28,593,397],[42.97,12.34,1.22,1050,413],
         [42.22,6.49,7.28,601,768],[42.97,6.49,1.22,1050,793],
         [42.58,3.736,4.27,831,944],[42.58,10.606,4.27,832,518],
         [10,43,0,693,69],[10,41.29,0,695,113],[10,37.42,0,694,194],[10,32.816,0,696,315],
         [29.93,12.32,7.43,452,738],[19.66,12.32,9.16,417,800]]),
    'smdl72': ([1000,1504],2,[-121,34.76,-79,.68,-.06,7596],[21,9,19,.081,.109,1399],
        [[10,43,0,976,352],[10,41.279,0,975,449],[10,37.55,0,978,660],[10,32.31,0,978,936],
         [10,30.6,0,977,1029],[21.43,26.834,-8.147,302,1195],[0,.32,-10,1070,2781],
         [20,.4,-10,186,2588],[0,.35,10,1681,2605],[0,10.98,-10,1066,2157],
         [0,10.98,10,1658,2101],[20,10.98,-10,228,2101],[0,6.717,0,1373,2329],
         [0,.57,0,1374,2642],[10,6.7,-10,636,2369],[10,.584,-10,635,2687]]),
    'd2_4': ([960,648],1,[16,1.84,-104,1.51,.205,1200],[5,1.25,16,.21,.12,114],
        forum([(540,40),(540,63),(540,106),(540,114),(540,167),(540,192)],
              [(716,120),(716,137),(716,173),(716,223)],[(919,182),(919,218),(922,267)])
        + [[20,0,-10,405,568],[20,10.984,-10,396,420],[0,10.984,-10,658,416],
           [0,0,-10,650,565],[10,.57,-10,529,559],[10,0,-10,527,566],
           [10,4.319,-10,527,503],[10,7.717,-10,528,444],[21.43,26.834,-8.147,397,213]]),
    'd2_6': ([960,640],1,[-2,1.84,-57,1.147,.32,680],[8,1.25,17,.12,.12,147],
        forum([(378,30),(378,51),(378,77),(378,93),(378,133),(378,148)],
              [(569,224),(569,236),(569,254),(568,292)],[(730,224),(731,251),(738,290)])
        + [[20,0,-10,156,548],[20,10.984,-10,157,373],[0,10.984,-10,486,368],
           [0,0,-10,487,550],[10,.57,-10,317,541],[10,4.319,-10,316,479],
           [10,7.717,-10,317,402],[21.43,26.834,-8.147,205,162]]),
    'vetC': ([960,727],1,[-87,23,-114,.783,-.071,919],[31,10,47,.14,.12,239],
        forum([(315,80),(315,92),None,(315,132),(315,169),(315,189)],
              [(638,42),(638,56),(638,93),(638,131)],[(692,119),(692,151),(692,195)])
        + [[0,.53,0,388,440],[0,.29,-10,343,457],[0,.23,10,432,427],[20,.25,-10,200,436],
           [0,10.984,-10,343,360],[0,10.984,10,432,345],[20,10.984,-10,199,348]]),
    'film352443172': ([640,360],1,[-134,41,-75,.67,-.11,990],[50,12,30,.14,.13,250],
        forum([(112,48),(112,59),None,(112,83),(112,114),(112,130)],
              [(458,0),(458,10),(458,37),(458,71)],[(407,74),(407,98),(407,135),(411,350)])
        + [[0,.58,0,137,319],[0,.38,-10,80,327],[0,.61,10,193,313],[20,.63,-10,35,312],
           [0,10.984,-10,80,259],[0,10.984,10,192,249],[20,10.984,-10,35,241],
           [21.43,26.834,-8.147,41,121]]),
}


def fit(key):
    size, divisor, guess, sigma, raw = PLATES[key]
    points = np.array(raw,dtype=float)
    points[:,3:] /= divisor
    # Projection alone can drive an eye below street level, particularly
    # when the source was architecturally corrected. Constrain the alley.
    bounds = ([-np.inf,1.42,-np.inf,-np.inf,-1.,100],
              [np.inf,2.9 if key=='smdl70' else np.inf,np.inf,np.inf,1.,np.inf])
    def errors(p):
        return np.r_[residual(points,size,p).ravel(), (p-guess)*4.6/np.array(sigma)]
    p = least_squares(errors,guess,bounds=bounds,loss='soft_l1',f_scale=7.5).x
    x,y,z,a,b,f = p
    rms = np.mean(np.sum(residual(points,size,p)**2,axis=1))**.5
    print(f'{key}: {len(points)} points, radial RMS {rms:.3f} px on {size[0]}x{size[1]}')
    pose = [x,y,z,x+100*np.cos(a),y+100*np.tan(b),z+100*np.sin(a),
            np.degrees(2*np.arctan(size[1]*.5/f))]
    camera = np.round(pose,4).tolist()
    if key=='d2_4':
        camera.append(2)
    return dict(key=key,id='loreto',size=size,camera=camera)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write',action='store_true')
    parser.add_argument('--plates',type=Path,help='temporary output including the video QA pose')
    args = parser.parse_args()
    frames = [fit(k) for k in PLATES]
    if args.plates:
        args.plates.write_text(json.dumps(frames))
    if args.write:
        views = {v['key']:v for v in json.loads(VIEWS.read_text())}
        views.update({v['key']:v for v in frames if not v['key'].startswith('film')})
        VIEWS.write_text('[\n  '+',\n  '.join(json.dumps(s,separators=(',',':')) for s in views.values())+'\n]\n')
