# 场景建模接口

每个区域以 `from house import *` 引入建模函数，在 `build()` 中按物件逐组构建。坐标和长度单位均为米。

```python
room("卧室") # 设当前区域，可换
item("中文名",mass=0,kind="fixed") # 新物体，后续所有几何归属它，直到下一个item。质量kg>0自动可抓（kind不用传）。kind 可 "wall"（墙与门框）、"ceiling"（天花与吊灯）、"fixed"、"decor"（无碰撞）、"floor"。质量0固定，挂件等可移件质量>0即可，初始全部静止。
box(pos,size,c,r=0,rot=(0,0,0)) # pos世界中心，size全长xyz，r圆角，rot弧度XYZ
ball(pos,size,c,rot=(0,0,0),n=16) # 椭球全直径size三元组或单个数
cyl(pos,r,h,c,rot=(0,0,0),rt=None,n=24) # z轴,rt顶半径，默认同r
rod(a,b,r,c,n=10) # 两端坐标
tube(points,r,c,n=8) # 连续管
ring(pos,r,wire,c,rot=(0,0,0),n=28) # 水平圆环
mesh(verts,faces,c,smooth=True) # 世界坐标，面三角或四边形，逆时针法向朝外
hit(pos,size,rot=(0,0,0)) # 手动盒碰撞体，可多次调用，提供后替代自动碰撞。对桌子、柜子等空隙有物体的建议用，别的默认每item一个包围盒，墙地等kind="wall"/"floor"/"fixed"默认每box独立碰撞。
floor(name,xmin,xmax,ymin,ymax) # 新物体木纹地板
```

颜色 c 用 '#rrggbb' 或 '#rrggbb:metal'，材质后缀任选 :metal :fabric :glass(低透明玻璃) :wood :glow(灯) :gloss :mirror :screen :tile，默认普通哑光。墙面 #e1d4c9，线脚 #faf6ef。
