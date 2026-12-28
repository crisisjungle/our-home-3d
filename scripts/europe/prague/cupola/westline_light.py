"""Estimate the daytime backlighting of the westward IPR material.

Read small patches in the registered 2017 photograph and the same rays in
the municipal UV chart. The fit returns three RGB coefficients. It does not
change the atlas, move geometry, fit the camera, or save any image pixels.
Use optional 1440 x 548 browser captures to check the complete shader.
"""
import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.optimize import least_squares

from westline import AXES, RECT, F
from westline_check import SCENE, SIZE, SOURCE, solve, plate, axes, TIES
from projection import unproject

FRAME = np.array([1440,548])
# Rectangles are in V29 pixels. Last column is approximate distance
# westward in metres for the air term, from the surveyed surface.
FIT = [
    ('west tiles',122,241,139,244,1234), ('east tiles',148,246,161,249,1210),
    ('main tiles',165,247,178,250,1210), ('west tower',155,237,161,244,1230),
    ('east tower',179,238,185,245,1230), ('west wall',148,252,161,256,1210),
    ('east wall',166,253,178,258,1210), ('trunks',115,261,139,278,1080),
    ('tree',148,265,177,273,1145), ('foliage',30,236,56,247,1190),
]
CHECK = [
    ('left spire',156,225,160,235,1230), ('right spire',180,225,184,235,1230),
    ('wall',180,254,196,259,1200), ('roof',181,248,191,251,1210),
    ('roof 2',224,252,232,256,1170), ('roof 3',255,252,268,255,1120),
    ('trees',64,243,80,253,1100), ('wall 2',240,258,250,264,1170),
    ('row',282,259,293,266,1120), ('grass',186,266,207,275,1130),
    ('wall 3',118,246,140,249,1220),
]


def linear(rgb):
    s = rgb/255.
    return np.where(s<.04045,s/12.92,((s+.055)/1.055)**2.4)


def encode(rgb):
    s = np.clip(rgb,0,1)
    return np.where(s<.0031308,12.92*s,1.055*s**(1/2.4)-.055)*255.


def patch(img,rect):
    # Retain native sampling in both photograph and render.
    bounds = np.array(rect[1:5]).reshape(2,2)*img.size/FRAME
    return np.asarray(img.crop(tuple(np.rint(bounds).astype(int).ravel())))[:,:,:3].mean((0,1))


def survey(table,pose,axis,rect):
    _,x,y,u,v,west = rect
    xy = np.mgrid[y:v:.25,x:u:.25][::-1].transpose(1,2,0)+.125
    ray = unproject(pose,xy.reshape(-1,2)*SIZE/FRAME,axes)
    coord = ray@AXES
    uv = coord[:,:2]/coord[:,2:]*F-RECT[:2]
    idx = (uv.reshape(xy.shape)*4-.5).astype('f4')
    rgb = cv2.remap(table,idx,None,cv2.INTER_LINEAR)
    depth = west*(ray@axis)/coord[:,2]
    return linear(rgb.reshape(-1,3)),depth,np.array([(x+u)/2,(y+v)/2])


def exposure(c,depth,xy):
    # Daytime response at ~1.2 km. See sky.js and lens.js. The estimate
    # omits edge sharpening and MSAA, hence the separate WebGL checks.
    air = 1.-np.exp(-(.000168*depth)**2)
    c = c+(linear(np.array([211,225,234]))-c)*air[:,None]
    c = np.maximum(0,(c-.002)*1.035)
    c = np.maximum(.001,c)**1.065 * [.58,.619,.668]
    l = c@np.array([.2126,.7152,.0722])
    c = np.maximum(0,l[:,None]+(c-l[:,None])*1.109)
    rim = xy/FRAME*2-1
    return encode(c*(1.02-.059*(rim@rim)))


def fit(photo,table):
    pose,_ = solve(TIES,axes)
    axis,_,_,_,_ = plate(pose,axes)
    data = [(patch(photo,r),*survey(table,pose,axis,r)) for r in FIT]

    def residual(params):
        g = params.reshape(3,3)
        # Normalise the small ambient term before regularisation.
        ambient,diffuse,clay = g[0]*.025,g[1],g[2]
        errors = []
        for reference,c,z,xy in data:
            red = np.maximum(0,c[:,0]-c[:,1])
            light = np.maximum(0,c*diffuse+ambient+red[:,None]*clay)
            errors.append(exposure(light,z,xy).mean(0)-reference)
        prior = 3*(g-g.mean(axis=1,keepdims=True))
        return np.r_[np.array(errors).ravel(),prior.ravel()]

    answer = least_squares(residual,np.ones(9),loss='soft_l1',f_scale=8,bounds=(-.35,4.8))
    assert answer.success
    gains = answer.x.reshape(3,3)
    gains[0] *= .025
    print('Linear RGB, ambient / diffuse / red clay')
    print(np.round(gains,5))


def test(photo,capture):
    with Image.open(capture) as render:
        assert render.size==tuple(FRAME)
        for label,group in [('fit',FIT),('held out',CHECK)]:
            diff = np.asarray([patch(render,r)-patch(photo,r) for r in group])
            print(capture.name,label,len(group),'mean absolute RGB error (0-255)',
                  round(float(np.abs(diff).mean()),3))


if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--photo',type=Path,required=True,help='l29.jpg, original 8623 x 3281 pixels')
    p.add_argument('--atlas',type=Path,default=SCENE/'cupola/westline.webp')
    p.add_argument('--render',nargs='+',type=Path,default=[])
    args = p.parse_args()
    with Image.open(args.photo) as photo, Image.open(args.atlas) as atlas:
        assert photo.size==tuple(SOURCE)
        assert atlas.size==tuple(np.array(RECT[2:])*4)
        fit(photo,np.asarray(atlas))
        for capture in args.render:
            test(photo,capture)
