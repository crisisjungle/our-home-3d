# 伏尔塔瓦河两岸与圣维特大教堂

`web/europe/prague` 提供离线布拉格环境。测区本身按米制作。意大利的教堂和广场由外层叠入，`setOriginal(true)` 恢复原地形和原建筑。不同年份、不同分辨率的资料拼合后，无法保证每一处与某次录像一致。

## 坐标、界面与数据

世界原点为 WGS 84 东经 14.4115°、北纬 50.0865°。以该点建立椭球方位等距投影，X 向东，Z 向南，Y 为市政高程减 184.76 米。地形与多面体的原坐标系为 EPSG:5514，斜摄影为 EPSG:3857。几何按不同层分别量化，主体 XZ 的步长 5 厘米，固定远眺 10 厘米，远郊 20 厘米，Y 为 1 厘米。量化步长只描述存储，市政楼体模型本身的标称精度约为半米。

`await createPrague({exclude,prepare})` 解码后先调用可选的 `prepare(meshes,header)`。屋面附件用 `geometry.userData.attachment=true` 继承原楼显示状态，不参与第一轮相交筛除。调用方将 `group` 加入场景，自行给 `waterGeometry` 设置河水材质，并在渲染前调用 `update(time,night,camera)`。夜间权重在 0 和 1 之间。整个场景卸载时调用 `dispose()`。

|查询|涵义|
|---|---|
|`lookup(x,z)`|经纬度、市政要素编号、图幅和采集年份、上表面及原始数据入口|
|`ground(x,z)`|裸地或新广场标高|
|`walk(x,z)`|比较桥面与裸地，取较高的步行面。圣维特西门台阶直接返回踏步标高|
|`approach(x,z)`|桥门通道或圣维特西门可走部分的标高。超出时返回 null，交给常规避障|
|`height(x,z)`|建筑、地表、树和水的最高点，供飞行避障|
|`river(x,z)`|河面标高或 null，低坝分隔处有约 1 米落差|
|`setHiddenStatues(ids)`|按实际已替换的查理桥雕像编号隐藏对应三角形|
|`outlook`|仅供南侧长焦机位用的 p、look、up、fov。相机 z 大于 1600 才显示视锥内留存的远处屋面，不供步行|

主要测区 X 从 −1280 到 1280，Z 从 −800 到 800。共 2999 个楼体和 11 个桥梁要素。楼体采集年月以 2009 年 8 月为主，最晚到 2020 年 3 月。不同屋面可能属于同一市政编号。地形来自 2024 年三角网。斜摄影采用 IPR Praha 的 2023 年测量，`praha2023-merged` 版。主包选择 4445 个节点，包含近景加密和南侧眺望。街景补充包另取 28 个加密节点。夏季正射影像使用 20 张 2026 年 8 月 12 日至 13 日图幅，名义地面分辨率约 10 厘米，JGW 栅格间距 5 厘米。

|纹理层|地面间距|覆盖方式|
|---|---|---|
|全测区 6 页|约 22 厘米|市政三角网的垂直投影，融合通过屋脊偏移检验的夏季航拍|
|加密 4 页|12.9、10.8、12.7、11.4 厘米|城堡、小城、查理桥东段和旧城及北段，中心分别为 (−848,−382)、(−462,−271)、(112,28)、(476,−292)|
|局部 9 块|10 厘米|圣维特、圣尼古拉、泰恩、旧市政厅、两座桥塔、查理桥东西段和 Klárov。直接采样 2023 年摄影网格|

图页范围与尺寸见 `scripts/europe/prague/atlas.py`。夏季航空照片中高楼会倾斜。`ortho.py` 先按 JGW 配准，再按高度局部估计屋檐偏移和残差，保留与实测纹理一致的细节。各页高置信接受比例为 4.90% 到 38.13%，未直接覆盖全部建筑。摄影网格中没有完整的街道立面。墙图 126331489 个采样点中，84462397 个直接可见，13542666 个靠局部外推，28326426 个通过补色等方法填补，含内院及共墙。飞到贴墙位置仍可看到拉伸、遮挡物、脚手架和烘焙在影像中的光照。夜窗、树冠边缘、灯光与部分桥体石纹均有近似或重复。

### 原城屋面和街面来源复查

在项目根运行 `python3 -B scripts/europe/prague/hill_coverage.py`。脚本只读 `city.bin` 中的图页统计和三角面，以及 [街面范围脚本](../../scripts/europe/streets.py)、同名 JSON、`fabric/streets.webp` 和 `plots.json`、`plots.webp` 的市政边界记录。原城数据变更后先重算。各行分母不同，不能相加或换算为一项还原率。

|复查范围|读数|含义和限制|
|---|---|---|
|俯视图页|六张全域图 93,192,192 个纹素和四张局部图 62,426,752 个纹素均从 IPR 2023 摄影网格取得底色。其上夏季正射细节置信度超过 0.25 的比例分别约为 28.367% 和 17.929%|按图页纹素数加权。局部图与全域图重叠，九块地标精图另计。摄影网格本身含遮挡和扫描误差。|
|原城斜面|2,477 个市政要素。俯视投影取色 1,273,132.62 平方米，侧向图页 13,845.38 平方米，实景三维网格 39,777.68 平方米|按 [坡面展开](../../web/europe/fabric/index.js) 的候选法向阈值累计三角面实际面积。包括部分塔体，不含平屋面、后续替换及附加屋脊。侧向图页含外推和填补。近看弧瓦时，程序再依原片红度、坡度及距离叠加实拍明暗，瓦片尺寸与搭接为近似。|
|街面石纹范围|按 0.625 米栅格计 543,697.66 平方米。95.478% 落在市政交通面上，另有第三庭院描边 0.881%、OSM 面 1.831%、宽度标注 0.027% 和路型推宽 1.783%|只衡量平面范围。屋檐遮挡、额外地坪、材质混合和街口的纹理延伸距离会改变最终画面。未逐块量测。|
|主要表面类型|同一范围中，40,528.91 平方米对应明确标作铺装石的市政记录，占 7.454%。478,584.77 平方米对应类型 99，市政资料没有注明主材|这部分会参考 OSM 面、线和附近照片。石材类型、颜色、纹路、拼装次序和年代是不同问题。|

