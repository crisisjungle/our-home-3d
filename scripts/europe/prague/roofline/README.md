# 从小城桥塔沿 Mostecká 望向城堡

实拍对照取 2017 年 4 月 Uoaei1 的桥塔全景，另用 2016 年 7 月 A.Savin 的广角照片复核。原图页、许可与逐图改编记录见 [CREDITS.txt](../../../../web/europe/prague/roofline/CREDITS.txt)。两张照片都参与了构件辨认。机位拟合和下表中的四个前檐峰点分开计算。

| 机位 | 缩图 | 相机拟合点 | 拟合 RMS | 四个前檐峰点 RMS | 峰点最大偏差 |
| --- | --- | --- | --- | --- | --- |
| 2017 V29 圆柱 | 1920 × 731 | 21 | 4.10 px | 1.67 px | 2.26 px |
| 2016 V20 广角 | 1920 × 1200 | 21 | 2.44 px | 1.60 px | 2.17 px |

两图都用钟塔与穹顶星芒、山墙、檐口、六座烟囱的石帽和斯特拉霍夫双塔定位。2017 的拼接全景以视线的水平角存横坐标。同一组点若用平面透视，均方根误差为 18.09 像素，最远偏差 74.08 像素。换算到图册的 1440 × 548 展示尺寸，圆柱拟合误差为 3.08 像素。左侧另外八点以 1920 宽复查，误差从 22.18 降至 0.91 像素。四个前檐峰点和这八点均未用于求相机。旧 19 点、12 点方案保留在 verify.py 作历史基线。右下露台有约 9 至 12 像素的水平差，保留地籍边角。

`projection.py` 负责投影和逆射线。IPR 模型把塔廊封为实体，实拍模式保留 3.4 米近裁面。`lens.js` 用同一束视线采样 HDR 缓冲中的颜色和深度，`album.js` 退出后清除柱面参数、恢复普通近裁面并沿视线走出 3.45 米。对照取景外的飞行全程用透视。V29 天光取自同一张照片中未被建筑和树遮挡的 386,173 条方向，按方位角和高度角分格统计。未拍到的天穹用附近光色平滑延展，离开桥塔或换到夜晚渐退。日间图没有提供夜间灯位。

## 后院高窗

77503 面向塔廊的六组窗按两扇各三格建窗框、横档和玻璃。遮挡的部分只延续可见窗格尺寸。三只通风口和右侧阁楼洞口按原片落位。复核时固定 V29 生成的三维窗框，在 V20 的 26 个可判角点上测投影，修正广角相机后由 5.84 降至 1.09 像素。窗角未用作 V20 机位控制点，这一检查仍与同处实拍有关，不能外推到其他屋顶。

## 网格与材质

- IPR 77503 的 17 块屋面保留原有檐口。按实拍复原 11 处大小老虎窗、采光顶、天窗、7 组烟道与 27 个管口。以实物细杆替代误识别为实心凸台的挡雪栏。
- 另六栋沿用各自 IPR 俯投颜色。77974 的中央屋脊按 2023 年横断面中位数 29.354 米更新，两侧各 4 扇低窗。78103 低矮金属顶盖有 9 座，77777 有 5 处双窗。
- 七栋替换 245 个斜面三角形，另退出旧附件 270 面和旧脊瓦 52 面。原市政轮廓留在测高数据内。屋面与高窗使用 5 个绘制批次、17,308 个三角形，按各栋编号另组拾取数据。普通街道与庭院不加地形。
- V29 中 77503 的平瓦宽和沿坡节距约为 0.1775、0.3055 米。77974 的凸瓦只提取明暗，按 2023 年正射纹理周期在 77974 与 78053 朝街的对应坡面使用，宽和沿坡节距约为 0.242、0.329 米。两者各用连续 30 × 8 片的重复样本。未逐片定位瓦缝、裂纹和遮挡后的背面，旧航片的曝光、年份和镜头畸变仍影响局部精度。

## 复核

在项目根目录运行，Python 采用既有布拉格环境。相机、网格、离线浏览器检查都不需要联网。浏览器输出目录须位于仓库以外。

