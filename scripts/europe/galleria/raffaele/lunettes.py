"""Two unwarped Dall'Orto frames in the rectilinear plate coordinates.

The window is in a vertical plane. Measure the lit edge, excluding bars.
Keep nave width, spring of the main cylinder and longitudinal centres
from the bay survey. The trim setback is ambiguous from a single view.
"""
import json
import numpy as np
from scipy.optimize import least_squares
from projection import here, rotation

data = json.loads((here / 'hall.json').read_text())


def plate(points, index):
    pose = np.array(data['source'][str(index)]['pose'])
    # Nave datum is three risers above street level.
    pose[1] -= .438
    q = (np.asarray(points) - pose[:3]) @ rotation(pose[3:]).T
    return (q[..., :2] / q[..., 2:] * pose[6] + pose[7:9]) * [1540/1360,2320/2048]


def bank(j, x, y, r, a, index):
    d = 20.109 + (j-4.5)*3.597
    pts = np.stack([np.full_like(a, -x), y+r*np.sin(a), -d-r*np.cos(a)], axis=-1)
    return plate(pts, index)


def row(x, h, i):
    p, q = plate([[-x,h,-14.76],[-x,h,-18.31]], i)
    return lambda a: p[1]+(q-p)[1]*(a-p[0])/(q-p)[0]


# Points on the clear edge of the glass, avoiding the two bars.
points = {
 (2,3): [[350,12],[350,50],[450,9],[468,39],[493,85],[506,121],
         [518,166],[523,208],[523,242]],
 (2,4): [[625,335],[633,308],[641,289],[655,285],[667,293],
         [680,307],[690,326],[702,363],[711,398],[717,435],[719,467]],
 (0,3): [[102,351],[103,326],[109,302],[116,284],[130,278],[142,280],
         [165,291],[182,306],[201,327],[213,344],[234,379],[248,411],
         [258,448],[265,482],[270,513]],
 (0,4): [[378,600],[383,563],[388,546],[406,548],[422,560],[436,578],
         [452,622],[463,653],[470,688]]
}


def distances(q,c):
    p=c[:-1]
    d=np.diff(c,axis=0)
    e=np.asarray(q)[:,None]-p
    u=np.clip(np.sum(e*d,axis=-1)/np.sum(d*d,axis=-1),0.,1.)
    return np.sqrt(np.min(np.sum((e-d*u[...,None])**2,axis=2),axis=1))


def edges(x, i):
    return np.concatenate([distances(q, bank(j, *x, np.linspace(0, np.pi, 73), k))
                           for (k, j), q in points.items() if k==i])


def rms(e):
    return np.sqrt(np.mean(e**2))


# The top edge of the cornice hides the sill. Hold its height fixed.
marks = {
    2: [[348,51],[394,103],[464,189],[522,247],[623,372],[686,435],[719,477]],
    0: [[104,364],[137,389],[204,452],[268,514],[377,615],[430,666],[466,700]]
}


def lip(x):
    return np.concatenate([row(x,7.789,i)(np.array(p)[:,0])-np.array(p)[:,1]
                           for i,p in marks.items()])


if __name__=='__main__':
    old = [3.498,7.807,1.218]
    initial = np.array([3.24,7.807,1.25])
    def residual(q):
        return np.r_[edges(q,2)/4.8,edges(q,0)/4.8,(q-initial)/[.139,.074,.129]]
    fit = least_squares(residual, initial, loss='soft_l1', f_scale=1.9)
    assert np.allclose(fit.x,[3.175,8.042,1.018],atol=.0006)
    print('Glass plane |x|, centre height, radius',fit.x.round(4))
    for i in [0,2]:
        e = edges(fit.x,i)
        print('I'+str(i), len(e), 'rim marks, 1540 px grid, RMS old / fitted',
              np.round([rms(edges(old,i)),rms(e)],2))
        assert rms(e)<8
    x = least_squares(lambda a:lip(a[0]),[2.8]).x[0]
    print('Cornice X, old / fitted RMS px', round(x,4), np.round([rms(lip(2.701)),rms(lip(x))],2))
    assert abs(x-(3.207-.3825))<.0001
