# 下潭的反光和半浸岩

本目录只检查离线游戏，不参与打包。关心两件事。其一是从不同角度飞过时，水面有没有成排重复的白斑。其二是水量改变时，玄武岩露出多少，倒影是否仍显示被淹没的岩面。

## 实景和测量

- [来源表](../return22_sources.json)含原片链接、文件哈希和缓存相对路径。Commons 的 [Waitblock 23](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss.jpg)（CC BY-SA 4.0）、[Eric Kilby 106](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_from_Below.jpg)（CC BY-SA 2.0）、[Nicholas Kampouris 114](https://commons.wikimedia.org/wiki/File:Waterfalls_in_Kirkjufell_(Unsplash).jpg)（CC0）约束同一石冠及四个转折点。标注和三角化见 [jets_stone.py](../jets_stone.py) 的 wet_stones。已有相机缓存时在缓存根目录运行 `python -B "$B/jets_stone.py" --basin`，其中 B 是本仓库 scripts/iceland/reconstruction 的绝对路径。
- 石冠三角化为东 67.176、北 2.019、高 2.461 米，沿用局部场景原点。旧网格保留全部 560 个顶点和 1,000 面。三个机位的 15 组原片重投影误差中位 3.50 像素，最大 11.86 像素。[Glenn Langhorst 13295821](https://www.pexels.com/video/waterfalls-falling-into-lake-13295821/) 的第 30 帧未参与这块石头的三角化。其石冠在 540 × 960 坐标上的偏差约 2.73 像素。这些是图像一致性指标，坐标的小数位不代表测量精度。
- [Simon Strehl 68](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_2025.jpg)（CC BY 4.0）、Joe deSousa 的 [83](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(29432886018).jpg) 和 [84](https://commons.wikimedia.org/wiki/File:Kirkjufellsfoss_Waterfall_(28352251847).jpg)（CC0）用于比较水对岩石的遮挡和岸边。后两张来自相近时间，长曝光会平滑水纹。水位档按外观近似配对，没有配套流量站数据。视频仅作观察。
- [lenses.json](lenses.json) 储存原图宽高、像素焦距、主点偏移、两项径向系数。参数取自 work/basin15/rig.json，校验值在来源表的 derivedInputs 内。字母 G 对应视频的第 30 帧，按从零开始计数。[views.json](views.json) 含广角、对石、贴水和升高路线。照片只在给定原片缓存时生成对照裁片。超出原片范围的黑边没有水面观测信息。

## 复算

在仓库根目录执行。需要 Playwright Core、Chrome、Python、NumPy 和 OpenCV，录像还需 FFmpeg。参数 `--game` 和 `--out` 必填。去掉 `--cache` 可不使用原片。去掉 `--old` 只测当前版。比较的两个版本须都有这块石头，且几何属性编码一致。

```sh
node scripts/iceland/reconstruction/pool27/probe.cjs "$NEW_HTML" "$K/pool-check"
python -B scripts/iceland/reconstruction/pool27/rebuild.py \
  --game "$NEW_HTML" --old "$OLD_HTML" --out "$K/pool-review" \
  --cache "$K" --motion --wide
```

第一条直接检查水面和岩石。第二条会重做第一条，然后生成三档镜头和 checks.json。`--motion` 录枯水、常水和丰水共 24 秒。`--wide` 录常水 35 秒，含从河口接近和绕过石台。两版录像逐帧检查相机记录、帧数及重复图像。镜头不带飞屋，无法替代玩家实际操控和房屋避障测试。

## 核对结果

[原始读数](checks.json)记录了两个离线包的 SHA-256。旧包在第 24 轮冻结，新包为湿石调整后、辅水调整前。每版 1,770 帧。低飞检验沿镜头周边 25 个位置抽查地形和高度限制，最小余量 0.451 米。

- [probe.cjs](probe.cjs) 使用公共 [gpu-channel.cjs](../gpu-channel.cjs) 运行实际水面顶点着色器。每档从 4.3 秒起按每秒 30 帧取 241 帧，按 1.4 厘米间隔在 19,800 个水平位置插值水面和石体的最高三角面。水下的倒影按共享波峰近似裁切。脚本检查表面几何，倒影和湿痕仍需看画面。
- 枯水、常水、丰水的露出水平面积中位从旧版的 1.598、1.598、1.598 平方米变为 1.168、0.656、0.104 平方米。丰水会短暂盖过岩顶。检查区内水面顶点相对飞行高度限制的最小余量为 0.087 米。未做完整流体模拟。
- [rebuild.py](rebuild.py) 将可见像素按名义水面重投影到东 65.7 至 71.7、北 2.6 至 14.6 米的 2.5 厘米格点，去除局部低频亮度后，在位移 0.88 至 2.73 米、重叠超过 34% 处取自相关峰。Glenn 枯水镜头从 0.288 降到 0.125，实拍 0.114。68 常水镜头从 0.180 降到 0.100，实拍 0.072。沿河回看和升高的两处分别从 0.257、0.190 降到 0.073、0.085。数值只提示纹路重复程度，仍受机位、波高和照明影响。
