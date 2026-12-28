"""Build the exterior studies. Use a directory with adjusted.json from
register.py, the referenced Commons photos and their source records.
The comparison never advances or recentres the calibrated camera.
"""
from entrance import TIE,model,locate,corners72,corners185,focus
from register import station,center,size,project,read
from choir_fit import better,measured,errors,balusters,palatial,rms as deviation
from pathlib import Path
from PIL import Image
import numpy as np
import hashlib,json,sys
here=Path(__file__).resolve().parent
# File numbers are local to this station, not gallery positions.
studies=[
 (25,'CC BY-SA 3.0','从莫斯特街望向四面钟','看钟面两边的窄窗和钟楼旁的圆顶。接着数从钟楼挑出的石托，抬头找顶上的金色星芒。','四面的时针和分针随所选照片同步转动。钟面被完全遮挡的角度沿用这张照片的读数。'),
 (10,'CC BY-SA 4.0','小城桥塔上看两座塔冠','沿着街道看向西边。钟楼在左，圆顶在右，穹顶上方的灯亭在画面里和钟楼的尖顶接近等高。','前景行人和远处的天际线取自不同年份。'),
 (157,'CC BY 2.0','卡尔梅利街的街钟和教堂','顺着电车线向北找钟楼、穹顶和灯亭。看街钟下方禁停牌后露出的红色敞篷车。','另用 7 处近景点校正镜头，偏差 4.85 像素。车头受遮挡，按后轮和折篷推定车身。'),
 (192,'CC BY-SA 4.0','北面的石栏、红瓦与穹顶','看石栏透空中的红瓦、百叶天窗和两道排水沟。上方的鎏金火焰与拱窗交替出现。','前景另取 8 处标记参与拟合，偏差 7.56 像素。瓦片按可辨认的 13 列、10 行重复铺设。'),
 (191,'CC BY-SA 3.0','长焦下的灯亭和围栏','从围栏的角柱向上看，八面拱窗之间可见成对的壁柱与突出的檐口。','对照保留长焦原片的视野。围栏背面按同一圈中可见的部分延续。'),
 (72,'CC BY-SA 4.0','南墙与市属钟塔的转角','沿钟楼双柱往下看。绿灯柱的影子落在南墙上，塔门两侧各停着一辆敞篷车。','南墙另取 15 点检查，偏差 21.78 像素。两辆车按 2015 年照片可见部分复原，白车底部在画面外。'),
 (185,'CC BY-SA 4.0','从东北侧看钟楼阳台','先看钟楼铁栏中的金饰和小圆洞，再往右下看三尊石像、镂空石栏和拱窗。','原照偏心裁切。漫游时沿画面中心方向看，切换对照恢复原画幅。'),
 (24,'CC BY-SA 2.0','钟塔门洞与脚下的拼石','从人行道的黑白拼石走向塔门。留意路缘排水盖、白色折牌、黄黑门槛和门洞深处透出的亮光。','门洞按 2008 年照片定位，深处结构由可见部分推定。两位访客使用扫描替身。'),
 (17,'Public domain','从小城广场看灯火','看钟面与上层檐口的明暗分界，再比对右边的穹顶和上方的灯亭。','画面近处另取 5 个控制点，偏差 27.73 像素。夜间照明是模拟效果。'),
]
def generate():
 q=read()
 checks=json.loads(Path("adjusted.json").read_text())["checks"]
 q.update({72:focus(72),185:better(),24:locate(model())})
 rows=[]
 for k,lic,title,readme,extra in studies:
  sub="../nikSouth/" if k==17 else ""
  name=sub+"v"+str(k)
  src=json.loads(Path(name+".json").read_text())
  jpg=Path(name+".jpg")
  author="Petr Šmerkl, Wikipedia" if k==25 else src["author"]
  im=Image.open(jpg)
  assert round(im.height*960/im.width)==size[k]
  if k in [72,185,24]:
   if k==24:
    from entrance import geometry
    pts=np.column_stack([geometry(model(),TIE[:18]),TIE[:18,:2]])
   else:pts=corners72() if k==72 else corners185()
   e=project(q[k],pts[:,:3],center(k))-pts[:,3:]
   n=len(e);rms=float(np.mean(np.sum(e*e,axis=1))**.5)
  else:
   a=checks[str(k)]; n=a["n"];rms=a["rms"]
  if k==185:
   extra="东侧另用 13 处标记参与校准，偏差 %.2f 像素。8 根栏柱中点复查为 %.2f 像素。"%(deviation(errors(q[k],measured())),deviation(errors(q[k],balusters())))+extra
  stat="原片按宽 960 像素计算，"+str(n)+" 处标记的拟合均方根偏差为 "+format(rms,'.2f')+" 像素。"+extra
  file="prague/"+("nikSouth/" if k==17 else "cupola/")+jpg.name
  photo=dict(file=file,author=author,license=lic,source=src["source"],sha256=hashlib.sha256(jpg.read_bytes()).hexdigest())
  rows.append(dict(key="crown"+str(k),title=title,read=readme,stat=stat,frame=[960,size[k]],**station(k,q[k]),
    sky=2 if k==17 else 0,mode="walk" if k in (157,24,17) else "air",photo=photo))
 rows.append(palatial())
 return rows
if __name__=="__main__":
 result=generate()
 (here/"views.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
 print(*[(row['key'],row['stat'])for row in result],sep="\n")
