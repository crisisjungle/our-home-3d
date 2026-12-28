# 米兰主教座堂广场沿街建筑

## 范围与坐标

`web/europe/galleria/index.js` 的异步 `surroundings()` 返回 `group`、`height(x,z)`、`approach(x,z)`、`update(time,night,camera)`、`dispose()`。全部长度用米，X 东、Z 南、Y 上。x=z=0 与大教堂西门中心重合。广场局部 y=0，教堂西门门槛高 1 米。导航外框采用 x=−208…228、z=−273…217。

- `height` 返回低细节几何的屋顶上包络，空地为 0。拱廊有两层通行面，`approach` 单独返回实建可步行铺地的局部高程，非铺地或近柱返回 null。碰撞采样间隔约 1/3 米，不代表实体场所的无障碍测量。
- `model.js` 按街段组织几何。主立面距离视点低于 53 米启用近景，后排体块不切换。连同圣拉斐尔街共 63 个几何批次，远景 295,779 个三角面，近景 596,938 个。地面用 polygonOffset 避免和广场底图重叠，屋顶玻璃单独渲染。
- `arcades.js` 负责南北两侧门廊、两段低联廊与入口大拱门。`gallery.js` 负责通往 Scala 的纵轴、横向廊道、八角厅、钢玻璃顶、吊灯、四大洲镶嵌画及四城徽。中轴经过 (−50.2,−54)、(−50.67,−158)、(−51.5,−264)。拱廊下直接用铺地高度加视高。八角厅向北看，左上为欧洲，右上为亚洲。
- `palace.js` 负责两个 Arengario 塔楼、倾斜方向相反的两段台阶、Palazzo Reale、王宫卵石广场和 San Gottardo in Corte 钟楼。`perimeter.js` 覆盖 Palazzo Carminati、Passaggio Duomo、Via Torino 转角、Rinascente、31 号弧形楼、Veneranda Fabbrica 与总主教宫。骑马像、广场中央拼花、公共路灯、地铁口由 `web/europe/place` 负责。
- `material.js` 与 `stone.js` 生成墙面、铺地、瓦面、钢构、玻璃、窗和夜间店面。同一个 `atlas.webp` 配合 `atlas.json` 使用。更新素材时保持键值和导入同步，项目 esbuild 配置将 WebP 内嵌，不需要外部网络。

## 依据和误差

