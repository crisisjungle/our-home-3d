# Hálsaból 木屋下方的车道草坡

两栋红屋和绿棚之间的 49 处暗斑，对应草墩、低灌木、石块和土色共同形成的区域。另用 8 个相互重叠的范围描述车道东缘连续草带。游戏只存范围、方向和疏密。每块石头的具体形状、植被种类、尺寸与颜色是近似值。原来的车道、地面高度和房屋碰撞沿用原值。右侧两条长暗痕由 [pasture-bands.js](../../../../web/iceland/pasture-bands.js) 另行描述。

## 依据与限制

- [Caio Cezar，Pexels 34476928](https://www.pexels.com/video/stunning-aerial-view-of-kirkjufell-mountain-34476928/) 第 1、7、13、23 帧和[同作者 34476920](https://www.pexels.com/video/dramatic-aerial-view-of-kirkjufell-mountain-34476920/) 第 9 帧用于定位。序号沿用项目已抽出的关键帧。
- 保留 34476928 的 18、27 帧，34476920 的 1 帧及[同作者 34476925](https://www.pexels.com/video/aerial-view-of-kirkjufell-mountain-iceland-34476925/) 第 18 帧检验植被位置。其相机与屋檐数据沿用已有计算。三段视频均依 [Pexels 许可](https://www.pexels.com/license/) 仅在本地量测，不作贴图或训练。
- [Grundarfjarðarbær 规划资料](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 中 DJI 0806、0809 拍于 2026 年 1 月 9 日，摄影者未单列。[Hálsaból 图库 01](https://www.halsabol.is/assets/images/Gallery/pic01.jpg) 拍于 2016 年 7 月 28 日。这三张照片仅在本地复核植被外观和大致分布，出处、日期和授权范围见[清单](sources.json)。季节和拍摄日期不同，不能逐株对照。

以四个屋檐端点的中位残差平移每张图的投影，避免把约 5 米的共同北向偏差传给车道边缘。以 25 厘米平面间距，在地面下 42 厘米至上方 1.2 米每 9 厘米尝试一次投影。五个机位中至少四个、并且低机位可见的局部暗斑才进入筛选。合并过近的峰，用局部二阶矩估计范围，再以车道遮罩避开砾石路。深度用于寻找同名点，不能作为实测草高或地面高程。

## 复算

从仓库外的重建资料目录运行。先备好 [SfM](../sfm.py)、[关键帧](../frames.py)、[屋檐测量](../cottages.py) 使用的相机与照片。`R` 指向工程根，`OUT` 指向外部临时目录，`HTML` 是本地打包文件。

```sh
L="$R/scripts/iceland/reconstruction/log22"
node "$L/drive-check.cjs" "$R" "$OUT"
python "$L/drive-verge.py" "$OUT" --municipal
EXTRA="$L/drive-views.json" FLOW=0 WIDTH=1280 HEIGHT=640 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/photos" still cutrow23,cutrow27,cutlook18,cutlow01,cutfarm806,cutfarm809
EXTRA="$L/drive-views.json" FLOW=0 WIDTH=1024 HEIGHT=576 SECONDS_PER=2.2 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/flight" motion route43,route46,route49,route52,meadseat,meaduptrack,meadedge,meadgorse,meadback,meadseatFall
```

省略 `--municipal` 可跳过市政图片复核。`drive-check.cjs` 无需原片，省略最后一个参数时不写文件。复算按屋檐归一化后的视角与同轨巡查共用 [drive-views.json](drive-views.json)。补充镜头的平移仅用于比较，游戏不依赖相机方向调整物件。

本次实机检查覆盖 6,624 丛低草、297 块石、39,995 个草石顶点。石脚均在坡面下，石面最高约 34 厘米，没有进入道路遮罩。暗斑在第 27 帧中有 39/49 处局部明暗差超过 0.085，在另一侧 34476925 的 18 帧中为 16/24，市政两机位为 30/49 和 29/49。最低角度 34476920 的 1 帧仅 26/49，靠绿棚方向的遮挡和植被高度仍有误差。这个阈值衡量局部对数亮度差，不代表绝对三维精度。
