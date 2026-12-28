# Hálsaból 林带与砾石路

从瀑布上方看两间红色木屋，取白楼方向的支路和垒石墙旁的上坡路作为参照。车道中心、既有石墙、排水沟和地面高程沿用原值。[庭院材质](../../../../web/iceland/yard.js) 让秋暮的湿砾石更暗，七月干砂更浅。上坡尽头和门前从裸地向草皮过渡。[林带](../../../../web/iceland/gardens.js) 沿用原树根与原飞行净空，低枝在原树冠范围内向坡下展开，枝轴随叶簇弯曲。[枝叶材质](../../../../web/iceland/settlement.js) 在枝梢间保留明暗差。两间木屋的几何、窗户和阴影仍沿用[原测量](solar.md)。

## 实景依据

- [Caio Cezar 34476928](https://www.pexels.com/video/stunning-aerial-view-of-kirkjufell-mountain-34476928/) 第 1、7、13、23 个关键帧和[同作者 34476920](https://www.pexels.com/video/dramatic-aerial-view-of-kirkjufell-mountain-34476920/) 第 9 个关键帧用于选取范围。留出前一段第 18、27 帧和后一段第 1 帧检查。帧号沿用[车道草坡](drive.md)，同一航线内角度相关。依据 [Pexels 许可](https://www.pexels.com/license/) 仅在本地检查和量测，未作贴图或训练。
- [Grundarfjarðarbær 规划资料](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 中 DJI 0806、0809 拍于 2026 年 1 月 9 日，摄影者未单列。冬季影像仅用来复核树带走向与疏密，游戏以白昼照明拍摄。
- [Hálsaból 屋主图库](https://www.halsabol.is/gallery.php) 中 01、02、14 和 15 用于核对七月干砂、石墙、露台和儿童区周围是否连贯。01 拍于 2016 年 7 月 28 日，其入口与较晚航拍有差异。路口按[多帧棚顶测量](entry.md)保留绿棚。照片、日期与用途见[来源清单](sources.json)。这些照片仅用于本地比较。

## 量测方法和限制

沿用 [drive-verge.py](drive-verge.py) 的四个屋檐端点中位平移。原图按校正后的投影取样，渲染图按相机原始投影取样。每条路取横距中心 1.19 米以内的像素和两边 4 至 7.7 米间的像素，分别取每个显示色彩通道的中位数，再用三通道均值相除。越接近 1，路与两旁草坡的亮度越接近。车道的转弯和近屋处会混入建筑、土色、阴影。

| 三个留出角度的中位亮度比 | 实拍 | 原版 | 调整后 |
| --- | ---: | ---: | ---: |
| 通向白楼的支路 | 1.059 | 1.620 | 1.038 |
| 垒石墙旁上坡路 | 1.093 | 1.788 | 1.078 |
| 两间木屋之间的短支路 | 1.368 | 1.329 | 1.282 |

短支路受屋檐遮挡和斜视压缩，留出角度的误差从 0.039 增至 0.086。冬季两角度上坡路的实拍比值是 0.901，白昼实机为 1.401。没有按冬季亮度调整夏秋材质。

沿防风林已有中心线，由 E−130 至 −74 米分为七段，每段 8 米。以 20 厘米步长按高度投影，取低于邻近草坡亮度 68.1% 的暗区，按段取中位数。以三张留出图的中位值为参照，暗区厚度绝对误差的七段均值由 2.114 降至 1.100，暗区顶缘由 1.871 降至 1.829。这里的单位是投影平面上的表观米数，受坡形、遮挡和光照影响，不能用作树高测量。坡上的零散深色树团仍缺乏足以确定各株高度的测量。

## 本地复算

在仓库外的重建资料目录运行。`R` 为工程根，`OUT` 为外部临时目录，`HTML` 为本地打包文件。原始影像、相机、依赖和缓存要求与[车道草坡](drive.md)相同，需包含两张市政影像。单独运行接地检查和同轨录屏时无需原片。

```sh
L="$R/scripts/iceland/reconstruction/log22"
node "$L/wind-check.cjs" "$R" "$OUT"
node "$L/drive-check.cjs" "$R" "$OUT"
node "$L/post-check.cjs" "$R"
export EXTRA="$L/wind-views.json" FLOW=0
S="$R/scripts/iceland/survey.cjs"
V=beltarc01Fall,beltarc07Fall,beltrow13Fall,beltrow23Fall,beltlow09Fall,beltrow27Fall,beltarc18Fall,beltlow01Fall,beltfarm806Day,beltfarm809Day
WIDTH=1264 HEIGHT=632 node "$S" "$HTML" "$OUT/still" still "$V"
python "$L/wind.py" "$OUT" "$OUT/still"
WIDTH=1264 HEIGHT=632 node "$S" "$HTML" "$OUT/july" still belt01July,belt02July,belt14July,belt15July,beltdriveJuly,beltdriveDay,beltdriveFall
WIDTH=1024 HEIGHT=512 SECONDS_PER=13 node "$S" "$HTML" "$OUT/air" motion windZoomFall
WIDTH=1024 HEIGHT=576 SECONDS_PER=1.8 node "$S" "$HTML" "$OUT/low" motion beltdriveJuly,belttyreJuly,beltbareJuly,beltforkJuly,beltgateDay,beltrootsJuly,beltrowJuly,beltreverseDay,beltpairFall,beltapproachSun
WIDTH=1136 HEIGHT=568 SAMPLES=28 node "$S" "$HTML" "$OUT/speed" bench beltgateDay,beltwideFall,beltdriveJuly,beltreverseDay,beltknollDay,beltrowDay
```

[林带检查](wind-check.cjs) 从实机模型读取 116,226 个林带顶点，考虑东向和西向各 4.6 厘米的最大风摆后，距飞行下限的最小余量为 7.37 厘米。另对后坡 504 个树根逐一检查，最浅埋深约 12.34 厘米。以 25 厘米网格在 E−184 至 −4、N560 至 770 检查了 606,361 个位置。与改前相比，`map.bin` 中的原地面、可见地面、飞行下限和路肩四项均一致，`ruts.bin` 和 `roots.json` 也逐字节一致。对照时可向 [wind.py](wind.py) 传入多个同分辨率截图目录。

[同轨镜头](wind-views.json) 中 `windZoomFall` 与[航线 A](../../compare/views.json)共享相机位置和朝向。截取原 3840 × 2160 画幅左上角 (96, 1280) 起的 1536 × 768 区域，在渲染端直接偏移光心。录制从第 13 秒开始以保留第 14 秒的样条切线。对照时用零起算的实拍帧 455 至 784 和实机帧 51 至 380，对应 A 的 14.7 至 25.7 秒，共 330 帧。另录 540 帧贴地与逆向巡查，前后两版的相机路径一致。

两轮交错复飞的六个机位中，各组中位帧耗时的中位数为原版 11.85 毫秒、调整后 11.55 毫秒。各组第 90 百分位的中位数为 13.85 和 14.15 毫秒。测试包含同步读回，本机有并行渲染任务。木屋一带未显示上瀑高斯点，结果仅用于排查局部异常，不能代表整条航线的交互帧率。
