# 米兰大教堂外部、屋顶与侧廊

## 使用与边界

`web/europe/milan/index.js` 导出异步 `createMilan()`，返回 `group`、`height(x,z)`、`update(t,night,camera)` 与 `dispose()`。入口地坪原点，单位米，X 向东，Z 向南，Y 向上。广场地面为 −1，中央青铜门中线约在 x=−0.16，台阶向西至 x=−5.90。城市控制器负责将大教堂整体比广场抬高 1 米、切换内部和导航。模型不联网。构建需用 esbuild 将 WebP 嵌成 data URL。

`height` 以低细节模型上包络约每米三点取样，给空中漫游使用，含主体与主尖塔，省略落水口、戟和避雷针等局部凸起。建筑外接范围含装饰约 x=−5.97…156.08、z=−46.19…47.45，圣母像顶点为 108.50，按三张长焦照估算的避雷针金属尖端为 110.62。屋顶通行区域上方有拱，沿步道应直接使用实测模型通行线，不能用上包络当作脚下高度。

| 步道 | x | 中线 z | y | 本次射线验证的净宽 |
| --- | --- | --- | --- | --- |
| 正脊 | 4.5…81 | 0 | 46.87677（向两边各落 0.026） | 1.50 m |
| 上层南、北侧 | 5…74 | ±17.48 | 30.890 | 0.46 m |
| 下层南侧 | 5…74 | 28.54 | 25.835 | 0.76 m |
| 下层北侧 | 5…74 | −28.957 | 23.957 | 0.76 m |

步行相机沿 X 轴移动，镜头横摆宜控制在 0.12 m 内，眼高 1.82 m 以下。这里的净宽仅指程序在各高度检查了两侧和中线，不能用作实体建筑尺寸或游览安全依据。

`scala.js` 中西屏墙背面的两段转角石梯连接上层步道与阁门。沿 |z|=17.426±0.205，从 x=4.521 向西走 10 级至 x=1.881 和 y=32.682。转角后沿 x=1.244±0.216 从 |z|=16.784 走 25 级至 |z|=10.307 和 y=37.182。顶端平台抵达 |z|=9.979，门楣底 y=39.318。根据 Fortepan 12150、Josef Moser 阶梯组照与 Ed Boitano 俯拍数级，级高与平台尺寸按屋面高差估算。35 级仅指模型中露天的两段，未重建从地面爬升的整条内部路线。

### 从广场进西门

米兰的室外机位 103、104 对应圣安布罗斯门和圣嘉禄门。走近后按 **F**，从相应侧廊的 315、316 号机位入堂。按 **F** 出来时保留入堂前所在位置。另三处门扇保持合拢，步行遇到关门会将人引到就近侧门外。空中和地图仍可直接进教堂。

- 门槛中心线和门名统一使用 [threshold.js](../../web/europe/milan/threshold.js)。两扇门的轴线分别是 Z = −13.819、13.659 米。门槛到 X = 0.822 米的正中各留 1.06 米作虚拟通行带，避开门把和门叶。游戏在外门与内门之间切换场景，入堂落点 X = 3.15 米，距木门约 1.09 米。游览位置和 5.5 毫米门槛高度采用已有网格和通行余量估算。
- [apron.js](../../web/europe/milan/apron.js) 以米兰市 AATT 55349 与 PT_QUO 70489、70557、70619 的实测点约束前平台。由广场经五段踏步和两侧坡道上行，石面、行走和人群共用高程。三点之间的坡度和踏步分配有插值。重算入口在 [apron.py](../../scripts/europe/galleria/apron.py)。
- [vestibule.js](../../web/europe/milan/vestibule.js) 仅在门前近处按视线另渲染一次室内。偏轴相机从同一位置透过内门，向左右走都会改变视差。可见通道石面沿用大理石纹理和近似照度。狭窄设备降低解析度。远处和实拍模式保留较暗的门内衬，透视范围不包含门后完整过厅。两边的行人沿用场景角色。
- 复核入口为 `node scripts/europe/milan/threshold-check.mjs` 和 `node scripts/europe/milan/apron-check.mjs`。共查 6,000 个步行位置、91,000 条透视射线、12,573 次广场接地和 65,394 次角色接地。整包 `tests/europe.cjs` 另查关门提示、按键和点击、穿越后的位置、返回及投影恢复。数学检查只验证模型内部一致性。

## 证据与建模

