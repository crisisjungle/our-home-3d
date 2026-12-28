# 教会山东南湾

在飞屋里沿海湾向北走，较浅的砾带、裸土断坎和草坡依次出现在左侧。纯地形的旧版把这里画成暗色陡岸。此轮恢复变宽与变窄的砾带、水线附近的湿砂以及草坎缺口。海平面沿用原场景的零米基准，局部白沫按入射波和近岸水深衰减。

## 证据和边界

- [逐项原始链接、作者、许可及用途](sources.json)与[原北岸标定](../north19/sources.json)一起使用。Porter 等人的 [ArcticDEM 2 m](https://doi.org/10.7910/DVN/C98DVS) 沿用八期平移量和匹配质量筛选。每个高程节点要求至少四期与中心值相差低于 1.15 米，保留组的绝对中位差低于 0.46 米。近水的残差采纳还要通过 2023 年 7 月 11 日、8 月 13 日两期 Sentinel-2B 红色通道筛选。两期卫星像素间距 10 米，只筛潮湿范围，不能定位每块石头。Contains modified Copernicus Sentinel data (2023).
- 冰岛自然科学研究所 1991 年 7 月 22 日 7654、7655 两张黑白航片通过[已解算矩阵](../north17/cameras.json)投到地表。局部亮度差和变化朝向约束草坎与砂带，颜色和矿物颗粒仍需估算。1975 年 7726 航片仅校验。对岸 Sergei Gussev 的 166、168、170、172、178 及 Joe deSousa 的 97 只比对岸线和影调，本轮没有从这些照片向游戏写入像素，也没有新增高斯。原作另在其他区域使用时，以各自的材料说明为准。
- 范围限定在 E380–790、H−1–18 米。目标海岸在 N900 左右已穿过东界，北侧高坡和山肩不动。南端原来已有半米网格的地方只补材质。两块 1 米网格分别覆盖 E524–684、N428–748 和 E684–788、N608–944。草坎上方按[既有步道](https://www.openstreetmap.org/way/174192948)放缓一米级起伏。旧海岸四米台阶在两期影像支持处做局部平滑，有 87 个一米节点跨过水面，陆地与水面连通分量未增加。潮位、浪况、碎石分布和详细冲沟外形没有逐项实测。
- 几何偏移量步长 1.25 厘米，材质为四个各 5 位的覆盖值。位数和三角网格间距描述的是存储与渲染精度。[检查结果](checks.json)里 3,087 个有效一米点由相邻二米点插值得到，拟合输入的平均绝对差由 0.346 米降到 0.158 米。这个数字只反映对输入面的贴合。两张同日航片的亮度秩相关为 0.932，异年影像为 0.378，潮位、阴影与岸线变化均会影响结果。

## 运行时

[地面模块](../../../../web/iceland/ground.js)让碰撞与渲染读取同一组偏移。两块细网格相接的凹角共用原网格的一块三角形，第二次切分沿第一次生成的末端小三角形走。新增[岸段模块](../../../../web/iceland/bight.js)只给相交网块添加砾带、草坎、草皮和局部明暗属性。水面沿用西侧河口的采样器，红色通道保留原河口，绿色通道用东南岸局部坐标存储水深。浅水中按波头和水深生成断续白沫。贴地碎石由确定性分布生成。

## 本地复算

先准备 [north17](../north17/sources.json) 里的三组 2 米栅格（DEM、质量掩模和匹配标记）、两幅 1991 航片裁块、1975 原片和 north19 对应的正射输入。脚本使用现成缓存，不自行联网。需安装 numpy、scipy、opencv-python、rasterio，画面对照还需 ffmpeg。在项目根执行，写入新的临时目录。

```sh
export R="$PWD" B="$PWD/scripts/iceland/reconstruction"
export K=/tmp/ai-runs/home/kirk-real I=/tmp/ai-runs/home/iceland
export A="$K/refs/north17" N19_CACHE="$K/refs/north17"
export PYTHONPATH="$B:$B/north19" PYTHONDONTWRITEBYTECODE=1
out=$(mktemp -d "$K/bight31-check.XXXXXX")
cd "$out"
python "$B/bight31/profile31.py"
python "$B/bight31/rebuild.py"
cmp runtime/bight.json "$R/web/iceland/bight.json"
node "$R/tests/iceland-bight.cjs"
```

`profile31.py` 生成局部观测缓存，换原料后先重新生成。`rebuild.py` 仅向当前目录写入数据和诊断。`INSPECT=1` 可另存检查图。重建还依赖当前项目地形，与后续改动不兼容时应核对相应文件版本、配准矩阵和坐标源。

## 同角度检查

`poses31.py` 写入原照片裁切、六个实景机位和三条近岸航线。若两份独立游戏离线包的绝对路径已赋给 `BEFORE`、`AFTER`，在上面的临时目录继续执行。

```sh
python "$B/bight31/poses31.py"
export EXTRA="$out/poses.json" WIDTH=1280 FLOW=1
views=lens166,lens168,lens170,lens172,lens178,lens97
HEIGHT=288 node "$R/scripts/iceland/survey.cjs" "$BEFORE" lens-old still "$views"
HEIGHT=288 node "$R/scripts/iceland/survey.cjs" "$AFTER" aligned still "$views"
python "$B/bight31/compare.py" aligned
HEIGHT=720 SECONDS_PER=4.5 node "$R/scripts/iceland/survey.cjs" "$AFTER" motion motion sweep,breaker,lowAir
```

`verify/aligned-172.jpg` 等依次是实拍、旧版、新版，局部裁图含原作，仅用于比对。相机投影按旧水线展开，两段取样带分别在水线上方约 1–3.25 米和 9.5–15.75 米。`compare-aligned.json` 各行依次给出砾带、坡地、水面亮度，砾带减坡地亮度，局部高频均方根，以及最强水线梯度相对旧基准的垂向偏移。阴天 166、97 现场光照较暗，游戏仍偏亮。实拍的波色、建筑外观和草色应另行核对，不能用带间明暗差代替整体画面验收。
