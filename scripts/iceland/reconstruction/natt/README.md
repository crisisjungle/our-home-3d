# 复现教会山瀑布正射影像

`door` 和 `estuary` 在双瀑南侧拼合为 144 × 80 米的一条观测带。两窗的输出间距是 2 厘米。[gate_cover.py](../south36/gate_cover.py) 用每 8 × 8 个采样推断一格植被和相对明暗，排除透明缺测、强烈色偏和明显阴影。两个窗口源自同一天的一幅正射图，不能用作立体测高的一对照片。

在仓库外的冰岛重建工作目录执行以下命令。`R` 指项目根目录，Python 依赖沿用 [冰岛地形环境](../../requirements.txt)，首次获取缺失素材还要用到 curl。

```sh
python "$R/scripts/iceland/reconstruction/natt/rebuild.py"
```

脚本在当前目录的 `refs/newangles/` 生成十四张 `*-local.tif`，包括门前和河口的 `door`、`estuary`，全域 `coast`、`valley`，上瀑 `upper`、`falls-probe`、`falls-check`、`cove`，下瀑 `lower`、`lower-detail`、`lower-probe`、`shelves`，东岸 `east-verge` 和河口 `headland`。使用 [fetch.py](../../fetch.py) 的 LOCAL 米制坐标，第四通道标出有效区域。已存在的成品通过网格和来源检查后直接复用。加 `--offline` 可仅用缓存重建。

下瀑南岸窗口 `lower`、`shelves` 和上潭扩展窗口 `cove` 均使用 1.614 厘米的输出间距，覆盖岩岛、北岸侵蚀坎与南侧砾滩。东岸和河口分别取 2 厘米和 6.4 厘米。相邻 WMS 请求保留 8 行重叠，拼接时检查交界。这些间距描述栅格采样密度，不能代表绝对位置精度。十四个窗口都来自同一天的同一份正射影像。

[图层清单](layers.json) 记录原件的字节范围、摘要和 WMS 窗口。原始 TIFF 按需分块读取，服务影像按同次航测的相邻窗口取样。数据源为 Náttúrufræðistofnun 的 [Drone imagery – nature monitoring](https://gatt.natt.is/geonetwork/srv/api/records/590be035-f97b-4ee9-885e-61bd93036463?language=eng)，Kirkjufellsfoss，2021-08-17，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。此处作了裁切、缩放和重投影，未提供实测高程。
