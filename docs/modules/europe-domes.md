# 佛罗伦萨主教座堂、纳沃纳广场与图拉真广场

`web/europe/domes` 提供四座可进入的教堂及三组相邻街景。教堂与广场按米建模，使用原型建筑的测绘轮廓、公开尺寸、平立剖面图、摄影与实拍视频。城市将这些地点移到布拉格，保留各广场内的局部关系。

**准确度边界**　有资料支持的尺寸可逐项核对。历史版画、不同年代的游客照片、低分辨率视频与现代地图之间存在差异。佛罗伦萨市政 LiDAR 只用于屋顶和部分标高。其余缺少完整激光扫描或施工测量，不能保证所有立面、屋顶、铺地、雕像或室内细节都达到实测 1∶1。场景也没有复原某一年的客流、施工围挡或所有商铺陈列。

## 场景接口

主入口为 [index.js](../../web/europe/domes/index.js) 的 `domes` 和 [fora.js](../../web/europe/domes/fora.js) 的 `await fora()`。局部原点取正门中心在广场上的投影，Y 为高度，正面朝 −X，沿 +X 进入教堂，+Z 为进门者右侧。朝向已按各教堂自身轴线旋转。地图原始坐标换算在 [streets.py](../../scripts/europe/domes/streets.py) 中。世界坐标、高程及地块由 [city.js](../../web/europe/city.js) 和 `web/europe/place` 管理。

|场景|主穹顶轴线 X / 外部最高点 Y（米）|教堂碰撞范围 [左、前、右、后]|附属场景范围|
|---|---|---|---|
|圣母百花大教堂 `fiore`|108 / 116|[−6, −49, 157, 49]|[−86, −87, 239, 88]|
|圣依搦斯堂 `agnese`|16 / 68.6|[−8, −26, 34, 26]|[−96, −174, 47, 175]|
|洛雷托圣母堂 `loreto`|10 / 43|[−3, −13, 33, 13]|[−127, −54, 121, 122]|
|圣母圣名堂 `nome`|12.41 / 52|[−3, −15, 27, 15]|与洛雷托共用，入口相对位置 [−19.5, 65.7]|

表中高度是模型约束值，包含顶部装饰。罗马数值结合教堂文献和照片估算。圣依搦斯堂室内中心 X 取 16.02 米。乔托钟楼以檐口 84.7 米为准，另有内缩屋顶和天线。

- 通过 `await domes[i].create()` 取得外景。每个场景都有 `group`、`update(time, night, camera)` 和 `dispose()`。日夜系数为 0～1，颜色空间为 sRGB。相机用于切换细节等级。切换内景后外层应移除旧组并释放其资源。
- `height(x,z)` 查询外景上表面。按 0.5 米网格栅格化，额外记录细铁栏的平面线段。教堂入口先查询 `domes[i].approach(x,z)`，非空时直接使用踏步或门槛高程，避免门楣阻断步行。图拉真附属场景也提供 `approach`，允许人从树冠下经过。古迹坑沿 [pit.js](../../web/europe/domes/pit.js) 的 29 点闭合轮廓裁去原地形和路面。底面在路面以下约 5.1 米。
- `await domes[i].interior()` 单独生成室内。返回的 `canWalk(x,z)` 排除墙、座椅与限制区域。`ground(x,z)` 供步行相机叠加 1.63 米眼高。圣依搦斯堂侧堂两级台阶分别升至 0.147、0.294 米。预设视角 `views` 含 `name, eye, target, fov?`，部分高空观察位用于看穹顶和彩窗。进入步行时应回到可站立点。
- `stonework.js` 按材质与观察距离合并表面。普通细节和近景细节分别在包围球外约 320、116 米隐去。远于整个场景包围球约 420 米后换成简化轮廓。当垂直视场角小于 32° 时，按画面放大率延长切换距离，最多延长至六倍，避免远摄时只剩简化的轮廓。高度查询始终来自细模。阴影、日夜主光、行人与广场铺装由主城维护。

## 建模依据与比照

全部来源、署名、原网址及许可见 [CREDITS.txt](../../web/europe/domes/CREDITS.txt)。图纸、馆藏目录及影片比照清单另见 [references.txt](../../scripts/europe/domes/references.txt)。图纸和实拍视频仅用于核对，未将视频帧当作贴图。

### 佛罗伦萨

