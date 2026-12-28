"""Rectify the two Brunelleschi sails from Dudva's tower photograph.

Coordinates are at 1200 x 900. Increasing U follows the photograph left to
right, hence negative local Z. Keep one texel grid per sector, with one
vertical band per measured course. This is the *outer* covering. The brick
bond in the masonry under the roof is not a reference for this pattern.
"""
from PIL import Image
import numpy as np
import cv2
from scipy.interpolate import PchipInterpolator

# Crossings of dark transverse seams at the centre of the west sail.
# The topmost partial exposure and final valley at the gutter are estimates.
SEAMS = np.array([
    304.6,306.4,308.95,311.5,314.2,317.05,320.2,323.2,326.05,329.35,332.65,335.95,
    339.4,343,346.6,350.35,354.1,357.85,361.6,365.65,369.55,373.45,377.35,381.25,
    385.3,389.2,393.4,397.6,401.95,406.3,410.5,415,419.5,424.3,428.95,433.75,
    437.95,442.6,448,453.1,457.9,462.85,467.95,472.75,478.15,483.7,488.95,494.5,
    499.9,505.15,510.55,515.95,521.5,527.05,532.75,538.3,543.85,549.55,555.1,560.8,
    566.65,572.35,578.05,583.9,589.75,595.6,601.45,607.15,613,618.85,624.55,630.55,
    636.4,642.4,648.25,653.95,659.8,665.65,671.5,677.35,683.2,689.05,694.75,700.45])
# Left and right edges beside the stone ribs. The last portion of the
# rightmost edge disappears behind the projecting plinth.
EDGES=np.array([
    [303.7,275.7,319.8,340.1,385.4],[313.6,265.2,321.6,342.3,397.5],
    [333.4,246.3,324.9,345.6,419.7],[353.2,230.7,327.9,348.9,439.8],
    [373,216,330.6,351.6,458.1],[392.8,202.5,333.3,354.3,474.3],
    [412.6,190.2,335.5,356.7,488.7],[432.4,179.4,337.8,359.7,502.5],
    [452.2,169.8,339.9,361.8,514.2],[472,160.8,342,364.8,525.3],
    [491.8,152.4,343.5,366.3,534.6],[511.6,145.5,345.3,368.4,543.6],
    [531.4,139.8,347.1,370.2,550.5],[551.2,133.8,348.9,372.3,558],
    [571,127.8,350.7,373.8,564],[590.8,123.3,352.5,375.6,569.4],
    [610.6,118.5,354,376.8,572.7],[630.4,115.5,355.5,378.3,576.2],
    [650.2,112.2,356.7,379.5,576.6],[665,110.7,357.8,382,574.5],
    [682,112.5,355,383,574.5],[699.7,111.3,354,384,574.5]])


def _read(pic,x,y):
    uv = np.stack([x,y],axis=-1).astype(np.float32)-.5
    return cv2.remap(np.asarray(pic),uv,None,cv2.INTER_CUBIC)


