# 下瀑南支的岩槽和接水台

在[下瀑模型](../../../../web/iceland/falls.js)里，sideSlot 定义绕石小水槽的中线。水槽从东 53.08 米入水，东 55.24 米离开石唇，在东 56.05 米落到下一级，东 57.71 米汇入南支。石唇至接水处约 0.786 米的落差对应 0.400 秒自由落体时间。上下游被石头和白水遮住的部分沿水路补齐。水槽网格随流量重建，仍用原来的水流时钟。接水台同时接住邻近的大水帘。

## 证据和局限

- [Glenn Langhorst 的 Pexels 13295821](https://www.pexels.com/video/waterfalls-falling-into-lake-13295821/) 用于枯水观察。取从零起算的第 30 帧，沿用 [jets_camera.py](../jets_camera.py) 位姿。按 540 × 960 坐标从 (3, 386) 裁 448 × 252，放大到 1152 × 648 得到 westG。
- Joe deSousa 的 [83](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(29432886018).jpg) 和 [84](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg) 均为 CC0 1.0。[Eric Kilby 的 106](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_from_Below.jpg) 为 CC BY-SA 2.0，[Simon Strehl 的 68](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg) 为 CC BY 4.0。见[原图及哈希](../return22_sources.json)、[相机与裁图说明](../pool27/README.md)和[总署名](../../../../THIRD-PARTY.txt)。静照按各自畸变校准，在 (60.35, 2.60, 5.51) 处取高 8.71 米的横幅窗口。视频和这些窗口只用于测量，未新增贴图、训练数据或游戏内影片。
- [fit.py](fit.py) 重投影手标的起落位置，使用 westG、west83 两视图给出主估计。两点为东、北、高 (54.906, −0.170, 8.528) 和 (56.116, −0.298, 7.732) 米。为让水路穿过现有岩隙，游戏将起点向东移约 33 厘米。模型中线在这两张图中的误差为 2.6 到 6.4 像素。另用 106 和 68 检查形态。84 中相邻白水合流，按同一亮边读数时落点偏约 37 像素。把它也纳入拟合会使落点向西移约 1 米。受水位、曝光和遮挡影响，只能估计水路，不能拿它当静态岩点或绝对测深。

## 复算

在项目外的素材缓存根目录执行。R 为工程根绝对路径，HTML 为同版离线预览。使用工程的 Node 依赖、Chrome、FFmpeg 和重建环境的 Python。视频文件 refs/air14/clips/Glenn-13295821.mp4 的 SHA-256 为 9e53340e8698d7d15e714a7649f40fa5997c9812282ea582290f6d0a35ae37c1。仅核验接水和净空时可略过 Glenn 录制与 measure.py。

```sh
B="$R/scripts/iceland/reconstruction"
D="$B/slot33"
export JETS_DIR="$PWD/work/slot33" PYTHONPATH="$B"
mkdir -p "$JETS_DIR"
python -B "$D/fit.py" > "$JETS_DIR/geometry.json"
EXTRA="$D/views.json" WIDTH=1080 HEIGHT=1920 FLOW=0 SECONDS_PER=3.6 \
  node "$R/scripts/iceland/survey.cjs" "$HTML" "$JETS_DIR/candidate/Glenn" motion Glenn
python -B "$D/measure.py" ref candidate > "$JETS_DIR/compare.json"
node "$D/contacts.cjs" "$HTML" "$JETS_DIR/gpu"
ICELAND_SLOT_GPU="$JETS_DIR/gpu" node "$R/tests/iceland-cascade.cjs"
for take in 0-fly33 0-slot33 0-climb33 1-slot33 2-slot33 2-climb33
do
  EXTRA="$D/views.json" WIDTH=1152 HEIGHT=648 FLOW="${take%-*}" SECONDS_PER=4 \
    node "$R/scripts/iceland/survey.cjs" "$HTML" "$JETS_DIR/candidate/$take" motion "${take#*-}"
done
node "$D/hull.cjs" "$HTML" "$JETS_DIR"/candidate/[012]-*/survey.json
```

## 如何读数

[记录](checks.json)中的 before 为补入南槽前的预览，candidate 还包含南岸岩脚收边。两者的视角和时钟相同。预览哈希用于识别录屏来源。若可用旧预览，按上面的方法写到 before 目录，给 measure.py 依次传 ref before candidate。白水按 30 Hz 的前 108 帧计数。实拍先用静态背景稳像，取亮度超过 140 的像素比例。这个值受曝光影响。另记录平均灰度及相邻帧灰度绝对差。速度为扣掉时间均值后对相隔 1、2 帧的小块做归一化互相关匹配，以 540 × 960 图像中每帧移动的像素计。没有可靠匹配时不记速度。

| 区域或指标 | 实拍 | 改动前 | 本次 |
| --- | ---: | ---: | ---: |
| 南侧唇口亮水占比 | 64.36% | 15.60% | 61.06% |
| 小槽亮水占比 | 18.78% | 0% | 16.13% |
| 接水台亮水占比 | 27.47% | 89.20% | 17.86% |
| 台阶 (73, 480) 下移像素中位数 | 0.464 | 3.459 | 1.052 |
| 北主帘 (450, 540) 下移像素中位数 | 9.389 | 9.176 | 9.169 |
| 小槽相邻帧灰度绝对差 | 13.08 | 0.01 | 6.02 |
| 下段水帘相邻帧灰度绝对差 | 20.00 | 12.97 | 12.97 |

接水台露出的暗面仍比实拍多。小槽和下段水帘的明暗变化仍偏弱。这里的速度表示亮纹投影在画面上的移动，无法直接换算成立方米流量。

[接触测试](contacts.cjs)在普通回归时检查未扰动网格，指定 ICELAND_SLOT_GPU 还会比对顶点输入和三角索引，再核验[实际着色器](../gpu-channel.cjs)回读。dry 和 wet 分别代表这两种检查，stage 0、1、2 分别为枯、常、丰。每档从 4.3 秒起每 0.437 秒取一帧，共 13 帧。

- 岩槽的 199,836 个三角形样本做双向边面相交检查，未检出穿岩。904,878 个顶点、边中点和面心样本到岩床的最小竖向间隔 3.09 厘米。旁侧主流进入接水台之前另查 122,265 个顶点。水槽进出口最小浸入 8.22 和 3.53 厘米，水面到场景的飞行高度界限至少 32.86 厘米。
- 三档各 74 条主流水路逐段与变形后的接水台求交，2,886 次均接水。首个交点落在各水路归一化进度的 0.893 到 0.988 之间。结果只代表抽样时刻及指定网格，不涵盖全部水滴。
- [航线检查](hull.cjs)逐帧查询运行时地表。fly33 共 120 帧，每帧核对中心和半径 5.4、10.1 米两圈各 20 点，最低余量 4.23 米。slot33 和 climb33 为检查水岩交界的近景镜头，最低镜头余量分别约 0.40、0.92 米。这两条路线不能当作整栋飞屋的飞行净空证明。
