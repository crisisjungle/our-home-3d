# 布拉格小城广场的测绘、摄影与机位

运行入口在 [index.js](../../../../web/europe/prague/index.js)。源照片作者、许可证和变换见 [cupola/CREDITS.txt](../../../../web/europe/prague/cupola/CREDITS.txt) 与 [karmelitska/CREDITS.txt](../../../../web/europe/prague/karmelitska/CREDITS.txt)。场景采用本地米制坐标，向东为 +X，向南为 +Z。Y 与市政高程相差统一的河面基准。沿立面用 u 表示距离，d 正值朝广场。

## 不依赖外部资料的检查

在仓库根运行下列命令。几何检查直接解码浏览器使用的网格。改了雕塑、门廊或屋顶后，应先重烘受影响区的遮挡，复核所有材质批次均有对应散列。

```sh
node scripts/europe/prague/cupola/check.cjs
node scripts/europe/prague/cupola/quad_check.cjs
node scripts/europe/prague/cupola/professed_check.cjs
node scripts/europe/prague/karmelitska/check.cjs
node scripts/europe/prague/cupola/threshold.cjs
node scripts/europe/prague/cupola/clock_street.cjs
node scripts/europe/prague/cupola/parking_check.cjs
```

- 76469、77005 的铜顶与钟楼采用 IPR 摄影网格剖面、钟面中心、塔角及实拍石饰。教堂东面另以 5/28 号宫殿上方的 G16 检查。地面保留电车轨道、台阶和实际街道边界。
- 75652 原会院保留院落。只撤换对应的旧墙、老虎窗和坡面。东门到栅栏之间允许行走，向上检查拱顶需和脚下高程分开。远景网格只在对应的长焦照片中生效。
- 75514 是列支敦士登宫。77194、77121、74524 分别为三金冠之家、哈蒂格宫和北侧原校舍。共用材质时通过 masonry.cursor 记录不同业主范围。走到石阳台或过街楼下时，飞行净空和步行落点仍分开计算。
- 2010 年 1 月 13 日的 V132、V133、V134 共用一组季节状态。地面积雪由可见路段反投影和道路类型估算，局部雪堆按轮廓建模。镜面倒影来自 V133 静态局部，无法反映后来出现的路人。其他机位恢复 260/11 前的露台。切换要同步改渲染、坐客与落点。
- 检查覆盖窗格与雕刻的三角面、旧面退役、实际孔洞、室外步行带、屋面高度和归属、瓦面纹理坐标及冬夏障碍。测试输出误差指程序一致性。照片中的留出测点误差另见各个 JSON。

## V88 从斯特拉霍夫方向看远山

- [horizon.js](../../../../web/europe/prague/cupola/horizon.js) 用 `camera.userData.calendar` 识别 V88，允许在当前机位周围 6 米内横移。切到其他机位或离开该范围后恢复普通远景。V38、V43 继续共用东侧数据，V156 继续用南侧数据。V88 的 `strahov.bin` 和 `strahov.webp` 单独保存。照片用于定位和检查，不参与远景着色。
- 市政来源为 IPR Praha 2023 年 `praha2023_merged_WM` 的三角网及其纹理，CC BY 4.0。东北视线先后穿过北侧与东侧测绘边界。按深度读取 408 个节点，视锥内有 632,792 个三角面。重投影时按逆深度保留屋顶间的遮挡和侧向余量，提取 343 个可见纹理节点。导出 182,463 个三角面。分三段按 1/16 米水平精度和 1 厘米高程精度存储，载入时恢复城市坐标并合成一个网格。
- 原场景的远裁剪面在 4.93 公里。此方向的远山距观察点约 8.46 至 12.38 公里，远景材质只在 3.5 公里外单调压缩裁剪空间的深度值。投影横纵坐标、世界坐标和镜头不变。长距离雾效沿用场景天气，按原距离估算河面薄雾的衰减。摄影日期、远处树木和低精度建筑的差异未消除。原拍摄点在飞行范围外，因此当前画面最上方仍有约 91 至 112 像素天空。
- [strahov.py](strahov.py) 独立解码本地 `city.bin` 与 V88 网格，按 960×711 机位取上方 320 行各列最先出现的远景。此项不含近景、教堂和铜顶。顶缘所在行的中位数由 192 改至 106。以中央和左右各 3.5 米、6 米复核，打包后的顶缘相对市政原始三角网的均方根偏差不超过 0.079 像素，最大 1 像素。仅表征网格压缩与可见面筛选的偏差。

## V29 从小城桥塔向西看斯特拉霍夫修道院