def panel(raw,sw):
    w,h=768,1411
    u=(np.arange(w)+.5)/w
    n=(np.arange(h)+.5)/17
    v=np.interp(n,np.arange(len(SEAMS)),SEAMS)
    # The SW sail falls away from the camera. Fit the receding joints
    # separately, including their changing inclination and foreshortening.
    if sw:
        vc=PchipInterpolator([304.6,369.55,419.5,462.85,472.75,499.9,560.8,636.4,700.45],
            [304.75,368.07,414.43,454.76,463.71,488.27,543.33,609.96,666.9])(v)
        k=PchipInterpolator([304.6,369.55,419.5,499.9,560.8,636.4,700.45],
            [.018,-.002,-.043,-.108,-.166,-.236,-.292])(v)
        xc=PchipInterpolator([304.6,369.55,499.9,636.4,700.45],[359.5,398.43,448.18,476.68,481.5])(v)
        ratio=np.interp(v,[304.6,369.55,499.9,636.4,700.45],[.959,.926,.864,.832,.828])
    else:
        vc=v
        k=np.interp(v,[304,328,359,393,419,443,459,480,499,514,560,630,695],
            [0,-.005,-.007,-.008,-.003,-.006,-.016,-.005,.001,.004,.005,.007,.01])
        xc=PchipInterpolator([304.6,369.55,499.9,636.4,700.45],[297.5,274.64,247.7,235,233.1])(v)
        ratio=np.ones_like(v)
    # Intersect the course and the two traced marble margins, then register
    # the three lateral centres. A single linear crop gets the middle right
    # and both edges wrong, most visibly at the lower southwest corner.
    sides=[]
    for j in [1+2*sw,2+2*sw]:
        edge=PchipInterpolator(EDGES[:,0],EDGES[:,j])
        x=edge(vc)
        for _ in range(6):x=edge(vc+k*(x-xc))
        sides.append(x)
    l,r=sides
    def X(u):
        d=u/(ratio[:,None]+(1-ratio[:,None])*u)
        return l[:,None]+(r-l)[:,None]*d
    x=X(u[None,:])
    # Coordinates over the exposed width at the high, middle and low
    # courses. End corrections cut beneath the raised physical ribs.
    tu=np.array([20,48,72])
    centres=np.array([[369.9,398.4,425.1],[403.7,448.2,491.2],[420.9,476.7,527.7]] if sw else
                     [[243.6,274.6,305.3],[195.6,247.7,299.5],[167.4,235,302.4]])
    radius=np.array([14.854,22.653,26.535])
    q=np.array([2.763,4.263,5.306])/(radius*np.sin(np.pi/8)-.8)*.5
    dx=np.empty((3,w))
    for j in range(3):
        anchors=np.array([.5-q[j],.5,.5+q[j]])
        expected=X(anchors)[np.abs(n-tu[j]).argmin()]
        dx[j]=np.interp(u,np.r_[0,anchors,1],np.r_[1.32,centres[j]-expected,-1.55])
    for j in range(3):
        x+=np.interp(n,np.r_[0,tu,83],np.r_[0,np.eye(3)[j],0])[:,None]*dx[j]
    x=np.minimum(np.maximum(x,l[:,None]+1.14),r[:,None]-1.2)
    y=vc[:,None]+(x-xc[:,None])*k[:,None]
    a=_read(raw,x/.3,y/.3-975).astype(np.float32)
    if not sw:
        # The western access hatch is built in relief. Keep its photograph
        # off the other sails by extending the adjacent ends of the same run.
        door=(y>684.6)&(x>218)&(x<245)
        a[door]=np.roll(a,110,axis=1)[door]
        # Offset the broad cast shadow of the adjacent marble meridian,
        # retaining local streaks below each aperture.
        wide=cv2.GaussianBlur(a,(0,0),18,30)
        v0=np.median(wide[:,160:580],axis=1,keepdims=True)
        scale=(v0/np.maximum(wide,16)).clip(.8,3.2)
        gain=(.21+.79*np.clip((u-.78)/.17,0,1))[None,:,None]
        a*=1+(scale-1)*gain
        # The area under the cast shadow is far below the exposure of the
        # tile field. Give those pixels the chroma of the same course.
        shadow=np.clip((u[None,:]-.828)*12,0,1)*np.clip((84-wide.mean(axis=2))/21,0,1)
        chroma=v0/np.maximum(v0.mean(axis=-1,keepdims=True),1)
        a+=(a.mean(axis=-1,keepdims=True)*chroma-a)*shadow[:,:,None]
        a*=[1.018,1.095,1.278]
    else:
        a*=[1.00,1.075,1.197]
    # The plinths hide the very corners. Where their white marble would
    # project on the roof repeat the end of this course, not another face.
    left=(u[None,:]<.046)&(n[:,None]>76.25)
    right=(u[None,:]>.956)&(n[:,None]>(75 if sw else 78.5))
    a[left]=np.roll(a,-49,axis=1)[left]
    a[right]=np.roll(a,53,axis=1)[right]
    a=np.clip(a,0,255)
    a+=.28*(a-cv2.GaussianBlur(a,(0,0),.97))
    return np.pad(np.rint(a).clip(0,255).astype('uint8'),((8,8),(8,8),(0,0)),mode='edge')


def meridian(raw):
    # Jebulon from the south terrace. Follow the central rib and its narrow
    # raised spine instead of stretching a vertical strip over the curve.
    # Coordinates in the corrected original, before the local crop.
    marks=np.array([
        [1431,1423,1438,1460],[1454,1405,1423,1450],
        [1497,1363,1392,1433],[1545,1335,1375,1419],[1600,1318,1362,1409],
        [1660,1304,1350,1397],[1727,1293,1341,1390],[1800,1285,1333,1382],
        [1890,1275,1325,1373],[1970,1272,1320,1368],[2040,1267,1315,1365],
        [2102,1264,1312,1361]])
    # Midpoints on three rows of openings and upper marble return.
    y=np.interp(np.linspace(0,1,848),[0,.115,.26,.582,.927,1],[1431,1497,1539,1744,2070,2102])
    l,c,r=PchipInterpolator(marks[:,0],marks[:,1:],axis=0)(y).T
    s=np.linspace(-1,1,104)[None,:]
    x=c[:,None]+np.where(s<0,(c-l)[:,None],(r-c)[:,None])*s
    a=_read(raw,x-1210,np.broadcast_to(y[:,None]-1380,x.shape)).astype(np.float32)
    return Image.fromarray(np.clip(a,0,251).astype('uint8'))


def shape_roofs(images):
    raw=images['sail']
    images['sail']=Image.fromarray(np.concatenate([panel(raw,False),panel(raw,True)],axis=1))
    images['costolaF']=meridian(images['costolaF'])