- `fiore.js`、`flanks.js`、`terrace.js` 使用 [主教座堂管理处资料](https://duomo.firenze.it/en/discover/dome)、馆藏 4858 和 5290、Rijksmuseum 图版 RP-P-OB-39.191 和 39.205。西侧三扇深门洞、南北侧墙、三瓣后殿、八片穹面和白肋、东南段廊、乔托钟楼分开绘制。侧墙按早期盲窗、门洞及东侧两扇真窗布置。上部有瓦垄、露台窄道、绳栏与内侧金属护栏。北侧屋面缺少完整俯视资料，部分构造沿用南侧观测。
- `basamenti.js` 据 OSM 1272890931、门位、Palazzo Gamba 俯视图和钟楼全景还原西端四级踏步、转角、侧门引坡、窄条旧石、交叉铁栏与门槛。西阶外缘 X 为 −4.41 米，踏宽约 0.444 米，四级累计约 0.451 米。南北较小侧门中心 X 约 26.69 米，东侧大门分别约 77.25、76.36 米。比对实拍 `piazzaF_46`、`piazzaF_57`、`giotEast_4` 时改正了侧门位置、钟楼入口、铁栏和走道。公开图纸与照片不能提供逐阶标高实测值。
- `fiore-inside.js`、`fiore-sculpture.js`、`pavimento.js` 对应三廊四跨、三处各五间小堂、十字交叉厅、两座管风琴、唱经席、钟盘、墓碑、骑士像壁画与但丁像。穹顶按 45.5 米内对角线、53.85 米上廊、约 54.85 米开始弯曲和约 90 米的灯亭下缘设置曲面，投影瓦萨里与祖卡里的《最后的审判》。按[馆方彩窗资料](https://duomo.firenze.it/en/opera-magazine/post/6520/the-stained-glass-windows-of-the-drum-of-the-dome-of-santa-maria-del-fiore)区分七面彩窗，西侧已毁的《天使报喜》不补画。彩石地坪四跨图案分别绘制，小堂局部陈设有复用。
- `baptistry.js`、`canonici.js`、`urban.js` 包括圣若望洗礼堂、三门雕像及格栅、主教座堂博物馆、孤儿院凉廊、慈善会与沿街建筑。洗礼堂中心为 [−44.65, 1.25]，只提供外景。楼群沿 OSM 47 个建筑轮廓建模。无正视照片的地面层、背街和内院沿用本地构件。
- [firenze.py](../../scripts/europe/domes/firenze.py) 以佛罗伦萨市 2023 年 [DSM](https://opendata.comune.fi.it/page_dataset_show?id=dsm-lidar-2023) 和 [DTM](https://opendata.comune.fi.it/page_dataset_show?id=dtm-lidar-2023) 的 0.5 米栅格计算屋面相对高程。47 个 OSM 轮廓内保留 323 片坡面，投影面积约 16,787 平方米。对同源 60,125 个内点的高度绝对误差中位数 0.046 米，75 分位 0.229 米，90 分位 2.544 米。屋脊、烟囱、内院和高差突变处不能用光滑部分的结果代表。托斯卡纳区 [OFC 2023 正射影像](https://www502.regione.toscana.it/geonetwork/srv/api/records/r_toscan%3A66ca3807-815a-4bd1-b626-98ca240d72a2) 仅提供坡面明暗。`tiling.js` 依坡度与瓦垄方向铺贴现场照片，瓦缝、风化和缺瓦位置没有逐片测绘。
- `tribune-morte.js` 按 [Museo Galileo](https://brunelleschi.imss.fi.it/itinerari/galleria/CupolaSantaMariaFiore_5119.html) 和 [Sanpaolesi 图 11](https://bollettinodarte.cultura.gov.it/wp-content/uploads/Importer/1481821448639_05_-_Sanpaolesi_11.pdf#page=8) 建四处盲龛外廊，每处五面贝壳龛和六组双柱。三处有清晰的点云高程可校顶盖，东南处借用其坡度。中殿前段按 Sailko 的 `m4_0` 照片约 140 道瓦垄铺设，后段和另一坡沿用同一照片的表面。
- 北街甘巴宫的正面三开间与侧面五开间分别取自 Francesco Bini 的两幅实拍。核对沿街阳台和悬挂牌匾后，将相邻两块地上的窗带接成连续七窗。`gondi.js` 根据[佛罗伦萨民用建筑档案](https://www.palazzospinelli.org/architetture/stampa.asp?ID=826)、[2006 年橱窗实拍](https://commons.wikimedia.org/wiki/File:Torrini.JPG)和[2015 年露台俯拍](https://commons.wikimedia.org/wiki/File:Terrazze_del_duomo%2C_vedute_su_via_ricasoli.JPG)补入 Ranieri Gondi 宫的石拱、小圣龛、铁灯、内缩阁楼、天窗和对街陶瓦。顶层只在西边局部可见，其余开间和进深为估测。将瓦片沿檐口等距排列，保证梯形屋面上的瓦垄朝向稳定。

### 乔托钟楼所见的外穹、灯亭和南后殿

先逐项对照佛罗伦萨的航拍和钟楼视角、罗马高位实拍以及 AGEA 正射影像。纳沃纳圣依搦斯堂和图拉真广场双堂的铅皮仍有重复，圣尼古拉堂小穹顶可核对轮廓，现有罗马街拍无法逐片看清屋面。佛罗伦萨的差距集中在主穹瓦缝、鼓座圆窗上缘、中殿交界和三瓣小穹面的弯曲程度。下述脚本和坐标专用于佛罗伦萨。

- [vele.js](../../web/europe/domes/vele.js) 和 [vela_layers.py](../../scripts/europe/domes/vela_layers.py) 依 [Dudva 从乔托钟楼拍摄的原片](https://commons.wikimedia.org/wiki/File:The_dome_of_Florence_Cathedral.jpg)分别展平西、西南两坡。西面中线取 84 个横缝交点，沿 36.888 米曲面铺 83 排，排距中位数约 0.449 米。最上、最下排只露出部分，位置为估计。白石脊与鼓座取自 [Jebulon 露台照](https://commons.wikimedia.org/wiki/File:Duomo_cot%C3%A9_droit_cath%C3%A9drale.jpg)。每坡三排各三孔，方框内凹圆孔依次高约 63.24、73.25、83.50 米，孔距随穹面收窄。检修小门仅在有照片佐证的西坡和[南坡](https://commons.wikimedia.org/wiki/File:Firenze-cupola.jpg)设置。未拍全的六面沿用相邻两坡的表面，水迹和局部补瓦不能视作原位复测。
- [tamburo.js](../../web/europe/domes/tamburo.js) 还原八面圆窗与东南一段石廊。根据 [Zairon 东侧照片](https://commons.wikimedia.org/wiki/File:Firenze_Cattedrale_di_Santa_Maria_del_Fiore_Esterno_Coro_Est_04.jpg)及馆藏 [9215](https://duomo.firenze.it/it/scopri/museo-dell-opera-del-duomo/le-sale/galleria-della-cupola/9215/baccio-d-agnolo-sezione-del-fregio-del-tamburo-della-cupola-replica) 画出中部 11 处透空拱、两侧外突转角、回廊和石栏。中殿屋脊在 X 约 80.66 米收头，避开西圆窗。市政高程在 X 79.2 至 80.55 米及 81.2 至 81.78 米的中位数分别为 46.72 和 43.31 米。
- [lanterna.js](../../web/europe/domes/lanterna.js) 对照[馆藏剖面模型](https://duomo.firenze.it/en/discover/opera-duomo-museum/the-halls/galleria-della-cupola/9224/modello-della-lanterna)及 [Rhododendrites 的露台实拍](https://commons.wikimedia.org/wiki/File:Duomo_Firenze_terrace_%2861451p%292.jpg)，建八组带卷托的扶壁、贝壳龛、凹槽、深窗、铁栅、围栏、锥顶和金球。金箔明暗包含摄影光照，远山及西北坡背光与原片不同。平台标高约 90.772 米，仅供外景观看。经 `terraceVisitors(people,site)` 追加 27 位驻足游客，使用项目内 Digital Reality Lab 的 [HSRD-100](https://huggingface.co/datasets/digitalrealitylab/HSRD-100) 授权扫描，站位依据远景分组估计，部分人物复用。两档网格、各 48 帧姿态的栏杆和立柱最小净距约为 3.25 和 3.72 厘米，鞋底离台面 1.2 至 1.8 厘米。原城模式、室内以及 340 米外不显示这批游客。
- [calotte.js](../../web/europe/domes/calotte.js) 三处小穹分别使用 [tribune_surfaces.py](../../scripts/europe/domes/tribune_surfaces.py) 按市政 DSM 拟合的曲线。上部十排来自 Rhododendrites，较低的 24 排、檐下尖拱和六瓣石栏取自 [Julian Lupyan 南后殿近照](https://commons.wikimedia.org/wiki/File:Apse_of_Southern_Transept_Exterior%2C_Santa_Maria_del_Fiore%2C_Florence%2C_Italy.jpg)。石栏后两个受遮挡的瓦带沿用末排纹理。南侧两坡提供材质，其余角度与东、北两座复用，顶部和檐沟隐蔽段由可见坡面延伸。

将采样栅格与模型做平面配准后，主穹 6653 个内点的径向残差中位数为 0.119 米。小穹下表以同一批栅格拟合和回测，排除了边缘及檐沟。数值只说明与这份高程图的吻合程度。

| 方位 | 采样点 | 高度绝对差中位数，改前 → 改后（米） | 高度绝对差第 90 百分位，改前 → 改后（米） |
| --- | ---: | ---: | ---: |
| 南 | 790 | 0.683 → 0.060 | 1.359 → 0.161 |
| 东 | 774 | 0.475 → 0.064 | 0.936 → 0.234 |
| 北 | 797 | 0.503 → 0.060 | 1.258 → 0.171 |

[vele.json](../../scripts/europe/domes/vele.json) 记录原片、许可、SHA-256、裁切框、局部相机、上方向和主点偏移。原片拟合后裁切只换视场和主点。下表为重投影均方根误差，单位像素，斜线两侧依次为原图与展示图。留出点未参与相机求解，但可能用于标记几何或纹理，不能用作独立测量。

| 机位 | 原片 → 裁切 → 展示 | 控制点 | 留出点 |
| --- | --- | --- | --- |
| `c3_9` 西侧瓦缝 | 4000×3000 → 2100×3000 → 630×900 | 21 点，8.99 / 2.70 | 两面中央 6 孔，5.00 / 1.50 |
| `d1_6` 南后殿转角 | 5637×3758 → 2400×1968 → 600×492 | 7 点，28.43 / 7.11 | 石饰 2 角，7.52 / 1.88 |

南后殿额外以轮廓和转角线约束横向位置。左侧墙体、顶端瓦列及右下斜撑仍有偏差，不能从两个留出点推断整幅画面的精度。

#### 圣母百花主穹西南面与鼓座

[教堂管理处对穹顶的说明](https://duomo.firenze.it/en/discover/dome)和 [Museo Galileo 的八角穹资料](https://brunelleschi.imss.fi.it/itinerari/galleria/CupolaSantaMariaFiore_5119.html)用于辨认穹面、鼓座与下方盲廊的位置。按既有市政 DSM 剖面和馆藏 [9215 号檐饰模型](https://duomo.firenze.it/it/scopri/museo-dell-opera-del-duomo/le-sale/galleria-della-cupola/9215/baccio-d-agnolo-sezione-del-fregio-del-tamburo-della-cupola-replica)区分东南有廊的一面与西南裸露的旧砌体。下列尺寸来自照片对位，馆藏模型未提供西南面托石的实测尺寸。

[fiore-tamburo.js](../../web/europe/domes/fiore-tamburo.js) 只用于西南面。旧版把墙上拍到的日影、托石连同几何盒一起画了两遍。现按 [Jebulon 的街面照片](https://commons.wikimedia.org/wiki/File:Duomo_cot%C3%A9_droit_cath%C3%A9drale.jpg)和 [Rhododendrites 的侧廊照片](https://commons.wikimedia.org/wiki/File:Duomo_Firenze_terrace_%2861451p%292.jpg)重设 12 个托石。由左数第 10、11 个中心相距约 1.18 米，横向间距多数约 1.48 米。托石有突出上盖、下座与短铁件，检修口、檐沟下的小口、红瓦滴水边和两根转角石柱分别成形。[tamburo.js](../../web/europe/domes/tamburo.js) 保留圆窗原半径，绿白镶板止于两端石柱，铁条与照片中的实际格线对齐。[vele.js](../../web/europe/domes/vele.js) 在西南坡末排留出三个方孔。仅过渡最下方十排的横向纹理坐标，保留 83 排瓦的原标高。

用 `python scripts/europe/domes/fiore_tamburo.py --photos 目录` 从校验通过的 `m5_4-raw.jpg` 重建 [独立图集](../../web/europe/domes/fiore/tamburo.webp)。墙上原先被托石和投影遮挡的部分借用同墙邻近石料，出处见 [署名](../../web/europe/domes/fiore/CREDITS.txt)。用 `node scripts/europe/domes/fiore_tamburo_check.cjs` 读取实际几何缓冲区。以下为固定相机下 12 个托石顶板外沿中点与照片的二维距离，单位为展示图像素。

|原片及展示尺寸|均方根误差，改前 → 改后|改后最大误差|
|---|---:|---:|
|街面 `m5_4` 780×1250|19.64 → 8.62|9.43|
|侧廊 `flankF_110` 590×661|15.85 → 11.42|12.55|
|[乔托钟楼](https://commons.wikimedia.org/wiki/File:The_dome_of_Florence_Cathedral.jpg) `c3_9` 630×900|11.22 → 3.30|4.28|

前三张均参与过细节检查。另用未参与托石落位的 [Zairon 西南实拍](https://commons.wikimedia.org/wiki/File:Firenze_Cattedrale_di_Santa_Maria_del_Fiore_Esterno_Cupola_1.jpg)留出 12 点。原片自 (2100,1770) 裁取 1912×1530 后缩放至 48.8%，仅在托石行按两侧砌体边缘量横向位置。横向均方根误差由 40.15 降至 11.09 像素，最大 14.14 像素。该项没有标定镜头和深度。西南盲廊锥顶在部分模型视角仍遮挡圆窗下圈，保留原有三处 DSM 拟合轮廓。侧廊砖墙的阴影、圆窗反射和瓦片磨损仍有偏差。

### 佛罗伦萨的唱经席与彩石地坪

- [主教座堂管理处藏品 11099](https://catalogo.duomo.firenze.it/operedarte/11099) 和[改建沿革](https://duomo.firenze.it/it/opera-magazine/post/11098/il-coro-di-marmo-del-duomo-di-firenze)给出大理石围栏的形制、三个入口和尺度。`fiore-choir.js` 把 23.34 米解释为相对两边压顶外沿间距，高 1.50 米。目录没有给出直径量取轴线。栏内三级折返踏步、前后台座、讲经台、两翼席位和斜向木门取自 Pufui PcPifpef 的 2017 年 12 月俯拍。浮雕细部、被席位挡住的台阶和家具尺寸仍有简化。
- [choir_stations.py](../../scripts/europe/domes/choir_stations.py) 按围栏中心线距中轴 11.34 米、八个压顶转角拟合两幅图。`cross_10` 在 840×783 上为 6.434 px，`cross_11` 在 800×771 上为 5.286 px。把另 23 对可辨认的踏步与嵌片角点按估计高程投回水平面，两幅图之间的平面位置差中位数为 0.485 米，最大 1.036 米。[这两台俯视相机](../../scripts/europe/domes/choir_stations.json)仅供对照。
- `pavimento.js` 在唱经席外圈的 72 个矩形饰框中交错铺排椭圆和菱形嵌片，保留六种可辨认的实拍石纹。按侧堂边界裁开相接处的底板。石缝走向和饰框次序按照片排列，局部纹理有重复。

#### 中殿三个不同的石饰区

[教堂管理处藏品 9425](https://duomo.firenze.it/it/scopri/cattedrale-di-santa-maria-del-fiore/9425/pavimento-marmoreo)记录了 1500 至 1660 年间铺设的约 8200 平方米彩石镶嵌，这一面积指全堂。Rijksmuseum 平面 RP-P-OB-39.191 在 1920×2895 图上相邻柱心间距约 327.2 像素，模型对应 19.846 米。平面用于辨认各跨次序与大纹样。地面细节按照片校正。

[fiore-intarsia.js](../../web/europe/domes/fiore-intarsia.js) 从西入口向穹顶依次绘制八角铺地、星盘和叶纹圆盘。下列 6 张实拍裁成 24 个局部，位于 3488×4072 的 `atlasIntarsia.webp`。原图网址、作者、校验和及逐块归属可用编号查询 [photographs.json](../../scripts/europe/domes/photographs.json) 和 [CREDITS.txt](../../web/europe/domes/CREDITS.txt)。

|实拍编号与日期|作者与许可|用途|
|---|---|---|
|`fi22-raw` 2022-08-31|Chabe01 · CC BY-SA 4.0|第一跨八角中章与三种条石。宽 960 图上八个转角拟合均方根 0.693 px|
|`c0_2-raw`、`c0_4-raw` 2010-04-20|Txllxt TxllxT · CC BY-SA 4.0|第二、三跨各自的同心纹、外圈、三角嵌块与侧廊接缝。两机位均在南侧廊|
|`fiNav1-raw`、`fiNav2-raw` 2023-04-17|Zairon · CC BY 4.0|第二跨两侧不同的旋花和 OPA 字样。宽 720 图上各 26、23 点拟合均方根 4.026、3.747 px|
|`fiNav4-raw` 2023-04-17|Zairon · CC BY 4.0|星盘、八角饰块、分段石带和陶瓮。宽 810 图上 50 点拟合均方根 9.050 px。被挡住的铭文留空|

[两处相机](../../scripts/europe/domes/intarsia.json)保留相片的滚转角，分别是内景下标 12 和 13。以 960×640 实拍同时拟合地面图案和建筑，表内均为参与拟合的数据。圆弧用曲线一阶法向距离，直缝用垂直距离。柱脚遮挡和照片透视对远端锚点影响明显。第一台眼高达到优化上界 1.81 米，第二台为 1.647 米，均为模型对位值。

|内景机位|9 个图案中心|圆弧采样|10 处直缝|柱心与门槛|
|---|---|---|---|---|
|12 红陶瓮与镶嵌星盘|5.330 px|54 点，2.947 px|6.208 px|5 点，20.455 px|
|13 大理石叶纹圆盘|8.296 px|33 点，3.910 px|3.765 px|4 点，15.363 px|

- 第二跨中央陶瓮在 2010 和 2023 两次摄影均可见。按可见轮廓估高 0.784 米，中心 [31.599, 0]，阻挡半径 0.57 米。检查 `z = ±0.69` 米两条行走线可通行。保留第四跨座位。2021 年 Armin Kleiner 和 2022 年 Zde 的照片显示坐席布置有变，各处取景不对应同一天。
- 外圈被遮或超出取景范围时，只按同一跨同一图案的对称关系补齐。陶瓮背面看不到，仍按正面简化延续。部分扇区接缝、石材色差和反光无法逐块核对。
- [intarsia.py](../../scripts/europe/domes/intarsia.py) 使用 NumPy、SciPy 和 OpenCV。`--check` 对照两台相机和 10 处透视裁切的登记值。复算一致只代表参数可重建。更新相机时用 `--write`，再同步内景预设并重检图集裁切。

#### 第二跨南侧石缝与四处地面反光

[第二跨实拍](../../web/europe/photographs/fiore/c0_2.webp)近处的紫斑石是八角形，两边是窄红条。旧模型的石带在距中轴 11.227 米处结束，侧廊的圆环和大方框盖住了这里。[fiore-intarsia.js](../../web/europe/domes/fiore-intarsia.js) 按原相机将石带接到距中轴 11.444 米处，再接八角石。用这幅照片量得八角石对边约 0.49 米，外框宽约 1.04 米。八个角和四个框角的拟合误差为 4.97 px RMS，最大 10.46 px。第二跨外圈扇贝纹延至横缝，东南角带字石只出现一次。第三跨也将西南角可见的石带延至取景边缘。

[fiore_seams.cjs](../../scripts/europe/domes/fiore_seams.cjs) 用本地原片与 `dwebp`、`cwebp` 重做 [seams.webp](../../web/europe/domes/fiore/seams.webp)。`--check` 复核 12 个点及生成文件，`--write` 更新。八角石与两块窄条所在的 632×272 小片里，66,094 个纹素来自对应位置，73,750 个取同石或对侧的对称位置，32,060 个沿最近可见断面延续。另一侧同类位置沿用对称推断。门扇上的两格亮窗取自照片左缘，保留原门框位置。门槛、窗台和被遮挡的石料尺寸仍有估计。出处与许可见[独立署名](../../web/europe/domes/fiore/CREDITS.txt)。

[fiore-polish.js](../../web/europe/domes/fiore-polish.js) 在中殿与侧廊石面上按观察方向求反射线与侧墙长窗、西端亮窗和北门玻璃的交点。前两跨保留盲窗，柱脚、陶瓮与长椅下按平面位置减光。夜间只保留地面漫射与室内照明。散射范围和石材反射强度由实拍估计，第三跨北廊原片已有部分固定亮斑。木栏前高光仍较宽，门窗周边色温、远端墙壁及坐席遮挡都有偏差。

同机位独立离线渲染后，运行 [fiore_paving_check.py](../../scripts/europe/domes/fiore_paving_check.py) 并依次传入两个渲染目录。按登记分辨率、固定矩形和 8 位 sRGB 的加权亮度计算平均绝对差。坐标以左上为原点，不含右、下界。部分纹理取自同一参照照片，表中数值只衡量所列区域的画面差异。

|实拍与地面区域|像素范围 (x, y) 至 (x, y)|调整前|调整后|
|---|---|---:|---:|
|`c0_2` 第二跨|(0, 156) 至 (960, 640)|53.45|14.88|
|`c0_2` 近处八角石|(0, 491) 至 (552, 640)|86.05|8.14|
|`c0_4` 第三跨|(0, 166) 至 (960, 640)|34.20|16.67|
|`ficant_9` 北侧廊|(0, 420) 至 (649, 810)|49.37|24.15|
|`fiFrame` 木栏前|(0, 1139) 至 (720, 1280)|48.96|35.25|

另从侧向、俯视和回望机位查接缝。竖屏 9∶16 扫描时，从 (114, 1.63, −15.67) 朝南看，在远端小堂约 10.72 米高的拱背与填墙交界处出现 1 个背景像素。[fiore-inside.js](../../web/europe/domes/fiore-inside.js) 让填墙下缘伸入拱石 18 毫米，同一机位复测通过。横、竖两种视角各 4,266 帧和夜间 408 帧均未检出背景穿出。室内总三角形由 341,237 变为 340,437，材质批次由 10 增至 13，新增贴图 57,876 字节。

### 第三跨北侧廊、第四跨及但丁像

[教堂管理处的地坪说明](https://duomo.firenze.it/it/opera-magazine/post/4758/il-pavimento-di-santa-maria-del-fiore-il-tappeto-di-marmo-per-la-cattedrale-del-granduca)、[图纸档案 5550](https://catalogo.duomo.firenze.it/disegni/5550)与前述 Rijksmuseum 藏图用于逐跨辨认。[管理处专题片](https://www.youtube.com/watch?v=Z0VtWKrbVfo)的 00:06、00:09 展示图纸和第四跨，00:22 至 00:30、01:08 至 01:14 可见西侧近景。[VR World 360 的现场视频](https://www.youtube.com/watch?v=HIc3-XP6IeU)在 00:29、00:40 拍到第二跨附近，00:42 至 00:54 经过带黑椭圆、星轮和菱形嵌石的侧廊。片中图纸与游客实拍分别标记。影片仅作观看核对，没有嵌入场景。

- [fiore-intarsia.js](../../web/europe/domes/fiore-intarsia.js) 和 [fiore-quarto.js](../../web/europe/domes/fiore-quarto.js) 将第三跨中殿的四叶小花、断续环形铭文、侧廊的透视轮和纵向带分开。透视轮按四排错开的十二组菱形复原，左右轴心各带八角饰和黑椭圆。轮盘位置由前后柱脚、图纸和隔壁中殿圆章共同判断。旧照被鞋、栏柱挡住的字未补写。未拍全的南侧轮盘按对侧镜像估计，南侧近端横带仍来自该侧近照。
- 第四跨中殿按图布置四组边角方框、四组五圆和中央六瓣。两侧廊各有两块十六辐圆轮，中间是带两侧半圆轮的八角轮。东端在中殿用三圆两长框对接唱经席。侧廊由五圆纹转入斜向石带，沿八边形外圈剪裁。木栏前可见的红菱形与窄嵌条靠南，拍摄者面向北墙。版画不能辨认石色，未拍清的各块沿用同堂石样。投影、铭文和拼缝远未达到逐石实测。
- [fiore-north.js](../../web/europe/domes/fiore-north.js) 对照[馆藏 5654](https://catalogo.duomo.firenze.it/operedarte/5654)与 2019 年正面照片，将但丁像居中置于第四跨北墙长窗下。按照片重做五孔画框、门斗上下两层、窗下斜槛、近拱拉杆及两排交叉木栏。2011 年的临时拦绳仅保留靠墙段。2019 年画旁已看不到旧照中的小挂件，因此没有加回。从中殿西侧向东望两处圣器室时，原先过低的斜通道挡住左边管风琴，现已将通道拱脚升到 15.17 米，保留西端进堂、两边过道及原有机位顺序。下标 5 随画框移至 X = 71.291 米。

[quarto.py](../../scripts/europe/domes/quarto.py) 生成 [quarto.json](../../scripts/europe/domes/quarto.json) 的两台可步行相机并保留照片滚转角。下表的图像误差均为相应参照尺寸下的均方根。留出的点没有参与相机拟合。它们只能验证近处图案和部分建筑关系，全堂尺寸仍有估算。

|下标、原片及许可|拟合对象|另行检验|
|---|---|---|
|14 [Joanbanjo，2011-02-25](https://commons.wikimedia.org/wiki/File:Flor%C3%A8ncia%2C_Santa_Maria_del_Fiore%2C_interior.JPG) · CC BY-SA 3.0，1080×810|9 处地面标记 4.966 px，37 个弧边采样 1.945 px，4 个石缝点 8.719 px。近柱轮廓 6.961 px，两处管风琴拱尖 7.159 px|两处椭圆中心 4.880 px，第三跨东侧角圆章中心 8.508 px|
|15 [Yair Haklai，2019-04-22](https://commons.wikimedia.org/wiki/File:Dante_and_His_Poem_by_Domenico_di_Michelino_on_the_north_wall_of_Santa_Maria_del_Fiore.jpg) · CC BY-SA 4.0，720×1280|附柱、画框、门扇、窗玻璃 16 点 5.717 px，木栏下石缝 4 点 1.511 px|西柱脚、东柱及窗台 3 点 12.130 px|

[Arnaud 25 的照片](https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore_0036.jpg)底部仅有约 107 像素可测五圆纹。五点 5.971 px，四个邻缝点 5.500 px。由此估算四角小圆沿两轴各偏 1.711 米，模块宽 5.492 米。该纹样在多处重复，[quarto_checks.json](../../scripts/europe/domes/quarto_checks.json) 只记录相对尺度，不指定游客眼位。

[quarto_stones.py](../../scripts/europe/domes/quarto_stones.py) 在图集打包前校正曝光、剪裁可读字迹并分块填石。2464×3716 的 `atlasQuarto.webp` 含 17 个局部。Txllxt TxllxT 的 `c0_4-raw` 提供花心，Joanbanjo 的 `ficant_9-raw` 提供侧轮、栏带、柱座、木材和第四跨绘图用石样。[Zde 的 2022 年照片](https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore,_Florence_Cathedral,_interior,_223756.jpg)提供斜向通道玻璃面板。Yair Haklai 的 `fiFrame-raw` 提供门板、檐饰、木纹及南侧红石和底石。Zairon 的 `m1_0-full` 用于对照门斗侧面。原作、各图集内的对应名称和许可链接见 [CREDITS.txt](../../web/europe/domes/CREDITS.txt)。

[check.cjs](../../scripts/europe/domes/check.cjs) 回归下标 12 至 15 的眼位及四条侧廊路线，连同每边 0.31 米的横向偏移共 8172 个采样，再测斜通道 338 个位置。独立浏览器内对 711 个可走点各看六个方向，4266 帧未见背景穿出。远端小堂曾有 0.268 米长的共面接缝，已将门洞墙面改在柱后起步并补拱后衬墙。把近裁面从 0.043 米调到 0.5 米，在同一 729×612 图比较 RGB 平均绝对差超过 42 的连通区域，拱脚最大区域由 129 像素降到 7 像素。门斗和高檐当前分别为 11 和 54 像素。此项会受反锯齿与后处理影响。

### 罗马

- `baroque.js`、`rome-reliefs.js`、`rome-inside.js`、`sanctuary.js`、`agnese-interior.js`、`twin-altars.js` 对照 Churches of Rome 平面及分区说明、都灵科学院藏 1684 年洛雷托剖面和 [Turismo Roma](https://www.turismoroma.it/it/luoghi/chiesa-di-santagnese-agone) 资料。三堂分别有双钟塔凹立面、方基八角穹顶与椭圆空间。铅皮接缝、砖瓦低屋面、灯亭和帽顶按各堂照片分别取材。
- 圣依搦斯堂的壁画、穹隅四德、绿石柱、主祭坛、四座壁龛、管风琴、英诺森十世纪念碑、铜鹰地栅和侧圣像均有近景。外立面多位天使与部分内部装饰共用同一原型。洛雷托主祭坛、六边形天窗和圣苏撒纳、圣名堂穹顶装饰及贝尔贡迪浮雕分别投影。洛雷托部分外侧天使和圣名堂圣路易小堂缺少足够清晰的正面原图，保留相应壁龛或深色画框。没有开放地下室和圣器室。
- `rivers.js`、`water.js`、`navona.js`、`navona-ends.js` 绘制四河喷泉、方尖碑及广场两翼 19 组建筑轮廓，含潘菲利宫、布拉斯基宫、圣心圣母堂及洛林人圣尼古拉教堂外观。人物依照片描出正面轮廓，再按估计厚度构成浮雕。背面形体、褶皱与水流为近似。南北喷泉、座椅和铺地另由 `web/europe/place` 处理。
- `trajan.js`、`ulpia.js`、`insula.js` 按测绘位置布置图拉真柱、伞松、近邻街区与乌尔皮亚大殿遗迹。柱心 [−28.05, 31.75]。保留双排残柱和南侧复立部分，草土分布、铺地、台阶和落地柱段按实拍校准。螺旋浮雕仅有部分照片覆盖，不具备整卷逐段雕刻记录。遗址分布混用了整修前后资料。
- `loreto-cage.js`、`loreto-front.js`、`loreto-bell.js`、`fornari.js` 分别处理洛雷托灯亭的八个拱洞、正侧门浮雕和四级石阶、通透钟楼及面向后街的兄弟会建筑。`marian-cupola.js` 与 `rome-reliefs.js` 区分圣名堂八个拱窗、顶层雕像、封印和穹肋。雕像由照片轮廓和估计厚度构成，有复用的背面。`rome-night.js` 按纳沃纳夜拍估计局部照明，色温与强度未经现场仪器测量。
- [rome_views.py](../../scripts/europe/domes/rome_views.py) 保存圣名堂两机位的楼层、拱窗、檐线和十字架标注。`d2_10` 与 `m6_1` 分别为 22 点 8.545 px、26 点 7.885 px。[forum_views.py](../../scripts/europe/domes/forum_views.py) 对照洛雷托正、侧、背面时，`smdl37`、`smdl72`、`smdl70` 的标注点径向均方根误差分别为 9.311、16.708、21.009 px。图拉真广场影片 352443172 第 5.72 秒用 21 个地标拟合，640×360 图上为 8.683 px。此处测量的是机位和轮廓的吻合度。

**洛雷托圣母堂的圆窗和灯亭**

[loreto-oculi.js](../../web/europe/domes/loreto-oculi.js) 在八个区段切开铅皮，沿屋面弧度连接上下两排石圈。大圆窗有内凹的多道石口，小窗上方的圆拱檐和三角檐交替排列。深色窗底表示窗内暗部。正面及可辨字的侧面保留 MDXCVI 铭牌。[loreto-cage.js](../../web/europe/domes/loreto-cage.js) 保留近远景各八道贯通的高拱，上层方窗退到窗台后面。穹顶与灯亭的局部遮光按 192 个天空方向计算，日夜共用。未改全局光照或拍摄机位。

框架沿用 [1684 年剖面图的既有建模记录](../../scripts/europe/domes/references.txt)。本次未重新取得剖面原图。以原机位的顶球和穹脚做竖向参照，BeshevI 的 `smdl37`、Jastrow 的 `smdl72` 和 Jorge Franganillo 的 `d2_6` 估计上窗中心约高 28.13、28.20、28.01 米。斜上方照片可辨银灰铅皮，2022 年侧照里另有明显的锈褐色条带。两者的光照、年代不同。背侧屋面、罩檐厚度和隐蔽面仍有推算。原片和许可见 [photographs.json](../../scripts/europe/domes/photographs.json)。

[loreto_lantern.py](../../scripts/europe/domes/loreto_lantern.py) 用固定框内亮度小于 45 的最大四连通暗区估计窗孔可见宽度。最后一栏为较大固定框的 RGB 通道平均绝对偏差，范围 0 至 255。测量不做画面平移、调色或再次拟合。

|机位|实拍孔宽 px|模型孔宽 px|局部颜色偏差|
|---|---:|---:|---:|
|正面 smdl37|35|47 → 37|57.54 → 55.38|
|斜上方 smdl72|32|42 → 34|52.90 → 47.98|
|侧面 d2_6|16|21 → 17|65.53 → 65.42|
|留验 Pe-Jo 的 vetC|10|11 → 11|56.28 → 55.01|
|留验 Panek 的 smdl70|后街建筑遮挡|仅检查灯亭|54.98 → 56.04|

侧面大窗中心仍高约 9 像素，逆光背面颜色偏差略增。Falk2 的 `py_19-3840` 原图第 888 和 897 行，两处孔宽各约占石圈外径 48%、50%，模型内外半径比约 53%。斜视、内凹和轮廓读数都会影响该比值。夜间仅检查模型遮挡和显示，缺同机位实拍。

使用 `python scripts/europe/domes/loreto_lantern.py --sources "$side" "$other" --compare "$plates" "$before" "$after"` 复查。`$side` 和 `$other` 分别指向 `d2_6-raw.jpg`、`py_19-3840.jpg`，后三个目录放对照 WebP、改前与改后的同机位截图。几何改动后用 `node scripts/europe/domes/loreto_lantern.cjs --bake "$work" 192` 重算 `loreto-cage-sky.bin`，其中 `$work` 是 `/tmp/ai-runs/` 下当日目录。再不带参数运行 [loreto_lantern.cjs](../../scripts/europe/domes/loreto_lantern.cjs)，校验 78,820 个顶点的遮光数据，近远景各查 294,984 条屋面视线、784 条窗底视线、520 条拱洞及 520 条侧壁视线，另用 1,150 条斜向视线检查上窗下角。

**洛雷托圣母堂的八角鼓座外窗**

- [loreto-front.js](../../web/europe/domes/loreto-front.js) 在方形露台与上檐之间逐面建墙。[loreto-openings.js](../../web/europe/domes/loreto-openings.js) 将正窗上方的两道弧檐分开，保留中间凹槽与小天使浮雕。正窗四列五排，窗下六根石栏杆之间露出暗面。侧窗四列四排，上方为三角山花。四个斜面开出带半穹顶的盲龛。原有实拍砖样在鼓座上约覆盖 2.21 × 0.84 米，沿水平砖缝分段排布。
- [loreto_tribune.py](../../scripts/europe/domes/loreto_tribune.py) 沿用登记机位，在照片上以上下两道檐口约束高度。正面用 BeshevI 的 `smdl37` 和 Jastrow 的 `smdl72`，侧面用 `smdl72` 和 Jorge Franganillo 的 `d2_6`。两张照片得到的正窗上弧顶标高分别约 17.84、17.77 米，侧窗山花顶约 17.52、17.53 米。侧窗下沿的两次估计相差约 0.63 米。斜面龛深暂取 0.535 米，未测量。背面同类窗、部分雕饰和砖缝复用可见面的特征。
- 另从 Falk2 的 [py_19 原图](https://commons.wikimedia.org/wiki/File:L06_693_Basilica_Ulpia%2C_Santissimo_Nome_di_Maria_al_Foro_Traiano.jpg) 核对格数和栏杆。该图未参与窗高拟合。在 3840 像素宽的照片上，以两檐的图像高度线性换算内弧顶、玻璃顶、栏杆顶及挑檐边四个位置，竖向均方根偏差从 10.74 降至 4.92 像素。栏杆顶单项偏差从 0.02 增至 5.62 像素。此项忽略檐口挑出深度和透视差。来源及许可见 [photographs.json](../../scripts/europe/domes/photographs.json)。
- 以 `check.cjs --plates loreto` 原机位对照，脚本中四个固定框的 RGB 通道平均绝对偏差按 0–255 计算。`smdl37` 为 60.32→56.00，`smdl72` 为 56.63→55.96，`d2_6` 为 77.19→76.17，Pe-Jo 的 `vetC` 为 54.32→52.50。实拍阳光、窗面反射和机位偏差都会影响数值。使用 `loreto_tribune.py --source "$cache/domes/photos/py_19-3840.jpg" --compare "$plates" "$before" "$after"` 可校验原图并重算，`$plates` 为带原始对照尺寸的 WebP 照片目录。
- 运行 `node scripts/europe/domes/loreto_tribune.cjs` 可复查八面墙的 62,656 条视线、68 格玻璃和 276 处龛面。此次视线均命中，龛面网格相对建模曲面的最大采样偏差 5.71 毫米，仅表示网格细分精度。改动几何后用 `node scripts/europe/domes/loreto_tribune.cjs --bake "$work" 192` 重算 `loreto-sky.bin`，再运行前述检查。`$work` 设为 `/tmp/ai-runs/` 下当日临时目录。遮光值按顶点位置校验，覆盖鼓座及窗饰 33,173 个顶点。

### 纳沃纳广场的铅皮穹顶、阶前铁门及南端喷泉

#### 屋面和门前石阶

- [ETH Zürich 收录的 De Rossi 1684 年图版](https://ethz.ch/content/dam/ethz/special-interest/arch/idb/holzer-dam/Lehrveranstaltungen/Vorlesungen/2023_FS/Bachelor_BaugeschichteII/26_Barock.pdf#page=94) 第 94、97、98 页分别核对阶梯平面、穹顶、剖面。[Albertina AZRom 61](https://sammlungenonline.albertina.at/objects/117060/rom-sant-agnese-kuppel-und-laterne-schnittschema) 用于理解灯亭剖面方案。落成轮廓用当代照片约束。
- [agone-roof.js](../../web/europe/domes/agone-roof.js) 按弧长分 20 排，八瓣分别有中缝、成对凸肋和檐下椭圆窗。起拱半径由 12.277 调至 10.672 米，覆铅段由 39.858 米升到 52.211 米，灯亭另建。立面和两塔的近景分件在 [agone-order.js](../../web/europe/domes/agone-order.js)、[agone-portals.js](../../web/europe/domes/agone-portals.js)、[rainaldi.js](../../web/europe/domes/rainaldi.js)。[agnese_lead.py](../../scripts/europe/domes/agnese_lead.py) 逐排记录现场接缝，将 Wilfredor 正拍、Grandmont 斜拍及 Jebulon 北侧高处的铅皮田字缝和石肋分别投影，校正大面积明暗。部分遮挡面沿用相邻同构件，不代表八瓣均有全幅原片。
- [agone_roof.py](../../scripts/europe/domes/agone_roof.py) 固定既有 `views.json` 相机，在相同行读天空边界，分别检验连续截面和实际输出的屋面三角形。两视角都用于定形。各项均为水平像素均方根偏差，不能当作独立测绘精度或全场景误差。近景网格含肋和叠边，共 22,608 面，远景网格 3,904 面。

|实拍宽高与可见轮廓点|原截面|新截面|当前近景网格|当前远景网格|
|---|---:|---:|---:|---:|
|`d3_2` 1200×800，24 点|27.45|9.76|9.75|9.67|
|`vetD` 1440×1138，13 点|51.63|7.09|9.85|8.11|

[1969 年《Strenna dei Romanisti》铁门图版](https://www.gruppodeiromanisti.it/wp-content/uploads/2014/10/1969-parte-1-pp.-1-175.pdf#page=51) 并列 1853 年 3 月的三种设计稿和实物转角照片。依右页实物和 [Wilfredor 正拍](https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_of_Sant%27Agnese_in_Agone%2C_Piazza_Navona%2C_Rome.jpg) 的八个柱头，正面七段分别为 8、4、8、4、8、4、8 格，两端各回折 4 格。柱头衔枝鸽、卷草、透空十字、下段竖杆和斜回扶手由 [agone-threshold.js](../../web/europe/domes/agone-threshold.js) 分开绘制。中部 4 格分成可绕开的两扇，固定向外打开约 44°，这是便于漫游选定的姿态。

[Buonomo 论文第 174 页图 122](https://tesidottorato.depositolegale.it/bitstream/20.500.14242/99537/4/tesi_low.pdf#page=198) 的低分辨率上下堂剖面，室内与广场约差 15 个像素。以剖面内地坪至穹顶金球约 486 像素对应模型约 65 米粗估，高差约 2.0 米，读数不确定度约 ±0.25 米。现场照片可见 9 道主体踏步及门下两道浅阶。模型由 X=−7.50 米起，以 9×0.19 米到 1.71 米平台，再以 2×0.1575 米到 2.025 米门槛。前两道立面取自铁门下方石面，踏面和遮挡区域分块取相邻石灰岩。未直接量过单阶高度和每块石材的接缝。

[Fallaner 2020 年广场南端侧拍](https://commons.wikimedia.org/wiki/File:Rome_Sant%27Agnese_in_Agone_2020_P01_facade.jpg) 另做一次以钟塔、门和栅柱为控制、排除台阶的局部估算。`crossing_ag.py` 在 1920×1280 工作图横坐标 969 读取 9 道边线的行号，依次为 1033、1029、1024、1021、1017、1014、1010、1006、1002。将总升高 1.44 米和 1.71 米分别代入同一九级平面，边线的垂直均方根偏差由 3.25 降至 0.92 像素。边缘位置受阴影和人群遮挡影响，约有数像素的不确定度。此项是辅助选取平台高度的计算，与下表整幅相机分开。

#### 两处相机与街道设施

[原片、作者、许可、裁剪、投影和留验误差](../../scripts/europe/domes/crossing_ag.json) 由 [crossing_ag.py](../../scripts/europe/domes/crossing_ag.py) 生成。下表均为点到点的二维均方根偏差，单位为像素，分别列出拟合点和未参与本次相机拟合的留验点。保留原图比例。

|画面|原片尺寸|对照尺寸|拟合点 / 留验点|原片拟合 / 留验|对照拟合 / 留验|
|---|---:|---:|---:|---:|---:|
|`d3_0` 门前铁栏，原片裁至 [3040,5540,6760,7040]|8369×7774|1240×500|17 / 15|94.18 / 107.95|31.39 / 35.98|
|`d3_6` 摩尔人喷泉望向双塔，保留全幅|5184×3456|1230×820|23 / 12|40.69 / 52.91|9.66 / 12.55|

- 正面原片的透视曾校正。保留左右附柱接近竖直，未用铁花圆圈反求整幅纵横比例。门楣、两侧小门及灯杆相对位置仍有误差。侧面完整画幅中浮雕、山花、塔尖、远端街屋和遮挡关系仍有偏差。
- [streets.js](../../web/europe/place/streets.js) 保留 OSM 的 14 个路灯点。用南端四盏吊灯的灯顶和三处可见底座估算共同总高约 9.7 米，分开底座、双球节、变径铁杆、纵向支架、灯罩与灯头。不同年代的摄像头、告示、游客与临时设施无统一位置记录。
- [摩尔人喷泉](https://turismoroma.it/it/luoghi/fontana-del-moro) 南端外池和灯柱坐标来自 © OpenStreetMap contributors。靠广场中心的是四河喷泉，最北端是海神喷泉。[moor.js](../../web/europe/place/moor.js) 将主像正面、背面和四尊吹螺者两侧按各自照片截面连接，重排两种交替面具，补内池玫瑰色石带和外围单横杆铁栏。主像头顶约 4.30 米，内池沿约 0.93 米。南端内池缺少独立平面，沿用北端内池测绘轮廓估计凹角，足下底石和水流为近似。馆藏 [VB 274](https://museocanonica.it/it/node/205365) 为早期原件，现地复制品尺寸由照片估算。喷泉材质及许可详见 [place/CREDITS.txt](../../web/europe/place/CREDITS.txt)。
- [agone-check.js](../../scripts/europe/domes/agone-check.js) 逐一对照 54 个台阶表面和相应通行高度，逐段检查 14 条步行线、正面铁门、斜开双扇及回折段的遮挡。喷泉铁栏按街道小件处理，保留 0.546 米的几何高度，抽查 24 段共 240 个阻挡点和外面 24 处通行点。相机在各自原点检查建筑和灯柱、石凳占地。

```sh
D=scripts/europe/domes
P=/tmp/ai-runs/home/europe/domes/photos
python3 "$D/agone_roof.py"
python3 "$D/crossing_ag.py" "$P"
python3 "$D/moor_south.py" "$P"
python3 "$D/textures.py" "$P"
node "$D/check.cjs" --outside --test-only agnese
node "$D/check.cjs" --outside --stations agnese
node "$D/check.cjs" --outside --plates agnese
node "$D/check.cjs" --outside --fora --pavers --test-only agnese
node "$D/check.cjs" --inside --stations agnese
```

### 罗马三堂祭坛和圣名堂屋面

[roman_stations.json](../../scripts/europe/domes/roman_stations.json) 收录十组照片对照。外景以洛雷托门口为原点，圣名堂入口相对它在 [−19.5, 0, 65.7]。室内按各自门口计。每行的 `camera` 顺序为眼位三坐标、目标三坐标和垂直视场角。原图按 `source` 加 `.jpg` 查找，署名、原始链接、校验和与裁片范围见 [photographs.json](../../scripts/europe/domes/photographs.json)。`loretoin_0` 的原文件没有 `-full` 后缀。

|照片和作者|核对部位|像素宽高|点数|径向均方根误差|
|---|---|---:|---:|---:|
|d2_3 · Wilfredor|圣名堂正面、金属穹顶、老虎窗和灯亭|960×640|24|5.356 px|
|m6_4 · John Samuel|圣名堂街角仰角，含洛雷托塔顶|960×640|22|12.761 px|
|nomein_1 · Mattis|主拱、石柱、匾额和华盖|500×750|19|16.173 px|
|nomein_2 · Mattis|圣像、青铜柱、垂饰和栏杆|500×750|22|13.098 px|
|nomein_0 · Sixtus|另一年拍摄的圣名堂前拱、铜灯和祭坛|1000×1333|26|28.309 px|
|loretoin_5 · Livioandronico2013|洛雷托大理石座、祭坛画与栏板|818×684|24|3.097 px|
|loretoin_0 · Rita batacchi|由门口经中殿望祭坛|960×720|20|4.546 px|
|m0_1 · Fallaner|圣依搦斯堂圭迪大理石浮雕、成对绿石柱及前后台面|500×750|24|7.474 px|
|agmaster_7 · Lalupa|圣依搦斯堂天使、山花、黑色饰板与半月窗|960×720|21|25.220 px|
|agmaster_44 · NikonZ7II|宽幅内景，包含红色柱身和主祭坛|870×760|25|26.682 px|

[roman_stations.py](../../scripts/europe/domes/roman_stations.py) 在固定建筑上求针孔相机。表中是全体标注点在拟合图上的误差，包含用作纹理的来源，不能据此估算实物尺寸偏差。圣名堂远摄另用前景柱列和街角约束视线。agmaster_44 照片的垂线与渲染透视仍有差异。

- 圣名堂把前拱和后殿的起拱高度拆开。后拱的星、花格仅用清晰的外圈。柱身、垂饰、匾额与铜灯分开造型，栏杆留空。依据 [Sixtus 2006 年的原照](https://commons.wikimedia.org/wiki/File:Interior_of_Santissimo_Nome_di_Maria.JPG)，将地面右侧边线、卷饰和中央浅色嵌片投回地平面，保存在 [roman_floor.json](../../scripts/europe/domes/roman_floor.json)。被挡住的左缘以中线镜像，石材颜色和卷饰宽度为估计。保留后期照片的栏杆开口，未添加旧照中间的黑色门板或临时讲台。
- 洛雷托的弧顶两道边线共用照片坐标。石座从柱身分出，祭坛画在两个方向共用一个比例。圣依搦斯堂将上部天使群的最高点压到额枋下缘，避免遮掉整块嵌花饰板。两堂长椅保留实拍的透空横档，木纹取自各自的长椅照片。礼仪布置、遮挡处花纹和座位排数仍有简化。

### 圣名堂后殿、金冠和暖灯

- [意大利主教团教堂目录](https://chieseitaliane.chiesacattolica.it/chieseitaliane/AccessoEsterno.do?Chiesa_del_Santissimo_Nome_di_Maria_al_Foro_Traiano__Roma=&code=86922&mode=guest&type=auto) 记载后殿在 1751 年接入，贝尔贡迪的《荣耀》围绕圣母子像。1858 年开始的修复增加仿大理石彩绘与镀金。模型保留实拍中的灰泥、描金、石纹与圣像，未把这些表面都认定为湿壁画。
- [nome_apse.py](../../scripts/europe/domes/nome_apse.py) 从 Mattis 005 和 006 校验、裁取并提亮暗部，生成 `nome-abside.webp`。后拱内被悬链与金冠遮住的底材只补邻近的石纹。`nome-apse.js` 沿半椭圆浅穹、扇贝、檐线与星花格映射原照，金冠的开卷、珠链和上环另起轮廓。`nome-gilt.js` 和 `twin-altars.js` 为下沿九枚垂饰、四尊小立像、烛台和两层台阶建模。浮雕厚度和不可见背面仍由轮廓推估。
- [nomein_15.json](../../scripts/europe/domes/nomein_15.json) 补充第 9 号室内机位，取 [Fczarnowski 2012 年 11 月的暖光照片](https://commons.wikimedia.org/wiki/File:Santo_Nome_Maria_Roma_fc05.jpg)。840×1120 下 28 点单轴均方根误差 8.812 px，径向 12.462 px，祭台下沿相差近 40 px。[nome_apse_checks.py](../../scripts/europe/domes/nome_apse_checks.py) 从实际网格的纹理坐标反投 12 处未参与相机求解的星花格，径向误差 18.225 px。六处前排烛灯为 14.087 px。拍摄时刻未核实，`nome-apse-light.js` 将左侧上照、金属反光和灯芯光晕随全城夜色渐强。
- 引入暖灯时，同一相机由日景切到暖灯，六区 RGB 通道绝对差均值从 52.16 降至 37.16（0 至 255）。当时按 `check.cjs` 单堂机位逐区等权比较，新旧日景在 Mattis 005 上为 22.71 → 14.53，在 006 上为 19.42 → 18.99。Sixtus 2006 的强光照片仍偏暗，差值从 28.28 增至 30.80。

#### 面向主祭坛的柱列、楼廊与圣像

[nome-orders.js](../../web/europe/domes/nome-orders.js) 把两个开间交界处的重复窄柱改为一根斜向的粉色大理石壁柱。两侧的绿石小柱、檐口和后殿折角上的金色垂饰分层建模。[nome-returns.js](../../web/europe/domes/nome-returns.js) 仅调整靠祭坛的两座楼廊，保留后方小堂原有进深。[nome-apse.js](../../web/europe/domes/nome-apse.js) 让后拱的每半边与浅穹共用 36 段边缘，侧墙匹配六段斜边，避免斜看时漏出背景。

[twin-altars.js](../../web/europe/domes/twin-altars.js) 依三张日间正面照把前祭台的桌面高从 1.552 米改为 1.337 米，调整栏杆开口并露出桌面下方的空隙。[nome-gilt.js](../../web/europe/domes/nome-gilt.js) 在深色圣像框内分出金边、内唇和画面，补出铜柱凹槽、帷幔与花边。[nome-apse-light.js](../../web/europe/domes/nome-apse-light.js) 按鼓座西侧三扇窗、两层拱口的遮挡和石面朝向估计日间受光，暖灯下保留前柱暗部。没有按机位调曝光。折角进深、柱背凹槽数与照度均为估计。

[nome_orders.py](../../scripts/europe/domes/nome_orders.py) 读取实际网格顶点并沿用登记相机。局部点取自可见的主柱内缘、桌布上角、栏杆开口和圣像框，参与了这次校准。下表的像素偏差与上方历史相机拟合采用不同标记。RGB 按各幅原照缩到登记尺寸后逐通道计算，范围为 0 至 255。

|原照与机位|局部点数|径向均方根偏差，像素|全图 RGB 平均绝对偏差|
|---|---:|---:|---:|
|Sixtus 2006 · `nomein_0`|12|58.26 → 13.06|49.06 → 43.01|
|Mattis 005 · `nomein_1`|10|31.31 → 9.64|41.91 → 39.99|
|Mattis 006 · `nomein_2`|8|16.97 → 4.23|41.95 → 39.69|
|Fczarnowski fc05 · `nomein_15` 暖灯|4|10.72 → 7.62|40.005 → 35.312|

Sixtus 图中两侧楼廊选区的 RGB 偏差为 67.09 → 44.05，主柱选区为 46.59 → 32.73，后殿强光仍偏弱。按原先 `nome_apse_checks.py` 的局部选区逐区等权比较，四图依次为 30.80 → 30.32、14.53 → 14.32、18.99 → 19.89、37.16 → 36.74。Mattis 006 近照中《荣耀》上部仍比照片亮。照片对照结果不能换算成实物尺寸精度。

用 `nome_orders.py --plates` 将 24 个检查视角写到临时文件，交给 `PLATES` 与 `check.cjs nome --inside --plates`。同一次修改前后，`nomein_7` 和 `nomein_8` 的日夜截图字节均一致。另以竖、横两种视场分别做 888 帧背景检查，未见漏面。

### 圣名堂左侧第二座小堂

[平面图第 11 号](https://www.churches-of-rome.info/CoR_Info/SNdM%20119/PlanLegend.pdf)与[说明第 5 页](https://www.churches-of-rome.info/CoR_Info/SNdM%20119/SNdMaFT119.pdf#page=5)确认圣伯尔纳铎小堂、里乔利尼 1751 年的祭坛画和下方圣文森特·费雷尔椭圆像。局部坐标以面对祭坛为正向，详见 [bernardo.py](../../scripts/europe/domes/bernardo.py) 和 [bernardo.json](../../scripts/europe/domes/bernardo.json)。两个机位保留相机上方向。Mattis 2015 年 5 月 6 日的两幅原作按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 使用，具体贴图分配见 [CREDITS.txt](../../web/europe/domes/CREDITS.txt)。

|室内下标、原图|原图、镜头|复核尺寸、垂直视角|相机拟合|其余标注点|
|---|---|---|---|---|
|7 · [011](https://commons.wikimedia.org/wiki/File:Rome%2C_Chiesa_del_Santissimo_Nome_di_Maria_al_Foro_Traiano_011.JPG) · 石栏、椅背和地坪|2000×3000，35 mm|1000×1500，34.35692°|22 点，3.9072 px|8 点，1.623 px|
|8 · [012](https://commons.wikimedia.org/wiki/File:Rome%2C_Chiesa_del_Santissimo_Nome_di_Maria_al_Foro_Traiano_012.JPG) · 大小画像、烛台和十字架|1900×3000，69 mm|950×1500，20.86037°|15 点，4.3051 px|6 点，6.8882 px|

两列均为像素均方根。其余标注点未参与求相机，但两幅图都用于调整几何。地面另取 011 的 6 个灰色弧边点，均方根 2.7362 px。由这些弧边和粉红梯形石带取得 [bernardo_floor.json](../../scripts/europe/domes/bernardo_floor.json)。长凳遮挡的左边缘、木柜背面和石材反光均有估计。

- [nome-bernard.js](../../web/europe/domes/nome-bernard.js) 分开两幅画、画框、烛台、十字架、石柱和灯具。[bernardo_layers.py](../../scripts/europe/domes/bernardo_layers.py) 用相邻像素填平原照中被重复构件遮住的窄条，约占祭坛画裁片 3.87%、墙面裁片 2.80%。这些区域仍缺原作细节。透空石栏按 011 原图约 69 px 的间距排十根束腰立柱。用复核尺寸的第 366–549 列、第 1184–1231 行检验最亮窄脊，按每三行取 RGB 均值的第 93 百分位，实照和本机渲染峰值都在第 1218 行，分别为 237.3 和 229.1（满值 255）。该局部读数受显示和渲染设置影响。
- [nome-seats.js](../../web/europe/domes/nome-seats.js) 处理木凳、镶板和跪凳。活动椅按 2015 年摆法保留，旧照前排的临时座位未叠加。室内检查覆盖两侧绕路、石栏前和斜椅间通道，另检验 15 处家具禁入点。两台相机均能从地面进入。加上木亭后，本机 888 个采样画面未检出穿透背景的缝隙。
- [Annas Rom Guide 图页](https://www.annasromguide.dk/sevaerdigheder/forumdalbygninger/forumdalfotos/ssnomedimariafotos.html)（Leif og Anne-Birgitte Larsson，2008 年 7 月 18 日更新）只作数字参照，未重发照片或制成贴图。[bernardo_side.py](../../scripts/europe/domes/bernardo_side.py) 以两幅 333×500 的旧照解相机与垂直偏移。面向小堂的 28 点为 7.6327 px，其中祭坛 20 点 2.0631 px，外围 8 点 13.9018 px。面向主祭坛的 21 点为 6.9238 px。侧向相机已触及纵向位置约束，不能据此判断绝对尺度。左右木亭顶部约 2.21、2.57 米，拱上浅穹、四座弧形白栏和蓝匾外框见 [nome-returns.js](../../web/europe/domes/nome-returns.js)。三块侧匾题字、浅穹中央图案与圣路易小堂的主画仍待清楚原照。
- 两向旧照给出中央赭色圆盘半径 1.5141 和 1.449 米，模型从 1.01 改为 1.48 米。对面圣亚纳小堂前的梯形石带只读到边缘，粉色与灰色的石料取自同堂的 011。靠主祭坛的镶石端部沿圆弧适配，隐藏的中心端点沿纵轴最多移 0.344 米，至局部 x=14.72 米处衰减为零。以 Sixtus 的 1704×2272 机位比较改前、改后 31 个模型点，移动均方根 2.7489 px，最大 11.0466 px。该值只反映接缝调整幅度。

### 洛雷托圣母堂的四座小堂

[平面图](https://www.churches-of-rome.info/CoR_Info/SMdL%20081/PlanLegend.pdf)右前、右后、左前、左后四座小堂，按从入口望向主祭坛的方向，依次为第 5、3、10、12 号。画题参照 [Churches of Rome](https://www.churches-of-rome.info/CoR_Info/SMdL%20081/SMdLaFT.pdf#page=6) 中的 Side Chapels。 [loreto_bays.py](../../scripts/europe/domes/loreto_bays.py) 保存读图点、两台相机与投影检查，[loreto_conches.json](../../scripts/europe/domes/loreto_conches.json) 保存尺度估计与石栏位置。

以图中 395×718 像素的嵌入式栅格为准，取中殿中心为 (195, 523)，123.5 像素对应模型已有的 7.36 米内切半径。沿四条斜轴读到的开口至后壁距离依次约 2.501、2.754、2.501、2.838 米。均值 2.648 米，线宽和原始扫描偏斜都会影响读数。统一的半圆小堂从原先 3.26 米进深修为 0.706 米短筒拱接 1.929 米半径的弧墙，合计 2.635 米。起拱高度 6.194 米、净宽 4.24 米为照片拟合后取值。

|室内下标、原照|复核尺寸、垂直视角|相机拟合|另量拱边|石栏端点|
|---|---|---|---|---|
|7 · [BeshevI，三贤士小堂](https://commons.wikimedia.org/wiki/File:Roma_-_Chiesa_di_Santa_Maria_di_Loreto_-_2024-09-27_11-01-54_001.jpg)|1000×1518，59.93302°|35 点，8.4208 px|8 点，5.1436 px|3 点，8.4950 px|
|8 · [Fczarnowski，苦像小堂](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_Rome_fc01.jpg)|1000×1500，44.30947°|27 点，13.9787 px|10 点，7.3323 px|4 点，4.2054 px|

表中为像素均方根。拱边取到曲线的最近距离，石栏点用来定栏体尺寸，均未参加相机求解。两幅照片也用于修订几何与纹理，不能视为独立测绘。正式相机见 [loreto_bays.json](../../scripts/europe/domes/loreto_bays.json)，保留原照倾角。模型与实拍的同期差异包括活动座椅、参观者、桌布、照明和临时祭具。

- [loreto-chapels.js](../../web/europe/domes/loreto-chapels.js) 移除原先遮挡半穹的平面画，短筒拱与半穹共享 24 段弧线。三贤士的中央祭坛画、左右圣伯多禄和圣保禄及上方三块穹画分别沿曲面展开。苦像小堂结合 [Lalupa 的正面近照](https://commons.wikimedia.org/wiki/File:Trevi_-_s_M_di_Loreto_reliquiario_1060405.JPG) 做出木十字架、人体轮廓和八个圣物盒的浅浮雕。深度为估算，左侧壁画只看到局部。
- [圣加大肋纳](https://commons.wikimedia.org/wiki/File:Roma_-_Chiesa_di_Santa_Maria_di_Loreto_-_2024-09-27_11-02-10_001.jpg)的马赛克保留右下角题款、上方蓝底圆饰可见部分和下方小像的可见片段。圣嘉禄小堂依 Diana Ringo 的[上半部](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_%28Rome%29_-_Interior.jpg)与[下半部](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_\(Rome\)_-_Interior_\(3\).jpg)分开还原画面、放射形像框和抱婴圣像轮廓。两处未拍到的侧壁、拱顶画保留素面，未以相邻小堂的画作替代。圣像背面与下部、台阶深度和遮挡处装饰仍是简化。
- BeshevI 两张图的照片页与 EXIF 均为 2023 年 3 月 30 日，文件名中的日期为 2024 年。原作适用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。Fczarnowski、Diana Ringo 与 Lalupa 的四幅照片采用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。各贴图在 [CREDITS.txt](../../web/europe/domes/CREDITS.txt) 按原片标明。[loreto_layers.py](../../scripts/europe/domes/loreto_layers.py) 对重复烛台遮挡做局部插值，六个裁片各占约 0.8% 至 2.9%。未加入视频帧。
- 两座前侧小堂的栏板均有五根束腰立柱，分别测出净开口约 1.15、1.00 米，石栏顶高约 1.16、0.92 米。另两处以三贤士小堂估计。照片所见的石缝、层叠踏步与红色嵌片随几何转向，遮挡的花饰只按可见一侧延续。室内测试以 1 厘米间隔检查四个栏前通道和阶上禁入区，各 1,444 个点。两台相机可从地面进入，822 帧全堂检查未检出露出背景的缝隙。

### 罗马内景的地坪和后拱

**洛雷托的石栏、台阶与铺地**

- [Livioandronico2013 的近照](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_%28Rome%29_-_altar.jpg)中，原先当作四级台阶的灰色横条和斜向石纹在同一平面。[Fczarnowski 的栏前照片](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_Rome_fc03.jpg)能分清八角框内的深色圆石。台阶在栏绳之后。平面第 6 号狭口尽端约在图纸第 336 至 354 行，对应局部 x=20.07 至 21.14 米。根据这段范围和两幅正面照片，将栏板前沿从 18.556 移到 20.724 米。以栏前大理石为零高，栏顶约 0.911 米，首级踏面约 0.13 米。每侧五根花瓶形栏柱，中央开口约 1.118 米。照片里的悬灯与十字饰单独建模，红石面去掉原片里遮住石材的灯具。绳后被桌案挡住的踏步、背面和礼仪布置只能估计。
- [marble.py](../../scripts/europe/domes/marble.py) 用 [Rita batacchi 的门口远照](https://commons.wikimedia.org/wiki/File:Roma_-_Chiesa_di_Santa_Maria_di_Loreto_-_2023-09-01_00-06-50_001.jpg)的 20 个祭坛点和 32 个圆边点共同求解。中央四条圆边半径约 1.262、1.095、0.819、0.646 米，最近圆边距离均方根 0.998 px。径向石框及两端圆饰另读 14 个边线点。未拍全的对边按对称关系补齐。重新登记的 `loretoin_5`、`loretoin_0` 垂直视场角分别为 46.30439°、48.16708°，漫游入口和原 9 个预设视角不变。
- [loreto_stones.py](../../scripts/europe/domes/loreto_stones.py) 和 [roman-pavements.js](../../web/europe/domes/roman-pavements.js) 将 13 条横向灰石、4 枚圆环、3 加 1 个八角框绘在同一层上，在端部随八角中殿收口。中轴依次位于 x≈17.992、19.161、20.209、21.221 米。实拍能辨认的局部石纹和斜缝经透视校正后留在原位，背景细粒用 Poly Haven 的 White Marble。两侧遮挡区的石材、墙脚和不完整的拼缝有简化。地坪贴图 `laneL.webp` 沿用 Livioandronico2013 原照的 CC BY-SA 4.0 许可。酒红色嵌板、五根栏柱、祭台花边与金色石带的原作者及许可见 `atlasLoretoInside.webp` 的逐项鸣谢。
- [loreto_pavement.py](../../scripts/europe/domes/loreto_pavement.py) 复投影到原图时，近照 13 条横带中心的纵向差值均方根 0.393 px，四个轴心 0.288 px。近照本身参与放样。这两个值只反映描图与实作的吻合程度。[Andreas Faessler 照片](https://commons.wikimedia.org/wiki/File:Santa_maria_loreto.jpg)及 [Livioandronico2013 另一幅内景](https://commons.wikimedia.org/wiki/File:Santa_Maria_di_Loreto_%28Rome%29_-_Intern.jpg)各用 17 个墙面、后祭坛与栏顶点求相机，排除栏脚、活动祭台和地面。四个轴心的纵向误差均方根分别为 5.448 和 7.024 px，最大 8.86 px。圆石远端直径仅数个像素，室内影片未能核对。两项脚本 `loreto_bays.py` 与 `loreto_pavement.py` 都可追加 `--plan "$cache/study/loreto/plan.pdf"` 校验前述平面与嵌入图，需安装 `pdfimages`。
- [check.cjs](../../scripts/europe/domes/check.cjs) 以 1 厘米间隔跑三条中轴路线共 5,703 点。栏前可走至 x=20.31 米，墙边限制在 |z|<1.714 米。横向检查五个断面和五道禁入线，各 1,715 点。向下 30 条射线确认行走面与逻辑高度相差 3.4 毫米，朝前 5 条射线分别落在石柱、垂线与绳上，末端停在栏前，绳后不能步入。

**洛雷托主祭坛的后殿半穹和雕像龛**

- [twin-altars.js](../../web/europe/domes/twin-altars.js) 和 [loreto-conch.js](../../web/europe/domes/loreto-conch.js) 以 Livioandronico2013 的 `loretoin_5`、Rita batacchi 的 `loretoin_0` 两张实拍放样。后拱仍在室内 x=23.004 米，起拱高约 5.101 米，拱顶约 7.664 米。筒拱的 18 道截面由半宽 2.479 米收至 1.959 米，之后接内凹扇形半穹。原贴图把祭坛的山花和十字复制到了后壁。现按图中遮挡范围截断穹面取样，山花石层和十字架各有独立表面。六边形天窗的玻璃与井壁分开，门口能看到暗色内壁，走到栏前仰头才能看见亮面。
- 左龛按 [Nicola Quirico 的圣苏撒纳像照片](https://commons.wikimedia.org/wiki/File:Fran%C3%A7ois_Duquesnoy%2C_Santa_Susanna.jpg)重描轮廓，维持 2.30 米高。右龛采用上文 Fczarnowski 照片中的拱形局部，吊灯遮住了圣多米蒂拉像的一部分，仍用内退的照片面。雕像背面、龛深、半穹曲率和石材接缝为估算。锡耶纳大理石柱与侧墙只取同一祭坛照片中没有烛台遮挡的石面，局部石纹有重复。沿用 `atlasLoretoInside.webp` 及原逐项署名，Nicola Quirico、Livioandronico2013 和 Rita batacchi 为 CC BY-SA 4.0，Fczarnowski 和 Andreas Faessler 为 CC BY-SA 3.0。
- [loreto_conch.py](../../scripts/europe/domes/loreto_conch.py) 调用 [loreto_conch.cjs](../../scripts/europe/domes/loreto_conch.cjs) 读取实际网格，固定上述两台相机投影。两座龛轴水平偏差均方根在近照（818×684）从 42.26 降到 2.92 px，远照（960×720）从 25.31 降到 5.21 px。两张照片都参与过放样。这些数字只描述指定位置的投影吻合程度。
- 可追加 `--frames 原片目录 改前目录 改后目录` 比较相同画框。半穹与山花区域的 RGB 平均绝对差（0 至 255）近照从 23.06 降到 16.65，远照从 32.08 降到 31.35。远照左龛偏亮，局部差值从 50.21 升到 57.02。沿用 `surface_checks.py` 的早期拱口三点，两图统一换算到宽 960 px，近照误差均方根从 4.987 升到 10.797 px，远照从 9.835 降到 6.272 px。该旧脚本保留原半宽 2.245 米，复查现状须用新脚本。
- `check.cjs --inside --survey loreto` 检查 137 个可走位置的 822 帧，补齐两侧墙脚并对齐龛顶内外弧分段后，未见背景像素。主穹顶 `d4_2`、两处侧堂 `loretoin_1` 和 `loretoin_9` 与改前画面逐像素一致。另从中轴、栏前、左右通道和近处看雕像与采光井，含六组日夜对照。现有室内夜间模式的变化很小，未获取相同位置的夜景实拍。

**纳沃纳圣依搦斯堂**

- 圣依搦斯堂用 Nicholas Gemini 拍摄的 `agmaster_14` 拟合五道圆弧的 142 个点，圆边误差均方根为外圈半径的 1.23%。四个方向的纹章用来检查透视校正。保留铜鹰格栅及实拍可读的约 145° 铭文，画外部分保留底色。格栅半径 0.862 米为模型估算。红斑岩和中央圆饰来自 `agmaster_44`，长椅下的深色角砾岩、浅色石带与外围绿石来自 `agmaster_6`。两侧远离主通道的接缝和磨痕仍有简化。

### 罗马屋面、瓦伦蒂尼宫内院和圣名堂远摄

- `rome-roofs.js` 分别取纳沃纳广场 `vetD` 的约 13 道瓦垄、11 排搭接，图拉真广场 `vetA` 的约 11 道、8 排，圣名堂东南街角 `d2_3` 的约 13 道、7 排。瓦垄间距和外露长度分别估为 0.35 米、0.352 米。屋面纹理沿檐线和坡长排列，屋脊加盖瓦。纳沃纳转角屋面沿相邻坡面交线分开。露台的陶砖另取 `px_2`。这些照片只能确定局部纹样和方向，隐蔽部分仍用附近同种瓦材重复铺贴。
- [forum_block.py](../../scripts/europe/domes/forum_block.py) 先在 Falk2 的 `py_18` 斜拍上拟合 16 个前后景点，1220×832 上误差 6.139 px，再把街角两侧各九处檐线投回 OSM 2051718 的墙面，取两侧均值。主檐约 28.33 米，阁楼约 30.35 米。`forum-house.js` 细分十间正面、斜切转角、侧翼、阳台、檐口和折坡屋顶。相连的 2051650、2051660、2051696 街屋背面高度为估算。
- `d2_3` 原图的 EXIF 等效焦距 175 mm 换算到宽 960 像素为 4666.7 px。固定该值时，教堂 24 点、复立柱顶 3 点、街角轮廓 6 点分别为 7.970、6.487、28.485 px。允许焦距偏离先验后，有效焦距 6552.9 px，三组误差为 5.356、2.360、10.318 px。再用最终街角轮廓复查得 7.701 px，未用于相机拟合的 8 处窗位为 8.851 px。该镜头的目标是复现画面构图，不能据此认定摄影者实际站位或镜头参数。仅此远摄相机启用 320 米近裁面，以保留檐口和栏杆的深度精度。
- `insula.js` 对照 `d2_3`、`py_18` 和 `px_2`，分设瓦伦蒂尼宫前排低露台、内院后方五窗与侧翼窗带。拉齐奥大区 AGEA 2014、2023 两期航片只用于辨认屋脊、庭院和天井。高屋面有明显视差，未从航片推断高度，也未把航片打包。`marian-cupola.js` 按八瓣穹顶分区，金属覆面取自四瓣实拍，其他四瓣重复相邻素面。`nome-pediment.js` 将弧形山花的石块、齿饰与檐口分开，避免保留原照阴影。宽 960 像素下山花 2 点和内院 4 点各为 1.240、2.267 px。这六点用于修模，没有参与机位求解。
- [nome_metallo.py](../../scripts/europe/domes/nome_metallo.py) 将 Jastrow 与 Wilfredor 的原照片按接缝展开。`nome-lead.js` 的 13 道横缝分出 14 段覆面，近景另做双卷肋、接头和纵缝。`nome-dormers.js` 与 `nome-lantern.js` 保留八处凹入圆窗、弧形百叶口、灯亭拱洞、柱列、挡板、球顶和铁十字。主教团目录记载 1903 年灯亭柱列重建，未确认覆面具体金属成分。
- [nome_metallo_checks.py](../../scripts/europe/domes/nome_metallo_checks.py) 在 44 条截线上复核 176 处边线，双肋边缘误差在 `d2_10` 由 14.576 降至 9.582 px，`d2_3` 由 7.277 降至 3.345 px，`m6_1` 由 15.326 降至 6.956 px，独立方向 `px_2` 由 4.899 降至 2.914 px。六幅照片中的圆窗直径差至多 1.313 px。`px_2` 的檐口绝对高度仍有约 11 px 偏差，`d2_3` 的三个色块与原照的通道差从 27.21 增至 34.03。
- `check.cjs` 的街区预览只加载广场铺面。乌尔皮亚遗址坑体由主场景 `city.js` 调用 `place/excavation.js` 接入，核对街沿到遗址低处的高差需看整城版本。

**圣名堂鼓座下面的两段斜面露台**

- [nome-parapet.js](../../web/europe/domes/nome-parapet.js) 从 [baroque.js](../../web/europe/domes/baroque.js) 的第 3、5 面进入。两座雕像之间有两块带凹框的方墩。模型把两侧短排和中间长排分成 2、9、2 根双腹宝瓶栏杆。石基上一小段风化面取自原图集 `nomeBalcony` 的下缘。转角收口、背面厚度、被枝叶遮住的柱数与石缝仍为估算，未更改背街和远景替代模型。
- Jastrow 高位 `d2_10` 和 John Samuel 仰拍 `m6_4` 分别取 9 与 4 条可辨暗缝，折算到对照图的节距为 7.86、8.90 像素。按原机位投影，中排柱心间距分别为 13.05→7.93、14.06→8.49 像素。留出 The Cosmonaut 的街口斜拍 `m6_1`，左侧五条缝约为 5.05 像素，模型为 7.18→4.36。该照片此前用过相机校准。数字衡量重复构件的局部间距，未测量整栋建筑三维误差。
- [nome_parapet.py](../../scripts/europe/domes/nome_parapet.py) 在生成的实体网格上分别取 55 道水平截线，核对 13 根栏杆、2 块方墩及间隙。追加 `--sources "$photos" --compare "$before" "$after"` 核验三份原片及同机位 `*-model.jpg`。固定框 RGB 平均绝对差按 0–255 计算，高位 63.02→61.68，仰拍 81.65→73.98，留出街口左侧 56.87→59.46、右侧 93.87→90.79。光照与植被遮挡仍有差异。15 个日夜、移步及远景画面检查中，新增三角形最多 10,224 个，未增加绘制调用。

### 纳沃纳广场屋顶与洛林人圣尼古拉堂

- [navona_roofs.py](../../scripts/europe/domes/navona_roofs.py) 从 OSM 街区轮廓与实拍可见的屋面分界生成 18 宗屋顶。平面合计 18,178.07 平方米，分成 1,092 个斜面、1,307 个高差立面和 128 段屋脊与谷线。采用受约束三角剖分，保留天井，摩尔人喷泉南侧另按航拍估出一处内院。木梁、屋面内部和被邻楼遮住的瓦脊没有完整测量。教堂正面、Eitch 酒店与学院仍走各自细部模型。
- [rome-roofs.js](../../web/europe/domes/rome-roofs.js) 在 Jebulon 的 `vetD-3840` 上重新校正酒店转角的 13 道瓦垄与 11 排搭接，同时截取另一组 5 道、6 排的 `navCoppi`。两块互不重叠。瓦宽与外露长度沿用约 0.35 和 0.352 米。两张解码图在纹理两轴上的亮度导数互相关项分别为 0.0128 和 0.0027。浏览器正俯视中，7 个红瓦和浅石交界相对模型放样的最大偏差为 2.46 渲染像素，分辨率为每米 6 像素。这两项检查投影斜切和模型实现，不能识别真实的每片瓦。
- [navona_checks.py](../../scripts/europe/domes/navona_checks.py) 以拉齐奥大区 2014、2023 年 AGEA 航片为参照。每期、每座建筑分别以两个前檐端点校正平移，表内各点不参与平移拟合。识别屋面时看过这些位置，数字只表示重投影一致性。航片未打包。两期视差不同，不能把投影差全部解释为平面尺寸误差。

| 参考位置 | 复核点数 | 2014 年均方根，像素 | 2023 年均方根，像素 |
| --- | ---: | ---: | ---: |
| 圣心堂长屋面端部及槽口 | 6 | 4.170 | 4.184 |
| 摩尔人喷泉南侧院口 | 6 | 5.155 | 10.226 |
| 潘菲利宫另一处内院 | 4 | 18.152 | 8.756 |
| 圣尼古拉堂穹顶投影中心 | 1 | 2.132 | 2.081 |

- 上表正射参考为每米 4 像素，局部 +Z 向右，+X 向下。潘菲利宫内院仍沿用 OSM 边界，2014 年残差较大。圣尼古拉堂穹顶位置沿 OSM 中轴约为 `(16.453,120.319)`，平面半径约 3.04 米。对照[法国国家图书馆 Robert de Cotte 图纸](https://commons.wikimedia.org/wiki/File:%28Rome%29_St_Nicolas_de_la_nation_%28lorraine%29_a_cost%C3%A9_de_la_place_Navon%28e%29_-_dessin_-_Robert_de_Cotte_-_btv1b55000613q.jpg)和[教堂说明](https://www.churches-of-rome.info/CoR_Info/SNdL%20430/SNdLorenesi430.pdf)确定轮廓关系，旧图按现宽放大后的纵向位置有约 2.3 米差异。屋高与脊线仍为估算。
- [lorenesi.js](../../web/europe/domes/lorenesi.js) 取消原先挡住高窗的横梁，分建四处凹龛、门楣、灯具、铭文、门牌、两侧楼房的百叶窗和铁栅。依据 Jensens 及 Mujaddara 两张照片，再用 Edoardo64 的街景和 Lalupa 的徽饰近照补细部。后期徽饰在早图中不齐全。车辆遮挡的门扇下部沿可见门框延续，街角背面仍有沿用相邻窗格的地方。
- [lorenesi.json](../../scripts/europe/domes/lorenesi.json) 保存照片页、作者、许可、原图和工作图尺寸、机位及上方向。每张 19 个点，Jensens 的 `npNic_11` 在 500×750 下得到 5.796 像素均方根，Mujaddara 的 `npNic_12` 在 750×1000 下为 6.892 像素。相对于修改前的同机位图，后者在 28 像素内的纹理特征匹配从上部 3/20、底层 0/23、相邻街屋 1/14 变为 87/102、31/45、86/98。前者底层的匹配中位误差由 26.07 降至 3.43 像素。这些影像参与了贴图，不能替代独立测量。

### 组合场景的广场边缘与路面

- [edges.js](../../web/europe/place/edges.js) 与 [edge_sections.py](../../scripts/europe/domes/edge_sections.py) 读取意大利铺装范围、道路和历史路缘，采用同一世界坐标将镇区铺面接到 IPR Praha 地形。只让最外一排顶点顺坡落地，留约 10 毫米防闪烁。图拉真与纳沃纳共用的 `x=715, z=140…318` 按同一组分段取样，中间不做第二道坡。地面命中、行走、楼顶和原城切换都从实际三角形取值。相邻城块的接坡、平滑宽度与折返均属组合场景处理。
- 复用布拉格街巷模块的 Noe 广场近照石缝和两块避开排水盖的 IPR 正射石面。把道路 38605292、23158526、204004186、200248589 沿实测朝向接出。图拉真东侧两处过街线在 `(971.78,181.96)`、`(975.03,224.79)` 按 OSM 节点折转。路宽和地面标记尺寸仍部分依靠道路类型估计。旧版每隔 10 米会再次出现同一排水盖。对旧模板及其镜像做归一化相关检查，旧区域为 1，两块新取样的峰值为 0.231、0.335。
- 在每米 80 像素的浏览器俯视图里，将石缝实际亮度与 Noe 校正样本在两侧的投影比较。佛罗伦萨西边外侧/内侧的相关系数为 0.955/0.952，东边 0.950/0.950，图拉真南侧 0.734/0.714。旋转 90° 后绝对值均小于 0.018，旋转 180° 后为 0.322–0.464。镜像取样保留部分反向特征。此项检验石缝朝向、间距与起点的一致性，不能证实每块石材在原城中的位置。
- [imperiali.js](../../web/europe/place/imperiali.js) 将 [OSM 60616316 v1](https://www.openstreetmap.org/way/60616316/history/1) 北角的石缘和草面接过 `z=140`。用 [Pe-Jo 2006 年原片](https://commons.wikimedia.org/wiki/File:View_from_Vittoriano_%28Rome%293.JPG)反投影两株棕榈、两株伞松的树干及两块约 3.58×4.10 米的草面。树高随图像投影估算。两块草地在原图纵向都只有约 26 像素，局部用样本的横向明暗细纹与镜像补足近景。改编的 `place/prato.webp` 沿用 CC BY-SA 3.0。IT2000NR 2005 和 [AGEA 2008](https://geoportale.regione.lazio.it/catalogue/csw_to_extra_format/r_lazio%3A38dea13d-fcbb-4003-9bde-6ccd/ortofoto-agea-v-2008.html) 可见该绿岛，2011 和 2014 航片同位置已在施工。模型采用开挖前状态，周围道路包含其他年代。
- [atrium.py](../../scripts/europe/domes/atrium.py) 读取布拉格 `71428/200908` 的八块实测玻璃屋面和四段墙脚。这是[原洲际酒店河侧泳池](https://world-architects.com/en/lenandk-architekti-s-r-o-prague/project/hotel-intercontinental-prague)。分别对照 IPR 历史正射[2009 年](https://gs-pub.praha.eu/arcgis/rest/services/ort/ortofotomapa_archiv/MapServer/64)和[2018 年](https://gs-pub.praha.eu/arcgis/rest/services/ort/ortofotomapa_archiv/MapServer/132)。2009 年玻璃两方向分格拟合 12、11 个交点，间距约 1.3365、1.2097 米，均方根 0.266、0.286 像素。2018 年分别为 10、9 个交点，约 1.3223、1.1792 米及 0.745、0.358 像素。量测图重采样到每米 16 像素，仅供校核，不随包分发。框宽、玻璃颜色、花坛植被和被遮住的墙脚为估计。
- 旧泳池底板标高 7.15 米，后期市政高程记录了施工基坑。用 [ČÚZK DMR 5G](https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer) 的 2 米高程格网在同一 S-JTSK 和 Bpv 基准采样。仅抬高受影响的 288 个顶点，中央修正量中位数为 1.347 米，最大 5.073 米。原地形的三角剖分仍然保留，例如 `(478,-610)` 查询值从 3.70 变为 7.93 米，原始 DMR 栅格插值约 7.6 米。两者存在局部插值偏差。切回布拉格原景时保留施工年份的原始地形和影像。
- 本次用整城浏览器捕获前后各 100 帧、三幅地面正射和三个近景石缝区域。逐米检查 12 条边共 2,862 组，原双向可通过的 2,827 组全部保留。边界内外各 1 毫米的最大高差 64.651→12.488 毫米。各 20 厘米的最差处在佛罗伦萨靠河坡地，80.2→41.9 毫米，其余边最多 20.8 毫米。各半米的 RGB 欧氏距离中位数在佛罗伦萨四边由 54.2–112.5 降至 3.9–5.8。3,656 个接坡三角形及 254 个图拉真草面三角形分别抽取内部一点，行走和高度查询未低于可见面超过 0.01 毫米。切回原城的三张地面图和六个普通机位前后逐字节相同。这些是浏览器内部一致性记录，不能用于声称跨城位置真实或复刻已达到 1:1。

#### 两处接缝旁保留的布拉格建筑

[frontages.js](../../web/europe/place/frontages.js) 从未裁切的 IPR 三角面读取原始建筑编号、屋顶影像坐标、墙面可靠度和附属构件。组合场景将保留的部分重新加入同一地面查询，避免人从墙中穿行。原布拉格模式关闭这些附加面并恢复原有编号与高度。[adjacent.py](../../scripts/europe/domes/adjacent.py) 在厘米网格内拼合原屋面投影，随后在未取整的组合坐标中量交叠和距离。

|市政记录|原投影面积|保留投影面积|与最近的两条当地街道中线的最小距离|
|---|---:|---:|---:|
|84772|3,063.6 ㎡|3,062.9 ㎡|1.618 m|
|86328|199.5 ㎡|198.9 ㎡|4.820 m|
|85083|1,604.1 ㎡|275.1 ㎡|3.295 m|
|86094|435.3 ㎡|283.0 ㎡|14.370 m|
|86708|1,415.6 ㎡|614.1 ㎡|29.505 m|
|74591|1,791.6 ㎡|1,791.6 ㎡|20.247 m|
|74835|65.8 ㎡|65.8 ㎡|18.398 m|

- 图拉真东侧前两幢原本只侵入 0.152 和 0.120 平方米，却会因楼角触及替换区整幢隐藏。现在保留五处相邻楼体与侧翼，按院边收口，共约 4,434.1 平方米。中线取 [1044774783](https://www.openstreetmap.org/way/1044774783) 和 [1197185096](https://www.openstreetmap.org/way/1197185096)。[returns.py](../../scripts/europe/domes/returns.py) 仅在原始图像没有覆盖处使用无窗墙样。切口墙按最高实测屋面剖线接地，无资料的开口没有补画。实际组合街区与历史共墙的露出程度不同。
- [east_side.py](../../scripts/europe/domes/east_side.py) 对照 IPR 2009 和 2018 年两次航拍。86516 的楼体取自 2011 年 9 月，2009 年的空地不能作为这处屋面的依据。[plant.js](../../web/europe/place/plant.js) 在高度 38.45 米的实测平顶上连接四组 32 个风口、并列管线和设备平台。2018 正射图的四个屋角配准均方根 0.252 米，最大 0.350 米。风口中心选 16 个拟合、另 16 个留验，旋正图上留验均方根 0.145 像素。旋正图每米 20 像素，原航拍采样较粗，该误差仅反映排列的规则程度。设备高度依阴影估算。
- 佛罗伦萨南缘对照[馆方地图](https://www.upm.cz/wp-content/uploads/pronajem_UPM.pdf#page=8)及[建筑沿革](https://www.upm.cz/stala_expozice_a_vyhledy/)，确定是布拉格工艺美术博物馆与小翼。原地会和佛罗伦萨 [491923446](https://www.openstreetmap.org/way/491923446) 交叠 48.521 平方米。组合版沿 17. listopadu 六个测绘点拟合的街轴整体移动 11.40 米，局部坐标偏移约 (−2.9211, +11.0194)，最小间距变为 5.428 米。这样保留了原建筑的北山墙、八角亭和两端投影面积。表中对应中线为 [772990936](https://www.openstreetmap.org/way/772990936) 与 [1188117812](https://www.openstreetmap.org/way/1188117812)。另一个街口的 75206 会占用 [491889287](https://www.openstreetmap.org/way/491889287) 行人中线 3.914 米，组合版没有放回该楼。
- [museum.py](../../scripts/europe/domes/museum.py) 将 IPR 夏季正射图按每像素 5 厘米旋正，再把真实影像贴回 87 块测绘屋面三角形。16 个屋角和屋脊特征拟合，6 个留验均方根 10.17 像素，最大 13.36 像素。最终纹理会再沿已知檐线校准。独立比较 2018 和夏季两张图的 13 扇三格天窗，7 个拟合、6 个留验，留验均方根 3.05 像素。中央屋脊金属接缝由 28 条观测值拟合，平面节距约 0.577 米。8 组烟道中有 4 组采用已有的立体摄影模型，另 4 组只核实了平面位置与孔口数量。天窗收边厚度、未实测的烟道高度和后方 12 组树干均为估计。分枝端点取自 99 个树冠实测点，不能据此确定实际树木数量。
- [avenue.py](../../scripts/europe/domes/avenue.py) 在博物馆西街使用同一夏季航拍，保留电车轨、公交标记和车道线，以同一车道的邻近空段去除五处车影。在 13 个断面量四条轨迹，7 个拟合、另 6 个留验，留验均方根 0.021 米。仅表示航片内直线的对齐情况。按 583 个地形三角形的内部点复查，这层影像与行走地形的高度偏差小于 0.01 毫米。布拉格原景的建筑和地形数据没有移动。
- 两条东侧横道和两条佛罗伦萨人行巷道按不超过 32 厘米的步长检查中线与两侧各 1.5 米处。中线均可行走。东侧 456 点全部可通行，南侧 204 点中 203 点可通行，与此前相同。唯一受阻点约为 (570.147, −416.164)，位于 [637311391](https://www.openstreetmap.org/way/637311391) 北端中线右侧 1.5 米处。

#### 重做屋面、街角与接缝检查

Python 需安装 Shapely 2.1 以上并支持约束三角剖分，另需 OpenCV、NumPy、SciPy、Pillow 和 rasterio。以下命令在项目根目录运行，使用已缓存的带署名照片。首次执行 `--orthos`、`--island`、`--archive` 和 `--relief` 需要对应的公开测绘服务或本地缓存。若数据校验变化，先比对实际测点与权限，再更新放样。整城测试只在浏览器内存中加载本地资源。

```sh
s=scripts/europe/domes
cache=/tmp/ai-runs/home/europe/domes
edge="$cache/study/edges"
roof="$cache/study/roof"
mkdir -p "$edge" "$roof"
python3 "$s/navona_roofs.py"
python3 "$s/edge_sections.py"
python3 "$s/returns.py"
python3 "$s/adjacent.py"
python3 "$s/east_side.py" --archive --cache "$edge"
python3 "$s/museum.py" --archive --cache "$edge"
python3 "$s/avenue.py" --check --cache "$edge"
python3 "$s/atrium.py" --archive --relief --cache "$edge"
python3 "$s/prato.py" --photos "$cache/photos"
python3 "$s/surface_checks.py" --orthos "$cache/study/pave" --island "$edge"
python3 "$s/navona_checks.py" --views "$roof/poses.json"
PLATES="$roof/poses.json" node "$s/check.cjs" --plates agnese
python3 "$s/navona_checks.py" --renders "$cache/renders"
python3 "$s/lorenesi.py" --views "$roof/nicposes.json"
PLATES="$roof/nicposes.json" node "$s/check.cjs" --plates agnese
python3 "$s/lorenesi.py" --renders "$cache/renders"
BASELINE=1 MAPS=joint,raw node "$s/edge_views.cjs" "$edge" old
MAPS=joint,raw node "$s/edge_views.cjs" "$edge" new
MICRO=1 EYES=23 MAPS=joint node "$s/edge_views.cjs" "$edge" joints
python3 "$s/edge_checks.py" --folder "$edge" --compare old new --micro joints
```

`returns.py` 依赖布拉格构建程序的原始墙面与投影权重缓存，`museum.py`、`avenue.py` 需要 IPR 正射压缩包，默认读取 `/tmp/ai-runs/home/europe/prague`。前者可传 `--cache`，后两者可传 `--sheets`。浏览器及 `adjacent.py` 可直接用项目资源核对。`BASELINE=1` 仅在浏览器内存中关闭新地形与相邻建筑接线，保留当前版本的意大利教堂和其余素材。它可复查旧矩形铺面和楼体剔除时的差异，不能复现其他已替换的历史街景。屋面与地形脚本的 `--write` 会更新对应源码资源。另见[地坪素材与许可](../../web/europe/place/CREDITS.txt)。

## 天顶、灯亭和鼓座

四个穹顶预设位于各自的 `views` 数组内，表中编号从 0 开始。照片均为 CC BY-SA 4.0。镜头局部坐标、目标和垂直视场角存于 [ceilings.json](../../scripts/europe/domes/ceilings.json)。[ceilings.py](../../scripts/europe/domes/ceilings.py) 以每张图的穹脚和天窗各八个点拟合相机。佛罗伦萨用挡住画脚的上廊扶手与天窗各八个顶点，罗马三堂由照片中心和实看半径估出八个方向的点。表内误差为同一幅图上这 16 个点的径向均方根，衡量来源照片的对位。局部受限区域的预设机位供观察，步行会回到可通行位置。

|教堂、室内编号|原作和照片编号|校准尺寸|穹面纹理尺寸|误差|
|---|---|---|---|---|
|圣母百花 11|[Livioandronico2013 · c3_4_8](https://commons.wikimedia.org/wiki/File:Dome_of_Cattedrale_di_Santa_Maria_del_Fiore_%28Florence%29.jpg)|960×704|3156×3108|4.273 px|
|圣依搦斯 10|[Livioandronico2013 · c4_2](https://commons.wikimedia.org/wiki/File:Sant%27Agnese_in_Agone_%28Rome%29_-_Dome.jpg)|960×987|1964×1968|1.411 px|
|洛雷托 6|[Livioandronico2013 · d4_2](https://commons.wikimedia.org/wiki/File:Dome_of_Santa_Maria_di_Loreto_%28Rome%29.jpg)|960×949|2304×2304|2.486 px|
|圣名堂 6|[Mattis · d5_0_4](https://commons.wikimedia.org/wiki/File:Rome%2C_Chiesa_del_Santissimo_Nome_di_Maria_al_Foro_Traiano_023.JPG)|960×640|1740×1628|6.625 px|

- [主教座堂馆藏 9152](https://duomo.firenze.it/it/scopri/cattedrale-di-santa-maria-del-fiore/9152/)和[管理处文章](https://duomo.firenze.it/it/opera-magazine/post/11216/il-giudizio-universale-nella-cupola-di-brunelleschi)把《最后的审判》分为八瓣。基督位于东瓣，从西侧中殿向祭坛抬头可见。另七瓣自上而下依次是二十四长老、天使、圣者与蒙选者、寓意人物和地狱七区。`fiore-judgement.js` 的 28 道曲面分段只控制弧度。画中的栏杆、灯亭真实开口与起拱处两层实物石栏分别定位。
- [Corazzi 的剖面研究](https://disegnarecon.univaq.it/ojs/index.php/disegnarecon/article/viewFile/24/19#page=4)给出 53.85 米的上廊、约 13 米的两廊高差和约 4.65 米的圆窗净口。上廊扶手向内挑出约 0.92 米，仰拍的最低可见画缘落在扶手视线上。按该视线重投后，侧看不再遮掉底排人物。栏后没有原片覆盖的窄条延展画缘色，立柱数和灯具位置仍是估测。鼓座重做内斜面、窗圈和玻璃进深，西窗只保留格栅。西南及西北斜通道上方的楼板截在斜墙处，修补拱顶与墙面的接缝。
- 从 [Milafirenze 的东廊照片](https://commons.wikimedia.org/wiki/File:Ceiling_of_the_Duomo.jpg)截取 2368×2016 像素的细节，以固定相机投影覆盖灯亭周边一圈长老，沿边缘过渡回全景底图。天窗、三联小窗和拱窗仍有独立几何体。灯亭过曝处、画中栏杆和石材的颜色只能近似。
- `roman-ceilings.js` 将圣依搦斯的鸽形中心装饰、洛雷托的圣母子和圣名堂的灰泥放在各自的灯亭内。各堂分别拟合环带、开口和多层线脚。`roman-drums.js` 按同一张照片将窗框、玻璃和壁柱对齐。圣名堂片中两块完整窗面用作其余同类窗扇的参照，部分蓝玻璃仅保留在能看到的方向。圆环高度、线脚和肋宽仍由图像估算。
- `loreto-drum.js` 依 [堂内分区说明第 5 页](https://www.churches-of-rome.info/CoR_Info/SMdL%20081/SMdLaFT.pdf#page=5) 和乐廊方向排列四个盲窗画框、题词和柱饰。[Rita batacchi](https://commons.wikimedia.org/wiki/File:Roma_-_Chiesa_di_Santa_Maria_di_Loreto_-_2023-09-01_00-07-08_001.jpg) 的斜仰拍可辨两幅油画，[Diana Ringo](https://commons.wikimedia.org/wiki/File:Cupola_of_Santa_Maria_di_Loreto.jpg) 的另一侧角度补第三幅，斜拍留有细线遮挡。第四幅仅能从 `d4_2` 和 [BeshevI](https://commons.wikimedia.org/wiki/File:Roma_-_Chiesa_di_Santa_Maria_di_Loreto_-_2024-09-27_11-02-26_001.jpg) 看到顶部及乐廊旁一段，余处保留暗面。画面无法辨认的部分没有猜补人物和署名。

## 影像复核

[check.cjs](../../scripts/europe/domes/check.cjs) 保存关键相机位置。以下编号对应输出的 JPG，测试中的灰色底面仅作独立模型参照。实景广场地坪和路人在整城构建中检查。

|画面|比照内容|检查视角|
|---|---|---|
|[Wknight94 西立面](https://commons.wikimedia.org/wiki/File:Santa_Maria_del_Fiore_facade.ogv) 的 2.00、5.23、8.45、14.90、21.36、27.81 秒|台阶、门洞、花窗、廊柱与钟楼|fiore-0、1、6，fiore-site-20、21|
|[洗礼堂短片](https://commons.wikimedia.org/wiki/File:Battistero_di_San_Giovanni,_Santa_Maria_del_Fiore.ogv) 的 5.00 至 10.68 秒及 [Joergsam 街拍](https://commons.wikimedia.org/wiki/File:Florenz2003Video.ogv) 的 0.40 至 12.40 秒|八角轮廓、仪式门、雕塑与格栅|fiore-site-0、1、4、13、24|
|Freepenguin、Francesco Bini、Fred Romero 和 Sailko 拍摄的北街组图|甘巴宫转角、七道石拱及里卡索利街两侧屋面|fiore-site-35 至 41|
|Storyblocks 359136820、348843559、352653632|穹面廊段、中殿屋脊、壁画分圈|fiore-2、4、7，fiore-site-30、31、32，fiore-inside-1、2|
|353255205、352668520、353086924、352583458|纳沃纳广场日夜轮廓、钟塔、屋面、主穹顶内画|agnese-site-0、4、15，agnese-inside-1|
|352443172、352633874、352109178、352001682|图拉真柱与双堂夹角、广场透视、修复柱列和遗迹地表|loreto-site-0、7、8、9、10|

最后一组 352001682 的 7.20 秒画面取 18 个地标拟合，640×360 参考图上每轴均方根误差约 7 像素。Joergsam 片头 9 个标记在 294×220 图上约 8 像素。这些数值用于检查机位匹配，无法换算成整栋楼的测量误差。图拉真两堂的内景只完成静态照片与图纸比照。

### 用其他角度复查纹理

[ceiling_checks.py](../../scripts/europe/domes/ceiling_checks.py) 从浏览器导出的三角形和 UV 反推照片特征对应的三维表面位置。RootSIFT 匹配之后按 30 像素方格预留一组特征，余下的点用于拟合机位和焦距。眼高约束为 1.63 米，佛罗伦萨视频机位限制在唱经席栏杆以西。表中分母为预留的纹理特征数，分子为重投影距离小于图宽 1/80 的特征数，偏移取全部预留特征的中位数。此检验只覆盖可匹配的纹理，不能验证外壳尺寸、窗洞、光照或整幅画面的真实度。仰拍视频比静态原片偏暖、亮部过曝，圣依搦斯的可辨点特别少。

|对照资料|时间或图像|预留点内的吻合数|中位偏移|
|---|---|---|---|
|Filipe Samora，Storyblocks 352653632，640×360|1.42、8.90、16.01 秒|91/91、173/174、102/103|0.79、1.66、0.98 px|
|mirrorobserver，Storyblocks 352583458，640×360|1.51、9.44、16.99 秒|2/3、6/7、3/3|1.07、0.88、1.36 px|
|洛雷托斜仰拍，Rita batacchi|`lind3-full`，单独取穹面点，鼓座本身采用此照|17/29|6.29 px|
|[圣名堂另一幅仰拍，Mattis](https://commons.wikimedia.org/wiki/File:Rome,_Chiesa_del_Santissimo_Nome_di_Maria_al_Foro_Traiano_022.JPG)|`nind3`，原作 022，宽 960 像素|146/153|3.55 px|

### 圣依搦斯堂的穹隅、筒拱和晚间照明

- [苏黎世联邦理工学院建筑史图版 94、98、99 页](https://ethz.ch/content/dam/ethz/special-interest/arch/idb/holzer-dam/Lehrveranstaltungen/Vorlesungen/2023_FS/Bachelor_BaugeschichteII/26_Barock.pdf#page=98) 分别提供 De Rossi 1684 年平面、剖面和维也纳 Albertina 收藏的 Borromini 穹顶剖面。以 [Churches of Rome 平面](https://www.churches-of-rome.info/CoR_Info/SAA-109/PlanLegend.pdf)辨认祭坛方位，按[教堂档案](https://www.santagneseinagone.org/gli-artisti-di-s-agnese-in-agone/)和[四德说明](https://www.churches-of-rome.info/CoR_Info/SAA-109/SAiA109.pdf#page=6)区分 Ferri 的穹面壁画与 Gaulli 的四角穹隅。面对主祭坛，左侧为审慎与天意，右侧为正义与和平。转向入口，左侧为勇毅与爱德，右侧为节制与贞洁。
- [agnese-vaults.js](../../web/europe/domes/agnese-vaults.js) 让四片曲面各与两侧拱券共边，足部落在斜向祭坛上方，顶端接入圆形鼓座。四个方向的金色筒拱分开投影，左右半圆窗各取本侧，加入蓝色金饰、灯架和石檐。剖面只用于辨认形状和连接方式。高程、券深、灯架长度、被遮住的雕花及照明仍由照片估计。
- [LivioAndronico 广角仰视原照](https://commons.wikimedia.org/wiki/File:Sant%27Agnese_in_Agone_%28Rome%29_-_Dome_interior_%28Wide_view%29.jpg)为 5535×3470，取 1920×1204 版解算相机。室内 11 号机位 `c4_3` 从地面正仰，主祭坛在画面下方。以 `c4_2` 的穹顶表面与图像特征恢复机位，宽 960 像素下拟合点中 42/44 落在 6.5 px 内，均方根 0.54 px。预留 8/8 命中，均方根 0.85 px。摄影者的[另一张照片](https://commons.wikimedia.org/wiki/File:Sant%27Agnese_in_Agone_%28Rome%29_-_Dome_interior.jpg) `c4_0` 用于复查，拟合 96/96，预留 20/20，均方根 1.02 px。原件记录见 [agnese_sources.json](../../scripts/europe/domes/agnese_sources.json) 和 [photographs.json](../../scripts/europe/domes/photographs.json)。
- `atlasNavonaVaults.webp` 以 LivioAndronico 的 `c4_3-raw` 取两翼、弧窗及四块壁画，以 Chabe01 的 `agmaster_5-raw` 和 NateBergin 的 `agmaster_19-full` 取主祭坛与入口筒拱。4 处灯光遮挡由这两张照片配准后交叠补足，按 7、1、5、3 象限顺序，局部单应变换各用 102、74、41、38 个特征，均方根 2.965、2.492、1.914、1.508 px，前两处宽 960，后两处宽 1920。Álvaro de la Paz Franco 的 `agmaster_32-full` 提供石檐样本。在同一材质图集中分别保留每幅原作的署名与许可。
- [agnese-lighting.js](../../web/europe/domes/agnese-lighting.js) 区分 `c4_2` 的 2017-01-06 下午 15:37 和 `c4_3` 的 2017-03-12 晚上 19:27。前者提供全天基础纹理，后者提供傍晚的局部明暗。参考 17 个同心区域调整鸽子、画圈、灰泥、窗带和鼓座檐口。另有 4 盏带遮挡的灯。用 960×602 原片的 4 处局部亮点校位，按均值高于 237/255 的像素求灯心，浏览器对应画面残差均方根 0.943 px。此值为调校同一张照片的复现误差。日夜由房间的 `update` 传入，白天保持原照，晚间切换只影响本堂指定区域。
- 两侧半圆窗沿各自照片的四竖一横主格条分割，同一纹理面依格条起伏约 22 毫米，避免侧看时冒出第二组影子。分开调玻璃、窗台、边框和金色拱券的晚间明暗。以 960×602 图上含格条的同一范围按 2.2 次幂求线性均值，再换回 8 位 RGB。左窗晚间实拍为 (221,226,231)，浏览器为 (220,226,231)，右窗均为 (215,222,228)。白天的两窗渲染值为 (212,216,220) 和 (207,213,218)。只可比较相片色调，不能换算照度。
- [agnese_vaults.py](../../scripts/europe/domes/agnese_vaults.py) 检查 26324 个三角形的 UV 朝向，覆盖筒拱、四角壁画、拱券和侧窗。按固定相机把渲染结果与实拍分别缩放到 1536 宽提取 RootSIFT，剔除重复位置后换算到 960 宽。下表列出按区域筛选的纹理特征，命中数为径向偏差小于 28 px 的匹配数，误差是命中点的均方根。局部含边框，结果会随解码器和浏览器光栅化略变。

|实拍与区域|四角穹隅|左右筒拱|
|---|---|---|
|`c4_3` 登记原图|92/101，1.39 px|120/123，4.16 px|
|`c4_0` 旁证图|181/199，3.24 px|187/191，5.01 px|

### 圣依搦斯堂的主祭坛与两侧歌廊

- [堂方的主祭坛记录](https://www.santagneseinagone.org/altare-maggiore/)用于辨认圭迪于 1688 年完成的圣家浮雕、绿石柱、山花上的天使和鸽子。两侧斜向祭坛按[圣埃梅伦齐亚娜](https://www.santagneseinagone.org/santa-emerenziana/)与[圣则济利亚](https://www.santagneseinagone.org/santa-cecilia/)的堂方说明定位。照片中的活动画像另作近景处理，未推断画中人物身份。
- [agnese-altar.js](../../web/europe/domes/agnese-altar.js) 拉开两侧歌廊与中间拱口。上引 Churches of Rome 平面放至 3600 像素宽，拱口在 y=846 处宽 315 像素，两墙在 y=748 处间距 393 像素。按模型拱口 8.61 米换算，内宽约 10.74 米。现取 10.76 米，左右墙各退 1.075 米，接短斜墙。侧墙的歌廊、格栅与下方浮雕各有不同的出挑深度。祭坛前沿按照片设挡绳，中轴走到室内 x≈23.41 米停止。
- Fallaner 的 2020 年照片 `m0_1` 提供主浮雕、柱头和背板。按 EOS 600D 的 24 毫米焦距和图像采样间距，在 500×750 画幅以约 790 像素为焦距先验。相机高 2.06 米，达到求解上限。Chabe01 的 `agmaster_5-raw` 可见吊灯后方的鸽子和卷饰。以宽 960 的该图对位，552 对候选特征中命中 247 对，均方根 0.896 px。NikonZ7II 的 2022 年 `agmaster_44-3840` 用来区分后方铺花边的台面、前方由金色人物托举的祭台、双红毯和踏步，还原烛台、盆栽、灯与椅子。不同年份的照片中陈设有变化。26 块局部材质收入 `atlasAgoneApse.webp`，各照片的取样及许可分别见 [photographs.json](../../scripts/europe/domes/photographs.json) 与 [CREDITS.txt](../../web/europe/domes/CREDITS.txt)。
- 12 号室内机位由 [Álvaro de la Paz Franco 的斜拍照片](https://commons.wikimedia.org/wiki/File:Interior_de_Santa_In%C3%A9s_en_Agon%C3%ADa_15.jpg)解算。[agnese_altars.json](../../scripts/europe/domes/agnese_altars.json) 记录原件、实际使用的 1920×2880 版本、相机姿态、54.309° 垂直视场角和复核结果。500×750 图上，绿柱与主浮雕的 10 个拟合点误差均方根为 4.17 px。未参加机位拟合的右侧歌廊、格栅与浮雕 12 个角点从 73.78 px 改善到 20.09 px。这张照片也用于墙面放样和局部取材，不能作为独立测绘验收。

以下在同位置的浏览器渲染和照片中提取纹理特征，宽度统一放到 1000，剔除重复位置后换算至宽 500。表内为 28 px 内命中数、候选数与命中点的径向均方根。斜看时山花与前台各只命中 2 个点，灯具、薄浮雕侧缘及可移动陈设仍有较大不确定性。

|照片|山花|主浮雕|台面|
|---|---|---|---|
|`m0_1` 正面|108/122，5.48 px|284/285，1.93 px|56/64，15.02 px|
|`agmaster_36` 斜侧|2/10，21.13 px|12/17，6.02 px|2/4，18.97 px|

运行 [agnese_altars.py](../../scripts/europe/domes/agnese_altars.py) 可复算放样和生成检查相机。加 `--write` 刷新对照登记。

```sh
python3 scripts/europe/domes/agnese_altars.py --views "$cache/altars.json"
PLATES="$cache/altars.json" node scripts/europe/domes/check.cjs --inside --plates agnese
python3 scripts/europe/domes/agnese_altars.py --renders
```

### 从两侧通道和内廊检查《最后的审判》

[fiore_stations.json](../../scripts/europe/domes/fiore_stations.json) 的前三项是相机位置，随后三项为目标，再接垂直视场角、昼夜值和相机上方向三分量。由拱洞遮挡关系选取两处可通行的地面观测点。另两处眼高为廊面以上 1.63 米，仅作高处观察。相机位置来自模型估计。下表以 960 像素宽的照片对照全景底图的纹理坐标，空间分组和 12 像素阈值沿用上表。Milafirenze 的上圈细节使用同一张照片，重投影误差只说明它与底图的对位程度。Arnold Paul 这张图只用于复查，未收入展示机位。

|摄影者、位置|照片|用于拟合的点和径向均方根|预留命中及偏移中位数|
|---|---|---|---|
|Yair Haklai，西南斜通道|`c3_4_38` · 960×540|191 点，3.010 px|48/53，2.768 px|
|Milafirenze，东侧下层回廊|`c3_4_6` · 960×639|341 点，4.629 px|77/80，3.695 px|
|Sailko，北横厅|`c3_4_10` · 960×720|280 点，4.471 px|73/77，3.932 px|
|Arnold Paul，东南上廊|`c3_4_39` · 960×720|267 点，5.903 px|56/70，4.478 px|

## 维护与验证

在项目根目录运行以下命令，Chrome、Playwright 与 esbuild 的临时页面、检查截图和统计均写到 `/tmp/ai-runs/home/europe/domes/renders`。各次渲染轮流写入 `metrics.json`，留存时需先移出上一轮。

```sh
node scripts/europe/domes/check.cjs --survey --inventory
node scripts/europe/domes/check.cjs --fora --pavers --inventory
node scripts/europe/domes/check.cjs --plates
node scripts/europe/domes/check.cjs --inside --plates --charts
python3 scripts/europe/domes/ceilings.py
node scripts/europe/domes/check.cjs --inside --stations fiore
python3 scripts/europe/domes/fiore_stations.py
python3 scripts/europe/domes/rome_views.py
node scripts/europe/domes/check.cjs --stations loreto
node scripts/europe/domes/check.cjs --inside --stations agnese loreto nome
python3 scripts/europe/domes/roman_stations.py --debug
python3 scripts/europe/domes/forum_views.py
python3 scripts/europe/domes/choir_stations.py --measures
python3 scripts/europe/domes/intarsia.py --check
python3 scripts/europe/domes/marble.py
python3 scripts/europe/domes/forum_block.py
cache=/tmp/ai-runs/home/europe/domes
python3 scripts/europe/domes/tribune_surfaces.py --survey "$cache/survey" --output "$cache/qa-rings.js"
cmp web/europe/domes/tribune-rings.js "$cache/qa-rings.js"
python3 scripts/europe/domes/vele.py --photos "$cache/photos" --output "$cache/qa-cameras.json"
cmp scripts/europe/domes/vele.json "$cache/qa-cameras.json"
python3 scripts/europe/domes/lanterna_clearance.py
PLATES="$PWD/scripts/europe/domes/vele.json" node scripts/europe/domes/check.cjs --outside --plates --terrace fiore
python3 scripts/europe/domes/bernardo_side.py
python3 scripts/europe/domes/nome_metallo.py --photos "$cache/photos"
python3 scripts/europe/domes/nome_metallo_checks.py
python3 scripts/europe/domes/nome_apse.py --photos "$cache/photos"
python3 scripts/europe/domes/nome_apse_checks.py
node scripts/europe/domes/check.cjs --inside --stations nome
python3 scripts/europe/domes/nome_apse_checks.py --photos "$cache/photos" --renders "$cache/renders"
python3 scripts/europe/domes/loreto_bays.py --photos "$cache/photos"
python3 scripts/europe/domes/loreto_pavement.py --photos "$cache/photos" --plates "$cache/loreto-floor.json"
PLATES="$cache/loreto-floor.json" node scripts/europe/domes/check.cjs --inside --plates loreto
node scripts/europe/domes/check.cjs --inside --survey --test-only fiore agnese loreto nome
node scripts/europe/domes/check.cjs --inside --stations loreto
node scripts/europe/domes/check.cjs --inside --survey --test-only loreto
node scripts/europe/domes/check.cjs --inside --stations nome
python3 scripts/europe/domes/bernardo.py --photos "$cache/photos" --renders "$cache/renders"
node scripts/europe/domes/check.cjs --inside --survey --test-only nome
python3 scripts/europe/domes/quarto.py --photos "$cache/photos" --depth-plates "$cache/quarto-depth.json"
PLATES="$cache/quarto-depth.json" node scripts/europe/domes/check.cjs --inside --plates fiore
python3 scripts/europe/domes/quarto.py --depth-renders "$cache/renders"
node scripts/europe/domes/check.cjs --inside --survey --test-only fiore
python3 scripts/europe/domes/agnese_vaults.py --views "$cache/agnese-check.json"
PLATES="$cache/agnese-check.json" node scripts/europe/domes/check.cjs --inside --plates --evening agnese
python3 scripts/europe/domes/agnese_vaults.py --renders --lighting
python3 scripts/europe/domes/surface_checks.py --plates "$cache/surfaces"
PLATES="$cache/surfaces/in.json" node scripts/europe/domes/check.cjs --inside --plates
PLATES="$cache/surfaces/out.json" node scripts/europe/domes/check.cjs --plates
```

需要比对影片时使用自备、有权查阅的 640×360 工作帧。缓存文件名按 `ceiling_checks.py` 的 `DATA` 表，`photos/nind3.jpg` 另取上表 022 的宽 960 像素版本。六个原片时刻、作者和链接见 [references.txt](../../scripts/europe/domes/references.txt)。`--charts` 不导出照片，只导出三角形位置和纹理坐标。不同的缩图算法和编码可能改变特征数。拟合依赖 NumPy、SciPy 和 OpenCV。

```sh
cache=/tmp/ai-runs/home/europe/domes
python3 scripts/europe/domes/ceiling_checks.py --cache "$cache" --output "$cache/ceil-check.json"
PLATES="$cache/ceil-check.json" node scripts/europe/domes/check.cjs --inside --plates
python3 scripts/europe/domes/forum_views.py --plates "$cache/forum-check.json"
PLATES="$cache/forum-check.json" node scripts/europe/domes/check.cjs --plates loreto
```

佛罗伦萨的额外对照原片见 [fiore_sources.json](../../scripts/europe/domes/fiore_sources.json)，与贴图来源一同放入缓存下的 `photos/{id}.jpg`。`fiore_stations.py --write` 只在穹面或控制点更新时重算三处展示机位，修改后同时复查长老带投影。十组罗马对照曾单独渲染，八个室内眼位都要通过可步行判断。重算对照可在检查过实拍标记后使用 `roman_stations.py --write`，此命令同时更新地面观测文件。

[surface_checks.py](../../scripts/europe/domes/surface_checks.py) 固定已登记的相机，复核洛雷托后拱、圣名堂山花和内院窗位。默认离线。若需复看四幅 AGEA 航片，在脚本后加 `--orthos "$cache/agea"`，仅在本地临时目录生成两处街区的 10 米间距参考网格。额外的 22 个室内视角和 27 个屋顶与街道视角用于检查正俯视、斜视、缝隙和遮挡，含不可站立的观察点。

本地测试覆盖 146 个 1344×756 视角及 49 个按参照图尺寸渲染的内外景机位，检查有限坐标、边界、屋脊高度、踏步与格栅碰撞、内景入口、相机预设、WebGL 错误和释放。复检全套机位可分别运行不带额外参数的 `check.cjs`、`--outside --fora --pavers --terrace`，再分别用 `--outside` 和 `--inside` 运行 `--plates`、`--stations`，外景附加 `--terrace`。四堂 1314 个可走点向六个方向渲染，共 7884 帧 186×134 图像。修补西墙地坪交界、斜通道拱脚、三处后殿上缘及罗马小堂接缝后，未检出露出的洋红背景像素。此项只验证指定相机的网格闭合。细节小于屏幕像素、视角覆盖外的缝隙和原型差异仍需人工检查。

只检查内景时可追加 `--inside`，只看外景用 `--outside`。单堂可追加 `fiore`、`agnese`、`loreto` 或 `nome`。快速回归使用 `--probe --test-only`。无持久服务。整城打包入口为 `npm run build:europe -- /tmp/ai-runs/home/europe/city.html`，会合并本模块的署名。

### 素材更新

- [photographs.json](../../scripts/europe/domes/photographs.json) 记录作者、许可、原作页、图像地址、校验和与裁切标注。四点透视校正按左上、右上、右下、左下排列，坐标相对该行的 `frame`。画作与照片共同涉及的权利以原作页为准。发现校验和变化时先重看原图、检查许可和标注。
- 249 项独立作品有 269 个下载版本，裁出 909 块纹理。按 [atlases.json](../../scripts/europe/domes/atlases.json) 分为 15 张图集及 63 张独立纹理。图集最长边 4096 像素，每个局部外扩 8 像素。重复铺贴和独立照明使用单独采样器。合批前后对 123 个固定视角进行像素比对，平均通道差约 1.06/255。外景网格批次从 545 降至 138，内景从 184 降至 28。本轮四堂和广场外景共 153 个网格，室内 34 个。该统计包含各级细节，不代表单帧调用次数或帧率。
- 贴图与屋面配准的 Python 3 环境需要 Pillow、NumPy、SciPy、OpenCV，下载使用 curl。复用工作目录时，先用缓存重建到临时目录。缺少缓存会按记录地址拉取。只更新署名可运行 `python3 scripts/europe/domes/credits.py`。地图脚本从 Overpass 读取数据，复用缓存时只读 `squares.json`、`surfaces.json`、`navbuild.json`、`navroad.json`。

```sh
cache=/tmp/ai-runs/home/europe/domes
export PYTHONPYCACHEPREFIX="$cache/pycache"
python3 scripts/europe/domes/textures.py "$cache/photos" --output "$cache/rebuilt"
python3 scripts/europe/domes/streets.py "$cache/geo"
# 屋面拟合另需 affine、Rasterio、Shapely 2、SciPy、OpenCV、Requests 和支持 Deflate64 的 unzip
python3 scripts/europe/domes/firenze.py "$cache/survey" --output "$cache/qa-roofs.json"
cmp web/europe/domes/florentine-roofs.json "$cache/qa-roofs.json"
```

核对 `photos.js`、WebP、`CREDITS.txt` 后再替换 `web/europe/domes` 内的素材。地图脚本直接更新 `blocks.json` 和 `piazzas.json`，应检查 OSM 编号、广场与地块的裁切差异，保留原始署名。四堂和附属场景无需联网即可加载。
