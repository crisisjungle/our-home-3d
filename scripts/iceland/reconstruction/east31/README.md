# 教会山东坡的沟槽和岩带

本目录复算两个局部数据。地形层 `eastern-gullies` 写入 `web/iceland/detail.json`，两通道表面数据保存在 `web/iceland/eastern-cover.json`。所有位置都以瀑布为原点，E 向东，N 向北，H 为场景高程，单位为米。实拍和临时点云保存在仓库外。复算不会改写运行时资产。

## 快速检查

在项目根目录运行。下列检查直接读取安装的资产，无需原始影像。Python 快检只用标准库，Node 检查复用项目的 esbuild 和 Three.js。

```sh
R="$PWD"
P="$R/scripts/iceland/reconstruction/east31"
K=/tmp/ai-runs/home/kirk-real
O="$K/east31-check"
python -B "$P/verify.py" --repo "$R"
node tests/iceland-east.cjs
```

第一条检查元数据、解压后的 SHA-256、边缘归零、非零格点数量、陡变限制和接触带编码。第二条构造实际地形，核对地表采样与高度改变量、旧材质通道保留、接缝法线和散石实例。若后续有意改变几何范围、嵌入方式或只读样本，需重算基准并复核再更新快检。

## 原始资料和复算

[下载清单](sources.json)记录 7 张历史航片、8 期地表测高及各自的质量掩膜和立体匹配标志、5 张地面照片。清单保留原件地址、作者、许可、局部窗口和 SHA-256。1991 年取原始扫描行并解码为灰度裁片，原片范围及分段校验值在 [north17 资料清单](../north17/sources.json)。卫星窗口还检查像素范围、投影和仿射矩阵。5 张地面照片在 [east22 脚本](../east22/source.py)中重新作镜头校正或柱面展开，再核对像素哈希。

本次环境为 macOS arm64、Python 3.12.13、NumPy 2.5.5、SciPy 1.18.1、OpenCV 5.1.0、Pillow 13.0.0 和 rasterio 1.5.2。深度检查会调用支持 C++17 的编译器。首次获取公开原件还会调用 curl 和 certifi。不同版本的立体匹配、解码或插值可能引入少量差异，脚本会报出与已安装基线不符的结果。

```sh
python -B "$P/inputs.py" --repo "$R" --cache "$K"
python -B "$P/rebuild.py" --repo "$R" --cache "$K" --out "$O" --verify-runtime --profiles
python -B "$P/verify.py" --repo "$R" --measurements "$O"
```

缓存为空时，给第一条添加 `--download`，仅提取清单中缺失的公开原件和窗口。36 个本地核验对象共约 563 MB，另需 1991 年原始扫描行和临时解码空间。已有缓存通过校验后直接复用。复算脚本默认离线，按全尺寸原片进行匹配。中间候选、格网和动态库在临时子目录中生成，结束即清除。保留的结果包含以下文件。

| 文件 | 用途 |
| --- | --- |
| `pair*.json`、`align.json` | 两尺度候选数、配准位移与空间分块留检误差 |
| `geometry.json`、`eastern-gullies.json` | 限幅后的地形增量和前后误差 |
| `contacts.json`、`eastern-cover.json` | 岩带、草坡的表面信号及两张参照图上的复核 |
| `profiles.json` | 可选的七段水平视差搜索，用 `--profiles` 开启 |

## 量测边界

1. [elevation.py](elevation.py) 对 1959 年 3639/3638、1991 年 7655/7656、1975 年 7726/7725、1991 年 7654/7655 四组底片分别按 0.56 和 0.81 米重采样，复用 [north17 极线匹配](../north17/film_stereo.py)。两尺度通过相关性、视差和邻域一致性筛选后，分别得到 53,910、82,157、75,575、12,681 个候选。相邻像元和共用底片造成相关性，224,323 个候选不能当作同等数量的独立控制点。1957 年试验在目标阴影区没有得到两尺度一致点，未参与最终计算。
2. 采用 [peak23 冻结的基础地形](../peak23/chart.py) 和 [north19 的逐期配准](../north19/tide19.py)，防止重复应用修正。8 期数据按 29、12、11、7、6、5、2、1 顺序加载。前六期参与拟合，直接匹配标志须为 1，质量掩膜为 0。每格至少三期在 1.12 米范围内一致，绝对中位差小于 0.52 米，且偏差方向获 1975 或 1991 年底片支持。1991 年两对有共用底片，只投一票。结合连通性筛出 590 个种子格点。
3. 保持原有水平位置。高程按 0.012 米单位量化，在 E474–596、N1204–1626 内改动 21,241 个半米网格顶点，涉及 H103.67–180.57。最大上调 0.972 米，最大下调 0.900 米，增量梯度峰值 0.1565。峰顶保持场景的 463 米。半米是渲染网格间距，卫星源数据为 2 米。
4. [cover.py](cover.py) 在一米格网上去除航片低频光照和可由表面法线解释的亮度起伏。至少两组不同年代的材料相互支持，另以地面照片核对草坡和岩带。亮度、材质和岩带位置用有符号字节编码。地面 #97 与 #166 或 #170 共同支持 90 个暗色连通区域。#168 和 #172 用于复核，重新投影后，强支持区域中局部明度低于邻域的比例分别为 93.41% 和 93.54%，阈值为对数差小于 −0.027。两张照片与部分拟合机位相近，不能把这个比例当作三维位置精度。
5. 七处剖面沿 E 方向从 −5.5 米到 +5.5 米每半米搜索一次。多张岸边照片在陡崖处推得的水平偏移不一致。保留原有崖线和峰顶，只把有支持的岩带过渡用于局部材质及 1,960 个散石实例。个体大小、埋入深度、遮挡面与季节变化仍由模型推断。此层未训练或新增 3D 高斯。

