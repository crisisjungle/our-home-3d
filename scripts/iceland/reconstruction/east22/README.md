# 教会山东坡岩壁和草台

海湾方向看见的几道浅灰岩层上方有一小段凸出的草台。先用五张普通相机照片做十组立体匹配，再用余下照片检查。下方岩壁保留现有高程。上方轮廓只在多个机位都指向同一方向的小范围内修正。

## 影像和测绘来源

- 两张南侧原片 [81](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(53154146167).jpg)、[82](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(51636864605).jpg) 署名 Mustang Joe，分别有 5983 × 3365 和 5995 × 4001 像素。Joe deSousa 的 [97 号全景](https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42541650734).jpg) 有 10846 × 3353 像素，先按圆柱模型纠正，再投影到 4096 × 1536。三张均为 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)，用于估计岩层的亮暗变化。运行时不显示原照片。
- 海湾方向四张 3264 × 2448 照片由 Sergei Gussev 拍摄，授权为 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。[168](https://commons.wikimedia.org/wiki/File:Iceland_(19390338584).jpg)、[170](https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg) 与 97 号用于估计草台轮廓。97 的全景配准曾借助 168。保留 [166](https://commons.wikimedia.org/wiki/File:Iceland_(19826263149).jpg) 和 [172](https://commons.wikimedia.org/wiki/File:Iceland_(19825057230).jpg) 核对轮廓，四张都不直接取色。四张来自两组相邻机位，曾查看它们的亮度来选择材质参数，不能当成四个独立的盲测。对照图做过裁切和缩放。
- 其它核对机位有 Mustang Joe 的 [98](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(47929730436).jpg)、Joe deSousa 的 [99](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(45524177525).jpg)，以及 Caio Cezar 的 [Pexels 4K 航拍 34476925](https://www.pexels.com/zh-cn/video/4k-34476925/)。Emily Bei Cheng 的 [山上照片](https://www.peakbagger.com/peak.aspx?pid=31029) 和 Jozef Vacval 的 [高机位原片](https://vacval.com/fotoalbumy/kirkjufell/album) 只作测量与核对，未写入游戏、公开对照图或下载流程。
- 高程支持点沿用 [Porter 等，ArcticDEM 4.1](https://doi.org/10.7910/DVN/3VDC4W)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。多期两米格网的质量筛选和来源在 [north17](../north17/README.md)。这些点来自多期遥感观测，垂直岩壁上有遮挡，不保证能量出实际悬挑。
- [sources.json](sources.json) 保留图像作者、页面、尺寸、用途、局部相机矩阵、镜头校正参数和 SHA256。P 是现有测量的 1600 × 900 相机模型，crop 是它在校正图上的位置和宽高。[cam.json](cam.json) 是本次局部放大后的矩阵和裁切范围。raw 在这里表示原分辨率校正图的针孔矩阵。

## 如何判断误差

以场景局部米制坐标 E302–362、N1174–1262 为中心，使用地形东西和南北各两米的高度差估算法线。岩壁的海拔为 292 至 320 米，法线向上分量小于 0.42，向东分量大于 0.43。草台的海拔为 327 至 345 米，向上分量超过 0.56。

[十组立体匹配](stereo-report.txt) 沿东向搜索正负十米，每半米一个样本，用局部亮度和梯度的归一化相关，并剔除被遮挡、角度过斜和多解接近的区域。在 282 至 300 米，82 与 97 的中位位移为 +5.9 米，97 与 168 为 −5.7 米。在 318 至 331 米，81 与 82 接近 0 米，97 与 168 约 +0.2 米。这里的估计受重复纹路和各次拍摄光照影响，不能据此整体推移下方陡壁。

[支持范围](support.json) 记录原立体结果中权重超过 0.35 的点。在半米格网上，岩壁覆盖 100 / 2423 个，草台覆盖 42 / 2117 个。有 ArcticDEM 支持的两米格点分别只有 3 / 146 和 17 / 133。现有 239074 个山体高斯中，按地面锚点计有 914 个落在岩壁、144 个落在草台。切换高斯后，两区亮度绝对差的逐机位均值取中位数是 0.80 和 0.59 个八位灰度级。此次沿用高斯场。受局部地形调整影响，1705 个锚点沿地形同步移动，最大高程变化约 1.17 米。附近法线变化的 95 分位数为 2.28 度，峰值约 9.07 度，极近景仍可能看出高斯朝向与石面间的误差。

草台上缘按图像法线量测轮廓，剔除弱边缘，再按 E、N 距离平滑多视角目标。只接受向下的共同偏差。数据块覆盖 E262–324、N1180–1242，半米网格共 15625 点，其中 7789 个下调，改动中位数 0.09 米，最多 1.335 米。块内 425 个有 ArcticDEM 支持的中心全部保持原高程。旧散石布局用原高度选点，实际岩石及高斯锚点仍跟随新地形。地形校正读自 [ledge-data.json](ledge-data.json)，每个照片样本依次为图像 xy、交点 ENH、图像法线 xy、照片和基线的轮廓位置、两者强度、尺度换算后的法向差以及三个投影偏导。

- [直接投影](projection.txt) 比较 1600 × 900 局部放大图的地形外轮廓。南侧及高机位等七张图的剪影没有变动。166 号测量的中位绝对误差从 11.25 降到约 9.01 像素，172 号中位数保持 9 像素。它们都来自裁切放大图，不能理解成原始传感器精度或地面定位精度。
- [浏览器图像量测](silhouettes.json) 另从实际渲染的边缘梯度取样。列表按第 25、50、75、90 百分位排列。结果受照明、散石和抗锯齿影响。m 是按局部投影尺度折算的法向等效米数。
- [亮度和纹理](photometry.json) 用基准地形逐像素回投同机位，排除天空、被遮挡和图像边缘，按每两像素采样。岩壁亮度中位数与草台亮度中位数之比在四张海湾照片上的绝对误差中位数从 0.086 降到 0.043。170 号原片的转角阴影更重，该张误差上升。局部纹理取对数亮度的双尺度高斯差和照片做相关。海湾四张的岩壁中位相关从 0.116 到 0.215，草台从 0.073 到 0.423。其它方向的改善较小。所有指标针对本次对照的固定光照和窗口。
- [实机检查](checks.json) 在 Chrome 运行两版 WebGL 场景，检查共享顶点、三角形质心、散石布局与着色器实际链接结果。山顶 463 米，控制点位移和共享边误差均为 0。每种地形变体最多 16 个纹理单元。九块近景及对应远景不覆盖河岸，改为复用该采样器。608 × 416 的无损 WebP 保存两个尺度的亮度变化、东向坐标和有效权重。运行时剔除后排遮挡面，沿切线视角渐隐，保留昼夜照明。没有增加地形面数。

## 复算

在项目根目录用现有 Python 3.12 重建环境执行。依赖 NumPy、SciPy、OpenCV、Pillow 和项目内的 geo.py、depth.py，核对高程点还需 rasterio。可把 P 替换为本模块所在目录。默认只在输出目录写入高程增量、东侧纹理及轮廓复核文件。

```sh
K=/tmp/ai-runs/home/kirk-real
P=$PWD/scripts/iceland/reconstruction/east22
O=$K/replay-east
PY=$K/venv/bin/python
"$PY" "$P/rebuild.py" --root "$PWD" --cache "$K" --out "$O" \
  --native --pgc "$K/refs/north17/pgc/consensus.tif" --verify-runtime --stereo
```

- 只重算地形时使用 --geometry-only，无需照片。--native 从原始全景与相机照片重算校正像素。没有本地缓存可使用 --download 取所需的开放授权原片，按 [manifest.json](manifest.json) 和 [sources.json](sources.json) 验证。不同 JPEG 解码器与 WebP 编码器可能有数值差异，基准环境会同时核对输入、解码后像素及游戏中实际载入的 RGBA。
- --verify-runtime 检查仓库中的 east-turn 增量和 eastern-bench.webp，复算时按清单选择调整前的地形层，避免同一修正被叠加两次。--pgc 校验高程格点。--stereo 重新生成十组匹配结果，只作诊断。
- 同时核对两份游戏 HTML，可在上述命令加 --survey "$BASE_HTML" "$NEW_HTML"。需要 Chrome、playwright-core 和 12 份照片缓存，包括标明仅供比对的实拍。加 --motion 会再用 ffmpeg 输出 2240 × 630、30 帧每秒、合计 540 帧的左右对照。三条各六秒的 [飞行路线](tracks.json) 是环境检查机位，不代替玩家手动驾驶验证。只有已渲染的图像时，可用 --replay 指向含 base、trial、nogs 三个目录的路径。
- 用以下命令复核原有立体支持点、高斯覆盖范围、地形高程与浏览器提取的轮廓数据。未运行 --survey 或 --replay 时省略 --sil 参数。

```sh
"$PY" "$P/control.py" --root "$PWD" --out "$O" --sil "$O/sil.npz" \
  --pgc "$K/refs/north17/pgc/consensus.tif" \
  --residual "$K/work/crags/residual.npz"
```

