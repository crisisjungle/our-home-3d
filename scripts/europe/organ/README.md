# 米兰南琴与回廊石屏

漫游中的米兰内堂 280–285 号机位依次查看两扇画门、五组琴管、石屏、山花、画门与斜窗的遮挡以及南横厅的斜视。280 从零起算。影像来源、图版页码与许可见 [署名](../../../web/europe/inside/organ/CREDITS.txt)。北琴使用 [另一套图像和尺寸](../northOrgan/)，北侧的两跨和东侧的五跨另见 [回廊石屏](../retrocoro/)。

南琴的 X 零点在教堂坐标 107.2 和 116.8 两柱轴之间，Z 向南。以图中能识别的柱头、拉杆、石构件为约束。2018 年照片用于确定可见画门状态，2022 年开合角度不同，按另一状态检视。背后管风机构、深雕遮挡面和壁龛的内深没有扫描数据。

## 重建

普通离线构建使用现有的投影图集和二进制浮雕。重测时在仓库根执行以下命令。原图依署名清单放在 `$work/milan/organ/编号-full.jpg`，配套的 `.src` 记录来源下载地址。编号 65 的窗前视图来自 `$work/milan/choir65-full.jpg`，琴柜资料的 65 号在测量脚本中编号 165。`history.py` 用 Poppler 的 `pdftoppm` 读 `$work/milan/Vallardi.pdf` 文件第 159 页。

```sh
work=/tmp/ai-runs/home/europe
py="$work/prague/env/bin/python"
export OPENBLAS_NUM_THREADS=1
for step in survey register atlas film history stations
do
  "$py" -B "scripts/europe/organ/$step.py" "$work" || exit 1
done
node scripts/europe/photos.cjs "$work" $(node -p "require('./scripts/europe/organ/pairs.json').map(p=>p.key).join(' ')")
```

- `survey.py` 默认用 `survey.json` 中的相机求石雕深度。若改变观测点或原片，先清除外部目录内对应的 `features*.npz` 和 `pair*.npz` 旧匹配，另跑一次 `survey.py "$work" --recalibrate`。该文件的 `ties` 是两张照片上同名点的极线距离。
- `register.py` 让代表琴柜的平面和回廊的柱网、拉杆对齐，保留原相机光线的进深顺序。每五个同名点留一个不参加这一轮的相机求解。输出 `register.json` 中 `check` 的四个数是拟合点数、保留点数、保留点的投影距离中位数和第 90 百分位，单位为各工作图像素。最难的 73 号仰拍只有 22 个保留点，中位 1.035、P90 为 3.648 像素。保留点可能参与更早的深度拟合，不能据此宣称实物误差或成片像素误差。
- `atlas.py` 和 `history.py` 对应 [模型](../../../web/europe/inside/organ/index.js)中的彩色表面和石雕网格。中、右石屏根据 1871 年 Vallardi 图版 XL 的轮廓推断。历史插图不能充当现存构件的现代照片。
- `film.py` 记录 Virtual Tours TV 34 分 44 秒在宽 1107 像素时的控制点与遮挡检查，只保留数字。 `stations.py` 输出六组许可照片的裁切、文字与投影。按 [模块检查步骤](../../../docs/modules/europe.md)验证同机位和退出后的步行落点。
