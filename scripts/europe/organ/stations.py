"""Create licensed comparisons without redistributing video frames.
Versions before and after the restoration show different shutters.
"""
from survey import *
from urllib.parse import quote

def references():
    result={}
    for i in (56,69,70,72,73,81,82,83,84,65):
        name=(milan/'choir65-full.src'if i==65 else root/f'{i}-full.src').read_text().strip().split('?')[0].split('/')[-1]
        who=('Chabe01 · 2022'if i in (72,73)else 'Darafsh · 2016'if i in(69,70)else
            '© José Luiz Bernardes Ribeiro · 2014'if i==56 else 'Zairon · 2018')
        result[i]={'author':who,'license':'CC BY-SA 3.0'if i in (56,69,70)else'CC BY-SA 4.0',
                   'page':'https://commons.wikimedia.org/wiki/File:'+name}
    return result

# Unit height of the selected source (a scaled original, uncropped).
shots=[
    (81,'organAmbulatory',1079,0,0,800,1079,'从南回廊望向管风琴',
    '先看白石栏板下的两张长须面孔，再抬头看两扇向外打开的画门。讲经台藏在左边的大柱前。',
    '2018 年 10 月 5 日。用三张照片估算琴箱进深，按高 24 米的柱帽和回廊铁杆校正上部。灯具位置与曝光近似。'),
    (83,'organRanks',743,23,47,924,686,'镀金拱下的五组琴管',
    '两扇画门之间，五组琴管高低相间。数一数两座小拱里各有几支短管。往上看，中央管列前的金饰伸到了第二层。',
    '这张近照和前一张相隔数秒。可见管口、拱圈和柱头分开成形，背后的发声机构未建。'),
    (84,'organGallery',788,23,68,1020,665,'两位长者和三幅石浮雕',
    '沿白石栏板从左向右看，窄花板向后退，中间两段稍往前凸。两张长须面孔承托着左右翼，下面两位立像隔开了三幅浮雕。',
    '2016 和 2018 年的照片用来估计深度。石像背面、镂空花叶深处和门内的空间没有完整记录。'),
    (73,'organCrown',1333,6,0,987,1268,'断开的山花与顶端小像',
    '从金色琴管往上看。两道弧形山花卷成涡纹，中央露出三面有小像的壁龛，再往上才是穹顶和立像。',
    '2022 年的长焦照片。卷涡、三面龛和立像参考这张图。灯座与手指的形状仍为近似。'),
    (65,'organEclipse',815,0,0,500,815,'画门挡住了多少花窗',
    '看画面左上方。远处是《新约》南窗，近处伸进来的是南管风琴的画门，左上角还露出另一扇的背面。横过窗花的细线是回廊铁杆。',
    '2018 年的南斜窗原片。画门的下缘也用来估算开角，玻璃反光与照片不同。画幅位置会随开合而变化。'),
    (72,'organAngled',1000,94,96,577,665,'从柱间斜看两扇画门',
    '在南横厅稍退几步。束柱挡住了左扇的一部分，右扇贴近了柱边。下方厚重的白石人头像接在细长的柱身上。',
    '2022 年照片。开合角度和 2018 年不同，演示采用 2018 年可与窗前照片相互对照的状态。')
]
def plates():
    registry=json.loads((here/'register.json').read_text())
    src=references()
    pairs=[]
    views=[]
    for j,(i,key,ht,u,v,w,h,title,read,stat) in enumerate(shots):
        c=np.array(registry['cameras'][str(i)])
        raw=image(i,0)
        assert abs(ht-round(raw.shape[0]*W[i]/raw.shape[1]))<2
        H=round(min(1620/h,1620/w,raw.shape[1]/W[i])*h)
        U=round(w*H/h)
        Y,X=np.indices((H,U),dtype='f')
        x=(u+(X+.5)*w/U-c[7])/c[6]
        y=(v+(Y+.5)*h/H-c[8])/c[6]
        d=(1+(x*x+y*y)*c[9])*c[6]
        k=raw.shape[1]/W[i]
        a=cv.remap(raw,np.float32((x*d+c[7])*k-.5),np.float32((y*d+c[8])*k-.5),cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
        cv.imwrite(str(root/(key+'.jpg')),a,[cv.IMWRITE_JPEG_QUALITY,96])
        R=Rotation.from_euler('YXZ',c[3:6]).as_matrix()
        eye=c[:3]+[112,0,0]
        target=eye-R[:,2]*10
        fov=float(np.degrees(2*np.arctan(.5*h/c[6])))
        camera={'eye':eye.round(8).tolist(),'target':target.round(8).tolist()}
        view=eye+R@np.array([(u+w*.5-c[7])/c[6],(c[8]-v-h*.5)/c[6],-1])*11.0
        views.append(dict(eye=camera['eye'],target=view.round(6).tolist(),fov=round(fov,4),name=title,sash=True,oldSash=True))
        opts=dict(camera=camera,fov=round(fov,8),roll=round(float(c[5]),9),
               hShift=round(1.-2.*(float(c[7])-u)/w,8),shift=round(1.-2.*(float(c[8])-v)/h,8),
               stat=stat,returnToView=True)
        pairs.append(dict(key=key,index=280+j,title=title,read=read,photo='milan/organ/'+key+'.jpg',
                    credit=src[i],frame=[w,h],options=opts))
    for name,data in [('pairs',pairs),('views',views),('sources',src)]:
        (here/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':plates()