```sh
src="$PWD/scripts/europe/prague/roofline"
web="$PWD/web/europe/prague/roofline"
run="/tmp/ai-runs/home/europe/$(date +%F)/prague/roofline"
mkdir -p "$run"
python3 -B "$src/registration.py" --output "$run/views.json"
cmp "$run/views.json" "$src/views.json"
python3 -B "$src/verify.py"
python3 -B "$src/projection.py"
node "$src/check.cjs"
MLDIR="$run/registered" node "$src/review.cjs"
```

`check.cjs` 校验四个前檐峰点确为网格顶点，核对替换掩码、无退化面、两种城市模式下的 286 条测高射线和 10 处街道净空。浏览器脚本拍摄 19 个画面，包括两个实拍机位、一个旧相机基准、两条原有飞行路线和局部日夜视图。

重新制作纹理时，把 8623 × 3281 的 V29 原图放入临时目录的 `tower/l29.jpg`。脚本先检查原图 SHA-256。IPR 下载沿用布拉格缓存，仅抽取两块局部剖面。工作目录中已有缓存和高程文件时可略去 fetch。

```sh
cd "$run"
python3 -B "$src/ipr.py" fetch
python3 -B "$src/ipr.py" measure
python3 -B "$src/ipr.py" pack courts.webp
python3 -B "$src/details.py" tower/l29.jpg detail.webp
python3 -B "$src/tile.py" tower/l29.jpg bobrovka.webp
python3 -B "$src/tile.py" tower/l29.jpg roll.webp --convex
python3 -B "$src/daylight.py" tower/l29.jpg daylight.bin
python3 -B "$src/eaves.py" tower/l29.jpg eaves.json
for file in courts.webp detail.webp bobrovka.webp roll.webp daylight.bin eaves.json
do
  cmp "$file" "$web/$file"
done
```

## 露台、夏季机位和街面

77513 后院塔楼沿 2009 城市面保留原墙角，平面标尺用 2023 剖面估得 7.43 × 7.37 米。露台底标高 25.23 米，女儿墙 26.41 米，伞尖 28.352 米。2016 年的撑伞和 2023 俯视用于定位中心，2017 与 2025 冬季的收伞和 52 段压顶用于细节定位。网格按收伞状态制作。10 组植物的树冠高度另在夏季片中检查。屋面构件和植物必须参与拾取，保留 28 条射线回归。

| 机位 | 画幅 | 位置约束 | 误差 |
| --- | --- | --- | --- |
| 2019 年 8 月 V0 · roof19 | 960 × 1444 | 塔顶、烟道、钟楼和沿街路灯等 20 点 | 均方根 2.034 px，最大 4.007 px |
| 2016 年 7 月 V20 · roof16 | 1440 × 900 | 21 点，含主点偏移 | 均方根 1.83 px，最大 4.957 px |
| 2016 年 10 月 E2 · e2 | 1200 × 800 | 路口、银行和三拱，另查 17 点 | 复核均方根 3.638 px，三道拱 4.857 px |
| 2012 年 9 月 U0 · u0 | 1200 × 900 | 同一广场，另查 18 点 | 复核均方根 4.726 px，三道拱 3.293 px |

E2 和 U0 的匹配只约束共同墙面。用 521 组对应关系转换上层窗线，`square.py` 联合拟合机位和立面。表中复核点来自同一批照片，经过人工选点与回看。272/1 三个观察方向的风向标误差约 1.10、2.03、3.37 px，其中 V0 在宽 1920 px 量取。四扇老虎窗的檐峰在 U0 仍有 14.77 px 均方根偏差。东侧穿廊测 297 条开口射线，1,666 条拱腹射线。银行的四层圆窗和阳台按剖面和两图边缘复核。俯看屋面时须检查市政网格、原有瓦脊和 `surveyRelief` 三组，不能仅靠加厚新瓦掩盖穿插。

V0 南侧石板前后两段分别用 0.971 × 0.900 和 0.967 × 0.940 米，合计约 112 平方米。两段各用 12 个交点，另外 5 点和 4 点偏差 2.18 和 1.10 px，复查也参与分段选择。北侧铺面约 61 平方米，单格约 0.447 × 0.446 米，33 个交点，另 4 点复查 0.90 px。E2 路口以 36 道横缝定方向和节距，12 道另查，地面均方根 16.4 毫米。沿行车道裁切后共 365.372 平方米，节距 169.3 毫米，127 段白漆，纹理原片来自同一路口。用 `lane16.json` 只在 E2 取出 39 个旧面并补回裁开的边缘，其他日期恢复完整的 846 个原面。计量只覆盖可辨路缝和复核范围，未证明每一道石缝、纹理或磨损位置一致。