- [westline.py](westline.py) 从 IPR Praha 2023 年实景网格 `praha2023_merged_WM` 读取 401 个节点。西面视野内共 615,859 面，修道院周围读至第 16 级。保留向两侧移动时会露出的部分遮挡面，从 285 个纹理节点重采样。导出 137,822 面，12 块共用 1/128 米的水平坐标步长，高程步长 1 厘米。运行时合成一个网格。地形、树冠和建筑以实际纵深相互遮挡。
- 左右两塔的测绘顶点高程为 158.90 和 158.91 米，中央小尖塔为 139.91 米，均相对本场景河面。旧远景在两座主塔周围 10 米内最高只有 144.50 和 145.25 米。市政网格保留了尖顶，细杆有断段。比照 [2017 年桥塔照片](../../../../web/europe/prague/roofline/CREDITS.txt)，只在原有端点间连接两处塔尖和一处旗杆，共 36 面。原片中杆宽约 1 至 2 像素，估计直径分别为 0.276 米和 0.194 米。杆径与截面形状未实测。
- [horizon.js](../../../../web/europe/prague/cupola/horizon.js) 只在 `roof29` 场次、距 [桥塔眼位](../roofline/views.json) 不超过 6 米时启用这片网格。重新定机位后要重制西侧投影与眼位。日间该方向为逆光。[westline_light.py](westline_light.py) 按柱面射线分别读取原片与市政纹理中 10 处墙、瓦和树冠，估计三组线性 RGB 系数，分别处理天光、漫反射与暖瓦色。着色时只读取市政纹理及场景的日光强度。光照切换到夜间时停止这项处理。
- 以同一投影、同一网格和天空，在另 11 个区域比较 WebGL 远景与 2017 年实拍的 RGB 均值。每个区域和通道等权，背光调整前后的平均绝对偏差为 31.86 和 5.05，色阶范围为 0 至 255。仅反映这批样区，不代表相机、天空或整城准确率。切换 V10、V38、V43、V88、V156、移出 12 米、关掉场次和夜间再运行，同一输入的材质调整前后截图一致。
- [westline_check.py](westline_check.py) 独立解码原有和本次远景，沿用 [柱面机位](../roofline/projection.py)。按 1440 × 548 比较前 418 列的远景顶缘，原片以连续两个灰度值低于 160 的像素定位。修道院所在第 105 至 199 列的均方根偏差由 2.65 降到 1.86 像素。第 200 至 417 列屋顶则由 1.08 增到 1.43 像素。总计 418 列的均方根偏差由 1.67 降到 1.59，平均绝对偏差由 0.97 增到 1.08。两座主塔参加了机位拟合。未用于拟合的小塔、旗杆和右侧小尖顶各偏 0.52、0.28 和 1.03 像素。2017 与 2023 年的树形、屋面细部和色调仍有差别。
- 移步检查时，中心与左右 3.5、6 米五个位置上，导出网格相对未压缩网格的顶缘均方根偏差最多 0.069 像素，最大单列偏差 1 像素。另逐米复查，左移 3 米时最细塔尖有一列相差 2 像素。网格保存精度与实拍相似度分开评估。
- V20 与 V10 只在离线复核时指定 `calendar='roof29'` 以测试同一网格，保留各自站位、焦距和朝向。V20 原有广角机位下双塔间距为 44.03 像素，实拍约 42.06 像素，旧远景为 36.21 像素。新塔尖整体仍偏左 7 至 9 像素、偏上约 14 像素。V10 的窄幅画面只拍到更右侧的旗杆和小尖顶，间距为 271.16 像素，实拍约 275 像素，投影仍偏右 24 至 27 像素、偏上 18 至 23 像素。未按这两幅照片另行移动建筑。

## 钟塔 556/29 号的门槛、路面和有日期的实景

