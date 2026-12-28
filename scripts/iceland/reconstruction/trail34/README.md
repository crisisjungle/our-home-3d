# 下瀑南岸草檐与东侧阶梯

游戏中的局部坐标依次为东、北、向上，单位为米。复算脚本读取实拍、相机和网格数据。[sod-return.js](../../../../web/iceland/sod-return.js) 和 [east-steps.js](../../../../web/iceland/east-steps.js) 中的轮廓由人按量测选点，复算不会自动改写这两个文件。

## 证据与推断

- [Joe deSousa 第 83 张](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(29432886018).jpg) 和 [第 84 张](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg) 为 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。[Simon Strehl 第 68 张](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg) 为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。84 与 68 号在三组裁切中共同约束两块浅色岩面。83 与 84 号还提供两个草冠边缘估计点，约在 (73.55, −4.18, 6.70) 和 (75.18, −3.78, 6.42)。后者的极线残差约 5 像素，仅作弱提示。背坡、裂沟内侧、第三块矮草脊与每株草的位置由模型补足。
- [Thomas Heins 第 35 张](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss1.jpg)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）参与共用的南岸相机解算，本地裁片仅用于检查匹配，未用于草檐取色。[Jakub Hałun 第 137 张](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss,_Iceland,_20230505_1405_5205.jpg)（[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）只作这一段丰水外观对照。新草檐沿用游戏中的岸面、石材与草地材质，影像本身没有贴到相机前。
- [Náttúrufræðistofnun 2021-08-17 无人机正射图](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）重投影至本地后，用 `east-verge` 窗口确定阶沿、导绳和路肩。下段沿用 `shore.json` 的 12.5 厘米植被层。正射采样间隔 2 厘米不等同于定位精度。
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[496973188](https://www.openstreetmap.org/way/496973188) 最早在 2017 年 5 月入图。2024 年 5 月分出 [1281226697](https://www.openstreetmap.org/way/1281226697) 和 [1281226696](https://www.openstreetmap.org/way/1281226696)。前者为九级下行阶梯，标注无扶手，后者为细砾石路。正射上已经能看到阶梯和两条引导绳。地图编辑日期无法证明施工时间。[版本记录](history.json) 保留节点与日期。
- `rungs.py` 沿 (0.8735, 0.4868) 从 (83.51, −0.348) 扫描。全宽和左右子带分别检出九条亮边。全宽首末中心约在 (83.52, −0.34) 和 (85.99, 1.03)，相邻间距 0.295–0.395 米。原有 `walks.json` 对齐前后路径。每级高差约 11 厘米、边板材质、铆钉、根部填砾与绳桩高度是依据现有坡面和可见轮廓作的推断。

## 如何复核

在仓库外的冰岛素材缓存目录执行，`R` 指向项目根目录。相机依赖 [southbank34](../southbank34/) 的 `work/tides34/rig.json`。实拍原件按 [basin_match.py](../basin_match.py) 的路径及摘要读取。RoMa 与 DINO 权重复用 `work/match13`。正射图按 [natt](../natt/) 获取。没有本地素材时可只运行 JavaScript 测试。

```sh
CACHE="$PWD"
B="$R/scripts/iceland/reconstruction"
M="$B/trail34"
export PYTHONPATH="$M:$B/southbank34:$B:$R/scripts/iceland"
export PYTHONDONTWRITEBYTECODE=1
export TRAIL34="$CACHE/work/trail34"
export DEPTH_SO="$TRAIL34/depth.so"
mkdir -p "$TRAIL34"
"$CACHE/venv/bin/python" "$M/rungs.py"
"$CACHE/matcher/bin/python" "$M/recheck.py"
"$CACHE/venv/bin/python" "$M/verify.py"
(cd "$R" && CORNER_OUT="$TRAIL34" node "$M/check.cjs")
"$CACHE/venv/bin/python" "$M/trace.py"
```

[检查结果](checks.json) 记录硬表面、地形水位、四向主动下降以及投影复算。`check.cjs` 单独运行时不写文件。指定 `CORNER_OUT` 才会输出硬表面三角形和 0.5 米采样的地形。其他回归入口为 `tests/iceland-roads.cjs`、`tests/iceland-flight.cjs`、`tests/iceland-survey.cjs` 和 `tests/iceland-north-walk.cjs`。

`trace.py` 只比较原地形和原地形叠加新草檐的局部表面。84 号原图每 5 × 5 像素保留一条匹配，共 993 个有效格。两处岩面的射线交点与三角测量点距离中位数约 9.6 和 8.5 厘米，投到 68 号的误差中位数分别约 2.43 和 2.61 像素。这两张照片同时参与选点，结果描述拟合内的一致性。相邻裁片共享相机，不能当作独立测量或绝对定位精度。

复飞时使用同一组 [相机参数](views.json)。局部实拍裁片的偏轴投影随参数保存。第一条命令拍四个配准机位和三个上下阶视角，第二条按每段 3 秒录六段飞行。可将 `HTML` 分别设为改动前后的离线版本，并使用不同的输出目录。

```sh
export EXTRA="$M/views.json" FLOW=1
WIDTH=1152 node "$R/scripts/iceland/survey.cjs" "$HTML" "$TRAIL34/still" still sod83,sod84,sod68,sod137,stepDown,upper,lower
WIDTH=1024 SECONDS_PER=3 node "$R/scripts/iceland/survey.cjs" "$HTML" "$TRAIL34/motion" motion noses34,back34,descent34,steps34,verge34,over34
```

## 下阶砾地和引导绳

[2021 年正射图](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng)的 `east-verge` 窗口还能辨出阶口四块石头和砾地外缘的细亮线。沿线每 2 厘米作横向采样，从局部亮度峰估计方向。[guide.py](guide.py) 保留 13 段的初选端点，并逐段报告可用采样数和横向偏差。第二段只有 21 个采样达到对比度门槛，另有两处人员遮挡。[turning-loop.json](../../../../web/iceland/turning-loop.json) 中的 14 个点由人参考相邻线段选取，端点接至原有导绳。桩位、桩高、绳径、弧垂及石头高度为推测。沿砾地外缘的绳不充当楼梯扶手。

[turning.py](turning.py) 在地表颜色烘焙前遮去两处人影和绳子留下的亮痕。从周围同类砾石估计地色和颗粒强度。地形、河道数据和透明度不变，不需要运行时逐像素处理。[rebake.py](rebake.py) 固定原图集的图层组合和旧接触阴影参数，避免把后续岩壁的其他航测窗口混入本次比较。`shore.json` 只用于读取点位，不会被改写。

沿用上面的环境变量，从缓存根运行。`--verify` 检查旧版和新版 WebP 的 SHA-256，需使用相同编码器。输出仅写入外部工作目录。

```sh
"$CACHE/venv/bin/python" "$M/guide.py"
"$CACHE/venv/bin/python" "$M/rebake.py" "$TRAIL34/bake" --verify
(cd "$R" && node "$M/check.cjs")
EXTRA="$M/views.json" FLOW=1 WIDTH=1024 SECONDS_PER=3 node "$R/scripts/iceland/survey.cjs" "$HTML" "$TRAIL34/loop" motion loop34,rope34,turn34,rock34,overlook34
```

[前后差异](changes.json) 按每个像素 RGB 三通道的最大绝对差统计。校验框取东 85 至 97 米、北 −1 至 10 米。滤波使少量差异扩展到框外，编码前框外平均差 0.000127，最大差 8。WebP 有损重编码后框外平均差 0.368485，最大差 15，通道值范围为 0 至 255。全部 4096 × 4096 个透明度值一致。碰撞测试增加三个绳线转折点的四向下降，保留原有三处的测试。
