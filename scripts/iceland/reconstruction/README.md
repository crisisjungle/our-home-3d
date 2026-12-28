# 教会山与双瀑的重建、实飞和对照

[玩法与还原范围](../../../docs/modules/iceland.md)介绍能飞到哪里、看什么，以及哪些细节只能估计。[资料清单](../compare/sources.json)把 293 个作品或数据对象对应到用途、作者、许可和输出。游戏所需的地形、纹理、断面和高斯参数已在 [web/iceland](../../../web/iceland/) 里。正常开发从仓库根目录运行 `npm run build` 和 `npm run test:iceland` 就够了。

## 南谷和门前地表

从仓库根目录运行。使用 Python 3.12、[重建依赖](requirements.txt)、Node、curl 和项目已有的 esbuild。局部高斯使用 [project.cpp](project.cpp)，macOS 上用 clang 与 libomp。以下命令会重新生成地形、相对亮度、高斯与门前覆盖数据。只想玩游戏或跑测试无需重新下载。

```sh
S=scripts/iceland/reconstruction/south36
D=/tmp/ai-runs/home/$(date -u +%F)-iceland/south
mkdir -p "$D"
export PYTHONDONTWRITEBYTECODE=1
for stage in strips register survey plates orient parallax check_film rock36 export gate_cover
do
  python3 "$S/$stage.py" "$D" || exit 1
done
node "$S/probe-gs.cjs" "$D"
python3 "$S/validate_gs.py" "$D"
node tests/iceland-south-valley.cjs
node tests/iceland-film.cjs
```

`archive.py` 可选。先将全域对照结果保存为 `$D/../heights-final.json`，再执行 `python3 "$S/archive.py" "$D" "$D/../南谷高斯与复测.zip"`。它把离线拟合和游戏解码后的四块坡面分别写成 0 阶 PLY，检查点数、四元数、数值与压缩包散列。交付时附相对亮度、局地坐标及数据署名说明。

原始影像、高程窗口、C++ 动态库、逐帧数据和 PLY 只放到按日期划分的临时目录，验收后清理可重建缓存。`south-valley.json` 提供嵌套的 4 米和 2 米高程，`south-albedo.json` 为去除大尺度曝光的相对明暗，`survey-field.json` 是可实时绘制的坡面高斯，`gate-ground.json` 为门前至河口的植被覆盖和土壤信号。后两者不改变脚下高程。