- [hands.py](hands.py) 按 1.29° 朝向将四个钟心读回同一物理平面。取刻度圈内 13 至 54 像素半径的亮线与两侧灰度差，选角距至少 20° 的两峰，不以拍摄时间代替指针。极小机位上长短针可能交换。V185 的东、北两面分别从 96.20°、88.45° 改到 3.91°、2.47°。V10、25、38、43、72、88、134、157 中，终值在 0.50° 至 7.59° 之间。测量源也是定向依据，不能作独立精度认证。贴图不再保留固定指针。
- [exposure.py](exposure.py) 投影 V72 南墙的两组灯影。先用一组的两个点求光源，再拿另一组留出。09:58 的 EXIF 估算给出留出位移误差 73.11 / 79.43 像素。由钟面推读的约 11:11 估算为 8.04 / 9.45 像素。最终方向 `[.469826,.687286,.553987]` 的两处误差为 3.74 / 3.35 像素。只改变此实拍时刻的日光。
- [clock_wall.py](clock_wall.py) 由铜顶图集脚本调用。门石和折牌按 V24 与 V72 可见部分分别展开。门洞低层高程 12.346 米、内层 12.478 米。碰撞留墙侧约 19 厘米，里端闭合。脚下 116,300 个三角面只在近处启用，远处使用同一幅纹理与路缘剖面。阈值脚本按 1 厘米间距复测 305,312 个点，支撑面无缺失，未发现原地形穿透或门槛相交。
- [clock_street.py](clock_street.py) 从实时地形读取坡度。2008 年和 2015 年的两块折牌分别取八点和七点，绝对误差约 2.09 和 6.32 像素。V72 两车以 12 / 14 点拟合，各自四点独立留检为 3.15 / 8.06 像素，均按 960 像素宽。V157 侧面两点拟合，风挡两点留检约 6.66 像素。车长和轴距是受限估计。轮胎各自落在实测坡面，被遮挡的部位按轮廓推断，车牌不辨认。门内两人和车上两人使用 HSRD-100 替身。
- [clock_street.cjs](clock_street.cjs) 读取已生成的停放表、纹理、三个场次分组和车轮顶点，逐辆复测碰撞包围和轮胎接地。浏览器另核对五个场次、每次 3,978 个地面点、358 个门道采样点、两侧退让及车内脚底、前后座位置。切换日期后原车不能留在步行高度图中。7156 号电车在 V10、V72、V157 沿街留空，其余沿用既有记录。

以原有外部缓存 `prague/cupola` 为工作目录，`$repo` 是项目路径。既有照片、`../../navona/svSouth/v72original.jpg` 和测绘数据须在缓存中。记录输出先写入临时目录。图集、手动几何或灯光有变时复查遮蔽表，不将实拍帧打入视频。

```sh
c="$repo/scripts/europe/prague/cupola"
w="$repo/web/europe/prague/cupola"
python3 -B "$c/clock_street.py"
python3 -B "$c/exposure.py"
python3 -B "$c/hands.py" ../..
node "$c/clock_street.cjs"
node "$c/threshold.cjs"
```

停车表有变时先加 `--write` 生成，按新位置重建离线页，执行 `node "$c/park_light.cjs" "$repo/教堂之城·飞屋旅行.html" "$PWD/quad/clock" --tower`。再执行 `python3 -B "$c/clock_street.py" --glass` 合成三处镀铬和玻璃反射。烘焙仅使用空街六个方向的三维渲染。指针和车辆不进入静态遮蔽表。门墙、屋面和台阶变动后使用 `node "$c/daylight.cjs" "$PWD" 160` 重建教堂静态遮蔽。

## 外部缓存

只在带日期的 `/tmp/ai-runs/home/europe/` 下操作。以下 `work` 指同一天的目录，先在仓库根设好绝对路径。用外部 Python 3.12 环境，依赖 NumPy、SciPy、Pillow、OpenCV、Shapely、pyproj、pyogrio、rasterio、mapbox-earcut 等。Node 读取现有 esbuild、three 和 Chrome，遮挡求解需 C++17。

- 每套照片记录在 views、ridge、professed、trinity、precinct 和 inn 的 JSON 中。以各项 photo.file 定位相对 work 的原件，用 photo.sha256 复核。V 与 Q 属于不同来源。vN.jpg 旁放同名来源 JSON。独立拍摄的 G16 位于 navona/college，V17 位于 prague/nikSouth。
- 测绘大图另放 `prague/cupola/l{25,38,43,191,192}.jpg`。V24、V72、V185 使用工作尺寸。Q1、Q2、Q24、Q30 位于 `prague/profes`，V111、112、132、133、134、149 位于 `prague/karmelitska/south`。
- 南街加用同一目录的 v117.jpg、v172.jpg。来源与摘要对应 [s117、s9 和 s9rear](../karmelitska/origins.json)。两张机位照片的内参约束来自 2019 年拍摄的 V111、V112。S117 仅参与几何核对，门楣纹理另取 2015 年 s9。
- `prague/zps/ZPS_OPL.gpkg`、`ZPS_KR.gpkg` 对应 Praha 1 的 2026-11-30 开放数据。高程、点位、发布机构和地面来源见 [布拉格模块](../../../../docs/modules/europe-prague.md)。市政期次变化时先核实要素 ID 和 CRS。保留同一次处理得到的网格节点清单。更新地形时同时清掉外部缓存 quad/winter-grade.npy。
- 初次获取市政网格时分别给 sections.py、quad_fit.py、lanes.py、precinct.py、inn.py 与 sightlines.py 加 `--fetch`。已保留同版本数据的复测不需要下载。近照源文件需事先备好，网站链接只作来源说明。
- V88 的两条命令在同一缓存目录执行。重制需要 `cache.sqlite` 和 `quad/horizon88.json`。如果独立存放本轮东北视线缓存，先进入 `$work/prague/cupola/quad/ridge88`，执行 `sightlines.py --strahov` 和 `strahov.py --survey` 后回到上文的 cupola 工作目录。已生成的数据可直接用 `python3 "$c/strahov.py" "$w"` 核验，不需要市政网格缓存。
- V29 另用 `quad/roof29/cache.sqlite`，首次获取市政节点给 `westline.py` 加 `--fetch`。只核验已发布网格时，略去重制命令和 `--survey`。如需检查两个辅助机位，给 `westline_check.py` 加 `--frames /绝对路径/frames.json`，其中 `l20` 的定义见 [review.cjs](../roofline/review.cjs)，`crown10` 取 [views.json](views.json) 的原有眼位、目标点、镜头及画幅。给 `westline_light.py` 加 `--render` 和一组 1440 × 548 的截图路径可复测样区均值。

