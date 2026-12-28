# 教会山瀑布旧桥与桥头两岸

从去畸变的 11 个地面机位提取 53 对局部图像窗。对准栏杆角点和桥面，三角测量后保留北侧 10,667 个、南侧 5,130 个分桶控制样本。影像窗之间有重合，这些数不能直接当作独立地标数或厘米级精度证明。[来源、条款与原图散列](sources.json) 和 [复算数据](results.json) 可用来核查输入和导出。坐标为游戏局部东、北、高，单位米。

## 资料与取舍

- [冰岛自然科学研究所 2021 年 8 月正射影像](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng)提供平面约束。`refs/newangles/cove-local.tif` 的采样约为 1.6 厘米。桥面中心仍取旧步道实测线段。桥面、支座和逐渐变矮的翼墙通过三维几何连接，桥下留出水道。
- [Lee Vilenski 的 32 号](https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur_waterfall,_Iceland.jpg)、[Thomas Heins 的 36 号](https://commons.wikimedia.org/wiki/File:Kirkjufell_(55443825831).jpg) 和 [Eric Kilby 的 106 号](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_from_Below.jpg) 可分别核对侧墙、水痕和南桥台斜切处。[Manuelarosi 的 145 号](https://commons.wikimedia.org/wiki/File:Sn%C3%A6fellsnes_2025_02.jpg) 可见碎石路与两块外挑的草土坎。土坎反面、翼墙背后的填土、零星散石、枯草和被水遮挡的深度按邻近轮廓补全。
- 旧桥两岸实测影像来自不同年份。2026 年 1 月的[市政验收照片与说明](https://www.grundarfjordur.is/is/frettir-og-tilkynningar/januarpistill-baejarstjora-2026)和[市政航片](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005)仅供设施核对，现代护栏保留。10 月[议会记录第 5.3 项](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/baejarstjorn/726)说明二期新步道的许可条件，不能据此判定施工已完成。
- 原图许可分别见 [sources.json](sources.json)。局部材质和地形派生数据采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，进行了镜头校正、局部配准、筛选、调色、裁切和纹理融合。没有打包市政原图或第三方航拍视频。

## 烘焙与检查

从仓库根目录记下 `R`，再进入已有影像与重建工具的独立工作区。原始照片按 [sources.json](sources.json) 的相对路径放置。需有此前的 `tooth_registration.calibrated()` 输入和 `alcove_match.py` 使用的本地 RoMa、DINO 权重。脚本不下载模型。`LANDING_WORK` 默认为工作区里的 `work/landing19`，临时输出不会写回仓库。

```sh
R="$PWD"
cd /tmp/ai-runs/home/kirk-real
L="$R/scripts/iceland/reconstruction/landing19"
export PYTHONPATH="$L:$R/scripts/iceland/reconstruction"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
matcher/bin/python "$L/register19.py" --match
venv/bin/python "$L/register19.py"
venv/bin/python "$L/rebuild.py"
venv/bin/python "$L/check.py"
```

1. `register19.py --match` 使用本地 CPU 推理，已有的对应点窗口自动复用。`register19.py` 求参考系内的小范围相机修正，不改运行时相机。最后一组留出点极线残差经桥距换算，中位数为 0.0045 米，90 分位为 0.0157 米。这仅是同一影像约束下的匹配一致程度。
2. `banks19.py` 沿弯曲水边做两片有厚度过渡的岸坡，再做两片草土坎及一片碎石坡。`support.json` 保存接入前 0.5 米地面网格以及原岩床在三处接缝下的采样高程。三处接缝附平面坐标校验，避免改形后误用旧值。调整稠密度或平面形状前应重新采样支承高程。
3. `rebuild.py` 输出 `out/landing.json` 和 `out/landing.webp`。地形顶点以 2 毫米步长差分编码，仅表示存储精度。碰撞上界独立计算。合入前比对 [results.json](results.json) 中的 SHA-256。已在同一环境复用 53 份匹配缓存，重算配准、地形和贴图，两个导出与实机输入逐字节一致。
4. 初次重建时，`check.py` 通过 `probe.cjs` 加载实际运行时网格。三档水位采样西侧外边界的 5,831 个点，最小覆盖深度约 0.094 米。五片地表边缘共 29,850 点低于原地表或岩床，最小约 0.048 米。500 个散石基点下沉，20,004 个草根端点的计划埋深为 21 毫米，估算最大偏差 0.355 毫米。新增网格 1,491,760 个净空点最小余量 0.166 米，另检查 3,604 个桥体顶点。测量在着色器水波和草尖摆动前进行。全局检查另用 `tests/iceland-{roads,water,flight,peat,north-walk,cascade,crest,outlet}.cjs`。
5. [复飞镜头](tracks.json) 按 `scripts/iceland/survey.cjs` 的外部镜头结构记录起止视角。每段 150 帧，总长 20 秒，录制分辨率 1280 × 720，帧率 30。对照为两次相同自动轨迹录制，旧版中岛和流水也有差异。用户实际键盘飞行仍由现有飞行控制和房屋碰撞检查覆盖。

## 旧桥北台和南岸草缘复查

[2016 年 Koushik C 的 76 号](https://commons.wikimedia.org/wiki/File:Views_like_this_(Unsplash).jpg)、2023 年 7 月的 32 号和 2024 年 6 月的 36 号都能辨认北桥台翼墙、上侧局部长斑和下侧受潮带。2026 年 1 月 9 日市政 0806、0809 两张照片可核对旧桥位置和步道，分辨率不足以确定壁面小斑。保留桥位和栏杆。`settlement.js` 使用原材质坐标分开处理两处风化，`landing.js` 在翼墙下按低水位接入覆苔岸脚，高水位遮挡部分依地形补形。位于壁面下的窄草带和碎石没有单独的逐点实测。全景镜头和局部镜头都保留。`regarm32` 等只用于桥台测量，采用 [局部相机解](results.json)，与原 32 号机位的桥头角点投影有约 99 像素横差、25 像素纵差，画幅 1440 × 810。玩家相机未改。

南岸 32 号、106 号可见盛夏草缘，11 月的 145 号可核对枯草和外挑土坎。`landing.js` 在既有地形上沿 N −12.42 至 −17.18 每 0.17 米取一条横剖面，以近崖岩顶向外 0.174 米高差内的最外点为支承。草垫厚度、叶尖朝向和季节色是近似值。`terrace.js` 对陡坡旧草的单叶偏移按种子切平面修正，保留全部种子、原顶端随机序列及原光照探针。

- 仍运行上方 `check.py`。`lip24.py` 从当前三角网重取 29 组东向与高程值，可与 `landing.js` 的 `rim` 数据逐项核对。草垫的四条边每段 37 点，共 9,102 点，最近一次复算最浅处在原岩体下约 0.223 米。旧坡脚 103 簇、2,690 个根部端点逐个在地面、岩床和回折崖面的重叠三角网内检验，修前有 54 点离开承载面，修后无暴露点，最小埋深约 2.35 毫米。
- 合入后同轮复算有 450 个散石基点、26,832 个新岸坡草根端点和 1,600,820 个表面净空采样点。草根对 21 毫米目标埋深的最大估算偏差为 1.97 毫米，净空最小余量约 0.136 米。三档西侧水边合计 5,695 个点，最浅覆盖约 0.037 米。这些数值来自静态网格，未计入草尖风动和动态波峰。
- [相机轨迹](tracks24.json) 依次为北台 8 段、南岸 10 段和贴地复查。复飞以打包后的本地页面为输入，使用 `scripts/iceland/survey.cjs` 的实机巡查相机，隐藏飞屋。`FLOW=0`，30 帧每秒，北台每段 2.2 秒，南岸每段 2 秒，两组均为 1056 × 594。贴地复查以 `tuftSweep,tuftLong,hedgeD,hedgeB` 依次各 2 秒，960 × 540。以下命令假定已按上文设置 `R`、`L`，另以 `HTML` 指向本地页面，以 `OUT` 指向临时验收目录。

```sh
EXTRA="$L/tracks24.json" WIDTH=1056 HEIGHT=594 SECONDS_PER=2.2 FLOW=0 \
  node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/pier" motion pierA,pierB,pierC,pierD,pierE,pierF,pierG,pierH
EXTRA="$L/tracks24.json" WIDTH=1056 HEIGHT=594 SECONDS_PER=2 FLOW=0 \
  node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/hedge" motion hedgeA,hedgeB,hedgeC,hedgeD,hedgeE,hedgeF,hedgeG,hedgeH,hedgeI,hedgeJ
```
