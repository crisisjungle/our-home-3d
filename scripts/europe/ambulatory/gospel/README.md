# 米兰主教座堂后殿南斜窗 V19《新约》

堂内面朝南斜窗时，画面从左向右。窗脚线、斜向墙面和框外门楣服从 `inside/apse.js` 及 `inside/ambulatory/opening.json`。本模块提供 `gospelWindow(k,point,glass)`，按实景将下部画格、两排六幅特写、上部圆花与实体石条分离。加载 `gospel`、`gospelMinistry`、`gospelRose` 三种玻璃材质，采用相同昼夜曝光曲线。原有的底排第四格 `fourthLight` 单独保留。

## 图像、年代与方向

[Veneranda Fabbrica 的《新约》全窗图录](https://artsandculture.google.com/asset/stories-from-the-new-testament-bertini-workshop/HwFvMTGwHO5VdA?hl=it)和[下部图录](https://artsandculture.google.com/asset/storie-del-nuovo-testamento-registro-inferiore-bottega-dei-bertini/lAHmghxgmvqPkw?hl=it)给出 9.60 米宽，高度分别为 22.77、22.78 米。现有画面由贝尔蒂尼工场自 1838 年起陆续制作。阅读次序由下往上，每排从左到右。两份图录只核对题材、顺序和年代。

原图地址、许可、文件名、尺寸及 SHA-256 在 `sources.json`。署名见 `web/europe/inside/ambulatory/gospel/CREDITS.txt`。编号沿用下载工作区的资料索引，和摄影者标题中的编号有区别。

| 资料号 | 原图 | 用途 |
| --- | --- | --- |
| 5 | Carlo Dell’Orto，2013 年 4 月 6 日，05，25 mm | 窗脚往上七层与四座小尖山的主要画面 |
| 3 | Carlo Dell’Orto，同日，06，105 mm | 第三、四层左数三列，取样区域内每格 95% 以上的平均权重来自原片。边缘只接续 05 中同一格 |
| 29 | Darafsh，2016 年 6 月 27 日，Interior of the Duomo (19)，18 mm | 独立检验侧视图和窗梃宽度，没有取这张图的玻璃色彩 |
| 32 | Darafsh，Interior of the Duomo (23)，同一相机相隔 27 秒 | 上四层、尖山顶段与三叶窗 |
| 51 | Zairon，2018 年 10 月 4 日，Chorfenster 2 | 从室外核查石条和外轮廓。正投图转到堂内方位，只取形状 |
| 65 | Zairon，2018 年 10 月 5 日，Innen Chorfenster 5，39 mm | 堂内全窗标定与圆花。和没有 Innen 的北斜窗 Chorfenster 5 分开处理 |
| 19 | Spens03，2012 年 8 月 25 日，Duomo In S12，28 mm | 另一角度未被管风琴画门、铁杆挡住的同一扇圆花，保留亮处轮廓 |

## 几何及误差

- 玻璃面净宽 9.594749 米，窗台高 5.699661 米，玻璃面至外墙轴线 0.714406 米。条带高度采用 1.168 米。五个独立视角释放高度时为 1.164–1.174 米。玻璃尖端约在窗台上 22.63 米，外框沿用公共拱线 23.70 米。图录和玻璃可见范围约有 14 至 15 厘米差异，收边尚未实地量测。
- `masonry.py` 在第 51 号原片上取 197 处石条剖线。39 处保留点的中位投影差为 0.91 像素。圆花四道环线的圆心在窗台上方 17.877–17.901 米，模型取 17.87 米，主环半径取 3.806 米。八组心形折叶、八根细辐条、拱顶双小圆独立放样。两侧尖山沿用北窗构件函数，另在南窗外景核对轮廓。玻璃按内景原方向采样，未镜像或互换。
- `survey.py` 从内景分离镜头径向畸变、偏心、滚转和框线交点。各原片五分之一的剖线不参与最后拟合，误差见 `survey.json`。用不同倾角估算的框线总宽约 289、188、75 毫米，投影随角度增加。实体分段用 267、163、64 毫米宽和 91、68、63 毫米进深，含槽口，局部误差为厘米级。12 列 × 11 层是分片定位网格，包含四座小尖山与尖拱脚。不能据此统计教堂实际玻璃块数。
- `merge.py` 通过三个来源分区投影。第 65 与 19 号的圆花由 223 对特征校准，1480 像素宽工作图另留 62 对，偏差中位数 1.07 像素。过曝与阴影会影响玻璃色调。实拍中铅网和小幅彩绘保留在材质内，背面与遮住的刻线不作推想。
- `validation.py` 比对同日第 29、32 号照片。投影到玻璃面内的 1718 对特征相差中位 14.39 毫米。第 65 号照片的上方斜杆以缩至 500 像素宽时的三点辨认。若假定杆沿窗面，其最优高度仍有约 54 像素的端点残差且方向相反。跨向邻柱的候选杆高度拟合约 23.02 米，残差不超过 3.5 像素。只凭单视角无法排除其他横向构件，场景仍保留 23.74 米的既有横杆。上部遮挡处由另一角度的第 19 号照片取样。
- [走拍 36 分 32 秒](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2192s)和[36 分 36 秒](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2196s)中的底排第四格呈白色。重算使用 `../gospelFilm.py` 先前手读的 12 和 13 个窗脚控制点。873 × 491 的投影均方根误差分别为 9.17、4.46 像素。此轮未能在播放器重开原段，按既有读数复算。静态照片仍能辨认马槽。走拍采用玻璃面前 19 毫米的可逆白层，250–259 采用 `sash:true,oldSash:true` 显示下方彩绘。未推定是否开启或开启角度。
- `stations.py` 严格检查所有照片取景均在原图边界之内。105 mm 窄幅特写的相机解会穿入唱经席束柱，故原片先按镜头中心去畸变，再用避开束柱的等效相机投向同一平面。跨原片 140 个检查点的中位投影差为 0.52 像素。这个等效视点的高度约 2.98 米，不代表摄影者实际身高。原片对照有七处位于禁入区，均标记 `returnToView:true`，退出后恢复十个独立的可通行站位之一。

## 复核

从项目根目录运行。照片按 `sources.json` 放在对应临时目录，脚本读取现有资料，无需联网。需 NumPy、SciPy、OpenCV 及仓库使用的 Three.js、esbuild、playwright-core 和本机 Chrome。临时图、对照片和浏览器读回位于 `milan/evangelists/` 及其 `qa/` 子目录。

```sh
work=/tmp/ai-runs/home/europe
module=scripts/europe/ambulatory/gospel
for step in sources masonry survey validation merge stations
do
  "$work/tools/bin/python" -B "$module/$step.py" "$work/milan" || exit 1
done
node "$module/check.cjs"
MAIN_VIEWS=1 node "$module/review.cjs"
"$work/tools/bin/python" -B "$module/readback.py" "$work/milan"
```

`check.cjs` 检查玻璃 UV、各格射线、铁档断点、中心花饰及六个批次，共 75,096 个三角面。`review.cjs` 从完整室内场景重绘十个可走机位、十个原片对照、四个夜景和两帧走拍，并检查机位和碰撞。`readback.py` 用原尺寸双向特征直接对比，不在渲染后重新配准。独立第 29 号侧拍在 944 × 1390 画面中匹配 2395 对特征，中位差 0.83 像素，90 分位 2.35 像素。其余照片和玻璃材质存在同源关系，主要检验位置、旋转及分片。以上数值是照片对位检验，不能当作现场测绘精度。

## 两侧石龛与石像

`figures/` 是独立的南窗石龛项目。源图除上述 5、29、32、65 号以外，还有 [Max_Ryazanov 的 2013 年斜视照](https://commons.wikimedia.org/wiki/File:Milan_Cathedral_2013-09-18_(06).jpg) 和 [© José Luiz Bernardes Ribeiro 的 2014 年远照](https://commons.wikimedia.org/wiki/File:Stained_glass_window_-_Duomo_-_Milan_2014.jpg)。照片 29 的玻璃色彩仍不参与上文的窗画合成，其两侧石像用于本节。文件散列见 `figures/photographs.json`，各图署名、改动方式及许可另见 `web/europe/inside/ambulatory/gospel/figures/CREDITS.txt`。

- 从回廊面朝玻璃，L 和 R 各自由下往上编号。两组石托高度分别约为 6.90、10.41、13.95、17.47、21.05 米及 6.99、10.48、14.04、17.62、21.24 米。墙面采用内凹折线、镶边、小柱和连续收至拱顶的弧面。下层为短叶托，上层为带垂花的长石龛。托架雕饰和多边形断面按照片估计，未取得实测剖模。
- `figures/marks.py` 在同一尊像的不同视线下配对额头、肘部、指尖、衣缘、石托等可见点。共 210 次标注，按图宽 1000 像素折算，拟合中位差 2.005 像素、90 分位 4.333 像素。标注参与拟合。另为 2014 与 2013 照片求解的玻璃位置在 38 与 36 个保留点上的中位差分别为 0.726 与 1.238 像素。上述数值衡量照片内部的重投影，不能当成实物尺寸误差。
- 每尊像分别建模，十尊合计 97,560 个三角面。窗龛和托板另有 33,344 个三角面。肩、掌、垂布的亮度按模型自身可见面与多个角度烘焙，右下石像的有效亮度仅来自 29 号照。面积按纹理展开后的采样位置计算，十尊像各有约 33% 至 46% 获得足够亮度权重。背面只有概略石面，细部、指节与五官有估算。第五层只可校对轮廓和大致高度。未能确认人物身份或更高处的石像，不作补造。
- `figures/studies.py` 给出 264–271 八个可通行的常规视角及原片相机。对照片各有明暗调整说明。关掉对照时采用 `returnToView:true` 回到相应常规机位。2018 年远照未用于左三、左四的取景，因为原来的三窗坐标会让风琴木箱边框和 134.4 米处的束柱挡住这两尊。两处对照选用另拍的 2016 年近照。没有移去柱体或裁除前景。
- `figures/registration.py` 从 [Vallardi 1871 年第五图版](https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_(IA_gri_33125015575281).pdf)（PDF 第 58 页）读取梁柱轴心和各窗内墙、玻璃线两面、外墙四道墨线。按 88 至 140 米柱组估计，三窗玻璃面至外墙约 1.14 米，北南斜窗的玻璃中心在轴线两侧约 14.28 和 14.47 米。改用相邻几组控制柱会引起约半米的纵向漂移。另从 2018 与 2014 两张室内照片拟合柱边、风琴木箱的可见下角和高处拉杆，得到南窗中心平面坐标约 (144.37, 14.21)，斜角约 44.2°。不采用木箱和拉杆时为 (144.48, 14.22) 和 44.0°。2014 年照片只能拟合等效的焦距、偏心和长宽方向伸缩，不能恢复摄影者原始光心。纸图和实拍分别求解，未用市政外墙顶点作控制。复算结果见 `figures/registration.json`。本模块沿用初始斜窗坐标制作，各窗、相机与石像应由总装一起定位。

源文件按上节放置，另把上述 PDF 存在 `$work/milan/Vallardi.pdf`。除前述依赖，还需 Poppler 的 pdftoppm、trimesh、scikit-image、fast-simplification 与 xatlas。中间图和展开数据均进入 `$work/milan/evangelists/figures`。UV 打包随库版本与线程次序可能略变，执行 charts 后需一同执行 light，保持网格与材质对应。

```sh
module=scripts/europe/ambulatory/gospel/figures
for step in photographs marks registration projector charts light studies
do
  "$work/tools/bin/python" -B "$module/$step.py" "$work/milan" || exit 1
done
node "$module/check.cjs"
MAIN_VIEWS=1 node "$module/review.cjs"
```

`check.cjs` 从实际二进制重新读取各像，检查法线、面片、净空、石托射线和体积。各像表面相连，量化后无零面积三角面。原始导览整合时 `review.cjs` 通过八个日景、四个夜景与八个实景比较，并重跑上节的 26 张图。后续总装如变换坐标，独立机位仍按原始局部坐标保存。
