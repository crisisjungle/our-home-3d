# 教会山顶的岩层与草带

原始地形、峰顶 463 米的场景约定、碰撞和飞行相机保持原样。本轮在三维表面上恢复南侧岩层的局部明暗、岩草分界，调整夏日阴天、黄昏和干草季的上坡受光。未新增独立山体、照片平面或高斯点。原有扫描岩块与高斯点继续使用同一套山体基础光照。所有录像均为真实 WebGL 检查相机，操控验证另由游戏端进行。

## 用到哪些实拍

[来源和文件摘要](sources.json) 给出作者、链接、许可、用途、输入分辨率和 SHA-256。只用三张 CC0 地面照片取样。其余影像用来判断亮度、纹理或相机偏差。复算包不携带实拍图像。

|用途|作者与原片|注意事项|
|---|---|---|
|提取表面局部细节|Mustang Joe [81](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(53154146167).jpg) 和 [82](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(51636864605).jpg)，Joe deSousa [99](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(45524177525).jpg)|[CC0](https://creativecommons.org/publicdomain/zero/1.0/)，使用 [east22 的相同镜头校正和原片校验](../east22/source.py)|
|南面另外两张|Mustang Joe [98](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(47929730436).jpg)，Joe deSousa [100](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(43195361691).jpg)|同为 CC0。仅作检查，未用作本贴图的颜色输入。100 与 99 机位几乎重合。两张均在调试时可见，不能算盲测|
|东西两侧及海面|[salomon10 的西侧黄昏](https://commons.wikimedia.org/wiki/File:Kirkjufell_-_35315960722.jpg)、[Sergei Gussev 的东侧海湾](https://commons.wikimedia.org/wiki/File:Iceland_(20012980985).jpg) 等|上述两张按 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) 使用，展示时仅透视取景与裁切缩放。船上和岸边的近海图不算航拍|
|检查航拍的取景偏差|Caio Cezar 的 [34476928](https://www.pexels.com/it-it/video/splendida-vista-aerea-del-monte-kirkjufell-34476928/)、[34476925](https://www.pexels.com/zh-cn/video/4k-34476925/)、[34476920](https://www.pexels.com/video/dramatic-aerial-view-of-kirkjufell-mountain-34476920/)、[34476924](https://www.pexels.com/video/drone-footage-of-kirkjufell-mountain-in-iceland-34476924/)|原视频遵循 [Pexels License](https://www.pexels.com/license/)。这里只保存相机与结果数字|

## 如何还原

[chart.py](chart.py) 读取 [指定地形层](manifest.json)，包括南肩和 east-turn。以米为单位，u = E − 0.36(N − 1390)，v = 0.56(N − 1160) + 0.83(H − 300)。图幅 300 × 360 米，采样间隔 0.3125 米。这是贴图间距，不能当作实测定位精度。以向北 0.2 米步长走过地表，保留朝向镜头的首层，再按每台真实相机与半米地形的深度差、法线夹角、到天空的距离过滤。

三张照片分别估计黄绿相对强度，计算对数亮度在 0.24 与 1.24 米、1.18 与 5.83 米高斯尺度之间的两个差值。多视角不一致、高处仅有一个视角或接近剪影的地方降低权重。960 × 1152 无损 WebP 的 RGB 依次保存草岩相对色、宽岩层和细纹，A 保存北向深度。山体材质按世界位置和朝向检查遮挡。无可用观测时仍用原有材质。这里没有保存整张照片的绝对亮度，几米尺度的局部阴影仍可能混入细节。

实时材质入口是 web/iceland/crown-grain.js。夏日上部日照随海拔、坡向、天空可见度和地表坡度变化，秋草、夕照另算。距离 336 米内以固定表面细节为主，远处逐渐降低偏离南侧拍摄视线的细节。草台和晚霞颜色受限于光照预设，无法逐一复现不同日期的天气。磨合中曾按视线直接淡出近处细节，绕过西侧时产生颜色滑动，最终仅在远处逐渐淡出。

## 对照结果

[22 组分带](bands.json) 对照四种光照，另有一组极光检查。海拔每 10 米统计一次，剔除天空、深度跳变和几乎背朝镜头的表面。将同机位 395 至 456 米的平均亮度除以 215 至 325 米的平均亮度。若下半区样本不足，分母扩大到 215 至 395 米。Y 是图像编码值的加权和，不能当作物理照度。

|观测|实拍|原版|本轮|
|---|---:|---:|---:|
|南面四张的峰顶亮度比中位数|0.676|0.828|0.689|
|南面峰顶细纹强度，绝对对数亮度差乘 100|14.47|5.94|10.17|
|南面峰顶细纹沿等高线的方向指标|0.564|0.338|0.479|
|西侧 65 号黄昏的峰顶亮度比|0.72|0.90|0.80|
|Caio 四个原始航拍机位的秋季峰顶亮度比中位数|1.11|1.00|1.10|
|北海三张的峰顶亮度比中位数|1.43|1.32|1.32|

方向指标将局部等高线投影到屏幕，按梯度幅度加权。纹理沿等高线排列取正值，跨过等高线排列取负值。[15 个实拍裁切](crops.json) 另按原相机观察海拔约 327 至 453 米的南侧岩壁。比较同位置双尺度高斯差的相关系数，98 号由 0.460 到 0.792，100 号由 0.438 到 0.762，西侧 65 号由 0.527 到 0.510，东侧 168 号由 0.285 到 0.266。南侧改善最大。82 号左上仍偏亮，81、Yar 和 Vac 的峰顶亮度比偏低，草坡仍比实拍绿。

[左肩轮廓](edge23.txt) 逐行给出高度带起点、样本数、E/N 中位数、图像法线差折算的米数第 15/50/85 分位以及三个投影偏导中位数。南侧 440 至 450 米层看似需向外约 3.02 至 3.37 米。这个投影差不能直接作为垂直高程改动。[北侧已有的多期地表高程](../north17/README.md) 在 E214 至 224、N1452 至 1468 的半开区间内给出 10 个有效格点，[扣除基准差后的高度差中位数](pgc.json) 为 −0.75 米。因此不削峰或推肩。

[航拍对照](aerial.json) 同时保留原始相机 raw 和山顶局部取景 adjusted。用前两段 45 帧与 82、99 号估计山顶取景中心的共用偏移，原始 2400 × 1350 图像中为 (+0.723, −3.7705) 像素。另两段 21 帧与 98 号不参与该偏移估计，偏移量中位数由 3.93 降到 0.42 像素。[按高度的偏差](aerial-stats.json) 显示上下坡并不相同。原始相机下，另两段各首尾共四帧的局部纹理相关接近零且略降。只在峰顶核对窗口中平移相机主点后，同四帧中位数约从 0.225 到 0.417。未修改实际游戏相机或原有全图摄影测量解。

[七条航线](routes.json) 共 49 个定位画面，比较 55 × 55 的山体局部，缩放至 19 × 19 后去均值归一化，中心相距超过 130 像素才计入。[重复纹理检查](ringcheck.json) 每版各 1,005,433 对，最高相关 0.478 与 0.556，没有大于 0.9 的配对。不能排除其他尺度的重复。相邻机位重投影至相同世界坐标，剔除遮挡后 42 组相关中位数为 0.912 与 0.920。该值是稀疏观察角间的纹理稳定性，不是实拍误差或帧率。

[旧程序](baseline-budget.json) 和 [新程序](candidate-budget.json) 在 381,261 个采样点的地面高程与散石选点值哈希一致，教会山命名网格均为 9,169,443 个三角形。Chrome 实际链接的东西坡和峰顶着色器各占 14 个采样器，西北 15 个，全局最大 16 个。新增峰顶材质的分块离庭院足够远，未绑定庭院纹理。每条检查航线以 181 个姿态检查净空，最小约 18.27 米。这里仅核查相机中心，不代替飞屋碰撞验收。

## 复算

在项目根目录执行。使用现有 Python 3.12、NumPy、SciPy、OpenCV、Pillow、C++17 和项目内的 depth.py。地表核对额外需要 rasterio。浏览器拍摄使用项目的 Node、Chrome、Playwright 和 FFmpeg。

```sh
K=/tmp/ai-runs/home/kirk-real
P="$PWD/scripts/iceland/reconstruction/peak23"
PY="$K/venv/bin/python"
O="$K/replay-peak"
"$PY" "$P/rebuild.py" --cache "$K" --out "$O" --native --verify-runtime
```

无缓存时加上 `--download`，仅下载三张指定的 CC0 影像到输出目录，原件和校正后像素分别校验。省略 `--native` 可复用三张已校正 PNG。原片路径定义在 east22/sources.json。WebP 文件 564454 字节，本机从原始 JPEG 和缓存 PNG 两种入口生成的 RGBA 及文件哈希均与已安装资源一致。

```sh
"$PY" "$P/rebuild.py" --cache "$K" --out "$O" --no-bake --pgc "$K/refs/north17/pgc/consensus.tif" --optical
"$PY" "$P/rebuild.py" --out "$O" --no-bake --survey "$OLD_HTML" "$NEW_HTML" --motion
"$PY" "$P/rebuild.py" --out "$O" --no-bake --cache "$K" --replay "$K/peak23" --measure
```

`--optical` 需要本地原始航拍解、66 帧及三个已校正相片。`--survey` 需要用户指定改动前后同一基线的两个可运行 HTML。默认拍摄各 104 张检查画面，`--motion` 追加左右同轨视频，每条航线各 4 秒，共 28 秒 840 帧。再加 `--measure --cache "$K"` 可拍摄宽景和航拍匹配视角，并在实拍缓存上重算指标。`--replay` 直接读取旧的拍摄目录，需含 initial、close、check-baseline 和 check-candidate。配合 `--measure` 时另需 base、stage、airBase 与 airCandidate。临时缓存被回收后，未开放再分发的校核素材需另行合法取得。抓取器不会代为下载这些内容。

