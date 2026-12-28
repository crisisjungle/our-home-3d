# Hóp 湖的两条水线

湖位于教会山西北、浅屋顶农舍与海边石滩之间。从家起飞后左转约 16°，向西北加速飞行约 2.5 千米，降低高度能从窗内看到湖和农舍。选择「晴昼」看夏季丰水形态，改为「秋暮」看较小的水面。季节外观由场景的七月光照权重过渡，与瀑布流量选择独立。

## 如何估算

- 用 [OpenStreetMap 472800203](https://www.openstreetmap.org/way/472800203) 的轮廓限定外界，原坐标在 [prior.json](prior.json)。© OpenStreetMap contributors，[ODbL 1.0](https://www.openstreetmap.org/copyright)。地区采用游戏内东、北、上坐标，米为单位。136 × 264 格，西北格心为 E −775.5、N 2679.5。格距 1 米，原始卫星分类像元为 20 米，边界精度不能按 1 米解释。
- 低水面要求 2023-07-11、2023-08-13、2025-05-18、2026-06-13、2026-09-08 五期的现有地物分类都为水体。5 期分类、真彩色、湖轮廓与地形结合后有 7,087 格候选。经平滑、向内收边和量化，连续水面保留 5,116 个格心。湿岸另有 7,260 个格心的潮湿权重超过四分之一。
- 丰水面使用 [58 个不同日期](sources.json) 的 Sentinel-2 L2A 26WPT。初筛 2018 至 2026 年 5 至 9 月的 171 个日期，取局部网格 E −730 至 −680、N 2490 至 2550 每隔 10 米的 42 个格心。至少 35 个格心判为 SCL 6 的日期有 60 个。这些中心点复用同一分类像元，不能算作多个独立观测。2019-07-20 和 2020-09-04 在北部有深云影和异常低的绿光、近红外信号，剔除整日。其余日期只能说明当时至少有一部分清晰可见。
- 对已有五期保留项目内原始裁片的最近邻分类，其他 53 期直接用原生 20 米 SCL 最近邻。另用 2023-07-31、2026-05-19、2026-08-31 的 10 米 B03 和 B08 补充检查弯道。当 SCL 为 4 至 6，绿光与近红外值分别超过 35 与 0.9，且 (B03 − B08) / (B03 + B08) > 0.12，判为水体。每个拍摄日最多一票。只在三期以上支持且现有地形格心和四角均持平的区域内延伸。10,889 个候选格中保留 9,721 个连通水面格心。南北端从 N 2451.5 到 2566.5 延至 N 2433.5 到 2626.5。北部证据不足的泥滩仍只显示潮湿反光，远处零散亮斑未纳入。
- 用冰岛自然科学研究所 Náttúrufræðistofnun 的 1975-09-04 D26 7725 和 7726 双片、1991-07-22 正射影像与 ÍslandsDEM v1.0 10 米栅格估计岸缘和湿泥。八期 [ArcticDEM Strips v4.1](https://doi.org/10.7910/DVN/C98DVS) 沿用[北部山麓的配准参数](../north19/sources.json)，只在有效匹配点参考高程差。两类来源均按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 署名。DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976, and 2129685.
- Contains modified Copernicus Sentinel data 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026. [使用条款](https://dataspace.copernicus.eu/terms-and-conditions)和[来源、筛选与参考链接](sources.json)。
- 开放水面与湿岸共用既有场景的 1.4 米平台。该高度来自项目地形的近岸处理，未实测绝对水位。没有改变地形、飞行避让或房屋。地表边缘、波纹和潮湿反射为模拟。多期外包络仅代表可能的丰水外观，无法证明某一天的确切水位、潮汐或与外海连通。

## 网格与验证

[days.json](days.json) 以八位日期为键，每日二值掩码按北向南逐行展开，高位在前，打包位后用 zlib 和 base64 编码。[agreement.json](agreement.json) 保存低水候选范围与满足平坦条件的逐格日期计数。运行时只使用 `web/iceland/hop.json`。`chart` 每格两字节，前一字节减去 128 再除以 6 得有符号近岸距离，后一字节的低四位和高四位分别存潮湿度及泥色。`flood` 每格一字节，在原始距离量化值上加正向增量。按连通路径修正夏季距离，切换时先连通入口，再让湾内补水。

[回归测试](../../../../tests/iceland-hop.cjs) 复算逐日票数，核验所有 1,961 个过渡区间的格心连通性，检查镜头倒影、裁切、异常恢复和资源释放。开放水面格心至道路 250746448 中心线最小 22.20 米，至九处农舍的墙体矩形最小 40.07 米。四角贴地最大误差 2.39 × 10⁻⁸ 米。这些数值衡量模型内部一致性。画面边缘会随纹理过滤和模拟水纹略微变化。

用[已有相机](../meadow33/controls.json)把水平面投回 Emily Bei Cheng 的 2023 年 7 月俯视与 Jozef Vacval 的 2022 年 9 月照片。按色差提取可见水面，在湖轮廓和平坦范围内粗略比较。Bei 的交并比从 0.411 到 0.729，Vac 从 0.384 到 0.715。遮挡、镜头误差和高光影响阈值，这两张照片也用于外观审阅，不能作为独立精度测量。游戏未收录这两张照片的像素。四段同轨镜头的最后一段为秋暮，另用从家出发的自由驾驶检查窗内、屋外切换。

## 复算

在项目根目录起步。沿用 [西北岸草甸](../meadow33/README.md) 的 K、I、A、N19_CACHE 数据缓存，另需 K 下 `refs/field13/originals/{7725,7726}.tif` 及 I 下 `geo/is10.tif`、`ortho` 内五天分类与真彩色裁片、1991 年正射影像裁片。依赖 NumPy、SciPy、Shapely、Rasterio 和 OpenCV。命令输出到临时目录。

```sh
ROOT=$PWD
export B="$ROOT/scripts/iceland/reconstruction"
P="$B/hop33"
export A="$K/refs/north17" N19_CACHE="$K/refs/north17"
export PYTHONPATH="$B/meadow33:$B:$B/north19" PYTHONDONTWRITEBYTECODE=1
node tests/iceland-hop.cjs
mkdir -p "$K/check-hop"
cd "$K/check-hop"
python "$P/summer.py"
cmp runtime/hop.json "$ROOT/web/iceland/hop.json"
cmp runtime/agreement.json "$P/agreement.json"
python "$P/compare.py"
```

`compare.py` 需要两张外部山顶对照原片。若需从源影像重新生成二值掩码，在同一目录运行 `python "$P/refresh.py"`，再运行 `cmp runtime/days.json "$P/days.json"`。这一步通过 Earth Search 读取选中产品的局部 COG 窗口，其余命令无网络依赖。`observed` 目录缓存分类记录，重新下载时可换一个空临时目录。

录屏时分别指定旧版和新版独立页面与输出目录。

```sh
EXTRA="$P/poses.json" WIDTH=1056 FLOW=1 node "$ROOT/scripts/iceland/survey.cjs" "$HTML" stills still Bei,Vac,top,bank,shelf,shoal,closeEnd,roof
EXTRA="$P/poses.json" WIDTH=1184 HEIGHT=666 FLOW=1 SECONDS_PER=4 node "$ROOT/scripts/iceland/survey.cjs" "$HTML" track motion crown,shore,returnFlight,dusk
```
