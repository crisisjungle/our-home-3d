"""Register three frames with IPR landmarks in our local coordinate system.

Only measurements are stored. The third-party video frames stay out of the
deliverable. Angles and residuals are for a 1024x576 rectilinear image.
"""
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

POINTS = {
    'south':[-788.2,165.92,-461.8], 'west':[-828.4,153.87,-457.36], 'west2':[-836.08,153.87,-477.76],
    'cross':[-783.04,150.84,-485.92], 'apse':[-742.84,127.26,-501.04],
    'white':[-625.5,108.7,-520.0], 'white2':[-633,108.7,-538], 'black':[-462.,94.36,-596.5],
    'green':[-447.5,68.8,-253.0], 'house':[-79.27,22.34,-207.77], 'house2':[-78.22,22.34,-256.9],
    'ridge':[-86.95,26.44,-215.86], 'ridge2':[-86.35,26.86,-249.44], 'river':[-78.2,.2,-211.],
    'obeliskL':[-817.99,88.936,-416.25], 'obeliskR':[-817.07,88.936,-415.43],
    'obeliskTip':[-817.12,90.936,-416.30], 'clock':[-794.6,121.40,-461.2],
    'victory':[-583,62.85,96.73], 'nikola':[-576.8,77.6,-161.95], 'nikclock':[-563.38,76.59,-148.52],
    # Profile, cornice and chimney points read from the southern IPR tiles.
    'cupola1':[191.11, 38.49, 1459.77],
    'waterTower':[-157.05, 32.15, 1157.09],
    'leftGable':[303.77, 37.04, 1877.71],
    'rightGable':[354.58, 37.16, 1872.04],
    'whiteGable':[371.71, 29.5, 2017.41],
    'creamGable':[396.51, 31.97, 2012.77],
    'greyPeak':[426.87, 29.59, 2074.53],
    'redGable':[387.7, 28.65, 2039.69],
    'dormerA':[325.59, 32.03, 2020.47],
    'dormerB':[344.16, 31.72, 1994.47],
    'whiteStack':[364.62, 33.61, 2014.32],
    'stack1':[444.48, 35.6, 2213.93],
    'stack2':[446.18, 35.68, 2210.08],
    'stack3':[452.84, 35.8, 2217.64],
    'stack5':[433.63, 32.32, 2152.63],
}

# Mixkit clip ID, frame number (starting from zero), seconds, screen-space
# observations, initial parameter vector and soft prior standard deviations.
VIEWS = {
    'ref11167':(92,3.680,
        dict(south=[584,184],west=[286,60],west2=[159,162],clock=[551,459],
             obeliskL=[705,446],obeliskR=[747,443],obeliskTip=[719,402]),
        [-828,74.2,-410,30,47,0,826],[8,.4,6,18,12,1.5,175]),
    'ref27452':(18,.601,
        dict(south=[353,36],west=[317,66],cross=[401,64],apse=[459,102],
             white=[604,109],white2=[632,111],black=[979,109],
             house=[443,234],house2=[755,237],ridge=[488,207],ridge2=[709,211],river=[448,409]),
        [113,8,-120,-66,3,0,1900],[100,8,100,14,6,.8,800]),
    'ref44880':(118,4.72,
        dict(south=[304,121],west=[264,129],cross=[319,133],apse=[366,159],
             white=[489,173],black=[681,191],nikola=[381,206],nikclock=[395,205],victory=[241,226],green=[568,214],
             cupola1=[609, 266],
             waterTower=[50, 275],
             leftGable=[398, 295],
             rightGable=[733, 297],
             whiteGable=[468, 388],
             creamGable=[707, 369],
             greyPeak=[830, 433],
             redGable=[534, 413],
             dormerA=[63, 362],
             dormerB=[321, 358],
             whiteStack=[416, 348],
             stack1=[336, 480],
             stack2=[411, 476],
             stack3=[488, 480],
             stack5=[595, 462]),
        [456,49.6,2216,-21.17,-.91,-.68,3130],[100,16,150,8,5,.9,360]),
}


def project(params,points):
    x,y,z,az,el,roll,focal=params
    a,b,r=np.radians([az,el,roll])
    forward=np.array([np.sin(a)*np.cos(b),np.sin(b),-np.cos(a)*np.cos(b)])
    right=np.array([np.cos(a),0,np.sin(a)])
    up=np.cross(right,forward)
    nr=right*np.cos(r)+up*np.sin(r)
    nu=up*np.cos(r)-right*np.sin(r)
    world=np.asarray(points)-[x,y,z]
    uv=np.stack([512+focal*(world@nr)/(world@forward),288-focal*(world@nu)/(world@forward)],axis=-1)
    return uv,forward,nu


def fit(frame,seconds,tgt,initial,sigma):
    points=[POINTS[n] for n in tgt]
    aim=np.array(list(tgt.values()))
    def fun(v):
        xy,_,_=project(v,points)
        return np.r_[((xy-aim)/2.5).ravel(),(v-initial)/sigma]
    v=least_squares(fun,initial,max_nfev=5000).x
    uv,f,u=project(v,points)
    errors=np.linalg.norm(uv-aim,axis=1)
    rms=lambda a:float(np.sqrt(np.mean(a**2)))
    report={
        'frame':frame,'seconds':seconds,
        'p':list(v[:3]),'look':list(v[:3]+f*500),'up':list(u),
        'fov':float(np.degrees(2*np.arctan(288/v[6]))),'pos':list(v),
        'n':len(tgt),'rms':rms(errors),'max':float(errors.max()),
        'points':{k:{'picked':tgt[k],'projected':uv[i].tolist(),'error':errors[i]} for i,k in enumerate(tgt)},
    }
    if 'house' in tgt:
        report['rmsCastle']=rms(errors[:7])
        report['rmsForeground']=rms(errors[7:])
    if 'dormerA' in tgt:
        report['rmsSkyline']=rms(errors[:10])
        report['rmsForeground']=rms(errors[10:])
    return report


if __name__=='__main__':
    result={name:fit(*v) for name,v in VIEWS.items()}
    from cihelna.camera import river_camera
    result['ref27452']=river_camera(result['ref27452'],project,POINTS)
    for k,v in result.items():
        print(k,v['n'],f"RMS {v['rms']:.2f} px; max {v['max']:.2f} px")
        if 'withheld' in v:print('Withheld',v['withheld'])
        if 'rmsCastle' in v:print(v['rmsCastle'],v['rmsForeground'])
    Path('registration.json').write_text(json.dumps(result,indent=2))
