# 教会山瀑布上层观景台外侧便道

[实机几何](../../../../web/iceland/overlook.js)决定台面、钢格板、阶梯和座墙。[便道](../../../../web/iceland/settlement.js)沿用 2021 年测线接回远段，最靠近座墙的两段改在[地面材质](../../../../web/iceland/yard.js)里表现。其余道路、楼梯碰撞和地面高程保持原样。压实土、车辙和碎石使用已有的材质采样器。新增碎石用独立种子生成，草丛跳过压实处后仍消费原有随机数。

## 依据与尺度

- [Náttúrufræðistofnun，无人机自然监测](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng)于 2021-08-17 在 Kirkjufellsfoss 拍摄的正射图采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[原始文件与索引](../natt/layers.json)以及本地 [10 个稀疏瓦片区间](swath.json)可重取小块影像。按当前游戏的局部方位等距坐标裁切、重采样，从夏季旧路读取路肩宽度、地表明暗和亮斑密度。步道和便道在旧照片里是两条不同的路。步道的绳索随步道向河边弯。测线衔接沿用 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)的道路 372165159。
- [Grundarfjarðarbær 的航拍附件](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005)中 DJI 0822、0809 和 0806 于 2026-01-09 拍摄。通过[既有相机解](../municipal.py)把同一坡面投向原图。0822 俯拍用于读车辙，0809 和 0806 的覆盖区用于交叉检查转弯和地物关系。按[市政验收说明](https://www.grundarfjordur.is/is/frettir-og-tilkynningar/januarpistill-baejarstjora-2026)保留一期实物。U-100 图纸和[二期许可材料](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/baejarstjorn/726)本身不能证明二期建成。市政照片只用于量测和复核，不作为游戏纹理或训练图。
- 以旧便道控制点 E 0.19、N −27.50 米为起点，沿东 0.584、北 −0.81175 方向量里程。法向朝座墙为正。在里程 9 至 14 米的六组读数，0822 所选两条暗痕的中线偏向座墙外侧约 1.33 至 2.28 米。模型取平滑近似。冬季轮迹可能来自短期施工，不据此断定全年车辙的位置。保留远段围绳，近端退至约 19 米的取舍也属于估计。
- 2021 夏季图中的亮斑既有碎石，也可能混入枯草等亮物。用 2.5 厘米采样和不同尺度的高斯差分估计分布，在面积各 22.5 平方米的样带内，外侧 3、4 米处得到 99、137 处亮斑，中部偏 0、−1 米处得到 21、18 处。只参考数量级与尺度。新石块的位置、颜色、磨损和过渡为程序估计，不能当作逐块实测。

## 复算

在仓库根目录运行以下命令。依赖沿用项目的 Node、Three.js、esbuild、NumPy、Shapely 2、OpenCV、SciPy 和 rasterio。控制组可提前在既有工作副本上运行探针，另存到不同临时目录。

```sh
R=$(pwd)
D=$R/scripts/iceland/reconstruction/turnout
OUT=$(mktemp -d /tmp/ai-runs/home/turnout-XXXXXX)
node "$D/probe.cjs" "$OUT"
python3 "$D/check.py" "$OUT"
```

加第二个探针目录参数可检查地面、钢构台阶、碰撞和其他近处步道是否与控制组逐值相同。在已有外部影像缓存根目录执行 `python3 "$D/study.py" "$OUT"` 可重读车辙断面和夏季亮斑。需要 `refs/field13/municipal/DJI-0822-000.jpg`，脚本会校验 SHA-256。夏季图只取 [指定区间](swath.json)及索引。已缓存时加 `--offline`。测量脚本只输出数值，六个手工读数用于拟合，不作独立精度验证。

在仓库根目录，用 `EXTRA="$D/views.json" FLOW=0 SECONDS_PER=2.2 WIDTH=1152 HEIGHT=648 node scripts/iceland/survey.cjs "$HTML" "$OUT/video" motion inbound25,depart25,low25,seat25,back25,east25,roof25,sun25,winter25,twilight25` 复拍 10 条同轨巡查航线。`HTML` 指向本地游戏构建。巡查相机隐藏飞屋，真实按键驾驶另录。[机位表](views.json)还包含两张市政航片的视角、瀑布和农庄复查点。

## 本次核对

上层座墙的混凝土壳底和上层板底沿周界各边取 1,001 点。最浅覆土分别为 4.67 和 6.20 厘米。修正前的座墙边缘另有窄支撑条，旧壳体底面露出量不能直接当作空洞高度。应用片元裁切前，便道网格与座墙的平面重叠从 1.84 平方米降至零。342 颗新碎石各自有顶点埋入土里，也有顶点露出地面。6 根近端立柱入地约 14.8 厘米。118 个碰撞单元、12,221 个局部地面采样和钢构台阶保持一致。修改平台几何后，沿用 [overlook_light.py](../overlook_light.py) 从最新场景统一更新静态可见性。
