# 米兰唱诗席背面的石屏

游客从南琴向东绕到北琴，依次能看到下面七跨。第三至七跨在 `web/europe/inside/retrocoro/index.js` 的 `retrocoro(k)`，第八、第九跨由 `northOrgan(k)` 调用同一套 `frieze` 工具。主入口在 `sanctuary.js`。第一、二跨属南琴，继续由 `organ` 单独维护。圣坛一面的座椅未换成石屏。

| 跨 | 1871 年图版与画面 | 主体宽度（米） | 漫游机位 |
| --- | --- | ---: | --- |
| 3 | [XL 下排](https://archive.org/details/gri_33125015575281/page/n158/mode/1up)　耶稣诞生 | 5.434 | 296、297 |
| 4 | [XLI 上排](https://archive.org/details/gri_33125015575281/page/n160/mode/1up)　割礼 | 5.143 | 298 |
| 5 | XLI 中排　逃往埃及 | 5.726 | 299 |
| 6 | XLI 下排　与经师辩论 | 5.143 | 300 |
| 7 | [XLII 上排](https://archive.org/details/gri_33125015575281/page/n162/mode/1up)　迦拿婚宴 | 5.434 | 301、302 |
| 8 | XLII 中排　十字架、卸下圣体、基督复活后向圣母显现 | 6.961 | 293、303 |
| 9 | XLII 下排　圣母之死、升天、加冕 | 5.815 | 289、304 |

图册正文第 29–30 页记载外侧共有 17 幅卡拉拉大理石浮雕、10 幅象征图、32 尊托举天使。七跨覆盖 11 幅叙事、10 幅象征图和 26 尊天使。右栏宽度来自模型沿弧展开的石屏，含人物和框。根据图版标尺估计的换算值留在 `contours.py` 的 `metres`，单位为每米工作像素数。图版没有受镜头透视影响，也没有可靠的现场进深。逐跨对照用展开图与近水平的独立透视相机，关闭时返回正常步行高度。297 和 302 只有视频位置参照。

## 平面与影片复核

[图册](https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_(IA_gri_33125015575281).pdf)第五图的扫描位于 PDF 第 58 页。取横坐标 615–1496、纵坐标 926–1967，再旋转 180 度，以十根束柱的轴线求二维仿射变换。柱心误差中位 0.236 米，最大 0.391 米。对外侧线和内侧线各选 15 点，分别拟合两段直线与半圆。外线圆心 x ≈ 131.134，半径 9.624，顶点 x ≈ 140.758。内线半径 8.286，可能包含整座唱诗席的厚度，未拿它充当石屏背面。

实际模型外弧参考线圆心 x = 130.89，半径 9.51，顶点 x = 140.40。南侧弧长为正，向东减小，北侧为负。外线对 15 个原图点的偏差中位 0.163 米，最大 0.423 米。这条线兼顾束柱间隙、现有木座席和 2018 年东窗原片的拍摄位置。屏体在外弧后方约 0.34 米闭合，檐口最高 5.086 米。第三至七跨的浮雕主体从 3.087 米至 4.948 米。北琴下两排的高度分别服从各自琴箱的下沿。

以 [Virtual Tours TV 的步行实拍](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2174s)人工量点，不分发视频帧。画幅 1113 × 626，左上角为原点，三帧共享焦距、主点与一阶径向畸变。另用 [39 分 13 秒附近](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2353s)北琴柜底的两处接缝和第六跨的五个可见点辅助定向。柱截面按 `shell.js` 八瓣轮廓逐条投影，遮挡较大的柱边权重较低。

| 片中位置 | 对应位置 | 主体标记数 | 拟合中位差 / 最大差（像素） |
| --- | --- | ---: | --- |
| 36 分 14 秒 | 第三跨、铁花和翼托 | 21 | 6.25 / 20.64 |
| 39 分 13 秒 | 第七跨与北琴柜底 | 18 | 6.44 / 23.46 |
| 39 分 18 秒 | 第七跨和第六跨右部 | 14 | 12.39 / 25.23 |

这些数字是同一批标点的拟合误差。保留北琴柜底两端和第六跨橄榄树框四角作额外检查，前者中位差 25.98 像素，后者 9.51 像素。原片中第 36 分 26 秒附近玻璃反射的画框只用于复查顺序。东端中间铁窗在本片没有正视图，下沿、局部石托和门槛为同段估计。

`survey.py` 产生 `survey.json`。其中 `modelEye` 用场景世界坐标，北侧相机的局部旋转相当于在世界竖轴上预转 180 度。三个 `verify` 镜头在 `review.cjs` 使用标定结果。漫游 296、302 用不同的取景范围和水平视线。检查画面保留全部实体和遮挡，额外以离屏深度缓冲按行找出真正可见的那段柱边，输出 `qa/visible.json`。投影位置按片中径向畸变换算，截图保留原生透视。几何截面的切线和可见轮廓不能混用。

36 分 14 秒的 6 处可见柱边误差中位 27.5 像素。39 分 13 秒，柜旁那根柱的理论切线偏差约 75 像素。考虑石屏遮挡后，原片的横坐标 424 和 416 分别对应 416 和 403，偏差 8 和 13 像素。画幅左侧另一处标为 48 的柱边在模型被遮挡，检查结果保留空值。39 分 18 秒的 7 处可见柱边偏差中位 24 像素。

## 石刻处理

- Getty Research Institute 藏本的 PDF 把《圣母升天》上半幅压得模糊。三幅纹理统一改取馆藏原始分幅扫描。每幅 1990 × 3000，脚本校验 SHA-256，再放回 2266 × 3420 的共同量图坐标。七个横幅逐一按四角校直，原图只保留在临时资料目录和本地对照册。
- `contours.py` 单独记录每尊天使的手、翼和衣边，11 块大幅人物的前后层次与 10 块象征图的边界。支撑像的水平网格按每层轮廓重新分布，空隙切除，衣摆和手臂保留侧面。三处端像依据八瓣柱截面向本跨内侧移动 3.8–6.4 厘米，以免穿入石柱。雕像没有共用另一尊的正脸。刻图也提供 42 组卷饰的轴心、各跨连续纹带及两处带翼头像。
- `relief.py` 处理《迦拿婚宴》以外十块叙事浮雕。按各自刻图手选 119 处头部轮廓和 91 组手臂、衣折、器物的端点。模型的相对高度是估计值，局部弧面不会改变原有图像内容。
- [Giovanni Bellandi 的《迦拿婚宴》近照](https://www.finestresullarte.info/libri/scultura-a-milano-nel-seicento-libro-susanna-zanuso)用于量取 45 处轮廓和遮挡次序。`cana.py` 对照照片设定桌面、低座、水罐、手和衣褶的相对高度，底沿按照中所见重绘 NOZZE IN CANA DI GALILEA 字样。没有将照片像素加入贴图。
- `stone.py` 生成 `marbles.webp`、`register.json` 和 `profiles.bin`。合图 1780 × 2996，43,819 字节高度采样。实际石雕材质名为 `retroStone`。第三至七跨共有 160,830 个三角面片，另两跨计入北琴。网格的深浅、色泽和暗部只是依据轮廓的近似，未测得背面或倒扣。旧图应和实拍分开看，尤其是脸部与衣褶。

## 复查命令

在项目根运行。使用项目既有的 NumPy、OpenCV、SciPy、esbuild、playwright-core 和 Chrome。临时文件只写到下列工作目录。若重取扫描，请使用同一馆藏的 n158、n160、n162。Internet Archive 分幅的一种访问方式是 [n162_w2200.jpg](https://archive.org/download/gri_33125015575281/page/n162_w2200.jpg)。三份输入分别命名 `archive-158.jpg`、`archive-160.jpg`、`archive-162.jpg`，放在 `$work/milan/retrocoro/`。底图可用 `pdfimages` 从 PDF 第 58 页导出为 `$work/milan/vall58.pgm`，脚本已保留原始标点。

```sh
work=/tmp/ai-runs/home/europe
module=scripts/europe/retrocoro
"$work/tools/bin/python" -B "$module/stone.py" "$work"
"$work/tools/bin/python" -B "$module/survey.py" "$work"
"$work/tools/bin/python" -B "$module/stations.py" "$work"
node "$module/check.cjs"
node scripts/europe/northOrgan/check.cjs
node scripts/europe/ambulatory/walk.cjs
MAIN_VIEWS=1 node "$module/review.cjs"
MAIN_VIEWS=1 node scripts/europe/northOrgan/review.cjs
```

`check.cjs` 检查合图、采样索引、实体边界、柱身与雕像间距及五跨 1530 个网格射线点。另查旧机位前方门槛和 1.63 米眼高，并以实际相机复核东窗两处仰角。中央门槛在 x ≈ 140.56 前收，保留 x = 140.61 起的原有通行测试。两份 `review.cjs` 经过真实 `interior()`，检查 17 个步行站点、9 个夜景、8 个对照点和 3 个只供测量的视角。改动结果的署名见[石屏](../../../web/europe/inside/retrocoro/CREDITS.txt)和[北琴](../../../web/europe/inside/northOrgan/CREDITS.txt)。
