# 查理四世纪念碑

圣方济各教堂南面的查理四世铜像，位于布拉格查理桥东端十字军广场。`web/europe/cross/index.js` 导出 `await charles(prague)`，返回 `group`、`update(n,camera)`、`height(x,z)`、`ground(x,z)`、`blocks(x,z)` 和 `dispose()`。独立于意大利教堂开关。按浏览器的实际视角切换近距离花饰。铁栏阻挡步行，范围外地面返回 `null`，高度返回 `-Infinity`。

## 实景与取舍

- [布拉格旅游局](https://prague.eu/cs/objevujte/socha-karla-iv/)和[市立美术馆](https://umenipromesto.eu/katalog/detail/1307/64?v=list)介绍 Hähnel 的纪念碑。作品纪念查理大学创立五百年，1849 年揭幕。图像中的王冠、创校敕书、印章、佩剑、两层台阶和哥特式座龛分别建模。[尺度记录](https://www.turistika.cz/mista/pomnik-karla-iv-na-500letou-pamet-zalozeni-univerzity-v-praze/detail)给出总高 9.48 米，王像高 3.80 米。将两数作为建模约束。
- 沿正面转向东侧依次为神学、医学、文科与法律。东南角为 Arnošt z Pardubic，东北角为武士，西北角为 Matyáš z Arrasu，西南角为 Jan Očko z Vlašimi。参见[建筑图录](https://www.archmap.cz/cs/objekt/1882)。[武士身份有不同解释](https://www.cokolivokoli.cz/79917-pomnik-karla-iv-na-krizovnickem-namesti-u-karlova-mostu-v-praze/)，未将传统称呼写成定论。
- `photographs.json` 收录 23 张 Wikimedia Commons 文件的作者、页面、许可、实际输入 URL 和 SHA-256。17 张取材，6 张仅作定位或观察。八尊配像各有一张 Joker Island 的公有领域正面照片，侧面另用 Ergane 的斜向照片。`figures.py` 记录外轮廓、手持物和衣褶，`king.py` 区分披风、头部、臂、靴和敕书。真实人物未贴入广场。
- `ornaments.py` 校正铭文及基座。塔顶俯拍 `ke101L` 同时用于标定、提取西侧空白铺地和台面纹理。四面长栏各 24 格，四段斜栏各 16 格，栏杆与双拱有真实空隙。夜景依据 `ks44L` 的上亮下暗关系分区，灯光响应为近似。隐藏披风和坐像侧后部由可见材质延伸。遮住的背面年份仅保留可见残段，局部可能有变形，未补写字母。
- `paving.js` 将路面按 `prague.walk` 采样后抬 21 毫米，外侧 1.04 米渐隐。西南角的市政三角网比基准石座高约 7 厘米，局部石板跟随其起伏并再保留 25 毫米净空。名义基准 `Y=8.64` 米。X、Z 已转换成城市米制坐标，局部正前方朝南偏西 12.387°。

## 复核

`calibration.py` 的坐标原点在原图左上。C、B 为路缘，F、T 为铁栏，D、E、G 为台阶，A、Z、S 为挑座，H、N、V 为坐像头顶与华盖，L、U、P 为铭板和檐口。它们连同王冠、持卷手构成 205 个拟合标记。像素值按表中各自分辨率计算，不能当作测绘精度。

| 图像 | 宽 × 高 | 拟合点数 | 拟合 RMS 像素 |
| --- | --- | ---: | ---: |
| ke1L | 720 × 960 | 44 | 4.540 |
| ke92L | 720 × 1031 | 44 | 5.553 |
| ke81L | 720 × 960 | 47 | 6.405 |
| ke8L | 720 × 960 | 39 | 6.210 |
| ke101L | 1920 × 1280 | 31 | 6.425 |

`views.json` 记录正面与西南面的相机位置、目标、上方向量、垂直视角。`check_points.py` 另取 7 个纹理特征，包括王像鼻尖、胸针、衣摆、两只靴、神学像鼻尖与书角。从已生成的 `figures.bin` 按 UV 反查三角网位置，再加双拱四叶孔中心，投影回原机位。17 个附加点未参与相机拟合。正面 9 点偏差中位数 13.286 像素，最大 18.612 像素。西南面 8 点中位数 9.276 像素，最大 16.675 像素。靴尖与四叶孔的偏差较大。这是同照片中不同点的复查，未做独立现场测量。逐点值在 `comparison.json`。

独立平面参照为 data base © IPR Praha，[夏季正射影像](https://www.arcgis.com/home/item.html?id=325519f7f44a4172bb0925e217be2ba7)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。`scripts/europe/prague/ortho.py` 在市政图幅目录中执行 `mosaic((134,0,217,60),.05,reduced=1)`，BGR 字节 SHA-256 为 `432429a8d4f5381d9e58ab062eb147cb77fd61bb278e3bc42aec10407e76386a`。取得的 1660 × 1200 栅格与初始参照片逐像素相同。`ORTHO` 是将此图绕 (172,21.6) 按初始轴角 12.5° 转入局部坐标后的 16 个角点，以 (360,360) 为中心，比例 80 像素每米。它们只决定中心、方向及平面先验，拟合 RMS 为 0.116 米，未将正射图像贴到铜像上。

## 从仓库根复现

本轮 Python 库为 numpy 2.5.5、scipy 1.18.1、opencv-python 5.1.0 与 Pillow 13.0.0。浏览器校验使用仓库的 esbuild、playwright-core 和 Chrome，不启动服务器。仅在缺少输入时 `fetch.py` 访问原图，校验不通过会停止。默认外部缓存为 `/tmp/ai-runs/home/europe/domes/cross/im` 和共用的 `/tmp/ai-runs/home/europe/reference`。

```sh
export PYTHONDONTWRITEBYTECODE=1 VECLIB_MAXIMUM_THREADS=1
D=/tmp/ai-runs/home/europe/domes/cross
P=/tmp/ai-runs/home/europe/prague/env/bin/python
S=scripts/europe/cross
mkdir -p "$D"
"$P" "$S/fetch.py"
"$P" "$S/calibration.py" --check-views "$D/all.json"
"$P" "$S/build.py" --output "$D/rebuild"
for f in CREDITS.txt figures.webp figures.bin reliefs.webp regions.json
do
  cmp "web/europe/cross/$f" "$D/rebuild/$f"
done
"$P" "$S/check_points.py" > "$D/comparison.json"
cmp "$S/comparison.json" "$D/comparison.json"
PLATES="$D/all.json" node "$S/check.cjs" --city
```

`--write` 会重新登记两个公开相机和 `model.json`。`build.py` 去掉 `--output` 会更新交付资源。浏览器检查包含 5 个对应机位、8 个底座方位、8 个王像方位和 8 个局部或时段，共 29 帧。实查通过三角形、纹理坐标、最高点、栏杆内外 160 个位置、5 条镂空射线以及布拉格原版开关前后 8 个转角的高度一致性。省略 `--city` 可用简化坡面排查雕像本身，输出 `isolated-*.jpg`，不验证实际地形。
