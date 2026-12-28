# Karmelitská 与小城广场南侧

`web/europe/prague/karmelitska/` 接管沿街立面、局部瓦顶、骑楼、路口、街钟和弯道电车。街道与照片采用相同米制坐标。建筑底图、屋后遮挡和街道坡度沿用 IPR Praha 原始数据。原图、临时图集和浏览器复拍保存在仓库外。

## 从广场走到街口

- `walnut.js` 处理 Karmelitská 301/29 与 516/31 门楼、前楼和后退的楼层。`grapes.js` 处理 267/33 金葡萄之家九条窗轴、双拱、金葡萄、两座三角阁楼和转折处的墙身。`cubist.js` 处理 268/26 店铺五开间、折角窗与斜面底座。`returns.js` 延伸到两张实拍能够覆盖的侧墙。
- `arcades.js` 与 `arcades.json` 保存南排 266/5 至 261/10 六栋的独立墙线、层高、窗洞、起拱和门牌。IPR 业主号按步行顺序为 77358、77310、77292、77255、77211、77185。墙底、拱券和上部围护分开，走廊不用整张立面图遮挡。11 处拱门连接纵向通道。内侧地坪裁到六个 OPL 房屋边界，合 226.56 平方米，不覆盖沿街 1000423761710。
- `oriel.js` 接续 Mostecká 西口的 270/3 金钥匙之家，业主 77470，RÚIAN 21663734。转角保留独立曲面、三层弧窗、西边店铺、四处曲顶和锥顶。西侧内廊 14.813 平方米，街口露天部分 8.969 平方米。末跨通行依赖相邻 `mostecka/passage.js` 的真实开口。
- `tiles.js` 只裁掉测得范围内的旧外壳、投影和虚假屋顶体块。301/29、516/31 与 267/33 跨 77971 和 77401，268/26 属 78100。保留测高与所有权，在新屋面上标记 `geometry.userData.attachment`。瓦面取自邻街实拍，铺设方向按各坡面计算。缺少逐瓦记录。
- `maskKarmelitska` 先于 `survey` 调用。`karmelitska` 组装几何和照片材质。`karmelitskaBlocked` 由城市步行入口拒绝路桩、墙墩、标志和静态车身。`karmelitskaWalk` 用于过街岛、骑楼和转角内侧。飞行测高和步行净空分开核验。

