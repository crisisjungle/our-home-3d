# 教会山西北岸的草甸和建筑

这里是从瀑布往海面看时，教会山左侧低地与远处海面之间的一条窄草甸。局部坐标以米计，东向 −1512 至 −608，北向 2200 至 3872，高程 0 至 35 米。可在飞屋中从起点向左转约 17°，加速向西北飞约 2.8 千米，从窗内看海边几组浅屋顶，继续向北可到第二组建筑。

## 还原依据

- [footprints.json](footprints.json) 保存这九个建筑足迹的版本、坐标和来源。© OpenStreetMap contributors，[ODbL 1.0](https://www.openstreetmap.org/copyright)。在原有中心与朝向下，将建筑拆为 20 个矩形体块，保留凹角、短侧翼和前后错位。沿墙脚分段向下接地。屋顶的白、灰、青色差参考无人机、山顶和海上视角。近处门窗、檐高、坡度、墙面接缝和不可见立面属于推算。没有足够证据支持原来成排发亮的双层窗，九组建筑不再沿用通用楼房的灯光。
- [1991 年 7 月 22 日正射影像](https://gatt.natt.is/geonetwork/srv/api/records/4fd787a1-5f3f-43ab-8d23-280ecbe6a3fb?language=eng) 由冰岛自然科学研究所 Náttúrufræðistofnun 提供，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。取局部灰度差和条带方向，与四期 Sentinel-2 L2A 26WPT 的 10 米真彩色、20 米地物分类结合，估计植被、割草带、湿地和明暗变化。历史影像不会决定当前的建筑布局。Contains modified Copernicus Sentinel data 2023, 2026. [Copernicus 条款](https://dataspace.copernicus.eu/terms-and-conditions)
- 八期 [ArcticDEM Strips 4.1](https://doi.org/10.7910/DVN/C98DVS) 来自 Claire Porter 等和 Polar Geospatial Center，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976, and 2129685. 沿用 [北坡的八期平移配准](../north19/sources.json)，在南段 2 米网格上保留至少四期一致、中位绝对偏差小于 0.55 米、地面高于 1.4 米的 53281 个候选点。附近各 100 米宽分段的高程差中位数约 −0.06 至 0.14 米。这里只用局部残差约束地表明暗，没有移动地形或改写海面。
- [素材清单](sources.json) 区分上面的计算输入和外观对照。Caio Cezar 的 [34476925](https://www.pexels.com/zh-cn/video/4k-34476925/) 和 [34476924](https://www.pexels.com/video/drone-footage-of-kirkjufell-mountain-in-iceland-34476924/) 用于秋暮色彩和轮廓核对。另参照 [Emily Bei Cheng 的夏季俯视](https://www.peakbagger.com/peak.aspx?pid=31029)、[Jozef Vacval 的山顶照片](https://vacval.com/fotoalbumy/kirkjufell/album) 和 [Joe deSousa 的海上照片](https://commons.wikimedia.org/wiki/File:Kirkjufell_Mountain,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42317168545).jpg)（CC0）。这些照片或视频没有作为游戏贴图。本段沿用原有摄影测量机位，没有新增高斯层。

## 实现与核对

1. `coastal-meadow.json` 是 227 × 419、间距 4 米的地表数据，每格四个 4 位权重共两字节，依次是有效程度、植被、局部明暗和条带。`coastal-meadow.js` 在已有网格顶点采样，只为命中区域的材质增加一组顶点属性。强度在区域边缘与临水处衰减。没有新增地形三角面或纹理采样器。
2. `coastal-houses.js` 复用城镇批次，保留原有避让盒，必要时外扩至新屋檐。`overlap.py` 用九组原始 OSM 多边形计算不含出檐和地脚的平面交并比。九组等权平均从 0.6562 提升到 0.9844，占地总面积从 4903.91 平方米收至 2994.00 平方米，原始多边形合计 2983.82 平方米。这一结果代表轮廓拟合程度，不能用来推断高度精度。
3. [相机与裁切](controls.json) 使用同一 1056 × 594 画幅。B001、B009、B018、D007、D012 是标定机位编号。对照基准为同次海天线修正的首版，未针对单帧平移建筑。按 [23 个窗口](score.py) 等权取逐像素三通道绝对误差均值，16 个草地窗口由 10.757 降至 7.787，7 个含建筑的窗口由 16.799 降至 16.491，合计 12.596 至 10.436，量程为 0 至 255。这些窗口参与调色，不能作为独立盲测。D012 的坡脚遮住更多屋檐，建筑窗口误差由 16.33 增到 18.46。部分窗户的可见数和地物遮挡仍有不确定性。
4. [回归检查](../../../../tests/iceland-coastal-meadow.cjs) 覆盖 390 对拼接点、九处建筑四方向与两档速度的 72 条低飞测试。候选版机身采样最低净空 1.395 米，抽检建筑顶点低于保守避让顶面至少 0.720 米。另有沿岸接近、低飞绕屋、临海上升和横穿割草带四段旧版与新版同轨录屏。实飞用自由驾驶和窗内视角单独验证。

## 复算

使用 Python 3.12、NumPy、SciPy、Rasterio、OpenCV、Shapely、Node 与 FFmpeg。在仓库根目录导出 `K` 和 `I`，分别指向已有的教会山摄影测量缓存与冰岛地理数据缓存。`$I/ortho` 内需有 `19910722_ground_2m.tif` 和四个日期 20230711、20230813、20260613、20260908 的 `_visual.tif`、`_scl.tif`。`$K/refs/north17/pgc` 提供 [八期高程及质量图](../north17/sources.json)，依照 `sources.json` 内的编号选择对应 `wNN-dem.tif`、`wNN-mask.tif` 和 `wNN-matchtag.tif`。

```sh
ROOT=$PWD
B="$ROOT/scripts/iceland/reconstruction"
M="$B/meadow33"
export A="$K/refs/north17" N19_CACHE="$K/refs/north17" PYTHONPATH="$B:$B/north19"
node tests/iceland-coastal-meadow.cjs
mkdir -p "$K/check-meadow"
cd "$K/check-meadow"
python "$M/slope.py"
python "$M/bake.py"
cmp runtime/coastal-meadow.json "$ROOT/web/iceland/coastal-meadow.json"
python "$M/overlap.py"
```

局部对照帧可通过 `python "$M/refs.py"` 从已有原片裁取。用 `EXTRA="$M/poses.json" WIDTH=1056 FLOW=1 node "$ROOT/scripts/iceland/survey.cjs" "$HTML" old still B001,B009,B018,D007,D012` 录制旧版，替换为候选页面及 `new` 目录后再录，运行 `python "$M/score.py" new`。两次都可将最后三项替换为 `old motion approach,low,sea,hay` 或 `new motion approach,low,sea,hay` 复查飞行镜头。运动镜头设 `WIDTH=1184 HEIGHT=666 SECONDS_PER=4`。