V0 的人群以可见鞋底及遮挡估位为准，33 人沿闭合路径移动，94 人等待。实拍对应的时间为 6.73 秒，127 处脚点投影均方根为 3.24 px，最大 18.70 px（原图宽 1920）。同一姿势最近两次出现从 1.03 米拉开到 8.55 米，同一模特不同姿势仍会重复。E2 的 24 人、U0 的 12 人和 8 名露台客人另用各自数据。`park19_check.cjs` 逐帧切换日期并检查三组车辆的 84 个车轮。轮胎和路面的交叠为 9.49 至 12.35 毫米。E2 黄色车的轮盖、后灯及漆面贴图取自同辆车，未保留牌号。车体及内侧玻璃、亭檐、拱后阴影、伞下座位和步态有估计。

## 桥塔前景

地图的「小城红瓦」第 21 号视角对应 `lens48.json`，按 R 可比较 2019 年 8 月 17 日的两座山墙。此处是桥塔长焦原片 5571 的局部。进入对照时使用有偏移的视锥，退出后朝同一方向离开塔墙 3.45 米。与 5570 共用 2019 年的街面、投影亮度和人群。22 至 26 是五个自由飞行近景。

| 建筑 | 现场约束 | 处理与边界 |
| --- | --- | --- |
| 47/16，77513 | S95、V1、V29、2023 剖面 | `house16.js` 和 `roof47.js` 分开处理街墙和有两条谷线的山墙。东西坡各自拟合 5,096 与 4,765 点，样本内高程偏差中位数 3.6 和 4.5 毫米。用楼下另三窗检验横向间距，412 像素宽时 RMS 从 25.4 降至 5.2 像素。檐高由 21.96 校到 20.792 米，门槛仍是 7.51 米。东坡可见九排瓦，三排挂件有 5、4、4 个。西坡瓦纹以同栋为参照。 |
| 48/14，77698 | S150、V0、V1、V29、2023 剖面 | `moss.py` 分成 60 厘米方块。22,756 个瓦面样本拟合六条横截曲线，另 6,062 点检查。绝对误差中位数 4.60 毫米，90 分位 19.61 毫米，最大 128.79 毫米。烟道和窗顶单独处理。三扇窗脊长 2.173、2.336、2.293 米，各自与沿脊测高折点相差 3.8、3.1、1.0 厘米。25 个挡雪挂件只放在图上能看到的下三排。山墙窗按实拍切开，玻璃背后没有实测室内。 |
| 49/12 和 50/10，77962 与 77921 | S151、S152、V0、V20、IPR | `forefield.py` 用实拍屋脊法向偏差复测，三段各保留四个端点，原片上 RMS 分别为 2.27、5.27、7.67 像素。五组烟道有八个凹孔。八格天窗的投影约差 3.65 像素，单格检修窗在保留测高约束时约差 13.8 像素。内院的 2016 年旧墙只在夏季对照显示。 |
| 52/6，78089 | S153、V20、IPR | `eaves52.py` 记录凸起面板和单瓦宽度。保留 2009 檐口，屋脊以 V20 为主。面板位置 2023 测高约 20.6 米，2016 解约 20.2 米。照片上边缘之外的街墙用本栋线脚延伸，最高点按剖面约 20.70 米。 |

### 照片登记、三维投影和颜色

- 视图间登记使用 5570 和 5571 两张照片。1,640 组 SIFT 配对中 1,532 组符合整图单应，483 组在前景。另一次计算将右下角完整区域留出，其 81 对中 74 对误差小于 1.5 像素，中位数 0.532 像素。该数只衡量两张照片。
- 将 3D 构件投回 5571 才能检查屋檐和窗角。原片按 `[1242,2286,1920,2864]` 裁出 678 × 578。11 点拟合 RMS 为 13.02 像素，另 7 点复查 10.76 像素，最大偏差在右下檐角，约 26.33 像素。复查点没参与相机求解，但用过同一建筑的照片建模。瓦缝、窗面背光和构件厚度仍有推定。
- `roof_colours.py` 以原片像素框提取区域平均 RGB，再对每个通道取绝对差并平均，标度 0 至 255。V0 的 16 块从 34.479 降至 3.104，V29 的 9 块从 28.667 降至 9.370，V20 的 5 块从 42.867 降至 5.600。V29 第一个烟帽上缘混入背后的瓦，单个通道仍可差 52。加 `--pair` 只看 49/12 和 50/10 两栋，V0 的 13 块从 31.462 降至 4.564，V20 的 19 块从 68.368 降至 4.982。这些区域参与调色，无法用来推算整片屋面的准确率，色差也不衡量瓦缝对位。
- `check.cjs` 通过真实网格与测高接口交叉检查。旧板面和实体窗盖同时退出可见与查询集合。檐口转入街墙，门槛保持不动。内院遮阳伞的展开、折叠状态共用材质和查询索引，用 `corner_check.cjs` 检查。更改城市地块、拟合数据或图册次序后先核对原编号与角点。