# Julian Lupyan's western view of the southern tribune, reduced to 1180 px
# for registration. At the nearest arris, both transverse seam sets are
# visible below the tenth course. At the top they are foreshortened.
# The parapet conceals part of the lowest course. Measure each side
# separately to avoid reversing the lap or mirroring the dark weathering.
CAPSEAMS=np.array([
    # x, y, slope of left joint, slope of right joint, rightmost tile
    [536.7,164.19,-.085,.199,603.5],[535.8,166.58,-.097,.195,616.2],
    [536.7,168.89,-.100,.186,620.7],[539.0,171.35,-.109,.207,629.5],
    [542.5,174.9,-.109,.215,638.9],[544.6,178.91,-.106,.207,644.7],
    [544.9,183.66,-.100,.195,651.4],[550.1,188.22,-.097,.215,660.4],
    [550.0,193.35,-.103,.203,666.7],[550.6,198.99,-.103,.203,673.2],
    [552.2,204.9,-.103,.203,680.3],[554.6,211.41,-.085,.199,686.4],
    [555.1,217.88,-.082,.199,692.3],[557.6,225.01,-.079,.195,697.9],
    [560.6,232.06,-.088,.215,705.4],[562.1,239.86,-.076,.199,709.0],
    [563.3,247.51,-.076,.199,714.0],[561.8,255.51,-.088,.191,718.8],
    [564.1,263.35,-.097,.199,723.4],[565.5,272.27,-.094,.186,726.6],
    [567.7,280.91,-.088,.186,730.6],[566.8,290.46,-.076,.178,734.3],
    [568.7,299.68,-.076,.182,738.7],[574.9,309.71,-.073,.199,744.0],
    [571.9,317.29,-.073,.191,746.7],
])
def tribune(raw,sw):
    from scipy.ndimage import gaussian_filter1d
    k=(np.arange(24*32)+.5)/32
    u=(np.arange(800)+.5)/800
    a=CAPSEAMS.copy()
    a[:,0]=gaussian_filter1d(a[:,0],1.55)
    for j in (2,3):a[:,j]=gaussian_filter1d(a[:,j],1.82)
    x,y,l,r,right=PchipInterpolator(np.arange(25),a,axis=0)(k).T
    radius=np.interp(k,[0,4,8,12,16,20,24],[4.928,6.33,7.527,8.609,9.507,10.146,10.691])
    if sw:
        width=radius*16.17-4.16-7.8*np.exp(-.57*k)
        dx=np.minimum(width,right-x-3.79)[:,None]*u[None,:]
        v=y[:,None]+dx*r[:,None]
    else:
        dx=(u[None,:]-1)*(radius*17.734)[:,None]
        v=y[:,None]+dx*l[:,None]
    xx=x[:,None]+dx
    if not sw:
        # The main drum hides the far left. Continue the nearest strip
        # of this row across the covered fraction of the sector.
        cut=np.interp(k,[0,4,7,12,17,24],[484,460,422,398.2,398.8,399.2])
        xx+=np.where(xx<cut[:,None],37.72,0)
        v=np.minimum(v,317.21-(xx-570)*.065)
    else:
        v=np.minimum(v,316.16+(xx-570)*.166)
    vals=_read(raw,xx*5637/1180-1700,v*5637/1180-715).astype(np.float32)
    vals*=np.array([.975,1.013,1.111])
    return np.pad(np.clip(vals,0,255).astype('uint8'),((8,8),(8,8),(0,0)),mode='edge')


def tribune_top(raw,sw):
    # The near-horizontal view from the cathedral terrace has more
    # resolution than the view from Giotto. Follow the first ten
    # courses from the pale stone below the knob to the Lupyan crop.
    # The first courses are foreshortened. Inset the two returns to
    # avoid projecting the sky or the white edge on the tiles.
    y=np.array([4423,4427,4434,4439,4447,4454,4462,4472,4483,4494,4505])
    k=(np.arange(250)+.5)/25.
    v=np.interp(k,np.arange(11),y)
    left=np.interp(k,[0,3,6,8,10],[3310,3293,3276,3255,3242])
    right=np.interp(k,[0,3,6,8,10],[3354,3382,3416,3440,3462])
    u=(np.arange(382)+.5)/382
    if sw:
        limit=np.interp(k,np.arange(11),[3363,3377,3399,3419,3440,3458,3483,3505,3530,3551,3571])
        x=right[:,None]+(limit-right)[:,None]*u[None,:]
        y=v[:,None]+(x-right[:,None])*.011-.388
    else:
        x=left[:,None]+(right-left)[:,None]*u[None,:]
        y=v[:,None]-(x-3320)*.0137
    vals=_read(raw,x-3220,y-4400).astype(np.float32)
    # Match the exposure on the adjoining runs, preserving tile seams.
    mid=np.median(vals[-85:],axis=(0,1))
    vals*=np.array([189.,126.,88.])/mid
    vals+=.178*(vals-cv2.GaussianBlur(vals,(0,0),1.86))
    return np.pad(np.clip(vals,0,255).astype('uint8'),((8,8),(8,8),(0,0)),mode='edge')


def shape_tribunes(images):
    raw=images['apseTile']
    images['apseTile']=Image.fromarray(np.concatenate([tribune(raw,False),tribune(raw,True)],axis=1))
    raw=images['tribTopF']
    images['tribTopF']=Image.fromarray(np.concatenate([tribune_top(raw,False),tribune_top(raw,True)],axis=1))