1. [strips.py](south36/strips.py) 读取 ArcticDEM 八个立体条带的高程、有效像元和匹配标志。[register.py](south36/register.py) 与 2 米基准拼图配准，南谷剔除 `strip7`。至少三条有支持且离散程度合格才校正。889,515 个格点通过，局部调整最大 1.376 米。边缘渐变回原始三角面。[survey.py](south36/survey.py) 另取 9 个 1991 年正射图窗口，作为沟槽细节和曝光参照。
2. [plates.py](south36/plates.py) 按[六张底片的链接和散列值](south36/negatives.json)核验全尺寸 TIFF 和旋转预览。[orient.py](south36/orient.py) 估算 M16 和 D26 的机位。L28 复用 [north17](north17/cameras.json) 的相机。[parallax.py](south36/parallax.py) 只在同次航测内做极线校正、左右视差检查和纹理一致性筛选。匹配阶段不把预期深度送入立体搜索。
3. [check_film.py](south36/check_film.py) 每对使用一个三维相似变换，与较缓坡的 DEM 对齐。按 100 米块留出位置。1991、1975、1993 三组接受 207,381、202,456、16,325 个立体对应点，留出块对照中位绝对差依次为 0.989、0.497、1.736 米。西南陡壁最大分歧点最近有效匹配仍相距 15.89、16.93、41.03 米，三组结果均没有用于直接修改该处高程。此处没有独立地面控制点。
4. [rock36.py](south36/rock36.py) 用 7654、7655、7724、3392 号底片优化高斯中心、三个尺度、不透明度和相对亮度。只留出 7725 和 3391 的亮度目标。这两张参与过几何配准和相机平移，也用于决定区域和压缩方案。不能按独立盲测解读。山顶和缓坡分开评估，山顶一张影像的相关仅 0.389，排除整块。
5. [export.py](south36/export.py) 以实际运行时地面筛除明显偏离的中心，保留低对比中间色。原四片拟合 577,678 个基元，实时四片 463,257 个。进入 [gaussian.js](../../../web/iceland/gaussian.js) 后按 3D 协方差投影椭圆，只调制现有地貌亮度。[probe-gs.cjs](south36/probe-gs.cjs) 导出浏览器同款解码后的坐标和协方差数据。[validate_gs.py](south36/validate_gs.py) 用它们重投影，和正射图基准在相同支持区比较。实测中心对完整拟合的垂直偏移最大 0.953 米。该数值是数据转换差。
6. [gate_cover.py](south36/gate_cover.py) 从[同一天的无人机测绘](natt/README.md)计算门前地表。冬季市政航片仅提供车辙的位置线索。2024 年 9 月[监测复访](https://nsv.is/wp-content/uploads/2025/01/Skyrsla-NV-um-voktun-natturuverndarsvaeda-2024_LOKA.pdf#page=17)用于核对现场状态，未直接作为地表贴图。

下表为同一 CPU 投影器的局部亮度相关系数，由 1991 年正射基准到解码后的显示参数。数据来自 `display-validation.json`，检验几何、裁剪、量化和重投影。游戏还会按实际天气和入射角混合，不能将这些系数视作游戏画面或整个地点的还原百分比。

| 区域 | 基元 | D26 · 7725 | M16 · 3391 |
| --- | ---: | ---: | ---: |
| 山脚 foot | 81,443 | 0.608 → 0.745 | 0.746 → 0.858 |
| 近坡 fore | 116,947 | 0.578 → 0.615 | 0.628 → 0.757 |
| 沟谷 ravine | 126,065 | 0.500 → 0.583 | 0.541 → 0.691 |
| 东坡 braes | 138,802 | 0.653 → 0.699 | 0.748 → 0.861 |

### 教会山南缘岩头

[crest.py](south36/crest.py) 只修改原有半米网格中东 254 至 264.5 米、北 1394 至 1409 米以内的前缘。输入为 [71 组轮廓数值](south36/summit-sections.json)。使用 [Caio Cezar 四段航拍的解算相机](../compare/views.json) 和 [侧面照片](shoulder/sources.json)。Bei 的高机位、Yarian 的登山照、168 和 170 号湾侧照与 81、82、98、99、100 号正面照共九组。另用 Vacval 的俯视图判断前后关系，未将后方高点强行对到前缘。

四段影片各取 26、17、8、11 个完整秒的相机。沿测量网格投影轮廓在上下 21 像素内寻找蓝通道由亮转暗的边缘，亚像素插值后存入 1920 × 1080 坐标系。照片保留各自的投影矩阵。每组记录变更前的网格轮廓、实拍轮廓和三组水平、垂直配准偏移。逐列从下向上找三种配准下都不越过轮廓的区间，留出插值余量后按 3 厘米量化。所有航拍都参与限定高度，不能用作独立验证。

```sh
python3 scripts/iceland/reconstruction/south36/crest.py --out "$D/../headland" --check
node tests/iceland-survey.cjs
```

从不含修正的 `detail.json` 起算，输出到外部目录。[crest-tip.json](../../../web/iceland/crest-tip.json) 随原网格加载一次。改动 313 个顶点，最大增量 3.39 米，距最近的保留测量点 10.82 米。前缘最高约 460.13 米，原有 463 米主峰不变。分别投影近处半米和远处一米的三角面，再用运行时地面采样器核对近景。与输入相符的高度和轮廓不能代替山顶实测。

## 镇西、马场与沿海公路

[saebol36](saebol36/) 在同一个米制坐标系中复用南谷的立体影像和配准工具。[原始清单](saebol36/sources.json)记录市政航片、等高线、建筑参考和街景，另存[沿海公路](saebol36/link-tiles.json)和[马场](saebol36/pasture-tiles.json)两组瓦片坐标与校验值。带 `--check` 时把候选数据或报告写到外部工作目录，并与游戏内的数值核对。原始影像只在复算或核图时需要。

`CAPTURE_ROOT` 指向当日仓库外目录。`south/arctic2.tif` 是 [fetch.py](../fetch.py) 的 2 米 ArcticDEM 裁片。已有裁片可直接沿用。以下命令从项目根目录运行，使用前述 Python 3.12 环境。首次运行会下载公开数据的局部窗口。影像已缓存时，去掉三个 `--fetch` 即可验证缓存。

```sh
B="$PWD/scripts/iceland/reconstruction"
J="$B/saebol36"
D="$CAPTURE_ROOT/harbour"
mkdir -p "$D/link-road" "$D/pasture"
export PYTHONDONTWRITEBYTECODE=1
export PYTHONPATH="$B/south36:$PWD/scripts/iceland"
test -f "$CAPTURE_ROOT/south/arctic2.tif" || python3 scripts/iceland/fetch.py "$CAPTURE_ROOT/south"
python3 "$J/registration.py" "$D"
python3 "$J/yard.py" "$D" --check
python3 "$J/audit.py" "$D"
python3 "$J/approach.py" "$D" --check
python3 "$J/east.py" "$D" --check
python3 "$J/link.py" "$D/link-road" --fetch --check
python3 "$J/lagoon.py" "$D/link-road" --check
python3 "$J/pasture.py" "$D/pasture" --mosaic "$CAPTURE_ROOT/south/arctic2.tif" --fetch --check
python3 "$J/track.py" "$D/pasture" --fetch --check
node "$J/material.cjs" "$D" --check
```

`blocks-12.json`、`blocks-18.json`、`approach/checks.json` 与 `approach/east-checks.json` 记录留出空间块后的等高线偏差。`pasture/pasture-checks.json` 记录独立保留的 73 个点和跨期检验，`track-fit.json` 是跑道内外缘的拟合误差。晚于初次建模的坡脚排水沟在 [saebol-court.js](../../../web/iceland/saebol-court.js) 里计算，并由 [saebol-pasture.js](../../../web/iceland/saebol-pasture.js) 在创建网格时写入。`link-stats.json` 的 `mesh` 来自 [linecheck.cjs](saebol36/linecheck.cjs)，直接读取画线三角面的插值坐标。`roofcheck/check.py` 文件开头另有屋面外轮廓复查命令。

`npm run test:iceland` 会检查地形接缝、马术厅接地、跨沟步行、环道和支路、堤脚湿痕、道路碰撞、海边步行与马场落地。全场抽测加 `ICELAND_FULL_RANGE=1`。只想复核马场时可运行 `node tests/iceland-saebol-track.cjs` 和 `node tests/iceland-saebol-stables.cjs`。同一条实走路线的棕色足迹和绿色返程线应分别检查，环线去重只作用于返程。

## 目录和测量约定

- 局部坐标为东、北、海拔，单位米。Three.js 用 `(-E,H,N)`，原点见[模块说明](../../../docs/modules/iceland.md)。[geo.py](geo.py)重放游戏使用的三角网。相机内参与分辨率配套，保留裁窗中心偏移。比较前先验证相机和画幅，渲染后不再平移对齐。
- [sfm.py](sfm.py)和 [frames.py](frames.py)处理 Caio Cezar 两段相交的航拍 34476928、34476925。先取每秒一帧、宽 2400 像素的图做运动恢复，选九个位置回到 4K 原帧。另两段 34476920 和 34476924 有 9 和 12 个机位，分别用作沿公路升高与横过山脚的复查。原始时间、相机和照片列在 [compare](../compare/) 和外部的 `refs/air14/data`、`work/sfm` 中。
- [地面多视图](south_stereo.py)按双向视差与世界坐标一致性筛选南坡观测。[历史航片](film.py)另估相机。[南壁岩层](bench32/README.md)、[峰顶](peak23/README.md)、[北脊](north35/README.md)都有独立的几何和图像复查。1991 年正射图、国家高程与 ArcticDEM 用于地理定位，局部立体重建只补有观测的地方。不同季节、焦距、年代的资料不能当作一次同步测量。
- [农场](farm33/README.md)、[牧场](meadow33/README.md)、[旧农舍](stead31/README.md)、[步道](trail34/README.md)、[峡湾](horizon33/README.md)和 [Hóp 湖](hop33/README.md)记录地物位置与遮挡。房屋用相册、航拍和轮廓作约束后分构件建模，照片未覆盖的背面有推断。
- [瀑布正射图](natt/README.md)、[上瀑南槽](rollers35/README.md)、[下瀑水槽](slot33/README.md)、[潭边](pool27/README.md)和下文的南岸各管一段。急流、白沫、风吹草丛和游客都不能作稳定的立体点。水面另外根据跌坎、分水岩、流向和时间生成。
- [局部高斯](splat.py)和 [C++ 光栅器](project.cpp)在 CPU 上按像素误差拟合位置、三轴尺度、不透明度和颜色。朝向由表面法线给出。主要拟合零阶颜色，个别区域另有方向亮度项。[实时绘制](../../../web/iceland/gaussian.js)在相机空间投影协方差，按深度分桶，和不透明地形一起做深度测试。山体和双瀑的六组数据保留 992,152 个有效基元。南谷的第七组另有 463,257 个高斯，采用与次序无关的亮度倍率叠加。七组共保留 1,455,409 个，每帧按视锥、方向和距离选择。水面、房屋、碰撞与远景仍独立建模。

## 离线素材与工具

测绘和比对在仓库外执行。以下示例采用本机的临时路径。运行数据可以随游戏打开，重训还需要原始影像、已解相机、手标数据、历史网页和预先采集的测量文件。`/tmp` 可能被清理。只有运行包时可做功能、几何、渲染与录屏检查，不能重做历史版本对比。不要把新包命名为旧版。

`R` 是项目根目录，`K` 是这轮的外部测绘目录，`I` 保留首版航拍与高程。Python 3.12 环境使用 [requirements.txt](requirements.txt)，另需 Node、仓库依赖、Chrome、FFmpeg、ffprobe、cwebp、C++17 与 OpenMP。macOS 的编译命令由 `splat.py` 通过 `brew --prefix libomp` 定位库。首版地形脚本的依赖另见 [上层清单](../requirements.txt)。若已有配对结果，普通 Python 环境就能复用。只有重新计算稠密匹配才需要单独的 RoMa 环境。这次使用 romatch 0.1.2、torch 2.16.0、torchvision 0.29.2、kornia 0.9.2 和 MPS。`alcove_match.py` 验证本地 `work/match13` 中的 RoMa 与 DINOv2 两个权重哈希。

```sh
export R="$PWD"
export K=/tmp/ai-runs/home/kirk-real I=/tmp/ai-runs/home/iceland
export B="$R/scripts/iceland/reconstruction" V="$R/scripts/iceland/compare"
export S="$B/shelves35" T="$B/southbank34"
export PYTHONPATH="$S:$T:$B:$R/scripts/iceland"
export VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
export HTML="$R/我们的家.html"
cd "$K"
```

### 南岸草檐与两道跌坎

1. [原片和哈希](basin_match.py)配合 `work/basin15/rig.json`。`southbank34/geometry34.py` 将两套下游观察位置对齐。`ties.py` 在原像素上取 42 对局部窗口，`rig34.py` 以 11,761 条约束细调配准。保留的 2,840 条约束上，极线残差中位数从约 1.14 降至 0.25 像素。
2. `relief34.py` 将静态岩面放入倾斜局部坐标系，在 512 × 512 栅格累积观测。43,768 个格子有支持，其中 12,100 个有多对支持。输出 161 × 161 顶点。`ledge_pairs.py` 另用 32 对窗口补边角。岩檐下方有多值高程，使用独立的三角网和避障上界，不能压成一张地面高度图。
3. `matches35.py` 计算 150 对窗口。`register35.py` 固定相机中心后修正局部图像投影，8,787 条约束参加配准，留出网格的 1,511 条约束中位误差由 0.541 降至 0.199 像素。`bank35.py` 汇合斜视和正射图。草丘的 32,813 个候选观测覆盖 1,118 格，只有 60 格有多对支持，主体来自 83 和 84。沿步道边界逐步回到原地形。
4. `83` 与 `84` 为 Joe deSousa，`35` 为 Thomas Heins，`68` 为 Simon Strehl，`114` 为 Nicholas Kampouris。黑白照片提供几何约束。草丘正面颜色取 83 与 84，背面补入 2021 年正射图。`23`、`106`、`137` 不参加草丘局部拟合，部分照片在其他地物或开发复查中用过。素材编号、作者与署名以[索引](../compare/sources.json)为准。

以下按依赖顺序重算局部区域。只在原始匹配文件缺失时用 `MATCH_PYTHON` 指向独立匹配环境中的解释器。原图或裁切范围变动后需重算受影响的配对和 `work/shelves35/complete.npz`。命令会更新外部目录里的中间结果。

```sh
python "$B/natt/rebuild.py" --offline
# 缺失上游配对时先重算这一步
PYTORCH_ENABLE_MPS_FALLBACK=1 "$MATCH_PYTHON" "$T/ties.py" --device mps
python "$T/rig34.py"
python "$T/correspond.py"
python "$T/relief34.py"
python "$T/observers.py"
# 缺失局部配对时重算这两步
PYTORCH_ENABLE_MPS_FALLBACK=1 "$MATCH_PYTHON" "$S/matches35.py" --device mps
PYTORCH_ENABLE_MPS_FALLBACK=1 "$MATCH_PYTHON" "$S/ledge_pairs.py" --device mps
python "$S/register35.py"
(
  export ICELAND_SOD_EDGE=1
  python "$S/ledge35.py"
  python "$T/pigment34.py"
  python "$T/mantle34.py"
  python "$T/field34.py" 4 156
)
node "$T/survey.cjs" work/shelves35/current --shelf
python "$S/bank35.py" work/shelves35/current
```

`ICELAND_SOD_EDGE` 只用于补岩壁和训练 `models/sod35`，避免覆盖南岸原拟合。`work/shelves35/sod` 中的 `sod.json`、`sod.webp`、`sod-cover.json`、`sod-ground.webp`、`sod-field.json` 为一组。`work/shelves35/terrace35.json` 与 `terrace35.webp` 为草丘一组。先比较几何、纹理和多个视角，再成组替换 `web/iceland` 里的同名文件。若修改了瀑唇和入水口，还要在 `K` 运行 `node "$B/brink-scan.cjs"`、`python "$B/brink_current.py"` 和 `node "$R/tests/iceland-inlet.cjs"` 核实入水覆盖。

### 复查结果及其限制

下表按 `evaluate35.py` 验证静态表面。沿一个机位的视线取首个不透明交点，投影到另一个机位。这里比较南岸前后两次草丘拟合，数字为相差小于 10 像素的比例。遮挡、雾、不同光线和配准偏差都会影响结果。

| 照片对 | 对应点 | 调整前 | 调整后 |
| --- | ---: | ---: | ---: |
| 83 → 84 | 3,918 | 79.76% | 94.97% |
| 84 → 114 | 440 | 65.91% | 62.27% |
| 35 → 23 | 102 | 78.43% | 74.51% |
| 35 → 137 | 154 | 6.49% | 71.43% |
| 合计 | 4,614 | 75.96% | 90.62% |

合计中位差从 2.29 降至 2.10 像素，90% 分位从 138.65 降至 9.55 像素。靠近外侧岩角的独立检查另见 `ledge35.py`。在 68 → 137 的 535 个点上中位差由 11.22 降至 6.77 像素。另一次跨南岸的比较用 14,485 个点，首个交点投影到 10 像素以内的比例由 59.59% 升至 95.73%。这些样本有重叠。

南岸高斯局部拟合初始化 51,572 个，156 轮后保留 38,503 个。保留视角 137 的细节相关系数从 0.141 升至 0.181，PSNR 从 26.01 降至 25.83 dB。游戏里在 0、0.46、0.78、1 四种叠加强度间比较后选 0.78。相对关闭高斯，四个机位的细节相关性都升高，68 的 PSNR 从 23.56 降至 23.01 dB，其余三个升高。高斯补充岩纹，仍可能改变局部亮度。南岸两道跌坎另取 48 帧核对明暗分布，68 和 137 的局部灰度绝对差从 59.21、28.58 降到 38.38、21.22。实拍中的单个泡沫或水丝无法跨拍摄日对应。

```sh
# 前几版网格存在时，可以按实际保存的阶段重算
python "$S/evaluate35.py" work/shelves35/before work/shelves35/tuft5 work/shelves35/current
python "$T/assess34.py" work/tides34/before work/shelves35/current
python "$S/ledge35.py" work/shelves35/tuft6 work/shelves35/current
# 最终包的着色器与窗口检查不需要历史网页
node "$B/slot33/contacts.cjs" "$HTML" work/shelves35/slot-final
ICELAND_SLOT_GPU="$K/work/shelves35/slot-final" node "$R/tests/iceland-cascade.cjs"
node "$B/rollers35/contact.cjs" "$HTML" work/shelves35/upper-final
python "$B/rollers35/validate.py" work/shelves35/upper-final
node "$V/windows.cjs" "$HTML" work/shelves35/window-difference.json
```

## 双瀑水面与飞行避让

[水位剖面](../../../web/iceland/pool-stage.js)用实拍 32、99、100 和 135 的上潭砾石出露范围以及 137 的下潭前滩作约束。没有水尺读数。下潭大水时水面随河弯向东北倾斜，泡沫从真实网格上的落水点沿流速场输送，先在北岸消退。上潭南侧第二道水帘的离散飞沫由 [fall-spray.js](../../../web/iceland/fall-spray.js) 生成。

`node tests/iceland-ramble.cjs` 检查三档水位的阻水区、出水口两侧外沿是否埋入地形，以及换档后能否回到原样。另在项目根目录运行下列命令，读取**渲染后的水面**。命令的最后两项分别为要检查的水量序号和各档采样次数。工作目录放在项目外。

```sh
node scripts/iceland/reconstruction/south36/outlet.cjs 我们的家.html "$CAPTURE_ROOT/outlet" 012 96
```

程序离线打开本次标准版，用 [WebGL2 顶点回读](gpu-channel.cjs) 比较上潭东 14 至 40 米、下潭东 58 至 94 米的动态水面与同一水平坐标的飞行高度下限。只有竖直移动的水面适合此检查。`.ground` 单独存地形高度，`.floor` 存每个顶点的飞行高度下限，`.pos` 依次存 96 次计算的东、北、高，单位米，均为 Float32。`clearance.json` 记录最接近的坐标与时刻、越界数量、上潭两侧最外一列的最小埋深和下潭东 60 到 66 米、北 1 到 14 米的动态高程增量分布。看最外一列时以 `uv.y` 的绝对值为准。计算不包括自由落体的水帘或雾滴。

## 录屏和离线审片

步行版的 `CAPTURE_ROOT` 指向本轮外部工作目录。`before.html` 是加入步行功能前的本地标准版，`airRef/Caio-344769{20,24,25,28}.mp4` 是四条 3840 × 2160 无声原片。`aerial.cjs` 仍沿用早期目录约定，可在 `airRef` 内用相对软链接指向这四个文件。`reference/`、`cabins/refs/`、`cabins/south/refs/`、`airRef/` 的本地照片及帧名见 [walk-viewer.cjs](../compare/walk-viewer.cjs)。经营方照片仅供比对，不进入游戏压缩包。

```sh
R=$PWD
B="$R/scripts/iceland/reconstruction"
V="$R/scripts/iceland/compare"
node "$V/street-shots.cjs" "$CAPTURE_ROOT/before.html" "$R/我们的家.html" --fetch
node "$V/capture.cjs" old "$CAPTURE_ROOT/before.html" bar walking reserve flight walk-film
node "$V/capture.cjs" new "$R/我们的家.html" bar walking reserve reserve-autumn flight autumn walk-film
(
  cd "$CAPTURE_ROOT/airRef" || exit 1
  I="$PWD" node "$V/aerial.cjs" "$CAPTURE_ROOT/old" "$CAPTURE_ROOT/new" "$CAPTURE_ROOT/watch/videos" CDAB
)
export DEPTH_SO="$CAPTURE_ROOT/replay-depth.so"
python3 "$B/compare.py" --air "$CAPTURE_ROOT/airRef" "$CAPTURE_ROOT/old" "$CAPTURE_ROOT/new"
python3 "$B/compare.py" --air "$CAPTURE_ROOT/airRef" --hold "$CAPTURE_ROOT/old" "$CAPTURE_ROOT/new"
```

将 `review`、`trek`、`deck`、`cascade`、`overland`、`village`、`ring`、`coast` 的录屏和时刻 JSON 按脚本中 `src` 命名放进 `delivery/` 后，`node "$V/walk-film.cjs"` 输出剪辑和双画面对照。两边的 `bar` 任务还会各存一份 `Shore/survey.mp4`。`node "$V/walk-film.cjs" --shore-only` 只制作《贴水复飞与两潭浅滩》，合成前检查两版相机、时钟、水量和帧数。低机位用来查水线与三角面交界，不能代替自由驾驶的录屏。`node "$V/walk-film.cjs" --porch "$BEFORE_DOOR" "$AFTER_DOOR"` 单独生成半速的回门对照。两个变量分别指向含有 1280 × 720 的 `trek.mp4` 和配套 `trek.json` 的两个录制目录。按「沿原梯回屋」的记录定位，视角和步速会有差别。

各条步行录屏都用当前网页的鼠标和键盘控制。`village` 沿村西海岸返回，`ring` 在马场手选落点后绕行，`coast` 留下飞屋并从小镇走到双瀑，在回程用 B 回到楼梯口。`street-shots.cjs` 会校验 31 张街景原片的 SHA-256，再在两版游戏中用同一组镜头渲染。两个网页参数分别可用 `-` 跳过。只复查本地原片时去掉 `--fetch`。

`deck` 通过地图标记「上瀑石滩」，绕到两级踏步的入口，走到前沿按 C、J，在晴昼连续拍三档。录像和 JSON 用 `钢台前沿与三档水量`，`deck-0.png`、`deck-1.png`、`deck-2.png` 分别对应 `上瀑石滩 · 枯水.png`、`上瀑石滩 · 常水.png`、`上瀑石滩 · 丰水.png`。运行 `node "$V/capture.cjs" old "$CAPTURE_ROOT/before.html" deck` 重放旧版枯水。`bar` 另按实拍 32 的机位渲染，这个位置高于现在的游客眼高。

`cascade` 沿南岸走到下瀑步道，按 C 用慢门拍常水，再用 J 切换即时快门拍白昼和春雾的丰水，再拍枯水。把录像和 JSON 的文件名改为 `下瀑步道与三档水量`，将 `cascade-0.png`、`cascade-1.png`、`cascade-2.png` 和 `cascade-spring.png` 分别保存为 `双瀑近景 · 枯水.png`、`双瀑近景 · 常水.png`、`双瀑近景 · 丰水.png` 和 `双瀑近景 · 春雾.png`，一并放进 `delivery/`。用 `node "$V/capture.cjs" old "$CAPTURE_ROOT/before.html" cascade` 在旧版重放同一站位、焦距和水量。春雾只在新版提供。审片工具按记录核对同一次步行的角度、眼高、快门天色和分辨率。旧版对照一律保留同天色的画面。

两次钢台转身的对照分别用 `node "$V/walk-film.cjs" --pan "$BEFORE_ENTRY" "$AFTER_ENTRY" entry` 和 `node "$V/walk-film.cjs" --pan "$BEFORE_RETURN" "$AFTER_RETURN"` 生成。输入目录各含同次实录的 `deck.mp4` 和 `deck.json`，分辨率 1280 × 720，30 帧每秒。前一组从「三层步道」前 0.34 秒开始，后一组从「返回上层」前 0.30 秒开始，均截四秒做四倍慢放。相机沿各自实走的步幅和角度移动。生成的 JSON 记录各自从标记时刻起算三秒内，动画回调间隔超过 66.7 毫秒的事件。`holds` 超过 100 行后只保留连续重复至少两帧的情况，不能由它反推所有独立采集帧数。

录制 `trek` 时按 O 保存一张来自步行机位的原图。把同一轮的 `trek-vista.png` 和 `trek.json` 放在 `delivery/` 里，分别命名为 `山瀑同框.png` 和 `北岸徒步与回家.json`。再运行 `node "$V/capture.cjs" old "$CAPTURE_ROOT/before.html" vista`，只在旧版重放本次停步的镜头。新图读原始 PNG，检查分辨率、快门记录及取景前后位置。复拍使用录屏环境的默认身高 165 厘米，时间、光照及水流相位与实拍可能不同。

`node "$V/walk-viewer.cjs"` 引用本轮完整检查片、原片帧及素材索引，需要保留相应相对路径。`node "$V/check-viewer.cjs"` 在断网状态下分别检查桌面、390 和 320 像素宽度的相册。旧版的 `make-viewer.cjs` 仍可用于以前的工作目录。

[录屏器](../record.cjs)走真实菜单与键盘操作，按 Chrome 合成器时间戳重采样到每秒 30 帧。`CAPTURE_HW=1` 使用 macOS 的 VideoToolbox。`LOCAL_AUDIO=1` 只录游戏声音。`pilot.cjs` 的自由驾驶段只有画面与按键轨迹。`survey.cjs` 按配准相机固定飞行时间单独绘制，允许走到飞屋无法抵达的岩壁或门廊旁。固定机位对照不作为游玩帧率证明。

`trek` 和 `overland` 还保存浏览器绘制时钟 `animation`。`animation.maxMs` 是两次页面动画回调的最大间隔，单位毫秒。`animation.tasks` 只计浏览器报告的主线程长任务。`worstGap` 是 Chrome 送出屏幕采集帧时的最大间隔，单位秒。三者取样起点可能相差一帧。结论需按实际时间段核对。

```sh
for track in review trek overland; do
  LOCAL_AUDIO=1 CAPTURE_HW=1 CAPTURE_WIDTH=1280 CAPTURE_ROOT="$CAPTURE_ROOT/movies" \
    node "$R/scripts/iceland/record.cjs" local "$track"
done
```

```sh
export CAPTURE_HW=1 CAPTURE_WIDTH=1920 CAPTURE_FILE="$HTML"
for track in home summit pasture window; do
  LOCAL_AUDIO=1 CAPTURE_ROOT="$K/cockpit" node "$R/scripts/iceland/record.cjs" smooth "$track"
done
LOCAL_AUDIO=1 CAPTURE_ROOT="$K/cockpit" node "$R/scripts/iceland/record.cjs" final aurora
CAPTURE_WIDTH=1440 CAPTURE_ROOT="$K/cockpit" node "$V/pilot.cjs" final "$HTML" wide
export CAPTURE_ROOT="$K"
node "$V/capture.cjs" release "$HTML" sites fullframe gallery photos reserve reserve-autumn flight autumn
# 仅当旧包和旧版相机数据齐全时
node "$V/capture.cjs" legacy "$K/base/old.html" legacy-gallery
python "$B/compare.py" base/photos release/photos
python "$B/compare.py" --hold base/hold release/hold
python "$B/compare.py" --hold --autumn release/holdFall
node "$V/aerial.cjs" base release watch/videos CDAB
python "$V/catalogue.py"
node "$V/check-catalogue.cjs"
node "$V/highlights.cjs"
node "$V/make-viewer.cjs"
node "$V/check-viewer.cjs"
```

另需保留 `base` 里的初版定点图和轨迹、`farm` 相册、`refs/native` 和 `work/tides34/real` 的原片，以及 `make-viewer.cjs` 所列的局部同轨录屏。`aerial.cjs` 检查 29.97 fps 航拍的解码序号和关键帧时间，按统一的 30 fps 时间基准排列四格。`highlights.cjs` 把 14 段实录与静帧剪成 80 秒，声音另取录屏内的风和水。影片与对照页仅供本地审片。`watch/教会山·实景对照.html` 的图片内嵌，影片和索引使用相对链接，单独拷贝网页会丢失播放文件。原片、旧版网页、模型中间件、录屏和比较页不进入 Git。