### 重建和回归

沿用上面的目录及三张原片，V0 放在 `tower/v0.jpg`，V1 放在 `tower/v1.jpg`，V20 放在 `tower/l20.jpg`，另备 `tower/v5.jpg`、`../mostecka/e2.jpg` 和 `../mostecka/u0.jpg`。需要 NumPy、SciPy、OpenCV、Shapely、Pillow、cwebp、Node、Playwright 及 Chrome。原图和反射探针只放到临时目录。脚本在仓库根目录启动。

```sh
root="$PWD"
src="$root/scripts/europe/prague/roofline"
web="$root/web/europe/prague/roofline"
cache="/tmp/ai-runs/home/europe/$(date +%F)"
run="$cache/prague/roofline"
out="$run/checks/measure"
export PYTHONPATH="$src:$src/..:$root/scripts/europe/ambulatory"
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1
mkdir -p "$out"
(
  cd "$run"
  python3 "$src/attic.py" "$out"
  python3 "$src/hearth.py" . "$out"
  python3 "$src/shed.py" "$out"
  python3 "$src/moss.py" "$out"
  python3 "$src/forefield.py" . "$out"
  python3 "$src/eaves52.py"
  python3 "$src/lens48.py" "$out" "$out/lens48.json"
)
cmp "$src/lens48.json" "$out/lens48.json"
for a in attic.json hearth.json hearth.webp loft.webp shed.webp moss.webp moss.json forefield.json summer.webp saffron.webp
do
  cmp "$out/$a" "$web/$a"
done
python3 "$src/corner.py" "$run" --out "$out/corner.json"
python3 "$src/corner_texture.py" "$run" "$out/corner.webp"
python3 "$src/angles.py" --cache "$cache" --output "$out/angles.json"
cmp "$src/angles.json" "$out/angles.json"
python3 "$src/summer.py" "$cache" "$out"
python3 "$src/square.py" --photos "$run/../mostecka" --check
python3 "$src/crossing.py"
python3 "$src/square_cast.py"
python3 "$src/park19.py" "$out"
cmp "$out/park19.json" "$web/park19.json"
node "$src/park19_glass.cjs" "$out"
python3 "$src/park19.py" "$out" --glass
node "$src/street.cjs" "$out/survey19.bin"
python3 "$src/walk19.py" "$out" "$out/walk19.json"
python3 "$src/stones16.py" "$run/../mostecka/e2.jpg" "$out"
python3 "$src/../mostecka_stones19.py" "$out"
for a in corner.json corner.webp summer16.bin summer19.bin walk19.json
do
  cmp "$out/$a" "$web/$a"
done
for a in paving19.bin paving16.bin lane16.json survey16.json road16.webp signBack.webp gelato.webp quarter16.webp
do
  cmp "$out/$a" "$web/../mostecka/$a"
done
for a in check.cjs corner_check.cjs cast19.cjs park19_check.cjs displays_check.cjs oriel_check.mjs square_check.mjs ../mostecka_arcade_check.mjs
do
  node "$src/$a"
done
```

更换实拍时，先核对许可和 SHA-256。只有确实要更新拟合结果时才给 `square.py`、`crossing.py`、`square_cast.py` 和 `cast19.cjs` 加 `--write`。车窗反射依赖显卡和 Chrome 版本，需同时检查取景方向、相邻镜头和材质。视图编号由 `scripts/europe/pairs.cjs` 与 `web/europe/journeys.js` 共享。最后运行 `verify-mostecka.cjs` 和 `tests/europe.cjs`，重建对照页。