从[米兰市政 DBT 2020](https://dati.comune.milano.it/dataset/ds2889_database-topografico-dbt-2020-shp) 的 UN_VOL 图层提取 388 个体块。转换 EPSG:7791 坐标时，采用 UN_VOL_67258 的西门与 UN_VOL_67988 的交叉塔中心确定轴线。原点 E 514903.701、N 5034535.108，方向角 −0.00536，广场标高基准约 120.25 米。输出 `survey.json` 以厘米整数编码平面、标高和屋顶三角形，量化位数不表示精度。OpenStreetMap 辅助确认地名、店铺与通道。

[伦巴第文化遗产目录](https://www.lombardiabeniculturali.it/architetture/schede/LMD80-00142/)和[米兰理工资料](https://re.public.polimi.it/retrieve/e0c31c0a-3376-4599-e053-1705fe0aef77/GVE%20volume%20OS%202016.pdf)用于核对拱廊 14.5 米净跨度、105 米多横廊和 36.6 米跨穹顶。屋顶中心到八角厅地面约 47 米，通风帽另计。王宫、东南台阶和商业楼的立面依据来自王宫馆方、市政修复资料、项目影像和 Wikimedia Commons 实拍。32 张照片经裁切、透视矫正、局部前景处理和合图，具体摄影者、授权、视频及研究原址见 [CREDITS.txt](../../web/europe/galleria/CREDITS.txt)。图集遵循 CC BY-SA 4.0，发布需保留署名。

图层给出的是建筑轮廓与体块标高。屋脊由边缘距离、约束三角网和空中照片推算，共生成 10,168 个屋面三角形，未逐块测量瓦片。后院、非临街立面、店铺和无正视照的窗格有复用。中央纹章和北侧两幅镶嵌画能和照片、商铺对上，南侧画及部分地面纹章朝向仍待更多实拍确认。屋顶加工、钟面两侧小像、雕刻和爬梯为近似表达。西侧在 x=−205 截断，其他街区在组合城市边界裁切，未复建所有建筑内部。不同年份照片拼接，画面中的活动展台、脚手架、临时广告与人流无法逐一同步。不能声称逐窗、逐瓦、逐像 1∶1 复制。

## 屋顶、拱廊和南侧台阶

- `roofs.js` 结合 2024 年米兰市正射影像的目视校对、公开街景照片和 Mti videos 航拍，为临广场屋面分别指定红瓦、金属板、玻璃或石板露台。正射影像仅在原站查看。新增的钢玻璃天窗、脊瓦、露台边缘和 Arengario 两座楼的浅色四坡顶均按实际位置拟合。餐厅隔断与屋面设备、后排坡向和局部材质仍有误差。
- `arcades.js` 按 Smiley.toerist 与 Eduardo Manchon 的正视照修订北拱门、双联窗和三列八角格顶。门洞可沿 x 方向经过 (−80,−69.35) 至 (−20,−69.54)。在 `palace.js` 中把阶梯栏杆收至窄金属构件，平台高 5.944 米，扶手顶约 7.03 米。Kmeel 的 0.16 秒南视角最初按窗户拟合落在平台范围之外。改用平台外沿约束，候选 2 的眼位为 (−14.422, 7.78, 94.907)，18 个拟合点 RMS 4.700 像素，两个检查点 RMS 8.943 像素。只在左下角露出很窄的边缘。在原片中这段扶手不明显。广场铺地、教堂入口台阶与本模块的廊下地面使用同一米制坐标。
- 所有影像只用于有限时间点和拍摄位置的核对。航拍横向精度随镜头与姿态误差变化。通道、采光顶和有厚度的屋面比直接使用市政平顶包络更接近已查实的结构，缺乏实测的部分不能视为精确扫描。

## 西广场骑马像

`web/europe/place/equestrian.js` 由广场入口异步调用。中心为 x=−107.50，z=0，马头朝大教堂。按 [EDC 的铭文记录](https://www.chieracostui.com/costui/docs/search/scheda.asp?ID=197)刻出东向碑 GIUGNO / MDCCCLIX，西向碑 INAUGURATO / MDCCCXCVI。双侧石狮下为米兰和罗马盾徽。雕像、马、缰绳、两只石狮和台基可以从任意角度观察。

### 高程和形体

[1896 年公报第 3393 页](https://www.gazzettaufficiale.it/eli/gu/1896/06/26/150/sg/pdf#page=25)同时记录广场原高程上的总高约 14.80 米、当时整修后平台上的总高约 13.55 米、基座 8.00 米及青铜像 5.60 米。后两项相加与前述 13.55 米相差 5 厘米。模型取总高减基座，青铜像部分为 5.55 米。[1896 年平面、正侧剖面图](https://commons.wikimedia.org/wiki/File:Il_monumento_a_Vittorio_Emanuele_II_a_Milano_(1896),_pianta.jpg)按原图 1218×735 像素量读，底部 186 像素合四米。纵向以图上 366 像素归一到公报的 8 米。角部回折、四级台阶、较低的花岗岩台基、白石碑身、浮雕座、鹰饰和挑檐均按图中断面分段。

[市政修复说明第 4 页](https://servizi.comune.milano.it/documents/20121/309158368/SCHEDA%20Statua%20Vittorio%20Emanule_signed.pdf/36713b52-7278-c651-18d9-6d24f05e2015#page=4)说明 1929 年由 Piero Portaluppi 在外圈增建卡莫尼卡谷斑岩饰面。现代照片的外圈标高另作估计。`plinth.py` 以五幅照片中石材边角 77 个观测和外圈 9 个观测联合拟合相机、外圈尺寸和老平台高差。东北、西南、南、东、北向照片分别为 Rosa5、13、53、55、69。以 960、500、960、960、500 像素宽照片量读，模型石材角点的重投影 RMS 依次为 5.84、3.76、3.37、3.39、6.04 像素。东面初版误差约 49 像素。重读图纸比例和更正石阶角点后明显缩小。拟合受遮挡、焦距先验、相机高度估计、图版印刷与手工读点影响，无现场测量保证。

老平台高于今天铺地约 0.905 米。若将两者设为同高，拟合出的斑岩底部水平接缝低于地面约 0.195 米，与接缝仍可见的斜拍照片冲突。模型保留 0.90 米的差值，广场地面至马蹄底为 8.90 米，至雕像最高点约 14.45 米。斑岩主体宽约 14.59、深约 15.33、顶高约 1.48 米，花岗岩顶高约 1.91 米。`monumentHeight(x,z)` 使用米兰广场本地坐标，返回踏面高程，外侧返回 `null`。青铜像、石狮和悬挑部位使用简化避让范围。

### 表面和核验

- `sculpt.js` 使用非等截面曲线和曲面构造马、马具、骑手、披风和石狮。石狮前爪、盾牌下缘和后腿另按照片反投影调节。`smooth.py` 在 Blender 离线合并主体。三个 `cast-*.bin` 只存量化顶点、颜色和索引，运行时拼合精细配件。`sculpt-ao.json` 保存 88 向可见度。青铜群像 70,978 面，北、南两座石狮 34,498 和 33,554 面。
- `frieze.py` 投影入城队列四面浮雕、棕榈叶、鹰饰、鳞纹和绳纹。南侧由两张照片补齐遮挡，北侧用东北斜拍补足石狮鬃毛遮住的靴部。`patina.py` 收集青铜、石狮朝向相符的实拍局部亮度并压低大尺度光影，`patina.json` 在运行时只修改表面颜色。`frieze.json` 给出原始链接、文件名、校验值。原作、照片、修改方式与许可见 [CREDITS.txt](../../web/europe/galleria/CREDITS.txt)。
- `rosa.py` 用焦距先验与手选同名点联合估计照片视角和雕像特征位置。六张 960 像素宽照片中，帽缘、马嚼、马蹄、尾端等控制点的重投影 RMS 依次为 6.20、9.39、8.05、7.34、3.95、11.27 像素。
- `silhouette.py` 将最终青铜网格投影到天空背景，排除石座下的区域和脱离主体的飞鸟，比较像素轮廓。三张参与造型的影像 Rosa31、Rosa74、victor1，轮廓交并比分别为 0.844、0.852、0.813，双向边缘差中位数 4.24、5.00、7.07 像素。另两张斜照 Rosa13、14 的视角只按石檐角点估计，轮廓交并比 0.747、0.835，中位边缘差 4.00、7.07 像素。最后两张的檐口重投影 RMS 为 3.41 和 10.92 像素。轮廓分割受背光、飞鸟、檐口遮挡和相机误差影响。浮雕深度、衣褶、鬃毛、石狮口鼻、冠带、手脚和背侧仍为近似表达，未取得完整摄影测量扫描。

## 对照与验证

[Mti videos 的广场航拍](https://www.storyblocks.com/video/stock/aerial-drone-view-of-piazza-del-duomo-in-milan-italy-358300405)在 0.20、5.70、11.30、17.80、23.40、29.20、35.75、38.12 秒观察广场与屋面。比较拍摄方向、墙面转角、遮阳篷、铺地透视与连通性。依据清晰转角修正首轮将两个 Arengario 塔楼和个别凹进门框误认的控制点。下表是按 640×360 手工读点后重新标定所得残差，铺地角点不参与相机求解。建筑基座被遮挡、未知镜头校正与手工选点都会影响残差。结果只能判断镜位与投影大致吻合，无法验证米制测绘误差。

| 时间 s | 拟合点数 | 重投影 RMS 像素 | 铺地角点数 | 铺地 RMS 像素 |
| --- | ---: | ---: | ---: | ---: |
| 0.20 | 12 | 3.214 | 2 | 1.472 |
| 17.80 | 14 | 3.524 | 3 | 10.272 |
| 29.20 | 17 | 2.830 | 4 | 3.880 |
| 38.12 | 12 | 3.537 | 3 | 6.276 |

在仓库根运行以下检查。Node 使用项目中的 Three.js、esbuild、playwright-core 与本机 Chrome。Python 3 需要 NumPy、OpenCV，重建测绘数据还需 pyshp、SciPy 与 Shapely 2.1 以上。

```sh
work=/tmp/ai-runs/home/europe/galleria
mkdir -p "$work"
node scripts/europe/galleria/check.mjs
node scripts/europe/galleria/verify-cast.mjs
CHURCH=1 PLACE=1 COMPOSITE=1 node scripts/europe/galleria/review.cjs
CHURCH=1 PLACE=1 COMPOSITE=1 VIEWS=scripts/europe/galleria/streets.json node scripts/europe/galleria/review.cjs
CHURCH=1 PLACE=1 COMPOSITE=1 VIEWS=scripts/europe/galleria/equestrian.json node scripts/europe/galleria/review.cjs
python3 -B scripts/europe/galleria/calibrate.py "$work/registered.json"
python3 -B scripts/europe/milan/calibrate.py "$work/aligned.json"
python3 -B scripts/europe/galleria/landing.py "$work/aligned.json" "$work/landing.json"
CHURCH=1 PLACE=1 COMPOSITE=1 WIDTH=942 HEIGHT=530 VIEWS="$work/landing.json" node scripts/europe/galleria/review.cjs
CHURCH=1 PLACE=1 COMPOSITE=1 WIDTH=640 HEIGHT=360 VIEWS="$work/registered.json" node scripts/europe/galleria/review.cjs
```

`check.mjs` 验证图集边缘、有限顶点和法线、三角形索引、外框、最高点与 15 条行人通道，包括 4,741 次地面采样及 90 条两级细节射线。浏览器检查覆盖 35 个固定视角、37 个街角屋顶及拱廊视角、26 个纪念像视角及 64 个台阶碰撞和射线对照点与 4 个广场视频对齐视角。另用大教堂相机配置复查西面和南面。它们只组合广场、大教堂本体和光照，未纳入整座布拉格及人群。

需要重制素材时，从市政下载页取得 `UN_VOL.shp` 与 `UN_VOL.dbf` 放入临时工作目录，运行 `python3 scripts/europe/galleria/survey.py "$work"`。照片脚本 `python3 scripts/europe/galleria/photos.py "$work"` 使用 Commons 公开预览图。请核对本次下载完整性和原页面许可，图集与索引需同时重建。本机以相同缓存输入复算，生成的 JSON 和 WebP 哈希与首版相同。程序不需要原始测绘文件、原始照片或视频。

重建骑马像时按下列顺序执行。需本机 Blender，Python 环境装有 NumPy、OpenCV、SciPy。这些 Python 脚本与 Blender 只在重建阶段使用，不进入离线页面。复查相机时使用与原图相同比例的视口。Rosa31、33、34、36 用 960×640。Rosa5、74 和 victor1 用 960×720。Rosa13 用 500×667，Rosa53 用 960×514，Rosa55 用 960×1032，Rosa69 用 500×750。命令行参数使用全小写机位名，视角文件中的相机位置为照片拟合值。视频和浏览器核对截图统一留在临时目录。

```sh
work=/tmp/ai-runs/home/europe/galleria/equestrian
mkdir -p "$work"
python3 -B scripts/europe/galleria/plinth.py --views "$work/plinth.json"
python3 -B scripts/europe/galleria/rosa.py --views "$work/poses.json"
python3 -B scripts/europe/galleria/frieze.py "$work"
PYTHON=python3 node scripts/europe/galleria/sculpt.mjs
node scripts/europe/galleria/verify-cast.mjs --silhouette
python3 -B scripts/europe/galleria/silhouette.py "$work"
```

`KEEP_CAST=1` 环境变量只用于复核本地已有数据。若改动主体结构，应重新运行不带 `KEEP_CAST` 的完整 Blender 生成步骤。安装或升级 Three.js、变更相机坐标或调整体块后复查全部视角和路径。

## 圣拉斐尔街与圣拉斐尔教堂

在米兰大教堂选择“穿过北拱廊，走进圣拉斐尔街”开始步行，或从“从石阶走进圣拉斐尔教堂”直走。米兰机位 126–165 在 `web/europe/galleria/visits.json`，与原街区共用世界坐标和碰撞。139 进门，140 看中殿，149 看祭台左墙，154 是夜景。157–160 对应[大教堂北坡](./europe-milan.md)。时段值 0、1、2 分别选白天、黄昏和夜晚，着色器另行插值。照片对照从 `scripts/europe/galleria/raffaele/cameras.json` 读 14 个校正机位，保留原焦距、横滚和偏心。浏览机位在必要时略移到可落脚处。进入实景对照后返回可接着走。

### 地块和街面

- `parcels.py` 将[OpenStreetMap 片区](https://api.openstreetmap.org/api/0.6/map?bbox=9.1905,45.4646,9.1923,45.46634)转换到 DBT 坐标，输出 `via.json`，仅补充既有 388 个市政体块以外的轮廓和过街通道。入口取教堂 207099939 西墙两角。沿街 340720397、340720473 和带内院的 2221145 保留凹缺。通道 165419179、1266211836、1266211838 用于穿行。Via Berchet 紧贴教堂的墙在下段局部让出左墙油画，保留上层边界。Agnello 等外围地块只还原到轮廓，楼高和窗列仍有推算。
- `via.js` 分街段组装。`street-roofs.js`、`battisti.js`、`grand.js` 和 `rinascente.js` 处理两边屋面、转角拱洞、雨棚和石窗。参考[伦巴第大区建筑档案](https://www.lombardiabeniculturali.it/architetture900/schede/p4010-00463/)、[石材资料](https://www.architetturadipietra.it/wp/?p=1775)、[改造工程](https://www.sceproject.it/it/hm-megastore-duomo-milano/)与[旅馆街角](https://www.sinahotels.com/it/h/sina-the-gray-milano/location.html)。两张大教堂屋顶俯拍补充檐口、屋面纹理和沿街遮挡。遮挡后的屋顶坡度、背街墙材没有逐面测量。
- `displays.js` 根据 2012 年街景里四条竖缝推算百货橱窗起点与约 3.36 米的重复间距。[Pagani 档案](https://archives.rinascente.it/it/funds/archivio_carlo_pagani?item=2105)用于区分历史店面和后期改造。`shop-glass.js` 仅在镜面可见且距离不足 24 米时渲染剪裁过的反射相机。`dehors.js` 参考[店方照片](https://www.straf.it/it/straf-bar/)设置三个伞座，旧照 R8、R10、R11 隐去这些家具，同时关闭对应碰撞。
- `cobbles.js` 和 `street-stone.js` 使用街面原图整流的石板与四种局部样本。以[2015 年铺装记录](https://www.viveremilano.info/cronaca/centro-inaugurate-le-vie-foscolo-berchet-san-raffaele-e-santa-radegonda.html)、[后续步行化](https://www2.comune.milano.it/-/mobilita.-riqualificate-e-pedonalizzate-le-vie-marino-agnello-e-ragazzi-del-99)和[修复后街照](https://blog.urbanfile.org/2022/01/06/milano-duomo-restaurata-la-facciata-barocca-della-chiesa-di-san-raffaele/)核对铺装方向、侧带和路缘。卵石局部借用王宫庭院材质。街道以步行化后为主，旧照片中的汽车、围挡、临时招牌不随照片完整重现。
- `people/routes.js` 的 raffaele 段新增 36 个有骨骼动画的真人扫描角色。行走循环与路径是模拟的。布拉格原貌模式保留原图层，组合城市的遮挡范围和 `churches.webp` 同步更新。

### 西立面和室内

[教区档案](https://chieseitaliane.chiesacattolica.it/chieseitaliane/AccessoEsterno.do?code=15666&mode=guest&type=auto)、[文保记录](https://www.lombardiabeniculturali.it/architetture/schede/LMD80-00243/)与[1893 年 L’Edilizia Moderna 图版 XXXV](https://digit.biblio.polito.it/5659/1/EdiliziaModerna_1893_comp.pdf#page=171)用于区分早期下层石门和 Paolo Cesa Bianchi 设计的上层。[Tullio Quaianni 的 2025 年实拍](https://www.youtube.com/watch?v=5x0gxFMGczs)分段复看了 0:13–0:48 的侧街、左右人头像与上部铭文，0:53–1:27 的祭坛、高窗、穹顶与画作，1:59–2:16 的灯具、玻璃与拱顶。对照册列出九个跳转时间，不打包该片。照片授权与各图作者详见本模块 CREDITS。

- `raffaele.js`、`portals.js` 和 `terms.js` 构建三门、六个主要人头像、托石、狮面和上层柱窗。`sweep.py` 在右侧两尊头像的多张相片间沿墙法线估深，`term-profiles.js` 定义六个独立曲面，`herms.py` 按投影和可见性展开纹理。原照中看不到的后脑、颈背与侧壁只作近似。旧照机位 R8–R16 从远处看门扇闭合，接近铰链 4.72 米内渐开，其余机位开门。中殿距包围盒 46 米内绘制。
- `passage.js` 处理街面上三阶、室内侧廊、长椅和祭台前五阶。每阶分别上升 146 和 162 毫米。`pilot.js` 按实际移动距离更新头部起伏，以免顶着长椅、石墙原地晃动。`sanctuary.js` 组合五跨、两排高窗、琴楼、拱顶、四幅壁画、侧龛和祭台。`vaults.js`、`chapels.js`、`fittings.js`、`retable.js`、`presbytery.js`、`organ.js` 分管细部。`hall-light.js` 处理室内散射光与烛光，`ambient.mjs` 在室内做局部遮蔽，避免被整片屋顶压黑。
- `bays.py` 联合[中轴参考照](https://www.milanofotografo.it/SvagoCulturaDettagliBellezzeMilano.aspx?ID=138)和 Dall’Orto 的三个斜视角，估得椅背间距 0.954 米、顶部高 0.914 米，纵向推为 13 排。I0、I2、I6 在 578 × 870 工作图的 24、22、10 个锚点拟合均方根误差依次为 7.16、4.74、8.26 像素。三者是同组照片的拟合值。教堂未作激光测量，画框、长椅、石级、雕像和光照不具备实测精度。拱顶边缘存在透视拉伸。无可靠原图的两处椭圆、圣拉德贡德与右侧祭台画保留缺口。

### 高窗与北广场的连续动线

- `raffaele/lunettes.py` 在 [6450](https://commons.wikimedia.org/wiki/File:6450_-_Milano_-_San_Raffaele_-_Interno_-_Foto_Giovanni_Dall%27Orto%2C_14-Feb-2008.jpg) 和 [6451](https://commons.wikimedia.org/wiki/File:6451_-_Milano_-_San_Raffaele_-_Interno_-_Foto_Giovanni_Dall%27Orto%2C_14-Feb-2008.jpg) 上读出 44 个半圆窗边和 14 个檐口点。在 1540 × 2320 工作图上，I0、I2 窗缘拟合 RMS 分别从 29.84、39.98 降到 6.36、7.52 像素，檐口从 21.94 降到 5.68。`vaults.js` 和 `sanctuary.js` 把十扇窗的玻璃面移到距中轴 3.175 米处，圆心高 8.042 米，半径 1.018 米，檐口内缘距中轴 2.8245 米。`hall-light.js` 以 6451 的高窗、拱顶与木椅关系调整漫射光，其他相片的闪光不作为固定光源。玻璃进深、色温与烛光为估计。
- 米兰机位 166–172 从侧街、广场和地铁口观看大教堂北侧。大教堂的塔、长窗与转角雕像详见[米兰大教堂](./europe-milan.md)。2015 年街景 ZN20 保持对应时段没有遮阳伞和座位的通道，同步更新通行区域。施工围挡、车辆、摊车和临时告示未重建。
- `scripts/europe/milan/flank/lamps.py` 将 ZN49 的四球灯与 ZN48 较远的一盏配对。两灯中心距 33.136 米，灯球中心距广场地坪 7.928 米，东西两灯的投影误差分别为 1.895、0.517 像素，投光灯组为 1.375 像素。`north-posts.js` 负责灯杆、弯铁和支架。灯光强弱和背面结构为估计。
- `place/metro.js`、`excavation.js` 和 `cobbles.js` 根据街照与 OpenStreetMap 的 9346358141、1013060040、206763907 复核大教堂站入口、石面缺口与排水件。可见段做到 21 级踏步，未延伸地下站厅。入口、两盏路灯和两只垃圾筒参与通行检查。
- `people/routes.js` 在西侧栏杆转角调整行走轨迹。`scripts/europe/milan/flank/walk.cjs` 由 `tests/europe.cjs` 调用，在离线包中检查 89 人与另 20 处停留位置。按 0.1 秒步长回放 119.7 秒，含静止点共 106,642 次落脚检查，最小中心间距 0.809 米。人物使用已有扫描角色与模拟动作，不能还原某个时刻的实际人流。

### 复建和回归

在临时目录按 `poses.json`、`hall.json`、`street.json` 中的编号备齐原始 JPEG，不应用 EXIF 自动旋转。外墙目录为 `rf`，室内 `ri`，街景 `raffaele`，后者含 0、1、2、FMc、FZ2。三个读取器按 SHA-256 检查用到的原图，源目录可由 `SAN_RAFFAELE_SOURCES`、`SAN_RAFFAELE_INTERIOR`、`SAN_RAFFAELE_VIA` 覆盖。Python 另需 pyproj、Pillow 和 SciPy。路径变量 `repo` 指向仓库根，当前目录存有原图目录与 `via.osm`。

```sh
r="$repo/scripts/europe/galleria/raffaele"
out="$repo/web/europe/galleria"
python3 -B "$r/parcels.py" via.osm "$out"
python3 -B "$r/atlas.py" "$out"
python3 -B "$r/interior.py" "$out"
python3 -B "$r/via.py" "$out"
python3 -B "$r/plates.py" plates
python3 -B "$r/check.py"
python3 -B "$r/bays.py"
python3 -B "$r/lunettes.py"
node "$r/shadows.mjs"
node "$r/ambient.mjs"
node "$r/../check.mjs"
node "$r/../raffaele-check.mjs"
node "$r/../palace-check.mjs"
```

外墙、室内、街面分别使用 38、47、79 块取样。生成时保持同一图集的 JSON 和 WebP 同步。调整几何后重算两个遮蔽文件。`raffaele-check.mjs` 在两档细节上检查 11 条路径、6,507 个位置、168 次射线与 14 条画作、祭台和高窗视线，并校验遮蔽指纹与预设时段。`tests/europe.cjs` 的实机输入回放检查从门外走上八阶抵达祭台后退回原处，另按每 0.1 秒一次检查行人路线。重建导航图后需复核布拉格原貌没有发生变化。
