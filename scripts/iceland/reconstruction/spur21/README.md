# 格伦达菲厄泽镇西侧石堤

公路进镇后，隔湾朝教会山望去，海面左侧是由块石垒起的短堤。冰岛自然科学研究所的 [1991 年 7 月正射航片](https://gatt.natt.is/geonetwork/srv/api/records/4fd787a1-5f3f-43ab-8d23-280ecbe6a3fb) 和 Porter 等的 [ArcticDEM 4.1 两米高程](https://doi.org/10.7910/DVN/3VDC4W) 用来估计堤身的方向、长度和相对水面的高度。两者均采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。入堤的碎石路沿用 © OpenStreetMap contributors 的 [203731710 号支路](https://www.openstreetmap.org/way/203731710)，许可见 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)。

Sergei Gussev 在 2015 年 6 月 28 日用 iPhone 5s 拍下的四张实景照片提供堤头支架、细杆和块石轮廓。照片分别为 [166](https://commons.wikimedia.org/wiki/File:Iceland_(19826263149).jpg)、[167](https://commons.wikimedia.org/wiki/File:Iceland_(19824950260).jpg)、[168](https://commons.wikimedia.org/wiki/File:Iceland_(19390338584).jpg) 和 [169](https://commons.wikimedia.org/wiki/File:Iceland_(19824985770).jpg)，均为 3264 × 2448，[CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。核对时按机位裁切缩放，未把照片贴入游戏。下载地址、署名和文件指纹见 [sources.json](sources.json)。

四张照片分属两组相近机位。主机位 166、168 用照片定位、远山基准和堤头两点再次估计。167、169 仅借助远山匹配和相邻照片定位转移机位，保留 233 和 99 对内点，远景匹配投影中位残差分别为 0.69、0.71 像素。该指标不能作为堤身实测误差。航片在 N−214 到 −246 米一段的亮区中心约在 E1557 至 1561 米，随着阈值不同会有偏差。地表水位参照采用相邻 64 米椭球高，堤中段高出水面约 2.5 米。块石排布、杆件、窄挑梁和踏步的尺寸与构造均为估计。

## 重算

此目录可置于 scripts/iceland/reconstruction/spur21 下。使用本项目重建 Python 环境，并在项目根目录执行。以下命令将其输出写入临时目录，不更改运行时素材。

```sh
U=/tmp/ai-runs/home/kirk-real
J=$U/north19/south21
export PYTHONPATH="$PWD/scripts/iceland/reconstruction"
"$U/venv/bin/python" "$J/ready/spur21/rebuild.py" \
  --cache "$U/refs/video/clips/phone" --cache "$J" \
  --geo /tmp/ai-runs/home/iceland/geo \
  --out "$J/confirm" --root "$PWD" --html "$PWD/我们的家.html"
```

- 只复核相机可保留两个 --cache 参数。没有照片缓存时改为 --download，从公开源逐一下载并校验 SHA256。priors.json 为原始远山机位，solver.json 为近岸复核结果。
- --geo 单独复核航片横截面和高差，依赖上述两份已裁切测绘栅格，脚本内有其文件指纹。输出 stations.json 的宽度表示航片灰度高于 52 的亮区宽，不等于堤顶宽。
- --html 单独复核 4 机位、海岸拼缝、碰撞和渲染资源，用公版 HTML 与仓库 survey.cjs。输出留在 webgl 目录。首轮 8702 个局部地形三角形中，可见陆地边界开边为 0，高程与三角形质心最大偏差 0.000000096 米。41400 个左右的石块及构件顶点均在避障范围内。峰值片元纹理单元 16，与基准一致。
- 使用 EXTRA 指向 tracks.json，WIDTH=1280，SECONDS_PER=6，在 survey.cjs 的 motion 模式依次渲染 townLine,townWalk,townReverse 可取得三段合计 18 秒的对照。这里是环境检查相机，游戏内飞屋操作另行验证。
