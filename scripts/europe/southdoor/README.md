# 米兰南横厅 V14 和西侧石像

场景入口为 `web/europe/inside/southdoor/index.js`。`inside/aisles/index.js` 在 V14 处切换到独立窗洞、玻璃和门扇。`inside/chapels.js` 仅在南端东跨给该窗和挂像留出抹角及退台。西侧半柱另有碰撞，东侧四分之一柱沿用 `agnese/responds.js`，人物可走近三组对开门。门按步行影片里的闭合状态制作，尚无穿越门扇的室外接驳。

## 资料与定位

- BIVI 的 [Milano Duomo 24，s VII](https://corpusvitrearum.it/bivi/schede/Lombardia/Duomo/24cat_aless.htm) 对应场景 V14，亚历山大里亚的圣加大肋纳。目录的 24 为资料编号，北祭衣室上方的 V24 另有实现。记录高 22.54 米、宽 3.93 米、矩形玻璃约 1.18 × 0.74 米。绘稿为 Biagio 和 Giuseppe Arcimboldi，玻璃由 Corrado Mochis da Colonia 负责，1549–1557 年。历史平面取 Vallardi 第 V 版，见 [图册第 58 页](https://upload.wikimedia.org/wikipedia/commons/5/54/Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_%28IA_gri_33125015575281%29.pdf#page=58)。其中没有今天的木门。
- [Virtual Tours TV](https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2022s) 于 2026 年 3 月 28 日发布影片，拍摄日期未确认。两轮查看 33:38–40 的转身、33:42–43 门框正面及 33:48 的仰拍。门扇数、三组开间、菱形横档、疏散标志、上方斜挑金属带、壁灯及双层空龛均可见。片中人群遮住底部，门槛和下方挡板作素面处理。照片 IT25-15 里两侧通道开启，场景采用影片里的闭合状态。两组拍摄相差数年。
- [官方彩窗介绍](https://artsandculture.google.com/story/storie-di-santa-caterina-d-alessandria/hwVRGPnE_2KEIA) 用于记录高处五组小圆窗、六瓣分区和大致色彩。该部分没有可供精细复原的清晰正面原图，保留格线、色块和素石小拱，无自创人物。四个尖窗的叙事图案来自三张许可照片。地面仰拍的上端透视强，图像比下部十二格模糊。
- [Chabe01 IT25-7 正面](https://commons.wikimedia.org/wiki/File:Int%C3%A9rieur_Cath%C3%A9drale_Santa_Maria_Nascente_-_Milan_(IT25)_-_2022-09-03_-_7.jpg) 与 [IT25-15 侧面](https://commons.wikimedia.org/wiki/File:Int%C3%A9rieur_Cath%C3%A9drale_Santa_Maria_Nascente_-_Milan_(IT25)_-_2022-09-03_-_15.jpg) 明确拍到门和圣若望博诺礼拜堂之间的持书冠帽石像。照片题注没有人物姓名。墙面约 z=37.857 米，帽冠约 y=7.76 米，托座下花心约 y=5.43 米。24 处对应点受焦距、相机高度、墙位和厚度先验约束。可见表面由轮廓分层反投影，背面使用素石。托座和衣褶背面厚度仍为估计。墙上阴影按近照轮廓保留，遮挡处依同一石层补色。
- 两根附壁柱顶部保留现有拱脚高约 24 米。IT25-15 原片按竖向读取，西侧参考裁片从 (1521,418) 到 (1915,1250)，东侧从 (956,916) 到 (1369,1701)。西侧帽板、上部拱脚、中托、尖底的相对纵坐标约为 219、498、616、767，东侧约为 274、500、616、728。保留双层节奏，局部尺寸按既有柱轴和拱脚插值。柱饰、上端立面和灯座未做多图测量。
- 五张纹理来源见 `sources.json`，授权、拍摄者与局部加工见 [CREDITS.txt](../../../web/europe/inside/southdoor/CREDITS.txt)。另外保留一张 [Darafsh 210](https://commons.wikimedia.org/wiki/File:Interior_of_the_Duomo_(210).jpg) 用于第三机位复核，不参与贴图或几何拟合。

## 误差范围

表中为对应点在各自标定图幅中的二维均方根偏差，包含镜头畸变项。Three.js 对照相机沿用视场和滚转，略去畸变。误差只涉及所列部位。

| 来源 | 标定图幅 | 位置与点数 | 均方根像素 |
|---|---|---|---:|
| Darafsh 213 | 640 × 966 | 四尖窗下缘与中段 34 点 | 1.89 |
| Darafsh 214 | 640 × 424 | 十二个底部场景 32 点 | 2.53 |
| Chabe01 37 | 500 × 667 | 中段窗格、跨间 34 点 | 0.71 |
| Chabe01 15 | 1008 × 1344 | 26 个玻璃点、7 个门框点、12 个进殿祭坛点 | 1.37、2.46、4.51 |
| 影片 33:42 | 1107 × 623 | 24 个格点、7 个门上标志 | 1.88、6.02 |
| Chabe01 7 与 15 | 3024 × 4032 斜拍 | 石像同名部位 24 个 | 4.60 |
| Darafsh 210 | 250 × 377 | 8 点求相机，另留 8 点验证 | 1.43、2.56 |

窗底高约 5.957 米，向外退入 1.108 米，宽 5.129 米的斜窗台降至 4.505 米，门头约 3.466 米。室内玻璃和室外旧窗同轴，外部多级模型仍采用旧框位。不要用 `aisles/check.mjs` 对通用窗格的检查宣称独立 V14 内外表面重合。后续若有室外实测，需同时校正外部窗、台阶与门。图像标定和建模误差均不能换算为全件实物尺寸精度。

## 复现

在仓库根目录执行。源目录按 `sources.json` 的 photo 键准备，另放 `milan/agnese/alt210.jpg`。不会自动联网。使用 Python 3.12、NumPy、SciPy、OpenCV 以及相邻 `scripts/europe/bart/` 下的相机模块。浏览器检查使用本地 Chrome、Playwright Core 和 esbuild，读取正式内景入口，在内存中打包，不开服务。

```sh
e=/tmp/ai-runs/home/europe
s=scripts/europe/southdoor
d=web/europe/inside/southdoor
p="$e/tools/bin/python"
"$p" -B "$s/survey.py"
"$p" -B "$s/bake.py" "$e" "$d"
"$p" -B "$s/bishop.py" "$e" "$d"
"$p" -B "$s/comparison.py"
"$p" -B "$s/verify.py" "$e"
node "$s/check.mjs"
node "$s/review.cjs"
node scripts/europe/aisles/check.mjs
```

`survey.json`、`bishop.json` 和 `registration.json` 保留相机和误差。`pairs.json` 供静态照片对照，`movie.json` 仅记录视频机位。`check.mjs` 验证几何、UV、材质、署名和对应点到表面的距离。`review.cjs` 从正式入口渲染 32 个日夜画面，检查视点可达性、半柱阻挡和非空画面。默认写入 `/tmp/ai-runs/home/europe/milan/southdoor/qa`，可由 `SOUTHDOOR_QA` 改写。
