# 教会山西坡冲沟与岩层

这次保留两条已测冲沟和 463 米顶点，削弱西坡缺乏测高支持的横向台阶。浏览器只载入 2,731,692 字节的 flank.webp 和 67,723 字节的 [western-runout.json](western-runout.json) 对象。完整照片、航片、点云及复算输出留在项目外。

## 来源

- [Kirkjufell，salomon10 摄，2017-06-14](https://commons.wikimedia.org/wiki/File:Kirkjufell_-_35315960722.jpg)，[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。7,561 × 5,037 西侧地面彩照，与原缩略图同机位。使用局部色差、植被分布与短程明暗变化。暮光中的照片不能单独确定地形或正午原色。
- [冰岛自然科学研究所历史航片](https://www.natt.is/en/resources/open-data/aerial-photos)，Náttúrufræðistofnun，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。1975 年 7717 和 1991 年 7654 参与岩层与植被判别。7654 与 7656 的扫描裁片用于优化地表高斯，7655 用于检验中间视角。1959 年 3639 另作斜侧对照。1975 年 7725、7726 用于立体检查。
- [ArcticDEM](https://www.pgc.umn.edu/data/arcticdem/)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。2019–2024 年 8 期卫星地表测高用于检查延伸到西坡的台阶，网格间距 2 米。原始条带清单、研究范围、卫星配准和正式署名见 [north17 资料说明](../north17/资料说明.md)、[下载清单](../north17/sources.json) 和 [配准矩阵](../north17/cameras.json)。1959 年对照图的原件、矩阵与哈希见 [control.json](control.json)。

DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976, and 2129685.

## 地形与贴图

1. 接在 western-gullies 后，向第 5 层 1 米地形添加一次 western-runout。读取时过滤已安装的同名条目，保留早先的 1,644 个实测顶点。更早的 north17 复算则同时排除这两层。
2. 只在 E −50 至 108 米、N 1248 至 1936 米内考虑。将旧 escarpment 合成的台阶起伏和测高残差在局部做加权回归。每个可信高程格至少四期支持，离散度小于 0.52 米。修正随观测密度、相关性、地形方差和坡缘距离衰减，最高只撤回原假设的 94%，绝对值不超过 2.85 米，按 0.025 米量化。碰撞和可见地形共用 75,076 处修正。原表只保留作碎石候选的确定性抽样，入选后按新地形着地。
3. 将新三角网沿 U = 0.70E + 0.72H 与 N 展开。每个纹素间距 0.25 米，展开图 2368 × 3712。相机深度、可见夹角、曝光、历史航片重叠、卫星高程和表面法向共同限制可用范围。狭窄遮挡带仅从邻近有效位置补植被权重。红通道保存地表覆盖，绿通道保存去掉大尺度方向阴影后的地面照明细节，蓝通道保存航空纹理，透明度编码置信度。下侧闲置的两块 720 × 168 区域存放低坡新日照、空隙阴影和法线。只在西侧地形块复用原河岸采样器绑定。
4. 对 1991 年同日胶片高通灰度拟合 123,140 个地形约束的各向异性三维高斯。0.60 米间距、40 次优化，地表初始切向与法向固定，位置、灰度、透明度和三轴宽度参与优化。最终将正交投影的细节在航片一致且多期高程可信处混入蓝通道，权重不超过 32%，高权重遮罩覆盖约 39,196 平方米展开面。该数值表示展开坐标面积，不能直接当成地表面积。运行时没有独立漂浮的高斯层。

## 复算

项目根目录下设好变量。需要 Python 3.12、NumPy、SciPy、OpenCV、Pillow、rasterio、C++17 与 OpenMP。macOS 使用 Homebrew 提供的 libomp。出图与录屏另需 FFmpeg、Node 和项目原有的 Playwright、Chromium。

```sh
R="$PWD"
D="$R/scripts/iceland/reconstruction"
P="$D/west18"
K=/tmp/ai-runs/home/kirk-real
C="$K/refs/north17"
S="$K/west18-survey"
O="$K/west18-check"
python "$P/rebuild.py" --repo "$R" --out "$O" check
python "$D/north17/rebuild.py" --repo "$R" --cache "$C" --out "$S" --full film stereo heights west-photo
python "$P/rebuild.py" --repo "$R" --cache "$C" --survey "$S" --out "$O" all
python "$P/rebuild.py" --repo "$R" --cache "$C" --survey "$S" --out "$O" cross
```

第一条只读仓库地形和离线记录。第二条复用 north17 缓存，需要完整新下载时才给该命令加 --download。若原缓存已含 film/*-chip.tif、stereo/*-west.npz 及 pgc/consensus.tif，跳过第二条并令 S 使用 C。all 依次检查基准、生成局部高度修正、拟合中间视角验证的高斯和烘焙贴图。cross 另以两种密度轮流留出三张航片。输出的 runout.json、blend.json、grade.json 和 flank.webp 仅在 O 下生成，脚本不会安装补丁。核对 [control.json](control.json) 中的局部高程哈希及光向量，换测高版本或旧台阶算法后应先复核。OpenCV、线程归约或编码器版本差异可能影响字节级哈希。

如保有修改前后两个支持项目巡检相机接口的 HTML，使用以下命令复现前后对照。1959 年原始底片需预先按 [control.json](control.json) 的 aerial_holdout 下载至 air10，命名为 original3639.tif。motion 单独使用时无需原片。

```sh
python "$P/rebuild.py" --repo "$R" --cache "$C" --survey "$S" --out "$O" \
  --air10 "$K/refs/air10" --before "$K/rib13/preview.html" \
  --after "$K/west18/trial/preview.html" compare motion
```

对照包含 24 个相同相机与光照的静帧和 8 秒、30 帧每秒的同轨飞行。west.mp4 左旧右新。拍摄的是原生 WebGL 场景巡检相机，驾驶交互需另验。原压缩对照视频和带坐标注记的页面存放在本机临时成果目录。

## 检查结果及局限

- [地形数据](grade.json)中 17,349 个参与拟合的位置相对测高绝对偏差中位数由 0.832 降至 0.267 米，90 分位由 2.070 降至 1.079 米。历史立体核对中，1975 年 7726/7725 的 6,829 处由 0.753 降至 0.582 米，1991 年 7654/7655 的 7,057 处由 1.053 降至 1.027 米。1991 年 7655/7656 的绝对偏差由 4.959 升至 5.144 米，仍存在明显系统偏差。只统计改动量超过 0.009 米且旧误差小于 18 米的有效位置。不同重叠窗口不能相加。
- [六次高斯验证](heldout.json)中，0.6 米模型对中间 7655 的高通灰度 PSNR 由 22.215 升至 22.446 dB，局部相关由 0.693 升至 0.713。分别留出两侧 7654、7656 时，PSNR 下降 0.821 和 0.305 dB。0.44 米的更密模型也只改善中间角度。7655 虽未参与所用高斯优化，但参与独立的立体比较及模型选择，不应将其描述为完全盲测。
- [画面对照](comparison.json)先用原地形投影确定同一组有效像素，再在对数亮度中计算扣除 25 像素和 2 像素高斯均值后的相关系数，分别称为 luma_r 和 detail_r。夕照冲沟相对已参与贴图的地面照片，细节相关由 0.417 升至 0.831，平均 RGB 绝对差从 30.57 降至 15.45，范围 0–255。未用于该贴图的 7655、3639 中尺度相关由 0.332、0.195 升至 0.386、0.294，但细节相关从 0.049、0.095 降至 0.033、0.045。年代、视角、光线、冲洗和投影影响逐像素比较。不能据此声称所有角度都已恢复到照片精度。
