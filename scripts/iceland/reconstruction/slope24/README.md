# 教会山南侧夏季草坡

从 [低云版](../sky24/README.md) 起，按地形、朝向和植被重新分配散射光。近处浅草、含水草沟和山腰苔藓分开处理。主山、岩石及高斯斑点共用同一套响应。两条局部土痕由 [141 号](https://commons.wikimedia.org/wiki/File:Monte_Kirkjufell_(Luglio_2024).jpg) 的投影和现有高程估计，范围只影响表面颜色、粗糙度和法线。保留路面、草根、原有迹线、碰撞与山脊。没有增添地形顶点、贴图和高斯点。

## 用实拍核对

1280 × 720，先用地形深度划出南坡，按高程和坡向分组，再排除近处桥栏等遮挡。对同一分区取各机位均值的中位数，再将模拟与照片的绝对差等权平均。亮度单位为 8 位画面的显示亮度级。色彩与明暗跨度同理，定义与完整数值见 [分区脚本](surface24.py) 和 [结果](results24.json)。不同时间、云量和相机曝光没有统一测光，这些值只衡量画面接近程度。

|机位|参与分区数|平均亮度偏差，低云 → 草坡|蓝减红偏差|亮度 P90−P10 的偏差|
|---|---:|---:|---:|---:|
|南侧六机位|10|9.54 → 2.55|10.62 → 5.10|18.43 → 11.51|
|101 号近看|10|21.88 → 16.42|17.55 → 8.66|20.18 → 14.09|
|108 号阴天瀑布|9|7.81 → 4.88|14.47 → 16.11|17.64 → 14.15|
|141 号晴天山脚|8|24.02 → 25.74|7.03 → 4.97|24.62 → 23.69|

141 号实拍有强直射，模拟仍为低云白昼。西边土痕中心与两侧的亮度差从 2 增到 27，东边从约 0 增到 14，照片分别为 89 和 55。近处草迹深浅和位置仍有误差。另做八个固定时刻的亮度检查。极光、落日、秋暮和秋晴各取两机位，逐通道平均绝对变化低于 0.035，局部像素仍有差异。两段检查相机的参数完全一致，共 450 帧。两次从游戏菜单起飞，依次查看客厅飘窗、灯下、阳台和屋外，摄取的新画面分别为 690/857 与 693/852，见 [录屏读数](recordings.json)。实际操控的按键时刻存在细微差别。

## 两个新增实拍机位

[拍摄者、原件链接、许可、缓存位置、尺寸与校验值](sources.json) 单列。照片仅作定位和比对，没有将像素铺到游戏场景。对照衍生图做了裁切、缩放或镜头校正，使用各自原许可。

- 108 号由 Eric Kilby 于 2023 年 6 月 18 日拍摄，CC BY-SA 2.0。[原图页](https://commons.wikimedia.org/wiki/File:Kirkjufell_6-2023.jpg) 标注尺寸 7837 × 5225，本次实际用 1920 × 1280 预览。以 98、99 号山体约束和 24、32、36、76、99 号瀑布近景立体交会联合解算，控制点及细节见 [近景](near108.json)、[远景](far108.json)、[联合结果](joint108.json)。按 72 像素块留出 37 个近景点，重投影误差中位数 2.53、P95 为 6.25 像素。另留 100 号的 34 个远点，中位误差从 0.75 上升到 1.83 像素。82 号只剩 9 对候选，且存在明显错配，不作为精度依据。[1280 × 720 机位](camera108.json) 与 [1920 × 1080 机位](native108.json) 对应同一裁切和矫正。
- 141 号由 Paolova97 于 2024 年 7 月 25 日拍摄，CC BY-SA 4.0。保留 [原始定位与山脊拟合](../log22/pasture.md)，完整照片 4032 × 3024，复核裁切行号 648 到 2915。用 David Yarian 的另一张夏季照片作交叉检查。只按上坡特征重新拟合能减小图像残差，但相机北向位移超过 5 米，因此保留 GPS 和已有轮廓优先的方案。两种解算下地面磨损点位置相差约 3 到 8 米，不能据此确定沟深或精确测绘坐标。
- 既有机位的许可与来源见 [peak23](../peak23/sources.json)、[scarp20](../scarp20/sources.json)、[sky24](../sky24/README.md)。部分机位也曾用于地形贴图对齐，结果不等于对全新样本的盲测。

## 复算

在项目根目录激活现有 Python 环境，使用与 sky24 相同的外部参考缓存。BEFORE 和 AFTER 分别指向两个本地游戏文件的绝对路径。只需复用机位时，可直接组合 [原机位](../sky24/views.json) 和 [新增机位](added.json)。若只复用近景交会点，下方复制 near108.json 即可，删除该行则需原始近景缓存重新匹配。

```sh
export R="$PWD" B="$PWD/scripts/iceland/reconstruction"
export K=/tmp/ai-runs/home/kirk-real
S="$B/slope24"
export PYTHONPATH="$S:$B/sky24:$B" PYTHONDONTWRITEBYTECODE=1
export DEPTH_SO="$K/work/depth24.so"
mkdir -p "$K/work/check-slope24"
cd "$K/work/check-slope24"
cp "$B/sky24/hold101.json" .
python "$B/sky24/views24.py"
python "$S/held24.py"
cp "$S/near108.json" .
python "$S/fit108.py"
python -c 'from held24 import views; views()'
python "$S/frame108.py"
python "$S/marks.py"
python "$S/audit141.py"
python "$S/timed24.py"
for i in 0 8; do
  if [ "$i" = 0 ]; then html="$BEFORE"; else html="$AFTER"; fi
  EXTRA="$PWD/fieldviews.json" WIDTH=1280 node "$R/scripts/iceland/survey.cjs" "$html" "hill$i" still "$(python -c 'import json;print(",".join(json.load(open("fieldviews.json"))))')"
  bash "$S/timed.sh" "$i" "$html"
done
python "$S/surface24.py" hill0 hill8
python "$S/stats24.py" hill8
```