[布拉格市测绘 ZPS](https://geoportalpraha.cz/data-a-sluzby/225f0faf-c041-439d-a3b5-b2bada225683) 取 2026 年 11 月 30 日第 1、5、6、7 区 OPL 数据。运行 `road_survey.py` 时传入缓存这四份 GPKG 压缩包及 [排除项查询](../../scripts/europe/prague/nonstone.ql) 结果 `nonstone.json` 的目录。脚本校验摘要，去重、裁切并输出 1,101 条记录，1,099 条实际落栅。之后按原流程运行 `streets.py` 和 `hill_coverage.py`。以往 418,923.44 平方米的分母已变，旧版 70.640% 推宽和当前 1.783% 不应直接换算为精度提升。在街面按 **I** 可查对应记录，入口为 `fabric/roadEvidence.js`。

### 华伦斯坦街和小城广场

- `?go=mala&view=15` 对应 [Uoaei1 的拼石照片](https://commons.wikimedia.org/wiki/File:Praha_Cobblestone_Pattern_Vald%C5%A1tejnsk%C3%A1.jpg)。[valdstejn.py](../../scripts/europe/prague/valdstejn.py) 从两段正射影像定位 51 和 64 个方心，按独立相位铺设约 119.74 平方米。各留 10、13 个方心，平面残差均方根约 4.35 和 2.80 厘米。1,344 像素宽的近照中 16 点拟合均方根 5.17 像素，另留 6 点约 3.55 像素。同源正射留点不能证明每颗石子的绝对坐标。门口留空，避免把拼花跨接到车道。
- `?go=nicholas&view=10` 和 `view=11` 使用 [Tiia Monto 的 2014 年照片](https://commons.wikimedia.org/wiki/File:Tram_stop_Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD.jpg) 与 [Marie Čcheidzeová 的 2023 年照片](https://commons.wikimedia.org/wiki/File:Malostransk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_2023.jpg)。`mala_match.py` 以两根站牌和周围建筑拟合相机，轨头法向偏差中位数分别约 5.04、2.27 像素。使用各照原尺寸，建筑标记均方根为 24.35、24.48 像素。
- `prague/mala/` 将两条轨道、站台、路缘和三座小塔对齐到城市坐标。变更时一同核对 `mala_rails.py`、`mala_floor.py`、`mala_staff.py`、`hall.js`、市政编号 76178 的遮挡和避障。两根站牌使用各自照片的牌面，排队位置参照照片中的落脚点摆放六个真人扫描角色。街景跨越多个年份，未还原当班线路、车辆和接触网，左侧立面精度较低。

## 对位与地块

`exclude` 数组每项包含 [西, 北, 东, 南, 可选标高]。省略标高时取一米格网采样的中位数。三角面碰到地块即整栋隐藏，原地块外可能留出部分空地。地形使用矩形的带符号距离决定最近场地，重叠处优先采用更靠内部的地块，边缘仅做一次 8.2 米渐变。广场表层比其下的三角网高 5.5 厘米。外层改动 `web/europe/city.js` 的 `parcels` 后必须重新运行 `build.py --reuse`，让几何和贴图在同一处细分。接着运行 `gables.py` 以更新显露的共墙纹理。

城市插入范围内的楼体隐藏后，原来共用的墙会露出。航拍看不见被相邻建筑完全挡住的墙。`gables.py` 用打包网格重算相交关系，限于距移除楼房 4.8 米以内的墙和同楼 14 米以内的天井退面。对其中 86 栋的 855 个部分遮挡立面生成次级 UV。81 栋按本楼斜摄影的可见抹灰取色。71428、71469、87216、90464、90512 五栋未取得可靠的本楼参考色，沿用原图页的底色。细部复用同城 IPR 77526、79878 和 75563 上实测的无窗石与抹灰表面，并按周围剩余屋檐的仰角估算遮光。无来源的窗或门不予添加。这些纹理是对遮挡面的推断。`gable.json` 存储相邻楼体、原图页及对照区域，只有在对应邻楼被移除时才会混入。切回布拉格即恢复原始图页。

## 桥门、天文钟与旧城街面


查理桥的 16 孔中，13 段水上开孔可与侧向照片对齐。石拱、支座、栏墙、桥面和木排细节来自桥体照片和市政扫描。30 个原雕像组按西向东成对编号，北侧奇数，南侧偶数。调用方可按编号覆盖实物局部浮雕。圣维特教堂编号 70215，按西塔实测连线取局部正交轴，展开西门、玫瑰窗和南面钟楼、窗花、金门五组影像。西门阈值以下凹槽沿实测断面补低，外墙其余部分保留摄影模型。方尖碑 71723 按原中心与顶面校正为 15.5 米收分碑身，1996 年追加的金属顶高 2 米。

### 查理桥步行面

旧桥模型 1000484 的几何在两侧各有一道凸起。原始 DBF 只给编号，未说明桥体测绘年份。旧模型中距中线约 3 米处，北、南侧分别比中央高约 19 和 23 厘米。[早晨实拍](https://unsplash.com/photos/a-stone-walkway-with-a-statue-and-buildings-in-the-background-with-charles-bridge-in-the-background-wx-B8-7kffE)和 IPR 的 2023 年摄影网格均显示连续铺地。按中央段 X 从 −139 到 114 米、每 10 厘米一条垂直于中线的横断面计算，距中线 3 米的相对标高中位数分别为 −2.7 和 −3.3 厘米。只采用相对高差，防止不同资料间整体高度偏移。

`pavement.py` 沿实测路幅重建人行面。保留旧桥心标高和加宽观景处，在两端 3 米内接上步道。距两侧接坡至少 1 米处，4,000 多个中线样本与改前的高差中位数约 2 毫米，95% 不超过 6 毫米。`masonry.py` 把原横向封口压到新路面下，避免隐蔽的旧路缘横穿人行面。天际轮廓、栏顶、桥柱和灯位未更改。

步行面与取高共用 `deck` 网格。主桥每隔 0.5 米取断面，观景台 X 为 56–70 米处每隔 0.1 米取断面。里程约为 U × 560 米，横距约为 (V − 0.5) × 16 米，向南为正。纹理按中线局部切向展开。扇形铺砌与两条直铺石带使用同一地点拍到的灰色和带粉色花岗岩。[查理桥博物馆](https://www.muzeumkarlovamostu.cz/cz/historie/karluv-most)记载了石材来源。

`pavement_check.py` 用四对灯柱和四个塔顶控制点对照 Alberto Rodríguez 的 4032 × 3024 原片，在 1400 × 1050 校验图上灯柱 16 点误差约 4.75 像素，含塔顶 20 点约 8.18 像素。2026 正射中栏顶中心相对三维模型的横向投影偏移约 −1.66 米。以两侧栏顶作局部修正后，两侧条带附近的明度低谷约在 −2.90、+3.33 米。行人、阴影及石栏高差影响定位，这项检查只作粗略参照。

直铺石带按实拍缝线估计位于中线两侧 2.72 至 3.29 米间，各六排。南侧实拍样段也用于北侧。照片中能辨认的横缝按亮度谷值增强，花岗岩细纹取自同帧最近的清晰块。中央扇形样段横向重复约 2.84 米，纵向重复 4.32 米，拼缝从重叠区域中选择明暗差较小的路径。正射影像无法逐石识别。方形金属盖的近景照片细节不足，未作推测性补绘。

### 桥门和街面

两端桥门的通道位于屋檐之下，须分开判断飞行和步行。`gates.js` 只切除老城桥塔 81184 门口两个平面上六个封口三角形。用[旅游局记录](https://prague.eu/cs/objevujte/staromestska-mostecka-vez/)的 8 米拱口与实拍对位，在原轮廓内重建门洞、两跨券顶和门楣。拱顶壁画未完整取得。西端依[小城桥门记录](https://prague.eu/cs/objevujte/malostranske-mostecke-veze/)和[建筑沿革](https://karluvmost.nasepamatky.cz/veze.php)，在 78361 和 78667 双塔之间分设两道带盾徽的拱墙，中央露天。拱高、槽线和背面厚度来自照片估计。老城门以东裸地会落到桥下，`bridge.py` 用 2023 年的横断面把桥坡续到 x=190 米。2024 年裸地局部穿过 2023 年桥坡，沿坡按 20 厘米纵向间隔随实际岸顶调整局部标高，并限制过渡坡度。

`townhall.js` 把桥门雕像、壁龛、钟楼和门窗投影在各自的 IPR 三角网上。小城侧[海关楼 Mostecká 56/1](https://archmap.cz/cs/objekt/1503)编号 78694，保留原五组窗位。门叶、石框、屋侧与扇形铺装来自该楼三张实景照片，其中[Juan de Vojníkov 的正面实拍](https://commons.wikimedia.org/wiki/File:Mosteck%C3%A1_1,_Praha.JPG)使用 4416 × 3312 原图。老城门夜景根据照片估计灯光照射范围，未取得照度测量。78444 在 2009 年楼体中是一个封闭体，实景扫描显示为两把天篷。`streets.py` 取 283 个实测三角形替换其旧外壳，保留原编号。另取 6744 个三角形显示南侧街屋前的咖啡座与圣萨尔瓦托教堂柱廊。两个数据年份间可移动设施会改变，天篷支柱以峰值与净空估计。`inspection.js` 含每个实机视点的眼位、目标和垂直视场角。

旧市政厅编号 80697。南侧天文钟以 [2.20 米日历盘](https://www.orloj.eu/cs/orloj_manes_kalendar.htm)定标，`details_art.py` 同时拟合天文盘、日历盘和两中心。34 个环缘取点的组内均方根残差 2.71 厘米，最大 7.91 厘米。两轴标高约 15.534、12.070 米。盘面、指针、人物和装饰保留来源照片的静态时刻。脚下图案的中心在 (660.20, −51.94)，`clock_paving.py` 对齐中心、内环、十二个圆饰与外环，外半径 1.7264 米。行人和边缘遮住的部分借用同图相邻圆饰。老城广场南排 80848 至 80997 等立面按真实墙线透视校正。

第三庭院铺装在 5 厘米一格的 IPR 夏季图上取无建筑区域，按局部灰度频谱拟合后，主缝近似沿 +X 朝 +Z 转 42.33°，相交格线间距 3.50 米，深色带宽约 0.50 到 0.55 米。以 (−799.29,−407.55) 为交点，方格内浅色石板约 3×3 块。详图为离线校验用，路面近景由外层渲染。

### Mostecká 和小城广场南侧

街段从查理桥小城门外延至 Malostranské náměstí 270/3，向南进入 Lázeňská，覆盖 55/3 的 24.91 米西翼。维护入口为 `web/europe/prague/mostecka/`。30 个经配准的立面包含转角与同栋分面。原城的墙线、屋面、地块编号与路面高程仍取自 IPR。四个 272/1 屋窗、三个 270/3 屋窗和西翼四个屋窗已与 `fabric/attics.bin` 覆盖范围核对，不另叠屋窗。38/24 的圆凸窗和八角塔顶保留原顶点 42.707 米，将直棱锥的外表拟合为铜皮曲面。273/21 的双山墙、遮檐、影院门牌及店面按三个方向的实拍校准。照片跨年代，受遮挡的门槛和背侧未逐处实测。

`passage.js` 只切除 77638、77562、77470 的底层封闭墙，保留测绘三角形的地块和纹理属性。272/1、271/2、270/3 各开 3、2、2 个拱口，`shelter.js` 按所在立面建立内券和交叉拱顶。顶内抹灰取自 272/1 的近照，拱肩、拱深、被遮住的橱窗构造和背面照度按照片估计。仅在人能穿过的拱口、内廊与东端出口开放通行，飞行与拾取仍保留上方屋顶。21 处燃气灯登记点对应 14 组双头和 7 个壁灯。Lázeňská 两个壁灯和廊下六个吊灯属电灯。组的 `userData.lampCentres` 给出 43 个光心，依次为 35 个燃气灯头和 8 个电灯，供城市照明直接读取。吊灯位置来自市政表，外形参考同广场对面拱廊的球形灯。

地面将九种实际铺地和路缘样本投回量化后的地形三角网，覆盖约 3174 平方米，保留 195 个坡折或侧立面。Lázeňská 两侧是不同的小块石铺花，路心大块铺石按同一实拍重新定向。广场横道及街面停车标线按 2023 年摄影网格和正射图描绘。拱廊下不可见的铺地沿用 273/21 旁实拍的邻近纹样。贴图重复、磨损以及店内、立面被车辆和人群遮挡的细节均存在推算，未验证全城每片瓦和每块路石的一一对应。

从本模块的临时目录执行 `./run src/mostecka_ipr.py`、`./run src/mostecka_art.py`、`./run src/mostecka_grade.py` 和 `./run src/mostecka_match.py`。构建依赖公共 IPR 下载缓存及 `nodes.json`。仅在经复核变更参考图时以 `--record` 改写 `mostecka_media.json`。49 张来源照片和 63 个纹理的许可、原图、史料和时码见 `mostecka/CREDITS.txt`。相机解算有两个输出，`most/matched.json` 用原图比例，`most/matched-qa.json` 保持水平视角匹配 1152 × 680 画布。四张照片的重投影均方根误差为 G10 23.19 / 1920 像素、S55 32.76 / 1280、E2 70.95 / 3840、U0 28.48 / 1920。[捷克电视台《萨克森宫》](https://www.ceskatelevize.cz/porady/10116288835-z-metropole/220411058230047/cast/803179/) 在 6.321 秒与 289.279 秒各取 37、29 个控制点，宽 1318 像素时分别为 11.10 和 45.90 像素。后一机位只作街廓参考。电视素材未收入程序。

`node scripts/europe/prague/verify-mostecka.cjs` 用离线 Chrome 加载实景屋面，检查主路 2281 个相机站点、拱廊 492 个步点、沿三条内廊线和七个开口的眼高射线、灯头数量与昼夜视角。通过 `MOST_EXTRA` 注入上述校准 JSON，以 `g10Fit s55Fit e2Fit u0Fit eastfit westfit` 参数逐张复现已拟合机位。重建后按项目入口重打包方会更新用户当前的离线页面。

### 从桥塔望向红瓦和城堡

图册的 `roof29` 重现 Uoaei1 在小城桥塔拍摄的 2017 年春季全景。实拍画面左右两端用柱面投影，离开画幅后向墙外移 3.45 米恢复透视。按 R 可再回到拍摄点。用 2016 年另一机位复查后院六组高窗和前檐四个峰点，原片、坐标、误差和重新制作方法见[屋顶复核说明](../../scripts/europe/prague/roofline/README.md)。斯特拉霍夫山脊上的两座钟塔单独依据 IPR 剖面修订。塔廊、屋脊以及街道的测量年份不同，右侧露台仍有横向偏差，屋瓦有重复铺设的实景样本。

### 桥塔下的五栋临街房屋

莫斯特街 `?go=mala&view=21` 采用 Jakub Hałun 在 2019 年 8 月拍的另一张照片 5571。按 **R** 比较 47/16 的九排圆头瓦、48/14 的三扇红屋窗和右下檐角。678 像素宽图中 11 点拟合均方根 13.02 像素，另 7 点复查 10.76 像素。右下角约差 26 像素。复查点参与了外形观察，不能当作盲测。窗背、遮住的瓦排和陶瓦厚度有估计。`roof48` 保留独立图号，按 `pairs.cjs` 中的 `reference` 沿用 `roof19` 的人群和光照。`build.cjs` 把日期传到离线文件，`pilot.observe` 与 `compare.cjs` 分别检查交互与对照册。`tests/europe-photos.cjs` 检查两个屏宽下进入与退出长焦机位，以及退出后位移 3.45 米。

临街山墙、内院、屋窗和烟道按 77513、77698、77962、77921、78089 逐栋保留查询归属。`stove.js` 和 `forefield.js` 替换旧几何，并以同一批三角面生成测高数据。47/16 内院的伞依 `roof16` 历史机位展开，其余场景收拢。2016 的深色内院和 2023 浅色测绘按资料年取样。52/6 的街景照片被裁掉了部分檐冠，轮廓据测绘补，表面沿用同栋线脚。维护与复测见[桥塔前景](../../scripts/europe/prague/roofline/README.md#桥塔前景)。

### 莫斯特街的四次拍摄

在地图的「小城红瓦」进入。索引从零起算。「银行转角和影院三拱」`13` 对应 2016 年 10 月 8 日 E2，「小城广场的三道拱门」`14` 对应 2012 年 9 月 16 日 U0。桥塔机位 `18` 是 2017 春季全景，`19` 和 `20` 分别是 2019 年 8 月和 2016 年 7 月。四次街道和屋顶的透视摄影各自有日期、主点和曝光，另保留全景的柱面投影。日期仅改变有资料的区域。广场以外仍有跨年素材。

- `prague/mostecka/square.js`、`oriel.js`、`roundBay.js` 与 `gables.js` 按两张拱廊照片、桥塔视线和 IPR 2023 剖面处理 272/1 的五面挑窗、东门、屋瓦、烟道与风向标，38/24 至 40/26 的沿街墙线与阳台。旧代理屋面、旧脊瓦和遮住东门的墙同步从显示和拾取退出。保留原地块编号。相邻 271/2 第一开间的三层窗按 U0 配准，去掉前景指路牌。灰缝、背面、瓦片相位、部分挑窗花饰及窗台厚度仍有推定。
- `mostecka/patio.js`、`lane.js`、`paving.js` 与 `mala/index.js` 同步切换店面、遮阳伞、杆件、地面和碰撞。E2 的新路面只占原图可约束的区域。切回其他年份恢复原街道索引。V0 另校正街道两侧石板格、狭槽雨箅、四块活动店牌和 18、20、22 号的橱窗。铺石存在重复，遮挡处沿本栋和邻近可见样本接续。
- `roofline/queue.js`、`walk19.js`、`cupola/parking.js` 与 `people/index.js` 以 `camera.userData.calendar` 切换五辆路口车辆、V0 的十六辆停靠车辆和对应日期的人群。行人来自 [HSRD-100](https://huggingface.co/datasets/digitalrealitylab/HSRD-100)，在 `people/CREDITS.txt` 和 `scripts/europe/{visitors,summer}.json` 留有授权、编号与摘要。照片确定可见站位，走动、座次、模型重复和衣色均有估计。路面和座椅还要在整城下检查，单独运行街道无法覆盖相邻建筑的碰撞。
- 调整后按[屋顶复核说明](../../scripts/europe/prague/roofline/README.md)依次重算并复测。场景与历史图像的署名见 [Mostecká](../../web/europe/prague/mostecka/CREDITS.txt) 和[桥塔](../../web/europe/prague/roofline/CREDITS.txt)。`tests/europe.cjs` 在两种城市模式交替进入四个日期，检查座面、鞋底、路径、车身阻挡和离开后的路面。有人流时再步行，从拱廊、路缘及街角回看，避免把机位投影通过视为整栋复刻通过。

### 金斯基宫 Palác Kinských

[布拉格国家美术馆](https://www.ngprague.cz/en/about/buildings/kinsky-palace)记载，宫殿建于 1755 至 1765 年，占原来三栋房屋的地块。馆方注明已于 2025 年 6 月 1 日闭馆。[Sudek Project 摄影史料](https://sudekproject.cz/palac-kinskych)记录了 1945 年 5 月的损伤和战后更换的寓意雕塑。模型按当代实拍还原外观，未制作室内。

`web/europe/prague/kinsky/` 沿用 IPR 78900。面向广场的折线依次为 (715.42, −179.02)、(719.60, −159.56)、(725.46, −139.51)，长 40.79 米。十三条窗轴按 2、3、3、3、2 分组。两座拱门各有四根圆柱，阳台有 96 根车制式短栏柱。馆名立体字按 K36 描摹。圣母、纹章和读书圣像用实拍高度浮雕近似。四尊站像、四尊斜倚像和两座顶饰按三个方向的实拍轮廓相交求得。背面、遮挡和凿刻深度均有估计。

原折线是檐口。按 2023 年实景中 875 个墙面点复核，南北两回墙和两段正墙退入约 0.82 至 1.21 米。南面旧回墙曾把最后一扇窗横向拉到石钟之家首个龛前，现已收回。原市政轮廓继续负责通行与查询。檐下不足一米的狭带有些仍不能走到。

前屋檐口标高约 22.72 米，折坡 26.77 米，脊线两端 32.59、32.67 米。主楼处理 11 片反曲下坡、5 片上坡及庭院侧 3 片上坡。四个椭圆窗、正反各三扇小屋窗、两片检修盖和四道烟囱按实拍或测绘定位。十二个烟道开口分别建模，背面窗格近似。K36 西坡 8 个区块的瓦片间距经反投影取中位数，K36 与 K120 同栋取样的 18 × 12 瓦片约覆盖 3.645 × 4.3596 米。纹理仍有重复，未逐片还原污渍与缺口。夜间按 K158 和馆方晚景图调整上层暖光、玻璃和暗檐，未实测光照。

[后院东翼](../../scripts/europe/prague/kinsky_court.py)保留原 4 片市政屋面的边界，用 2023 年 27,539 个测点重算院内坡面，露出原被屋面遮住的窗台。两坡各 4 扇阁窗和主脊上 10 组烟囱按 K36 与航测定位，其中一对烟囱在航测上相连，按照片分别建模。内院一侧 5 个白色碟面可从实拍辨认，角度和支架近似。后翼瓦片约宽 0.175 米、顺坡间距约 0.321 米，单独取自同一宫殿的 K36，背街面缺少近照，复用可见面的瓦片和窗格。其余院落仍用市政原景。

[摄影清单](../../scripts/europe/prague/kinsky_media.json)与[新标定](../../scripts/europe/prague/kinsky_roof.py)按原片计算均方根偏差。宽 3840 像素的 K28 正面 73 点为 12.08 像素，K36 俯瞰主楼 43 点和后翼 9 点为 6.82，K22 南向斜视 43 点为 7.41。另留 K36 南侧 8 个窗沿点不参与拟合，复核为 13.92。K86 与石钟之家同框，76 点为 5.38 / 1920，展示时只统一校正纵向比例。[馆方晚景](https://admin.www.ngprague.cz/images/4810/Palac_Kinskych_NG_Slavik_007.jpg?h=350&q=71) 47 点为 3.44 / 524。[捷克电视台 2011 年报道](https://www.ceskatelevize.cz/porady/10116288835-z-metropole/211411058230006/cast/147102/)的分段播放在第 4、7、11、16 秒保持北门视点，7.183 秒取 39 点为 12.35 / 1318。晚景图和电视画面仅作核对。临时展旗、海报和门前活动随年份变化。

[屋面核查与复现](../../scripts/europe/prague/kinsky_roof.md)收录采样区、主脊、机位、脚本顺序和遗留误差。来源及衍生关系见 [CREDITS.txt](../../web/europe/prague/kinsky/CREDITS.txt)。图集重建另需 SciPy、scikit-image、fast-simplification 0.2.0。新相机由 `kinsky_roof.py` 写入临时文件 `kin/cals.json`，`kinsky_capture.cjs` 检查两种城市状态的门前通行、8 个制高点、14 个小屋窗、主楼 12 个烟道和后翼 10 组压顶。地面步行不使用阳台与屋面碰撞高度。

## 实景视频核查

[摄像机与全部二维拟合结果](../../scripts/europe/prague/registered.json) 对应 [取点和求解代码](../../scripts/europe/prague/registration.py)。按 1024×576 画幅读数，帧号从零开始。先用市政塔尖、钟面、屋脊、老城烟囱和河岸等锚点拟合位置与焦距，再把同一组控制点投回画面。下表列同组控制点的拟合残差。另留的检查点见下文。原片只用于内部核对，未收录进离线作品。

|实景来源|帧、秒|取点|均方根、最大误差|
|---|---|---:|---|
|[第三庭院仰看圣维特](https://mixkit.co/free-stock-video/time-lapse-of-the-prague-castle-11167/)|92，3.680|7|3.22、5.00 像素|
|[夜间隔河看城堡](https://mixkit.co/free-stock-video/castle-lights-in-prague-27452/)|18，0.601|21|3.10、6.67 像素|
|[从南侧远眺红瓦屋顶](https://mixkit.co/free-stock-video/timelapse-aerial-view-of-the-old-architecture-in-prague-on-44880/)|118，4.720|25|3.73、6.19 像素|

夜景另留 30 个未参与相机拟合的点，旧相机的均方根偏差 16.12 像素，现为 2.69 像素，中位 1.10，最大 6.83。近岸特征有的在同一排窗上，样本存在关联。岸线与建筑部分被树遮挡。南侧 10 个远景点约 3.17 像素，15 个前景烟囱、天窗和山墙点约 4.05 像素。另核对了 [Karelj 的查理桥影片](https://commons.wikimedia.org/wiki/File:Praha_Vltava_Karl%C5%AFv_most_2017_1.webm) 和 [查理桥拱侧拍](https://mixkit.co/free-stock-video/charles-bridge-in-prague-27963/)。

## 旧砖厂与临河公园

[历史资料、测量记录和复算步骤](../../scripts/europe/prague/cihelna/sources.md) · [场景汇合处](../../web/europe/prague/cihelna/index.js) · [机位](../../web/europe/prague/cihelna/stations.js) · [步行](../../web/europe/prague/cihelna/promenade.js)

选查理大桥的“隔河望城堡 · 暮色渐深”或用 `?go=bridge&view=51`。以 27452 的第 6 至 198 帧为时间范围，固定相机，插值天空、水色、岸边灯光与亮斑路径。193 个时刻相隔 1001/30000 秒。可用 `view=8` 回到第 18 帧附近。六条可辨灯迹另查 24 个中间位置，中位偏差 1.73 像素，个别约 20 像素。最后一段有外推。水面用三维场景反射，屋后光源和灯的真实运动方向不能仅凭二维亮迹确定。

|查理大桥下的零起索引|观察对象|复原边界|
|---|---|---|
|52–55|旧砖厂三处屋顶、木塔、起伏的瓦面、天窗|用 IPR 网格改正坡折线。立瓦高度由可见部分推至整列。|
|56–64|临河走向查理桥，四座浅拱、门窗、水边餐桌和拼石|同一露台有全景、春夏航片与夜景等布置。棚下局部位置推算。|
|65–81|石阶、博物馆、冬枝与售票处、咖啡馆和院门|拍摄季节切换桌椅、落叶树、遮挡、行人与照明。|
|82–100|沿街穿过院门，铁栏、井盖、摊位、酒馆和屋顶|一组全景共享相机中心。反射在场景内对 30 个位置取样。|
|101–104|白天鹅门前、两块招牌、下坡人行道、老虎窗|保留两张不同画幅照片的光心偏移来计算视线。板式透视在自由漫游时有差异。|
|105–116|旧兵工厂、冬夏步道、石阶、黄昏的灯与远处老城水塔|16 级弧形踏步和 6 块木座按现场照片定形。沿步道走下石阶的连续镜头是另选的走法。|

几何、材料与可信范围分别核对。相机残差只描述取点。屋顶的高差统计与拟合使用同一批 2023 年测网，不能外推为独立测量精度。步道上的铺石由三块局部样区生成，路人与实拍人物无身份对应。水位和树叶也随拍摄时段不同。

## 圣维特大教堂资料

- [布拉格城堡管理处](https://www.hrad.cz/cs/prazsky-hrad-pro-navstevniky/navstevnicke-objekty/katedrala-sv.-vita-10262) 与 [市旅游局](https://prague.eu/cs/objevujte/prazsky-hrad-katedrala-sv-vita-vaclava-a-vojtecha/) 的建筑史和尺寸。总长 124 米，横翼最大宽度 60 米，西面宽 37.5 米，主拱顶约高 33 米，西玫瑰窗直径 10.4 米。
- [Kamil Hilbert 的历史平面图，图 12，PDF 第 81 页](https://zamek-nebilovy.cz/publikace/metodika-stavebnehistorickeho-pruzkumu.pdf#page=81) 记录旧部及西向续建、柱位、网肋和礼拜堂分区。[捷克科学院考古所，图 124，PDF 第 79 页](https://www.arup.cas.cz/wp-content/uploads/2020/05/CP_10_2009.pdf#page=79) 给出现状平面图和编号。两图供量读，不复制原图。
- [西门浮雕和青铜门](https://unsplash.com/photos/gray-concrete-building-with-gray-wooden-door-VYgJbeWxPiM)、[玫瑰窗外侧](https://unsplash.com/photos/low-angle-photo-of-concrete-building-V-tCxUTy5sY)、[金门和南塔](https://unsplash.com/photos/people-walking-beside-concrete-church-ws_UerWmAUE)、[第三庭院全貌](https://unsplash.com/photos/a-large-cathedral-with-a-clock-on-its-side-lD6b_wEEg_Y)。
- [中殿与长椅](https://unsplash.com/photos/people-sitting-on-bench-inside-cathedral-Jel0aBjnxZ4)、[唱诗席东端](https://unsplash.com/photos/architectural-photography-of-cathedral-82RJm8VETb8)、[高窗和栏廊](https://unsplash.com/photos/gothic-cathedral-interior-with-stained-glass-windows-A7nJHAWWISU)、[仰看穹顶](https://unsplash.com/photos/a-large-cathedral-with-many-arches-Gg3abKv1wqk)、[彩窗](https://commons.wikimedia.org/wiki/Category:Stained_glass_in_St._Vitus_Cathedral)、[慕夏窗](https://commons.wikimedia.org/wiki/File:St._Vitus_Cathedral,_Mucha%27s_window.jpg)、[圣瓦茨拉夫礼拜堂](https://commons.wikimedia.org/wiki/Category:Saint_Wenceslas_Chapel_(St._Vitus_Cathedral))。

`await interior()` 返回内堂组、12 个机位、柱位、地面高度、通行和光照更新函数。室内原点在西门内侧，局部 X 朝唱诗席，Z 向南。`vitus/plan.js` 按两张历史平面量读开间和五组东端放射状礼拜堂，`shell.js` 与 `interior.js` 生成网肋、柱束、栏廊、长椅、管风琴、祭坛、王陵、皇家祈祷席和银墓。实景来源包括圣瓦茨拉夫礼拜堂东壁、慕夏彩窗、圣灵降临和末日审判等。内堂使用 51 张照片的 87 个局部纹理。局部壁画和彩窗、石材会重复，人物雕刻多用实拍浅浮雕，背面和隐蔽处未被完整扫描。西门三级踏面与内槛标高约 72.834、73.006、73.178、73.336 米。

改动室内网格后需重新运行 `lighting-vitus.cjs 96`。C++ 以 BVH 和每点 96 条射线估算间接光。室内验证检查顶点、烘焙结果与 25 厘米网格上的步行连通性。`vitus_match.py` 对照 Yogendra Negi 的中殿实拍与同视向渲染，主拱顶的 sRGB 分区均值约为 (173,165,124) 和 (180,166,129)，第一根柱为 (112,112,111) 和 (112,112,111)，地板为 (99,95,94) 和 (96,95,95)。渲染柱身明暗对比仍偏弱。这组比较只用于校色。

### 城堡南翼与城垣花园

[南翼资料与复测步骤](../../scripts/europe/prague/hill.md)列出佩特任山远眺、弗拉迪斯拉夫厅露台和南花园的对应照片、机位与误差。[现场模型](../../web/europe/prague/hill/index.js)沿用市政编号 70087、71094 的原始顶点，区分西翼暗色板岩、路德维克翼和诸圣堂红瓦。南花园铺面直接沿地形三角网裁切。廊下室外步行、树干、盆器和长凳由 `hillObstacle` 限制。

两种浏览模式都移除后期测绘与实拍中已不见的两个临时围合体。原始编号 71806 和 335293 保留在文件及索引中，这两处原屋面退出查高。另将廊台东侧陡坎的两个端点水平收进墙内，保留地形原有高度。切回原城时仍保留这些局部校正。十七世纪、近代和现代资料仅用于确认结构沿革，场景没有复原每个历史时期的植物、临时布展和修缮状态。

## 小城圣尼古拉教堂

这里对应伏尔塔瓦河西岸的 **Kostel sv. Mikuláše na Malé Straně**。外部沿用 IPR Praha 的堂身 76469 和市属钟楼 77005。内堂入口 [nicholas/index.js](../../web/europe/prague/nicholas/index.js) 导出 `views` 和异步 `interior()`，与圣维特共用石作网格工具和间接光读取代码。返回的 11 个视角、`group`、`piers`、`ground`、`canWalk` 和 `update` 由主场景调用。内堂原点对应西立面中央门外表面约 (−625.27, 18.55, −163.36)，X 沿轴线朝主祭坛，较正东向南偏约 1.65°，Z 向右。访客从西立面南侧门进入，外部台阶和换场由主场景维护。

[教堂官网](https://www.stnicholas.cz/en/about-the-church/)、[市旅游局](https://prague.eu/cs/objevujte/kostel-sv-mikulase-mala-strana/)及 [Dientzenhofer 建筑档案](https://www.dientzenhofers.cz/en/domy/estates/detail/19-praha-kostel-sv-mikulase-na-male-strane)说明各期营建和艺术品。17 世纪先建圣芭芭拉小堂，18 世纪初形成相互贯通的中殿拱顶，随后完成祭坛区和大穹顶。中殿天顶画出自 Jan Lukáš Kracker，穹顶画出自 František Xaver Palko。平面与拱形参考 [Lucie Přibylová 在查理大学的论文，第 49 页图 25 和第 54–61 页](https://dspace.cuni.cz/bitstream/handle/20.500.11956/73564/130174103.pdf?sequence=1#page=49)、[ETH 拱顶构造示意图](https://www.research-collection.ethz.ch/server/api/core/bitstreams/28b021f4-7121-4f31-8e4d-5d729bdff5db/content#page=72)及[平面图对照](https://www.la-vie-au-grand-art.com/medias/files/st-nicolas-prague.pdf#page=6)。图示没有提供完整施工剖面。

- [plan.js](../../web/europe/prague/nicholas/plan.js) 按中央门到穹顶轴的 48.5 米距离校准平面。四对主墩的局部 X 约为 12.76、21.26、29.76、38.26 米。中殿跨约 17 米、檐口上起拱约 10 米，通往十字交叉部的拱高约 24 米。穹顶内外径约 17 和 20 米，灯亭内顶距地面约 57 米。柱位、侧廊进深、窗台标高等由图纸和相机拟合，未获得室内点云。
- [nave.js](../../web/europe/prague/nicholas/nave.js) 在三个连续曲面上保留整幅天顶画，并在两侧切出六个楼廊。中殿菱形石地沿纵轴每开间约 14 个重复，近景纹理取自 [Eichmann 的楼廊俯拍](https://commons.wikimedia.org/wiki/File:Prag-6490-Kleinseitner_Niklaskirche-Baenke_von_oben-2008-gje.jpg)等实景，侧堂内另外取样。西端南侧长椅后方的烛台位置取自 [Lascar 斜拍](https://commons.wikimedia.org/wiki/File:Lascar_St._Nicolas_Cathedral_(4504593312).jpg)，烛身高度参考[烛台近景](https://commons.wikimedia.org/wiki/File:Lascar_St_Nicholas_Cathedral_(4501479027).jpg)。
- [crossing.js](../../web/europe/prague/nicholas/crossing.js) 将拱肩、八窗鼓座、穹顶、灯亭和三个祭坛区分开建面。主祭坛、圣母访亲、圣若瑟以及中殿六座侧祭坛各自使用实拍前饰。画像错觉保持在原曲面上。人体、讲坛和雕花主要按照片轮廓估算起伏，背面和受遮挡部分没有扫描。西侧管风琴分左右琴箱、中间小琴和曲线栏杆，管列外观取自实拍。
- [entrance.js](../../web/europe/prague/nicholas/entrance.js) 用[室内全景](https://www.360cities.net/en/image/the-church-of-saint-nicholas-1-prague)和门厅斜拍校核西侧双拱。圣芭芭拉小堂的十字架祭坛方位在 [PragueOut 文字](https://www.pragueout.cz/muzeum/kostely-saly-sine/chram-sv-mikulase)与图像之间有出入。模型按平面上的两个祭坛位置和东侧拱洞可见的扭柱、冠饰定向。圣安妮堂天顶及局部侧堂缺乏足够清楚的同处授权画面，保留素面。行走止于可确认的中殿、侧廊前部和交叉部，未开放祭坛后方、地下墓室、楼廊及门厅两侧小堂。
- [nicholas_media.json](../../scripts/europe/prague/nicholas_media.json) 逐件记录 40 张署名照片、90 个独立纹理和 8 段浅浮雕厚度数据。WebP 共约 13.81 MiB，解码后按 RGBA8 估算约 164.74 MiB，未计 mipmap。进入内堂后最多两个纹理同时解码。照片日期不同，窗光、长椅、烛台和可移动物件会改变。夜景光照按实际窗位和室内照片估算，未做照度测量。

### 实景、视频与室内检查

[相机控制点和参数](../../scripts/europe/prague/nicholas_registered.json) 由 [nicholas_match.py](../../scripts/europe/prague/nicholas_match.py) 求得，位置以米计，画面误差以各自标示分辨率的像素计。影片只在播放器中复看和取点，作品没有嵌入影片、全景或文献页的像素。另核对了 [01:18 中殿天顶](https://www.youtube.com/watch?v=RAsr1oSROjA&t=78s)、[06:42 侧堂半穹顶](https://www.youtube.com/watch?v=RAsr1oSROjA&t=402s)、[11:13 管风琴](https://www.youtube.com/watch?v=RAsr1oSROjA&t=673s)、[11:43 楼廊俯拍](https://www.youtube.com/watch?v=RAsr1oSROjA&t=703s)及 [12:02 天顶画近景](https://www.youtube.com/watch?v=RAsr1oSROjA&t=722s)。

|视点|参考画幅|取点|同组拟合均方根误差|
|---|---:|---:|---:|
|[西门望主祭坛](https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_1.jpg)|1280 × 960|22|10.31|
|[交叉部回看管风琴](https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Innenraum_2.jpg)|960 × 1280|17|15.21|
|[步行片 00:52](https://www.youtube.com/watch?v=RAsr1oSROjA&t=52s)|1096 × 616|8|9.04|
|西廊南侧斜拍|1280 × 850|25|23.24|
|北侧楼廊俯拍|960 × 640|16|12.00|

固定北侧楼廊相机后，用两张照片联合校准可移动的长椅组。将初始布局整体向西调整约 2.14 米，楼廊画面中 8 个椅角的拟合均方根误差从 108.82 降到 15.23 像素。机位、透视、年份和遮挡都会影响结果。以上数字仅衡量控制点拟合，无法作为独立测绘精度。西门双拱、檐口轮廓、雕塑厚度及西侧琴箱与实拍仍有偏差。

[nicholas_compare.py](../../scripts/europe/prague/nicholas_compare.py) 对[穹顶正拍](https://commons.wikimedia.org/wiki/File:St._Nikolaus_auf_der_Kleinseite_Kuppel.jpg)与[教堂之夜广角照片](https://commons.wikimedia.org/wiki/File:Kostel_sv._Mikul%C3%A1%C5%A1e_na_Mal%C3%A9_stran%C4%9B_%E2%80%93_Noc_kostel%C5%AF_2024_02.jpg)做极坐标比对，按每度一步检验正反方向。曾检出壁画纹理横纵坐标互换，修正后日夜两幅实机图的最佳匹配角均为 0°，另一张独立实拍为 −1°。西门望东时中道局部 sRGB 均值约为实拍 (124,120,112)、实机 (123,118,109)，向西时为实拍 (147,150,147)、实机 (149,150,149)。楼廊俯视的石材偏暖，部分柱身明暗和祭坛反差仍有差距。

本机 Chrome 离线检查覆盖 39 幅画面，含 7 幅夜景。11 个公开视角均能从西门通过 20 厘米网格步行抵达，共连通 11,982 个采样点。对 21 个站位各渲染六面，排除透明剪影后，1,161,216 条采样视线都命中实体表面。检查输出留在 `/tmp/ai-runs/home/europe/prague/nicholas/`，未将原图和视频副本放入工程。整城联动和上架验收另计。

### 西立面三座门与南侧折返石阶

三道门的石阶沿布拉格 ZPS 2026-11-30 版 KR 线划重建。门前深度从西立面原点向广场方向量取。在含 `zps/ZPS_KR.gpkg` 的本地测绘目录运行 [plan.py](../../scripts/europe/prague/westgate/plan.py)，按记录编号提取平面，生成 [plan.json](../../web/europe/westgate/plan.json)。石阶的圆弧、转角、收边和脚下高度共用 [grade.js](../../web/europe/westgate/grade.js) 与 [steps.js](../../web/europe/westgate/steps.js) 的轮廓。水平石面使用既有西门照片中的花岗石局部，纹理会重复。

|门位|原最外缘深度|校正后深度|与 IPR 2023 的平均绝对高差，校正前 → 后|校正后最大绝对高差|
|---|---:|---:|---:|---:|
|北门|3.93 米|5.13 米|30.1 → 6.1 厘米|17.6 厘米|
|中门|4.26 米|5.77 米|45.1 → 4.9 厘米|18.1 厘米|
|南门|4.63 米|5.80 米|45.6 → 12.7 厘米|26.3 厘米|

深度在各门中线读取。高差在中线左右各 1 米、进深 2.5 至 6 米的范围，沿横向每 10 厘米、纵向每 5 厘米采样，剔除上方檐口，北、中、南分别得到 1491、1368、1491 点。可在具备 `quad/side.json` 和本地 IPR 缓存的 cupola 工作目录运行 [measure.py](../../scripts/europe/prague/westgate/measure.py) 复算当前高度及照片偏差。摄影网格会抹平阶沿，且参与了建模，高度差只衡量对该网格的拟合程度。

[Přes bariéry](https://www.presbariery.cz/cz/component/content/article/13-objekty/nabozenske-stavby/12212-kostel-sv-mikulase-na-male-strane?Itemid=715) 记录访客入口十级另加一道门槛，出口九级。市政线划保留南门六道内部分界，2008 年记录中的部分高度与教堂地面和 2023 年网格相冲突，例如北侧内弧高达 19.25 米。中门和北门缺失的阶沿在已知弧线之间插值，南侧收边依据高程陡变、V31、V90 和 V134 估计。五道横杆和两端支脚沿第七级石台安放。V111 对照点处石面高 17.261 米，摄影网格按 2.5 和 5 厘米间距读得 17.265 和 17.249 米。栏杆附近的摄影网格变化陡峭，不能据此推断整片石面有厘米级精度。

按图宽 960 像素折算，[V132](../../scripts/europe/prague/cupola/precinct.json) 中可见的中门七道阶沿最右端横坐标均方根偏差从 57.80 降至 3.47 像素。两端栏脚在 [V134](../../scripts/europe/prague/cupola/inn.json) 和 [V90](../../scripts/europe/prague/svSouth/media.json) 上合算四点，位置偏差从 29.08 降至 18.39 像素。V134 单项由 41.07 降至 22.78，V90 单项由 2.25 增至 12.54。两张照片共同约束石台位置，V134 的雪遮挡了部分栏脚。

原来的入口检查假设首阶前是一片平地。新位置沿宽约 2.7 米的接缝有 17 厘米横向坡差，仍保留原地面八处标高。[approach.cjs](../../scripts/europe/prague/svSouth/approach.cjs) 在首阶边缘两侧各 8 毫米处对照 273 组落脚点，首阶高 139 至 183 毫米，较相邻一级最大相差 35 毫米。其余 2457 对样点高差为 174 至 188 毫米。48 条往返路线共 10542 步，最大单步落差 185 毫米。[check.cjs](../../scripts/europe/prague/westgate/check.cjs) 另用 957 条垂直射线对照石面和脚下高度，复查栏杆、从返台回广场的两条路径及三个入口的 240544 个可走采样点。2 厘米网格内未检出地面穿过踏步，相邻点最大高差约 194 毫米。

### 钟楼、会院与小城广场西侧

在 **M → 小城圣尼古拉教堂** 下可绕行广场，途经学院门廊、圣三柱、列支敦士登宫、哈蒂格宫和三金冠之家。原耶稣会院东侧通到铁栅为止。食堂壁画的三张原照从资料页查阅，室内未开放。切换到 `?go=nicholas&view=61`、`62`、`65` 会调入 2010 年 1 月 13 日的冬季局部。选 `view=64` 查看 2019 年的露台。靠近路障前先确认季节状态。

- 教堂屋面依据 IPR 三维网格断面与 V25、V191、V192 等近照。两段弧形顶保留各 195 个断面样点作复查，垂直差均方根分别降至 0.057 米和 0.056 米。教堂东侧的 G16 包含格勒姆林宫，宫殿 72 个窗角与教堂 4 个定位点合计误差 3.62 像素。另取三尊石像上下端复查，6 点误差 1.88 像素。本文的摄影误差统一按原图等比缩至 960 像素宽计算。
- 会院北坡在 V38 的 385 处瓦缝上拟合双向节距，约 0.205 米和 0.315 米。23 座烟囱、23 扇弧形气窗和 11 个天窗分布在实测坡面上。V38、V43、V156 分别另取 4、11、10 个烟囱顶，投影均方根偏差 1.37、5.41、3.10 像素。V88 的原机位超出漫游边界。少数长焦照片另载远景，普通飞行不含这些延伸地块。
- 圣三柱基座沿 ZPS_OPL 1000423761666 的 33 个顶点展开。V133 和 V149 除了参与校准的标记，各自另取 7 点和 10 点复查，误差为 4.34 和 2.40 像素。铁链、石像、灯杆及雕像背面有推定成分。列支敦士登宫的三道门、哈蒂格宫连往 Tržiště 的通道与原校舍、三金冠之家的临街屋面均以当地建筑编号对应。每处屋面的构件和地表归属分别检查。
- V132、V133 与 V134 的地面可见部分用于估算雪层分布。树影、停放的车辆、脚印和清雪的先后顺序不完整。反光镜使用当时的局部照片。冬季停用夏季桌椅与坐客，同步切换雪堆和路障碰撞。广场的 31 条步行线路包括五条经过哈蒂格宫通道的路线。路人是独立动画，与原照片中的人物并不逐人对应。
- [重建步骤、照片索引与几何检查](../../scripts/europe/prague/cupola/README.md)。改相机后在原画幅中复查屋顶、街面和立面。步行视角存在落点校正，按 **R** 进入对照再看原相机。复核时将同源纹理、异机位照片、测绘和视频的误差分开记录。

### 四面街钟、塔门与马车道

- 在小城圣尼古拉教堂选「南墙与市属钟塔的转角」或「钟塔门洞与脚下的拼石」。两次调查分属 2015 和 2008 年。告示、人物、车辆、钟针和路障随当前参考时刻切换，步行、起飞、改天色和进出教堂时保留。换到未记录的视角后清除日期。塔门的窄门槛和里间可以步入，止于可见门洞尽头，不通钟楼楼梯。教堂独立的室内仍用 **F** 进入。
- 只从照片读指针。按钟面正射校正后的内杆取两条亮峰，以较近的角度配对，四个朝向共用同一套指针并同步旋转。V185 两面与原片的角度均方根偏差为 3.91°、2.47°，V72 为 7.59°。不确定的机位按 V25 显示。V72 以一盏路灯的投影标定日光方向，第二盏灯两个投影点留出复测，影子位移误差约 3.74 和 3.35 像素。该光照条件与照片 EXIF 时间有出入。
- V24 的石层、门框和告示与 V72 分区取样。两份影像都看不清的位置只按临近同层石面补齐。门洞上层的两人和 V72 两辆敞篷车上的人使用 HSRD-100 扫描替身。V157 只露出红车侧面。车头、车底和被遮住的座椅由可见轮廓约束，不据此认车型或车牌。底盘刚性跨过坡变，轮胎单独随地面落位。三处玻璃与镀铬件反射均取自实景对位的三维街道。门前 305,312 个高度采样检查的是网格连续性。自 2008 年以来更换的石块与遮挡后的磨损无法逐石确认。
- V88 在对应机位附近接入斯特拉霍夫方向的 IPR 远景。实测网格的天际线边缘距离 8.46 至 12.38 公里。该处为长焦地标对照，未增加远景街道漫游。详见[来源、摄影测量、材质和回归命令](../../scripts/europe/prague/cupola/README.md)。

### 雨后南街、冬季停车和 262/9 拱廊

- **M → 小城圣尼古拉教堂**。第 60 个索引的石阶回望取自 2021 年 6 月，61、62、65 对应 2010 年 1 月的 V133、V132、V134，63、64 对应 2019 年 5 月的 V111、V112。按 **R** 进入同机位对照。日期只在对应机位和由它出发的行走中生效。雪、湿石面、路障、露台、车列与桌边坐客一起切换。三组分别定位 7、25、2 辆车。V111 下缘经过的白车与没有可靠深度的行人不补。原片来源、衍生纹理和限制见 [cupola/CREDITS.txt](../../web/europe/prague/cupola/CREDITS.txt)。
- V111、V112 两台相机使用同一扇窗和同一辆车上能明确对应的点。轮毂、镜脚、灯边和门把共 19 对，6 对留出，留出视线最短距离的均方根从 43.1 厘米降至 4.8 厘米。窗和拱等留出点在 960 像素图宽下约为 3.8、5.8 像素。车辆轮廓采用估计尺寸和同排环境反射。桌边人物为 HSRD-100 的扫描替身，站姿分别按两张照片在 10 时 34 分和 35 分所见安排。座位和衣色存在推断。
- **路面**。沿南墙用 2023 IPR 正射图的 31 个中心定位菱形镶嵌，另 6 个中心复查均方根 2.9 厘米。菱纹到第一条浅色横带为止，后两条之间用深色石面。V112 雨后路面的 36 个缝线交点拟合、9 个复核，复核均方根 2.2 厘米。西侧车道从 ZPS_OPL 1000423761736 与实地高程纠正旧地形的隆起，无遮挡段 616 个相邻采样点相对摄影网格的高差均方根由 17.3 降至 2.4 厘米。三个数字都限于对应选区。修改 `lanes.js` 和 `paving.js` 的底网前先核对旧坐标和三角面引用。
- **钟楼踏步**。V24 画幅 960 × 1280。22 个路缘点在原机位的拟合偏差由 22.26 降至 1.07 像素，排水盖 4 角从 7.51 降至 0.24 像素。路缘中段最大步差约 8.9 厘米，衔接原有两端时保留 19 厘米高差。2008 年照片里的车道标线与 2023 年实测存在差别。地形三个坐标对应七个底网顶点，未触及 `street.bin` 的原始顶点。门口 305,312 个位置检查独立铺面与门槛是否穿插。
- **临街屋面和店铺**。262/9 的房号取自 s9rear 捷克文原注。山花两侧共 18 个小圆孔、17 个长孔，四座老虎窗、两座烟道和双烟帽以照片、2023 IPR L16 复核。88.752 平方米正坡含附属物，取样高度均方根差由 0.539 降为 0.278 米。照片与航测均有参与建模。按 V111、V112、s117 的重合特征确定藤冠外包络、门内玻璃柜、灯、两块菜单牌与座椅。竖灯带中心深度约 3.71 米，光线最短间距 8.1 厘米。为使门底不露出旧地形纹理，沿商铺后墙和步道边界重裁拱廊铺地，从 226.56 增至 236.88 平方米。校验场景时从牌后向上坡转弯，沿中间和两侧共 1,443 个位置试走。门内活动、背面细节、瓦片磨损及不可见铺装暂未核实。

## 圣救世主教堂

在漫游中选择「圣救主堂」进入克莱门特学院的教堂。中轴向东可望主祭坛，沿中殿走到十字厅能看到八面高窗和浅穹顶。[平面、照片与重建步骤](../../scripts/europe/salvator/interior/README.md) 记录了 1887 年平面图、IPR Praha 定标及参照照片的来源。

- [vaults.js](../../web/europe/salvator/interior/vaults.js) 按实际挡住高窗的入口拱背重算开口，保留原墩位与 2.212 米的拱深。按 Aconcagua 的 `in6L`、Björn S... 的 [in27L](https://commons.wikimedia.org/wiki/File:Prague_14.07.2017_Interior_of_St._Salvator_Church_(36638242621).jpg) 和 [in34L](https://commons.wikimedia.org/wiki/File:Prague_16.07.2017_Interior_of_St._Salvator_Church_(36469530540).jpg) 的顺序，拱缘中心竖向偏差由 37.78、31.56、24.59 像素降到 1.19、1.31、0.04 像素。这些标记参与了校准。
- [bays.js](../../web/europe/salvator/interior/bays.js) 对照展开的拱腹建两端呈圆瓣的饰框，壁柱刻出六道凹槽。[lantern.js](../../web/europe/salvator/interior/lantern.js) 分开鼓座窗洞、窗套、窗梃与玻璃，沿 `in30L` 顶心纹样起线脚。窗梃之间沿用同堂高窗 `in44L` 的小块玻璃纹理。[light.js](../../web/europe/salvator/interior/light.js) 在堂内灰泥和石材上结合实际窗面遮挡、拱后阴影和朝向估算漫射光。夜间沿用原灯光。部分纹样复用，窗洞进深、线脚厚度和光强未经现场测量。
- [drum.py](../../scripts/europe/salvator/interior/drum.py) 使用登记机位和原对照尺寸的 WebP。两张照片的曝光差异保留。按本次对照缓存，`in27L` 宽 1160 像素，31 个拱缘轮廓点的竖向均方根偏差从 28.39 降至 3.58 像素。`in34L` 宽 626 像素，28 个点从 21.00 降至 2.64 像素。两幅全图按 0–255 计的 RGB 通道平均绝对偏差从 48.96、70.46 降至 29.59、22.72。唱经席拱顶局部明暗变化仍与照片不符。以上是照片与模型局部对照，不能换算为建筑测量精度。
- [check.cjs](../../scripts/europe/salvator/interior/check.cjs) 使用 `--drum --seal` 复查 36 帧，覆盖中轴、侧廊、高窗、穹顶与夜景，未见背景像素漏出。八扇窗共检查 96 个透光位置和 88 个窗梃位置。另复查 10 处公共视点和 1,594 处落脚点。

## 离线重建与验证

原始数据由 [IPR Praha](https://geoportalpraha.cz/en/data-and-services/open-data) 提供，依 CC BY 4.0 标示 data base © IPR Praha。所有来源、各摄影作品作者、修改方式和授权见 [CREDITS.txt](../../web/europe/prague/CREDITS.txt)，外层发布时保留。

在项目根目录使用现有 Node 依赖 three、esbuild、playwright-core、Chrome，系统需要 curl、C 与 C++17 编译器。Python 3.12 环境需要 numpy、scipy、rasterio、mapbox-earcut、shapely 2、Pillow、opencv-python-headless。下载、编译、缓存、比较图和测试产物均放仓库之外。采集量较大，已有同版本的市政数据可直接复用。第三方数据集如更版，需核实图幅、控制点和授权再重编。

```sh
ROOT="$PWD"
SCRIPTS="$ROOT/scripts/europe/prague"
mkdir -p /tmp/ai-runs/home/europe/prague
cd /tmp/ai-runs/home/europe/prague
python3 "$SCRIPTS/sources.py"
python3 "$SCRIPTS/build.py"
python3 "$SCRIPTS/streets.py"
python3 "$SCRIPTS/gables.py"
python3 "$SCRIPTS/registration.py"
python3 "$SCRIPTS/pavement_check.py"
python3 "$SCRIPTS/vitus_art.py"
python3 "$SCRIPTS/details_art.py"
node "$SCRIPTS/lighting-vitus.cjs" 96
node "$SCRIPTS/verify-vitus.cjs"
python3 "$SCRIPTS/vitus_match.py"
python3 "$SCRIPTS/nicholas_art.py"
python3 "$SCRIPTS/nicholas_match.py"
node "$SCRIPTS/lighting-vitus.cjs" --nicholas 96
node "$SCRIPTS/verify-nicholas.cjs"
python3 "$SCRIPTS/nicholas_compare.py"
python3 "$SCRIPTS/credits.py"
node "$SCRIPTS/verify.cjs"
```

`build.py --output 外部临时目录` 可先做无覆盖试编。精确地块变更可用 `--reuse` 复用缓存。改变底层建筑、摄影源、材质图页或测区后应完整重编。esbuild 按 `binary` 嵌入 .bin，按 `dataurl` 嵌入 .webp。浏览时无需服务或在线令牌。

本地隔离检查按 16 个地块共测 12244 点，替换了 401 组原编号。切回实景后再次核查 153 个命中楼体的抽样点。以同一镜位保存原城、移除楼体及恢复原城三幅 JPEG，恢复后与第一幅的字节内容完全相同。30 组桥雕像覆盖开关共移除 5889 个三角形。另测桥面 220 条横断面的 3300 个行走点、桥门三列通行线共 294 个点、东岸桥坡 207 个点、西门六段台阶与门槛。使用 Chrome 从本地文件渲染 56 个外景与 28 个内堂检查机位，无 HTTP 请求或 WebGL 报错。内堂 45044 个步行网格相连，12 个公开机位均可从西门到达。此处验证不含外层整城全部模块、上线或用户实机验收。
