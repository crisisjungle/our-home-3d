# 圣维特主教座堂西端、北横厅与第三庭院

## 复核口径

建筑外侧使用布拉格 IPR 的城市坐标和建筑号。内堂坐标原点在西门内侧，朝唱诗席为 +X，南为 +Z。屋顶使用另一组局部轴，原点位于城市平面 (-832.24, -467.56)，沿中脊的向量正比于 (20.4, -7.68)，Y 保持城市高程。第三庭院和喷泉参考地砖方向。请勿在这三组坐标之间直接复制位置。

下表记录选取的控制点在原机位上的二维重投影均方根误差。点位和原始读数在同目录各 `*_match.py`，缩放后像素以表中画幅为准。多个视角共同估计了尺寸和相机。照片中的遮挡、移轴和照片校正会影响结果。误差仅针对这些控制点，不代表每处表面、雕塑或地砖都达到同样误差，更不能换算成整栋楼的施工精度。

| 取景 | 画幅 | 控制点 | 均方根误差 px | 主要检查内容 |
|---|---:|---:|---:|---|
| G0 | 960 × 798 | 20 | 3.21 | 新琴安装前的玫瑰窗、三道门、楼廊和柱列 |
| O7 | 600 × 778 | 20 | 2.22 | 新琴外缘、琴管坡线、窗和楼栏 |
| N7 | 600 × 801 | 30 | 2.88 | 北横厅远景、窗沿、琴箱和柱列 |
| N10 | 600 × 450 | 24 | 2.78 | 金饰、上下层琴箱和石栏 |
| N12 | 600 × 450 | 15 | 4.71 | 近处拱廊和悬挑琴台 |
| W14 左眼 | 918 × 1298 | 16 | 5.86 | 西双塔、中脊、塔基 |
| V19 | 960 × 640 | 15 | 3.18 | 东部屋面、南横厅风向标、远端十字 |
| V60 | 960 × 638 | 39 | 0.92 | 庭院深色分隔带与排水口 |
| Y31 | 960 × 713 | 27 | 5.67 | 池沿、石座、方尖碑、环栏 |
| Y4 | 487 × 740 | 13 | 4.06 | 石座截面、接缝和环栏 |
| SJ11 | 656 × 369 | 11 | 4.13 | 执矛手、旗、方尖碑、石座上沿 |
| SJ18 | 656 × 369 | 15 | 5.75 | 马蹄、尾、肘、喷口、石座上沿 |

[Vitus 外景相机](vitusExterior.json)、[喷泉照片相机](vitusFountain.json)、[喷泉影片时刻](vitusFountainFilm.json)使用世界坐标。相机 `shift` 取 `1 - 2 * cy / height`，在 Three.js 中使用 `camera.setViewOffset(w,h,0,shift*h/2,w,h)`。W14 原片是左右并排的立体对，只取左上角起的 1836 × 2596。不可将两眼挤进单一透视。

## 西侧和北横厅

