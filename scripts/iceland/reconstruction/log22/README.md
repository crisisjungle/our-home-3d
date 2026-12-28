# Hálsaból 双屋、后坡和北岸步道

住宅坐标沿用 [七帧屋檐复核](../cottages.py) 和 [屋址设定](../../../../web/iceland/site-cottages.js)。本轮不移动墙体、屋顶、门廊或窗扇。木墙在每个门窗洞口断开，保留后方衬板。木纹走向、檐下遮光、阴影中的白墙、树冠分枝和草高均为依据照片调整的近似值。窗扇、门厅、树冠与草丛仍是可从背面观察的三维物体。近景色彩不代表实物测色。

后坡栅栏、低灌木的飞行净空、散岩及屋主原片的时间核对见[林缘木桩与后坡](pasture.md)。车道两侧的草墩、土色和低石核对见[木屋下方的草坡](drive.md)。绿棚与车轮石墙的方向及接地核对见[牧场路口](entry.md)。七月的低角度阴影和窗玻璃反射见[木屋光照](solar.md)。儿童区双视角配准与接地检查见[拱桥、木盖和石沟](play.md)。两条上坡车道、裸土和树冠净空的复算见[林带与砾石路](wind.md)。

## 可复核的资料

- [实拍、角度、许可和校验值](sources.json) 记录日期与作者。[Hálsaból 屋主图库](https://www.halsabol.is/gallery.php) 02、11 到 16 用来核对木板、窗框、棚顶反光和院落。[Caio Cezar 34476928](https://www.pexels.com/video/stunning-aerial-view-of-kirkjufell-mountain-34476928/) 与同组 20、24、25 用来核对屋顶、路口及坡地纵深。上述图像和市政照片仅供量测与本地核对，不作为游戏贴图、训练集或打包资源。
- [#36 Thomas Heins](https://commons.wikimedia.org/wiki/File:Kirkjufell_(55443825831).jpg) 拍于 2024 年 6 月 26 日。即便坡面偏橙，也不能从颜色推断季节。[#99](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(45524177525).jpg) 和 [#100](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(43195361691).jpg) 均为 Joe deSousa 在 2018 年 6 月 26 日拍摄。三个位置的东屋屋面与木墙的中位亮度比，实拍依次为 2.76、2.84、3.86，改前为 1.05、1.08、1.09，改后为 2.81、2.84、2.89。实拍用人工小窗，模型用投影屋面及墙内侧区域，取各 sRGB 通道中位数，再以 0.2126、0.7152、0.0722 加权。比值仅用于判断视觉反差。#100 的反差仍较小。#36 下白楼露出更多，现代停车设施仍在。
- [#98](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(47929730436).jpg)、#99、#100 都能看见木屋方向的两根横臂杆。后两张基线短，杆脚被草坡部分遮挡，不宜用来定精确位置。[2026 年市政航片](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 0806、0809 在预计走廊里未辨认出这两根横臂或长杆。#36 也看不清。未查到对应线路的拆除记录或改造日期，现状场景不补旧杆。公路边的短桩、路牌和停车场设施单独核对。
- 屋主 14 号的 EXIF 为 2015 年 6 月，02 号为 2016 年 7 月。游乐架上方已经有一排浅色木桩和年轻植被。#99 的坡面更通透。[#141 Paolova97](https://commons.wikimedia.org/wiki/File:Monte_Kirkjufell_(Luglio_2024).jpg) 的 2024 年 7 月画面显示坡上浅桩紧贴低林。2026 年冬季双图仍有连续深色林带和白楼外侧的间隙，林带越向东北越破碎。现状保留深色林带。树高和栽植年份没有逐株实测，不能把整片林子视作 2018 年后新栽。

## 北坡复算

在仓库外的重建资料目录运行。`R` 为仓库根，`L` 为本目录。Python 与部分影像缓存沿用[项目依赖](../../requirements.txt)、[正射影像](../natt/README.md)和[市政相机](../municipal.py)。两张市政图放在 `refs/field13/municipal/DJI-0806-000.jpg` 和 `DJI-0809-000.jpg`。第一次从原始影像取选定区块时需要 curl，写入当前工作目录的 `work/log22`，已有缓存可加 `--offline` 或 `--cache 路径`。单独核对时用 `--only cover` 或 `--only stereo`。

```sh
L="$R/scripts/iceland/reconstruction/log22"
python "$L/rebuild.py"
node "$L/check.cjs" "$R"
```

1. 在临时目录内用 [north_walk.py](../north_walk.py) 去掉 `backslope` 重算先前步道，用 [surface.cjs](surface.cjs) 载入原坡面的实际 JS 三角插值。不会改写仓库中的地形文件。
2. 以 8 厘米网格将 0806 与 0809 的灰度重新投影。高差从 −2.60 到约 −0.27 米，每步 2.5 厘米。9、15、23 格局部归一化互相关分别加权 0.30、0.41、0.29。去除峰值不可靠、有歧义及局部离群的点。舍弃共同垂直偏移约 −1.55 米，不改变绝对高程基准。对照 2021 正射影像四段匹配峰值，采用固定平面校正。跨年地表会变，不能将网格间距解释为测量精度。
3. 本轮通过 64,889 个相关样本，在 E 0–12 米、N 32–48 米提取 13×9 个中位残差结点，每结点至少 38 个支持样本。边缘连续衰减。校验 117 个结点及 `north-walk.json`。旧步道、水际、裸岩保留。
4. [Náttúrufræðistofnun](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng) 的 2021 年 8 月 17 日 Kirkjufellsfoss 正射影像按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。按[原始分块范围与摘要](selection.json)重投影为 2 厘米采样，提取植被色彩类别，聚合到 20 厘米格，生成 E 1–12 米、N 32–49 米的 55×85 层，与 `rise-grass.json` 比较。1,326 格有草，保留其余空隙，不按颜色臆定碎石种类。
5. [check.cjs](check.cjs) 用实际网格检查草根附着及树冠左右 4.6 厘米最大摆动后的净空。住宅周围 58,512 处高度、原有 91 扇窗位置和步道附近 12,544 处高度在合入时不变。这里的“高度”是用于飞行防穿的表面上界，不能推断屋内可步行。

## 同轨复飞

在仓库外指定本地预览 `HTML` 和输出目录 `OUT`。记录的是游戏 WebGL 调查相机。用 `tests/iceland-flight.cjs`、`tests/iceland-cottages.cjs` 和 `tests/iceland-north-walk.cjs` 另查操纵、走道及防穿。

```sh
EXTRA="$L/tracks.json" WIDTH=1264 HEIGHT=632 FLOW=0 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/field" still eves36,eves99,eves100,row13,row23,row27,low01,low09,rise01,rise12,farm806,farm809,sward806,sward809,gap,grove,boards,lawn,hedge,cut,boardsNight
EXTRA="$L/tracks.json" WIDTH=1280 HEIGHT=640 FLOW=0 SECONDS_PER=3 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/movie" motion optical36,optical99,optical100,riseTour,longBack,line,light,windows,sunTour
```
