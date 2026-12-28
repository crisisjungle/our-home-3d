# 上瀑水帘、落水和石冠的复测

[Filippo V 的 Pexels 32153148](https://www.pexels.com/video/breathtaking-view-of-kirkjufell-mountain-32153148/) 第 30 帧用于校准机位，编号从零开始。视频仅供观测，原片和原声未写入游戏。来源与许可见[第三方材料](../../../../THIRD-PARTY.txt)。这里比较的是画面里水纹的移动，不能由单机位直接推出以米每秒计的真实流速、水深或拍摄季节。

枯水期的前股水帘在放流时分层，入潭的气泡沿当地回流向岩石展开。浪头会短暂淹过石冠。采用原有岩面采样，枯水水膜由 26 行延长到 52 行，常水 68 行、丰水 74 行。石冠上正向位移用平滑上限约束，向下的波动保持原幅。水量改变时重建网格。昼夜和天空变换不触发水路切换。

## 重复测量

在项目外的实拍缓存根目录执行。设 `R` 为工程根目录，`HTML` 为与源码一致的离线预览。需要工程的 Node 依赖、Chrome、FFmpeg 和重建用 Python 环境。实拍放在 `refs/air14/clips/Filippo-32153148.mp4`，SHA-256 为 `f3788e84247cb99c2394c65667b3126ebb3ebb5a6f2421754fda8bad74b1b853`。

```sh
B="$R/scripts/iceland/reconstruction"
D="$B/wash32"
export JETS_DIR="$PWD/work/wash32" PYTHONPATH="$B"
mkdir -p "$JETS_DIR"
EXTRA="$D/views.json" WIDTH=1200 HEIGHT=1600 FLOW=0 SECONDS_PER=3.6 \
  node "$R/scripts/iceland/survey.cjs" "$HTML" "$JETS_DIR/candidate/Filippo" motion Filippo
python "$D/measure.py" ref candidate > "$JETS_DIR/comparison.json"
node "$D/contacts.cjs" "$HTML" "$JETS_DIR/gpu"
ICELAND_WASH_GPU="$JETS_DIR/gpu" node "$R/tests/iceland-water.cjs"
for level in 0 1 2
do
  EXTRA="$D/views.json" WIDTH=1280 HEIGHT=720 FLOW="$level" SECONDS_PER=5.8 \
    node "$R/scripts/iceland/survey.cjs" "$HTML" "$JETS_DIR/flight-$level" motion sweep32
done
```

- 仅复测渲染时可运行 `measure.py candidate`。旧版复拍时将输出放在 `$JETS_DIR/before/Filippo`，运行 `measure.py ref before candidate`。三档飞行使用相同的七个观察姿态，不操作飞屋。
- [测量脚本](measure.py)调用 [jets_motion.py](../jets_motion.py)，以静态岸石做双向光流配准。固定机位每秒 30 帧，截取最初 108 帧，模拟从 4.3 秒开始。以 600 × 800 为坐标系，每格实际取 2 × 2 像素。灰度区间为 0 到 255。水纹运动在去时均值的灰度窗口内用归一化相关峰估计。一个和两个帧间隔分别计算，峰值未过筛时不填零。
- [留档数字](checks.json)中 summary 依次为平均灰度、亮于 140 的百分比、相邻帧平均绝对灰度差。probes 按 x,y 命名，每行依次为帧间隔、有效匹配数、向右和向下的中位像素位移，位移均已换算成每帧。实拍、改动前、改动后对应 reference、before、after。保留旧测量可在历史构建不再可用时对照。所用离线页面 SHA-256 分别为 `32ada9d7abf4b988c2dd4d86f8df44287009cfd223854a201a08e0107b237c21`、`b55b8a5f94a82224c4fd8524b6ca817a8659a0965ec515c01d7811eefea443a4`。
- 前股相邻帧平均绝对灰度差为实拍 11.48、原版 30.46、新版 11.67。四个高度的一帧间隔位移分量与实拍最大相差约 0.14 像素。后股着水处亮于 140 的面积由 50.1% 变成 91.7%，实拍为 96.3%。靠石的 250,623 处仍明显偏慢。水量、曝光、构图、浏览器和编码器都会影响估计，不能据此认定整条瀑布都达到该精度。
- [顶点回读](contacts.cjs)使用 [实际 WebGL2 顶点程序](../gpu-channel.cjs)，从 4.3 秒开始每 0.437 秒取一次，每档 19 次。对高于 10.92 米的顶点、三边中点和重心使用[既有石块三角形检测](../../../../tests/iceland-water.cjs)。三档合计 1,264,060 次高度检测，岩面上方间距在 9.34 至 44.76 毫米之间，满足大于 0 且小于 46 毫米的既有要求。该测试不覆盖采样之外的全部时刻。未设置 `ICELAND_WASH_GPU` 时照常执行不带浏览器的几何测试。
