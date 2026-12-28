# 米兰主教座堂南横厅西侧 · V10

从中殿转入南横厅，面向南墙，右边是西。这里的庇护四世祭坛在 V10 圣雅各伯四联窗下，V09 的梅代吉诺墓在转角后的西墙。脚下以祭坛轴线和南墙交点为原点，在场景里对应 (83.20, 0, 38.40)。照片上朝右为局部 x 正向，离墙向前为 d 正向。前端转换见 [stone.js](../../../web/europe/inside/medici/stone.js) 的 P。

## 掌握的资料

- [Vallardi 1871 年图册](https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_%28IA_gri_33125015575281%29.pdf) 第 58 页总平面，2017 × 3000 像素。以 (1170, 690) 为左上角的截区中，祭坛四柱中线在 x 约 661、668、683、690，墙线 y 约 188，柱线 y 约 193.5。柱网相邻的 155.5 像素对应约 9.60 米。只用作尺度、方位与进深的初值。
- [Mauro Pavesi，2010 年《年鉴》](https://re.public.polimi.it/retrieve/e0c31c08-fbb1-4599-e053-1705fe0aef77/2011_annaliduomo_completo.pdf#page=14)第 13–22 页。第 14 页正面照无铁栅，可检查三道折角台阶和六个托座。第 18 页牛津手稿和第 19 页侧照显示安装后的外缘石条与图样有出入。图中的 scudi 是金额。Pavesi 讨论了 Pirro Ligorio 和 Giovanni Marchesi da Saltrio 各自的角色，不把设计和制作混为一谈。复原采用 2007 年以后照片中的三座空龛。年鉴照片只作为定位点来源，不含在贴图中。
- [Corpus Vitrearum Italia，Milano Duomo 26，s XI](https://corpusvitrearum.it/bivi/schede/Lombardia/Duomo/26giacomo_mag.htm)，Marina Fassera，2000 年 2 月。委托人庇护四世，Corrado Mochis da Colonia 制作，1562–1567 年。窗高 22.54 米、宽 3.93 米，矩形窗片 1.22 × 0.75 米。底排两端是主教，内侧是圣母和基督。中段内侧有两面六球盾徽，最上一组为约西亚受洗和殉道。四联窗左右和内外两对的花格高度不同。窗底标高和山花深度仍靠照片估测。
- [实拍清单与许可](../../../web/europe/inside/medici/CREDITS.txt)和 [本地文件的尺寸与校验码](sources.json)。铭牌最左缘未拍全。圣母像底部仍有山花遮挡，只在左侧第一格采用 Zairon 的未遮挡照片。金十字架在 2016、2018 和 2025 年照片中可见，较早的 2007、2013 年图没有拍到横梁，陈设以较晚照片为准。

## 标定与重建

玻璃平面比墙面后退约 1.15 米，窗底约 6.02 米，窗台内沿约 4.36 米。圣雅各伯窗的中心 X 约 82.52 米，在访客视野里偏向右边。内侧两根小柱与顶端未封闭的山花允许看到窗底。祭桌高约 1.46 米，铁栅离墙约 3.48 米、高约 0.95 米。台阶最上层高度约 0.48 米。地面白底红线菱形中心 X 约 83.27，Z 约 33.63。地砖局部节距约 1.80 × 1.75 米。菱形直接分片嵌入既有反光地面，其余花纹沿用中殿纹理。

- [glass.py](glass.py) 用实拍 70 的 118 个格角和已知尺寸估计焦距、姿态、行高和轻微径向畸变。其余三幅近景用 SIFT 特征对回同一平面。
- [assembly.py](assembly.py) 用四柱、檐口、三座空龛、台阶、地面、十字架、墙牌和窗角的共同标记求相机和几何。共用投影函数来自相邻的 southdoor 和 bart 模块。输出 [survey.json](survey.json) 与前端的 sizes.json。校正镜头后的误差仅作拟合评价。
- [comparison.py](comparison.py) 将原片镜头换成前端透视相机并保存视场、光轴偏移和画面旋转。[pairs.json](pairs.json) 中 9 组保留实拍原取景，独立的 [views.json](views.json) 前 8 项是正常漫游机位。侧景因避开柱脚向东移动约 28 厘米，单独重算。徽牌近景以 28 处标记再校正上层柱身、檐口与徽板位置。
- [patches.py](patches.py) 和 [layers.py](layers.py) 保存实物彩窗与逐块石材。三维体量上只有面向照片的一侧使用摄影纹理，背面和侧面可见不足的区域用石材近似。底行第一格主教单独分片，避免与整窗叠面。实拍光照、快门和建筑内的灯光有差异，正常漫游仍保留两侧墙的明暗纹理。
- [metal.py](metal.py) 按 2018 年正面照取镂空轮廓，结合 2025 年斜视估计枝条、人物和托座的前后关系。人物深度是近似值。正面色彩来自 1920 像素版，侧边和背面用素金。12 个侧照标记带镜头模型的重投影均方根误差约 7.57 像素，最大 15.24 像素，原幅 500 × 750。部分点也参与相机定位，不能视为独立实测精度。详情见 [crucifix.csv](crucifix.csv)。

| 漫游编号 | 对照图 | 像素宽 | 点数 | 浏览器透视重投影均方根偏差，像素 |
| --- | --- | ---: | ---: | ---: |
| 190 | pioBay | 500 | 96 | 4.41 |
| 191 | pioNiches | 500 | 58 | 5.67 |
| 192 | pioFrontal | 500 | 58 | 3.67 |
| 193 | pioArms | 960 | 28 | 9.99 |
| 194 | pioCross | 500 | 36 | 5.73 |
| 194 | pioCrossSide | 500 | 19 | 7.29 |
| 195 | pioGiacomo | 1920 | 118 | 2.70 |
| 196 | pioShields | 1920 | 436 | 1.79 |
| 197 | pioMartyrdom | 1920 | 366 | 1.55 |

前六张主要检查造型和方位。第 195 张的 118 个点是已标定的玻璃格角。最后两张检查照片之间的对应点。上述偏差不等同于实物的毫米误差，不能用来证明整座祭坛或彩窗已达一比一精度。

## 复核入口

在项目根目录执行。生成阶段需要 Python、NumPy、SciPy、OpenCV 和清单内对应校验码的本地照片。几何与浏览器检查可直接使用既有前端资源。

```sh
root=/tmp/ai-runs/home/europe
for stage in calibrate patches layers metal comparison
do
  "$root/tools/bin/python" -B "scripts/europe/medici/$stage.py" "$root" || exit 1
done
node scripts/europe/medici/check.mjs
node scripts/europe/medici/review.cjs
node scripts/europe/nord/check.mjs
node scripts/europe/nord/review.cjs sienaLight
```

几何检查只计 V10 单元，共 149382 个三角形，零退化面，独立贴图坐标在有效区间。检查了镂空侧边闭合、地面法线和覆盖面积、站位碰撞、署名与标定数据。浏览器以项目的正式室内入口加载，检查 16 个普通站位、3 个夜间站位和 9 张原片对应机位，截图输出在临时目录 milan/medici/qa。北端 sienaLight 另作回归，确保 V10、V30 对应墙端横向拉杆都未遮住最上层故事画。此处只覆盖本地模型与浏览器渲染。
