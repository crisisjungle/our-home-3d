# 米兰主教座堂南横厅与回廊转角

本模块记录 2024 年末至 2025 年修复换位后的陈列。外部资料、原图页和许可逐项保存在 [CREDITS.txt](../../../web/europe/inside/bart/CREDITS.txt)。场景入口为 [inside/bart/index.js](../../../web/europe/inside/bart/index.js)，坐标以米计，x 往东、z 往南、y 离地。不要把 2024 年以前的下承座和南横厅背景一起投到今天的像上。

## 确认的位置

大教堂工程处在 [2024 年 12 月的说明](https://www.duomomilano.it/il-restauro-della-statua-di-san-bartolomeo/)中记载 11 月移出圣巴多禄茂像和原承座。[2025 年 4 月的说明](https://www.duomomilano.it/capolavori-di-scultura-in-duomo-san-bartolomeo-e-cristo-alla-colonna/)确认它回到唱经席后走道，原位改陈索拉里的《受缚的基督》。官方影片 [02:02](https://www.youtube.com/watch?v=HChY98UtBVI&t=122s)、[02:24](https://www.youtube.com/watch?v=HChY98UtBVI&t=144s)、[02:42](https://www.youtube.com/watch?v=HChY98UtBVI&t=162s) 和 [03:36](https://www.youtube.com/watch?v=HChY98UtBVI&t=216s) 交代旧址、回迁和索拉里从南祭衣室移出。影片用照片讲述修复经过，不能凭这一片单独确立空间关系。

- 1871 年 Vallardi 第五图版第 8 号标出卡拉乔洛枢机墓。2007 年 Dall’Orto 拍到墓与龙纹铭牌。2025 年 6 月两张新址照片和后来的两个视角共同约束了分隔二者的束柱。步行实拍 [35:33](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2133s)、[35:48](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2148s)、[35:58](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2158s) 依次能辨认说明牌、书卷与龙纹铭牌同框、像与黑色石墓同框。影片发布于 2026 年 3 月，确切拍摄日期未知。
- 以背后直墙 z=19.2、转角 x=136.78 为基准，圣巴多禄茂像大致朝北偏西 41.75°，中心估计为 (135.965,16.883)，承座顶标高 1.932。station.json 记录两台补充相机和 593 个背景交会点中 53 个直墙点，局部直线拟合的平均绝对残差为 0.022 米。该值仅反映局部平直程度。整座位置、基座线脚和离墙距离均含比例估计。
- [33:18](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=1998s) 与 [33:38](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2018s) 可在圣依搦斯与进殿祭坛之间定位索拉里。movie.py 使用 1106 × 622 播放画面中的 21 个祭坛点和 22 个雕像、座缝点，联合求两台相机、展台、朝向和牌面。祭坛点重投影均方根误差分别为 8.51 和 13.76 像素，像与展座分别为 5.74 和 5.88 像素。取展台顶高 1.825、宽 0.953、深 0.835，两道暗缝从顶往下约 0.131 和 0.625 米。镜头焦距测试给出 1.82 至 1.88 米的台高变化。展台下部未完整入镜，说明牌为避开邻侧祭坛向南移了约 4 厘米。两座说明牌只排可辨认的标题。

## 方法和限制

- 达格拉泰像在 24 张候选照片中有 22 张获得共同解。长边 1512 像素，pycolmap 4.2.1 恢复 5551 个点，匹配点平均重投影误差约 0.86 像素。orbit.json 与 ties.npz 固定标定结果和其中 3962 个可信点。另两张后视图 40、46 按轮廓单独对位，采用手描遮罩。相机模型和像素换算见 camera.py。图像按位移和可见性筛选，10 张用于反投影。约 23% 未直接覆盖的有效纹素从周围扩散。只在多视图与书、手、皱褶、头部锚点的约束下估计遮挡面。比例参照约 1.9 米的二手资料。背面附加相机、底座、手指与深褶仍有误差。
- 索拉里的著录尺寸为 195 × 75 × 61 厘米，模型将宽和深用于脚下刻字石板，头部超出板边。measure.py 记录正、斜前、斜后三幅照片的手取坐标和三角测量。25 个光环边缘测点拟合半径约 0.134 米，平均轮廓差 1.49 像素。主体按这些断面、轮廓与凿痕建立体积场，纹理独立生成。基座刻字按可见字形重排，缩写未展开，局部字形、毛发和面部细沟为近似。未复制研究照片和影片画面。
- 卡拉乔洛墓和铭牌用实拍正射校正。浮雕深度由影调估计。pairs.py 给出四组独立对照，背面相机因可行走范围向外移过。碑座背面、未拍清的刻字与人体细处不能按三维扫描精度使用。

## 复算与核验

使用 Python 3.12，NumPy、SciPy、opencv-python、scikit-image、Pillow、fast-simplification、xatlas、C++17。默认字体为 macOS Times New Roman 和 Arial，可通过 SOLARI_ROMAN、BART_SANS 指定。源码和烘焙输出分开。下面从仓库根目录设置路径后，在临时目录运行。按 sources.json 中的 file、image 和 sha256 准备原始照片，确保输入版本一致。

```sh
scripts="$PWD/scripts/europe/bart"
work="/tmp/ai-runs/home/europe/milan/bart"
mkdir -p "$work"
cd "$work"
python -B "$scripts/verify.py" .
python -B "$scripts/measure.py"
python -B "$scripts/movie.py"
python -B "$scripts/cut.py" .
python -B "$scripts/sculpt.py" . 0.005
python -B "$scripts/wrap.py" . 34200 1536
python -B "$scripts/solari.py" .
python -B "$scripts/plates.py" . .
python -B "$scripts/pairs.py"
node "$scripts/review.cjs"
```

review.cjs 使用正式内景入口和本机 Chrome，无需监听端口，默认截图写入临时目录的 qa，可用 BART_QA 覆盖。它检查 30 个可达相机与日夜画面、几何属性、材质三角数和浏览器错误。verify.py 不传目录时只查已打包网格、法线、索引、浮雕、姿态和署名，传目录再校验全部原图。将复算的 apostle、solari 两组 bin 和 webp 及 surround 三个文件替换到同名资源后，重新执行这两项检查。纹理分图在不同版本 xatlas 下可能有差别。
