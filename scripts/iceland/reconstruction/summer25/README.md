# 晴昼 · 七月低角度阳光

在冰岛的天色菜单选择「晴昼」，或按 Y 从「秋晴」切换，下一档回到极光。原有五档的编号保持不变。场景内按同一套相机、高程、地表、瀑布和飞屋几何渲染。

## 光线和参考

[Paolova97 的 141 号照片](https://commons.wikimedia.org/wiki/File:Monte_Kirkjufell_(Luglio_2024).jpg) 为 2024 年 7 月 25 日从南面山脚拍摄的地面实景，CC BY-SA 4.0。采用照片 EXIF 的 GPS 时刻 19:38:26 UTC 和位置 64°55′50.58″N、23°18′42.96″W，在 [summer.py](summer.py) 内用年内角估算太阳赤纬和时差。近似方位角 278.31°，仰角 17.90°，对应游戏坐标向量（西、上、北）约为 (0.941607, 0.307351, 0.137520)。未作折射修正。校正镜头和其他测量限制见 [草坡机位](../slope24/README.md)。

夏季采用 [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 的已有云层辐射和光学厚度，来自 Greg Zaal、Jarod Guest，CC0。渲染时另算蓝天、透光和太阳方位，窗外、机身和水中倒影随天气变化。草地延用夏季表面，按太阳入射角分配直射和散射，不取用秋季草色。远方薄云为模拟，未复原拍照当时的云形与风。没有新增地形几何、照片贴图或高斯点。

- 日照遮挡以现有三角网的高程为准，覆盖东向 −160 至 704 米、北向 624 至 2160 米。按 1.125 × 1.5 米间距，从 768 × 1024 个点检查太阳方向的地形起伏。以 3 × 4 为一块，每块含 12 位直射可见性和 4 位邻域平均。近景对四个方向相邻的值做双线性插值，远景用低频值减少闪动。不同观察位置、碎石与山体高斯共用这套数据。
- [summer.json](../../../../web/iceland/summer.json) 大小 6069 字节，加载时把原 256 × 256 噪声纹理从两通道扩到四通道，占用额外 128 KiB。没有新增纹理槽。8 位蓝色和透明通道只存遮挡。瀑布、岸石和桥另用同一深度缓冲，切入和离开晴昼时沿光线更新投影。
- 在 6000 个海拔高于 31 米的非网格点，按每条光线 184 个距离重新在三角网上求交。对照压缩前景可见性，5995 点的二值结果一致。[遮挡检查](mask-check.json) 只验证同一游戏地形上的采样与压缩，不能表示地形测绘精度。
- [其他参考与许可](../peak23/sources.json) 包括 David Yarian 的 2021 年 7 月登山照片（仅测量对照），以及 Sergei Gussev 的 166、168、170、172 号海湾实拍（CC BY 2.0）。后四张属同一摄影者的一组照片，云影和曝光明显不同。未把这些照片或 141 号的原始像素用于晴昼资源。

## 实测

使用 1280 × 720 固定机位。用地形深度剔除遮挡和轮廓边缘，亮度是显示画面 0.2126R + 0.7152G + 0.0722B，范围 0 到 255。八个分区沿用草坡脚本的山脚三层、平台和两层草岩分面。分区误差为相同分区平均亮度之差的绝对值，再对各区取平均。141 号参与了光照调整。不同拍摄者、天气与时间的样本用于交叉检查，没有统一校正相机曝光。

|测量区域|实拍|白昼|晴昼|
|---|---:|---:|---:|
|141 号，整座主山|119|95|118|
|141 号，山脚|127|105|126|
|141 号，中段|106|79|105|
|141 号，顶部|102|73|105|
|141 号，天空|143|182|141|
|141 号，八个分区的平均亮度误差|0|25.74|2.14|
|另一位摄影者的登山机位，整座主山|131|86|112|
|海湾四机位中位数，天空|153|185|168|
|海湾四机位中位数，主山|80|94|69|
|海湾四机位中位数，水面|72|113|62|

[各区域结果](regions.json) 也保留色差和亮暗范围。[天空仰角分组](sky-angles.json) 按 4° 分带，依次存各颜色通道的 P15、P50、P85。山体东侧在 170 和 172 号实拍中受到较多直射，晴昼同机位仍偏暗。登山机位峰顶的亮暗起伏偏大。近草、磨损裸土、岸边浅水和远处海面仍是近似。

[原五档检查](guard-results.json) 每档 8 个机位，共 40 张 896 × 504 截图，23 张 JPEG 字节完全一致。全部截图中最大的逐通道整图平均绝对差为 0.158 级，集中在 141 号极光机位的近草。另复拍 9 张，见 [复拍结果](repeat.json)，每行依次为与原版、晴昼版首次截图的均差和最大像素差。原五档不能保证逐像素一致。

[录屏和操作读数](recordings.json) 含六段同轨相机及两次真实操控。检查相机每段 3 秒，30 fps，共 540 帧。每段相机路径按逐帧参数以小端 64 位浮点数组计算 SHA-256，两个模式完全相同。真实操控由菜单起飞，经飘窗、灯下、阳台到屋外，手动接管、转向、爬升、回到屋内，再按 Y 逐档轮换。白昼 519/625 帧、晴昼 900/1094 帧为捕获时实际更新的新画面。操作录像有时序偏差，两次按界面隐藏后并排对齐。检测到的菜单缺图在加入第六张游戏实景封面后消失。

## 复算

项目根目录激活现有 Python 环境，使用与 [sky24](../sky24/README.md) 相同的地形和深度依赖。下列命令仅写外部缓存。BEFORE 与 AFTER 分别是加入晴昼前、后的游戏文件绝对路径。复核实拍时在同一个工作目录先走 [slope24 的机位和照片生成步骤](../slope24/README.md)，直至生成 reference 目录。只复飞和检查旧档无需原图。

```sh
export R="$PWD" B="$PWD/scripts/iceland/reconstruction"
export K=/tmp/ai-runs/home/kirk-real
S="$B/summer25"
export PYTHONPATH="$S:$B/slope24:$B/sky24:$B" PYTHONDONTWRITEBYTECODE=1
export DEPTH_SO="$K/work/depth24.so"
mkdir -p "$K/work/check-summer25"
cd "$K/work/check-summer25"
python "$S/summer.py"
cmp summer.json "$R/web/iceland/summer.json"
python "$S/shadow25.py"
python "$S/guard25.py"
bash "$S/track.sh" "$AFTER"
capture_stations() {
  EXTRA="$PWD/$1" WIDTH="$2" node "$R/scripts/iceland/survey.cjs" "$3" "$4" still "$(python -c 'import sys,json;print(",".join(json.load(open(sys.argv[1]))))' "$1")"
}
capture_stations guard.json 896 "$BEFORE" guard0
capture_stations guard.json 896 "$AFTER" guard5
python "$S/check25.py"
capture_stations poses-low.json 1280 "$BEFORE" hill8
capture_stations poses-sun.json 1280 "$AFTER" sun5
python "$S/regions25.py" hill8 sun5
python "$S/sky25.py" hill8 sun5
```

