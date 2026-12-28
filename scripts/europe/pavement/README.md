# 米兰大教堂室内石材与侧廊祭台

`web/europe/inside/inlay.js` 生成铺地。`pavement/index.js` 通过 `installPavement` 扩展原有地板材质，保留子午线光斑、遮光、法线和反射。图册的矩阵只读取模型的米制 XZ 坐标。每个花盘都在原有石面上，转身或贴地拍摄时没有额外悬浮面。

## 图册与来源

`build.py` 用各照片的固定相机把可见石面投回 y=0，按远近分配 texel。遮去柱脚、护栏、长凳与路人，按每张照片的石材亮部校色。外缘用限定幅度的光流与原镶嵌对齐，只调整过渡带。采样保留 16 像素余边，在分支前取得梯度。透明度 1 对应无贡献，255 对应原片覆盖。未知区域沿用既有铺地。

图册内的五张独立照片、`vescovi.webp` 与 `case.webp` 的裁区、作者、出处、许可见 [CREDITS.txt](../../../web/europe/inside/pavement/CREDITS.txt)。原图由 `plates.json`、`aisles/{north,west,altars}.json` 定位，重制前核对 SHA-256。照片来源包含不同时间的光线、反射和阴影。未从单张照片推断未拍到的花纹、背面或历史陈设。

|图册区|对照键|依据|
|---|---|---|
|floor14L、floor15L|shell、inlay|Zairon 中殿两张近景，1.8 m 节距|
|bay37|altar37|Dall’Orto 3487，Arcimboldi 纪念碑前|
|bay2|south2|Dall’Orto IMG 6926，Visconti 两柱之间|
|vescovi.webp|south3|Marco Bonavoglia，《Milano Vescovi》，南侧第三跨总主教名录前的花盘和墙边红带|
|bay35XL|tarchetta|Dimitris Kamaras，侧廊 V35，行人和鞋周围不采样|
|case.webp|altar6|Darafsh 165，铜柜、短装饰带及栏杆间未遮住的浅色石材|

## 几何校正

- V2 改用同一组相机同时约束地板、铭牌、碑沿和两根柱。保留 1.8 m 格，花心在 (15.9079565, 27.3633079)。以图宽 960 像素计，16 个墙面点 RMS 从 15.975 到 6.131，6 个地面拟合点从 99.749 到 7.166，另留 6 点从 93.781 到 8.408。原有步行保护从 z=27.35 开始，花心在其内约 13 mm。51 条垂直射线均命中原地面，前 50 点可通行，末点仍受保护。
- V6 根据 Darafsh 165 的两组花心、角花、白点和墓板边缘拟合 10 个点，图宽 880 像素时 RMS 从 42.689 到 6.392。局部节距约 1.441 m，墓板宽约 1.031 m。三枚纹章仍用 `stemmi.webp`，位置和双边框随地面一起调整。这些尺寸由现有透视模型估算，尚无独立实测。
- `aisles/sixth.js` 在本地 U、Y、D 坐标生成 V6 柜门、容器、石台、独立铁栏、投币箱和烛架，V34 使用另一个祭台剖面、三段铁冠、中央镀金十字、两只相向烛架和红绳。用 1420 像素宽的原片底部 600 行区分 V6 主柱与细杆尖端的纵坐标 33、81，以及 V34 主柱与细杆的 257、289。V34 的红绳按 Darafsh 105 图宽 1380 像素取 15 处，交替选 8 点拟合悬链线，7 点留验。投影 RMS 分别为 1.050、1.445 像素。纵深、遮挡处的轮廓和材质仍为估计。

### V03 总主教名录前的铺石

