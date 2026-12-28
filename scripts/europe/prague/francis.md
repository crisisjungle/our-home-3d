# 十字骑士广场圣方济各堂与老城桥塔

[布拉格模块](../../../docs/modules/europe-prague.md)中的圣方济各堂位于查理大桥东口，捷克名为 Kostel sv. Františka z Assisi。建筑物编号为 IPR 80666，与修道院 79794、老城桥塔 81184 及对面的圣救主堂各自独立。室内外共用门槛、朝向和穹顶轴。

## 数据和实地对应

- [布拉格 IPR 开放数据](https://geoportalpraha.cz/en/data-and-services/open-data)提供城市体块与 2023 年影像网格。[francis_ipr.py](francis_ipr.py)提取局部 7,160 个去重高程点，在城市坐标 X 176、Z −18 起按 3.2 厘米间距采样正射俯视面。采样间距不能当作测量误差。
- [Petr Sýkora 在查理大学的论文](https://dspace.cuni.cz/handle/20.500.11956/66284)第 16–17 页说明建筑与唱经廊。图 1 的黑线表示现堂，红线表示更早的圣灵堂。只用黑线定位入口、四臂、斜墙及主祭坛。图 2 是地下室。图 13–15 的 Orsi 方案未建，图 22 为 Mathey 在 1679 年前的纵剖，均只供历史比较。论文图 1 注记的 Neumann 年份为 1977，文献表则列 1974。
- [布拉格旅游局](https://prague.eu/en/objevujte/church-of-st-francis-seraph-kostel-sv-frantiska-serafinskeho/)和[演奏会场地资料](https://organconcerts.cz/en/church)辅助确认画题、穹顶与管风琴。由门向内看，讲坛在左，1702 年的管风琴在右边祭坛侧廊，横臂地面另有一台小风琴。I15、I34、I39、I40、I43 和[演奏会现场照片](https://bellprague.cz/preview/koncert_foto_3051.jpg?w=1024)可交叉检查。入口上方没有照抄这座侧廊。
- [室外 19 条原片记录](francis_media.json)、[室内 30 条记录](francis_inside_media.json)给出来源、原始作者、许可、工作副本尺寸和相对路径。[离线署名](../../../web/europe/prague/francis/CREDITS.txt)包含各图用途和适用许可。原始影像、视频、演奏会截图和论文均未封入运行包。贴图和雕塑由可用的实拍资料衍生。

## 外部与过桥路线

[模型入口](../../../web/europe/prague/francis/model.js)在城市查询生成前调用 `francis(meshes,header)`。南檐两端平面坐标为 (187.95, 19.15) 和 (205.05, 23.70)。局部 +u 指向 Křižovnická 街，+d 指向广场，Y 使用城市标高。主立面、两侧曲墙、侧壁、正门、五处壁龛、阁楼层天使、八窗鼓座、椭圆铜穹顶、灯亭和十字架共用此坐标。遮去已被替换的 417 个旧面，保留查询归属。顶部查询约为 52.052 米。

五级门阶从外向内，局部 d 为 3.95、3.40、2.85、2.30、1.75 米，标高依次为 8.0308、8.2146、8.3984、8.5822、8.766 米。走面函数和可见台阶共用边线，门垫单独铺在最高平台。正门下中点约为 (197.1185, 8.866, 20.1388)，宽约 2.048 米。广场的十字星铺装和临河博物馆入口归相邻模块管理。

[外部相机](francis_match.py)在原图坐标检查重投影。RMS 指像素均方根距离，表示控制点与相机的一致程度，不能据此推断任一具体构件的实地尺寸误差。

|原片|幅宽|控制点数|RMS|主要约束|
|---|---:|---:|---:|---|
|F161|1920|52|12.044|正面柱距、壁龛、阁楼雕刻|
|F127|1280|49|8.578|广场斜看、立面与门阶|
|F43|960|67|11.298|桥塔斜望，含 79794 的 24 个窗角与 2 个檐线点|
|F126|960|37|9.023|夜景与门洞，加入机位约束|

F43 使用当次 [monastery.json](monastery.json) 中的建筑数据，修道院位置调整会改变重算结果。对照册的固定镜位另由上层维护。

[捷克电视台《Náš Karel IV.》第三集的老城桥塔片段](https://www.ceskatelevize.cz/porady/11377586330-nas-karel-iv/216411033110003/cast/468604/)时长 320 秒，在正片中起于 19 分 47 秒。下表按片段去除片前广告后的时间计。查看原片后复看定位，[计算程序](francis_film.py)仅保存时间和几何观测，[三组视角](bridgeFilm.json)独立于桥头教堂的照片序列。

|秒|幅宽|固定点|RMS|核验部位|
|---:|---:|---:|---:|---|
|166.707|1318|15|5.772|东桥门框中的圣救主堂。另取 9 点检查拱口轮廓，RMS 12.25|
|290.697|1318|16|5.568|河面望圣方济各堂铜穹顶、桥塔尖和桥灯|
|293.647|1318|25|29.334|桥面长焦、10 盏灯帽和 5 个灯脚。灯位和长焦机位的误差较大|

[桥塔通道](../../../web/europe/prague/gates.js)保留原通行净宽和路面高度。横杆及细吊杆在 [Matěj Baťha 的照片 G16](https://commons.wikimedia.org/wiki/File:2013_-_rozvodn%C4%9Bn%C3%A1_Vltava_v_Praze_5272.JPG)和 [Deror_avi 的反向照片 G99](https://commons.wikimedia.org/wiki/File:Charles_Bridge_IMG_2548.JPG)中可辨。吊杆交点位于通道相对深度 0.297、标高 16.951 米，在 166.707 秒处投影至 (705.31,127.31)，距记录位置 (704,128) 为 1.48 像素。该点未参与相机求解，但用于确定横杆位置。

另分两次查看了 [Kazimierz Śleziona 拍摄的本堂影像](https://www.youtube.com/watch?v=4EcGOUGqPcY)。已核实范围约 5.6 至 91.5 秒，14.7、23.8、28.4、37.5 秒可辨曲墙、门与檐部，46.6、68.6 秒可辨主祭坛、讲坛、穹顶和地面。后续访问要求登录，未覆盖后半段。该片只用作结构复核。

## 内堂坐标与照片

[异步入口](../../../web/europe/prague/francis/interior.js)导出 `interior()` 及同一函数 `createFrancisInterior`。返回对象包含 `id`、`group`、`views`、`canWalk`、`ground`、`piers` 和 `update(time,night)`。室内原点在正门门槛，+X 向主祭坛，+Z 向右，Y 向上。穹顶中心为 (13.495, −0.034)，四斜墩中心相对偏移约为 (±5.411, ±4.739) 米。栏杆在 X 21.883 米。模型在栏杆前停止开放步行。祭坛、上层廊、地下室与其他附属空间未设参观路线。

[五个联合求解的镜位和一个仰拍镜位](francisInterior.json)都保存了 `eye`、`target`、`up`、垂直视场角和主点位移。先用原件宽高比设置相机，在 `updateProjectionMatrix()` 后将 `projectionMatrix.elements[9]` 设为 `offsetY` 并同步逆矩阵。位移正值代表照片主点向下，以半幅图高为单位。不能仅抬高镜头替代主点位移。

|照片|控制点|计算宽度|RMS|重点|
|---|---:|---:|---:|---|
|I4|60|600|3.304|入口附近看全堂、地砖与前后排长椅|
|I6|33|600|3.312|两侧楼廊、十字架、柱楣和圣器室门|
|I16|68|600|3.011|从后排望中殿、通风篦与石板|
|I15|33|600|11.233|拼接长幅，右侧管风琴与主祭坛上方的圣灵鸽壁画|
|I29|25|600|6.101|近看祭台、圣像、拱券和灯光|
|I14|12|3840|12.538|从交叉部仰望赖纳《最后的审判》|

- [主穹顶](../../../web/europe/prague/francis/hallDome.js)用 I14 校正椭圆、采光口、铭文和八扇鼓座窗，图像上方对准祭坛。另以 VitVit 的 [I21](https://commons.wikimedia.org/wiki/File:K%C5%99i%C5%BEovn%C3%ADci_sv._Franti%C5%A1ek_kupole_10.jpg)、[I22](https://commons.wikimedia.org/wiki/File:K%C5%99i%C5%BEovn%C3%ADci_sv._Franti%C5%A1ek_kupole_4.jpg) 和 [I31](https://commons.wikimedia.org/wiki/File:K%C5%99i%C5%BEovn%C3%ADci_sv._Franti%C5%A1ek_olt%C3%A1%C5%99_5.jpg)核对旋转方向。
- [祭坛上方另一个拱顶](../../../web/europe/prague/francis/hallChoir.js)采用四拱之间的曲面，以 I15 反投影圣灵鸽壁画，以 I26 核对红石拱缘和右后角三角画。用 I4、I6、I16、I15、I29 各自的轮廓采样复测，按宽 600 像素计算，RMS 分别为 3.07、3.49、4.56、16.91、13.22 像素。
- [柱楣](../../../web/europe/prague/francis/hallWalls.js)依 I6 逐层套用横向石缝，I33 说明圣女安娜龛有向上暖光。楼廊下两幅小像和门位于朝向中殿的两段横墙。主祭坛的十字架、光芒和天使分层制作，避免把同一个十字架投到后拱第二次。
- [地面](../../../web/europe/prague/francis/hallFloor.js)用 I4 和 I16 的接缝反推黑菱形间距约 0.799 米。I4、I6、I16 另取 10 点定位十字石板，板心在 (18.1268, −0.1774)，RMS 2.107 像素。I16 四角定位圆铁篦的方形石座，中心在 (8.2915, 0.0093)，RMS 0.807 像素。两者均按宽 600 像素计。篦面使用照片明暗推算浅浮雕，未测得铁件厚度。长椅端部沿 I41 轮廓放样。
- [室内 16 组雕塑](francis_inside_figures.py)和[室外雕塑](francis_figures.py)使用实拍轮廓和纹理，深度、背部与遮挡处按壁龛和轮廓估计。入口内侧门板借用 F161 外侧菱格反向投影。I38 中右侧祭坛画只有局部露出，框饰参考 I17 对侧。不同年份椅距、地面围绳、灯光和活动布置有差异。石板文字、隐藏的画面与后墙细节没有足够的正视资料，不能据此宣称逐像素或测绘级复原。

## 复跑与检查

已有运行素材可直接运行内堂 Chrome 离线检查。其余步骤使用 `/tmp/ai-runs/home/europe/prague` 作为工作目录，保有项目已下载的 `nodes.json`、IPR 瓦片及两份媒体清单中列出的本地图像。以下以 `src` 指向项目的 `scripts/europe/prague`，`./run` 指向本机使用的 Python 环境。几何生成依赖 NumPy、SciPy、OpenCV、scikit-image、fast-simplification，浏览器检查用项目现有 esbuild、playwright-core 和 Chrome。重建命令会改写对应生成资源，应在检查输入资料后执行。

```sh
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=kin/mesher:src VECLIB_MAXIMUM_THREADS=1
./run src/francis_ipr.py
./run src/francis_art.py
./run src/francis_match.py --verify
./run src/francis_film.py --verify
./run src/francis_inside_match.py
./run src/francis_inside_vault.py
./run src/francis_inside_floor.py
./run src/francis_interior.py
node src/francis_inside_light.cjs 64
node src/francis_inside_check.cjs
```

几何变更后须重新烘焙。烘焙程序在临时目录以本堂 15 处采光面替换公用采光函数，保留原 C++ 源文件。生成指纹与顶点数不符时，内堂检查会报错。

本机本轮单独检查室外 25 帧、电视片 3 帧、室内 37 帧，包含日夜、入口回望、正下方地面、侧廊和八个导览视角。每张室内截图另用 25 条射线和背景色检查露天缺口。内堂索引共 364,180 个三角形，光照程序剔除退化三角形后按 360,634 个计算。行走按 6 厘米网格从门口搜索，43,223 个允许位置全部连通，在 0.15、0.47、0.93、1.46 和 1.79 米五个高度核对半径 18 厘米的水平净空。另检查轴线上 1,414 个行走点。外部测了 2,886 个门阶位置、1,086 个桥塔通道位置、241 个飞行旅程采样、1,521 个 Mostecká 行走采样。以上属于独立场景本地检查，没有涵盖整城交互和真人验收。
