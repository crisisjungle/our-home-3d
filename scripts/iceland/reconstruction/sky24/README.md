# 教会山白昼低云与整景复核

在瀑布到岸边的南侧六个机位上，约 1° 至 8° 仰角的低空原先显得平。游戏的 `stratusSky` 现在复用 [skylight.cjs](../skylight.cjs) 里已有的 [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)（Greg Zaal、Jarod Guest）和 [Mud Road](https://polyhaven.com/a/mud_road_puresky)（Sergey Rudavin、Jarod Guest） 两套 Poly Haven CC0 素材。额外的两次分级采样只在低云可见时进行。投影随观察位置、风和朝向变化，反射相机使用同一层。随飞行高度从 104 米到 397 米渐弱，秋晴、秋暮、落日和极光使用原有流程。没有增加纹理槽、资源图片或新几何。天空与山上动态云影都在移动，气象形状没有逐云对齐实拍。

## 对照结果

在 1280 × 720 下，用四级深度缓冲剔除地形、沿天空轮廓去掉约 18 像素边界，再排除原片空边和个别平台遮挡。每个区域至少保留 1,800 像素。亮度为 8 位图像的 0.2126R + 0.7152G + 0.0722B，先求各图 P90−P10，表内为机位中位数，单位是显示亮度级。拍摄时间与相机曝光不同，结果只用于判断明暗层次。

|机位与区域|实拍|原版|低云版|
|---|---:|---:|---:|
|南侧六张，整片天空|75|47|68|
|南侧六张，低空|66|23|64|
|南侧六张，仰角约 8° 至 19.5°|71|51|68|
|瀑布附近三张，低空|63|22|62|
|北面四张，低空|25|22|23|

南侧低空的平均亮度为 169、160、166。微小云边仍偏硬，南侧低云的 1.5 至 5 像素带通为 1.02、0.45、1.39，5 至 14 像素为 2.62、0.97、3.31。带通取对数亮度经两个高斯尺度滤波后差的绝对值平均，再乘 100。高空航拍中海天亮度依旧随天气有偏差。[全部分带和录屏读数](measures.json) 保留了不同模式与高空机位的绝对像素差。两个秋季航拍机位及四个高空机位逐像素一致，其他模式平均变化均小于 0.002 级。JPEG 与切换过程有微小变化。

[101 号原片](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(29324423858).jpg) 由 Joe deSousa 以 CC0 发布。用 98、99 号的 291 个地形约束，联合估计 101 号位置、朝向、焦距、光心和一阶径向畸变。预留 82 号 152 对匹配点，图宽 2000 像素时中位重投影误差从 2.256 降到 0.881 像素。这只验证本次的相机配准，无法推导绝对地理准确度。101 号没有参与纹理取样。其他五张南面实拍和海湾、航拍机位见 [peak23 来源](../peak23/sources.json)，与旧版峰顶贴图存在重复视角。瀑布对照使用 [A、K、D](../chute-reference.json)，平台遮挡最重的 M 未计入。原片和站内参考视频保存在工作缓存里，均未打入复核脚本。

## 复算

从项目根目录运行，依赖与 [peak23](../peak23/README.md) 相同。下方示例使用外部缓存，`BEFORE` 和 `AFTER` 指向需要对照的两个本地游戏文件的绝对路径。可以直接使用已有的机位清单复飞，只有重算统计时需要原始影像。

```sh
export R="$PWD" B="$PWD/scripts/iceland/reconstruction"
export K=/tmp/ai-runs/home/kirk-real
export PYTHONPATH="$B" PYTHONDONTWRITEBYTECODE=1
export DEPTH_SO="$K/work/depth24.so"
S="$B/sky24"
mkdir -p "$K/work/check24"
cd "$K/work/check24"
python "$S/solve101.py"
python "$S/views24.py"
bash "$S/survey.sh" base "$BEFORE"
bash "$S/survey.sh" cloud6 "$AFTER"
python "$S/measure.py" base cloud6
python "$S/score.py" lowSky base cloud6
bash "$S/route.sh" flight0 "$BEFORE"
bash "$S/route.sh" flight6 "$AFTER"
```

`route.sh` 按固定参数录制四段 3 秒、共 360 帧的检查相机画面。另做了一组真实游戏录屏，两次都从白昼模式点选屋内起飞和环游，按 Z 隐藏界面、按 K 轮换飘窗和灯下再返阳台，按 V 转到屋外。两段分别收到 755/848 和 769/850 帧新画面。按起飞时刻并排剪接，真实操作时刻有小幅差别。
