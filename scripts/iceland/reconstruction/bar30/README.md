# 下瀑前滩的三角石、草坎与冲沟

本目录只复算下潭东侧 E75–85、N5–11 米一带。三角石尖、两肩和凹孔可在不同年份追踪。岸边会被水冲刷，不能把几次拍摄拼成同一天。运行时沿用现有 shore.json 的 2021 年岸石中心，选 #68 的裸砾浅沟和断草坎。#23 和 Glenn 的裸土更宽，#137 洪水淹过石脚。游戏丰水档仍露出前滩，未模拟后一次洪峰。

## 来源与能量化的部分

| 摄影者和原件 | 本次处理 |
| --- | --- |
| [Joe deSousa，#84](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg) · CC0 1.0 | 四个点及东侧石面亮度 |
| [Waitblock，#23](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss.jpg) · CC BY-SA 4.0 | 四个点、与 #68 匹配。原作者已移除背景游客 |
| [Simon Strehl，#68](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg) · CC BY 4.0 | 四个点、与 #23 匹配、2025 年冲沟断面 |
| [Jakub Hałun，#137](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss,_Iceland,_20230505_1405_5205.jpg) · CC BY-SA 4.0 | 2023-05-05 露出石尖的四个点，观察洪峰 |
| [Glenn Langhorst，Pexels 13295821](https://www.pexels.com/video/waterfalls-falling-into-lake-13295821/) | 从 0 起计第 30 帧。只独立回看，不参与拟合或材质 |

照片派生的坐标、明度、断面放在 web/iceland/forebank.json，标注 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。本目录 lenses.json 的照片观测值与 checks.json 中的三角化记录同样按此许可署名。原片、视频和模型权重不入仓。#137 位于缓存 refs/commons/137.jpg，摘要写在 fit.py，其他源与摘要在上一级 return22_sources.json。

lenses.json 固定实拍镜头、径向畸变和原图手选点。沿用 basin15 的 rig.json、jets14 的 poses.json，Glenn 投影换到原生画幅。fit.py 同时在四台镜头拟合，用 soft_l1 抵御偏点。checks.json 中 errors 按 #84、23、68、137、Glenn 排列，单位为原生像素，leaveOneOut 逐台留一，range 是四次留一所得东西、南北、上下三个方向跨度，单位为米。石尖解为 E77.9964、N8.9877、H2.8747。Glenn 的石尖偏差为 10.727 像素，最不稳定的右肩在 #68 留一时偏差为 26.555 像素，东西跨度 0.1868 米。

dense.py 只复查可见石面。#23 与 #68 的 RoMa 双向对应有 17,157 个，保留置信度大于 0.27、往返残差小于 1.1、双图各自像素残差小于 6、夹角正弦大于 0.055 的局部点。7,190 个相邻样本高度相关，夹角中位数 22.07°，两图较大残差的中位数为 1.54 像素。在 N9.011±0.067 米的断面，从 H2.62 至 2.82 米，东侧面由 E78.212 收回至 E78.071。石背、埋脚和细砾散布是推断。前脸以人工拟合的外环和孔缘环为约束，20 个三角面各按六等分取 28 个点。用 #84 原片的 7×7 像素中位亮度，544 个有效、16 个越过画幅下缘记 0。脚本可验亮度、复算断面和控制点，无法从照片全自动恢复人工取舍。

## 复算

在仓库根运行。需要已有依赖、Chrome、ffmpeg、Python 3.11 或更新版、NumPy、SciPy、OpenCV。CACHE 指向含 refs/ 的素材缓存。GAME 和 BEFORE 分别指向本版与改前同一主线生成的独立 HTML。OUT 指向仓外工作目录。可选的 MATCHPY 是装有 RoMa 的 Python，使用 CACHE/work/match13 下已有权重。

```sh
M=scripts/iceland/reconstruction/bar30
mkdir -p "$OUT"
python "$M/fit.py" --cache "$CACHE" --out "$OUT/ref"
"$MATCHPY" "$M/dense.py" --cache "$CACHE" --pair "$OUT/23-68.npz"
node "$M/check.cjs" > "$OUT/geometry.json"
python "$M/record.py" --game "$GAME" --old "$BEFORE" --out "$OUT/takes"
node "$M/probe.cjs" "$GAME" "$OUT/probe" "$OUT/takes/new-0/survey.json" "$OUT/takes/new-1/survey.json" "$OUT/takes/new-2/survey.json"
```

无原片可单跑 fit.py 和 check.cjs。无旧版时省略 --old。录制同时保存 1152×648 的对照静帧。pair.mp4 每侧从 1056×594 缩到 800×450，左改前、右改后，0、15、30 秒切换枯水、常态、丰水。每档依次从下游靠近、沿石绕飞、高处回看，每段 5 秒。两侧逐帧核对相机路径后合并，验证 30 fps、1,350 帧、两侧各自无重复帧。录像是实机 WebGL 检视镜头，不显示飞屋。每段重置水时钟至 4.3 秒，与 probe.cjs 的 150 个采样时刻重合。

check.cjs 另运行飞屋驾驶控制器，从四向持续压低飞过石尖，分别检查底部采样网格及外部相机。checks.json 记录的底部最小间隙约 2.03 米。只统计硬表面，新物件 573 件全部入土，最浅 2.2 厘米。对 11,290 个面取 169,350 个重心坐标样本，地形与净空包络覆盖最高点至少 3.5 厘米。检查非相邻三角面、原河岩和岸石，露出地面 3 毫米以上未检出交叉。检测不涵盖随风草叶。

probe.cjs 回读真实 GPU 水面顶点，在 12.5 厘米步长网格上插值，三档各 150 帧，共 828,000 个覆盖水面的时空样本。相对原地形未检出陆水翻转，离净空包络至少 0.325 米。三档在此岸的局部波高范围相同，验证的是改地形未阻断原水面。检视路径另测碰撞余量，最小约 1.30 米。所有离散检查只涵盖取样位置与时刻。
