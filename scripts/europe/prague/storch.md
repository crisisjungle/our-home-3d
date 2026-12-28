# 老城广场南排与 Celetná 入口

[显示入口](../../../web/europe/prague/storch/index.js)保留市政建筑编号、屋面查询和街道路面标高。[原片及许可](storch_media.json)记录宽高、拍摄日期、作者、原片页、提取地址与 SHA-256，文保资料及其他取样出处列入[场景资料](../../../web/europe/prague/storch/CREDITS.txt)。脚注中的年代指素材，场景是多期资料合成的夏日状态。

| 门牌 | 名称 | IPR | 重点比对 |
|---|---|---|---|
| 552/16 | Štorchův dům | 80848 | 阶梯山墙、壁画、凸窗、正门与后坡 |
| 551/17 | U Kamenného beránka | 80866 | 木架、外挑石门、涡卷、十字和西坡 |
| 550/18 | U Kamenného stolu | 80892 | 椭圆窗、庭前篷布、L 形九孔烟囱 |
| 549/19 | U Lazara | 80938 | 三组窗门、阳台与白色伞面 |
| 548/20 | U Zlatého jednorožce | 80997 | 转角、门套与檐下立面 |
| 553/2 | Sixtův dům | 80847 | Celetná 七轴窗、两端拱门、翻修后的屋顶 |

## 比对与年代差异

- [A10、A19、A33](storchViews.json)分别是 Holmstad 2014 年全景、Tilman2007 2017 年露台与 Pérez 2012 年冬景。[标志点](storch_control.csv)用原始照片像素，联合解算 3D 位置和每幅照片的一阶径向畸变。960 像素宽下，三张各 68、29、65 个点的重投影 RMS 为 1.83、4.83、1.81 像素。相机 JSON 的 rms 按各自画幅折算。A19 不能约束沿街所有纵深。
- [V90](storchLookout.json)为 Falk2 于 2015 年从市政厅拍摄。全图 1920 × 2880 的 13 点 RMS 19.58 像素。参照照片整像素裁自 (383,2044)，宽高 1472 × 828。1280 × 720 的展示视口里能见 8 个点，误差另列 cropRms。实拍视线保留原始光心，自由飞行视点向外移约 1.42 米避开塔栏。
- 在 V90 视口对 551 西坡取 x=256…791、y=269…473 的灰度纹理，减去高斯低频后计算同一相位的位移。原照与独立渲染的瓦垄间距均为 (16, −1) 像素，相邻行错位均为 (5, 24) 像素。主坡参考区 RGB 中位数 (184,81,65)，本地模型 (186,84,68)。前景 550 分别为 (113,54,42)、(117,54,43)。该项取决于视线、曝光和环境光。没有逐瓦测绘，553 在塔楼照片拍摄后翻修，保留较新的色彩和天窗。
- 2023 年表面按 3.2 厘米采样。2026 年影像有受高度影响的侧移。[配准](storch_match.py)在屋面上保留 708 个局部匹配，按两方向的残差修正侧移。匹配尾部仍可超过 1 米。552 后坡以实景高程修正一处过长的平脊，551 西檐和脊线按对应剖面调整。550 的烟囱沿用旧模型的完整折线与转角，烟道口按 V90 与航片，东坡对两年中保留的局部凸出重取高程。该凸出物用途未辨明。
- 门前两条斜向白石边线独立拟合。552 一带的方格周期约 0.946 米，折叠 24 个可见单元的中位数恢复明暗。17 × 17 的缝数为估计。底层沿原 terrain 三角面裁切，与 603 的花砖在同一条线相接。Celetná 门边石条、车道与拼花的细纹取自 SX10 和已有的布拉格铺地样本。脚手架、行人和露台下侧仍有空缺。
- A19 的夏季餐座与 A10、A33、后续航片不同时。四个压座支架在照片上的上沿误差小于 2 像素。后方布伞的顶点可相差约 10 像素，底部仍有更大误差。28 组桌椅及 10 把白伞按可见间距布置，数量与背面详情未经逐件核实。桌椅和压座加入步行碰撞。遮挡的玻璃、墙柱、门拉手用邻近样本与同楼比例，部分商号缺失。
- 灯 103979 以市政摄影点、A10 和 A33 为主，[2023 年高处视频](https://www.storyblocks.com/video/stock/prague-czech-republic-czechia-10-mar-2023-prague-old-town-square-staromestske-namesti-in-prague-featuring-a-traditional-market-and-the-imposing-church-of-our-lady-before-tyn-352561350)为独立校核。复用 [L3 六帧相机](../tyn/square.json)，逐帧核对 5…7.5 秒的八球灯中心，间隔 0.5 秒。640 × 360 下，平面登记位置与采用位置的 RMS 分别为 23.82、7.37 像素。保留影像取点和时间，不收录影片或截图。

## 复查

在项目外的布拉格市政缓存工作目录执行。沿用节点索引、[市政摄影脚本](photos.py)、[正射脚本](ortho.py)所需的缓存和环境。使用 storch_media.json 的相对路径放置原片。先运行 storch_ipr.py --panels --summer 和 storch_match.py 以复建测绘。已有 survey 目录时可以直接从下列步骤开始。示例中的 src 指向 scripts/europe/prague。

```sh
python3 -B src/storch_register.py --write --lamps
python3 -B src/storch_lookout.py --write
python3 -B src/storch_art.py
python3 -B src/storch_roof.py
python3 -B src/storch_ground.py
python3 -B src/storch_credits.py
node src/storch_capture.cjs
python3 -B src/storch_check.py --images storch/qa
```

[独立测试](storch_capture.cjs)使用本地 Chrome，无服务器，生成的离线包在退出时删除。共有 26 个角度，可在命令末尾单独指定 row10、row19、row33、row90、shop0…5、rowGround、eave 等。检查实景与自由相机、屋面和材质坐标、单独生成的桌椅低位顶点、现有步行路线、泰恩段飞行样条和四张贴图释放。该页采用独立环境光，未包含完整人群、全城灯光和其他室内资源。市政原数据、几何压缩方式或相机索引修改后，先复核掩码、投影误差和相邻路面的交界。
