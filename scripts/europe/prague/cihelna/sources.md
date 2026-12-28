# Cihelná 河岸、旧砖厂与小城兵工厂

本区沿用布拉格工程的米制坐标，Y 轴向上。地图是当前场景俯视图。移植区开关保留这些建筑。相机索引、步行起点和使用范围见[模块文档](../../../../docs/modules/europe-prague.md#旧砖厂与临河公园)。

## 线索与取舍

- [布拉格一区街巷志](https://www.praha1.cz/mestska-cast/o-mestske-casti/ulicnik/)的 Cihelná 条目、[夜间全景](https://virtualni.praha.eu/nocni/hergertova-cihelna)和 [Prague City Tourism](https://prague.eu/en/objevujte/franz-kafka-museum/)用于确定旧砖厂、院子和今天的用途。门牌 102/2 与 548/4 需要分开。地方资料对沿街建筑年代有分歧，未借用 548/4 的年代给整组屋顶定年。
- [IPR Praha 的 3D 网格](https://geoportalpraha.cz/data-a-sluzby/clanky-a-projekty/3D-model/3D-mesh)、[原城模型](https://geoportalpraha.cz/data-a-sluzby/4de7f48f18924557b8eb67bc6f1e4102)和[航空正射](https://geoportalpraha.cz/en/data-and-services/articles-and-projects/ortofoto/ortofoto-barevne)提供地块、地面和屋面。© IPR Praha，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。对 2009 年楼面沿用原顶点索引，遇到 2023 年网格中可辨的坡折和墙脚才局部替换。正射同格 Prah_7-1-23，[落叶期目录](https://www.arcgis.com/home/item.html?id=58f81453af4143b8be33d7dbab9dd387)与[夏季目录](https://www.arcgis.com/home/item.html?id=325519f7f44a4172bb0925e217be2ba7)分开。2026 年 4 月 7–8 日影像，元数据 7 厘米，JGW 网格间距 5 厘米。8 月 12–13 日影像 10 厘米。重采样不会增加实测细节。
- [Mixkit 27452](https://mixkit.co/free-stock-video/castle-lights-in-prague-27452/)按 1024 × 576、30000/1001 帧每秒定位。第 18 帧 21 点重解相机，另留 30 点。依次检查 0.2002、0.6006、1.001、2.002、3.1698、4.6380、5.6390、6.3063 秒。裁去画幅下端遮挡后 8 张图每通道的平均绝对差约 15.55，天空 4.61，城堡 34.83，岸边 12.84，水面 17.35，按 8 位显示值计。分区差异很大。光迹深度是按高度假设反算的，过曝和水面没有固定几何解。
- [临河餐厅](https://bricksprague.com/terrace)和 [CloudPano 游览](https://app.cloudpano.com/tours/E-HgY_drj)的 14–16、21–23 视向用于露台门窗与浅拱，17 和 15 向下看石缝。八张清楚的桌面方块定位第一组餐桌。不同照片日期的伞、摊位、棚架与用餐者分别显示。4 扇开口在两组视向中共享尺度。门窗的 22 处对照中位偏差由 9.12 缩至 4.87 像素，最大 24.4。调参时看过这些点。
- [博物馆](https://kafkamuseum.cz/)、[相册](https://kafkamuseum.cz/en/gallery/)、[咖啡馆](https://cs.cafecihelna.cz/)与 [Minube 院内照片](https://www.minube.net/place/kafka-museum-a7949)。Rosangela Calza 的图 2、11 用同一铺装上的 54 处接点求相对位置，另留 28 处，地面转投中位 0.68、最大 1.72 像素。立面另查两组 9 处，中位 3.25。图 13 再查 16 个同名点中位 1.02。另参考 Ciro 与 Mariana Fachin 的院内照片。喷泉、售票处和门内侧被遮住的部分仅作轮廓估计。
- 进院前后使用同一游览中的两个光心。1376 × 815 画幅，两组全景朝向由重叠区的特征点和铰链、栏杆、门柱决定。146 对特征里留 37 对，核线距离中位 4.77 降到 0.77 像素，九成分位由 8.17 增到 10.40，最大 15.36。保留疑似错配的尾部样本。16 个铰链角中位 13.66 到 5.81，8 根栏杆尖端 8.31 到 3.49。多幅同中心截图只作不同朝向。
- [Malostranská pivnice](https://www.malostranskapivnice.cz/en/Photogallery/)、[餐厅登记](https://www.svejk.cz/cs/najit-restauraci/?praha-cihelna=)、[街对面的黑鹰之家](https://archmap.cz/cs/objekt/590)与[门牌](https://www.openstreetmap.org/node/296522505)核对街名、门头与前后楼。黑鹰之家缺少正面细图的墙保留测网材质。
- [White Swan](https://whiteswan.cz/cs/)的[傍晚街道](https://whiteswan.cz/media/mala-strana-cihelna-street-1600.webp)与[白天入口](https://whiteswan.cz/media/white-swan-entrance-cihelna-1920.webp)按各自原画幅 1600 × 1068 和 1920 × 1280 标定。71 项加权残差中位 0.96，另留 8 个上层窗台，原图平面中位偏差 3.94、最大 7.03 像素。灯头在两图误差 1.50、4.76。车辆外形参照[雪铁龙尺寸](https://www.media.stellantis.com/uk-en/citroen/press/new-citroen-c3-revealed-the-new-citroen-offensive)与[马自达手册](https://www.mazda.com.au/4a83a3/globalassets/settings/mymazda/ownersmanuals/mazda6_gl_8hh2-eo-19d_edition1_apr-2019.pdf#page=590)。车型、色彩和停放姿态含推测。
- [小城兵工厂](https://archmap.cz/cs/objekt/1506)、布拉格一区的[工程期](https://www.praha1.cz/otevreni-parku-cihelna-se-blizi/)与[开放时](https://www.praha1.cz/park-cihelna-se-otevrel-verejnosti/)相册、[TaK 公园项目](https://tak2002.cz/project/park-cihelna/)。冬天的 5754、5755、1974 和 1976 四个机位与竣工后的 [07](https://tak2002.cz/wp-content/uploads/2025/05/cihelna-07.jpg)、[12](https://tak2002.cz/wp-content/uploads/2025/05/cihelna-12.jpg)、[14](https://tak2002.cz/wp-content/uploads/2025/05/cihelna-14.jpg)、[23](https://tak2002.cz/wp-content/uploads/2025/05/cihelna-23.jpg)分开对位。黄昏从草地看出去的高塔按[老城水塔](https://commons.wikimedia.org/wiki/Category:Old_Town_Water_Tower_(Prague))识别。
- MHMP 的公共照明点位核对灯柱 107241–107247。[园林点位库](https://geoportalpraha.cz/data-a-sluzby/802a43db41474d4db5789ef5a47f2985)在这块范围无可用树木点，用航片、三角交会与 2023 网格估算。13 处树冠、分叉和两棵幼树，补入 484 个叶丛样本。风、树龄与季节只能估计。
- 站立、行走和座姿均用 [Digital Reality Lab 的 HSRD-100](https://huggingface.co/datasets/digitalrealitylab/HSRD-100)，按 CC BY 4.0 署名。7 个座姿来自站姿扫描，编号 137、148、178 在 6 块木板中的两块上屈膝，118、127、174、167 在岸边两张长凳上。对粘连的手和大腿分离并重新定位手臂。身份、动作与停留时长均为模拟。

## 模型复核

|位置|测量与检查|主要局限|
|---|---|---|
|旧砖厂屋面|三栋楼 78 个原始高面，按 75 毫米采样。避开边缘 525 毫米后余 279,132 点，绝对高差中位 5.0 厘米，95 分位 21.9 厘米，20 厘米内比例 71.7% 到 94.2%。两面斜瓦 779 条辊线。|同源测网复查，不是独立激光验收。坡面反差线间距约 20–21 厘米，不能据此给出瓦片总数。背坡和梁下有遮挡。|
|院子东西两侧|77694 与 77079 共 14 坡、6776 三角面，JS 复测 60,323 与 26,633 点，在 20 厘米内分别约 93.4% 和 91.7%。|孔洞、烟囱与接墙处有大误差。|
|北侧院落|77227、77454 两处留出的样本分别为 8806 和 661 个。前者高差中位 1.94 厘米，后者 0.6 厘米。|留点仍来自同年测组。|
|小城酒馆|76699 屋面有 31 个原始高面按 17 个细分曲面重做。成品采样 153,351 点，20 厘米内 94.4%。|上方枝叶与烟道遮挡。|
|坡道与石地|露台样区约 1.975 × 1.538 米，61 块多边形。门内院铺石样区约 4.02 × 1.78 米，128 条折线，633 节点，149 块。门外石道 938 块可描轮廓和 310 块插补，间距中位约 118 毫米。|相同拼法在同类路面重复使用。不能把样区计为整段逐石对应。|
|公园|重做地形内留出 2056 点，中位高差由 8.74 降到 0.27 厘米。16 张长凳的 64 只脚逐一落地。三片铺石样区 64、306、194 块可辨轮廓，加 22、76、37 块插补。|直接描过石面的面积分别占 46.2%、37.3%、53.1%。高程精度受正射地物分类影响。|
|水边石阶|弧心约 (−44.732, −276.197)，外缘半径 28.259 米，踏深 35 厘米，16 级高差约 16.08 厘米。冬季 1976 的 16 条阶线中位偏差 1.63 像素。TaK 07 留 12 点复投，中位 1.11、最大 2.14 像素。|以六块木座中心和图中台阶估计尺度。水边 20 处可辨石块按斜坡反投，水平朝向与埋深为估值。|
|夏天步道|12 与 14 两组长凳和路缘对位偏差中位 10.86 和 10.53 像素。|14 和 23 中树位的最大偏差约 204 和 163 像素，不能用台阶精度替代树冠精度。|

## 重建与验证

先在仓库根确定 `repo=$PWD`。使用现有布拉格 Python 环境（含 NumPy、SciPy、Pillow、OpenCV、PyProj 及底层测网读取依赖）。固定日期的工作目录复用 IPR 有限区域的 SQLite 缓存和派生条带。运行时还读取已随工程提供的城市网格和 HSRD 夏季图集。输入包括 `iprBank` 与 `iprPark` 同名的 JSON、PNG，`heightBank.npz`、`heightPark.npz` 以及 `cache.sqlite`。空目录首次运行时在 derive.sh 的输出路径后加 `--fetch`。

```sh
base="$repo/scripts/europe/prague"
cd "$work"
python3 "$base/registration.py"
PYTHON=python3 sh "$base/cihelna/derive.sh" "$work/derived"
```

1. 将产生的 `registration.json` 与 `scripts/europe/prague/registered.json` 比较。光迹反算读取仓库里的版本。更改相机后先复核此文件并重跑 `traces.py`。
2. 将 `derived/prague/cihelna` 和 `derived/people` 与 `web/europe` 下对应目录比较。29 个产物包含网格修正、摄影站、石缝、纹理和七个坐姿。大块原始照片不打入这批文件。屋面与人物的专项复算入口是 `plates.py`、`arsenal.py`、`park_camera.py`、`river_people.py`。
3. 保留上一轮玻璃反射先在工程根用 `node scripts/europe/build.cjs "$work/city.html"` 生成单文件。再用 `node "$base/cihelna/reflections.cjs" "$work/city.html" "$work/glass.webp"` 按 30 个观察点、每点三个方向烘焙。检查 2880 × 3200 的纹理后换入 `web/europe/prague/cihelna/glass.webp`。城市俯视图按[总模块](../../../../docs/modules/europe.md)的流程更新，再构建成品。
4. `tests/europe.cjs` 检查机位、室内外通行、行人、各 2400 段步行、首步高度和河岸片尾。核对飞屋入口时，把两份页面按正式文件名并列摆放。对照册按 `guide.cjs --framed` 对元数据完全匹配的项目复用原有取景，对其余项目读取原始照片。

地形和轮廓数据只含观测、拟合与手工校准。各时期的临时棚架、用餐人群、摊位、汽车及亮灯情况没有同时存在的证据。