按量化后实际变化的 1,336 个两米格点，对照未参与本轮高程拟合的两期地表测高。诊断期间看过这两期数据，所有观测共用原场景坐标参照。下表只说明局部相对一致性，不能推出整座山或真实地面的绝对精度。

| 测高日期 | 平均绝对偏差，米 | 90 分位绝对偏差，米 | 靠近该期观测的比例 |
| --- | --- | --- | --- |
| 2024-09-11 | 0.9061 → 0.7124 | 1.9570 → 1.5006 | 82.71% |
| 2024-09-12 | 0.7374 → 0.5587 | 1.6017 → 1.1332 | 80.61% |

## 浏览器复飞

使用现成的公开离线 HTML、项目的 playwright-core 和本机 Chrome。脚本只在临时目录向 [survey.cjs](../../survey.cjs) 注入只读诊断。默认输出 15 张当前版本静帧和 `current/gl.json`，并按 27 条航迹的 1,782 个采样位置检查净空。可选 `--bench` 运行 10 个机位的同步回读，`--all-stills` 导出 74 张原机位和自由视角静帧，`--motion` 通过 FFmpeg 编码 960×540、30 帧每秒、59.4 秒实录。

```sh
python -B "$P/survey.py" --repo "$R" --html "$R/我们的家.html" --out "$O/replay" --bench
python -B "$P/verify.py" --repo "$R" --replay "$O/replay/current"
```

若有内容相同且尚未合入本轮的旧版，给第一条加 `--previous /path/to/old.html --motion`。程序分别写出 `previous/motion/survey.mp4`、`current/motion/survey.mp4` 并对比每帧相机参数。调查相机不含飞屋，玩家操控另见 [record.cjs](../../record.cjs)。升级主线后，用于严格检查旧布局哈希的两个包须只相差本轮改动。

本轮在合入后的页面检查了 19,315 个跨网格共享点，位置、法线、原有两通道与新两通道接缝差均为 0。相机最低净空 11.05 米。检查区内 3,809 个散石的锚点和三档尺寸未检出悬空，完整尺寸下未发现全部沉没的实例。65 个网格扩展现有顶点通道，新增约 2.68 MB 顶点属性，未增加片元纹理采样器，检查到的着色器最多用 16 个。同步回读在并行负载下随机器变化，末轮 10 机位旧版和新版中位数分别为 16.90 与 16.95 毫秒，不代表玩家帧率。

## 影像许可

黑白航片由冰岛自然科学研究所 Náttúrufræðistofnun 的[航空档案](https://www.natt.is/en/resources/open-data/aerial-photos)提供，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本次对局部底片做裁切、配准、立体量测、去光照和多期细节融合。

明尼苏达大学 Polar Geospatial Center 的 Claire Porter 等发布 [ArcticDEM – Strips, Version 4.1](https://doi.org/10.7910/DVN/C98DVS)（2022），适用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本次读取高程、质量掩膜和直接匹配窗口，重投影后作跨年比较并提取增量。相关 [PGC 来源与资助说明](../north17/资料说明.md)。

DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976, and 2129685.

地面全景 [#97](https://commons.wikimedia.org/wiki/File:Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42541650734).jpg) 来自 Joe deSousa，[CC0](https://creativecommons.org/publicdomain/zero/1.0/)。Sergei Gussev 的 [#166](https://commons.wikimedia.org/wiki/File:Iceland_(19826263149).jpg) 和 [#170](https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg) 用于配准和材质，[#168](https://commons.wikimedia.org/wiki/File:Iceland_(19390338584).jpg) 与 [#172](https://commons.wikimedia.org/wiki/File:Iceland_(19825057230).jpg) 用于复核，均适用 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。照片经过校正、可见性判断和局部对比度计算。原图未打包进游戏。

