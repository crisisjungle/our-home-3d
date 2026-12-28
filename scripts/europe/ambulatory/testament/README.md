# V21 米兰后殿北斜窗

只负责室内《旧约》窗。窗位、朝向和底座来自 `web/europe/inside/apse.js` 的 `point` 与 `ambulatory/opening.json`，没有改变端部平面、外立面和可行走区域。入口 `oldTestament(k,point,glass)` 取代 V21 原来的整幅相片和通用铅条。外圈石拱、碑刻和十字架沿用公共分区。底排第四至第六格、主体、顶部圆花分别加载 `testamentGenesis`、`testament`、`testamentRose`，三者随同一昼夜曲线变化。

## 史料和影像

[Veneranda Fabbrica 对现窗的介绍](https://artsandculture.google.com/story/dAXhNmLtsG32Lg) 与[工场藏品尺寸](https://artsandculture.google.com/asset/storie-dell-antico-testamento/NgH6Axau6RUMlw?hl=it)将主体定在贝尔蒂尼工场 1835–1838 年的重制。馆方另有[梅瑟领受法版、掷下法版和铜蛇的近景](https://artsandculture.google.com/story/storie-di-mos%C3%A8-veneranda-fabbrica-del-duomo-di-milano/YQVxP2nBZ9gkJg?hl=it)。旧玻璃有一部分移往其他窗和博物馆。这里按现窗画格排布，取景不调换叙事次序。博物馆资料用于核实题材和时期。

逐图 URL、授权、尺寸和 SHA-256 在 `sources.json`，署名在 `web/europe/inside/ambulatory/testament/CREDITS.txt`。这些编号沿用本地资料索引。室内的 Innen Chorfenster 5 是另一侧的《新约》窗，不能用来补这扇窗。室外不带 Innen 的 Chorfenster 5 对应北窗。

| 资料号 | 实际用法 |
| --- | --- |
| 40 | Darafsh 2016 年 24 mm 纵片。原图带旋转标记，读入后 3264 × 4928。取各格画面、四座小尖山和上部三叶饰 |
| 39 | Darafsh 2016 年 18 mm 的另一张照片。仅复测和对照，完全不参与贴图 |
| 64、66 | Zairon 2018 年相隔四秒的两张照片。全窗校准、最左下格和圆花。局部曝光较亮且存在抖动 |
| 7 | Carlo Dell'Orto 2013 年亚当和厄娃三幅。独立配准每幅照片，第三幅右侧约三分之一保留 40 的相同部位 |
| 153 | Giovanni Dall'Orto 的 4217，2007 年。补足 40 照片右边裁掉的最右列底部四格 |
| 54、55 | Zairon 室外全窗和圆花。仅用来提取石框比例、轮廓和转叶方向 |

## 取样与估计

- 实体开间沿用 9.594749 米，玻璃面局部正方向朝室内。十二列共用相同的节距。依据 2016 和 2018 年的横竖剖线分别恢复相机，主窗梃、次窗梃、横档的表观宽度随视线斜率变化。剖面宽度和深度拟合结果见 `survey.json`。上方分叉、槽口、花饰厚度及后背为估计。
- 室外全窗 177 条剖线，配合局部照片八枚叶尖的径向间距，得到约 1.169 米的行距。室内单片只放开行距和相机时，结果受偏心与近景深度耦合影响，在 1.15 至 1.17 米之间。模型取 1.168 米。外立面照片投算的透光尖端约高 22.33 米，馆方著录 22.77 米，公共墙拱为 23.70 米。三者基准并未证实相同，保留估测斜收口，不将差值解释为某个已知构件的实测厚度。
- `survey54.jpg` 和 `survey55.jpg` 是两张外侧石框的室内朝向量测图。后者每米 100 像素，横轴 500 像素为窗心，纵轴零点为窗台以上 23 米。`rose.js` 从这张图读取一组外卷叶、心形、三叶和窗心曲线并按八瓣布置。只重复构造，不旋转或镜像玻璃画。四座小尖山的尖叶和花冠为外轮廓近似。工作图 12 列 × 11 行是纹理定位坐标，包含小尖山和非矩形花饰的分片，不能当作教堂登记的真实玻璃块数量。
- 实拍对照机位保留照片中的倾斜和镜头偏心。漫游 240–249 使用可以站立、保持地平线的独立取景。编号 242 依靠裁过的三联近照估计机位，进深由可通行区域约束。补色只在同一画格内使用另一次曝光。强背光和被石框遮住的笔触不能据此还原，铅网细节主要留在实拍贴图内。

## 本机复核

从仓库根目录执行。原始照片按 `sources.json` 放在 `/tmp/ai-runs/home/europe/milan/` 下。脚本不联网。Python 环境含 NumPy、SciPy 和 OpenCV，Node 使用仓库现有的 esbuild、Three.js、playwright-core 和本机 Chrome。所有临时曝光、测量工作图及浏览器快照均写到 `milan/testament/` 或其 `qa` 子目录。

```sh
work=/tmp/ai-runs/home/europe
module=scripts/europe/ambulatory/testament
for step in sources calibrate exterior glass validation frames
do
  "$work/tools/bin/python" -B "$module/$step.py" "$work/milan" || exit 1
done
node "$module/check.cjs"
MAIN_VIEWS=1 node "$module/review.cjs"
"$work/tools/bin/python" -B "$module/readback.py" "$work/milan"
```

`check.cjs` 核对窗框、玻璃、铁档位置和分段。单窗三角面共 70,844 个。`review.cjs` 在完整室内场景检查十个普通站位、十个对照机位、四个夜景及可通行性。暂未将视角接入总表时可去掉 `MAIN_VIEWS=1`，独立测试当前 JSON。`readback.py` 在同尺寸图像中直接计算双向特征的像素差，不在渲染后另做几何变换。

北斜窗脚线和误穿铁杆修正后，独立第 39 号照片中留出的 38 处剖线在 3264 像素宽原片上的中位偏差约 1.06 像素。相同机位下 WebGL 画面与独立对照照片在 918 × 1428 图中匹配 3449 对特征，中位约 0.31 像素、90 分位约 0.85 像素。其余对照有部分同源材质，主要检验投影、顺序与接缝。以上均为图像对位，不能据此声称建筑已达到一比一现场测绘精度。

## 北斜窗两侧的龛像和石托

从回廊面向彩窗。左侧可见垂手、腰旁收手、胸前展开两页的物件和横过领口的袖子。右侧最低一尊有长杆，第二尊举起一臂。更高两尊主要靠肩、肘和衣摆分辨。第五座托板之上只留下龛口和可见的边缘，没有向上增补人物。背面、五官、手指、衣褶深浅与石托花饰均为近似。没有依照姿势或冠饰给人物命名。

- 取自达拉夫什 2016 年第 33、34 张和 Zairon 2018 年 10 月 6 日第 4、6 张后殿室内照片。编号分别为 39、40、64、66。Spens03 的 2012 年照片 21 用来复核朝向和位置，暗部没有用作石面纹理。来源与原片哈希见本目录的 `sources.json` 及 `figures/photographs.json`。所有来源都在网页署名文件中逐项列出。
- `figures/calibrate21.py` 留出 437 组特征检验 21 的相机估计。原图宽 2377 像素，留出特征的中位偏差 1.38 像素，90 分位 3.365。另取 191 处窗梃剖线，中位约 1.01 像素。石像和托板见 `figures/marks.json`，220 个投影观测归一到图宽 1000 像素，中位偏差约 0.71 像素、90 分位约 1.69。左下手腕只有一张清楚的视图。39 和 40 的原机位相距很小，同位置的多次拍摄无法约束精确进深。
- `figures/carve.py` 逐尊给出人体、服饰和手持物的断面。只复用南窗的实体构造和量化工具，没有复用姿势或图像。95,286 个三角面组成八尊石像，另有 33,408 个石托、龛壁和肋线三角面。`coverage.json` 的覆盖率是每尊贴图已展开像素中有正面取样证据的比例，约 37% 至 44%。未观测的背面与深沟由石色和几何遮蔽填充。没有镜像另一侧或另一尊的照片。
- `views.json` 和 `pairs.json` 分离普通漫游与实拍相机。文件保持窗的原始测量坐标，应用场景、石材和相机经 `facets.js` 同步变换。272 至 275 看左侧，276 至 279 看右侧。对照原片保留镜头偏心和倾角，旁注明示各自曝光调整。退出对照返回可达站位。
- 在两侧窗垛和柱子保留的场景内，复查 8 个漫游站位、8 张原片和 4 个夜景。以同机位前景石像投影向内缩 4 像素，比较照片和 Chromium 实际画面，灰度相关系数中位约 0.79，范围约 0.63 到 0.88。两者共用纹理来源，只用于检查曝光、错位和大面积遮挡。不能由此推断形状的实测精度。

已有本节玻璃资料并完成上节标定后执行。另需 trimesh、scikit-image、fast-simplification 和 xatlas。中间网格和所有局部图片在 `milan/testament/figures` 下。打包和贴图烘焙须连续执行，UV 图集受算法版本和线程次序影响。

```sh
work=/tmp/ai-runs/home/europe
module=scripts/europe/ambulatory/testament/figures
for step in calibrate21 marks projector packing light studies
do
  "$work/tools/bin/python" -B "$module/$step.py" "$work/milan" || exit 1
done
node "$module/check.cjs"
MAIN_VIEWS=1 node "$module/review.cjs"
"$work/tools/bin/python" -B "$module/readback.py" "$work/milan"
```