[267/33 与 516/31 的建筑资料](https://archmap.cz/cs/objekt/1018)、[268/26 的建筑资料](https://www.archmap.cz/cs/objekt/263)、[266/5 的建筑资料](https://archmap.cz/cs/objekt/658)用于核实地址、年代和立面层次。[布拉格市骑楼名册](https://praha.eu/documents/42409/13474203/vyhl%C3%A1%C5%A1ka%2B%C4%8D.%2B16-2025.pdf#page=35)列出本段沿广场的骑楼。地形、立面高度和边线依据市政测绘。原图、测绘和借用材质的出处见[署名清单](../../../../web/europe/prague/karmelitska/CREDITS.txt)。

## 摄影机与误差

`registration.py` 用 2023 实景截面约束 267/33 的九条窗轴、三层高度和墙面外鼓。V157 采用圣尼古拉组登记的固定相机，V27 和 V28 分别调整。V28 还约束近处的 270/3 和电车沿轨里程。下表按原片缩到指定图幅后计算二维欧氏距离。所有拟合点都进入了优化，不能把这些数值当成全城还原率。

| 照片 | 图幅 | 对象 | 点数 | 均方根像素 | 最大像素 |
| --- | --- | --- | ---: | ---: | ---: |
| 2018 年 V157 | 960 × 1281 | 267/33 | 24 | 2.84 | 5.61 |
| V157 留出 | 960 × 1281 | 不用这张的 24 个窗轴点调整墙身 | 24 | 4.86 | 8.57 |
| 2007 年 V27 | 1070 × 1605 | 朝教堂的墙身及建筑控制点 | 30 | 4.06 | 11.54 |
| 2007 年 V28 | 960 × 1280 | 对街立面 | 22 | 7.54 | 17.19 |
| V28 | 960 × 1280 | 270/3 近景转角 | 10 | 15.65 | 23.14 |
| V28 | 960 × 1280 | 7156 号车 | 8 | 14.09 | 24.67 |
| V28 合计 | 960 × 1280 | 三组 | 40 | 11.50 | 24.67 |

V28 单独用对街 22 点时该组为 2.36 像素，近景转角则达 70.76 像素。只加入转角时，两组分别为 5.60 和 17.48 像素。最终联合方案牺牲了部分远景精度，避免近景塔楼、车身和真实轨道脱开。三张照片的站位和朝向可由 `views.json` 与 `c157.json` 复拍。V157 留出只验证墙面调整，相机仍沿用圣尼古拉组的标定。

## 铺地与街道设施

`ground.py` 延长 `mala_rails.py` 中的两条线路，使用 2026 年 5 厘米正射影像能辨认的轨头。延长段双线中心距 3.030 至 3.507 米。独立比对读数的最大横向偏差为 7.34 厘米，部分比对站与拟合站重合。轨距为 1435 毫米，槽、唇口和 55.5 毫米轨头采用 NT1 参考断面。V157 道路材质从路面无行人、无钢轨区域逆投影得到，单位重复 2.436 × 3.912 米。

V28 方格地面采用原片可见的两行两列深浅小石。航片上 5129 个像素拟合两组斜纹相位，另留 480 个像素对比亮度，相关系数 0.858。新铺地覆盖 1000423769731 路口一侧的 101.335 平方米方格和相邻收边，止于 x = −548.349。弯轨两侧路石沿既有的两套弧长坐标延续，远处材质保持原样。色调过渡还涉及 `mala/index.js` 的局部轨道材质，涂色先于钢头和槽口绘制。

`posts.js` 依照 V85 与 V157 分开还原街钟棕铜基座、钟面、支撑和上盖。相对 OSM 节点 4777008805 向西修正 0.107 米。`island.js` 对照 KR 100021742043 的十个站点与 OPL 1000424557488，局部抬高到约 9.91 米，保留约 12 厘米的外露路缘，z ≤ −69.75 恢复原地面。

V28 近景黄菱形主干道路牌按照片方位和 2008 年 3 月 KR 100021466311 路缘确定。立杆位于 (−538.597, −139.876)，牌面中心和四角偏差 2.8 至 7.1 像素，杆脚因路面高度和视角差异偏约 32 像素。远端禁停和过街标牌的前后两张实拍射线在平面内相差约 4 厘米，三维相差约 0.28 米。立杆位于 (−555.065, −126.886)，人行道保持原有铺面。标牌均为历史街景观测。

## 2007 年 20 路电车

[实车 7156 的照片归档](https://commons.wikimedia.org/wiki/Category:Tram_7156_(Prague))与[改造车号表](https://www.prazsketramvaje.cz/view.php?cisloclanku=2006103101)对应改造前的 Tatra T3SUCS。线路与终点牌保留实拍的 20 和 DIVOKÁ ŠÁRKA。场景固定在照片瞬间，不运行时刻表、车辆运动或声音。

- [Tatra 原厂图纸](https://www.prazsketramvaje.cz/clanky/19__-t3.pdf)给出 14.00 × 2.50 米车身、6.40 米转向架中心距、1.90 米轴距。[布拉格 DPP 教材第 4 页](https://www.prazsketramvaje.cz/obrazky/stahuj/testy/ucebnice_t3.pdf#page=4)给出含钩长 15.20 米。原型小册子中的轮径为 650 毫米，场景采用[同系列布拉格车辆资料](https://www.tram.mobilnitabla.cz/vuz/7188)的 700 毫米。车轮磨耗与这辆车当日的具体尺寸不可考。
- `tram.py` 在曲线上求两组定长弦，前后架各两根平行车轴。中心为 (−542.6849, 11.4289, −127.8892)，向前平面单位向量为 (0.66194, −0.74956)。第二条轨的样条参数 154.80259。八个踏面和模型轨头轴线的最大横向间隔约 0.41 毫米。此值只描述内部几何配合，实地车位还有照片、地形和轨道年代差。
- `tram.js` 的近端车牌、号牌、镜面、车灯、广告残片和玻璃取自 V28。车尾和右侧折门参考[同型车 7188 后侧照片](https://commons.wikimedia.org/wiki/File:2024-07-28_Malostransk%C3%A1,_Praha_01,_CZ,_Tatra_T3SUCS,_7188.jpg)与[同街前侧照片](https://commons.wikimedia.org/wiki/File:J36_335_Karmelitergasse,_ET_7188.jpg)。未移用其他车的涂装。玻璃使用不透明反射近似，车厢内部、广告字样和车背标记缺少 7156 同日清晰照片。
- 车钩端点约为 (−537.654, −133.586) 与 (−547.716, −122.193)。后部外接矩形最南端 z = −121.815。受电弓滑板与接触线相交，两条线按现有线路延至本段以北。车身、车钩、车侧镜位和两根标牌进入步行碰撞。

## 复核与重建

使用项目的 Node、Chrome、Python、NumPy、SciPy、Pillow、OpenCV、Shapely 环境。变量 `work` 指向外部按日期归档的欧洲素材目录，含 `prague/grading/tram26.png`、`prague/zps` 和 `origins.json` 所列原片。以下命令从仓库根目录执行。先写外部目录再比较，不会覆盖正式模型。

```sh
repo="$PWD"
src="$repo/scripts/europe/prague/karmelitska"
web="$repo/web/europe/prague/karmelitska"
out="$work/prague/karmelitska/regen"
py="$work/env/bin/python"
mkdir -p "$out"
cp "$web/arcades.json" "$out"
(
  cd "$work/prague" || exit 1
  "$py" -B "$src/registration.py" --output "$out/views.json" --c157 "$out/c157.json" --tram "$out/tram.json"
  "$py" -B "$src/atlas.py" "$work" "$out"
  "$py" -B "$src/arcades.py" "$work" "$out"
  "$py" -B "$src/setts.py" "$work" "$out/setts.webp"
  "$py" -B "$src/crossing.py" "$work" "$out/crossing.webp"
  "$py" -B "$src/ground.py" "$out/surface.bin"
)
for name in views.json c157.json
do
  cmp "$out/$name" "$src/$name"
done
for name in tram.json details.webp details.json arcades.webp panels.json passage.json setts.webp crossing.webp surface.bin
do
  cmp "$out/$name" "$web/$name"
done
node "$src/check.cjs"
export MLDIR="$work/prague/karmelitska/final"
node "$src/review.cjs"
(
  cd "$work/prague" || exit 1
  "$py" -B "$src/compare.py" "$work" "$MLDIR"
)
```

`check.cjs` 直接组装本段及相邻 Mostecká，检查新屋面归属、窗洞深度、三处机位、室外通路、车轮、受电弓、车身与过街余量。六栋连续拱廊 554 次取样净高至少 2.706 米，转角双向 164 次取样至少 3.586 米。覆盖拱廊的楼板是正常遮挡，通行以实体射线和步行高度核验。`review.cjs` 运行 25 个真实浏览器视角，可给出参数如 `karmel28 tramFront turn`。街道独立复拍不包含外层城市添加的人群。`compare.py` 校验 27 张原图的 SHA-256、标牌定位和 V28 三处实拍采样颜色。

本段合并 2007 至 2022 年不同季节照片、历史建筑包络与较新的测绘。前景照片处理会避开人脸、停靠车辆和临时伞棚。遮住的窗扇有同层借样，拱廊内侧只对能够辨认的招牌与局部店面取材，未确认的商铺内部没有展开。灯光、历史车位和远离正立面的细节仍需补充同期复测。
