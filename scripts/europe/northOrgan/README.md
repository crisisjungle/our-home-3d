# 北琴背面和现代琴箱

入口是 `web/europe/inside/northOrgan/index.js` 的 `northOrgan(k)`，在 `sanctuary.js` 的北琴分支调用。朝向圣坛的管列、讲道台和琴顶八角亭仍由原模块绘制。古琴朝回廊的一侧撤下了误用的南面照片。模型按米建造，局部 `[u,h,d]` 对应 `[112-u,h,-d]`。北侧琴箱连同两排浮雕共 84,001 个三角面片。两排浮雕共用[唱诗席石屏](../retrocoro/README.md)的石材图集，其余沿用已有材质。

## 依据与误差

- [米兰 Palazzo Morando 藏 Agostino Caironi 水彩](https://www.lombardiabeniculturali.it/opere-arte/schede/Q1010-00210/) 从左横厅看琴台和讲道台。以画中下部中央铁门、两侧低门、三块浮雕、对立托像、高窗、两头凸出的石栏和金柱为轮廓依据。典藏数字图像不入包。水彩无法辨清上层石栏人物和门内景象，现场侧影仅能约束其轮廓。下部两排石雕的题材和人物则已从 Vallardi 图版 XLII 分别确定。画中高处裁去的部分，借同一教堂南琴的共同构件尺度估算。南琴影像 65、81、95 等的浮雕人物姿势相同，只能校正同类结构，不能当作北琴独立原片。
- [Giovanni Dall’Orto 的 IMG 6849](https://commons.wikimedia.org/wiki/File:IMG_6849_-_Duomo_-_Menorah_Trivulzio_-_Foto_Giovanni_Dall%27Orto_3-Mar-2007.jpg) 拍于 2007-03-03，CC BY-SA 2.5 it。取左边缘实拍，按烛台轴身、枝托、对面横厅上下彩窗、北讲道台的圆边和琴台右端联合估计焦距、姿态与径向畸变。半宽 960 像素时，点位拟合中位偏差 13.50 像素，琴部四个测点分别相差约 2.21、16.66、5.65、12.40 像素。这张照片不足以决定整面琴架。按原片四个亮度阈值取可见窗内边界，再反投到近似窗面，透光部分长短轴约 0.46–0.53 米，中心距地面约 5.88 米。材质亮度作局部补偿，东侧圆面先作浅凹。对照图 467 × 764，保留烛枝遮挡，已校畸和提亮。授权和修改见 [署名](../../../web/europe/inside/northOrgan/CREDITS.txt)。
- [Virtual Tours TV 步行视频 38:58 起](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2338s) 可见东侧画门背面。39:03、39:09 的固定画幅 1107 × 623 提供两次向西的斜视，39:13–14 的侧面可辨木柜底托、金边和深色画面。39:17 以后摄影者转回后殿。影片仅作人工标点，未嵌入视频帧。分别以束柱切线、北墙双联画与西门作相机约束，再用端点和竖框交点拟合共面木箱。十点在两个机位的拟合误差中位 4.38 像素、最大 8.49 像素。控制点的误差更大，详见 survey.json。两项结果都来自标定数据本身，不能视为独立验收精度。
- 三格木箱前缘距中轴约 11.39 米，下沿约 5.38 米，上交画框约 8.88 米，宽约 8.17 米。下方石屏主要位于中轴北约 9.6 米处。东端被柱遮挡，未填入第三道门。老琴门扇自由边在两帧的横坐标用于估计开度，东、西分别约 0.25 和 0.12 弧度，从朝外展开的平面起算。铰轴和叶片尺寸借南琴实测作参照。未以 2007 年画门的遮挡去改现代开度。
- [大教堂建筑编目](https://www.lombardiabeniculturali.it/architetture/schede/LMD80-00004/) 记录普罗卡奇尼北琴委托。[教堂官方说明](https://www.duomomilano.it/cultura-e-arte/lorgano-del-duomo/) 可查扩建历史。北侧两扇和邻箱金框的图像仍缺清晰正视材料，保留暗色底面。模型未复原这些原画。不可将水彩、步行片或对面琴的画面贴上代替。

- 现代琴箱下方的第八跨取 XLII 中排，依次为十字架、卸下圣体、基督复活后向圣母显现。旧琴下方第九跨取 XLII 下排，依次为圣母之死、升天、加冕。下层取独立题材，旧版等宽占位浮雕已撤。相机 289、293、303、304 均可复核。图版 XXXV 高处有六段人像，刻图下排与实拍的南侧《圣母诞生》相符，不能据此复原北琴人物。

## 本地复查

在项目根运行，原片由 `scripts/europe/plates.json` 的 `can60L` 指定。中间照片与浏览器截图全部放在临时目录。Python 使用 NumPy、SciPy、OpenCV，浏览器校验使用项目的 esbuild、playwright-core 和 Chrome。

```sh
work=/tmp/ai-runs/home/europe
module=scripts/europe/northOrgan
"$work/tools/bin/python" -B "$module/study.py" "$work"
"$work/tools/bin/python" -B "$module/survey.py" "$work"
node "$module/check.cjs"
MAIN_VIEWS=1 node "$module/review.cjs"
WIDTH=1107 HEIGHT=623 MAIN_VIEWS=1 node "$module/review.cjs" northBay
```

`check.cjs` 对前缘、高度、有限数和间隙发射射线。Chrome 检查 286–293 八个站点和四个夜景，逐一核对可通行、视角登记和画面起伏。291 的实拍位置在栏绳内，只在对照时调用，退出回可通行的 291。292 是把原片 39:03 的方向换算为无画幅偏移、无滚转的漫游角度。
