# Hálsaból 牧场路口

[垒石墙、旧轮和绿棚](../../../../web/iceland/gardens.js) 位于牧场路南端。低飞时看到的短黑线原是墙顶，旧墙几乎平行于棚顶。六个斜视角都显示墙线向棚体靠拢，两者接近垂直。坡上的另两条暗带仍沿用 [pasture-bands.js](../../../../web/iceland/pasture-bands.js)。

## 定位

- [Caio Cezar，Pexels 34476928](https://www.pexels.com/video/stunning-aerial-view-of-kirkjufell-mountain-34476928/) 第 1、7、13、18、23、27 个抽取帧给出墙的北端、可见墙线的方向及棚顶四角。[Pexels 许可](https://www.pexels.com/license/) 下仅本地量测，未作贴图或训练。
- [Grundarfjarðarbær 规划资料](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 中 DJI 0806、0809 拍于 2026 年 1 月 9 日，未单列摄影者。冬季照片仅用来从另一季节复核棚顶。[Hálsaból 01](https://www.halsabol.is/assets/images/Gallery/pic01.jpg) 拍于 2016 年 7 月 28 日，给出道路侧的旧轮与垒石外观，当时画面没有绿棚。均为本地对照，见 [来源清单](sources.json)。轮轴背撑、石缝、波纹和材料细节按可见外观推定。

沿用[木屋下方草坡](drive.md)的四点屋檐校正。以 384 × 192 原始像素裁切图量角，取两点拟合每条墙线的投影。北端按点拟合，南端仅约束方向。以常见集装箱长宽 6.058 × 2.438 米作弱先验，六帧顶面拟合长 6.07 米，方位约 23.9°，连同冬季图求解为 6.15 米、23.6°。实机保留绿棚中心和最高碰撞面，取 6.04 × 2.42 米，方位 23.3°，墙从 E−96.05 N592.71 到 E−90.08 N577.79。碰撞矩形随棚转动，未改路网、地面或后续随机植被序列。

在六个参与拟合的视角，墙线投影角度误差中位数从 41.1° 降至 2.9°，棚顶长边从 6.5° 降至 1.8°。将投影与照片棚顶中心对齐后，每视角四角平均残差的中位数从 5.29 降到 1.67 像素，墙起点的同类误差仍有 17.35 像素。屋檐以外存在系统偏差，棚的深度、墙长和绝对坐标均有不确定性。

## 复算

`R` 指工程根，`OUT` 为仓库外临时目录，`HTML` 为本地包。脚本只需现有运行资源、NumPy 和 SciPy。照片上标记的原始像素位置及对应机位已分别保存在 [entry.py](entry.py) 和 [entry-views.json](entry-views.json)。

```sh
L="$R/scripts/iceland/reconstruction/log22"
node "$L/entry-check.cjs" "$R" "$OUT"
python "$L/entry.py" "$OUT"
EXTRA="$L/entry-views.json" FLOW=0 WIDTH=1152 HEIGHT=576 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/photos" still boxarc01,boxarc07,boxrow13,boxarc18,boxrow23,boxrow27,boxfarm806,boxfarm809
EXTRA="$L/entry-views.json" FLOW=0 WIDTH=1024 HEIGHT=576 SECONDS_PER=1.95 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/flight" motion boxsight,boxsouth,boxwest,boxwheel,boxrear,boxfront,boxeast,boxroad
```

[entry-check.cjs](entry-check.cjs) 核对场景实际三角形与构件，并输出坡面与几何供 Python 复算。按每米 108 格、2 毫米交叠阈值估测各块石的垂直包络接触，187 块石中 49 块直接落地，其余经邻石与底层连通。轮毂组也与墙相接。包络法只能排查明显悬空，不能代替逐三角形接触或受力计算。墙顶最高约 0.76 米，棚顶距碰撞面约 4 厘米。