## 重制顺序

```sh
repo="$PWD"
c="$repo/scripts/europe/prague/cupola"
w="$repo/web/europe/prague/cupola"
export PYTHONPATH="$c:$repo/scripts/europe/prague:$repo/scripts/europe/ambulatory"
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
cd "$work/prague/cupola"
python3 "$c/sections.py"
python3 "$c/register.py"
python3 "$c/entrance.py"
python3 "$c/choir_fit.py"
python3 "$c/studies.py"
python3 "$c/copper_panels.py" --out "$w"
python3 "$c/road.py"
python3 "$c/tiles.py" --survey --out "$w"
node "$c/daylight.cjs" "$PWD" 160
python3 "$c/residuals.py"

mkdir -p quad
node "$c/quad_check.cjs" --survey "$PWD/quad"
python3 "$c/quad_fit.py" --survey --out "$w"
python3 "$c/distant.py"
python3 "$c/shadow_fit.py"
python3 "$c/sightlines.py" --out "$w"
python3 "$c/sightlines.py" --strahov --out "$w"
python3 "$c/strahov.py" "$w" --survey
mkdir -p quad/roof29
(
  cd quad/roof29
  python3 "$c/westline.py" --out "$w"
  python3 "$c/westline_check.py" --photo "$work/prague/roofline/tower/l29.jpg" --survey
  python3 "$c/westline_light.py" --photo "$work/prague/roofline/tower/l29.jpg"
)
python3 "$c/professed_survey.py"
python3 "$c/professed.py"
python3 "$c/professed_panels.py" --out "$w"
python3 "$c/lanes.py"
python3 "$c/grade_check.py"
python3 "$c/trinity.py"
python3 "$c/trinity_panels.py"
node "$c/daylight.cjs" "$PWD" 196 trinity
python3 "$c/precinct.py" --survey
python3 "$c/precinct_panels.py" --survey
python3 "$c/palace_roof.py" --survey --out "$w"
python3 "$c/inn.py" --survey
python3 "$c/stereo.py" --write
python3 "$c/wing_roofs.py" --out "$w"
python3 "$c/winter.py" --out "$w"
python3 "$c/may_street.py" --out "$w"
python3 "$c/panel_samples.py" --out "$w"
python3 "$c/inn_garden.py" --out "$w"
python3 "$c/s117.py"
node "$c/park_light.cjs" "$repo/教堂之城·飞屋旅行.html" "$PWD/quad/parking"
python3 "$c/parking.py" --out "$w" --glass
node "$c/daylight.cjs" "$PWD" 192 precinct
cd "$repo"
```

同一天复查可以复用 `quad/parking` 的五组环境反射和 `southHeight.npy`。后者来自 `quad/side.json` 的城市场景。测绘批次改变后需单独清掉该缓存。车窗采用每排共用的六面反射，换建筑、天空或灯光需由对应版本重烘。首批取自加入车列前的离线页。重烘时暂隐行人与停车组。只校正车位且保留原反射时，直接运行 `parking.py --out "$w"`。

南街地面与拱廊内地面有两个来源。`road.py` 调用 `lozenges.py` 生成菱纹及其定位矩阵，车辆及行人共用的地形修正必须同步更新 `lanes.py` 与 `lanes.js`。拱廊后墙更改时，通过 [arcades.py](../karmelitska/arcades.py) 的 `pavement` 重裁 `passage.json`，按原地形逐面插值。改了店招或桌椅要同时校正 `innStreet.js` 的走路边界，沿两块菜单牌后方走完转角。

制图脚本会写入项目的压缩贴图、查找表和机位。复核修改时保留既有图像散列，先看留出点，再做完整页面的原机位渲染。误差若只在参与取样的局部降低，应注明同源依赖。最终打包和浏览器回归见 [教堂之城](../../../../docs/modules/europe.md)。
