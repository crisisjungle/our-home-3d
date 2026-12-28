# 教会山北脊小岩头

玩家从峰顶向北看时，远端有一段岩头。旧机位侧重海岸线，沿山脊比全景实拍的估算位置偏北约 133 米，因此不能直接沿用来判断山体误差。用地平线、港湾和坡侧重新定位，再用海面照片核对，能辨认出两处独立问题。北脊缺了一段短而陡的岩头，旧材质又把裸岩染成了明黄色草坡。

本轮对两个问题分别处理。山顶、南坡和北侧海岸的高程保持原值。

## 复算

在仓库根目录执行。Python 3.11 以上，需要 NumPy、SciPy、OpenCV、rasterio 和 C++17 编译器。脚本只读取项目和外部测绘缓存，输出放在仓库以外。

```sh
R="$PWD"
K=/tmp/ai-runs/home/kirk-real
D="$R/scripts/iceland/reconstruction/north35"
O="$K/sky34/north35-replay"
node tests/iceland-north35.cjs
python "$D/rebuild.py" --repo "$R" --cache "$K" --out "$O" check
python "$D/rebuild.py" --repo "$R" --cache "$K" --out "$O" all
cmp "$O/head-grain.json" web/iceland/head-grain.json
```

- `check` 读取已合入的 `web/iceland/detail.json` 和 `head-grain.json`，核对范围、尺寸和高度。此命令不读取外部照片。Node 测试另校验解压后两组有符号字节的 SHA-256。
- `geometry` 以排除已有 `north-tooth` 的地形为基准，重放已选形状系数和西侧视线约束，写出单个 `north-tooth.json` 对象。这个对象在项目中作为 `detail.json` 的一行使用。生成 `profiles*.jpg`、`profiles.json`、`lod.json` 和 `cross-check.json`。
- `stereo` 以四期原始透视扫描片重算六组同日视差和邻坡配准，输出每组残差及 `residual.jpg`。这一步用于核对给定形状的证据。模型系数取自多轮比较，脚本保留已选值，不自动重新挑选最优候选。
- `surface` 输出 `head-grain.json`、`photo-holdout.json` 和投影视图。`all` 连续运行三项。脚本使用 [sources.json](sources.json) 的投影、实拍边界样本和本地文件校验值。全景摄影机解作为已估计参数保存。
- [sources.json](sources.json) 中 `file` 相对 `$K`。1991 年三张文件是从原始 TIFF 截取的扫描行，1978 年两张是解码后的扫描片缓存，1978 年校验值对应 NPZ 容器。原片链接用于溯源，未经裁剪的下载文件与派生缓存不能互换。1991 年与 PGC 一致格网见 [north17](../north17/README.md)。

## 地形证据

采用项目既有米制东、北、高坐标。变动的 2742 个半米顶点位于东 248.5 至 278.5、北 1815.5 至 1849.0。局部最大上调 6.15 米，最大下降 1.20 米，局部最高点 451.095 米。主峰仍为 463 米。距最近一处被接受的 PGC 2 米一致格网约 18.12 米。该处卫星数据无法独立证实尖角高度。两个精度数字用于复算，原片测高的不确定性仍有米级。

1957 年 5631/5632、1959 年 3638/3639 和 1991 年 7654/7655/7656 的局部残差支持在北脊内侧抬高一小块，支持范围和幅度存在分歧。1978 年 2991/2992 在陡壁附近相关性弱，无法单独定高。1993 年 3390/3391 将岩头投到有效画幅上方，未参与。六组同日立体比较沿半米地形的垂向搜索，在邻坡求平移、高度偏移和微倾斜，再查岩头残差。四期投影中的竖向常数用于对齐历史相机与项目地形基准。

下表为固定摄影机下轮廓的平均绝对误差，单位为每张源图的像素。每张照片按自己的图幅和焦距比较。投影图左栏为固定摄影机，右栏另用附近未修改的轮廓估计二维平移。绿线为观测，红线为修改前，黄线为修改后。

