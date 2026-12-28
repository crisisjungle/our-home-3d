# 下瀑石肩上的两股细水

这组工具在离线预览中取样，不参与游戏打包。靠南的 70 条水线从主股边缘绕过石肩，靠北的 12 条水线从另一侧浅槽绕进来。两片水到崖缘才合并。沿水路累计传播时间，减小岩角附近的横向摇摆，让水束有时间绕开突出的岩壁。

## 实景依据

[来源表](../return22_sources.json)记录网址、尺寸和 SHA-256。[Glenn Langhorst 的视频](https://www.pexels.com/video/waterfalls-falling-into-lake-13295821/)使用从零编号的第 30 帧，对照 [Simon Strehl 的 68](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg)、[Joe deSousa 的 84](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg) 和 [Eric Kilby 的 106](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_from_Below.jpg)。这些观测沿用 [下潭的相机和畸变参数](../pool27/README.md)。本次没有添加照片纹理。高亮水丝开始分开的位置约在场景北 7.3 米、高 7.2 米，下一道石阶约高 4.8 米，右侧细丝延至北约 8.6 米。

[fit.py](fit.py) 中的八组标记使用 1152 × 648 校正图上的像素坐标。它在常态水面各顶点的时间均值之间插值，按四个视角的联合像素误差选择最接近标记的位置。四视角的像素距离中位 5.64，按每次三个视角选点、用另一个核对时，中位 6.88，最大 23.89。后者在细丝尾部。误差只描述几何上能否经过标记附近。图像来自不同日期，曝光和流量不同，不能追踪同一批水滴，也无法量出真实流量。

## 复算

在仓库根目录设定 GAME 为离线 HTML 的绝对路径、OUT 为仓库外的临时输出目录。需要项目依赖、Chrome 和 FFmpeg，像素投影另需 Python、NumPy。录制使用两条实际游戏相机路径，每条六秒。批量比较时保留同一输出尺寸、时间和水位。

```sh
D=scripts/iceland/reconstruction/rill29
mkdir -p "$OUT"
for s in 0 1 2
do
  EXTRA="$D/views.json" WIDTH=1152 FLOW="$s" SECONDS_PER=6 \
    node scripts/iceland/survey.cjs "$GAME" "$OUT/$s" motion rillRise,rillDrift
done
node "$D/capture.cjs" "$GAME" "$OUT/readback" \
  "$OUT/0/survey.json" "$OUT/1/survey.json" "$OUT/2/survey.json"
node "$D/validate.cjs" "$OUT/readback"
python -B "$D/fit.py" "$OUT/readback"
```

仅核对水体时，可以省略录制和三个 survey.json 参数。与原片对照的静帧可用 [pool27 的复算入口](../pool27/rebuild.py)生成。两段镜头都从 4.3 秒重置水面时钟，每档仅读回一组 180 帧。

[结果](checks.json)由浏览器运行 [水体顶点着色器](../gpu-channel.cjs)取得。以实际变形后的水面求接水深度，并在水面三角形和场景岩体三角形之间做双向线段检查。三档共 6,531,840 个水面三角形样本，未检出与岩壁相交。44,280 条逐帧水路都只下穿潭面一次。入口最小浸入约 2 厘米，尾部最小浸入约 25.6 厘米。每帧相机周围 25 个位置抽查飞行高度，最小余量 0.96 米。采样之外的时刻、碎滴、视觉遮挡和自由飞行仍需实际巡看。
