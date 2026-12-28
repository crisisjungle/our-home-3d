# 西南雪沟、Fellsendi 农屋和 54 号公路

西南侧的积雪随山体遮挡。飞到山背时，画面跟着新的坡度和日照变化。农屋、库房、栏杆、路标和路肩都在三维场景里。房屋和路基在各天气下共用，新增雪区和山坡云影只在夏季晴昼生效。

## 实测来源

- [Sergei Gussev 的地面照片 173](https://commons.wikimedia.org/wiki/File:Iceland_(20013053155).jpg) 和 [174](https://commons.wikimedia.org/wiki/File:Iceland_(19392113113).jpg) 相隔三秒，均摄于 2015 年 6 月 28 日，3264 × 2448，按 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) 校镜、裁切、估计可见雪区和路面位置。174 也用于辨认房屋结构。两张照片接近同一站位，只提供方向与可见区约束。
- [2018 年 6 月 20 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_26WPT_20180620_0_L2A) 与 [2026 年 6 月 13 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_26WPT_20260613_0_L2A) 的 Sentinel-2 L2A 卫星图，使用 10 米可见光与 20 米场景分类。只提取覆盖西南高地的小窗口。Contains modified Copernicus Sentinel data 2018, 2026. [使用条款](https://dataspace.copernicus.eu/terms-and-conditions)。
- [Porter 等人的 ArcticDEM 4.1](https://doi.org/10.7910/DVN/3VDC4W) 和 Náttúrufræðistofnun 的 [ÍslandsDEM v1.0](https://ftp.natt.is/gisdata/raster/) 10 米格网用于核对道路。高程均转换到现有场景的局部坐标。冰岛国测资料遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
- [© OpenStreetMap contributors，ODbL](https://www.openstreetmap.org/copyright) 提供建筑轮廓 223927463、223927497 和道路 372165162、64526787 等。其余编号、原件地址、尺寸及校验值见[来源清单](sources.json)。
- [同一摄影者的 175](https://commons.wikimedia.org/wiki/File:Iceland_(19390495854).jpg) 留作相邻视野的雪区核对。[Lee Vilenski 的 2023 年镇边照片](https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur,_Iceland_(60746).jpg)（[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）只在本地对照。原件方位点落在地图房屋内，因此在相邻空地按山脊和防波堤估计拍摄方向。七月实拍的积雪少于六月，天气和用光也不同。

## 实现与边界

[西南雪区](../../../../web/iceland/western-snow.json) 在 20 米和 4 米两层地形上保存 5 位覆盖权重，4 米是地面采样间距。卫星图负责大范围分布。用[原生相机](../cloud29/native29.json)将地面观测投回高度格网，按深度剔除被遮挡的山坡和不可靠的天际边缘。平滑并量化后只保留覆盖率，不携带照片的纹理、天空和曝光值。 [采样模块](../../../../web/iceland/western-snow.js) 在西南山体复用另一侧未使用的顶点通道，避免新增采样器。峰顶高程未调整。2 米高程直接替换后，173 的 296 个峰顶轮廓样点平均误差从 8.71 像素变成 9.69 像素，最终保留原地形，细小尖岩仍有缺失。

[房屋](../../../../web/iceland/fellsendi.js) 保留地图位置。东面山墙、金属屋顶、北侧天窗、低矮 L 形库房和窄窗按实拍估算，背面、窗深、院门、白栏和杆件的具体尺寸仍有不确定性。画面中房基和实拍相差约数米。车道上的碎砾及零散石块按地表和固定种子生成。

[道路](../../../../web/iceland/fellsendi-road.js) 的 25 个高程点间隔 10 米。ArcticDEM 高程先扣去局部基准 63.92 米，再按附近陆地相对国测资料的中位差校正 0.73 米。合并两个格网、173 与 174 的 20 个路面读数，并约束相邻坡度变化。用同一半米地形向南延展 20 米，近处最高修正约 1.48 米。海面、溪口水深查表和北侧石块仍取原格网。

## 本地复算和核对

在项目根目录执行。需要 Python 3.11 以上、C++17 编译器、NumPy、SciPy、OpenCV、Rasterio、certifi、tifffile。下载另需 curl。缓存根目录可直接放 173.jpg、174.jpg、175.jpg，也可使用 refs/video/clips/phone 子目录。DEM 目录含 arctic2.tif 和 is10.tif。卫星目录放来源清单所列两幅影像的同名 npz 文件，内含已投影的 rgb 和 scl 数组。没有缓存时可在命令后加 `--download`，临时原件与深度库在输出目录自动回收。

```sh
MODULE=scripts/iceland/reconstruction/glacier30
python -B "$MODULE/rebuild.py" "$K/check-glacier" \
  --cache "$K" --source "$K/glacier30/source" --dem "$I/geo" --verify-runtime
```

输出 western-snow.json 和 profile.json。前者逐字节对照游戏雪区文件，后者与道路模块中的高程序列逐点比较。[影像视角](poses.json)和[飞行路线](routes.json)沿用项目录制入口。准备好两版单页后，可用 Chrome、Node、Playwright 和 FFmpeg 重跑。录制包含 22 段相机轨迹，每段 2.2 秒。这里的同轨飞行使用测量相机，未代替玩家驾驶测试。

```sh
python -B "$MODULE/audit30.py" "$BEFORE" "$K/check-before"
python -B "$MODULE/audit30.py" "$AFTER" "$K/check-after"
python -B "$MODULE/compare30.py" "$K/check-before/audit" "$K/check-after/audit" \
  "$K/check-diff" --cache "$K"
```

[成对录制记录](paired.json)包含相机轨迹摘要和逐段差异。[浏览器结果](checks.json)中 base8 与 a8 分别是调整前与调整后。雪区比较采用 1280 × 720 画面，排除近天际线区域，对海拔 240 米以上、距离 7100 米以内的可见西南高地计算交并比。颜色误差取每通道 8 位强度，先做 3.5 像素高斯平滑再取平均绝对差。屋区矩形同时包含建筑和周围草地。

- 174 的雪区交并比从 0.140 到 0.686，坡脚颜色误差从 49.58 到 12.09，屋区从 70.76 到 16.26。173 的雪区从 0 到 0.514，局部岩壁偏暗，误差从 11.54 到 12.42。175 的雪区从 0 到 0.365。
- 道路中心线在 174 的 13 处读数上垂直中位误差从 38.16 到 2.47 像素，173 的 7 处从 7.48 到 0.72 像素。这些点参与了拟合。
- 2023 年镇边照片独立核对时，峰顶带误差从 24.43 到 21.08，西侧整体从 20.00 到 20.08。不同月份和天气下，局部改进没有带来全景误差同步下降。
- 浏览器离线录制每版 1452 帧。829 对地形边界样本的高度与法线一致，2228 组重复雪区顶点的权重一致。教会山主峰仍为 463 米，潮水网格及改动区外的村屋顶点校验值不变。