[实拍](https://commons.wikimedia.org/wiki/File:Milano_Vescovi.jpg)与 `aisles/west.json` 的 `rn6` 文件散列一致。原图 1108 × 1752，比较图 880 × 1391。相机保持 `south3` 的眼位、焦距和偏轴。用 `intarsia.webp` 中的方格作初值，在 y=0 上取六处黑白转角，保持方格横纵等距。以 V03 原先的 1.8 米为先验，求得近墙局部节距约 1.865 米，黑边与红带的接缝从 z=28.2 移到 28.355 米。红带三个四瓣花中心另给出 0.959 米的节距。六个点在接近同一深度，不能由此独立求出两个轴向的实际比例。靠中殿一侧平缓接回原格距，其他跨保留原值。

|几何测点|原投影 RMS（像素）|调整后 RMS（像素）|
|---|---:|---:|
|六处转角，拟合|18.06|3.48|
|两枚浅色圆片，留验|19.11|6.84|
|花瓣三处边界，留验|17.89|1.84|

`vescovi.py` 按固定视角把未被碑座遮挡的石面投回各自的世界坐标。以独立图块跨过 `floor` 和 `runner` 的公共接缝，避免重新压缩另五处原图。1120 × 208 有效矩形四周各留 16 像素余边，外侧按旧石面过渡，背光按地面顶点明暗调整。只保留底部可见的石面。原照以外的纹理继续使用既有中殿石材。

独立渲染使用 `south3` 的 x ∈ [40,840)、y ∈ [1288,1390) 近景。灰度平均绝对误差从 54.26 降至 8.59，相关系数由 0.099 升至 0.897。图像中央黑边纵坐标为原照 1328.153、旧模型 1346.762、本次 1328.111。贴图后的圆片中心 RMS 从 19.27 降至 0.077 像素。这里量到的是同源贴图在实拍角度的投影一致度，精度与上表的几何留验分开解释。尚未获得第二个实拍角度或该处独立地面测量。

## 复核

在仓库根目录运行。Python 需要 NumPy、OpenCV、SciPy。浏览器检查使用项目现有 esbuild、Playwright 和本机 Chrome 的独立无头实例。临时目录按日期轮换。照片比较需要一套与 `pairs.cjs` 同尺寸的早期对照图，实拍为 `KEY.webp`，旧模型为 `KEY-model.jpg`，渲染结果为 `KEY.jpg`。

```sh
work=/tmp/ai-runs/home/europe/$(date +%F)
python3 -B scripts/europe/pavement/check.py
python3 -B scripts/europe/pavement/visconti.py
python3 -B scripts/europe/pavement/aisles.py
python3 -B scripts/europe/pavement/vescovi.py
node scripts/europe/aisles/check.mjs --sixth-controls
node scripts/europe/fonte/check.mjs
node scripts/europe/pavement/review.cjs "$work/pavement"
python3 -B scripts/europe/pavement/vescovi.py --after "$work/pavement"
python3 -B scripts/europe/pavement/check.py --photos "$work/prior" --before "$work/prior" --after "$work/pavement"
```

需要重制贴图时单独运行 `python3 -B scripts/europe/pavement/build.py "$work/source"` 和 `python3 -B scripts/europe/pavement/aisles.py --case "$work/source"`。前者可加 `--dest` 在临时目录检查。常规检查不下载资料，也不改动现有贴图。

已有与 rn6 同版本的本地原图时，用 `python3 -B scripts/europe/pavement/vescovi.py --photo "$work/source/bay3.jpg"` 重制 V03。可用 `--dest` 指向临时目录。复算前后差异时给 V03 的 `--after` 命令再加 `--before "$work/before"`，两个目录均使用 `review.cjs` 输出的 `south3.jpg`。

独立全堂复核含 8 个实拍角度、25 个转身、掠视、俯视和侧向检查角度。V03 另以 456 条垂直射线复核两侧和边缘，285 条只命中花盘，171 条只命中墙边带，均位于 y=0。改动前后有 26 张图逐字节相同，其余是 `south3` 及 V03 的 6 张附加视角。原有 314 个室内机位均可通行，修改前后坐标与地面高度一致。侧廊检查曾因洗礼堂新增 `fonte/panels.bin` 而无法直接导入，现沿用洗礼堂的二进制打包方式。改前整批已含 347416 面，洗礼堂独占 192302 面。非洗礼堂仍受 30 万面上限和 155114 + 10500 面分项上限约束。此次实际 165566 面，增加 10452 面。其余祭台 63862 面按材质排序，逐三角比对坐标、颜色和 UV，`--sixth-controls` 可复核其摘要。北侧纪念碑 2910、南侧纪念碑 54780、子午线 1240 面与洗礼堂各自保持原值。

### 原有七处的照片对照

以既有旧版对照图和独立室内渲染比较，每项为固定近景裁区的灰度平均绝对误差，量程 0–255。`check.py` 固定每个裁区。全城集成版光照或压缩差异可能改变数值。

|图|旧版|本次|
|---|---:|---:|
|shell|39.03|9.30|
|inlay|44.32|8.86|
|altar37|54.97|7.38|
|south2|76.97|20.06|
|tarchetta|59.62|39.53|
|altar6|68.06|36.60|
|altar34|33.54|27.62|

图宽 1280 像素时，shell 两个浅色圆点中心的 RMS 从 9.628 到 0.271 像素，21 处花瓣边界从 9.131 到 0.378 像素。两点轴线角实拍 0.282°、旧版 −0.735°、本次 0.279°，局部蓝斑 CIELAB b* 依次为 −8.194、1.897、−8.554。inlay 花心偏差从 13.621 到 0.300 像素，12 处边界 RMS 从 10.524 到 0.577 像素。蓝色石脉列坐标依次为 669、639、671。以上为同源照片的投影和明暗复核。留验点没有进入几何拟合，但来自相同照片，不能据此断定整堂达到 1:1 精度。
