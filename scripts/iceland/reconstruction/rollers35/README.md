# 上瀑南侧的两道浪头

[Donal Ruane 的实拍 5254508](https://www.pexels.com/video/mountain-and-waterfalls-5254508/) 在南侧草沿旁拍到绕过岩块的白水。选择丰水档作比对，因为近岸两道岩坎都被淹过，摄制当天的实际流量未知。旧版此处露出浅褐色石块，后面是一段几乎没有白浪的灰水。水位升高时，现按河道坐标在石肩上抬水、在两道坎间保留暗槽，跟随流向移动水纹，并压暗低处湿岩。岸线不随镜头变化。

改动仅涉及 web/iceland/falls-water.js、water-crest.js 和 falls-rock.js。共用原波纹纹理与两个网格的入口位移。近岸起伏随起跳时刻渐退。没有重写流场、下瀑或飞行高度。增加局部纹理读取和着色计算，没有增加绘制批次或贴图。未量手机耗时。

## 机位依据

- 原片存放在素材缓存 refs/video/clips/Donal-5254508.mp4，1920×1080、30 Hz。影片和静态相片的署名见根目录 THIRD-PARTY.txt。这里只复核几何和投影水纹，不把影片帧做成纹理或训练集。影片 SHA-256 见 [checks.json](checks.json)。
- [register.py](register.py) 用第 30 帧（从零开始）和 76、36、99、32 四张静态照片的山坡、步道和岩壁求机位。[windows.json](windows.json) 每行记录相片号、原片框、相片框。各相片的 SHA-256、镜头畸变和局部外参分别沿用 tooth_views.IMAGES、lens 和 throat_views.calibrated_wall。
- 在同一视频像素取两张照片的反投影射线。保留双向误差小于 1.18、置信度大于 0.22、射线间距小于 0.102 米、夹角正弦大于 0.057 的候选。再筛干岸和每 5 像素格最佳点。用 2386 个岸点和 1205 列远山轮廓联合拟合，岸点中位误差 3.54 像素，90 分位 11.46 像素。山脊轮廓中位距离 1.01 像素。以 x=900 分半，固定同一山脊，分别用左右岸点拟合，在另一半测得中位 3.39、5.09 像素，两组机位相差 0.19 米。此检查只衡量机位敏感度，无法精确量水深。
- [views.json](views.json) 的 pillar 是完整传感器，southedge 是原片左 0、上 450 的 1120×630 原像素裁片。两者用历史对照模式隐藏新步道平台，游戏正常飞行与三条运动轨迹保留平台。

## 重放

在项目外的素材缓存根目录执行，R、HTML 分别指向项目根、同版离线预览的绝对路径。使用现有 Node 依赖、Chrome、FFmpeg 和重建 Python 环境。只有重算机位需要照片、RoMa 推理环境及 work/match13 权重、work/tooth16、work/throat17 的已解外参。已有 12 对匹配可直接用 fit。

```sh
B="$R/scripts/iceland/reconstruction"
P="$B/rollers35"
export PYTHONPATH="$B" ROLLERS_DIR="$PWD/work/rollers35"
mkdir -p "$ROLLERS_DIR"
MATCH_DEVICE=mps PYTORCH_ENABLE_MPS_FALLBACK=1 "$MATCH_PYTHON" "$P/register.py" match
python "$P/register.py" fit
```

MATCH_PYTHON 指向含 RoMa 的 Python。默认设备为 cpu。fit 的参数依次为东、北、高（米）、航向、俯仰、垂直视场角、滚转（度）。当前复核从缓存的 12 对匹配重新求解。

```sh
export EXTRA="$P/views.json" FLOW=2 SECONDS_PER=3.6
S="$R/scripts/iceland/survey.cjs"
D="$ROLLERS_DIR"
HISTORIC_BANK=1 WIDTH=1920 HEIGHT=1080 node "$S" "$HTML" "$D/wide" still pillar
HISTORIC_BANK=1 WIDTH=1120 HEIGHT=630 node "$S" "$HTML" "$D/new" motion southedge
python "$P/measure.py" "$D/new"
node "$P/contact.cjs" "$HTML" "$D/gpu"
python "$P/validate.py" "$D/gpu"
for key in fly35 skim35 tooth35
do
  WIDTH=960 HEIGHT=540 node "$S" "$HTML" "$D/$key" motion "$key"
done
for flow in 0 1
do
  FLOW="$flow" WIDTH=960 HEIGHT=540 node "$S" "$HTML" "$D/skim-$flow" motion skim35
done
node "$B/slot33/hull.cjs" "$HTML" "$D"/{fly35,skim35,tooth35,skim-0,skim-1}/survey.json
```

有旧预览时同参数重录 southedge 至 old、接边至 old-gpu。再运行 `python "$P/measure.py" "$D/old" "$D/new"` 和 `python "$P/validate.py" "$D/gpu" "$D/old-gpu"`。没有旧预览时 validate.py 只查本版接边。对比录像与原片独立起相位，不做逐像素逐帧差。

## 实测

[measure.py](measure.py) 稳定原片前 108 帧，静态点每帧至少 706 个内点，逐帧中位残差的中位数 0.40 像素。区域数组依次为平均灰度、灰度大于 149 的像素占比（%）、平均相邻帧绝对灰差、像素时间标准差均值、灰度 5 和 95 分位。亮区也受反射、曝光和压缩影响。位移沿用 jets_motion.study，去时间均值后匹配相隔 1 帧和 2 帧的纹理，记录接受数、中位横移、中位纵移，均按每 1/30 秒的原图像素计算。

|测量|实拍|上一版|本版|
|---|---:|---:|---:|
|近岸亮区 %|62.98|11.65|61.71|
|近岸相邻帧灰差|11.40|9.63|10.37|
|两道浪间亮区 %|64.32|41.60|62.60|
|支流亮区 %|34.36|20.14|36.40|
|裁片 (629,464) 横移|5.04|7.30|4.87|
|裁片 (704,454) 横移|4.75|7.03|5.05|

局限包括支流灰差 8.43 仍低于实拍 12.46，中央灰差 16.98 高于实拍 14.05。近岸 (751,524) 在本版横移偏快、纵移偏慢。左侧大石露出形态、远岸草色和雨雾差异仍明显，(948,561) 被草岸遮挡，不能当成水速。远端 top 和落水 crest 仅供对照。

三档水量各采 19 个时刻，实际 GPU 变形后每档 47 个公共顶点、46 条相邻公共边，最大错位 0。枯水和常水位移差均小于 0.002 毫米。丰水变化涉及起跳前 11762 个水帘网格顶点和 306 个上游顶点。计入受影响三角形的全部邻点后，距 brinkFloor 包络至少 0.629 米。此数为离散采样结果，水与半淹岩块本就相交。

飞行轨迹每条 108 帧，飞越、贴水回望、沿槽俯视的前后版本均核对相机序列相同。hull.cjs 会输出镜头及外圈离地值。fly35 需另核对最后一列超过 3.05 米，本版以中心及半径 5.4、10.1 米各 20 点检查，最小 5.099 米。skim35 和 tooth35 为诊断镜头，镜头最低余量为 0.599、2.31 米，飞屋不能沿这两条贴地路径飞行。