| 机位 | 修改前 | 修改后 | 邻坡平移后，前 → 后 |
| --- | ---: | ---: | ---: |
| 东北海上 78 | 9.96 | 10.15 | 3.98 → 2.76 |
| 海上 93 | 4.33 | 2.56 | 3.82 → 1.27 |
| 北侧 94 | 8.32 | 3.92 | 6.66 → 2.46 |
| 东南 166 | 2.14 | 1.28 | 2.66 → 1.69 |
| 东南 168 | 1.80 | 1.10 | 3.28 → 2.08 |
| 东南 170 | 4.21 | 2.62 | 8.16 → 6.41 |
| 东南 172 | 5.11 | 3.76 | 7.52 → 5.93 |
| 西侧 65 | 3.70 | 3.70 | 1.87 → 1.87 |

固定 78 有 0.19 像素退步。另用旧版测图机位复算为 5.26 → 5.00。两组结果均保留，避免只选有利的校准。西侧在半米投影不变，1 米抽样为 3.6955 → 3.6973。山顶全景判读时，估算机位没有使用图像最左 330 列的近脊轮廓。该区八个采样点的误差从 10.945 降到 5.506 像素。全景左缘的拼接以及相机实际离地高度仍有不确定性。

## 地表和复飞

由 78、94、166、170 的可见区域估计裸岩与草地覆盖比例。93、168、172 留作颜色分布检查，相关系数约 0.95、0.84、0.95。这些照片中有同一拍摄者的相邻机位，且参与了轮廓核对，不能当作三次独立外业验证。航空黑白片按日期聚合局部亮度差，要求至少两个日期支持相同方向。另叠加 78 与 94 都可见且明暗残差同号的局部起伏。没有把照片的整块阴影和天色拷进其他时段。

一米格网压缩成三个有符号通道，在南坡采样范围之外复用 `bedTint`。负置信度标记北脊。更细的层理与碎石由已有岩石纹理按坡向补足，单块石头的精细形状属于近似。现有高斯点和相机控制不变。近岩头仍有部分圆化，尤其从正东贴近看。海上 93 的原片远比游戏中的夏季低云暗，166 的曝光也偏低，保留了这两处差距。

[stations.json](stations.json) 保存全景、八个照片机位、六种天色和九段飞行。渲染时使用已打包的游戏页面。

```sh
EXTRA="$D/stations.json" WIDTH=1280 node scripts/iceland/survey.cjs "$PREVIEW" "$O/stills" still phys,edge94,edge78,edge93,edge65,edge166,edge168,edge170,edge172,lean,lean0,lean1,lean2,lean3,lean4
EXTRA="$D/stations.json" WIDTH=1152 SECONDS_PER=2.5 node scripts/iceland/survey.cjs "$PREVIEW" "$O/motion" motion summit,approach,shoulder,profile,turn,crags,sea,autumn,night
```

## 原始资料

[sources.json](sources.json) 逐项列出原图链接、作者、许可与校验值。

- [Náttúrufræðistofnun 历史航片](https://www.natt.is/en/resources/open-data/aerial-photos)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，裁剪、配准、立体测量和局部对比度统计。
- Mustang Joe、Joe deSousa 的海上照片，CC0。Sergei Gussev 的四个东南方向与 salomon10 的西侧照片，[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。使用轮廓、遮挡、颜色及局部对比度统计。
- [Rsl87，Gipfelpanorama Kirkjufjell](https://commons.wikimedia.org/wiki/File:Gipfelpanorama_Kirkjufjell.JPG)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。重投影仅作测量及本地参照。
- [Polar Geospatial Center，ArcticDEM](https://www.pgc.umn.edu/data/arcticdem/)，仅核查既有可信高程范围。海湾与码头定位另参考 © OpenStreetMap contributors 的 [ODbL 地图](https://www.openstreetmap.org/copyright)。