- [Politecnico di Milano 结构史研究](https://re.public.polimi.it/retrieve/e0c31c0e-510a-4599-e053-1705fe0aef77/Cathedral%20of%20Milan-Structural%20History%20of%20the%20Load-Bearing%20System_11311-739413_Coronelli.pdf) 的平剖面、飞扶壁与交叉塔图和[静力监测文献](https://doi.org/10.23967/sahc.2021.180)用于结构复建。16 braccia 约合 9.60 m，主跨 19.20 m。按柱网自 x=1.60 放样，交叉中心 x=97.60。
- `church.js` 组装主体和复用构件。`west.js` 处理西正面五座门和阶梯。`terraces.js` 负责上下两级飞扶壁、镂空缘饰、屋面石板、栏杆与步道。`carving.js`、`stone.js` 提供花窗、尖拱与截面生成。
- [Veneranda Fabbrica 尖塔目录](https://www.duomomilano.it/en/support/adopt-a-spire/)用于核对编号、相对位置和影像。`spires.js` 有 118 个外围定位点，其余由塔冠八边形层和中央大尖塔构成。照片或方位缺失的点位按平面对称推算。没有为缺项编造圣徒名。`statues.js` 用实体简模表达衣纹、盔甲、持物、壁龛像和泄水兽。`madonnina.js` 根据[米兰理工摄影测量图版](https://www.sitech-3dsurvey.polimi.it/?page_id=2022)与不同角度实拍单独构造 4.16 m 高的金圣母。
- 照片的裁切和投影见 `scripts/europe/milan/photos.py`。西立面从正视照校正，青铜门、后殿花窗、屋面和飞扶壁各有独立素材。屋面四块实拍石板分别校色，按坡向、板缝、板列和压脊构件投影。石材色差、渗水和阴角补偿在 `material.js` 和分顶点遮蔽中计算。完整的摄影者、原始 URL、授权与衍生许可列在 [CREDITS.txt](../../web/europe/milan/CREDITS.txt)，对外分发必须保留。
- 屋面材质取样来自真石板，但石材纹理的重复、板缝、修缮状态和一部分攒尖组合为估算。南北长堂和部分侧门仍有复用。后殿三面彩窗分别来自各自的实拍，邻窗净宽沿用中窗数据。雕像采用多组姿态和属性简模，并未得到逐尊高精扫描。没有复建拍摄当天的围挡、脚手架及广场临时设施。几何按实际米制设计，不能声称逐块、逐像、逐像素 1∶1 测绘。

## 米兰屋顶与西面的联合复核（V73）

以下标高和机位优先于后文各单张研究的旧数值。米兰室外 206–211 对应 DC110、DC54、DC196、Z44、Pe5、Pa8。36 为西面正照，212–221 看构件，222–231 看人物。进入室内的 21 可从中轴看向西窗。用 R 切到原片的取景框后检查，普通漫游保留屏幕宽高比。在飞扶壁下，漫游眼点沿光轴向西约 1 米移至门楣以外，照片机位仍保留原值。两种画面共用同一套立体构件。

### 屋脊石板、花栏与人物

- [Daniel Case 朝西的实拍](https://commons.wikimedia.org/wiki/File:View_west_along_Duomo_roof,_Milan.jpg) DC110 为 3998 × 3308 像素。用 93 段竖线、48 处石缝端点和五组塔柱恢复偏心、畸变和姿态。眼点 (57.0745, 48.6142, 0.0591)，等效像距 5109 像素，主点约 (2039, 2567)。两组缝端点的横、纵残差分别约 (1.40, 1.56) 和 (2.10, 3.64) 像素。照片对照使用去畸变后的有效范围。
- `nave-frame.js` 与 `nave-roof.js` 把正脊中线从 48.33 改为 46.87677 米。中心板以两半向外各落 0.026 米。照片中段 x=28.071…45.9952 有 16 块步道板，两侧各六行，外边距中线依次为 1.96、3.16、4.32、5.47、6.65、7.83 米。坡比 0.215，行间台差 0.054 米。无法逐块识别的远端沿用可见区的错缝与纹理。屋脊的 16 位停留者、九名行走者与三位北廊游客为独立角色，脚底和投影跟随坡度。北廊第三人仅出现在对应的竖幅取景。
- 从 [ZN49](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Nordseite_2.jpg) 与 [ZN48](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Nordseite_1.jpg) 按遮挡和轮廓数出长堂上层每跨六座尖山花。两张照片 23、31 个点的 RMS 从 14.17、11.78 降到 1.15、1.36 像素。留出的 21 点从 15.00 降到 2.67 像素。连续边缘距离中位数由 0.49 增至 0.77 像素。仅长堂两侧改为 16 跨共 96 座、112 根立柱，柱距 1.18623 米。其他翼段缺逐跨依据。模型的松果和双侧卷叶取自 [Z42](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Falconatura_5.jpg) 的相邻三件，不据此认定其所在跨。
- G87–90、111–114 的轴线离中轴 9.244 米，像顶 60.97 米，人物模型约 1.546 米。DC110 六个像顶中心的 RMS 从 553.97 降到 23.22 像素，另四个街面点从 3.33 降到 2.87。G13–16、87–90、94、114 各自按大教堂机构目录塑造。详见 `ridge-pinnacle.js`、`ridge-figures.js`、`flank-figures.js` 与 [图录链接](../../web/europe/milan/CREDITS.txt)。背面、手指、遮挡处不具备逐面资料。

### 北廊的两道飞扶壁

- [DC54 横幅](https://commons.wikimedia.org/wiki/File:View_through_buttresses_on_roof_of_Milan_Duomo.jpg) 与 [DC196 竖幅](https://commons.wikimedia.org/wiki/File:Tourists_looking_at_flying_buttresses_on_roof_of_Milan_Duomo.jpg) 的 8261 个内点用来传递朝向。两眼点间距仅约 46 毫米，深度病态。按 9.6 米的结构跨距建立尺度，另用 23 段竖线和三条石边。依据 [官方登顶说明](https://www.duomomilano.it/cultura-e-arte/le-terrazze/)和 [Coronelli 等图 5](https://re.public.polimi.it/retrieve/e0c31c0e-510a-4599-e053-1705fe0aef77/Cathedral%20of%20Milan-Structural%20History%20of%20the%20Load-Bearing%20System_11311-739413_Coronelli.pdf#page=5) 取上层步道高 30.89 米，假设镜头离步道 1.735 米。比旧步道低 2.536 米。石梯、门楣、像座和相关影片机位随之下移。米制数值均为模型估计。
- `gallery-jamb.js`、`passage.js` 与 `pendant.js` 分开处理阶梯柱脚、两组透雕和双卷叶。近、远两排的中心墙位于 x=49.6、40，垂叶支点在 (49.6, 32.234, −22.244) 与 (40, 32.278, −22.057)。近排三个、次排九个孔心在宽 3840 的 DC54 中 RMS 为 3.26、2.05 像素。DC196 宽 3824，重读次排九孔为 2.90 像素。两片相互依赖，未视为外部测绘验证。继续向西的三道沿用第二道剖面。
- 铭牌上写有 g54，G54 是牌上的编号。近柱按两道斜拱的进深关系定位在 G82 东面，牌心 (50.46, 33.457, −19.222)。下方小牌单独建模。未以目录编号推定铭牌正好装在有该编号的塔上。
- `summit-stones.py`、`passage-stones.py`、`finials.py` 提取 82 块石面、两道拱的侧面和 22 件石饰局部。见 `ridge.webp`、`cove.webp`、`finials.webp`。材质载入时合并至原有图集，用 2048 × 4096 的寻址范围，保留较旧的五个取样区。只把石面映射到实际构件，遮挡处取同一石面或邻拱。许可和衍生内容见署名文件。

### 西屏和两翼

- [Z44 背面近照](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Fassadenfalconatura.jpg) 与 DC110 共用中央九座尖山与十根立柱。山尖中心 y=53.933 米，横距 1.201 米，每格下落 1.119 米。两机位转投七个冠顶 RMS 4.30 像素，拱尖仍有 25.93 像素。重做三级墙顶、铭碑、铁丝网、线缆和三人群像。正后方不可见的凹凸、网线粗细和设备接头为估计。见 `ridge-end.js`、`west-ridge.js` 与 `finials.js`。
- 用 [Sk19](https://commons.wikimedia.org/wiki/File:Milan-duomo-front-facade.jpg)、[Pe5](https://commons.wikimedia.org/wiki/File:Facciata_del_Duomo_(MI)_(part.).JPG)、[Pa8](https://commons.wikimedia.org/wiki/File:Duomo_Di_Milano,_Front_Facade,_Milan,_Italy.jpg) 三个全幅机位联合检查。翼端花饰按下沿 y=36.069+1.292×(k−2.5)，柱距 1.309，主轴 |z|=14.022 米放样。花饰在三照的读点 RMS 分别从 21.11、38.69、15.51 降至 1.69、4.06、1.96 像素。G12、17 像顶从 53.17 降至 51.581 米，塔座 y=31.305 米。G13–16 像顶 61.316 米。
- 首跨 G59、86 保持 x=11.2，取 |z|=18.804、像顶 48.438 米。只用 Sk19、Pe5 估计两塔横向位置与高度。Pa8 参与了相机和翼段标定，在两塔拟合时留出。旧轴顶在 Pa8 的 RMS 为 76.84 像素，只改高度时 20.84 像素，联合改为 7.34 像素。取石像实际网格轮廓则为 8.60 像素。原机位的退步见下方「屋顶旧测点与现版网格」。
- 室内外共用 `west-apertures.js`。西窗净宽 3.211、窗台 y=32.098、尖顶 y=43.092。用 [sg23L 中轴照](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_-_Stained-glass_windows.jpg) 重求室内机位。下窗玻璃由 x=1.667 对到 0.636，室内上方补弧拱与托座，三角楣下移 1.008 米。1920 宽的中轴照与模型星心及窗台误差 (Δx, Δy, Δ窗台) 为 (−1.45, −5.89, 2.28)，mn77 为 (5.13, −7.20, 7.50)。外部 Wrose、Wwheel、Wglass 的两项 RMS 依次为 (3.53, 2.03)、(3.06, 1.68)、(4.72, 2.27) 像素。
- `terrace-light.js` 在实拍附近以天空色块中值估计垂直渐变。模型沿用真实几何阴影。Z44 的 2018-10-04 11:08 与 Pe5 的 2007-09-04 18:47 均假设为 UTC+2，按 45.464°N、9.191°E 计算的太阳高度与方位分别约 (33.05°, 142.27°) 和 (11.34°, 268.76°)。Pa8 的拍摄时间按当地钟表推算日高为 −9.92°，与所见日光不符，按可见漫射光估计。Case 照片时区未核实，按可见明暗估计。天空、阴影和色温均未作辐射定标。将对照 JPEG 按宽 500 像素作面积平均后比较全幅 8 位 RGB 的平均绝对差。仅以调光前的同版画面为基线，DC110 从 27.28 到 24.47，Z44 从 61.23 到 34.94，Pe5 从 36.36 到 27.08，Pa8 从 59.89 到 34.98。DC196 从 43.33 到 40.06，DC54 从 38.00 到 38.04。天空占比、原片曝光与行人均会影响该值。

### 复算

在项目根目录运行。影像不在代码仓库。`$NORTH` 是 ZN 北立面原片目录。下例的 `$SOURCE` 是按脚本要求命名、能通过散列检查的本地原片，`$WEST` 放 front.jpg、glass5.jpg、glass8.jpg，`$PLATES` 为临时校正图目录。需有 NumPy、OpenCV 与 SciPy。重建贴图才运行三个制图脚本。修改几何后重新烘焙并检查，另跑页尾的漫游验收。

```sh
D=scripts/europe/milan
python3 "$D/flank/ridge.py" --source "$NORTH"
python3 "$D/flank/summit.py" --source "$SOURCE" --plates "$PLATES"
python3 "$D/flank/passage.py" --source "$SOURCE" --stereo --plates "$PLATES"
python3 "$D/flank/facade.py" --source "$SOURCE" --plates "$PLATES"
python3 "$D/flank/wings.py" --source "$WEST"
python3 "$D/flank/counterfacade.py"
python3 "$D/flank/summit-stones.py" --source "$SOURCE"
python3 "$D/flank/passage-stones.py" --source "$SOURCE"
python3 "$D/flank/finials.py" --source "$SOURCE"
node "$D/bake.mjs"
node "$D/check.mjs"
node "$D/flank/check.mjs"
python3 "$D/roof-evidence.py"
```

## 西正面与后殿

以下保留历次按局部照片拟合的尺寸和残差，以便复算早期方案。G12、17、59、86 与中轴窗的当前值见上节。旧稿对时刻的说明仅针对当时本地缩图。

- `west.js` 与 `west-detail.js` 将五门、四个半圆下窗、中央题铭和三座上部哥特窗分开定位。中央门宽约 5.00 米、高 10.30 米，四扇侧门约 3.25 × 6.90 米。门窗宽度由正立面标尺与近照估算。两处开门留有门洞，外门槛和内部空间分别绘制。
- `west-needles.js` 只调整西面后第一跨的 G59、G86。保留 x=11.2、z=±19.25 米和原下部塔座。按 [Skarkkai 的正照](https://commons.wikimedia.org/wiki/File:Milan-duomo-front-facade.jpg) 两侧、[Pequod76 的南斜照 Pe5](https://commons.wikimedia.org/wiki/File:Facciata_del_Duomo_(MI)_(part.).JPG) 和西北斜照 Ob6 各一侧，共四点求得像顶标高从 53.24 调至约 51.07 米。若任意平移，两塔会向西偏离支承柱近 3 米，未采用。按正照两排转折的相对高度，像顶下 3.17 至 6.12 米为直棱段。南北立像分别估高 1.62、1.40 米。南像保留伸出的前臂，移除旧通用书本。北像按膝、肩、头的错位收窄。立像面部、背面、不可辨识的手指与石叶仍是近似，照片不足以确认人物身份。Ob6 的原始署名缺失，仅留测点和散列，见 [来源说明](../../web/europe/milan/CREDITS.txt)。
- 在仓库根运行 `python -B scripts/europe/milan/west-needles-fit.py --views "$work/needles.json"`，再运行 `node scripts/europe/milan/west-needles-check.mjs "$work/needles.json"`。前者给出轴心标高拟合及各角度残差，后者检查三级几何、脚底承托及原机位三角面投影。均以 1920 像素宽照片计，六个实际石像顶缘的二维误差 RMS 从 50.56 降到 29.65 像素。未参与拟合的 [Saptarshi Pal 正照 Pa8](https://commons.wikimedia.org/wiki/File:Duomo_Di_Milano,_Front_Facade,_Milan,_Italy.jpg) 两点从 41.87 降到 21.02 像素。Pe5 这一点从 57.11 增至 58.91 像素，仍在照片左下方。不同照片的镜头畸变及标高估计尚不能分离。
- `west-gables-occlusion.mjs` 用同一机位文件对完整模型复查遮挡。Pe5 南、Pa8 北和 Pa8 南三个末端花顶的 31 × 134 像素框内，只比较尖塔与山花两组网格时，尖塔可见像素分别从 1412、715、435 降至 480、159、333。按 `west-gables-fit.py` 原图颜色阈值复核 WebGL 画面，Pa8 的 15 个花顶垂直误差 RMS 从 11.47 降至 6.97 像素，北端仍有塔像重叠。Pe5 末端由原先误读前景像顶的 −20 像素变为山花本身的 +31 像素，含该点的 11 处 RMS 从 28.13 增至 29.03 像素。排除三个原重叠框，Pa8 的 13 点和 Pe5 的 10 点仍分别为 3.14 与 28.82 像素。
- 上述“重叠”指后排塔像进入花顶的取样框。把山花、G12/G17 和 G86/G59 按深度分别投影，原 Pa8 北框的 G86 有 154 个像素在山花后，另 159 个像素只出现在山花外的天空。G12 在该框没有挡住 G86，后排塔也没有挡住花顶。故保留首跨塔位、完整网格和既有取景。
- `west-aisle-fit.py` 用三张来源明确的原片，在门窗、托座之外加入前排塔尖约束。补充机位只用于分析。Pe5 原取景的前排塔尖六点误差 RMS 为 68.93 像素，全幅拟合后为 16.34。未参与本轮机位求解的后排塔轴顶，Pe5 从 60.74 降到 18.95 像素，Pa8 两点从 22.52 降到 9.13。Pe5 原窗框与托座组从 5.00 增到 13.13，Pa8 前景石花的二维投影误差从 11.60 增到 20.98。仅用 Sk19 与 Pe5 重估首跨塔高，原取景与全幅解分别给出 51.45、50.37 米，校准对结果影响超过 1 米。若按全幅解移动塔身，Pa8 留验误差会由 9.13 增至 18.98 像素。
- `west-aisle-towers.js` 修正前排侧塔 G12 与 G17。原模型在 y=32.415 米的石带上直接起山花，照片中间还有三叶拱和立像。按 Sk19 与 Pe5 中同一柱的上下端点分段配准，拱顶约 36.66 米，山花从 37.28 起至 39.87 米。独立量取 Pa8 南北段，拱顶约为 36.63、36.67 米。不同层前突深度按平面和斜照估算，18 个高度在 Pa8 的分层 RMS 约 0.01 至 0.25 米，只检验局部比例。三层像中，前两层四尊各用 Sk19 的轮廓和明暗，第三层两尊只保留能辨认的窄轮廓。未据此推断五官、人物身份或背面装饰。
- 在补充全幅机位同尺寸渲染，固定下龛取样框的灰度相关系数，独立 Pa8 北、南由 0.123、0.029 升至 0.609、0.435。Pe5 下龛从 −0.028 升至 0.517，上两层从 0.226 降到 0.120。Sk19 南下龛仍为 −0.096。光照、遮挡、颜色和机位均影响相关系数。西窗 Wwheel 两侧旧贴图重新编码，北窗下檐的平均亮度仍为 137.9，转角的平均绝对亮度差由 37.90 增至 38.40。
- **G12、G17 上两层复查。** Sk19 与 Pa8 均可见第二层龛肩向广场折出、第三层侧孔下半被斜向石柱挡住，左右小顶向内收。按两张正照的四组截面重建折角、侧孔及小顶，调整第二层两尊像的肩线和衣摆。折角取标高约 41.41 米处石带的两端和突棱，侧孔和小顶取相对 43.544 米窗台中点的偏移。拟合的孔顶与小顶标高约 45.13、46.94 米。进深受遮挡影响较大，按下方实体支承和正反贯通要求取孔顶前伸 0.447 米、小顶前伸 0.151 米。原塔轴、各层石带标高和新旧两套机位均保留。
- `west-aisle-profile.py` 按原片像素复算相对轮廓。Pe5 只对本轮新增截面留验，早先的相机标定和石带分层用过这张照片。Pe5 南塔六个折角点、两侧孔顶、两侧小顶的相对位置 RMS 分别由 11.43、7.74、20.00 降至 1.79、6.57、3.48 像素。相对高度按同侧棱顶或正面窗台归零，不能据此判断整座塔的绝对位置。前一组首跨 G59 的 Pe5 像顶误差仍为 58.91 像素。
- 按 Pa8 的第 540–585 行单独投影塔身，`west-needles-check.mjs` 统计每行两外缘之间透空的像素数，北、南从 519、342 减至 91、20，其中下半部余 11、0。原照四个侧孔框只在两塔靠内的上半部检出 43、7 个亮蓝像素。照片取色会漏掉暗部和遮挡处，不能和几何透空数直接等同。三个精度下每座塔各 24 条直穿射线仍畅通。另按原正照中四列局部亮点估计 26 处石饰起伏，石饰与基体相接、封口和前后边界检查见 `west-aisle-check.mjs`。两塔近景分别增加 2442、2370 个三角面。
- 本次固定上层取样框内的灰度相关系数，Pa8 北、南由 0.014、0.049 升至 0.060、0.242，Sk19 由 0.167、−0.121 降至 −0.043、−0.285，Pe5 由 0.120 降至 0.031，Pe5 下龛仍为 0.517。另按未动的塔尖与下石带在照片里的偏移，对两版渲染作同一线性插值后复查，Sk19 由 0.115、0.078 升至 0.218、0.295，Pe5 仍由 0.157 降至 0.121。此项只诊断取样偏移，未改相机。斜向孔壁和石像的细小明暗仍不吻合。可在 `west-aisle-profile.py` 命令后加 `--plates WIDE --render BEFORE --render AFTER`，原照和同尺寸渲染文件名见来源说明。
- **上层石材明暗。** Sk19、Pa8、Pe5 的 1920 宽缓存没有 EXIF 或 XMP，留存网页也无法确认拍摄时刻。离线合成日景读到的光源方向为 (−0.603, 0.706, 0.371)，方向光强 2.73，半球光强 1.68。阴影图覆盖 248 米、宽 2048 像素，法线偏移 0.129 米，部分托边仅高 0.075–0.101 米。对照两张正照四处上下托边与石牌的局部灰度比，中位数下边 0.730、上边 0.848，旧材质为 1.364、1.270。只在测试中关闭动态阴影仍为 1.367、1.269。改用较暗的托边、龛框和转角石色，向上檐底渐暗，结果为 0.858、0.931。按同侧相邻石面归一，两道折肩实拍 0.781、0.701，旧版 0.912、0.829，现为 0.780、0.699。只调整正面标高 40.318–44.874 米范围内的石材顶点色。几何、照片纹理、光源、遮挡烘焙和相机均不变。石色为外观估计，无法区分全部日照、相机曝光和表面风化因素。
- `west-aisle-light.py` 用既有全幅机位和原取样框复核。8 位灰度平均绝对误差在北、南两塔分别由 Sk19 的 47.10、58.10 降至 45.83、53.28，Pa8 由 37.28、36.38 降至 31.03、31.88。Pe5 未参与调色，下、上托边实拍比值 0.894、1.017，旧版 1.403、1.368，现为 0.884、1.019。但 Pe5 两道折肩偏暗，上层框均值从 150.65 降至 131.71，实拍为 149.35。框内平均绝对误差从 42.75 降至 42.00，相关系数从 0.031 降至 0.022，Pa8 南也从 0.242 降至 0.226。Sk19 北、南由 −0.043、−0.285 变为 0.017、−0.251。另看两张未用于调色的侧拍，Ob6 北、南平均绝对误差从 40.31、40.83 变为 41.39、40.49。Ob7 南从 49.08 降至 45.03，北框落在天空中，不能判断石色。两张侧拍均只在本地检测，未分发图像。
- **G59 位置复核。** 保持支承轴 x=11.2 米，Pe5 像顶按原窗口标定反投到 (y,z)=(52.670,20.768)，按既有全幅标定为 (50.469,18.964) 米。原标定下单独调整高度，最小轴顶误差仍有 51.52 像素。全幅 Pa8 两塔反投半距 19.258 米，接近模型的 19.25 米，两塔中点沿 Z 偏 −0.232 米。仅用 Sk19 与 Ob6 求出的 50.101 米会使全幅 Pa8 双塔轴顶 RMS 从 9.13 增至 21.38 像素。旧误差对局部标定和纵深很敏感，证据不足以单独移动 G59。这里的轴顶与前述网格实际像顶分开计算。
- `west-lights.js` 将八个窗座从正墙和长堂背墙中让出。四个侧下窗的 Z 依次为 −23.255、−13.819、13.659、23.115，净宽 2.46 米，外露下沿 y=12.964，拱顶 18.137。中央题铭下的半圆窗宽 3.43 米。净宽和窗底取自内堂 `inside/west.js`。外面可见的格栅在玻璃前方，四侧窗各三列，中央五列，头部两道同心圆弧和五根放射铁杆。内侧原有三至四列支杆和外侧格栅分开保留，内外构造是否逐一对应尚未确认。
- 北、中、南上窗的净宽约 2.579、3.317、2.521 米。参照 [中央近照 Wrose](https://commons.wikimedia.org/wiki/File:Window_-_Facade_of_the_Duomo_-_Milan_2014.jpg) 的五瓣旋纹、四叶花、八尖星和 [北窗 Wwheel](https://commons.wikimedia.org/wiki/File:Window_-_Facade_of_the_Duomo_-_Milan_2014_%282%29.jpg) 的八臂及尖山，用照片分区和人工轮廓得到 50、48 个透光孔。南窗缺正面近照，保留自身外框、题材和人物，按北窗同构缩放 48 个内孔。三档按相同顺序构造透光孔，远档省略孔壁。日景保留原照中的中央和北窗下段铅条，夜景使用反向透射分区。
- `west-apertures.js` 让室内外共用 146 个花孔和各自对应的玻璃平面。原先内外星心相差约 0.70 米，主因是内堂将窗贴在墙面前。按 [sg23L 中轴实拍](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_-_Stained-glass_windows.jpg) 与 Wrose 的星心、两侧尖山均高、中央尖山和三叶花逐组求竖向剖面交点，推得 x=0.583…0.651 米。原机位横向未对齐，按此剖面回算的 Z 差仍有 0.44…0.54 米。模型中央石花正面、玻璃和背面分别在 x=0.543、0.636、0.672 米，花顶 y≈43.08、星心 y≈41.14。两扇侧窗正面仍在 0.935 米，玻璃取 1.011 米。厚度及倒角依可见轮廓推算，缺施工剖面。
- `inside/west-high.js` 在内墙留出三个窗洞，按 [im64L 仰拍](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_(Basilica_Cattedrale_Metropolitana_di_Santa_Maria_Nascente)_(30783573066).jpg) 布置窗梃、石肋及倒角，透光边缘从室内玻璃图块取色。中央窗台内缘比外缘低约 0.79 米，估计依据是 sg23L 和 [mn77L 广角](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Langhaus_West_1.jpg) 里凸缘遮住的玻璃下沿。北上窗 sg68L 遮挡处改用 [im186L 夜景](https://commons.wikimedia.org/wiki/File:Milano,_Gennaio_2011_(5364879392).jpg) 的 74 × 62 像素局部，左右反转并降低亮度。日景内堂也只保留这张夜景能提供的色块，过曝处无人物细节。
- `west-interior.py` 按原片宽 1920 像素比较明亮星心的连通区域及三列透光下沿，保持原有相机。sg23L 的星心纵向绝对误差由 23.66 降到 0.38 像素，下沿由 70.61 降到 0.50，星心横向仍偏 50.50 像素。mn77L 下沿由 20.50 降到 1.83，星心纵向由 2.15 增至 10.49，横向剩 4.78。视频 349049523 的 1.08 秒只复用了 `westfit.py` 中的旧行号 R=137、U=189。以 640 × 360 画幅估算，新星心及下沿在第 138.85、190.17 行，R 行并非精确星心标注。
- 窗心与尖拱从下面看时，直孔壁会遮挡一部分玻璃。内侧 36 毫米厚的石花按 im64L 可见的倒角向内堂放宽，在窄缝和尖端减小倒角，不改紧贴玻璃的开孔轮廓。`west-transmission.mjs` 从原 21 号机位将西墙不透明面投到玻璃，以 5 毫米网格统计中央窗上部 44 个孔。斜倒角前后，旋花直达玻璃面积占名义净孔的 88.43% 和 96.65%，两翼小孔为 92.22% 和 98.34%，尖山为 75.25% 和 92.00%，梃间为 92.70% 和 97.99%。正对窗面均在 99.9% 以上。未计入下方六个受窗台遮挡的光孔。
- `westScatter` 将相邻的实拍玻璃色作为不透明石花背面和孔壁的局部光照项。与原玻璃共用一张贴图及昼夜亮度，保留石肋遮挡。开孔后、补斜面和透光前的 sg23 机位，旋花亮部占 29.8%，本版 43.9%，原片 43.1%。两翼蓝色小孔的蓝色覆盖由 24.3% 增到 65.4%，原片为 74.2%。三拱同项由 9.6% 增到 38.9%，原片为 44.4%。mn77L 仍明显更亮，旋花亮部占 82.1%，本版 41.0%。取样框按对应纹样选取，显示值归一至 0…1，亮部取任一通道大于 0.60，蓝色按 B 大于 0.49 且 B−R 大于 0.14 计。曝光、膜片透射率及石材实际反照率均未知，不能据这些比例推断现场照度。
- 中央和北侧上窗的四尊立像由 `west-jambs.js` 分开塑形。中央双像从 [Zairon 的西窗近照](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Fassade_Fenster.jpg) 取轮廓和高频衣褶，与 Wrose 左右各 18、15 个同名点配准，折合 960 像素宽的 RMS 为 1.72、2.36 像素。北窗沿用 [Wwheel](https://commons.wikimedia.org/wiki/File:Window_-_Facade_of_the_Duomo_-_Milan_2014_(2).jpg) 同一照片的较大版本。四尊估高 2.181、2.189、2.004、2.053 米，分别保留手势、衣摆与切角石座。中近两档各检查 63 个闭合体的朝向、连接和脚底承托。另按照片布置窗边 82 枚卵形石饰。进深、背面和遮挡处仍依正面推估，未推断身份。
- `west-jambs-fit.py` 在原机位把每尊像分成上中下三块，同一照片六处匹配峰值的位移 RMS 在 Wrose 由 9.80 降至 1.87 像素，Wwheel 由 7.80 降至 1.08 像素。独立复查的 Wglass 上部由 2.42 增至 4.95 像素，两尊像的固定区域相关系数由 0.764、0.678 降至 0.439、0.347。这个视角模型人物仍偏低约 4 至 6 像素，峰值位移也不代表雕像外观相似度。六个窗台托头像依照正面分层塑形。`west-balcony.js` 以 [Wglass 下部](https://commons.wikimedia.org/wiki/File:Windows_-_Facade_of_the_Duomo_-_Milan_2014.jpg) 两尊像的横截面和 14 个细栏位置替换通用姿势和整排等粗柱，人物背面和手臂厚度为估计。中央题铭沿旧照片单独投影，本身带有阳光阴影。
- `west-lights-fit.py` 将三张长焦图按原比例配准。机位用外框、窗台、玻璃两侧和两条窗边的横坐标求解，固定眼高 1.61 米。Wrose、Wwheel、Wglass 各自 5、5、7 个二维定位点的 RMS 依次为 4.16、2.93、3.11 像素。另用 960 像素宽的同机位 WebGL 渲染，固定 53 个局部区域，以归一化互相关的峰值位移复核。调整内外进深前后，Wrose 的 18 处 RMS 从 4.73 降至 2.39 像素，加入立像并重编码后为 2.74 像素。53 处中只有 Wrose 的 (618, 976) 一处重复窗格改取相邻峰值。Wwheel 的 17 处从 2.41 降至 1.77 像素。这两张也是石花取材照。Wglass 下部双像参与取材，上部中央花窗只用外框与窗边定位，未用该图上部花纹制作纹理或描线。其 18 处花窗细节的 RMS 从 2.93 降至 2.37 像素，最大偏差由 4.47 增至 6.32 像素。以上衡量局部图像对齐，不能外推到整个立面或雕刻深度。JPEG 质量和显卡差异也会影响局部峰值。
- [大教堂维护机构的铜门档案](https://artsandculture.google.com/story/the-doors-of-milan-duomo-veneranda-fabbrica-del-duomo-di-milano/pgVB_orJKWWQJg?hl=en)记载中央青铜门由 Ludovico Pogliaghi 于 1906 年完成。[馆藏记录](https://artsandculture.google.com/asset/main-door-of-milan-duomo-0164/ygEykBSIi6dA6Q)提供尺寸依据。将 Terragio67 的 3550 × 5550 正照校正到 2592 × 4076 的 `portal.webp`，保留青铜门上圣母生平场景。`portal-carvings.js` 另以 Dattola、Con-19111 和 Dall’Orto 的斜视及仰视照校正门洞两壁、横楣底部、翼首、狮面和爪、涡卷侧壁与石门槛。
- `bronze.py` 用 Dattola、Lupyan 两个斜视角与正照的视差，在 177 × 363 个顶点上估计起伏。上沿防护网、铭文及遮挡处主要依赖明暗。以 [Con-19111 的斜照](https://commons.wikimedia.org/wiki/File:Hauptportal_des_Doms_zu_Mailand.jpg)中的铜门作留出检查。在 1400 × 2884 参考图上固定同一平面配准，1,070 个中下部门扇匹配点的重投影 RMS 从 5.131 降至 3.461 px，两枚圆饰的 296 个点从 7.045 降至 4.468 px。此照的北侧石壁参与贴图，独立检查范围仅含铜面。假定视距和原片校正误差会影响深度，不能据此认定浮雕厚度实测准确。
- [Skarkkai 广场照](https://commons.wikimedia.org/wiki/File:Milan-duomo-front-facade.jpg)里中门和南北最外侧两门闭合。中央实拍近照能辨认两扇铜门和整条竖缝。本场景保留两座内侧门作为入口。Storyblocks 349049523 现有六帧只看到室内高窗、拱顶等上方结构，无法用于判断门扇开合。用 `node scripts/europe/milan/west-bronze-check.mjs` 检查三档网格的闭门命中、两侧入口净空及南门垛的投影。两条开门中线 Z 为 −13.819、+13.659 米，精细档在 X=0.60、0.90 米处的通行宽度分别约 2.16、1.93 米。跨场景切换另见 `threshold-check.mjs`。
- `material.js` 仅在闭门铜面补偿原正照南侧已带的阴影，用光向、视线和起伏法线计算反光。根据门宽所占视角连续估算广场与门下的明暗适应，按单像素覆盖的实际面积过滤细于浮雕采样间距的坡面。几何、贴图和全局曝光不变。以实拍中对应门宽的 80% 为样区，沿各相机的原投影读取显示亮度中位数 Y′，范围为 0 至 255。广场北、中、南闭门的实拍为 21.1、23.5、26.3，旧模型为 64.9、84.9、60.7，本版为 20.6、23.1、25.6。Terragio67 近照中门为 80.6，模型 75.7→81.2。[Dattola 北侧仰照](https://commons.wikimedia.org/wiki/File:Milano_-_Duomo_di_Milano_-_2024-09-29_20-07-44_004.jpg)为 146.5，模型 75.2→118.2，门面和石垛仍较实拍偏暗，南缘与中心亮度比从 0.513 变为 0.494，略偏离实拍的 0.517。复查 Con 反侧斜照为 69.2，模型 77.9→71.9，同项亮度比从 0.484 变为 0.692，实拍为 0.739。Pal 的 Pa8 全幅为 26.6，模型 84.3→23.6。这两张未取铜面纹理，调整中查看过对照。各图拍摄曝光不同，夜间只有渲染连续性检查，无法据此确定真实照度。
- 复算用 `west-bronze.py --views 机位.json` 和 `node west-bronze-check.mjs --trajectory > 路径.json`，脚本都在 `scripts/europe/milan/`。用 `review.cjs` 开启 `COMPOSITE=1 MILAN_LIGHT=1`，分别传入两份 `VIEWS`，以相同 `MILAN_OUTPUT` 保存。west、portale22、con、dattola 的渲染尺寸依次为 1200×800、852×1332、750×1000、750×930，near 和 dark 系列为 250×350，路径为 480×320。运行 `west-bronze.py --render 输出目录 --walk 输出目录 --trajectory 路径.json`，可重复 `--render` 对比。加 `--wide 全幅.json --plates 原片目录` 时，全幅机位由 `west-aisle-fit.py --views` 生成，另渲染 fullSk19 和 fullPa8，尺寸为 960×640 和 768×1024。Sk19 与 west 同源。独立模型沿坡面、台阶、门前和横向共取 92 个固定视场样点，距门 43 至 39 米每 12.5 厘米取一次，亮度相邻最大变化由 4.65 降至 0.78。单独重渲 transition14 至 transition18，用 `--switch 目录` 复查，960×640 和 1920×1080 两组跨过切档点的变化分别从 4.5 和 4.0 降至 0.5 和 0.9。
- [《创造夏娃》](https://www.duomomilano.it/cultura-e-arte/catalogo-opere/creazione-di-eva-cerano/)位于正门弧形山花下。`jamb.js` 用 [Terragio67 正照](https://commons.wikimedia.org/wiki/File:Portale_-_Duomo_(Milano)_2022.jpg)、[Dall’Orto 仰拍](https://commons.wikimedia.org/wiki/File:4512_-_Milano_-_Duomo_-_Dett._portale_facciata_-_Foto_Giovanni_Dall%27Orto_-_8-Mar-2007.jpg)及 [Zairon 长焦照](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Fassade_Tympanon.jpg)复核台沿。台沿两端向外突出约 22 厘米，下层蛋镖纹在更靠外处折返。`fronton.js` 分开两道卷饰，在其间露出后方檐石，沿仰视射线校正翼首和羽尖。卷角、面颊、背面厚度及檐下反光按照片估计。
- `python -B scripts/europe/milan/pediment.py 真实路径/portalCat17-full.jpg 对照图目录` 读取原图和 1044 像素宽的 `eve7/8/9/13.webp`，按原机位复验。加 `--write` 可重建 `pediment.json` 与 `creation-refit.json`，随后运行同目录的 `bake.mjs`、`check.mjs` 和 `pediment-check.mjs`。后者在三个精度下各检查 36 条实际交线。50,869 个采样中局部修正 6,123 个，旧网格保留。78 至 81 号视角对应的底图编号为 13、8、7、9。前两张参与拟合，73 和 158 个同名点的深度网格回投偏差中位数分别由 1.644 降至 1.533 像素和维持 0.899 像素。后两张仅用边框定机位，43 和 164 个浮雕点分别从 2.156 降至 2.091、0.863 降至 0.851 像素。原尺寸第 7 张的 55 点检查维持 4.844 像素。该指标不衡量遮挡、光照或全幅画质。第 13 张直射光下的翼首仍缺少强烈的明暗对比，局部灰度绝对差增加。
- 十处门垛分两层，加上门上两块，共 22 块叙事浮雕。`facade.py` 按位置投影，`register.py` 将 19 个现代照片裁片和西面全景的各候选位置比较，其中 3、5、6、15 号来自 [Kaufmann 的正照](https://commons.wikimedia.org/wiki/File:Primavera_a_Milano_(6929816000).jpg)。仅 7、12、17 号以 Vallardi 1871 年版图 XVII 的线条补足正照分辨率。实物历经修缮，图版细节与现状可能有出入。
- `west-piers.js` 以同张 Kaufmann 照及 Salamone [北侧](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano,_dettaglio_della_facciata_2.jpg)、[南侧](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano,_dettaglio_della_facciata_5.jpg)仰拍分出 28 个裁片，复核 Vallardi 图 XVIII、XIX 的位置。中央门两边四个墩各有两尊承重像，脚下 5.082 m、承托标高 7.393 m。上方福音使者由北向南依次为约翰、路加、马太、马可，托座分别刻鹰、牛、人和狮。头、肘、交叉腿与托盘按照片中可见的外缘分段起形，遮住的背面和托盘画外部分保留白石。其他门墩仍复用姿势。
- 后殿三扇巨窗以 `inside/ambulatory/opening.json` 中的净开口为共同基准，宽 9.594749 米、窗台 y=5.699661 米，均为模型估计。Corpus Vitrearum 的 23.70 × 11.40 米指中窗外框。南窗 V19《新约》、中窗 V20《启示录》和北窗 V21《旧约》分别有各自的玻璃画，外景翻转 U。V20 由 `visconti.js` 刻出太阳和火焰，长窗横档间距 1.20 米。V19 与 V21 使用 [倾斜窗坐标](../../web/europe/inside/ambulatory/facets.js) 中各自的玻璃面，位于 x=144.475、z=±14.264 米，旋角 0.7757 弧度。`milan/inclined.js` 与室内的 `gospel`、`testament` 复用石肋路径，底部十二联，分行间距 1.168 米。槽口、凸起深度与断面仍有估计。
- [四座扶壁](../../web/europe/milan/apsePiers.js) 按米兰市 DBT 2020 的 UN_VOL_58553 轮廓定位。程序保留原上层飞扶壁连接，另以 14 个底层和 10 个高层的单独轮廓建立石像。近照能辨识的五尊拆为衣褶、手臂、道具等部件。六段石墙分别取样，`apse.js` 的每一跨石栏按开口及盲拱分层。背面造型、石兽细节和局部接缝缺少环拍约束。
- 从 `?go=milan&view=92` 到 `view=96` 比较 Zairon 的[南窗](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_2.jpg)、[北窗](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Chorfenster_5.jpg)与上半部。图册使用实际相机，漫游另设视点。按图宽 1,280 像素，南窗 26 个定位点偏差中位数为 1.073 像素，北窗 22 点为 1.108 像素。两张局部图另留 249 和 171 对匹配点检查同一窗面的转投影。这些匹配只约束图像方向和比例。南窗近景被合成街区屋顶多遮了一段，北窗树后部分用另一幅照片补足，电线、灯具遮挡的石面按邻近同类区域估计。
- 南祭衣室入口保留 2007 年原照对照和 2026 年 3 月 15 日修复后实拍。结构测量见 `scripts/europe/ambulatory/vestryMatch.py` 和 `vestryRestored.py`，转角复核见 `vestrySweep.py`，贴图和浮雕表面见 `vestrySurface.py`、`relief.py`。门面采样照片也参与定位，未测到的头像侧面、花叶背面和祭台后方仍需实拍复核。

## 金圣母和上部塔冠

- `madonnina.js` 以 4.16 米像高和米兰理工图版为尺度。`gilt.js` 独立生成云座外缘双圈、旗索、带弧刃和立锋的戟、避雷针及灯头。按 [Futuro Luce 的安装记录](https://www.futuroluce.it/eng/News/Madonnina-new-light-to-Milan-s-landmark.html)，21 个直径 7 厘米的投光灯分布在环架、戟的伸臂和背部撑臂。灯具朝向、光束角和亮度以照片估计。
- 用 Ibex73 的三张长焦照 [第 3 幅](https://commons.wikimedia.org/wiki/File:La_Madonnina_(Milano),_2022_(3).jpg)、[第 1 幅](https://commons.wikimedia.org/wiki/File:La_Madonnina_(Milano),_2022_(1).jpg)、[第 10 幅](https://commons.wikimedia.org/wiki/File:La_Madonnina_(Milano),_2022_(10).jpg)拟合环形投影、戟、星冠和灯位。按 EXIF 焦距估计角度，两个视角额外约束前景尖塔的遮挡。`calibrate-lamps.py` 将当前灯头重投影至三张长边 1200、1000、1000 像素的校准图。可见 19 个灯头共 49 处观测点，拟合内 RMS 3.471 px，最大约 16.48 px，其余两个背面位置用相邻间距推算。第三视角右上另有一处前景尖塔伸入画面，真实摄影站点、镜头裁切和塔体纵深仍有误差。
- `upper-spire.js` 以 [Terragio67 拍摄的细部](https://commons.wikimedia.org/wiki/File:Milano_-_Duomo_di_Milano_-_Madonnina_-_2026-09-30_21-42-08_001.jpg)为参照，在上部八角平台分别留出 8 个高孔和 24 个四叶孔。翼像以西侧可见的五种姿态为据，另外三处沿用相近姿态。锥体八道石棱刻有成对的凸饰、卷叶和抱箍。绞索背面、檐下暗部和翼像持物的细节仍待补证。
- `material.js` 白天按太阳方向和视线计算金属高光，黄昏背面参考 [Galeotti 2018 年的照片](https://commons.wikimedia.org/wiki/File:Madonnina_at_Twilight_-_Milan,_Italy_-_December_22,_2018.jpg)。夜间仅对金箔表面逐一计算 21 个无需附加阴影贴图的光束。外部石面参考 [ERCO 与设计师 Pietro Palladino 的访谈](https://www.erco.com/en/projects/culture/milan-cathedral-interview-with-pietro-palladino-7106/)改为偏暖的白光。实物采用 4000 K、三层布灯和约 650 盏外部投光灯，本地模型以分区亮度近似，未逐灯实测或模拟全楼照度。

## 南北横厅

- `transept.js` 以 Vallardi 1871 年版纵横剖面、米兰理工柱网、Zairon 的内外照片及北侧百货露台拍照定开口。南北高窗中心均为 x=97.60、z=±39.958，宽 9.32 米，底边 y=29.456，顶点 y=40.016。九联窗每三联成组。由内堂实拍校正图拟合双圆心尖拱，北窗矢高在 7.391 至 7.820 米间，南窗在 7.413 至 7.636 米间，模型统一取 7.48 米。礼拜堂压顶 y=25.18，屋脊最高约 26.84 米。模型中内外高窗都露出完整窗台。
- 每侧礼拜堂的三座窄窗宽 2.91 米，底边 y=5.46，拱顶 y=21.62，矢高 2.02 米。外侧反转内堂 `wingGlass.webp` 的 U 坐标，并按观察方向对换左右窗。中窗受祭坛遮挡，仅有 y=12.84 以上的实拍，缺失处保留暗玻璃。压顶位置和立面尺寸是照片与剖面配准估计。
- G29–G32 在南侧现状为低矮石饰收头，118 个外围定位点中有四处据此省去高尖塔。北侧 G45–G48 的四尊天使分别参照大教堂基金会目录中的花束、翅膀、花环与捧花形象。南侧托腮巨像参考[图录第 9 页](https://www.assolombarda.it/servizi/assolombarda-e-confindustria/documenti/adotta-una-statua-del-duomo-di-milano#page=9) G.25 号原雕 1.90 × 0.67 × 0.69 米与现状照片，原雕约作于 1722 年，1983 年换下。雕像背面、衣纹与姿势仍有简化。

## 廊道与近景

- [Daniel Case 的屋顶廊道照片](https://commons.wikimedia.org/wiki/File:View_through_buttresses_on_roof_of_Milan_Duomo.jpg)记录了 2016 年的 G54 铭牌、塔柱石纹、飞扶壁积垢与石栏浮雕。用 `scripts/europe/milan/detail.py` 提取 3840 像素宽的公开缩图，在纹理边界留出 16 像素环绕区，避免远景过滤把暗缝带入相邻纹理。`weather.webp` 和 `rail-relief.json` 均按 CC BY-SA 3.0 分发。浮雕起伏来自明暗估计。铭牌的新定位见前文。
- `foliage.js` 生成卷叶的叶脉、折边和背面。飞扶壁圆窗留出四叶形通孔，按视频将叶瓣保持竖直。高处站像的下摆、肩扣、甲片、披巾、靴、手指、头盔和羽翼由 `sculpture.js` 生成。十余组衣饰姿势在不同位置复用，远处按主体轮廓简化。雕像表面混合三向石纹，砌体水平缝不会穿过人物。
- `roofline.js` 每 9.6 米一跨布置两扇高窗、盲拱与铁拉杆。最西一跨高窗为四联，此后为三联。坡屋面单块石板约 0.80 × 1.66 米，按坡向压缝，南侧第二跨加入实拍中可见的浅色修补区。北侧回廊石楣按 DimiTalen CC0 照片校正，`lintel-relief.json` 和 `weather.webp` 共用同一局部投影，在不同跨重复。
- 上层长堂南北各有八道 `upperGallery`，中线 x=11.2+9.6j，穿廊位于 z=±17.48。按 [Moser 的阁道照片 b](https://commons.wikimedia.org/wiki/File:Mail%C3%A4nder_Dom_Dachaufgang_b.jpg) 和 [d](https://commons.wikimedia.org/wiki/File:Mail%C3%A4nder_Dom_Dachaufgang_d.jpg) 校对穿孔门楣、坡边连续四叶孔、卷叶、斜墙雨痕与披风褶皱。`canopy.js` 和 `sculpture.js` 分开塑造龛托、龛盖和两面站像，台座顶 y=34.576。站像高约 1.34 米，依据相邻门户比例估算。铠甲和披风各取一个观察样本复用，无法由现有照片证实各跨人物和编号。
- 下层按前述 Coronelli 等人的图 6c 放样。短平肩、约 2.94 米高的外侧穿孔、厚墩与约 4.02 米高的内侧孔依次排列。`lower-gallery.js` 在长堂两侧各设七道，中线 x=11.2+9.6j，南侧走道 z=28.54、y=25.835，北侧按 `north-frame.js` 独立转换，实值见首表。两侧共 28 尊人物，估高约 1.29 米。转换前北侧第七跨西、东两道墙旁的台面分别在 y=29.681、29.789，其他台面在 29.654 米。铠甲与长袍取自 [Zairon 的北栏照片 2](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Falconatura_2.jpg)，短披巾取自 [Moser 的阁道照片 c](https://commons.wikimedia.org/wiki/File:Mail%C3%A4nder_Dom_Dachaufgang_c.jpg)。只投影可辨的衣褶。侧背、脸、手与其余各跨造型由这三例估算。普通垂叶使用阁道照片 d 的局部纹理。28 盏小灯中北侧四盏另按照片复核，其余位置和外壳为估计。
- `calibrate-terrace-rake.py` 在南坡照片的左右斜栏各检测到 21 个四叶孔。重建压顶和校准相机后，南侧栏座与叶尖另取的 12 个点 RMS 从 26.80 降至 4.67 像素。右、左两栏孔心仍偏 7.17、11.47 像素，远处皇宫六点由 21.51 增至 26.06 像素。南侧图宽为 960 像素。
- 北侧第七跨另用 [Dachaufgang c](https://commons.wikimedia.org/wiki/File:Mail%C3%A4nder_Dom_Dachaufgang_c.jpg)。`calibrate-north-rake.py` 对照原片 65 段边线，分别处理不同进深的棱线。用平栏四孔和右侧交替四个斜孔共同拟合相机与扶壁，测试 18–21 孔。另四个右孔在四种假设下的 RMS 依次为 7.03、2.37、4.93、9.51 像素，左侧可读两点的结果也以 19 孔最小。参与选型的点不能再算独立检验。未拍到的整段孔数仍是推算。以下 FMc 结果按宽 1440 像素计算。
- 新相机参数在 `north-fit.json`，`calibrate-screens.py` 写回 `lowerGallery.json`。两墙共用 `north-bay.json` 中的折点、坡度与斜栏孔距。右侧八个斜孔中心的 RMS 从 61.30 降至 2.39，左侧两点从 42.46 降至 1.99。左右平栏各四点从 26.41、16.51 降至 1.38、4.31。45 个实际棱边标记从 8.81 降至 6.11。此前简化为单层轴线的 39 点反而从 6.21 增至 10.92。背景四点从 44.90 降至 43.22，最大 59.74，仍有明显偏差。
- `north-soffit.js` 根据第七跨东侧拱底的两道实际弧线做出不同深度的曲面和垂叶。`terrace-arch-check.mjs` 按 37、32 个边缘标记计算，近景残差分别为 0.40、1.97 像素，中景 0.62、2.24。第七跨东西两侧共四盏灯按箱体四角确定朝向，增加反光碗、背鳍、支架和电缆。四盏角点的 RMS 依次为 2.21、2.94、1.86、1.17 像素，图宽 4128。镜面光学和暗处接线仍为估计。东西两墙、两档细节的 460 条花孔检查射线均穿透。
- G52 [Santo della Borea](https://www.duomomilano.it/spire/santo-della-borea/) 和 G53 [St Cyprien de Genouillac](https://www.duomomilano.it/en/spire/st-cyprien-de-genouillac/) 的姿态根据大教堂目录分别塑形。前者向西转头，右手做手势，后者右手按胸、左手提衣。`spires.js`、`north-pinnacles.js` 按两根塔身在照片中的位置估算轴点 (68.976, −29.215)、(59.376, −29.215)，当时保留塔顶 y=45.10 米，下文按北广场照片修正。手指、背面、塔身进深与精确高度缺少实测。
- `sky.js`、`city.js` 仅在 FMc 及北廊观察点附近切换到 2018-03-26 13:24:07 UTC 的日照。采用 Moser 的 GPS 时间与当地坐标，计入米兰测绘网格北方向和教堂旋角，太阳方位角 218.94°、高度角 40.00°。局部入射方向指向太阳 (−0.47683, 0.64285, 0.59948)。按压低曝光的照片近似反射光，未测量天空亮度。局部阴影范围为 36 米，沿走廊平视改为 88 米，避免远端地面脱离阴影。夜景是模拟。`journeys.js` 在 104–125 号位置加入 22 个观察点，104–106 可沿北廊步行，原实拍编号 59、60 不变。
- `terrace-arch-check.mjs` 直接取实体拱券两层线脚的共同棱边，比对原机位。南侧右图 27 点到投影弧线的 RMS 由 12.04 降至 4.94 像素，左图同一照片未参与调整的 25 点由 14.83 降至 8.00 像素。北侧 FMc 的 11 点在旧相机下曾由 25.15 降至 21.79，在当前相机下重投最初曲线与新曲线，分别为 24.14 和 1.79 像素。正前方平栏按九块石压顶、八处接缝核对，这些接缝参与放样。增补双排花柱后复查结果相同。
- 上述拱圈数据对应精细档。按 `flight` 固定眼位及焦距折算，南侧这两道下层飞扶壁到相机的包围球距离为 13.65、13.53 米，实际使用中档。旧中档只有一条暗色内弧，缺少上段两道线脚的共同棱边。现用 `terraces.js` 和 `lower-gallery.js` 保留拱外轮廓、三叶尖、拱脚和滴水槽，贴近拱券的 25 个四叶孔用带锐边的三角截面表示厚度。中档两道线脚的交线按同样 27、25、11 个点复算，RMS 分别为 5.02、8.09、1.68 像素。原中档缺少同名交线，无法计算对应旧值。普通中档每道 7,212 面，北侧两道为 7,172 和 6,940 面。全量重烘的遮蔽缓存共 323 组、1,051,410 字节。
- `terrace-switch.mjs` 按实拍跨的视线和相邻两跨的平移视线，分别在两侧飞扶壁的切档处前后各移 0.5 毫米。每次读取 960×752 图中按拱券包络投影的区域，逐像素算三个通道的绝对差并取平均。六处等权均值从 8.44 降到 4.35 级，变化超过 20 级的像素占比从 14.13% 降至 5.22%。这是模型切换连续性检查，包含投影和前方遮挡物。相邻两跨没有独立实拍。南侧两排斜栏的轮廓、亮度和相邻尖塔的遮挡与实拍仍有出入。
- [Zairon 的 Strebewek 10](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_10.jpg) 俯拍中，南坡同一跨两侧的斜栏各有前后两排花柱。`lower-gallery.js` 保留已校准的一侧、拱下轮廓和四叶孔轴线，朝两边各增一排，连同石床和外端细横杆。每排四个平肩孔、21 个斜孔、26 朵花头。后排被遮住的孔位沿前排延续。横杆粗细、石床内部和背面为估计。`raking-crown.js` 分开塑造卷边、椭圆花苞、松果、束叶与正面花瓣，卷叶在相邻两柱间向上翻。花头距顶缘取 0.685 米，普通单排取 0.605 米。未辨认各个花头的准确图案，遮挡处沿用可见样式。其他跨未据此增排。
- `calibrate-terrace-crown.py` 直接读取 `terrace-crown-check.mjs` 从网格测得的柱轴和花头包络。按原 `flight` 相机和原图 3840 像素宽度，右、左各 20 对花头的横向间距折算为 1.087、0.900 米，共取 0.99 米。按照片上缘线推算的两边柱高分别为 0.689、0.767 米。以旧单排的前后间距为零，两侧花头间投影向量的 RMS 分别从 176.63、149.40 降到 16.56、17.67 像素。近排花心绝对位置的 RMS 从 55.39、61.92 降到 45.68、51.26 像素，新增后排为 46.61、60.27 像素。发布画面宽 960 像素，近排仍约有 11.42、12.82 像素偏差。
- [Strebewek 04 的斜视照片](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_04.jpg) 用于辨识花式，未参与上述排距取值。以 1920 像素宽重读相邻两道斜栏的 17 和 11 个孔心，用 214 条近垂线约束相机方向。孔心拟合最好的假设下，28 点 RMS 为 4.29 像素。保留 16 对花心检查，前后间距向量的 RMS 由 42.31 降至 6.83 像素，近排绝对位置由 23.14 降至 17.21 像素。上端遮挡使得起始孔编号不确定，按 16 至 20 五种编号复算，向量误差在 6.80 至 15.39 像素之间。另以 `hold17-40`、`hold20-40` 在 x=40 处对相同构造做 WebGL 局部复查。无法确定原片所摄的具体跨号，因此未设为全景对照点，远景无法配准。上述误差只衡量构件投影，不代表雕饰表面逐点一致。
- `falconatura.js` 下层每跨六座尖山花、七根尖柱。上层参照 Zairon 的 Falconatura 5、6，长堂 16 跨按上文每跨六座棕叶冠山花与七根尖柱，其余 12 跨保留八座与九根的原假设。`screen-relief.js` 以照片轮廓和亮度估计五组花饰的起伏，深度未实测。`attic.py` 调用 `screen_assets.py`，生成同源的 `attic.webp` 与 `terrace-relief.json`。
- `calibrate-screens.py` 在旧局部坐标里固定尖柱间距 1.274 米，五道横向标高相对走道为 1.168、1.96、3.953、4.601、5.377 米。Zairon 的照片 2、3 和 Moser 的照片 c 在长边 960 像素下分别标 38、32、39 点，最初拟合的均方根残差 3.77、3.93、4.14 像素。第三个值保留作基线，当前 FMc 使用前述联合拟合。利用拱廊东角 (52.83, −66.90) 与百货西角 (63.57, −66.55) 估计 FZ2、FMc 在北侧自西第五和第七跨，中心 x=44.8、64。限制相机距离以避开上层压顶。六个远景点的偏差为 1.9–46.3 像素。这些点参与了拟合，无法独立验证比例或跨号。照片 3 位置未定，未输出其机位。
- 北侧近景使用上面的 FZ2、FMc 两个固定机位。下层山花改为折面石框，细石圈厚约 61 毫米，中心面朝廊内偏 58 毫米，依照片估算。卷叶有两层翻边，八角柱领有盾形浅雕，低栏上的成对卷须绕入叶脊。上层保留原截面。每跨六座山花只在有实拍的两跨分左右调色，取三个高度的局部灰度中位数，压低曝光和投影造成的明暗差异。长袍像有八角龛托，盔甲像下方保留透空尖拱，短披巾像上方是垂叶。背面、石雕深度及其余跨仍有复用和推估。
- `rail-check.py` 用 FZ2 原图 4537×3211、FMc 原图 4128×3096 的标记，三倍精度投影三角面，计算标记到镂空边缘的最近距离。两机位都固定后，在当前投影中比较原共用截面与下层截面。中间四孔 88 点参与修形，合计 RMS 由 9.63 降至 6.28 像素。相邻四孔另 88 点由 14.38 降至 12.92 像素。FZ2 西侧相邻孔由 12.42 增至 12.84，单点最大偏差由 24.59 降至 23.14。FMc 两个相邻孔分别由 15.26、15.21 降至 9.08、15.09。
- `sculpture.js` 和 `statues.js` 各保留一档下廊人物。对三尊像各取 16 行共 32 个左右轮廓点比较横向偏差。FZ2 长袍、武士近景 RMS 分别从 22.34、35.41 降至 6.81、7.00 原图像素。FMc 短披巾像由旧相机与旧台座的 74.71，经新相机和支座的 10.02 降到 4.63。中档三尊分别为 6.76、7.63、4.98，远近两档之间为 5.29、5.04、3.01。轮廓点参与了修形，不能由此验证石像真身尺寸、脸或背面。其余位置沿用这三种姿态。
- `north-roof.js` 仅在北侧第七跨 x=59.2…68.8 替换走道暗带和两排不等宽板缝。中央分界 z 为 −28.707、−27.625、−26.565 米，前两道随 x 略微倾斜，压边高度 6 毫米沿用南侧估计。`north-slabs.py` 校验原片摘要，按每道接缝两端分块矫正，第二排从西至东的可见比例为 99%、90%、81%、72%、63%、55%、47%、39%、33%、26%、19%、11%。末端边界为外推。生成 `north-stones.webp`、`north-reveals.webp`，在 `terrace-marble.js` 拼入既有图集。照片遮挡处借用邻近石材，未把人物和灯架烘入纹理。
- [Zairon 的南坡实拍](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_10.jpg) 对应 `roof.json` 的 P176terrace。根据皇宫屋脊选取最接近的第四跨 x=30.4…40，跨号仍有不确定性。只在该跨的 z=28.902、27.928、26.868、25.808、24.748 五条分界间替换通用板缝。外两道在水平步道，内三道在坡面，避免旧压缝盖过相片中的板面。`attic.py` 按照片逐块矫正四排共 46 块石板，30 块有完整可见面，15 块从可见区域补足，1 块借用邻板。其余屋面保留复用石样。详见 [外部纹理署名](../../web/europe/milan/CREDITS.txt)。
- 校准斜栏后，旧地面分界与新相机不再一致。`calibrate-terrace-floor.py` 固定相机、屋坡、步道和墙轴，按各板远侧接缝求宽。另选 20 个未用于确定板宽的近角，RMS 从 17.33 降至 1.29 像素，最大值从 26.28 降至 2.26 像素。原第一排 11 处缝的 RMS 从 12.73 降至 0.91 像素。最后一排被平栏挡住，隐藏边界按前一排间隔外推。
- `index.js` 按相机可见范围和中殿实心体积判断每个构件的遮挡。主视角使用实例矩阵前段。反射与地图读取整个可见模型，阴影附加中等细节的镂空屏与石栏。辅助相机绘制结束恢复主视角实例数。修改 Three.js 版本时用 `CHECK_CULL=1` 检查回调次序。

### 从圣拉斐尔街校核大教堂北坡

`web/europe/milan/spires.js` 给出每座尖塔轴线、起座、顶端、朝向和人物编号。`statues.js` 选择姿态，`central-saints.js` 配合 `sculpture.js` 的手、足与头部生成北面相邻的三尊石像。按大教堂管理处的[第 108 号](https://www.duomomilano.it/spire/santo/)、[第 109 号](https://www.duomomilano.it/spire/s-dorimedonte/)和[第 110 号](https://www.duomomilano.it/spire/giovane-santo/)核对右手抬高、双手在腰间拢物、双臂交叠三种轮廓。已丢失的物件不补画。模型保留石雕的大褶皱和朝向，面部、手指与背面没有扫描精度。造型资料不打进离线包。近看入口为米兰机位 158–160。

`scripts/europe/galleria/raffaele/check.py` 从大教堂北侧 33、34 号窗、壁柱和檐口等 18 个点求两张街景相机，横幅另用街角五点。投影时把门槛标高换成广场标高（加 1 米）。尖塔顶端不参与相机求解。用其中十个像点反算三列顶高，保持平面位置不变。G108–110 为 62.20 米，G91–93 为 62.43 米，G80–82 为 48.89 米。G92 和 G81 被挡，随同一排的相邻两座插值。下面是调高前后的拟合误差，按各图原始尺寸计算。

|街景|角点中位 / 最大残差 px|尖顶数|平面均方根误差 px|竖向平均绝对误差 px|
|---|---:|---:|---:|---:|
|[SV 横幅 3648 × 2736](https://commons.wikimedia.org/wiki/File:Milan_,_Italy_-_panoramio_(6).jpg)|5.79 / 27.55|6|63.40 → 5.88|61.88 → 4.30|
|[SV2 竖幅 363 × 810](https://commons.wikimedia.org/wiki/File:Milano_-_via_San_Raffaele_verso_il_Duomo.jpg)|3.33 / 13.03|4|33.78 → 3.33|31.76 → 2.28|

这两张照片同时用于估高，不能用上述误差证明绝对尺寸。第一张的 G54 单独记录，原顶端比候选点高 82.5 像素。第二张缺少同一像点，当时保留原高。下文用两张北广场照片另行复核。变更石像或顶高后必须重算 `occlusion.json` 并运行 `node scripts/europe/milan/check.mjs`。街区、地坪与机位见[广场沿街建筑](./europe-galleria.md)。

### 从北广场重新定出屋顶石廊的位置

先前单凭屋顶照片能定出石缝、券底和压顶的相对位置，但无法同时看清街面的窗和柱脚。相机和石廊一起偏高时，从廊里看仍会吻合。现用 [Zairon 正面](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Nordseite_2.jpg)、[西北斜视](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Nordseite_1.jpg) 和 [Yair Haklai 街景](https://commons.wikimedia.org/wiki/File:Duomo_(Milan)_-_North_flank_-Details.jpg) 将上下两套观察合在一起。构造和轴线参照 [Coronelli 等的剖面图 5、6](https://re.public.polimi.it/retrieve/e0c31c0e-510a-4599-e053-1705fe0aef77/Cathedral%20of%20Milan-Structural%20History%20of%20the%20Load-Bearing%20System_11311-739413_Coronelli.pdf#page=5) 和 [Saisi 等的平面与剖面](https://re.public.polimi.it/bitstream/11311/1206814/1/Scipedia_10.23967_sahc.2021.180.pdf#page=4)。数值为像片估计，不能代替测绘高程。

`scripts/europe/milan/flank/survey.py` 从墙面控制点和直线求相机，不使用塔顶。下表为 `deck.py` 另取栏杆、尖拱及顶花等标记所得的重投影均方根误差。正面和斜视用于拟合，最后一张只检查第七跨。误差按1134 × 842、1136 × 763 和 612 × 816 的工作图分别计算。

|视角|标记|原位置 px|现位置 px|
|---|---:|---:|---:|
|ZN49|24|35.67|1.75|
|ZN48|26|29.95|1.19|
|ZN20|24|29.59|4.17|

- `north-datum.json` 与 `north-frame.js` 只作用于北面下层。绕每跨中心缩放 0.88485，保持 9.6 米轴距。栏距为 1.1273 米，走道 y=23.957，外沿 z=−30.064，斜板低端 y=23.5367。中殿地坪 y=0，广场 y=−1。原 `north-fit.json`、`north-bay.json`、`lowerGallery.json` 保留局部坐标。FMc、FZ2 机位和板缝共用变换，贴图及旧栏杆量测反变换回该跨。改世界位置时要同步改遮挡体、游人落脚面和观察点。
- [北坡 06](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_06.jpg) 和 [北坡 07](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_07.jpg) 可见两排透雕。`lower-gallery.js` 分开两道压顶，在中间加宽承托石。第七跨保留照片可见侧券底与灯座曲线，背侧退进。`pier-hoods.js` 留正面、切角和回折五面开口及细铁杆。跨距与近照间差额在未拍到的一端延续四个斜孔，第七跨每排按 23 孔，其他按 25 孔。被挡的孔数、背侧石阶和横杆尺寸仍需实拍。两档共检查 540 条花孔穿透射线。
- `crowns.py`、`aisle-crowns.js` 和 `spires.js` 分列处理塔身。G54–58 轴线往东 0.056 米，z=−30.815，含像顶高 41.647 米。按轴顶投影，ZN49 五点 RMS 从 51.22 降至 2.27 像素，ZN48 四点从 42.32 降至 2.90。留出的 SV 横幅 G54 竖向误差从 −82.50 改为 +7.64 像素。G52、53 暂按 42.84 米，横向仍差 14.08、7.46 像素。G83–85 及 G111–113 分别按 48.06、60.97 米。后者 |z|=9.244 米。高层石栏与远塔轮廓还需单独复核。
- `flank-figures.js` 按[大教堂管理机构图录](../../web/europe/milan/CREDITS.txt)中 G54–58、79–85、91–93、107、111–113 重做 19 组塔顶人物。如 [G54](https://www.duomomilano.it/spire/santo-con-corona-dalloro-2/) 的书卷和月桂冠、[G81](https://www.duomomilano.it/spire/s-bartolomea-capitanio/) 俯身读书的师生。俯头以颈根为轴，`stone.js` 用完整变换矩阵处理倾斜。脸、背面、手指和衣褶仍有简化，图录照片只供造型参考。G54 铭牌复用 [Daniel Case 的屋顶照](https://commons.wikimedia.org/wiki/File:View_through_buttresses_on_roof_of_Milan_Duomo.jpg) 中的原字，以铭牌相邻石缝和拱肩估计 G82 东面安装中心距走道 2.567 米。米兰机位 21、185 和 25 的近景分别检查铭牌和拱底双卷叶。
- `lateral.js` 与 `inside/aisles/north-lights.js` 共用窗格分档，按每扇窗分别绘制上部花格、铁件和铅条。V33–37 立面窗格节距依次取 0.811、0.817、0.813、0.822、0.829 米。V38、39 保留室内照片的分档，窗外有遮挡处按可见区延续。花窗题材和跨格关系参照[彩窗工坊记录](https://artsandculture.google.com/story/BwWx9-EscppjLA)。透光、修补区和暗部未全面核实。
- `flank/atlas.py` 按透视取 138 块局部石面。51 个窗侧小像各记录九道左右轮廓，另有 100 处依亮度估计的起伏。V38 西下两尊和 V39 西下三尊只有概形。材质运行时将青铜侧门放进图集左上角保留区。纹理坐标从左下角起算。同步更新 `flank.webp`、`flank.json` 和 `flank-depth.json`，不可把保留区裁掉。
- `flank/bearer.py`、`flank-atlantes.js` 用四幅西北角近照联合估计石雕和相邻浮雕的转角。AT16、AT8、AT13、AT174 的拟合点误差中位数分别为 4.68、5.29、7.87、3.94 像素。另用 ZN48 原图核对，肩部仍差约 25 像素。凹入墙内的衣边、手与脚、相邻小像进深为估计。

从仓库根复查需要 Node、Python、NumPy、SciPy 和 OpenCV。原片按 `cameras.json`、`bearer-cameras.json`、`atlas.py` 的来源与散列准备，临时目录 `$src` 内放 1、20、48、49、174、AT8、AT13、AT16、AT174 的同名 jpg。生成图集时先写入临时目录，核对后再同步正式文件。

```sh
d=scripts/europe/milan
python3 "$d/flank/survey.py" --source "$src" --plates "$work/plates"
python3 "$d/flank/bearer.py" --source "$src" --plates "$work/plates"
python3 "$d/flank/deck.py"
python3 "$d/flank/crowns.py"
python3 "$d/flank/lamps.py"
python3 "$d/flank/atlas.py" --source "$src" --out "$work/atlas"
node "$d/flank/check.mjs"
node "$d/check.mjs"
node "$d/terrace-arch-check.mjs"
node "$d/terrace-check.mjs"
node "$d/terrace-crown-check.mjs"
node scripts/europe/aisles/check.mjs
```

改变模型后先执行 `node scripts/europe/milan/bake.mjs`。图集回归检查含七像素外扩、保留区、逐块 UV 范围和浮雕字节数。雕像回归检查三个细节层，并在 G54 和 G81 的头颈位置取截面。进入离线版查看米兰 166–168、173–176 的七组实拍对照，187–205 和 222–231 逐组查看塔顶人物。

### 南坡飞扶壁两侧的石像与小亭

按已登记的第四跨对应关系，`spires.js` 只为 G61、G62 选择 `terrace-needles.js`。在 Zairon 的 [Strebewek 10](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Dach_Strebewek_10.jpg) 中，G61 在右边，G62 在左边。`terrace-figures.js` 依次处理右侧屈膝持物像、左侧交手长袍像、画面边缘两尊侧像和四座亭柱后的衣褶。手中物件的用途、脸部、背面、隐蔽的承托和链节细部没有独立测绘。01 与 04 只用于比较柱列和悬挑关系。交叉视线是模型回放，不增加实拍机位。

- 固定 `flight` 的 `terrace-fit.json` 相机，沿用 3840 × 3008 虚拟画幅对应 3840 × 3007 参考图。四个托座的原始中心共同约束石像脚位，高程 44.633 米、半径 1.147 米。脚位相对原读点的投影距离 RMS 为 11.99 像素。座板边缘另作下述校正。另沿两尊正面像分取 10、12 行，按第一层可见轮廓计算左右边界的横向 RMS，分别为 9.18、9.33 像素，最大 23、19 像素。原通用塔身没有这些托座和像，无法计算旧版同一轮廓的误差。
- 左侧白亭帽初读位置落在帽侧。改读顶面中心后，原偏高 64.1 像素中有 30 像素来自读点。下方六个柱脚及起拱点平均偏高 38.1 像素，邻亭则偏低 38.5 像素。逐塔平移最多让这组 24 点的投影距离 RMS 从 37.65 降到 36.23 像素。单取柱脚、起拱点、帽顶分别反推，两座正面亭子的半径为 0.991、0.969、0.991 米，两座斜侧亭子分别为 0.677、0.657、0.636 米。据 24 个柱脚与起拱点，把前后两组进深改为 0.979、0.667 米，其余未证实处仍用 0.851 米。塔轴和亭帽高度保持。白帽现偏高 9.2 像素，向右偏 22.3 像素。
- 在相同读点下，24 点 RMS 降到 23.05 像素，四处亭帽从 42.68 降到 30.40，合计 28 点从 38.41 降到 24.24，最大仍有 45.49 像素。帽高用过同一照片，故该复查只能检验进深是否自洽。下层两座双柱小拱依四个柱头定向，另取四个较低的柱身轴点，横向 RMS 17.63 像素。柱脚被石花挡住，收口按与塔身相接估算。
- 三档塔身复用同一实例名称和变换。低档八角形包住新构件，供自由飞行高度网格使用。在两处正面机位以 45.13 米眼高水平靠近，按 4 厘米步长复算教堂的 `height` 与 `pilot.soar` 阈值，首次阻挡在距塔轴 1.72、1.60 米。此项只测教堂局部。更改几何后须执行 `bake.mjs`。`terrace-figures-check.mjs` 检查闭合与体积、承托接触、链端、柱后视线、两侧偏转 30° 和 33° 的可见性及遮挡烘焙索引。

#### 南坡两座石托的转角、卷叶和石色

`terrace-console.js` 把两座正面像脚下的上板分别转 −9.9° 和 25.8°，保持像身、足位、铁链和亭柱轴线。取每块板可辨的三个上角，叠加板心投影不退步和双脚落在板内的约束，按原图估算宽、深、位置和方向。G61 三个角的投影距离 RMS 由 21.11 降至 10.52 像素，G62 由 24.24 降至 13.88 像素。四块板心从 11.99 降至 11.60 像素。近景档鞋底采样点离板边至少 4.15 毫米，中景档至少 3.46 毫米。这两项余量只检查模型接触。

- 俯拍中，右侧石托的密排卷叶从白石过渡到斑驳石面，左侧保持浅色并向下延伸。在托面外伸约 1.15 米的假定切面复查，四层中心距在 G61 约 18–20 厘米，在 G62 约 31–32 厘米。近景分别构出穿孔、折面、回钩、侧叶和下部双棱，修正亭柱上方的实心尖拱面，保留拱下开口。侧像下仅见局部，背面和凹入深度沿本塔可见结构估计。
- 后柱上端石缝原偏低，两座正面柱段上缘均上移 8.7 厘米。按薄檐下方的两角估读，G61 投影距离 RMS 由 32.79 降至 6.50 像素，G62 由 58.40 降至 44.10 像素。G62 两角仍向右约 30、53 像素，斜面边界和进深无法在这一张俯照中分清。没有据此平移整座塔。
- `terrace-marble.js` 只标记这两座塔的石面。`terrace-console-plate.py` 在同一原件中取一处浅色柱面和三处风化石，做通道归一化和外扩。派生贴图 `terrace-console.webp` 为 288 × 176 像素、9,778 字节，加载时占用 `uAttic` 左上角坐标 (736, 300) 起的空白区，保持原图尺寸和采样器数。出处和 CC BY-SA 4.0 见米兰 `CREDITS.txt`。
- 固定相机和光照，直接对两幅 744 × 1064 像素边缘裁切的 24 个区域分别计算 8 位 sRGB 显示亮度绝对误差，再等权平均。G61 从 51.53 降至 32.07，G62 从 42.15 降至 30.43，合计 46.84 降至 31.25。22 处降低，G62 斑驳上柱 34.44 升至 36.68，长袍像 29.84 升至 30.81。后者颜色中位数接近，衣褶和明暗位置仍有差别。这组包含取样区，只反映同一照片的拟合。没有第二张可独立确认同一对小像的照片。
- 运行 `node scripts/europe/milan/terrace-console-check.mjs` 复算角点、石缝、足底承托、14 个闭合轮廓变体、26 个孔口及 48 条斜向和正向近观视线。再运行同目录的 `terrace-figures-check.mjs` 检查构件接触、链端与像身遮挡。G61 和 G62 近景为 40,994 和 44,526 个三角面。重烘焙后，299 组遮挡记录中仅两座塔的中、近景四组有变化。相邻 G60、G63 本次同条件近观截图逐字节一致。
- 用本地原片复算时，`calibrate-terrace-figures.py --plates 原片目录 --views 临时目录` 生成相机文件。在仓库根目录对两版分别执行 `COMPOSITE=1 MILAN_LIGHT=1 PLAZA=1 WIDTH=744 HEIGHT=1064 VIEWS=临时目录/views.json MILAN_OUTPUT=输出目录 node scripts/europe/milan/review.cjs crop61 crop62`。用 `terrace-console-plate.py 原片目录/big10.jpg --compare 旧输出目录 新输出目录` 核对亮度。仅生成贴图时用 `--output 输出路径` 指定去处。

## 主祭台两侧的银质主教像

[伦巴第大区文物目录 H0540-34874](https://www.lombardiabeniculturali.it/stampe/schede/H0540-34874/) 收有 Giuseppe Bramati 的十九世纪图版。题名区分了节庆陈设的主祭台银像与大门上方的室内大理石像。只用上排辨认左像抱册、右像展臂的姿态。现代形体依据 Zairon 的 [Chor 9](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chor_9.jpg)、[祭台与讲坛](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chor_Hochaltar_%26_Kanzel.jpg)、[Hochaltar 1](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Chor_Hochaltar_1.jpg)（CC BY-SA 4.0）及 Carlo Dell'Orto 的 [Presbiterio 05](https://commons.wikimedia.org/wiki/File:Milano%2C_Duomo%2C_Presbiterio_di_Pellegrino_Tibaldi%2C_XVI_secolo_05.jpg)（CC BY-SA 3.0）。未凭题名推定现存像的铸造年代、纯度或展陈日期。

- 从中殿望向祭台，左像有两枚冠饰和凸起的金色书封，右像的冠正中是一列深色饰件。`inside/altar-bishops.js` 分别建出两件长袍、袖口、抬手和握杖手，牧杖依各自倾角接到脚边。正面沿用 `choir.webp` 原有裁片，背面沿用金属材质。模型从木座上缘 3.787 米起至冠顶 5.985 米止。正面宽度按照片比例换算，进深、手指与杖头卷曲的细节仍是估计。
- 用未参与造型的 Chor 2、4、6（`ccs12L`、`ccs14L`、`ccs16L`）检查 54 道截线。将轮廓按座心与冠顶高度对齐，含牧杖的左右边界共 108 点，均方根偏差从 11.94 降至 4.23 像素。最大误差从 76.16 降至 24.38 像素，现出现在 Chor 2 右像抬起的手指。三图的原始宽度均为 1920 像素。Chor 6 的既有机位曾用像的上下端点定位，仅横截宽度留检。固定机位的座心与照片仍有至多 27.9 像素横向、38.4 像素纵向偏差。
- 实拍明暗参照 embarafootage 的 Storyblocks 公开预览 [349049514](https://www.storyblocks.com/video/stock/milan-italy-the-interior-details-and-stained-glass-windows-inside-the-duomo-di-milano-or-milan-cathedral-or-metropolitan-cathedral-basilica-of-the-nativity-of-saint-mary-church-349049514) 第 4.50 秒和 [349049517](https://www.storyblocks.com/video/stock/milan-italy-the-interior-details-and-stained-glass-windows-inside-the-duomo-di-milano-or-milan-cathedral-or-metropolitan-cathedral-basilica-of-the-nativity-of-saint-mary-church-349049517) 第 1.24 秒。两段中右冠都更亮，因此只调整两像的局部反射色和右冠亮度。保留影片水印，仅在本机量测。以 `349049517` 第 3.50、6.76 秒留检同次仰拍，冠与袍胸部样区的灰度中位数平均绝对误差从 85.00 降至 37.69，衣摆从 49.88 降至 35.75。四帧合计前两项从 77.56 降至 31.16。
- 对照较暗的 `iw44`，冠与袍的同项误差从 127.25 降至 92.00。较亮的 `ccs19L`、`ccs14L`、`ccs16L` 则分别由 36.00、21.75、36.00 增至 83.50、67.12、97.75。此处取 0–255 的显示灰度。影片和相片曝光不同，无法当作现场照度。夜景和傍晚缺少对应实拍。
- 在原机位和局部放大机位共输出 32 组前后对照，含七处日、暮、夜三档和两处被讲坛遮住的侧视。另查 5 个原有机位，顶盖、两侧管风琴和玫瑰窗 4 帧逐字节一致，祭桌机位上方可见的两尊银像改变。祭台区域合计从 653820 增至 662230 个三角面。
- 于仓库根目录用 `python3 -B scripts/europe/sanctuary/bishops.py --views 临时目录/views.json` 导出复核机位并检查模型。运行 `SANCTUARY_LENSES=临时目录/views.json node scripts/europe/sanctuary/review.cjs 临时目录/当前`。对首条命令追加 `--renders 临时目录/当前 --plates 原图目录` 核验散列与样区。仅在备有合法本地播放器静帧时追加 `--frames 静帧目录`，文件名及 996 × 561 尺寸见脚本。`node scripts/europe/sanctuary/bishops.cjs` 输出独立网格，可留给后续修订的 `--before-mesh` 使用。

## 中殿束柱与柱头照明

在 [Chabe01 西向实拍 mn53](https://commons.wikimedia.org/wiki/File:Int%C3%A9rieur_Cath%C3%A9drale_Santa_Maria_Nascente_-_Milan_(IT25)_-_2022-09-03_-_24.jpg) 和 [Zairon 西向实拍 mn77L](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Innen_Langhaus_West_1.jpg) 中，同排立像的衣褶可辨，柱础、雕像身后和托座下方较暗。两图均为 CC BY-SA 4.0，文件散列见 `scripts/europe/plates.json`。此前实体廊灯几乎没有照到主排束柱。`inside/nave-light.js` 只计算中殿南北两排共 16 根束柱和柱头的附加漫射光。西端两跨按 `inside/west-lamps.json` 的对侧联灯中心估计，其他跨沿用 `shell.js` 高 29.39 米的邻近灯对。侧窗取自 `aisles/register.js` 两侧相邻三联窗的近似中心。光线经过侧廊柱列、柱头挑檐和柱槽时衰减，西窗回光随距离和石面朝向变化。玻璃透光与昼夜同步。灯具配光、反照率和色温由照片估计，未实测现场照度。

### 西门前两跨的廊灯、束柱和拱顶

- 复看 embarafootage 的 [Storyblocks SBV-349049523 公开预览](https://www.storyblocks.com/video/stock/milan-italy-the-interior-details-and-stained-glass-windows-inside-the-duomo-di-milano-or-milan-cathedral-or-metropolitan-cathedral-basilica-of-the-nativity-of-saint-mary-church-349049523)，播放器原画幅为 640 × 360。取 1.08、2.5、4.5、7、10、14、18 秒七帧，均为同一镜头，画面有轻微漂移。只以 1.08 秒和 mn77L 联合拟合灯组，另以 mn53 检验四联灯的位置。未用预览截图做纹理或随包分发。上窗检验脚本 `west-interior.py` 的历史 R、U 行号与本次重新读帧的亮度样区分开。
- 旧模型每侧均为两对横向灯。靠西墙一跨可辨三点，下一跨可辨四点，沿廊纵排。等距、两侧镜像拟合出的中心约为 (7.66, 30.10, ±8.59) 和 (16.67, 29.46, ±8.42) 米，间距约 0.67、0.72 米。两组西侧还各有一处单灯。支架形态、灯壳和被遮住的灯位未经测绘，第三跨以东仍用旧布置。
- 对每侧各自作最短总距离配对，旧四灯对三点时允许省去一灯。三联、四联的平均投影距离在视频中分别从 21.06、32.53 降至 0.85、0.98 像素。1920 像素宽的 mn77L 从 40.84、65.37 降至 5.66、9.46 像素。未用于拟合灯位的 500 像素宽 mn53 四联灯从 19.06 降至 8.27 像素，最大仍差 10.61 像素。另在模型画面检出两侧共 18 处发亮的灯口，离各自投影中心均不到 1 像素。
- `west-lamps.js` 让墙面光斑跟随灯组，`shell.js` 增加西端拱腹受光并保留肋下暗部，`nave-light.js` 将前两对柱的侧窗自遮挡与西墙返光分开估计。各项按建筑坐标计算。投射至模型后，视频两侧近柱样区落在 x = 20.8 米的束柱。七帧近柱、西墙、上拱的灰度中位数范围依次为 59–60、80–81、59–61。固定 9 号机位缩至 640 × 360，调整前为 107.5、75、37，调整后为 96、96、60，夜间为 79、81、49。柱子与墙的亮度比从 1.43 降至 1.00，视频为 0.73–0.75。实拍中的柱子更暗，西墙也比模型暗。
- 同一对柱与墙在 mn53、mn77L 的取样比为 0.79、0.88。模型从 1.41、1.30 变为 0.98、0.90。sg23L 西窗两侧石墙取样为 85，模型从 73 增至 96。以 0–255 显示灰度比较，曝光和白平衡不同，不能由此推算现场照度。以上两张全景都参与照明取舍。保持原机位，灯位调整前后每帧减少 276 个三角面，绘制批次不变。祭台、管风琴、交叉穹顶共 6 帧逐字节相同。
- 用 `node scripts/europe/milan/west-interior.cjs 临时目录/当前 --piers` 生成 12 个机位的日夜图。运行 `python3 -B scripts/europe/milan/west-gallery.py 原片目录 临时目录/当前` 检验灯位和样区。可在当前目录参数前插入旧版同参数结果。仅在已有合法本地预览静帧时追加 `--frames 静帧目录`，文件名为 `349049523-秒数.jpg`。

### 单独检查柱身附加光

固定原有的取样框，按 0–255 的 Rec. 709 显示亮度，等权计算各框均值的平均绝对误差。与调整西端灯组前相比，mn53 的 4 个柱头框从 12.38 变为 12.98，9 个柱身框从 28.29 变为 29.12。mn77L 的 2 个柱头框从 11.33 变为 11.23，8 个柱身框从 10.65 变为 12.91。两张照片的柱墙相对明暗更接近，单测柱身绝对亮度却都有退步，尤其是 mn53 的柱身仍偏暗，两图龛内的反差也偏低。

用 `node scripts/europe/milan/west-interior.cjs 临时目录/关闭 --piers-before` 保留当前灯具、拱顶与墙面，只关闭柱身附加光。以 `python3 -B scripts/europe/milan/nave-light.py 原片目录 临时目录/关闭 临时目录/当前` 复核。关闭附加光后，mn53 柱头、柱身误差为 52.72、70.45，mn77L 为 48.55、50.75。此开关对照的 24 帧机位、三角面和绘制批次相同，祭台、管风琴、中央西窗近景的 6 帧逐字节一致。地坪保留柱子的镜面反射，交叉穹顶机位边缘仍可看见受光变化的束柱。夜景和反向视角仅作模型复查，缺少同曝光实拍。

## 唱诗席后廊的马丁五世纪念像和北侧木板画

Giovanni Dall’Orto 于 2007 年 12 月 6 日拍摄的 [3430](../../web/europe/photographs/milan/wall190.webp)、[3431](../../web/europe/photographs/milan/wall191.webp) 和 [3438](../../web/europe/photographs/milan/wall193.webp) 从正面、下方和侧面记录马丁五世纪念像与皮奇尼诺兄弟碑文。[原图出处与署名](../../web/europe/inside/ambulatory/CREDITS.txt)含另用于碑文裁片的 3439。沿用 `papal.py` 的相机与原始测点。照片间有闪光和曝光差异，三图均曾用于该模型的测量或贴图。

- [石雕](../../web/europe/inside/ambulatory/pontiffs.js)的花托正面与斜面曾各自向外凸，四条共边的 276 个网格采样中，246 个接点相差超过 0.01 毫米，最宽约 30 毫米。现让雕饰沿转角接续，采样全部重合。3438 对照图左上角的固定区间 `x=350..368, y=2..110` 内，能从缝里看到的底石由 1,236 像素降到零。两侧花柱和托座正面按 3431 的透视取样，垂饰有独立转折和背面。石像头后露出的底板用一块无横缝的石纹。
- [碑文与画框](../../web/europe/inside/ambulatory/paintings.js)以 3430 和 3438 复核碑框。石檐上沿约高 4.661 米，铭文区下缘约高 3.556 米。两侧垂花下各有约 9.5 厘米宽的托脚。下檐两枚夹扣相距约 1.27 米，夹住浅色折边，折边用途不明。北侧按 [4368](../../web/europe/photographs/milan/wall132.webp) 对齐三段画板与下檐，半圆下方保留七道可见弯纹。未补左下角独立标牌和檐口遮住的纹饰。
- [受光](../../web/europe/inside/ambulatory/martin-light.js)按墙体坐标和雕刻面朝向衰减，保留日夜明暗变化。没有新增光源或纹理。马丁五世、下方碑画与北侧木板画三组几何从 49,736 增至 52,532 个三角面。29 个本地渲染机位的绘制调用次数均未增加。

下表比较同一组固定机位和原尺寸照片。亮度按 0–255 的显示 RGB 加权，对整幅图逐像素求平均绝对误差。边角按铭牌顶横檐两端和碑文区四角的投影距离取平均，3431 画外的下缘两点不计。用于复查的 3431 也参与原先的相机拟合和材质采样，结果不能代表独立测绘精度。

| 后廊机位 | 亮度误差，修改前 → 后 | 铭牌边角，像素 | 边角最大余差，像素 |
| --- | ---: | ---: | ---: |
| wall190 · 3430 | 83.04 → 26.84 | 10.53 → 2.90 | 4.08 |
| wall191 · 3431 | 73.49 → 21.31 | 12.53 → 4.79 | 10.34 |
| wall193 · 3438 | 65.59 → 31.25 | 17.29 → 4.92 | 10.24 |
| wall132 · 4368 | 59.89 → 25.25 | — | — |

3438 的改善主要集中在背景和碑文。取前后共同可见、距材质边界至少 4 像素的区域，碑文的亮度误差从 50.84 降至 26.27，石雕仅从 34.70 降至 34.20。侧拍的托座仍偏亮，部分立像、反光及雕刻深度有误差。斜向漫游与暗场只检查模型的衔接、遮挡和明暗变化。两扇祭衣室门、`wall141`、`bart2025`、`rosario` 和 `south2` 六帧与原版像素一致。

从项目根目录运行以下专项复核。将 `$out` 指向本次临时目录。`$old` 为改动前的 `inside/ambulatory` 源码目录。只检查当前版本时跳过带 `$old` 的命令，并省略最后一条的 `--before` 参数和路径。

```sh
node scripts/europe/ambulatory/martin-joints.cjs "$old"
node scripts/europe/ambulatory/martin-joints.cjs
node scripts/europe/ambulatory/walk.cjs
node scripts/europe/ambulatory/martin-review.cjs "$out/original" --previous "$old"
node scripts/europe/ambulatory/martin-review.cjs "$out/after"
python3 -B scripts/europe/ambulatory/martin-check.py "$out/after" --before "$out/original"
```

## 侧廊及子午线

**南廊五跨纪念碑的石墙**　[墙面材质](../../web/europe/inside/aisles/lower-wall.js)只作用于 V01–05 朝内的石面和踢脚，最高至 4.59 米。按 `south1` 至 `south5`、`brentano` 和 `editto` 七个原机位将裸石投回原位，排除碑面、雕像、地坪、标牌和邻柱。石纹与缓变的受光强度分开保存。踢脚凸出 10.55 厘米，顶面与竖面分别测量当前灯光下的灰样响应。昼夜沿用堂内灯光。单张实拍的亮斑可能含闪光灯影响，无法据此确认光源。遮挡和画外区域沿原石纹接缝，竖缝位置仍有推定。[署名与出处](../../web/europe/inside/aisles/CREDITS.txt)列明各图及原石样。

第五跨以维梅尔卡蒂和米兰敕令两幅照片对齐上部九道横缝。下三道候选线反投影相差超过 10 厘米，又受托座遮挡，保留各处观测。布伦塔诺碑左侧单独留出一条石带，图宽 440 像素时取横坐标 6–23。五道横缝的推算高度与留验读数相差 −2.7 至 +21.3 毫米。按固定区间找渲染中最深的窄线，纵向偏差 RMS 从 31.84 降至 4.38 像素。纹理深线也会影响该读数。七图另取 50 个参与制图的裸石框，按框等权，0–255 显示亮度逐像素平均绝对误差从 36.08 降至 7.74，RGB 三通道从 37.37 降至 8.11。这里只检验同源外观，未作现场测绘。

在 `scripts/europe/aisles/` 下运行 `node wall-review.cjs 临时目录/灰样 --neutral` 后，以 `python3 -B walls.py 临时目录/灰样` 重制贴图。用 `node wall-review.cjs 临时目录/前 --before`、`node wall-review.cjs 临时目录/后` 和 `python3 -B wall-check.py 临时目录/前 临时目录/后` 离线复查 28 个视角、七图和全部室内机位通行。现有 240 个三角面独立分批，三角面总数不变。`node check.mjs --sixth-controls` 核对原有内外花窗、祭台和贴图预算。

南外侧廊第三跨的[历任总主教名录实拍](https://commons.wikimedia.org/wiki/File:Milano_Vescovi.jpg)下方可见浅色圆片、黑色花盘与贴墙四瓣花红带。固定 `south3` 相机，按六处转角将两片石材的接缝向南移约 15.5 厘米。两枚圆片和三处花瓣的几何留验 RMS 分别从 19.11、17.89 降至 6.84、1.84 像素。边界两侧共用 `vescovi.webp`，明暗随角度和反射变化。图宽 880 像素时，同源近景的灰度平均绝对误差从 54.26 降至 8.59。照片以外仍沿用原有铺地，单张照片推算的节距尚无独立实测。制作方法、完整留验数据和 456 条接缝射线见[铺地复查](../../scripts/europe/pavement/README.md)。

- `web/europe/inside/aisles/register.js` 对齐内外侧窗的中心、内法向、横枋和开口。编号及实拍详见 [侧廊清单](../../web/europe/inside/aisles/CREDITS.txt)。V01–05 从西向东依次为圣若望、三面旧约和新约。窗下按 `south.js` 依次布置阿里贝托石棺与十字架、两位维斯孔蒂、历任总主教名录、卡雷利石棺、维梅尔卡蒂纪念碑等。1386 是铭牌所记开工年份。第五跨另两块纪念牌的 313 年、1888 年分别指米兰敕令和布伦塔诺立面方案胜选。以 [Darafsh 的 2016 年照片](https://commons.wikimedia.org/wiki/File:Interior_of_the_Duomo_(157).jpg) 与同组 155、156 的石缝校正三者的水平距离。
- V37 的圣弥额尔窗与阿尔钦博尔迪纪念碑位于洗礼亭以东。`baptistery.js` 按[洗礼盆文物卡](https://catalogo.beniculturali.it/detail/ArchaeologicalProperty/0303268540)、[洗礼亭设计稿与施工记录](https://www.disegniduomomilano.it/disegni/detail/190/)及现状照片，在 x=16、z=−19.2 构造八柱、斑岩盆、顶盖与圣像。V38 上段使用照片，下段、V26 的室外一面和 [V39](https://artsandculture.google.com/story/3gURvX4QV6kJJg) 仅据 119 个分区内 2,944 处色样和框线重建。近看缺少原片的叙事、人物与细铅线。V39 为 Aldo Carpi 的《大卫故事》，作于 1939–1947 年。
- 203–210 号机位对应北横厅的 [V26 圣嘉禄生平](https://artsandculture.google.com/story/vita-di-san-carlo-borromeo/wQWxHhJrYhhtLA?hl=it)。室内以 1911 年展刊原图、安装照及修复展色样重构 3.53 × 22.49 米的四联窗。可见入城华盖、送葬长灯杆、上端玫瑰窗和下方盾形。用 HiMeTop 照片和[营造处修复报告 11:51](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=711s)核查，61 与 64 项坐标在各自工作图上的投影均方根偏差均为 2.85 像素。小字、个别情节、纹章及颜色仍是推定。见[证据、局限和复算](../../scripts/europe/borromeo/README.md)。
- `meridian.js` 的 1786 年子午线参考 [Carlo Monti 复测图](https://arass-brera.org/documenti/meridiana-del-duomo.pdf) 及[布雷拉天文台](https://museoastronomico.brera.inaf.it/meridiana-duomo-di-milano/)。南孔中心标高 23.8188 米、孔径 25.2 毫米，地面线长 55.07 米，北端沿墙上折。铜线、巨蟹、狮子、双子、金牛、室女与摩羯取自实拍。天秤、白羊、射手与水瓶按[两幅实拍](https://www.duepassinelmistero.com/Duomo%2Cmeridiana%20del.htm)和复测图重构，天蝎与双鱼仍据第 57 页示意图。日间光斑模拟 2024 年 5 月 21 日，未接实时星历。冬季展画会遮挡部分光路，冬至射线单独在移开挂画的建筑常态下检查。第 67 号和 198–202 号可近看铜线及两端测点。回到第 67 号会把光斑重置到对照照片时刻，日间约 130 秒过线。地坪和投影分别由 [paving.js](../../web/europe/inside/meridian/paving.js) 与 [instrument.js](../../web/europe/inside/meridian/instrument.js) 生成，运行 `node scripts/europe/meridian/check.mjs` 检查。
- 子午线 24.18 米与 52.43 米处，按石牌角点和相邻圆点、石框、红色扇贝重新定位两跨铺地。白羊交界以南约 193 毫米的石缝止于铜线东边。四块有实拍的深色嵌石轮廓与原照平均交并比从 0.480 升至 0.628。两组拼花各留 3 处特征，坐标均方根偏差分别从 367.3 降至 17.0 毫米、从 608.8 降至 20.6 毫米。只按现有模型石牌尺寸换算，细刻、石纹和反光未逐处确认。见[素材来源、配准及复算](../../scripts/europe/meridian/README.md)。
- 重制工具在 `scripts/europe/aisles/`。实拍投影用 `project.py`、`altars.py`、`north.py`、`west.py`，各自传入同一临时缓存目录。第五跨和地面相位由 `register_west.py`、`meridiana.py` 核对。`fields.py` 只保留分格色样，`credits.py` 生成署名。运行 `node scripts/europe/aisles/check.mjs` 检查内外窗坐标、纹理范围和障碍物，再以 `node scripts/europe/aisles/review.cjs --integrated` 分别加 `--south`、`--dial`、`--font`、`--photo` 或 `--altars --oblique` 进行浏览器复查。

### 维斯孔蒂石棺与第二扇南窗

米兰内堂 74、318、319 号的 **R** 对照分别采用 Giovanni Dall’Orto 的 IMG 6926、3303、IMG 6927。317 号参考 [Paoletti 高位照片的档案记录](https://www.lombardiabeniculturali.it/fotografie/schede-complete/IMM-3a060-0000143/)，SUP-3a060-0000146。只量轮廓，未收录底片。另一张相近藏照与此张视角重合，不作立体测量。原图链接、拍摄时间及取样详见[来源表](../../web/europe/inside/aisles/CREDITS.txt)。

- [V02 造型](../../web/europe/inside/aisles/visconti.js)以墙面为基准，把碑面、底面、柱头、铁杆、斜窗台和三片玻璃分开。拉杆从柱头之间穿过，上方可见棺底。窗宽由通用的 2.17 米改为照片反算的 2.634 米。内外窗共用参数，三档网格各有 640、1,664、1,664 个对应顶点重合。改动后重算外墙遮光表，保留其余 299 项。另有 4 项涉及窗洞和邻面。
- [斜盖](../../web/europe/inside/aisles/ottone.js)按高位照片逐截面描述卧像、衣褶、双手和十字纹。29,225 个顶点，58,228 个三角面。最高处估计凸出 46.6 毫米。对原高度场的简化误差中位数 0.056 毫米，最大 4.708 毫米。实物的起伏深度、背面和被挡住的部分仍待实测。柱身、铭文和托座等分作 18 块材质。以照片估计的补光仅在对应实拍对照时启用。离开后恢复正常照明和路人的时间。
- 323 号从左边观察鹰喙、胸羽和抓书的爪子。324 号从右边看天使的侧脸、领褶和托书的手。形象以高位照片与 3303、6926 互证。[Franchetti 1821 年第 97 页](https://www.e-rara.ch/zut/download/pdf/12841445#page=104)提及四角的福音书作者象征。后侧受遮挡，未据对称关系复制另两座角雕。书与爪下方逐条补回凹槽和折边。造型从同一石面补取细纹，面部、羽毛与爪趾的形状含推测。
- [补光遮挡](../../web/europe/inside/aisles/ottone-shadow.js)由两侧模型逐三角形计算。首次对照才生成四块 320 × 320 深度图，保留两处实拍估计光源下的最近石面。退出对照时停止采样。检查 32 条棺缘射线和四处取材，确认左侧鹰胸与翼面、右侧天使的侧脸与羽翼没有贴错材质。
- 3303 与 6927 的铭文平面初筛出 237 对特征，交错留出 118 对。留出点的照片间变换误差中位数为 0.65 像素，投影到 6927 的中位数为 1.07 像素，最大 3.41 像素。初筛用过全组点。柱脚和套环在 6926 的八个标志误差中位数 3.79 像素，在 3303 的四个标志为 7.26 像素。用 6928 的右柱头旧局部独立比对 3303 机位，前后共同匹配只有三处，不能外推至整座纪念碑。
- 按旧版和新版同样画幅与三张照片比较，每通道 0–255 的全幅平均绝对差依次从 25.8、43.9、37.3 降至 22.0、21.9、21.9。6926 左侧角雕（横向 137–225，纵向 108–211）中途变差到 22.4，辨明鹰的轮廓并修正投影后为 18.0，略低于原先的 18.2。右侧从 25.4 降至 17.4。相机、材质、照明均有变动，这组值只反映对应画面。

在 `scripts/europe/aisles` 下运行。将 `west.json` 记录的三张原图按散列备到外部 `$cache`，可用 `da33.jpg`、`da34.jpg`、`da35.jpg`。如有前后两次离线渲染的 `comparisons` 目录，可在首条命令后追加 `--compare 旧目录 新目录`。

```sh
mkdir -p "$out"
python3 -B visconti_review.py "$cache" --lenses "$out/proof.json"
python3 -B visconti_atlas.py "$cache" "$out"
python3 -B visconti_lid.py "$out/ottone.bin"
node visconti-check.mjs
node check.mjs --sixth-controls
SANCTUARY_LENSES="$out/proof.json" node ../sanctuary/review.cjs "$out/review"
```

更新窗廓时，用 `visconti_review.py --write` 明确指定导出路径，核对 [ottone.json](../../web/europe/inside/aisles/ottone.json)、[外墙侧窗](../../web/europe/milan/lateral.js)与材质后，重跑 `node ../milan/bake.mjs` 和 `node ../milan/check.mjs`。离线包再以 `tests/europe-photos.cjs` 检查对照画面、补光退出和路人恢复。

### 两扇西门与首跨地坪

从圣安布罗斯门和圣嘉禄门入堂，先走过一段大理石，再到子午线。按 [Monti 复测图第 52、54、61 页](https://arass-brera.org/documenti/meridiana-del-duomo.pdf)与 [Kamaras 的现场照片](https://commons.wikimedia.org/wiki/File:Duomo_di_Milano_(Basilica_Cattedrale_Metropolitana_di_Santa_Maria_Nascente)_(30188377374).jpg)，保留 x 约 7.065 米处的黄铜线，删除 `fittings.js` 在 x = 5.26 米另铺的 57.3 米长金色条。它的顶面原先在北门和南门轴线上分别高出石面 30.22 和 21.37 毫米。

圣嘉禄门前的红色扇贝曾被两张照片的矩形边界截断。狮子与双子交界以北 70 厘米处，黄铜线东侧 20 厘米的点已落在 [Alaexis 照片](https://commons.wikimedia.org/wiki/File:Sun_beam_approaching_the_meridional_line_in_the_Duomo_(Milan).jpg)外，Kamaras 反向照片仍能看清。按两张图各自的可见范围接合石纹，保留原有铜线、石牌、反射和日照光斑。两图覆盖的修补区域内，0–255 RGB 平均绝对误差分别从 11.12 降至 9.74、从 27.37 降至 12.32。两图均参与制作，结果只说明同源画面吻合度。照片外仍沿用原拼花，石面反光和颜色尚有差异。

运行 [doorway.cjs](../../scripts/europe/meridian/doorway.cjs) 核查完整内堂。两门轴线 z = −13.819、13.659 米，从 x = 2.79 至 40 米，中心与左右各 36 厘米均可前行。在 x = 5 和 8 米可横穿至中轴。在 2,244 个采样点中，模型地面与行走高度的最大偏差为 13.53 毫米。眼高 1.63 米、仰角 8.7° 时，两门各三个站位的视线均能越过展画到达对应的玫瑰窗。此项只检验木门内侧。北侧的[圆铁篦](../../web/europe/inside/inlay.js)有实拍依据，照片未确认它所在的跨，保留原模型位置。图像复算、贴图重制与限制见[首跨铺地复核](../../scripts/europe/meridian/README.md)。

## 视频核对与回归

原片作者与链接见上列清单。下表记录此前看过的版本与时间点。视频只作画面对照，不打包。秒数相对于所看版本起点，平台如替换片段需重新对齐。

| 来源 | 对照时间 s | 核对对象 |
| --- | --- | --- |
| Amazing Aerial 358264346 | 0.29、12.70、27.40 | 西正面透视、五门与西端尖塔，修订前排高度 |
| Amazing Aerial 358264320 | 0.73、8.30、14.55 | 斜视台阶、侧屋面与交叉塔重叠 |
| Kmeel 12498404 | 0.16、3.04、6.26、9.87、12.20 | 南侧七跨开窗、壁柱雕刻层次及翼部投影 |
| Storyblocks 352690805、352698113 | 3.78、11.35、18.91、26.43、35.20 和 0.47、5.35、12.30 | 飞扶壁透孔、战士剪影、廊下视线 |
| [Filipe Samora 352690805](https://www.storyblocks.com/video/stock/milan-italy-16-july-2024-aerial-panorama-revealing-the-intricate-spires-ornate-rooftop-sculptures-and-flying-buttresses-crowning-the-duomo-di-milano-duomo-di-milano-milan-lombardy-italy-352690805) | 0.083、6.917、14.292、19、25、29 | 按仰拍运动复核护胫、裙甲、肩扣、龛盖、菱格与收头。手工选取的 12 个参与拟合的轮廓点 RMS 从第一版 9.29 降至 4.47 px，不能代替其他角度的独立核验。 |
| SJ Travel 352056523、352116673 | 0.32、7、15.87 和 0.52、7、13.8 | 后殿、主塔、日落和夜间照明 |
| Mark Soetebier 10306381 | 0.15、1.27、2.19、4.68 | 门窗夜色、立面投光 |
| Mti videos 358300405 | 俯拍 | 台阶轮廓和广场接缝 |
| [Duomo Milano TV 360° 虚拟游览](https://www.youtube.com/watch?v=RF5JGgTAccY) | 0:16–0:27、1:31–1:46 | 以南侧皇宫与双楼判断屋面方位，核对石板更换色差、西端四联窗、阁门转角石梯、卷叶、尖塔壁龛及脊部拉杆。浏览器回看时可稳定显示 360p，按 `roof.json` 近似取景。全景投影与视角未知，未做像素误差拟合。 |

`calibrate.py` 用人工读出的门角、外缘与窗尖，扫描等效焦距并解相机姿态。西正面 640×360 画面 11 个点拟合 RMS 1.749 px。另六个用于校正尖塔高度的检查点由 6.170 降至 2.160 px。南侧 942×530 画面 18 个点拟合 RMS 3.697 px，两个检查点约 7.955 px，残差集中在远端金圣母。未知镜头校正、机位约束和人工读点均有误差。这些是图像空间的校准记录，不能解释为测绘精度。

可随作品分发的西正面另用 [Skarkkai 的 CC0 正面照片](https://commons.wikimedia.org/wiki/File:Milan-duomo-front-facade.jpg)。缩至 960×640 后 23 个点拟合 RMS 4.149 px，另四个检查点为 4.056 px。这张照片同时参与西正面贴图制作，轮廓对齐不能当作独立的纹理验证。

### 上层飞扶壁铠甲像龛盖

在 Storyblocks 公开带水印的播放器中静音查看 Filipe Samora 352690805（640×360，播放器总时长 37.76 秒）。从 0.083、3.78、6.917 秒的裙甲和盔顶，沿 11.35、14.292、18.91 秒的龛盖到 25、29、35.2 秒的菱格、石栏和侧塔。画面可见右侧另有窄龛和长袍像，缺少可确认跨号的塔顶或连续全景。保留 `close.json` 的 Dfilm 原站与像身，仅在模型 x=49.6、z=19.24 这道扶壁西侧的对照位使用专属龛盖。邻塔 G63 是模型索引，未确定为实拍所在地。其他 15 座铠甲龛和 16 座披风龛未改。

`guard-canopy.js` 按 14.292 秒可见轮廓修正仰面向内收的花托、浅拱下翻瓣、六道细槽、短柱转角和后楔。近景与中景分别用 119、9 个闭合实体接入实际扶壁。中景墙比近景薄，将后楔延伸到中景墙内，避免留缝。按三角面包围盒保守估算，近景与中景的盔顶净距至少 112、72 毫米。背面、雕花刀口和暗部的纵深为估计，未把投影边线都刻成石缝，也未取影片图像作贴图。

`guard-canopy-check.mjs` 从 Dfilm 眼位出发，固定 640×360 与名义焦距 1795 px，用旧花心、盖顶两点解水平角和俯仰角。由 14.292 秒到 11.35 秒，只在雕刻区外的石墙、边拱和垛面匹配。剔除水印和控件区后得到 249 对内点，坐标去重后 237 对，按 60×55 像素分格保留 28 对，纯旋转转移 RMS 0.48 px。留出的 11.35 秒画面未参与几何拟合。两帧来自同次仰拍，能核对转动中轮廓的稳定性，不能独立约束纵深。图像读数为近似值，未重新验证旧片文件散列或逐帧编号。

| 对照画面 | 近景下缘 17 条垂直线 RMS，旧 → 新 | 单列两外侧 6 条线 RMS，旧 → 新 | 新版最大偏差 |
| --- | --- | --- | --- |
| 14.292 秒，主图 | 25.69 → 4.01 px | 18.95 → 0.93 px | 10.42 px |
| 11.35 秒，留出 | 25.54 → 3.89 px | 18.21 → 1.34 px | 8.11 px |

切线逐条检验全堂网格首次命中的可见下缘。后楔下端和投影相接处有判读误差，左后方凹口仍偏低。六条外侧线避开后楔与盔顶。用旧测点留帧估焦的两端 1768.95、1851.35 px 复查，未剔除遮挡的新版近景下缘 RMS 最高 12.97 px，仍小于对应旧版。旧花心标点到表面的距离从 4.2 增至 5.9 毫米，另 11 点不变。中、近景总三角面各增 848、5,716。重新烘焙后新增两组遮蔽，原 299 组逐字节一致。另用 `review.cjs` 在 640×360 下复查 13 个机位。相邻一跨、北侧同角度与反向 `Mweb` 三张截图逐字节不变。

### 屋顶旧测点与现版网格

工程缓存没有原实拍文件、连续帧或原逐帧相机。`roof-evidence.py` 与同名 `.mjs` 从旧标注复算。重做 352690805 的完整帧间跟踪和上表的 4.47 px 比较，仍需与 `calibrate-guard.py` 散列一致的已授权片段。下面是另三段公开播放器的实看结果，未打包视频、帧图或音轨。

- Igor Tichonow 352698113 在 0.47、3、5.35、8.10、12.30 秒均可见游客与几道拱肩。无法从这组画面确认具体跨或连续穿越路线。
- Amazing Aerial 358264346 在 0.29、12.70、27.40 秒复看西面。12.70 秒按原有六个尖顶读点，各取横向 ±4、纵向 −12 至 +9 像素，在顶部六行中位灰度下减 18、24、31、38 检测最上暗点，按同高暗点横向取均值。当时版本近景网格的六尖顶 RMS 为 1.87–2.01 px。这是对同一镜头重读，不能用作独立校准。
- Amazing Aerial 358264320 现有预览在 0.73、约 8.89、14.55 秒可见西正面、广场和两侧建筑。播放器中段请求 8.30 秒后停在 8.8866 秒。保留上表旧记录，此次未用它推定侧屋面或交叉塔的尺寸。

- **飞扶壁龛盖与铠甲像。** 352690805 按 `close.json` 的 Dfilm 近似眼位计算同帧两点的视线夹角，假设相机只转动、焦距固定。每次用另外两帧估焦距，留出第 2、166、343 帧时各有 3、10、1 对点。角差乘焦距的 RMS 为 7.30、6.96、2.90 等效像素。旧轮廓点参与过原造型，同帧点对也会共享端点。第 456、600 帧各只有一点，第 696 帧没有轮廓读点。高细节下 12 条视线首次接触均为指定像或龛盖，旧三维标点到相应网格最近距离为 0.1–15.2 毫米。这只查模型内部的一致性，无法验证连续运动、具体跨号或实物尺寸。
- **塔尖。** 固定原单帧拟合方法，分别投影远、中、近三档网格的像顶最高轮廓，金圣母取星冠范围，避开戟和避雷针。V73 的远、中、近档在 358264346 的 12.70 秒六点 RMS 为 5.40、5.38、5.37 像素。12498404 的 0.16 秒两点为 8.05、8.62、8.66 像素，其中近档金圣母偏差 11.38 像素。Skarkkai 正面照四点为 11.83、11.49、11.45 像素。旧近档分别为 2.18、8.59、3.82 像素，沿用原来机位均有退步。此处未重新调焦或根据像顶位置挪动视点。三档分别测量，实际浏览会自动切换。
- **G12、G17 侧孔。** 按 12.70 秒西面旧机位，沿实际孔高的中段对每孔横扫 41 条射线。四孔各投影 1.21–1.22 像素，高细节下直达天空的宽度最多约 0.38 像素。G12 右孔有 17 条穿过本塔后落在 G86，单凭这帧的分辨率无法判定孔形。按 Pa8 新机位，两塔朝内的孔分别约有 7.47 和 1.43 像素净空。按实际拱下沿复核 Sk19、Pa8、Pe5 的 4、4、2 个孔顶。历史机位的近档 RMS 为 20.37、47.11、43.25 像素，三张全幅重新标定后为 4.85、11.56、6.00 像素，未作局部平移。早期机位与当时模型为 7.38、4.23、9.12 像素。

### 本地复核命令

以下命令在项目根运行。Node 需要项目的 Three.js、esbuild、playwright-core 和本机 Chrome。图片和投影脚本需要带 NumPy、OpenCV 和 SciPy 的 Python 3 环境。

```sh
work=/tmp/ai-runs/home/europe/milan
node scripts/europe/milan/check.mjs
node scripts/europe/milan/west-lights-check.mjs
node scripts/europe/milan/west-aisle-check.mjs
python3 -B scripts/europe/milan/roof-evidence.py  # 可加 --plates WIDE 校验三张全幅照片的散列
python3 -B scripts/europe/milan/west-needles-fit.py --views "$work/needles.json"
python3 -B scripts/europe/milan/west-aisle-fit.py --views "$work/aisle-views.json"
# 从三张原片的已记录测点复算折角、侧孔和小顶，另需 SciPy。
python3 -B scripts/europe/milan/west-aisle-profile.py "$work/aisle-views.json"
python3 -B scripts/europe/milan/west-aisle-light.py "$work/needles.json" "$work/aisle-views.json"
# 可选，保留原全幅参数复查石色。先在 "$work" 放入 front.jpg、glass8.jpg、glass5.jpg。
# 比较前后两版务必复用同一份机位文件。重新拟合的浮点差异在本次复测中令平均绝对误差变化最多 0.04。
for key in fullSk19 fullPa8 fullPe5; do
  case "$key" in fullSk19) h=1280 ;; fullPa8) h=2560 ;; fullPe5) h=1440 ;; esac
  WIDTH=1920 HEIGHT="$h" VIEWS="$work/aisle-views.json" MILAN_LIGHT=1 PLAZA=1 COMPOSITE=1 \
    MILAN_OUTPUT="$work/stone" node scripts/europe/milan/review.cjs "$key"
done
python3 -B scripts/europe/milan/west-aisle-light.py "$work/needles.json" "$work/aisle-views.json" \
  --plates "$work" --render "$work/stone"
# --render 可多次传入前后版本。另用 NO_SHADOW=1 输出两张正照，以 --without-shadow DIR 对照。
# 若另有原版侧拍与渲染，可用 --oblique 复查 Ob6/Ob7，文件名与散列见脚本。
node scripts/europe/milan/west-needles-check.mjs "$work/needles.json" "$work/aisle-views.json"
node scripts/europe/milan/west-gables-occlusion.mjs "$work/needles.json"
node scripts/europe/milan/west-jambs-check.mjs
node scripts/europe/milan/west-transmission.mjs
# 核对室内时需另备 plates.json 对应版本的 sg23L.jpg 与 mn77L.jpg
node scripts/europe/milan/west-interior.cjs "$work/inside"
python3 -B scripts/europe/milan/west-interior.py "$work" "$work/inside"
# 五张原始缩图按 CREDITS 中的文件名放入 "$work"。配准另需 SciPy。
python3 -B scripts/europe/milan/west-lights.py "$work" --check
python3 -B scripts/europe/milan/west-lights-fit.py --views "$work/west-lights.json"
WIDTH=960 HEIGHT=1458 VIEWS="$work/west-lights.json" PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs Wrose
WIDTH=960 HEIGHT=1508 VIEWS="$work/west-lights.json" PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs Wwheel
WIDTH=960 HEIGHT=1533 VIEWS="$work/west-lights.json" PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs Wglass
python3 -B scripts/europe/milan/west-lights-fit.py --plates "$work" --render "$work/qa"
python3 -B scripts/europe/milan/west-jambs-fit.py --plates "$work" --render "$work/qa"
node scripts/europe/milan/review.cjs
COMPOSITE=1 node scripts/europe/milan/review.cjs
VIEWS=scripts/europe/milan/views.json COMPOSITE=1 node scripts/europe/milan/review.cjs
COMPOSITE=1 CLOSE=1 CHECK_CULL=1 node scripts/europe/milan/review.cjs
python3 scripts/europe/milan/calibrate.py "$work/aligned.json"
WIDTH=640 HEIGHT=360 VIEWS="$work/aligned.json" COMPOSITE=1 node scripts/europe/milan/review.cjs west1270
WIDTH=942 HEIGHT=530 VIEWS="$work/aligned.json" COMPOSITE=1 node scripts/europe/milan/review.cjs south016
WIDTH=960 HEIGHT=640 VIEWS="$work/aligned.json" COMPOSITE=1 node scripts/europe/milan/review.cjs skarkkai
WIDTH=1107 HEIGHT=623 VIEWS=scripts/europe/milan/roof.json PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs
WIDTH=1080 HEIGHT=640 VIEWS=scripts/europe/milan/transept.json COMPOSITE=1 node scripts/europe/milan/review.cjs
WIDTH=1020 HEIGHT=740 VIEWS=scripts/europe/milan/portal.json COMPOSITE=1 node scripts/europe/milan/review.cjs
WIDTH=960 HEIGHT=640 VIEWS=scripts/europe/milan/gilt.json COMPOSITE=1 node scripts/europe/milan/review.cjs
python3 -B scripts/europe/milan/calibrate-lamps.py "$work/lamp-views.json"
WIDTH=670 HEIGHT=1200 VIEWS="$work/lamp-views.json" COMPOSITE=1 node scripts/europe/milan/review.cjs M35
WIDTH=659 HEIGHT=1000 VIEWS="$work/lamp-views.json" COMPOSITE=1 node scripts/europe/milan/review.cjs M30
WIDTH=657 HEIGHT=1000 VIEWS="$work/lamp-views.json" COMPOSITE=1 node scripts/europe/milan/review.cjs M31
# 需取得 facade.json 记录的同一批原始照片
python3 -B scripts/europe/milan/calibrate-portal.py "$work" "$work/portal-views.json"
WIDTH=624 HEIGHT=832 VIEWS="$work/portal-views.json" COMPOSITE=1 node scripts/europe/milan/review.cjs Bcon
WIDTH=600 HEIGHT=744 VIEWS="$work/portal-views.json" COMPOSITE=1 node scripts/europe/milan/review.cjs Bdattola
python3 -B scripts/europe/milan/calibrate-wing.py
WIDTH=960 HEIGHT=752 VIEWS=scripts/europe/milan/roof.json PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs P176terrace
# 加 --photo "$work/big10.jpg" 可从 3840 × 3007 原照复算四叶孔数
python3 -B scripts/europe/milan/calibrate-terrace-rake.py
python3 -B scripts/europe/milan/calibrate-terrace-floor.py
node scripts/europe/milan/terrace-check.mjs
node scripts/europe/milan/terrace-arch-check.mjs
node scripts/europe/milan/terrace-switch.mjs > "$work/switch.json"
WIDTH=960 HEIGHT=752 COMPOSITE=1 MILAN_LIGHT=1 VIEWS="$work/switch.json" MILAN_OUTPUT="$work/switch" node scripts/europe/milan/review.cjs
# 可并列传入上个版本的同组输出目录
python3 -B scripts/europe/milan/terrace-switch.py "$work/switch.json" "$work/switch"
node scripts/europe/milan/terrace-figures-check.mjs
# 可加 --plates "$work" 核验本地 big1.jpg、big4.jpg、big10.jpg 的散列。只有 10 号进入测量。
python3 -B scripts/europe/milan/calibrate-terrace-figures.py --views "$work/terrace-figures"
MILAN_OUTPUT="$work/terrace-figures/scene" WIDTH=960 HEIGHT=752 VIEWS="$work/terrace-figures/whole.json" MILAN_LIGHT=1 PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs flight
MILAN_OUTPUT="$work/terrace-figures/scene" WIDTH=744 HEIGHT=1064 VIEWS="$work/terrace-figures/views.json" MILAN_LIGHT=1 PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs
node scripts/europe/milan/terrace-crown-check.mjs "$work/crown-mesh.json"
# 加 --photo04 "$work/big4.jpg" 可从 3840 × 2839 缩图重算垂线
python3 -B scripts/europe/milan/calibrate-terrace-crown.py "$work/crown-mesh.json" --views "$work/crown-views.json"
WIDTH=1920 HEIGHT=1420 VIEWS="$work/crown-views.json" PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs hold17-40 hold20-40
WIDTH=960 HEIGHT=752 VIEWS="$work/crown-views.json" PLAZA=1 COMPOSITE=1 node scripts/europe/milan/review.cjs flight
python3 -B scripts/europe/milan/calibrate-screens.py "$work/screens-fit.json"
python3 -B scripts/europe/milan/rail-check.py
# 若已备齐 screen_assets.py 所列 Roof39-full.jpg 和 Roof_details125-full.jpg，可校验原片并复算石色
python3 -B scripts/europe/milan/rail-check.py --plates "$work"
python3 -B scripts/europe/milan/calibrate-north-rake.py --original "$work/Roof_details125-full.jpg"
python3 -B scripts/europe/milan/north-slabs.py "$work/Roof_details125-full.jpg" --out "$work/north-stones.webp"
cmp "$work/north-stones.webp" web/europe/milan/north-stones.webp
cmp "$work/north-reveals.webp" web/europe/milan/north-reveals.webp
WIDTH=960 HEIGHT=679 PLAZA=1 COMPOSITE=1 VIEWS="$work/screens-fit.json" node scripts/europe/milan/review.cjs FZ2
WIDTH=1440 HEIGHT=1080 PLAZA=1 COMPOSITE=1 VIEWS="$work/screens-fit.json" node scripts/europe/milan/review.cjs FMc
PLAZA=1 COMPOSITE=1 VIEWS=scripts/europe/milan/screens.json node scripts/europe/milan/review.cjs
# 下缘复测、实体闭合和遮挡。只读已记录的像素坐标，无需视频
node scripts/europe/milan/guard-canopy-check.mjs
# 如需重跑完整旧版跟踪，另备同版本的 640×360、24 fps 参考短片和 SciPy
python3 -B scripts/europe/milan/calibrate-guard.py "$work/stock/352690805.mp4" "$work/guard.json"
WIDTH=640 HEIGHT=360 VIEWS="$work/guard.json" COMPOSITE=1 node scripts/europe/milan/review.cjs
```

截图写到临时目录下的 `qa`。检查器要求顶点有限、索引有效、编号完整、遮蔽缓存可读和五段步道 75 条净空射线不被阻挡、375 个落脚点接触到对应高程的石板。两侧石梯各检查 195 个落脚点和相应的 1.865 米净空。另单独穿过上层 16 道与下层 14 道门洞，检查上层 64 处及下层 56 处像与台座接触点、28 对垂叶、五道南侧屋面压缝与北侧 24 块板。288 座山花各用四条射线穿孔，合计 1,152 条。`flank/summit-check.mjs` 另在中近两档各检查 104 个取样区、208 件冠饰、19 位停留者及两条边线的 192 个落脚点。双排细部在中近两档各检查 104 个花头、两根细横杆和后排 50 个四叶孔的 250 条穿孔射线。独立场景含 19 个常规机位、47 个露台近景、31 个西门及后殿机位、38 个屋面机位、43 个花栏和下层近景、两个北坡实拍角度、24 个横厅机位、三个立面实拍视角和六个仰拍机位。另有中央门与承重像 34 个近景、金像和外部照明 48 组日暮夜对照、两个门洞斜视和三个灯位长焦检查机位。三档模型全部展开时分别为 222,835、2,916,668 与 20,573,423 个三角形，按构件和相机距离切换，常规近景不会同时提交全部高精构件。

`west-lights-check.mjs` 逐档从相反方向射入全部 146 个花孔，要求到达同一玻璃平面。铁拉杆挡住单一中心点时，在同一孔内另取样。另验石花开孔面积、61 个圆拱窗格及对应横杆的首个交点、六个托头像、挑台双像共六处和 14 根栏柱及 13 个柱间空隙。内墙单独构造有 60,184 个三角面、8 个材质批次。其中玻璃的 2,030 个三角面与背光石材的 7,008 个三角面各自只落在一个图块内。

`west-interior.cjs` 实测 314 个现有机位均可落脚。原 9、21、23、25 号机位各渲染白天与夜间、节期悬画开与关四种状态，合计 16 张。八组悬画开关对照中，固定选取的西窗区域逐像素相同。第 21 号机位的固定窗区包含部分周围石材。西端补光后，该区域平均显示亮度白天从 0.394 变为 0.406，夜间从 0.230 变为 0.240。

如需更新内堂玻璃图，先用 `scripts/europe/iconography.py` 的 `glazing()` 与 `plates.json` 原片重制 `glassWest.webp`。新增图块沿用原图空白区，原八组 UV 未动，WebP 重编码后逐通道平均绝对变化为 0…0.763/255。随后运行 `west-lights.py` 去掉 `--check` 将依据 SHA-256 校验后的原片重制 `west-lights.webp` 和 `west-lights.json`，基准 OpenCV 版本为 5.1.0。其中立像区域和截面由 `west_jambs.py` 生成。2312 × 1680 花窗图集和原正墙图在加载时合入同一张 2312 × 3312 图，沿用 15 个材质采样器与一个日照阴影采样器。

若修改顶点拓扑或位置，先运行 `node scripts/europe/milan/bake.mjs` 重算 40 向可见度和 `occlusion.json`，再验证。浏览器不支持 DecompressionStream 时跳过这层着色。重制纹理可运行 `python3 scripts/europe/milan/photos.py "$work"` 与 `python3 scripts/europe/milan/detail.py "$work"`，需要访问署名列出的公开照片，勿将下载缓存或截图写入仓库。

重制后殿图集使用 `$work` 指向缓存的 `milan` 目录，`$study` 指向其父目录。先备齐 `study-axial/eastPlates.png`、`apsePiers` 的五尊雕像原照、`ap45.jpg`（Zairon 的 [Chor 1](https://commons.wikimedia.org/wiki/File:Milano_Cattedrale_di_Santa_Maria_Nascente_Chor_1.jpg)）和关联相机配准文件。`scripts/europe/apsePiers/survey.py "$study"` 和 `atlas.py "$study"` 依次重建相机与石像纹理。`milan/apse.py` 调用 `ambulatory/inclined.py` 组装 4096 × 4096 图集。上半部左侧两张斜窗、右侧四座扶壁，下半部保留轴窗原分辨率，在 WebGL 里共用一个材质采样器。修改图集分区时同步核对 `material.js`。旧的侧窗明暗高度表 `choir.json` 不再用于外景。

重建门窗纹理时先运行上面的基础照片步骤，再依次运行下列命令。各脚本将下载文件留在临时工作目录。历史图版裁切会调用 Poppler 的 `pdftoppm`。校验时需保留原始文件名和 `glass.json`、`facade.json` 中的 SHA-256。

```sh
python3 -B scripts/europe/milan/glass.py "$work"
python3 -B scripts/europe/milan/apse.py "$work"
python3 -B scripts/europe/milan/facade.py "$work"
python3 -B scripts/europe/milan/register.py "$work"
python3 -B scripts/europe/milan/attic.py "$work"
```

`occlude.mjs` 是本模块与米兰广场骑马像共用的离线遮蔽计算器。正常运行无需 Blender。西门、露台及背面的遮挡回归已覆盖主相机、反射与阴影通道。补齐双排后，在独立场景开启广场和合成效果，960 × 752 的 `flight` 由 1,762,428 面、195 次绘制变为 1,781,156 面、201 次绘制。全堂高细节为 15,272,009 面，遮蔽缓存 798,969 字节。
