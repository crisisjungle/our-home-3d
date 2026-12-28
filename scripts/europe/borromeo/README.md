# 米兰主教座堂北横厅 V26 · 圣嘉禄·鲍荣茂生平

站在北横厅向北看，圣巴西德祭坛在右边，V26 是正面东侧的四联窗。室内的玻璃、雕花和窗台由 [borromeo/index.js](../../../web/europe/inside/borromeo/index.js) 生成。V25 在转角东墙。沿北墙向西即为横厅尽端伸出的小堂。相对的南端 V14 仍由 southdoor 处理。

## 图像与题材

[大教堂营造处藏品卡](https://artsandculture.google.com/asset/storie-della-vita-di-san-carlo-borromeo-giovanni-beltrami-giovanni-buffa-guido-zuccaro-and-innocente-cantinotti/pQGG9Yg7-1wZUw) 记玻璃宽 3.53 米，高 22.49 米，1910 年制成。[官方修复展](https://artsandculture.google.com/story/vita-di-san-carlo-borromeo/wQWxHhJrYhhtLA?hl=it) 记 Laura Morandotti 主持的修复于 2020 年完成，涉及四列及上端玫瑰窗，共 80 余块玻璃构件。原窗大部分用冷绘技法，人物明暗和画稿有出入。亮度及局部颜色以修复后的藏品展图为准。

[Ugo Nebbia，La nuova vetrata di S. Carlo nel duomo di Milano，Emporium XXXIII，第 193 期](https://emporium.sns.it/galleria/pagine.php?volume=XXXIII&pagina=XXXIII_193_062.jpg)，1911 年 1 月。按[第 73 页安装照](https://emporium.sns.it/galleria/pagine.php?volume=XXXIII&pagina=XXXIII_193_073.jpg)校正画稿。布雷拉藏品目录的参考书目注明文章到第 76 页，原刊第 76 页句子尚未结束。[第 77 页是送葬行列全套画稿](https://emporium.sns.it/galleria/pagine.php?volume=XXXIII&pagina=XXXIII_193_077.jpg)，第 78 页有署名。

| 从下到上的画面 | 画稿与实物核对 |
| --- | --- |
| 在阿罗纳施面包 | 布法，第 63 页。最下面四盾分居画格两边。第一格右下可辨工坊署名，微小的下款留空。 |
| 梵蒂冈夜间学会、庇护四世授枢机职 | 左两列布法，由安装照提取低分辨率轮廓。右两列坎蒂诺蒂，第 65 页。 |
| 嘉禄进米兰 | 布法，第 67 页。[布雷拉编目](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-2y010-0010515/)也确认了作者与题名。中间两列伸进更高的尖塔下，内侧有红、蓝华盖。 |
| 教省会议 | 祖卡罗，第 69 页。中央两列从下方伸入两座小尖塔。 |
| 创立修会、商议教堂工程 | 祖卡罗，第 71 页。刊页右组在实物左边。 |
| 照护疫病患者 | 坎蒂诺蒂，第 75 页。下方文字排列按实窗。 |
| 送葬行列 | 坎蒂诺蒂，第 77 页。两根灯杆伸进内侧小尖拱。 |

[修复报告 11:51](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=711s) 左图给出北墙、斜窗台和盾列的位置。 [44:28](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=2668s) 和 [45:00](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=2700s) 能看见入城画面侧列的双尖上缘。[46:29](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=2789s) 是面部修复细节，[47:42](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=2862s) 能看见右列三个人物，[48:59](https://www.youtube.com/watch?v=pMrYYY6iv-U&t=2939s) 有紫衣跪姿人物的修复。报告中的画格编号属于修复档案，模型不重排这些编号。所有网页与视频来源列在 [CREDITS.txt](../../../web/europe/inside/borromeo/CREDITS.txt)。

## 几何与误差

[angle.py](angle.py) 以西门入口中心为坐标原点，向东为 x 正向，向北为 z 负向，单位为米。观测 A 为 [HiMeTop 01](https://himetop.wikidot.com/six-physicians-portraits)，观测 B 为上面报告 11:51 左图。播放器 1107 × 623，截区左上 (146,39)，宽高 465 × 486。B 当时缺两块玻璃，测量使用窗棂和铁条。结合两处柱身切线、V25 横杆间距、墙端四分之一柱和通行区域约束求相机。

| 来源 | V26 观测横纵坐标数 | 带镜头校正的拟合均方根 | 场景采用的透视投影均方根 | 最大偏差 |
| --- | ---: | ---: | ---: | ---: |
| HiMeTop 672 × 896 | 61 | 2.69 px | 2.85 px | 14.43 px |
| 复修报告 465 × 486 | 64 | 2.51 px | 2.85 px | 12.36 px |

最大偏差都集中在上部花窗。统计量只描述参与标定的图像坐标，斜面宽度、柱头进深、雕花截面等均属估计。A 的 V25 及立柱标记只参与辅助定位。详细数据见 [alignment.json](alignment.json)。[pairs.json](pairs.json) 的第 203 号实景对照采用摄影机的倾角和光心偏移。普通漫游的 203–210 号机位见 [views.json](views.json) 和 [tour.json](tour.json)。

- 玻璃轴线约在 (112.81, −39.18)，下缘 5.785，斜台下沿 4.420。室内宽口约 4.82，玻璃宽 3.53，净亮宽约 0.735，列距约 0.932。外墙沿既有外景的 3.93 米开口，轴线 x=112.0。实拍尚不足以将内外侧沿墙厚逐点对接，外部仍为简化图案。
- [study.py](study.py) 以十六道横分格形成八组投影标定方格。按 [sources.py](sources.py) 的透视坐标，提取旧稿笔线和安装照的明暗层次，与藏品小图上的局部色样配对。每列、每组采样 10 × 30。近景仍有逐像素差异。尤其缺少夜间学会两格的高清原稿、纹章图案和小字。题带按可辨的缩写在 [bands.py](bands.py) 单独排版，字形近似。
- [pattern.py](pattern.py) 记录上部花窗和中段四座尖塔的轮廓，按 [carving.py](carving.py) 对透孔、侧壁和几道凹槽三角剖分。只镜像石框。纹章、人物、文字与灯杆各用本列资料。薄舌进深按花心可见范围反推，玫瑰窗中的小花共 5 × 7 朵。
- 窗台下盾饰最左一枚被视频边界截掉一部分。只按 13 个能辨位置以及色带建立轮廓，未判断徽号归属或总数。西侧半柱沿 Vallardi 的 [XXVI H/I](../../../web/europe/inside/bases.js) 截面，东侧转角柱沿用 V25 的现有构造。

## 复算与验证

重建依赖 Python 3、OpenCV、NumPy、SciPy、Pillow、Shapely 2.1 以上和 GEOS 3.10 以上。用于题带的字体默认从系统读 Times New Roman，可由 V26_SERIF 指定。参考目录要有 [sources.json](sources.json) 中列出的原始文件。导入前核对摘要。无需手工运行 sources.py 覆写来源表。网页和视频只作本机研究参考。

```sh
work=/tmp/ai-runs/home/europe/milan
scripts=scripts/europe/borromeo
python3 -B "$scripts/angle.py"
python3 -B "$scripts/carving.py"
python3 -B "$scripts/study.py" "$work"
python3 -B "$scripts/rose.py" "$work"
node "$scripts/check.mjs"
BORROMEO_QA="$work/surveyLights/actual" node "$scripts/review.cjs"
```

[check.mjs](check.mjs) 用正式 stone 工具生成局部模型，含本跨墙体、半柱、盾列等共 37,096 个三角面，未检测到退化面。向 64 个分格取样，56 处命中玻璃，8 处命中中段窗花。从第 209 号机位向 35 个花心分别发射射线均能命中玻璃。 [review.cjs](review.cjs) 在 Chrome 中载入正式室内入口，检查 8 个导览站位与主程序编号、相邻三窗、东西侧视、3 个夜景以及 2 个摄影对照，共 18 幅。测试不启动服务器。
