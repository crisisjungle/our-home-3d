# 米兰大教堂北横厅东墙

程序入口为 [tecla/index.js](../../../web/europe/inside/tecla/index.js)，两处祭坛与窗不共用中心轴。室内朝东观察时，右方是南。坐标取米，平面映射为 `[116.8 - d, y, z0 + u]`，`d` 向中殿增加。

| 对象 | z0 | 可查证部分 | 仍需估计 |
| --- | ---: | --- | --- |
| Santa Tecla 与 V24 | −24 | 四根独立石柱、托像、狮群、六座上层立像、曲线断山花、铁栏。圣器室上方独立的三联菱格窗 | 正面以外的雕刻深度、顶层人物的脸和衣褶。圣嘉禄巨画挡住的窗下部沿用上部菱格 |
| Santa Prassede | −33.6 | 单个三角山花、五座上层立像、中部十字架和跪像、门栏 | 版画无颜色。柱纹借相邻开间，石面凹凸由轮廓及局部明暗推定 |
| V25 | −34.303 | 三联《圣若望·达玛森的生平》，上部三枚小圆窗，错层的六位医师肖像 | 玻璃透光率、修复前后的色差、被挡及过曝的画片。遮住的部分保留测色和条线，未补绘故事人物 |

## 尺寸依据与复核

- [Vallardi 1871 年图集](https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_(IA_gri_33125015575281).pdf) 的总平面和第 XXVI 图 H、I 给出开间、阶座和附壁柱剖面。图集文字第 18 页核对圣保禄和圣斯德望像。第 XXX 图采用 [Getty 扫描原页](https://archive.org/details/gri_33125015575281/page/n128/mode/1up)，横尺 4 米自横坐标 310 至 1324，换算每米 253.5 像素。扫描基线纵坐标 2611。
- [Veneranda Fabbrica《Nuovi Annali》2010](https://re.public.polimi.it/retrieve/e0c31c08-fbb1-4599-e053-1705fe0aef77/2011_annaliduomo_completo.pdf) 第 196 页图 3 核对圣德格拉上层，第 198 页记 1590 年 2 月 27 日圣普拉塞德祭坛的合同，第 199 页图 5 校对立面。第 200 页图 6a、6b 区分两座铁栏，第 205 页图 10 和 207 页图 11 核对托像与檐底。第 234 页注 41 及第 235 页图 3 核对黑色石柱头与柱脚敷色。《年鉴》仅作测量参考。
- [大教堂工场的圣德格拉条目](https://artsandculture.google.com/asset/altare-di-santa-tecla-carlo-beretta/8AFzN5csVr6Skw?hl=it) 给出 Carlo Beretta 的主浮雕年代 1754 至 1757 年及材质。[Luigi Bisi 的素描](https://www.lombardiabeniculturali.it/opere-arte/schede-complete/I0130-00300/) 用于核实祭坛与上窗的关系。
- [Corpus Vitrearum 意大利档案](https://corpusvitrearum.it/bivi/schede/Lombardia/Duomo/5_gio_damasceno.htm) 记录 V25 单片为 114 × 80 厘米。23 × 3.80 米是整窗的记录值。室内可见净区按照片估算为 20.98 × 3.04 米。HiMeTop 01 的 14 条横杆拟合纵向中位绝对偏差为 0.304 像素，尖顶外推 21.002 米。02 和 03 是不同镜头，均经独立透视校正。
- [V25 修复记录](https://artsandculture.google.com/story/vetrata-v25-veneranda-fabbrica-del-duomo-di-milano/LwURbNoS3wAWIQ?hl=it) 和[工场的分片图录](https://artsandculture.google.com/story/vita-di-san-giovanni-damasceno-veneranda-fabbrica-del-duomo-di-milano/ewWBglm9X_GhKA?hl=it) 用于辨别修复前后的变化。仅保留 21 块分片的 6 × 9 色样和候选接缝，详见 `measurements.json`。中列医生下的献书图以实际照片的位置为准。

## 可重复验证

在仓库根目录运行，需 Python、NumPy、SciPy、OpenCV、Node.js、Chrome 和项目本地的 three、esbuild、playwright-core。测试使用 NumPy 2.5.5、SciPy 1.18.1 和 OpenCV 5.1.0。外部资料保存在临时目录，下载后按 `sources.json` 或 `prassede.py` 内的校验值核对。已随源码提供所有运行期纹理、量测值、相册参数和深度数组，播放无需联网。

```sh
study=scripts/europe/tecla
work=/tmp/ai-runs/home/europe/milan/tecla
mkdir -p "$work"
python3 -B "$study/calibrate.py"
python3 -B "$study/compare.py"
python3 -B "$study/plates.py" "$work"
python3 -B "$study/prassede.py" "$work"
python3 -B "$study/glass.py" "$work"
python3 -B "$study/pairs.py"
node "$study/check.mjs"
TECLA_QA="$work/live" node "$study/review.cjs"
```

`leadwork.py` 仅在持有图录分片 `temp-{编号}.jpg` 时重算测色。无需将其放入项目。图源与许可见 [CREDITS.txt](../../../web/europe/inside/tecla/CREDITS.txt)。

`calibrate.py` 将 3388、3389 和工场正面图按各自镜头参数共同配准，使用 34、36、31 个点。相册按实际客户端的普通透视另行拟合，四张照片的画幅、镜头和同图偏差见 `pairs.json`。误差仅表示选中标志点在照片中的投影距离，不能推断整座祭坛的三维测绘精度。第 XXX 图与《年鉴》图 5 的 44 个对应点在 1042 × 1458 画幅中，水平及垂直均方根偏差约为 4.91 与 11.16 像素。`Annali5` 为调试专用的立面剖切，穿过封闭礼拜堂，不向游客开放。其余相册和预览站位均经 `interior().canWalk` 核验。
