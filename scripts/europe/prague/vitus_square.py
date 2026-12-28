"""Surveyed obelisk, old provost's house and south tower across the court.

Cameras stored in the Prague world frame. sh=(1-2*cy/height), as in the
rest of the St Vitus survey. Q83 is a corrected wide-angle landscape from
the southwest. The west door, rose and aisle views have a different axis.
"""
import json
import numpy as np
from vitus_castle_match import solve,rotation,HERE
from vitus_exterior_match import world,W,R
from vitus_provost_match import HIP,HIGH2,HIGH4,OBELISK,CROWN,south,west

MEDIA=json.loads((HERE/"vitus_square_media.json").read_text())

L={
 'sw':(world(W['sTop'][0]),[305.,49.8]),
 'top':(CROWN,[549,58]),
 'towerL':([-795.66,140.28,-464.94],[504.,208.5]),
 'towerR':([-780.39,140.24,-458.72],[598.,200.5]),
 'obelisk':([-817.12,90.95,-416.30],[396.5,342.5]),
 'base':(OBELISK,[400.,601.]),
 'hipB':(HIP[1],[306.8,438]),
 'hipC':(HIP[2],[501,473]),
 'upperLeft':([-848.55,90.08,-475.2],[205.5,492.2]),
 'right':([-750.15,90.08,-461.8],[737.,497.]),
 'rightcap':([-737.95,90.08,-438.8],[919.7,468.3]),
 'high2':(HIGH2,[368,394]),
 'high4':(HIGH4,[422.7,410.7]),
 'west':(west(11.856,74.19,.063),[276,578.5]),
 'w0':(west(8.88,79.85,.0),[267.5,522.8]),
 'w2':(west(21.82,79.85,.0),[302,513.3]),
 's0':(south(3.1,79.82,.0),[342.5,512.5]),
 's1':(south(7.21,79.82,.0),[382.4,515.7]),
 's2':(south(11.49,79.82,.0),[422.1,518.1]),
 's3':(south(14.99,79.82,.0),[449.5,520.8]),
 's4':(south(18.74,79.82,.0),[479.5,522.5]),
 'lowerLeft':(south(3.18,75.915),[343.3,557.7]),
 'lowerRight':(south(18.77,75.915),[479.6,561.9]),
}
def q83():
    # With no street constraint the shallow-perspective fit terminates
    # 1.6 m behind the 70087 return. Keep the camera in the open square.
    return solve((960,640),[-817.47,74.24,-383.09,1.8,.017,-.002,487.,570.],
                 [.052,.18,.092,.18,.178,.028,144.,61.],lambda p:L,tolerance=3.)


# U6 in the local cathedral frame. The clock, shields and arch crowns
# use the depths of the municipal survey at the original atlas controls.
SOUTH={
    'sw':([-0.17, 153.68, 10.72],[686, 175]),
    'tower':([39.25, 164.13, 21.185],[1109, 14]),
    'L':([33.35, 139.4, 26.69],[1047.0, 169.0]),
    'R':([45.426, 139.29, 26.576],[1207.0, 171.0]),
    'veil':([52.36, 127.06, 22.35],[1284, 353]),
    'clock':([38.91892, 120.08108, 26.69217],[1128.273, 389.455]),
    'dialL':([36.89189, 119.94595, 26.84126],[1099.636, 389.455]),
    'dialR':([40.94595, 119.94595, 26.47668],[1156.909, 389.455]),
    'armsL':([36.62162, 94.0, 27.08698],[1099.636, 725.455]),
    'armsR':([41.35135, 94.0, 26.74286],[1166.455, 725.455]),
    'goldUL':([46.48649, 87.37838, 32.41148],[1271.455, 813.273]),
    'goldUR':([58.24324, 87.37838, 32.25769],[1485.273, 813.273]),
    'goldBL':([46.48649, 77.24324, 32.22378],[1284.818, 1002.273]),
    'goldBR':([58.24324, 77.24324, 32.42896],[1502.455, 1002.273]),
    'archL':([48.37838, 81.97297, 32.10441],[1313.455, 914.455]),
    'archM':([52.43243, 82.24324, 32.06814],[1382.182, 910.636]),
    'archR':([56.48649, 81.97297, 32.07813],[1449.0, 914.455]),
    'trace':([52.43, 107.8, 27.76],[1329.0, 555.0]),
    'traceL':([47.14, 104.81, 27.81],[1257.0, 590.0]),
    'traceR':([57.84, 104.81, 28.0],[1419.0, 592.0]),
    'sash':([39.2, 76.42, 27.53],[1148.0, 1000.0]),
    'door':([39.2, 73.37, 27.53],[1149.0, 1062.0]),
    'balL':([31.257, 88.17, 32.34],[1003.0, 797.0]),
    'balR':([43.51, 88.17, 32.42],[1237.0, 799.0]),
    'corner':([25.11, 87.45, 28.525],[919.0, 812.0]),
    'crown':([39.2, 89.51, 27.9],[1137.0, 784.0]),
}
def u6():
    return solve((2100,1575),[29.9,73.82,86.53,1.649,.285,.002,1000.,771.],
                 [2.9,.153,4.,.148,.197,.012,252.,125.],lambda p:SOUTH,tolerance=5.21)

def record(key,cam,size,walk=None,local=False):
    q,p,rms,e=cam()
    print(key,len(e),round(rms,3),q.round(6))
    mat=rotation(q)@R if local else rotation(q)
    eye=world(q[:3]) if local else q[:3]
    vec=lambda a:np.round(a,8).tolist()
    row=dict(w=size[0],h=size[1],n=len(e),rms=round(rms,2),eye=vec(eye),
      target=vec(eye+mat[2]*12.),up=vec(-mat[1]),shift=round(1-2*q[7]/size[1],8),
      fov=round(np.degrees(2*np.arctan(.5*size[1]/q[6])),8),
      photo={k:MEDIA[key][k]for k in ('file','source','author','license')})
    if walk is not None:row['walk']=walk
    return row

if __name__=='__main__':
    result={'q83':record('q83',q83,[960,640],{
        'eye':[-817.32,74.517572,-384.315],'target':[-802.81,105.53,-453.82],
        'fov':65.2})}
    result['u6']=record('u6',u6,[2100,1575],{
        'eye':[-774.149559,73.485798,-397.690928],'target':[-786.,102.,-451.],
        'fov':65.},local=True)
    (HERE/'vitusSquare.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
