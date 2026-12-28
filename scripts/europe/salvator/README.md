# 克莱门特学院圣救主教堂

布拉格查理桥东端，正对桥洞的 Kostel Nejsvětějšího Salvátora。史料见[教区沿革](https://www.farnostsalvator.cz/historie-farnosti)、[建筑与雕塑目录](https://www.archmap.cz/cs/objekt/1355)和[布拉格旅游局](https://prague.eu/cs/objevujte/kostel-nejsvetejsiho-salvatora/)。门廊、双钟楼和八角鼓座属于这座教堂。左邻的金色铭牌和红门属于学院西入口，再向北为圣方济各教堂。

## 数据与构造

- [布拉格建筑网格](https://www.arcgis.com/home/item.html?id=7e6316e95cfe4f36ae06bbfb687bf34b)提供 81330、80023 的平面、屋面、钟楼四角和邻接点。[2023 摄影网格](https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e)提供高程、屋顶与窗位置参照。两者均为 data base © IPR Praha，CC BY 4.0。沿用 Prague 同一坐标系，X 向东，Z 向南，Y 为相对河面高度，单位为米。局部横轴 U 从桥看向右，D 朝广场，原点 (220.811780, 38.386836)，偏转 0.738521°。
- `measure.py` 使用 21 个 I3S 节点，在 X 212 至 289、Z 25 至 55 的范围保留 18,875 个三角形及 11,313 个不同顶点。输出正射参考的左上角 (209,22)，每像素 0.04 米。东向右、南向下。`nave.js` 中 13 个眉窗位置取自这张参考图。西侧六片屋面保留外沿控制点，在山墙后约 5.34 米内调整侧翼衔接，使用城市的[夏季正射影像](https://www.arcgis.com/home/item.html?id=325519f7f44a4172bb0925e217be2ba7)及共用瓦材。钟楼的鼓腹、开敞灯亭、金球和十字架有独立轮廓。
- `survey.json` 记录固定窗口的最高网格顶点。模型的北塔、南塔、八角顶和西面最高像分别为 Y 50.092、50.103、43.075 和 35.5408 米。相对各窗口最高值的差为 −0.006、−0.003、0 和 +0.0498 米。这些数值参与了建模约束。网格本身会平滑细十字、人物和避雷针，差值不能用来声称毫米级精度。
- `photographs.json` 和成品 `web/europe/salvator/CREDITS.txt` 记录 33 张 Commons 原片的作者、许可、页面、用途。JSON 还记录下载地址和 SHA-256。Tilman2007 的分组照片用来追踪 14 尊雕像、书册、衣褶和人物的接地轮廓。`bendl.py` 输出 20,420 个顶点和 35,220 个三角形，护栏、牧杖、金属花枝和光环另建。雕塑背面、遮挡区域和重复花纹采用可见样本及估计厚度。
- `surfaces.py` 记录柱头、门、窗、檐部、学院入口等纹理四角。门上两尊卧像分别按 Another Believer 2016 年 4 月的仰拍描出轮廓。门侧橱窗在固定外景图内取样，未贴入路人。金色铭牌与红门按塔上照片复原，铭文未自行补写。公告栏和铭文的细字不能逐行辨认。
- 棋盘石板按 ks83L 俯拍校正，原始采样单块约 7 像素，取 6×6 块的明暗和色差。铺设时分为 70 列、13 行，约 30 厘米一块，留 8 毫米接缝。近看磨损颗粒来自同门廊的石质台基 sv129L，真实每块地砖的磨痕未知。贴图以日照中性色统一，夜灯按 sv16L、sv127L 与 sv128L 估计色温、落点和强弱。

## 相机复核

`register.py` 中标记从图像左上角量取。ks85L、ks83L 联合拟合正面几何和两台相机。其余两张保持几何不变，仅对相机重新定位。sv35L 另以 81184 桥洞的拱尖和两侧洞口共 6 个标量约束画面。逐个投影残差按两坐标的欧氏距离计算 RMS，相机参数、尺寸和朝上向量见 `views.json`。这些是照片标记的重投影结果，未测整张渲染图的像素相似度。

| 图像 | 尺寸 | 教堂标记 | RMS 像素 | 对角线占比 |
|---|---|---:|---:|---:|
| ks85L 塔上正面 | 960 × 1194 | 57 | 3.757 | 0.2452% |
| ks83L 塔上俯拍 | 1200 × 800 | 53 | 3.311 | 0.2296% |
| sv35L 桥洞 | 900 × 1014 | 56 | 7.366 | 0.5433% |
| sv143L 广场斜角 | 784 × 1176 | 48 | 4.958 | 0.3508% |

偏差最大的是透过桥洞拍摄的远端塔顶和鼓座十字，垂直分量约 23 像素。学院外墙另按 ks85L、ks83L 的门楣、窗及山花调整，未计入表中教堂标记。

## 接入与复现

`index.js` 导出 `maskSalvator(meshes,header)` 及 `await salvator(prague)`。前者只遮蔽市政对象 81330 被替换的显示三角形。后者在原街景合批中单独移除旧门廊，保留其他 3,843 个三角形，销毁时恢复索引。返回 group、update、dispose、height、ground、blocks。三道拱可进，四墩和门扇阻挡步行，廊内可横穿。外景止于中门门槛，进入后切换至[独立内堂](interior/README.md)。学院红门保持闭合。切换原城时保留相同落脚面。

在仓库根目录执行。使用项目已有的 esbuild、playwright-core、Chrome 和 Prague 的 Draco 解压器。Python 需 NumPy、SciPy、OpenCV、Pillow。市政复测另需 rasterio、mapbox-earcut 和 C++17 编译器。下载与截图放在 `/tmp/ai-runs/home/europe/domes/salvator`，Prague 公共缓存只读。浏览器脚本退出时关闭临时浏览器并移除独立网页。

```sh
export PYTHONDONTWRITEBYTECODE=1 VECLIB_MAXIMUM_THREADS=1
sv=scripts/europe/salvator
python "$sv/sources.py"
python "$sv/measure.py"
node "$sv/check.cjs" --city
python "$sv/verify.py"
```

`verify.py` 在临时目录重建并逐字节比较图集、雕塑、纹理界限和鸣谢，重新拟合四个机位，复查夜间上立面中段。更新参考后才需要用 `measure.py --write`、`register.py --write`、`bendl.py`、`surfaces.py`、`credits.py` 依次重建。

本次 Chrome 实测 33 个画面，加载市政底图、屋顶材质及本模块。三道入口共 153 个落脚点、廊内横向 506 个点、10 条穿透或遮挡射线通过检查，另校验塔尖和学院门的碰撞。夜间 1007×1128 画面中段 X 285 至 731、Y 201 至 459 共 115,773 像素，没有通道达到 250。环境和色调映射变化会影响该读数。完整应用中其他教堂、路人、河岸与导览另由主场景检查。
