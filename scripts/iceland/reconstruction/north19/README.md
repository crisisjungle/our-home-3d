# 教会山北坡与北角潮间带

这组改动覆盖西北侧浅滩、北坡两条碎屑扇和东北侧临海岩岸。以 [西坡](../west18/README.md) 修正后的地形为基准。浏览器新增 northern.webp 与 detail.json 末尾按顺序追加的 [northern-shingle](northern-shingle.json)、[northern-cape](northern-cape.json) 两层。以前各层仍保留，其他区域维持原高程。

## 取材和复用

- [78](https://commons.wikimedia.org/wiki/File:Mount_Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42875827204).jpg) 和 [94](https://commons.wikimedia.org/wiki/File:Kirkjufell_Mountain,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(53758051713).jpg)，Mustang Joe 摄，CC0。使用原图 5992 × 4000 和 6016 × 4016 的可见部分。两张都是从海面看向山体的照片。颜色只取局部变化，尽量排除远处雾幕和大块阴影。
- [93](https://commons.wikimedia.org/wiki/File:Kirkjufell_Mountain,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(42317168545).jpg)，Joe deSousa 摄，5168 × 2907，CC0。第三个海上机位仅作本轮对照。西侧 [65](https://commons.wikimedia.org/wiki/File:Kirkjufell_-_35315960722.jpg) 为 salomon10 摄的地面照片，CC BY 2.0，见 [西坡资料](../west18/README.md)。
- [冰岛自然科学研究所历史航片](https://www.natt.is/en/resources/open-data/aerial-photos)，Náttúrufræðistofnun，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用 1957 年 5631、1959 年 3638、1975 年 7717、1991 年 7654 的局部正射与多尺度纹理。1959 年 3639 和 1991 年 7655 未参与本轮直接纹理投射，但与输入存在同航次重叠。另有 [1991 年 7 月 22 日 2 米正射](https://gatt.natt.is/geonetwork/srv/api/records/4fd787a1-5f3f-43ab-8d23-280ecbe6a3fb?language=eng) 参与岸线估计和低地明暗。
- [ArcticDEM](https://www.pgc.umn.edu/data/arcticdem/)，Polar Geospatial Center，University of Minnesota。Claire Porter 等，[Strips 4.1](https://doi.org/10.7910/DVN/C98DVS)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用已配准的 8 期高程、掩膜与原始匹配标志。DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976, and 2129685.
- Sentinel-2B 26WPT 的 [2023 年 7 月 11 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_26WPT_20230711_0_L2A) 与 [8 月 13 日](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2B_26WPT_20230813_0_L2A) 真彩色夏季观测。Contains modified Copernicus Sentinel data 2023. [使用说明](https://dataspace.copernicus.eu/terms-and-conditions)

[本轮清单](sources.json) 记录原件地址、影像尺寸、坐标、栅格请求、相机编号及 8 期配准平移。完整航空原片分段、卫星高程窗口及哈希见 [north17 清单](../north17/sources.json)。所有栅格都转换到同一局部东、北、高坐标，单位为米。

## 地表与材质

1. 在西北浅滩将质量合格、未被遮蔽且至少 4 期测高一致的点与两期夏季亮沙分布结合。4 米地形上调整 9538 处。大于数米的差值集中在旧版人为置低的水底。外海、水下地形和潮位都不能从这些照片精确恢复，露滩边界为中间潮位下的估计。
2. 北角跨越原 4 米半岛和 20 米外海网格。采用 2 米局部三角网，保留旧表面的内侧和四周高度，按多张影像共同支持的岸边起伏细化 11833 处，修正幅度低于 1.2 米。相机与碰撞共用这些三角面。低于一米的碎石细节有估算成分。
3. 将四张历史航片和两张海面照片投到地形，以深度、朝向、暗部、边界和重叠程度加权。沿 U = E、V = N − 0.62H 展开，间距 0.675 米。1908 × 1920 贴图的四个通道依次编码裸土、局部纹理、岩面和沙带。贴图 830374 字节，按 RGBA8 加全部 mip 约 19.54 MB。北侧独立材质停用远处院落采样，实测北坡和西北交界各占 14 个采样器，上限为 16 个。本次没有新增实时高斯层。
4. 修正前后各 42 个固定机位，其中 14 个使用真实照片的相机内外参。另有 3 条各 8 秒的同轨巡检。海面 93 号机位前方碎屑扇的中尺度亮度相关从 0.4801 到 0.5023，绿度相关从 0.4630 到 0.6306。1959 年 3639 西北坡的中尺度亮度相关从 0.4622 到 0.6151。1991 年 7655 对应区域由 0.6053 降为 0.5907。相关系数只衡量相同相机、相同掩膜内的局部图案，无法衡量绝对几何精度。不同年份日照和季节差异明显。
5. [浏览器检查](comparison.json) 在近岸水面以上检测出原先未逐边对齐的 25 条网格单边，修正后为 0。新版本检查 66898 次顶点、125456 个三角形中心。中心相对碰撞高度最大差约 3.18 × 10⁻⁷ 米，表示内部一致程度。顶点、法线和边的检查位置见 [instrument.js](instrument.js)。

## 复算

本机使用 Python 3.12、NumPy、SciPy、Pillow、OpenCV、rasterio、C++17。版本和校验值见 [control.json](control.json)。可选的浏览器巡检需要 Chrome、项目的 playwright-core 和 ffmpeg。所有临时文件放在项目外。

```sh
B="$PWD/scripts/iceland/reconstruction"
K=/tmp/ai-runs/home/kirk-real
I=/tmp/ai-runs/home/iceland
A="$K/refs/north17"
O="$K/north19-replay"
python "$B/north19/rebuild.py" --out "$O" check
python "$B/north19/rebuild.py" --root "$K" --cache "$A" --survey "$A" --iceland "$I" --out "$O" all
```

- `check` 只检查当前仓库的数据和安装位置，允许已经装入两层地形。它核对原表、修正后近岸高程和 463 米峰顶。
- `all` 顺序执行 `check terrain bake`。本次从缓存原始影像复算，两个 JSON 和 WebP 与 [记录值](control.json) 逐字节一致。脚本默认不联网。
- 新建缓存时先执行 [north17](../north17/README.md) 的 `film heights`，将其输出目录传给 `--survey`，原件目录传给 `--cache`。本模块复用已有 PGC 的原始窗口和 north17 的航片裁切。可选 `--download` 只补本清单中缺少的静态照片和正射窗口。下载后先核对哈希，当前资料不可用或被更新时会停止。现有缓存已复验，未重下全部原片。
- `views` 输出原片局部对照，`compare` 使用这些对照计算图案相关。浏览器检查在 `budget` 中运行，`motion` 产生 24 秒 2560 × 720 的并排巡检录像。它们需要用相同环境、只相差本次北坡补丁的两个游戏预览。巡检摄像机不含飞屋，操控和室内窗口需另行验收。

```sh
python "$B/north19/rebuild.py" --root "$K" --cache "$A" --survey "$A" --iceland "$I" --out "$O" \
  --before "$K/north19/frozen/preview.html" --after "$K/north19/trial/preview.html" \
  views compare budget motion
```

