# 南支瀑布从崖顶到水潭

位于教会山上瀑最南端，水流越过苔面之后绕开两处岩肩。岩面由 [喷溅区配准](spray_match.py) 和 [岩唇求解](spray_wall.py) 决定。运动由 [南支流线](../../../web/iceland/south-plume.js)、[水帘](../../../web/iceland/falls.js) 和 [飞沫](../../../web/iceland/fall-spray.js) 共同生成。水帘保留空隙，主股边界、发射点、落点和回弹沿同一流线变化。透明着色的两个绘制通道使用同一时钟。枯水期的窄流另见 [thread_fit.py](thread_fit.py)。

## 实拍投影

沿用 [facet_views.py](facet_views.py) 解算的局部相机及畸变参数，原片编号与 [素材说明](../../../THIRD-PARTY.txt) 的作者和文件名对应。#36、#76、#99 用于调常水轮廓。#135 与 #24 水量、曝光和取景均不同，用于观察盛水外形。旧照片拍摄时没有现有观景台，局部帧组使用 `HISTORIC_BANK=1` 隐藏台面。正常游戏、驾驶和现代航拍对照保留台面。

[arc_views.py](arc_views.py) 对每幅图取同一 960 × 1280 镜头裁切，在十条横向窄带内计算白水亮度权重，测量水股中心和累计权重 5%、95% 的两条边界。投影后的照片与同机位 12 帧均值比较。原形取第 27 轮岩壁更新后、调整南支之前的游戏，复核版为第 28 轮的 A17。

|机位|原中心差 px|复核中心差 px|原边界差 px|复核边界差 px|复核下半段白水量相对照片|
|---|---:|---:|---:|---:|---:|
|36|97.3|17.1|72.5|17.0|105%|
|76|73.8|11.6|58.9|12.7|90%|
|99|67.0|16.5|61.4|18.5|101%|
|135|58.6|19.8|49.9|19.0|248%|
|24|92.6|23.0|75.1|16.7|76%|

数值为局部画面内的投影误差，包含手工限定窗口的影响。亮度面积受曝光、快门、阴影及水雾影响，无法换算成流量。尤其 #135 的暗部和 #24 的亮部差距较大，不宜简单把两者的亮度平均作目标。

## 动态穿插核验

从工程根目录设置 `R=$PWD` 和 `B=$R/scripts/iceland/reconstruction`。在重建数据根目录运行，`H` 指当前版本独立 HTML。需完成 [肘部多视角](facet_views.py) 和 [喷溅区](spray_match.py) 的输入准备，保留干岩解算和 `refs/native` 原片。

```sh
export PYTHONPATH="$B:$PWD/work/town"
node "$B/arc-scan.cjs" "$H" 145
python "$B/arc_check.py"
python "$B/arc_views.py" --prepare
# VERSION 和 H 成对设置，旧版与复核版各做一次
for FLOW in 1 2
do
  FLOW="$FLOW" EXTRA="$PWD/work/arc28/river.json" HISTORIC_BANK=1 WIDTH=960 HEIGHT=1280 SAMPLES=12 \
    node "$R/scripts/iceland/survey.cjs" "$H" "$PWD/work/arc28/river-$VERSION-$FLOW" \
    series river99,river36,river76,river135,river24
done
python "$B/arc_views.py" bank27 a17
```

[arc-scan.cjs](arc-scan.cjs) 从画面正在使用的顶点着色器取回两个水位各 145 个时刻的帘面。三角面内再细分，对 [outlet-bed.cjs](outlet-bed.cjs) 导出的网格按北向和高度栅格化，每格 6 毫米。A17 常水 12,092,596 个样点、盛水 13,117,686 个样点。在水流覆盖的东向投影上，最小余量约 2.9 和 13.0 厘米。17,794 和 20,867 条下行飞沫各检查 65 个时刻，在东西最不利风偏下另扫 9 个南北偏移，范围为正负 0.16 米每秒。5,715 和 8,443 条回弹轨迹单独采样。没有检出落入岩后的样点。检查覆盖这段岩壁的离散样点，不构成连续空间的无碰撞证明。

