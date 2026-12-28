# 镇西溪口与双砾滩

[地形和局部反差](../../../../web/iceland/foreshore.json)覆盖镇西公路以北 E1140–1360、N−480 至 −340 米。半米网格叠加在原有两层地形上，沿外圈保留旧高度。靠水的两片低滩、溪沟和凸出的草坎随水面和视角发生遮挡。岩石与围栏独立建模。没有在水面或远景上叠照片。

## 原件和权利

- Sergei Gussev 于 2015 年 6 月 28 日在地面拍摄的 [170](https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg) 和 [172](https://commons.wikimedia.org/wiki/File:Iceland_(19825057230).jpg) 为双目来源，两张均为 3264 × 2448。依据 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) 做镜头校正、三角测量、高度融合和去低频反差提取。
- 同作者同许可的 [173](https://commons.wikimedia.org/wiki/File:Iceland_(20013053155).jpg) 用于核对草坎侧面。[175](https://commons.wikimedia.org/wiki/File:Iceland_(19390495854).jpg)、[176](https://commons.wikimedia.org/wiki/File:Iceland_(20013088635).jpg)、[177](https://commons.wikimedia.org/wiki/File:Iceland_(45876991612).jpg)、[178](https://commons.wikimedia.org/wiki/File:Iceland_(19986871296).jpg) 用于近岸对照，未将其像素融合进网格或反差图。177 的两个视角来自同一张全景的 3840 × 1060 预览，176 的位置接近 172。均为看过的资料，不能视为四次独立盲测。
- 远离观测的坡地取 [Porter 等人的 ArcticDEM 4.1](https://doi.org/10.7910/DVN/3VDC4W) 2 米栅格，按当地海平面估计减去 63.92 米。[Náttúrufræðistofnun 1991 年 7 月 22 日历史航片](https://gatt.natt.is/geonetwork/srv/api/records/4fd787a1-5f3f-43ab-8d23-280ecbe6a3fb?language=eng) 经裁切、重投影与转灰度后用于目视辨认旧汊道，未将航片亮度作为高程。两者均按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。道路避让沿用 [© OpenStreetMap contributors，ODbL](https://www.openstreetmap.org/copyright) 的既有数据。
- [来源表](sources.json)含原件、分辨率、日期、许可、摘要和软件版本。[分镜](routes28.json)及[照片机位](check.json)供检查用。没有分发原照片。

## 复算

需 Python 3.11 以上、NumPy、SciPy、OpenCV、Rasterio。下载模式另需 certifi。以下在仓库根目录运行。缓存可含 refs/video/clips/phone/170.jpg 与 172.jpg，也可将两张原图直接放在缓存根目录。缺少原图或 DEM 时加 `--download`，只读取必需原图和高程窗口。在输出目录内临时计算，运行结束自动回收密集匹配数据。

```sh
python -B scripts/iceland/reconstruction/shore28/rebuild.py \
  --cache "$K" --dem "$I/geo/arctic2.tif" --out "$K/check-shore" \
  --refit --verify-runtime

python -B scripts/iceland/reconstruction/shore28/audit28.py \
  "$PREVIEW" "$K/check-shore"
```

1. 重估双目外参时，利用原有山峰标定作远处约束，用近岸 SIFT 点拟合共用径向校正和相对姿态。随机留出两成近岸特征检查，极线残差中位约 0.15 像素。以 GNSS、溪口和高程窗口估计 170 号相机 E1296.25、N−461.75、H9.05 米。3.2 米基线再乘 0.989，尺度和绝对位置仍有不确定性。复算使用 [固定标定](fit.json)，开启 `--refit` 另印新旧系数差值。不同图像库、投影库或压缩库可能带来字节差异。
2. 1920 像素焦距校正后做双向 SGBM，反查容差 0.85 像素。429,030 个通过几何筛选的像素匹配经干滩掩膜、格内离散度与局部一致性过滤，保留 2,706 个半米观测格。模型对此批格点的高程差中位约从 0.91 米降到 0.05 米。这是拟合残差，不能代表绝对实测精度。
3. 在两张照片都能辨认、离地有限且反差方向一致的干燥区域，仅保留零均值反差。细节图采样间隔 6.25 厘米，未观测处用中性值。近岸地形按 4 厘米步长存储，另有植被和岩石权重。碎石轮廓、围栏、缺失坡面、潮位及旧溪流走向有推算成分。个别小石仍可能带有细小静态阴影，石头和围栏没有单独的碰撞壳。
4. [校核点](observed.json)在 1280 × 720 配准图上按预设近岸行区每隔 64 像素找蓝色水体转为干滩的边界，避开草坡和画幅外区域。按地形三角形追踪近岸首个遮挡，超出底部按图边截断，忽略单块碎石。110 处纵向偏差中位 45.5 → 4.0 像素，其中 175、176、177、178 共 63 处为 42.0 → 3.6 像素。178 只在底边取到五处，中位 14.0 → 10.8 像素。对照结果存入输出目录 shoreline.json。
5. WebGL 复核需项目现有 Node、Playwright 和 ffmpeg。第二条命令重录 11 段六种天气的自由相机轨迹，再读回实际几何与纹理预算。合入前的[轨迹核验](paired.json)共 726 帧，两次位置、朝向和光照档位逐帧相同。局部共享边高程差为零，6,140 块石头均穿过地形表面，最大露出 0.70 米。水面 9 个、近岸地表 13 个片元采样器，整个场景最大仍为 16。录像由相机检查入口生成，飞屋控制另由 record.cjs 验证。
