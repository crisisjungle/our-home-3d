# 停车场出口与 54 号公路

复查 [Caio Cezar 的 34476920](https://www.pexels.com/video/dramatic-aerial-view-of-kirkjufell-mountain-34476920/) 时，原片下缘能看到发暗的出口、三角牌和地面的六枚让行标记。这里位于公路南侧，和东北方向的 Hálsaból 入口是两处路口。地上图案和牌面用几何及已有画布绘制。游戏没有收录原片。道路和原点沿用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 道路 13690530、543486428 与 818169507。

## 几何处理

- [路口范围和路面](../../../../web/iceland/parking-plan.js) 从 E −41.1、N 286.7 米开始，第一轴是西侧来车方向，第二轴指向停车场。两帧原片按车道纵向量到三角标记的平均间距 1.030 和 1.029 米，模型取 1.025 米。标记长度、磨损和肩线走向有估计。出口宽度接回停车场原有轮廓。新旧高度格共 450,141 个样点，逐项一致。
- [标志](../../../../web/iceland/roadside.js) 高 2.363 米，使用和农场入口相同的画布区域和金属支杆。牌杆进入飞行避障。给两条相接的 [道路](../../../../web/iceland/road-profile.js) 增加同一条接边，使宽度和两侧三角网连续。取消 [路口](../../../../web/iceland/paving.js) 内穿过车辆转向区的双线，接合南侧路肩。
- [市政附件](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 中 2026 年 1 月 9 日 DJI 0809、0828 用于测量，0806 辅助辨认出口外形。两张斜拍交会得到牌面观测位置高出杆脚约 2.02 米。市政反算点与沿航拍及现有道路放置的游戏杆脚水平相差约 6.4 米，高差约 0.90 米。模型保留公路中线，未用这一点平移整个道路网。跨时相的几何仍有不确定性。
- 34476920 的第 14、44 帧用于路面和标志检查。1080p 对应的六枚三角中心横向偏差约 1.4 到 3.7 像素，纵向约 9.6 到 12.1 像素。第 74 帧只露出牌面上部，纵向偏差约 19 像素。显著高于同镜头的远景轮廓误差，可能与近处相机位置和路基高程的误差共同有关。

## 复算

从重建缓存根目录执行，`B=$R/scripts/iceland/reconstruction`。使用 [carpark.py](../carpark.py) 的 0828 位姿和 [municipal.py](../municipal.py) 的 0809 位姿，需有 `refs/air14/data/c20.json` 的附加相机解。实拍坐标记录在 [survey.py](survey.py)。网格检查从游戏模块直接导出。

```sh
node "$B/exit29/grid.cjs"
PYTHONPATH="$B" python "$B/exit29/survey.py"
node "$R/tests/iceland-parking.cjs"
node "$R/tests/iceland-roads.cjs"
node "$R/tests/iceland-farm-entry.cjs"
EXTRA="$R/scripts/iceland/compare/views.json" WIDTH=1440 SECONDS_PER=8 \
  node "$R/scripts/iceland/survey.cjs" "$HTML" "$PWD/exit-film" motion yardFly29
```

