from facade import OBS,INITIAL,control,front,offset,fit,project,rotation,least_squares,np
from pathlib import Path
import json
from mala_terrain import Patch
def detail(t):
   X=control(t)
   W,H=960,1440
   # Additional view of the twin portals, corrected for verticals.
   pts=[]
   for i,u in enumerate([5.916,8.991]):
       pairs=[
         ((u,13.255,0),[(232,550),(760,556)][i]),((u,15.083,0),[(237,252),(751,263)][i]),
         ((u,16.16,.227),[(239,59),(752,73)][i]),((u,12.45,.31),[(228,673),(772,679)][i]),
         ((u,11.64,.12),[(227,820),(769,821)][i]),((u,9.218-i*.028,.023),[(225,1259),(768,1254)][i])]
       for v,px in pairs:pts.append([front(*v[:2],v[2]+offset(u)+.096),px])
   for u,h,d,x,y in [(7.04,11.542,.045,429,839),(7.45,16.33,.237,500,35),(7.45,15.19,.14,500,229),(7.45,10.913,.09,500,949)]:
      pts.append([front(u,h,d+offset(u)+.096),(x,y)])
   pts,obs=map(np.asarray,zip(*pts))
   start=np.r_[front(7.45,10.9,8.6),3.068,.0,.0,1436,963]
   span=[4,.24,1.8,.18,.11,.09,553,271.]
   def err(p):
         return project(p,(W,H),pts)-obs
   q=least_squares(lambda p:np.r_[err(p).ravel(),(p-start)*3.4/span],start,loss='soft_l1',f_scale=4.5).x
   return q,err(q)

HERE=Path(__file__).resolve().parent
VIEWS={
 'd3':('deer3','金鹿之家的八扇窗','从南向北看金鹿之家的浅色灰泥墙。上面两层各八扇窗，最南侧是低拱橱窗。'),
 'd4':('deer4','圣胡伯特与鹿','门牌 4 的两道石门之间，涡卷托座上立着圣胡伯特与鹿。照片的竖线做过校正。'),
 'd6':('deer6','屋檐上的山墙','数一数屋檐上的三对窗。中间一段向外鼓起，上方的山墙也沿着曲线起伏。'),
 'v22':('deer22','沿托马什街向南','从北面沿街望向广场，金鹿之家门前伸出两盏灯。车和招牌的位置会随拍摄年份变化。')
}
def gable(poses):
    # These high points are not used for the calibration. Three further
    # image observations per bust constrain its 3D position.
    obs={
        'd3':[(199,332),(257,235),(296,221)],
        'd6':[(252,68),(310,15),(355,7)],
        'v22':[(344,282),(396,296),(454,404)]
    }
    actual=np.array([[5.571,25.676,-.207],[7.603,26.640,-.302],[9.517,25.694,-.032]])
    errors=[]
    for i,pos in enumerate(actual):
        def residual(v):
            return np.ravel([project(poses[k],INITIAL[k][0],front(*v))-marks[i] for k,marks in obs.items()])
        fit=least_squares(residual,[7.29,25.1,.1]).x
        assert np.linalg.norm(fit-pos)<.012,(fit,pos)
        errors.extend(residual(pos).reshape(-1,2))
    d=np.linalg.norm(errors,axis=1)
    print('gable',len(d),round(float(np.sqrt(np.mean(d*d))),3),round(float(d.max()),3))
    assert d.max()<5.

def scenes():
    t,poses=fit()
    gable(poses)
    anchors=control(t)
    poses['d4'],error=detail(t)
    topo=Patch((-493,-293,-453,-226))
    sources=json.loads((HERE/'origins.json').read_text())
    for k,p in poses.items():
        if k=='d4':
            w,h=960,1440
            diff=error
        else:
            w,h=INITIAL[k][0] if k!='s4' else (960,720)
            points,obs=zip(*[(anchors[tag][i],v)for tag,px in OBS[k].items()for i,v in enumerate(px)if v])
            diff=project(p,(w,h),points)-obs
        d=np.linalg.norm(diff,axis=1)
        rms=round(float(np.sqrt(np.mean(d*d))),3)
        peak=round(float(np.max(d)),3)
        print(k,len(d),rms,peak)
        assert rms<dict(d3=4.6,d6=5.3,v22=4.5,d4=4.4,s4=6.6)[k]
        if k=='s4':continue
        key,title,read=VIEWS[k]
        frame=rotation(p)
        vec=lambda a:a.round(7).tolist()
        eye=p[:3]
        look=eye+35*frame[2]
        up=vec(-frame[1])
        shift=round(1-2*p[7]/h,9)
        fov=round(float(np.rad2deg(2*np.arctan(.5*h/p[6]))),7)
        sky=eye.copy()
        # Leave the west-side portico and lamp post clear for walking.
        # Documentary cameras remain where the exposures were registered.
        sky[0]+={'d3':2.64,'d6':2.64,'v22':.73}.get(k,0.)
        sky[1]=max(eye[1],float(topo.sample(eye[[0,2]]))+1.63)
        target=eye+35*(frame[2]+frame[1]*(h*.5-p[7])/p[6])
        extra={'nearClip':3.25} if k=='d3' else {}
        note='对照时裁去西侧近处的路灯。' if k=='d3' else ''
        yield dict(key=key,title=title,read=read,frame=[w,h],eye=vec(eye),target=vec(look),up=up,fov=fov,shift=shift,
            n=len(d),rms=rms,peak=peak,photo={k:v for k,v in sources[k].items() if k!='sha256'},
            fly=dict(eye=vec(sky),target=vec(target),up=up,fov=fov),
            stat=f'按原照缩至 {w} 像素宽，{len(d)} 处立面标记的拟合均方根偏差为 {rms:.2f} 像素。实拍也用于立面测量。{note}',**extra)

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    rows=list(scenes())
    if args.output:args.output.write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n')