- [布拉格考古研究所《Castrum Pragense 10》图 124](https://www.arup.cas.cz/wp-content/uploads/2020/05/CP_10_2009.pdf#page=79)与 Hilbert 的主教座堂平面确定柱序和北翼短边。IPR 西墙深度与 G0 透视共同约束玫瑰窗，室内中心位于 (0.05, 23.84, 0)，外缘半径约 5.2 m。玻璃、下侧小窗和窗角取自 G1。门廊有拱腹、廊缘、扶壁和石肋，空隙保留真实视差。
- [主教座堂第三篇管风琴史](https://www.katedralasvatehovita.cz/aktuality/varhany-prazske-katedraly-iii-dil/)与[第四篇](https://www.katedralasvatehovita.cz/aktuality/varhany-prazske-katedraly-iv-dil/)区分北翼的旧巴洛克琴面与 Josef Mölzer 的下层琴。1926 年移到北横厅的 Bonifác Wohlmut 楼廊和 1931 年完成的琴组保留在两种年代。石廊正面在 Z = -14.43 m，步行边界留到 -13.81 m。上、下琴箱、弧形金饰栏台、格窗、三道木门和西侧悬灯按不同深度安放。史料中上层的整体高度超过 30 m，图像中可辨琴面顶部拟合在约 28.8 m，未能确认不可见结构的最高点。
- [第五篇管风琴史](https://www.katedralasvatehovita.cz/aktuality/varhany-prazske-katedraly-v-dil/)、[新琴项目](https://www.svatovitskevarhany.com/en/the-new-instrument)和[Škoda 设计资料](https://www.skoda-storyboard.com/en/press-releases/skoda-auto-substantial-support-for-the-new-organ-in-st-vitus-cathedral-at-prague-castle/)对应西端 Peter Olah 与 Grenzing 的乐器。西端新增的 49 根是 O0、O2 可见的正面管口。逐根建管脚、管唇、筒身与管间玻璃。琴箱内部及其余声部没有建模。
- 默认同时显示西端新琴和北翼历史琴组。比对 2022 年西端 G3_6 原片时调用 `room.setLegacyWest(true)`，离开对照后调用 `room.setLegacyWest(false)`。切换仅隐藏整套 `gren*` 物件，保留西廊与北横厅。间接光按新琴在场时计算，旧照下仍有局部残留阴影。
- N14 约束北翼 66 × 34 格地砖，砖距约 0.219 m。14 个深色嵌块投影误差约 2.91 px。同一个机位对 13 个门廊参照点仍有约 23.72 px 的误差，铺面远端和遮挡区沿用同一区域的纹样。没有把该图案铺到其他礼拜堂。
- 交叉部四根半柱旁使用 C9–C12 的八尊人物与支座，另保留 N7 侧像、N10 盾饰、C15 角龛与白色浮雕、D1 纹章。N7 的 10 个足部和光环中心点约 3.08 px，N10 的 8 个约 2.36 px。东南一对在 N7 被遮挡。这些是按正面分层的浮雕，隐蔽侧面仍有限。侧礼拜堂和尚无可靠测量的深处沿用原有模型。

## 城堡屋顶和庭院

[城堡管理局第三庭院手册第 21 页](https://www.hrad.cz/file/edee/cs/prezident-cr/sprava-prazskeho-hradu/manual-pro-kultivovany-hrad.pdf#page=21)交代宫墙、主教座堂、老教务长府和 Plečnik 在 1920 至 1930 年代所作的铺面、方尖碑与雕像基座。[城堡考古说明](https://www.hrad.cz/cs/prazsky-hrad-pro-navstevniky/ostatni/archeologicky-vyzkum-10288)说明主教座堂与老教务长府之间的遗迹和盖板。[大南塔资料](https://www.hrad.cz/en/prague-castle-for-visitors/objects-for-visitors/velka-jizni-vez-katedraly-sv.-vita-10456)用于核对屋顶俯视方位。

1. `slate.js` 只读 IPR 70215 的主教座堂三角面。展开坡面后，西部沿脊方向和顺坡方向的纹样周期约 2.36 × 4.14 m，唱诗席上方约 1.73 × 3.0 m。照片复测在每米 82 px 时约为 190 × 342 px 和 141 × 247 px。W14、V19 只增强原来石板的接缝和高频起伏，保留调查资料里的大菱形、颜色和既有缺口。斜坡朝背光一侧的细节沿同坡型取样，光照和石片未逐块核实。
2. `openwork.js` 按 W14、V45、V46 和 W26 的可见层数及肋间距建西双塔透空石肋、中脊铁饰和十字，`cockerel.js` 按 V19 做南横厅脊上的铜鸡和座杆。只剔除原先填满塔尖或压住脊饰的显示面，保留原始高程、要素编号及桥上雕像切换。没有将北侧相关的文字记载当作南侧照片的实测。部分远端和被挡的脊饰间距沿最近可辨段延伸。
3. `courtyard.js` 以 IPR 5 cm 正射影像和 V60 交叉量读。世界坐标 (-784.80853151, -415.60783955) 为中央排水口，铺装轴相对世界 X 转 0.739 弧度。每 3.5 m 一个含深色分隔带的 3 × 3 浅色石格。三处圆形排水口相隔 14 m，仅放在这三处。保留 V60 可读的 62 组完整石格，行人和楼体遮挡区从邻近石格取样。按庭院边界和实际地形三角形裁切，保留金门旁方向不同的一小片。V60 多数控制点共面，相机高度还受塔廊位置约束。
4. 屋面、石材、外景照片由 `vitus_exterior_art.py` 处理。原图链接、署名、许可和摘要见 [exterior 媒体清单](vitus_exterior_media.json)。运行时只对该处加载独立图集，销毁时仅释放该处持有的贴图。

## 圣乔治喷泉

[城堡卫队](https://hrad.mo.gov.cz/en/node/347)记载原像在 1373 年由克卢日的 Martin 和 George 铸造，1928 年起置于 Plečnik 设计的喷泉上，今室外所见为复制品。参照[布拉格公共艺术目录](https://umenipromesto.eu/katalog/detail/1893/72?v=list)和[喷泉资料页](https://prazskekasny.cz/kasna/fontana-se-sochou-sv-jiri)核对石材、方池和四根环栏支座。不同来源关于换用复制品的年份表述有差异。

[Pavel Dvořák 的 22 秒实拍](https://www.youtube.com/watch?v=vaXyIuUi2E8)中，开头可核对主教座堂侧墙，第 5–7 秒可见方池、偏心石座与落水点。[第 11 秒](https://www.youtube.com/watch?v=vaXyIuUi2E8&t=11s)可核方尖碑、旗杆、右手与石座上沿。[第 18 秒](https://www.youtube.com/watch?v=vaXyIuUi2E8&t=18s)可核战马侧影、蹄、喷口和骑士。文件 `vitus_fountain_match.py` 的 `FILM` 表中保留两组时刻和画面读数。原播放器内容 656 × 369，读数减去左侧 7 px 边距后投影。仓库只记录原链接、机位和测量值。

局部零点取第三庭院格网上的 (-14, 0)，Y 取该点地面。环栏中心相对它偏移 (0.028, 0.105) m，栏半径约 2.52 m，四个立柱支撑的扶手高约 0.92 m。方池约 2.98 m 见方。上部石座相对池中心沿格网横轴靠后约 0.96 m，顶高约 2.86 m。通行判断包括扶手宽度和 24 cm 余量。

骑士、马和龙由七个视角共同拟合 28 个点。Y31、Y4、Y6、Y19、Y7、Y26、Y9 的投影残差中位数依次约 4.41、3.67、4.30、6.11、4.85、7.20、14.64 px。Y9 沿长轴，遮挡较多，尾端偏差最大约 44 px。Y6 和 Y26 分别提供正反面铜质纹理。骑士发卷、马鬃、龙鳞、旗角和岩石背侧只能估计局部轮廓。水弧按影片中的出水和落水位置构造，波纹、流速与水面相位是模拟。Y31 拍摄时未出水，常态漫游按影片中的运行状态展示。

## 第三庭院的老教务长府

[布拉格总主教座堂教士会的建筑史](https://kpmk.eu/kpmkeu/index.php/historie/ostatni/164-dejiny-stareho-proboststvi)记录了西南角 Jan Jiří Bendl 1662 年的圣瓦茨拉夫砂岩像、17 世纪的双扇木门，以及门楣上 Jan František Rasch z Aschenfeldu 的徽章和拉丁文。建筑的历次改造相隔很久。这里按现代照片中可见的状态处理，保留东立面露出的旧砌体和西面两组封窗。

- 市政图幅 7-1，建筑 71271。保留原始 16 片主屋面、楼高和查询编号。局部替代面只通过显示索引隐藏。未替代的后墙和相邻的考古遗址保护罩 71185 保留原模型。红瓦来自 IPR 2023 三维城模对局部 5 cm 格网的重新投影，东坡另由南塔俯拍 M72 交叉定位并补瓦缝。四个烟囱的高度取自市政高程格网，12 个突出或低矮的屋面天窗按各自位置取材。窗盖下方和背光侧只可估计。
- 西面 M11，七轴。南面 M0，五轴。M0 中被方尖碑挡住的第四轴由 Q52 的 12 个同名窗角和窗台校准，Q52 像素残差 RMS 1.71 px。转角用 M0 定位，M66 补人物和帷幔浮雕。M16 保留双扇门，M19 对齐门楣和铭文。Y31 及 Q52 用来识别东南角扶墙的两种石面与六列筒瓦。东面从 M72 反投影后用 IPR 立面约束窗高和开间，斜视遮蔽部分沿邻近灰泥取样。西南像不能据此还原背部，立面承托深度、灯光及瓦片重叠量有估算。
- 西墙局部横轴自 (-833.85, -444.75) 指向 (-824.4, -422.25)。IPR 平滑坡面拟合得圆心横向 11.8559 m、内退 3.3697 m、外半径 6.8315 m、高差 1.4808 m，拟合 RMS 0.0237 m。按 M56 数出 12 级后，将踏步底标高贴合城模街面到 72.748 m，逐级上升 0.1234 m，进深约 0.2865 m。M56 的前缘测点单独记录在脚本中，可见石缝按每一级单独展开。右侧画外部分借用同一级左侧石纹。拱栏在实拍中只有左侧一段。门和墙体拦截行走。
- [相机数据](vitusProvost.json)以原相机画面计量。M11 的 11 点 RMS 10.91 px（宽 1200），M0 的 17 点 RMS 14.08 px（宽 1200），M72 的 13 点 RMS 4.52 px（宽 1920）。M72 的看图相机沿视线向前移 2.58 m，绕开旧塔廊模型的遮挡。瓦片校准仍用未移动相机。M56 的 18 个定位点和 12 个前缘纵坐标合计 RMS 12.76 px（宽 1920），其中 12 个阶沿纵坐标 RMS 2.44 px。上述值反映控制点偏差，不能据此推定整栋建筑的绝对精度。

[九张实拍及授权记录](vitus_provost_media.json)和对应图片的署名由 `vitus_provost_art.py` 维护。站点局部的高程测量须复用 `sources.py` 的临时目录、`nodes.json` 与 `cache.sqlite`，若缺近景节点，首次在 `vitus_provost_ipr.py` 之后加 `--fetch`。

## 旧皇宫连廊和圣乔治大殿

[布拉格城堡管理局](https://www.hrad.cz/en/prague-castle-for-visitors/objects-for-visitors/st.-georges-basilica-and-convent-10333)、[布拉格市旅游局](https://prague.eu/cs/objevujte/prazsky-hrad-bazilika-sv-jiri/)和[布拉格市虚拟导览](https://virtualni.praha.eu/veze/bazilika-sv-jiri-na-prazskem-hrade)用于区分圣乔治大殿的罗曼式部分、17 世纪西面巴洛克立面、相邻修道院和圣若望·内波穆克小堂。两座石塔各约 41 米，南塔 Adam 较粗，北塔 Eva 较细。教堂创立年代、罗曼式石工和西立面来自不同时期。外观取实拍可见的状态。

- [十二张原图与许可](vitus_castle_media.json)，[C0、C13、W3 控制点](vitus_castle_match.py)，[相机输出](vitusCastle.json)，[东端 E18 相机和街上步行视点](vitusApse.json)。照片署名、局部投影及用途对应运行目录 `castle/CREDITS.txt`。模型里的高程与原始 IPR 数据共用世界基准。影像中缺失的上部墙背、重叠屋瓦、人物背面、檐口深度和低处暗窗不能从单张照片确认。
- 70918 的连廊保留 IPR 屋面和建筑查询。在原来合并为墙的两处拱洞恢复通行。拱顶下走路取街面高度，飞行避让仍取连廊的屋面。C0 原片使用 Olympus SP-510UZ 10.9 mm。机身的[焦段及等效范围](https://www.olympus.co.jp/jp/news/2006b/nr060823sp510uzspj.html)和 70087 东端两个窗格共同约束拍摄距离，防止把远处门户误投到近墙。C0 宽 1920，22 点 RMS 3.51 px。C13 宽 1920，58 点 RMS 4.78 px。C13 西侧的宫墙、转角、阳台石柱和锻铁栏杆按实拍与 IPR 交叉定位，画外及遮挡部分沿同一面墙的灰泥、石带和相邻窗轴补齐。
- 70151 西端 W3 宽 1920，33 点 RMS 6.07 px。西山墙按实拍的浮雕、门户、灯具和两座人物像轮廓分层，另有木门及石基近照。69398 修道院入口单列，连到 W3 中的红瓦斜坡。教堂北坡七扇天窗各自定位，两座石塔分别取市政底边和塔尖。在 IPR 的 101.8 和 103 m 水平截面识别八边形锥顶。钟楼每面两排三联拱开口，角部各有一座小石锥。铁十字顶部分别为世界坐标 (−633.007, 111.478, −538.030) 和 (−625.550, 111.505, −519.986)。塔尖及小堂小塔楼另设飞行净高，叠加在原屋顶上，不降低市政碰撞高度。
- 东端后殿由 [IPR 三维城模](https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e)的五个高度截面约束。80 m 层半径 4.403 m，圆心 (−620.674, −532.219)，拟合绝对误差中位数 30 mm、95 分位 96 mm。71.8 m 层半径 4.442 m。E18 直接看到两扇弧窗，第三扇取曲墙展开影像。檐下小拱、扶壁、门旁护墙、前三段小堂外墙、靠街回墙和四个地块的分界见 `basilica_apse.js` 与 `basilica_court.js`。光照和遮挡影响墙上可辨石缝，局部沿相邻清晰的同种砖石铺展。E18 的 21 点 RMS 10.95 px，另以 Jiřská 街边挡土墙顶的两处纵坐标约束机位。照片右侧的局部树冠在 IPR 投影上未辨明，未复造。照片靠近对面墙，步行位置移至至少 1.2 m 净距处。
- 离线验证对连廊两洞取 4 条路径各 97 个脚点及 4 条平视射线，检查两头可走、能看到对街、上空仍为 70918。小堂 5 级台阶各验 3 处。后殿锥屋面 21 条向下射线与净高相差不超过 47 mm。沿 Jiřská 的挡墙两侧验 25 处，内侧 23 处可站高台，踩点与可见地面差小于 0.003 mm。此处表示行走计算与渲染网格的一致性，不能用作实地测量精度。

## 南塔、金门与西侧门廊

[布拉格城堡管理局](https://www.hrad.cz/en/prague-castle-for-visitors/objects-for-visitors/st.-vitus-cathedral-10330)将第二庭院通道对面的三座青铜门与面向第三庭院的金门分开记载。[西门门楣的题材](https://www.guide-prague.org/cs/chram-svateho-vita)从面对立面时的左至右依次为圣阿达尔伯特、主教座堂建造史、圣瓦茨拉夫。[布拉格市旅游局](https://prague.eu/en/objevujte/prague-castle-cathedral-of-st-vitus-st-wenceslas-and-st-adalbert-katedrala-sv-vita-vaclava-a-vojtecha/)说明金门 1955 年的铜格栅带有 Jaroslav Horejc 的历法和星座浮雕。[城堡考古研究资料](https://www.hrad.cz/en/prague-castle-for-visitors/other/archaeological-research-10341)说明可以从格栅观察遗迹。金门、考古遗迹上方的格栅和西侧铜门分别建模。

| 机位 | 画幅 | 点数 | RMS px | 核对对象 |
|---|---:|---:|---:|---|
| Q83 | 960 × 640 | 23 | 5.82 | 由宫墙附近看大教堂南侧和第三庭院 |
| U6 | 2100 × 1575 | 26 | 8.77 | 大钟塔、金门和墙面窗轴 |
| D80 | 1920 × 2698 | 33 | 10.91 | 西面全高、两塔的基脚、三处门洞 |
| D55 | 1920 × 1280 | 23 | 9.40 | 玫瑰窗、钟室、尖山墙及檐廊 |
| D162 | 1920 × 1278 | 17 | 9.37 | 西门斜向夜景与塔身明暗关系 |
| W2 | 960 × 1440 | 127 | 1.61 | 中门左扇的照片对应点 |

[原图与许可](vitus_square_media.json)同时记录了对照相片与取材相片。[广场](vitusSquare.json)、[西立面](vitusPortal.json)、[铜门近照](vitusBronze.json)分列摄影机与步行位置。D55 在第二庭院通道旁，镜头求解另受已有墙线约束。W2 的拍摄高度低于游览者视高，重放照片用原高度。U6 的机位读数按 2100 像素宽计，取石面时用同一原片的 5100 像素版本。

- `cathedral_cut.js` 在可见面裁掉 IPR 70215 南塔基部的施工覆盖、金门前实墙和西门粗体，保留原始建筑号、查询与屋面。`south_tower.js` 和 `golden_gate.js` 复原基部盲龛、门楣、窗内凹、阶台和三道拱口。U20 中的围栏纹饰只取看得清的部分，人物遮住处留暗，不按完整星座套数添加。71185 的五段考古格栅依据地块两端与 Y9、Q52 定位，未复造地面以下的遗迹。庭院石板网格向西延到门阶下方，按原有 V60 石材与分隔带复用。逆光、磨损和摩擦痕迹仍随拍摄时刻有差异。
- `slate.js` 在市政模型的实际三角面上注册 D55，天空与塔边重叠处退回原图层。`west_portals.js` 依据 D80、J0、J2、W0 与 U31 建三道门的纵深、束柱、尖拱和扶壁，相片中被车和人挡住的小段以相邻清晰石材衔接。四座扶壁的外角依据 76.4、80.6、84.1 和 87.5 m 四层截面修正。`west_buttress.js` 以 J2 和 D55 的檐廊、尖拱小龛和两处滴水兽为准。滴水兽只有从两翼可见的轮廓和主要凸起，尖端形状、装饰背面和北侧回墙的磨损无法据此定案。夜间按 D162 限定中轴和玫瑰窗照明范围，未复原现场灯具的光度数据。侧门取 D80 闭门状态，通行照片只用上部。中门保留既有四级台阶，侧门各三级，门前碰撞与可见的门柱、闭门和格栅分别检查。
- W2 的文件分类与可辨图案不符。门楣下方的浮雕、两列饰钉、竖框、右侧中柱和 U31 的正中双扇门左半部对应。先在 U31 和 W2 上用 SIFT 配对，平面拟合剔除离群点后以 127 对求机位。上表最后一行只计这一次标定。`bronze.js` 用 U31 标定分格、横楞与饰钉的起伏，人物和文字仍是照片纹理。W2 用于比对色调和角度，未将其作为门扇贴图。渲染后重新取 W2 与成图上同一裁区，双向互选且不再估计任何变换。219 对中 193 对偏差在 4 px 以内，中位数 1.91 px，90 分位 4.25 px。重复图案会有误配。两次检查均涉及 W2，不能当作独立于相机标定的第三张相片。
- 离线测试从三列向下发射射线，对南塔和金门共 27 处、西门共 30 处踏面检查可站性与阻挡，脚底与可见网格高度偏差小于 0.004 mm。对照相机对应的六处地面落脚点均检查周围十六个方向的通路。上述精度只指代码内高度的一致性。

## 第三庭院的新皇宫

[第三庭院原片、署名和摘要](vitus_square_media.json)、[塔廊与地面相机](vitusPalace.json)、[控制点与拟合](vitus_royal_match.py)、[IPR 坡面与西墙截面](vitus_royal_ipr.py)、[纹理生成](vitus_royal_art.py)。摄影轴与 IPR 共用世界高程，七段墙面的局部 +u 沿檐口，+d 向庭院。以下误差仅表示各照片控制点的重投影残差。

| 视图 | 图像宽高 | 控制点 | RMS | 主要核验位置 |
| --- | --- | --- | --- | --- |
| Q67 · Tilman2007 | 1920 × 1282 | 30 | 5.10 px | 方尖碑四面体、七轴窗、南墙折角和两扇木门 |
| Q105 · juja1811 | 1920 × 1440 | 34 | 4.77 px | 总统阳台上沿和主楼屋脊、烟囱、转角 |
| Q37 · Poudou99 | 1920 × 1275 | 33 | 8.15 px | 塔廊斜视红瓦与板岩交界、总统阳台、窗轴 |
| Q114 · Warren LeMay | 1920 × 1440 | 85 | 5.87 px | 西墙、转角六轴窗、雨水管和烟囱 |

- Q37 保留原拟合相机 `registration`，33 点 RMS 6.06 px。对照相机避开塔廊的实心栏板，主界面自由飞行起点还要避开屋顶净空。Q67、Q114 的 `walk` 采用相邻可走地点，正射图确定平面位置，另以步行地形校高。
- [布拉格市政三维模型](https://www.arcgis.com/home/item.html?id=92d2d376599c4fd2b6600ed46db7402e)保留地块 70087、屋顶碰撞及查询编号。80 片斜面依九个屋坡区域分组，沿坡长展开纹理。Q37 低屋顶 1.388 × 3.38 m 水平投影可数 7 × 13 个红瓦单元，坡面长度约 4.212 m。板岩斜缝采 Y19。早期照片有粉色抹灰、偏褐的主坡和不同数量的仪仗旗。模型依 Q67、C13、Y19 与市政航片取较近的浅黄抹灰、深灰主坡和陶瓦副坡。没有按相机切换涂装。
- 主翼 12 座烟囱保留 139 片侧墙及 47 片顶面，帽檐和根部金属包边分别随顶面和坡面折线，K6 的 16.82 m、25.42 m 两座有内凹转角。K2 上一座白色细烟囱在航片中可定位，顶高依 Q114 像素 (563, 492) 估计。西翼 21 块通风盖从 IPR 高程和俯视亮斑量读，低天窗和椭圆孔分别参考 Y25、Y19。阳台面采 Q37 中栏杆内两道拼缝。背坡遮挡区的瓦缝、天窗侧面、石像背面、灯架尺寸与临时家具均有估计。
- 西翼按 Q114 的前 51.58 m 和转角 21.87 m 分面取样。窗框、雨水管、铁栅、弧形窗楣和门楣具备深度，行人和伞挡住的下槛取自同段可见窗口。西墙余段的高窗、盲窗和灰泥借用相邻表面，Q83 只能约束外轮廓。两处暗门位置按 IPR 74.55 m、75.56 m 两个截面量读，距本段原点 56.01 m 和 61.932 m，净宽约 3.78 m 和 2.95 m。暂缺门内、另一侧和连接路径的可靠照片，保留市政模型原有通行属性。
- `vitus_exterior_capture.cjs` 以实际显示网格复测 70087 的屋面与地块归属，并沿七段宫墙每 28 cm 复查墙脚石板。758 条射线均命中，交点对地形最大误差约 0.00005 m。这只表示两个模型表面贴合，实景精度仍取决于原始高程与摄影覆盖。Q67、Q114 的 16 个方向步行检查分别至少通过 2.6 m 和 4 m。

## 重建和测试

命令在仓外临时目录执行。首次取原图时在各 `*_art.py` 以及 `vitus_exterior_match.py` 后加 `--fetch`。脚本会逐张核对摘要，已有原图无需联网。Python 需 NumPy、SciPy 和 OpenCV。浏览器验证依赖项目已有 esbuild、playwright-core 和 Chrome。使用有读写权限的项目根绝对路径设置环境变量 `ROOT`。

```sh
SCRIPTS="$ROOT/scripts/europe/prague"
cd /tmp/ai-runs/home/europe/prague
export PYTHONDONTWRITEBYTECODE=1
mkdir -p vri
python3 "$SCRIPTS/vitus_west_art.py"
python3 "$SCRIPTS/vitus_north_art.py"
python3 "$SCRIPTS/vitus_piers_art.py"
python3 "$SCRIPTS/vitus_west_match.py"
python3 "$SCRIPTS/vitus_north_match.py"
python3 "$SCRIPTS/vitus_north_floor.py"
python3 "$SCRIPTS/vitus_piers_match.py"
node "$SCRIPTS/lighting-vitus.cjs" 96
node "$SCRIPTS/verify-vitus.cjs"
node "$SCRIPTS/vitus_west_capture.cjs"
python3 "$SCRIPTS/vitus_match.py"
python3 "$SCRIPTS/vitus_exterior_match.py"
python3 "$SCRIPTS/vitus_fountain_match.py"
python3 "$SCRIPTS/vitus_exterior_art.py"
python3 "$SCRIPTS/vitus_provost_ipr.py"
python3 "$SCRIPTS/vitus_provost_match.py"
python3 "$SCRIPTS/vitus_provost_art.py"
python3 "$SCRIPTS/vitus_castle_ipr.py"
python3 "$SCRIPTS/vitus_castle_match.py"
python3 "$SCRIPTS/vitus_apse.py"
python3 "$SCRIPTS/vitus_castle_art.py"
python3 "$SCRIPTS/vitus_square_art.py"
python3 "$SCRIPTS/vitus_square.py"
python3 "$SCRIPTS/vitus_portal_art.py"
python3 "$SCRIPTS/vitus_portal.py"
python3 "$SCRIPTS/vitus_bronze.py"
python3 "$SCRIPTS/vitus_royal_ipr.py"
python3 "$SCRIPTS/vitus_royal_match.py"
python3 "$SCRIPTS/vitus_royal_art.py"
node "$SCRIPTS/vitus_exterior_capture.cjs"
python3 "$SCRIPTS/vitus_bronze.py" --check vri/exterior/w2.jpg
```

内堂改动网格后重新烘焙 96 条射线的间接光。外景改动不影响内堂烘焙。内堂固定检查 28 个画面和 25 cm 网格步行连通，另有西端、北横厅和交叉部 19 个检查画面。外景程序只加载当地相关的 IPR 图层，检查坐标有限、切换原城和桥上雕像后的可见面数量、站点编号与高度、喷泉碰撞、老教务长府 36 处踏面射线及门墙内外阻挡、水面跨帧变化、同时间可复现与贴图释放。它不含全城行人、完整的昼夜灯组和主界面的导览逻辑。图片仅供本地比对。

内堂新增原片及许可见 [west](vitus_west_media.json)、[north](vitus_north_media.json)、[piers](vitus_piers_media.json)。实际应用的每张纹理在对应运行时目录的 `CREDITS.txt` 逐张登记。复用单张原片的局部不等于新增独立来源。
