# 克莱门特学院圣救主教堂内堂

## 用法和范围

入口位于 `web/europe/salvator/interior/index.js`。调用 `await interior()` 获得 group、views、canWalk、ground、piers、update、dispose。中门西端为 X=0，向主祭坛为 +X，向右为 +Z，地坪为 Y=0，单位为米。可沿中轴通过西廊铁门，踏上三阶红毯到达穹顶下的观察点，也可沿南北侧廊到达两座小堂的格栅前。祭台后、唱经席、管风琴楼和地下空间未开放。

## 依据与误差

- [Filip Srovnal，Staletá Praha 39，2023 年，76–91 页](https://staletapraha.cz/pdfs/pha/2023/01/03.pdf#page=6) 的图 9 为 Bedřich Wachsmann 1887 年 Plan A，NA SMP 2778/3。原 PDF 的 SHA-256 为 `03b1df231f3df26e9fc03450c1dc2d305d3797ee144fe9c68a35cc81e098020d`。用 `pdfimages -f 5 -l 12 -j srovnal.pdf diagram` 提取的 diagram-003.jpg 为 594×218，东在左，南在上。plan.py 中 P 按从西到东依次记两排墩柱及尽端墙的图像坐标。纵轴由 IPR Praha 西面和八角顶中心的距离定标，横轴由横厅外轮廓定标。纵横比例各自估算。
- 图 7 和图 10–12 涉及台阶、圣餐栏、北侧礼拜堂和横厅的早期彩绘。1747–1748 年的后殿半穹顶彩绘归于 Jan Karel Kovář。图 14、15 是 19 世纪彩绘设计，未把设计稿当作今天仍存在的壁画。如今四个穹隅与起拱处灰泥取自 in25L，展开的顶面分三组取自 in31L。穹顶中心取自 in30L。北横厅留存的帷幔图案来自 in21L。
- 以中轴、墩柱、拱脚、拱顶轮廓、窗和祭坛为标记，联立拟合剖面和三个相机。侧向椭圆拱用投影最高点。下表为校准点的欧氏重投影 RMS，不能解释为实测尺寸误差或整张画面的像素差异。机位、上向量、垂直视角和原图尺寸在 views.json。原片按 EXIF 转正。in6L 的相机位于长椅上方，仅供校准。

|原片|画幅|标记数|RMS 像素|
|---|---:|---:|---:|
|in6L|1160 × 776|19|10.4780|
|in27L|1160 × 773|23|8.3828|
|in34L|626 × 939|19|6.0967|

## 构造与许可

- [教区 2015 年展览记录](https://www.farnostsalvator.cz/clanek/1909/postni-vytvarna-intervence-michala-skody-18-2----3-4--2015)中的照片 © Petr Neubert。popelec2015-skoda-151 按宽 1250 读取，左右边界 X=46、1204，轴线 X=625，门柱 X=317、446，横带 Y=205、259、419，底线 Y=580。grille.js 用平铁、圆条、立柱及螺旋近似轮廓；上方双头鹰对照 popelec2015-skoda-17。临时镜面装置未收入。中心门扇按开启状态建模。没有复刻每条铁花。
- [西廊相册](https://www.pragueticketoffice.com/venue/st-salvator-church-clementinum/)与[管风琴照片](https://pragueclassicalconcerts.com/en/venues/st-salvator-church)仅用于核对透明祭台、红毯与后方弧形圣餐栏、檐部和窗的位置。以上参考及论文插图均未随应用分发。
- photographs.json 登记 28 幅 Commons 图，24 幅实际用于材质。清单含作者、地址、许可和文件校验值。atlas.py 中四点取自指定宽度的正向照片，纹理按曲面或照片轮廓分别投影。图集衍生说明见 `web/europe/salvator/interior/CREDITS.txt`。圣像侧缘、雕刻背面、玻璃反光、花纹转角和遮挡处仍为估计，部分长椅、苦路图、柱头、告解亭和石板磨痕复用同堂样本。光感按日照与室内照片调整，保留低照度下祭坛和地面的可读性，没有现场测光数据。

## 离线复核

在仓库根目录执行。所需环境同 [外景](../README.md)。缓存和截图位于 /tmp/ai-runs/home/europe/domes/salvator，浏览器检查输出到其 nave 子目录。

```sh
export PYTHONDONTWRITEBYTECODE=1 VECLIB_MAXIMUM_THREADS=1
room=scripts/europe/salvator/interior
python "$room/inputs.py"
node "$room/check.cjs"
python "$room/verify.py"
```

相机、平面或原片有变化时，按需运行 `python "$room/plan.py" --write` 和 `python "$room/atlas.py"`。调整构造后运行 `node "$room/light.cjs" 96`。烘焙按 59 处窗面和每顶点 96 条射线生成，运行时比对位置和索引摘要。浏览器检查 10 个公共视点的地面高度及碰撞，中轴和两侧廊 1,594 处落脚点，铁门净宽、3 级台阶和墩柱。默认 25 个画面，6 批网格、506,024 个三角形。verify.py 依赖 28 张已登记的原始 JPG，用临时目录复建图集、UV 和署名并逐字节比对，然后核对 61 个参考点。应用入口、行人和发布文件由主场景另行验证。

### 中轴拱券与鼓座的复核

以下命令只用随项目保留的 WebP、几何、纹理图集和标记。设置 `SALVATOR_OUT` 可指定本次重建、截图和报告所在的临时目录。

```sh
room=scripts/europe/salvator/interior
export PYTHONDONTWRITEBYTECODE=1
export SALVATOR_OUT="/tmp/ai-runs/home/europe/$(date +%F)/salvator/final"
python "$room/plan.py"
node "$room/check.cjs" --drum --seal
python "$room/drum.py" --strips "$SALVATOR_OUT"
```

- `bays.js` 按 `in27L` 左右三对拱腹估计长框圆瓣的分段。展开图沿半椭圆等角度采样，每侧覆盖 82.8°，从接近拱顶的位置延伸到起拱点。图上只为辨认轮廓增强局部反差。渲染使用按标记点生成的曲面。
- `plan.py` 保留标定时的统一剖面。入口方向能遮住鼓座的边缘在拱券后侧。沿原机位投射到第 5 轴东 1.106 米处，`in6L`、`in27L` 和 `in34L` 给出约 17.39、17.41 和 17.35 米。`vaults.js` 取 17.39 米，唱经席侧可见的前沿另取 16.56 米。`lantern.js` 将八个高窗从墙体中分出，窗底按两处可见的台面估为 21.29 米。内窗套深度、灰泥线脚厚度和背面装饰仍按可见面推定。
- `--drum` 增加 11 张研究视图，包含不对玩家开放的高位和夜间对照。直接用三角网检查三处可见拱缘、96 个透光窗格位置、88 个横竖梃位置及各扇窗下沿。窗上部的格数按下段间距推定。`--seal` 逐帧把三角面以不透明黑色绘在白底上，任何未覆盖像素都会触发断言。这一检查只针对当前角度的可见缝隙。
- 若保留了旧版截图，可运行 `python "$room/drum.py" --compare "$before" "$SALVATOR_OUT"`。另有同尺寸对照 WebP 时可用 `--photos "$plates"` 指向该目录。脚本直接对比未配准补偿的 RGB 像素，分辨率以 `views.json` 为准。
