# 子午线与米兰西入口铺地

场景从 `web/europe/inside/aisles/meridian.js` 调用 `meridian/instrument.js`，地面由 `inside/inlay.js` 在首跨调用 `meridianField`。重建从南端六角板的测点 I 开始，向北为 D，向东为横偏。I 的教堂坐标为 X = 7.061216，Z = 26.35554。旧入口继续导出 `brassLine`、`installMeridian` 和 `meridian`。

## 尺寸和图像

- `measurements.json` 登记 [Monti 复测](https://arass-brera.org/documenti/meridiana-del-duomo.pdf) 的米制距离。第 61 页图 2.11.1 朝右为北、下方为东，图中向下记负值。在 `stations` 中每项依次为距 I 的米数，以及图 2.11.1、2.11.2 的毫米读数。第 52 页给出的 I–F 向东偏转 7 角秒。只有轴线有这些高程，向两侧接入平整的原地面。F 后至北墙的 1.212 米沿用 F 处的高程。
- `profile.js` 按相邻实测值插算，`paving.js` 沿实测点、星座边缘和石纹接缝把地板分开。狮子和双子共用 D = 11.21 米的交界。第 58 页的入宫点表与第 60 页用于估计光斑大小的理论距离有数厘米差异。巨蟹到狮子的 1.58 米间距还受到 Alaexis 实拍约束。孔径 25.2 毫米是拱顶的采光孔。两个 1 毫米的地面测量孔分别设于 D = 0 和 53.858 米。
- `blocks.py` 用两张实拍制作 `dialStone.webp`。Alaexis 画面中铜带两旁有巨蟹、狮子和双子。金牛与室女由反方向拍摄的 Kamaras 原片补齐，透视较远，石板原始像素有限。北墙摩羯座保留在旧的 `aisles/north.webp`。天秤、白羊、射手与水瓶由 2006 年实拍与复测图共同约束。天蝎、双鱼只有示意图。详见 [素材归属和限制](../../../web/europe/inside/meridian/CREDITS.txt)。
- 进入子午线固定视点时，调用 `room.resetMeridian()` 可将下一帧设为实拍的起始时刻。实拍对照使用固定时刻，实时漫游使用连续时钟，切换时重置避免跳时。初始光心相对铜线西偏 232.23 毫米、距狮子与双子交界向南 93.65 毫米。约 129.6 秒后光心落上铜线。演示使用固定的 2024 年 5 月 21 日照片，时间不与设备同步。太阳赤纬在短时间内保持不变。拱洞以光口和金属环表现，未切开模型外部的屋面。
- 实拍对照用 `pairs.json` 和原第 67 视点。漫游的五个补充视角列在 `views.json`，依次为第 198 至 202 视点。对照相机含横滚、主点偏移和照片视场角，普通漫游保留较宽的观察距离。

## 天秤至水瓶的六块嵌板

[Due passi 的两张现场照片](https://www.duepassinelmistero.com/Duomo%2Cmeridiana%20del.htm)分别为 `interno-meridiana--7.jpg`（200 × 150）和 `interno-meridiana-4.jpg`（429 × 322）。以每对石牌的 8 个角点求单应变换，保留原有 173.3294 × 265.0904 毫米的模型尺寸、牌位和 14.4 毫米铜线。角点投影均方根偏差为 0.44 与 0.99 像素。两张图各取 3 个未参与配准的铜线中心点，偏差为 0.54 与 1.00 像素。天秤旁东侧石带的 4 个缝心落在白羊交界以南 191–195 毫米处，取 193 毫米。缝止于黄铜，西侧白羊板上不加线。

`arrises.py` 把 11 处圆点、花瓣和石框量回地面，求出 `measurements.json` 的 `inlayFields`。各项依次是距 I 的米数、纹理在交界处的横纵坐标、南北与东西方向的双花重复长度。天秤东侧照片纵深很浅，局部按正方格推算。射手两侧均可辨识黑底团花与嵌石，分别解算两个方向。每组只延续至该跨既有的围带，界内照片未覆盖处仍为外推。另留 6 处特征不拟合，直线只比较法向。天秤组 4 个坐标的均方根偏差从 367.3 降到 17.0 毫米，最大 31.0 毫米。射手组 6 个坐标从 608.8 降到 20.6 毫米，最大 25.2 毫米。数值由照片和既定石牌大小换算，不能当成现场测量精度。

`tavolette.svg` 取站在铜线西侧向东观察的方向，左北右南。实拍可见白羊的日期在左下，狮子在右上。六块按同一排列，数值依据 Monti 第 57 页。该页讨论拟铺设的石板，未提供现状近照。天蝎与双鱼、其余四块的局部刻线和字形仍是推定。图上的星座名称与解说未作为石上文字。`tavolette.cjs` 从既有狮子照片取无字石纹，六块占用 672 × 1408 贴图上方的 672 × 672 区域。借用 `dialStone` 的空白边带作第二张图的采样地址，保留原图、同一地面批次和反射。北段白石与金属沿用重复取样，3.36 米与 2.90 米仅为无实拍覆盖处的纹理周期。镜像取样使相邻段的亮暗连续，并让射手近旁落在较浅的白石段。

这两张照片也参与了轮廓重绘。在每块内缩 6 毫米的区域，按各自灰度第 6 和第 82 百分位的中点分割深色嵌石。天秤、白羊、射手、水瓶的交并比分别从 0.480、0.609、0.415、0.415 变为 0.662、0.667、0.615、0.567。此检查只衡量四块轮廓与原照的吻合，不能证明石纹、实际色温或未入镜部分准确。

## 圣嘉禄门前的扇贝与两条入堂路径

用 [scallop.json](scallop.json) 记录两幅 900 × 1200 对照图的地面投影。横坐标为相对铜线的东偏，纵坐标为相对狮子与双子交界的北偏 d = D − 11.21 米。`doorway.py` 对照 `survey.py` 中的相机解、图像尺寸与 Kamaras 文件校验值。东偏 0.20 米、d = 0.70 米时，Alaexis 画面的横坐标已到 −9.2 像素，Kamaras 仍可见同一点。旧的矩形切换在此将红色扇贝截成了两段。

`tavolette.cjs` 只在东偏 0.191–1.470 米、d = 0–1.44 米内增补石纹，使用图集下方的 656 × 720 像素，两边各留 8 像素。依照两幅照片的投影边缘逐渐过渡，保留 Alaexis 的近处纹理。Kamaras 的可见部分按地面坐标重采样，白石颜色在北侧过渡到原图集。两图外沿用原有铺地。地面沿已有的实测横断面切分，首跨增加 6 个三角面。原有 1,240 个铜线与石牌三角面不变。完整内堂移除了 12 个三角面组成的额外金条。

`doorway.cjs` 在不加载图片的情况下组装完整内堂，检查 28 处贴图坐标、旧金条处 541 条射线、门内通行、展画与视线。两门从 x = 2.79 米到 40 米，按 1 厘米间隔核查通行，按 10 厘米间隔及旧金条处核对地面高度。仅在实测铜线轴上采用 Monti 的高程，两侧仍为插值。脚下的行走面沿用现有模型的零标高。

下列命令输出到独立临时目录。`--compare` 可依次传入修改前、后两个渲染目录，单独传入当前目录也可。两组需使用相同的 31 处视角和灯光。

```sh
scripts=scripts/europe/meridian
work=/tmp/ai-runs/home/europe/$(date +%F)/west-doors
mkdir -p "$work"
node "$scripts"/doorway.cjs
node "$scripts"/tavolette.cjs "$work/replay"
python3 -B "$scripts"/doorway.py --views "$work/views.json"
SANCTUARY_LENSES="$work/views.json" node scripts/europe/sanctuary/review.cjs "$work/current"
python3 -B "$scripts"/doorway.py --compare "$work/current"
```

在 d = 0.70 米处，俯视图沿东西方向取 481 个点，比较接缝两边各 1 像素的平均 RGB 差，原为 34.96，修正后为 5.62。Kamaras、Alaexis 两图中的测区分别有 340,606 与 96,762 像素。两图都曾用于制作，不作独立验证。其余机位检查斜看、低视角、反向、昼夜、其他星座、上拱与祭台，缺帧、空白或尺寸变化均会报错。

## 重建与验收

以下命令从仓库根执行。研究缓存不进入项目。Python 环境需要 NumPy、OpenCV、Pillow、SciPy。可先运行只读的相机、光心和几何检验。

```sh
cache=/tmp/ai-runs/home/europe
scripts=scripts/europe/meridian
python="$cache/tools/bin/python"
a="$cache/milan/aisle/floor17-1920.jpg"
k="$cache/milan/meridian/kamara.jpg"
"$python" -B "$scripts"/survey.py
"$python" -B "$scripts"/arrises.py
"$python" -B "$scripts"/disc.py "$a"
"$python" -B "$scripts"/wall.py
"$python" -B "$scripts"/field.py "$a" "$cache/reference/floor3L.jpg"
"$python" -B "$scripts"/hexagon.py "$cache/milan/gnomon/ref2-11.jpg"
node "$scripts"/check.mjs
node scripts/europe/aisles/check.mjs
```

`blocks.py` 在写完底图后会调用 `node scripts/europe/meridian/tavolette.cjs`，需要本机 Chrome 与仓库的 Playwright。仅调整轮廓时可单独执行后者。两者都会改写相应正式贴图与像素边界表，输入为 Alaexis 的 1920 × 2560 版本和 Kamaras 的 3456 × 4608 原图。与 `field.py` 使用的 1280 × 1707 观测图分开保管。

```sh
"$python" -B "$scripts"/blocks.py "$a" "$k"
node "$scripts"/review.cjs
# photos 目录保存上述两张 Due passi 原图，验收截图保持默认 960 × 750。
"$python" -B "$scripts"/silhouettes.py "$cache/milan/meridian/photos" "$cache/milan/meridian/qa"
"$python" -B "$scripts"/tone.py "$cache" "$cache/milan/meridian/qa"
```

`check.mjs` 检查 20,251 个位置只有单层地面、11 块星座石板的采样坐标、两处测孔和对照时钟切换。Chrome 检查包含三次从光心到针孔的射线、反射和通行。色调测试分别比较日照全帧、Kamaras 画面的近处地面及北墙刻纹区域。照片参与了贴图和相机的标定，像素误差只衡量这些视图的匹配程度，不能代替独立三维测量。
