# 泰恩圣母教堂与学校通廊

[老城广场的泰恩圣母教堂](https://prague.eu/cs/objevujte/chram-matky-bozi-pred-tynem/) 藏在东侧骑楼后。城市场景沿用 IPR Praha 的双塔和教堂外壳，从 Staroměstské náměstí 604/14 穿过泰恩学校、小院和三级台阶到西门。近门后可以选择进堂，单独加载三廊内景。路线与室内不含钟塔楼梯、管风琴楼座或祭衣间的自由步行。

## 入口与高程

- [entry.js](../../web/europe/tyn/entry.js) 的 `openPassage(meshes,header)` 在布拉格模型的 `prepare` 阶段调用，仅裁剪 IPR 79966 两道挡住通路的学校墙。保存其余立面、所有屋面、材质编号与属性。学校 ID、模型坐标或建模批次调整后，需重跑入口检查。
- `await passage(prague.ground)` 生成骑楼、通廊、内院与西门。西门局部原点在主城平面 [777.05, −127.30]，偏航 atan(0.313)。`path` 包含 10 个世界坐标折点。`approach(x,z)` 返回可踏地面世界 Y 或空值，`obstacle(x,z)` 拦截露天餐桌、菜单架、花箱、遮阳篷支柱与门前两株盆栽。`passage-light.js` 按拱顶深度、两个出口和门洞相对方位给墙面与地坪独立计算环境光。
- [Přes Bariéry 西门实测](https://presbariery.cz/cz/kultura/kostely/item/9370-kostel-matky-bozi-pred-tynem) 给出三级踏步，每级高 17 厘米、进深 32 厘米，梯段净宽 2.65 米，门槛高 4 厘米。院内地面在门前 Y=8.10，顶步为 8.61，门槛为 8.65。实景木门的闭合状态来自照片。骑楼墙面、店面、遮阳篷、招牌与铺地取自不同年份，餐位和花箱会随经营季节变化。
- [walk.js](../../web/europe/tyn/walk.js) 为广场至门口的自动视角提供运动曲线，接入 `pilot.js`。直接打开 `?go=tyn&view=12` 可检查整段。路口燕尾、柱旁净空、地面坡度和通廊曲率有按实景估读的部分。

## 604/14 校舍外墙、屋顶与铺路石

- [school.py](../../scripts/europe/tyn/school.py) 取 IPR 79966 临街端点之间约 19.87 米作比例尺，保留测绘的两片坡屋顶。幕墙上的九道圆拱单独建在屋脊前。输入包括 [VitVit 的 SN Týn 5](https://commons.wikimedia.org/wiki/File:SN_T%C3%BDn_5.jpg)、[SN Týn 4](https://commons.wikimedia.org/wiki/File:SN_T%C3%BDn_4.jpg) 及 [Björn S. 的长焦正面](https://commons.wikimedia.org/wiki/File:Prague_16.07.2017_T%C3%BDnsk%C3%A1_%C5%A1kola_(35983183184).jpg)。初始镜头焦距从 EXIF 读取，按 [E-420](https://www.dpreview.com/products/om-system-olympus/slrs/oly_e420/) 与 [EOS 600D](https://ph.canon/en/support/6200098100) 的成像面折算。三张照片共同调整相机、镜头畸变、窗角、四个拱尖和球顶相对位置。前两张相隔约一分钟，另用花箱和菜单架的十组对应点估地面距离。
- 拟合图宽依次 1,000、1,000、1,224 像素，建模点的投影均方根偏差依次 1.32、1.09、1.11 像素。各图留出 7、8、8 点分别检查，偏差 2.11、1.35、1.78 像素。同一构件会在另一张图中用于建模，留点结果只反映投影一致性。
- 在 [2011 年侧面实拍](https://commons.wikimedia.org/wiki/File:T%C3%BDnsk%C3%A1_%C5%A1kola-Old_Town_Square_(Prague).jpg) 及 [2023 年 3 月 10 日老市政厅高处视频](https://www.storyblocks.com/video/stock/prague-czech-republic-czechia-10-mar-2023-prague-old-town-square-staromestske-namesti-in-prague-featuring-a-traditional-market-and-the-imposing-church-of-our-lady-before-tyn-352561350) 第 9.70 秒，用每幅 32 个非球顶位置反求相机后再检验 9 个球顶。分别在宽 940、640 像素时偏差 3.68 和 2.02 像素。对应浏览位置为 `tyn` 第 33 至 37 号。照片对照使用矫正过的镜头。视频只保留出处和测点。
- [school.js](../../web/europe/tyn/school.js) 生成石球、拱顶、百叶、窗框、圣母子壁画与油灯。横向铁件和旗杆以 2017 年无旗的照片为准。[terrace.js](../../web/europe/tyn/terrace.js) 按 2012 年摆法安排餐桌、花箱和可步行间隙。两排雨篷的纵深由两角度交会求得。近侧两株树冠用各自照片上的枝叶取样，树形、桌椅细节与背面按遮挡关系估计。
- [Hotel Páv 手册第 3 页](https://hotel-pav.cz/files/PDF/prague-castle-walk.pdf#page=3) 左上角照片可见铺地两条深浅交替的边带与中间五个花心。先由 653 × 435 工作图上 17 个建筑标记定位，再以正射图上的五个间距和街面六处接头联合调整。墙面标记的均方根偏差为 3.39 像素，接头为 0.98 像素。重复单元每段 1.35 米，五段合计 6.75 米。只用墙面调整再延伸到地面会高估间距约 25%。石块大小、深浅及缺失的边界是估算。手册图片未放进漫游。

## 旧城广场东侧

- 603/15 白独角兽之家按 [southRow](../../web/europe/prague/southRow/) 维护。第 38、39 号机位看四面山墙和采莱特纳街转角。骑楼中的三角面按开口裁切，原市政楼体的后部仍在。餐厅启闭、伞位和招牌在各个年份并不相同。
- 605/13 石钟之家参照 [GHMP Zvon](https://www.ghmp.cz/budovy/ghmp-zvon/)、[美术馆手册](https://www.ghmp.cz/wp-content/uploads/2024/08/dkz_web.pdf) 第 2–4、9 页及[平面图与五张实拍](../../web/europe/prague/stoneBell/CREDITS.txt)。表现修复后保留浅石和深色旧石的外立面。范围只到 IPR 79642 西北角塔。照片中空着的壁龛保留空龛。40–44 号为实景对照，45–49、54–58 号近看窗花、石钟、板岩、小天窗和巷窗。第 53 号用 [P. Hughes 2022 年的照片](https://commons.wikimedia.org/wiki/File:Prague_-_Kinsk%C3%BD_Palace_(2022).jpg) 同时检验与金斯基宫的关系。
- [bell.py](../../scripts/europe/tyn/bell.py) 估计 2005、2012 和 2017 年的相机。117、118、95、94、115 五幅工作图宽依次为 800、800、800、1,600、700 像素。分别用 30、30、26、23、24 个标记拟合，再各保留 5 点，检查点的均方根误差依次为 3.06、5.60、2.09、3.03、1.78 像素。跨图可能观察同一实体。局部投影误差不能推作整栋建筑的实测精度。
- [bellSurvey.py](../../scripts/europe/tyn/bellSurvey.py) 从市政三维摄影测量提取屋顶切面。四坡顶按平面相交确定，顶脊约 3.71 米。西坡保留约 16 × 14 厘米的板岩投影节距，沿坡长约 15.6 厘米。窗框被遮住的坡面以及其他朝向按同屋面补。用 [bell-louvres.py](../../scripts/europe/tyn/bell-louvres.py) 将 24 个屋面观测反推到三处突出框面。取窗框约 74 × 54 厘米、开口约 49 × 19 厘米。每米 100 像素的西坡投影拟合偏差为 0.94 像素，进深及倾斜受先验值约束。
- [head.js](../../web/europe/prague/stoneBell/head.js) 建造前墙六个有进深的石窗头。每个下层截面有 17 个透孔，上层 11 个。三叶的朝向、两侧小圆花与弧边三角按照片分开，铅条与主竖梃单独生成。检查三角剖分的面积是否等于轮廓减去全部孔洞。图册是辨认构件的依据，孔形以现状照片为准。
- [bellSide.py](../../scripts/europe/tyn/bellSide.py) 把 2012、2017 年临巷斜拍回投到同一面墙，估计三扇分开的石竖窗、两处盲窗与下层铁格窗。另取 2005 年照片比较五个拱尖，平面偏差中位约 0.20 米。斜视角造成的进深敏感性较大，平面内缩 5 厘米会使横向估读的中位数改变约 10 厘米。巷口两层窗下的颜色以墙面取样估计。围挡和露天展板不固定。
- 59、60 号看泰恩学校和露台。[cafe.json](../../web/europe/tyn/cafe.json) 与 [cafe.js](../../web/europe/tyn/cafe.js) 共用 14 张桌子、28 把椅子的坐标。相邻座椅中心至少约 60 厘米。以各椅前 36.6 厘米处的市政坡面校正脚底和座位。[seated.py](../../scripts/europe/seated.py) 沿用 [HSRD-100](https://huggingface.co/datasets/digitalrealitylab/HSRD-100) 模特，分别处理膝、髋、足部与衣物，检查桌面和座垫交接。十名在座顾客含同一模特不同衣色。露台外增设约 105 米长的散步路线及驻足组。人物分布、停留和交谈姿态为模拟，未记录原片中的个人。
- 三根灯柱取 MHMP 103962–103964。[six-globes.py](../../scripts/europe/tyn/six-globes.py) 由 SN Týn 4 和 5 校验灯臂与玻璃球，后两灯的球心标高相对当地地面约为 4.11 与 4.09 米，模型三盏均采用 4.101 米。没有为消除不同拍摄机位的位置误差平移市政灯杆。

### 广场花铺石与灰色车道

- [eastSquare.js](../../web/europe/fabric/eastSquare.js) 以灯柱 103964 为原点，沿街向南为 u，向西进广场为 v。两次成像上九条深色带的中心纵向偏差中位约 7.3 厘米。南段重复节距 5.405 米，深带约 1.18 米宽，里外两道边带反色。宫殿前五道横带另定宽度。铺装跨到实墙脚下，避免把正射图上的檐口红瓦投到巷口。
- [square.py](../../scripts/europe/tyn/square.py) 以 2023 年 3 月 10 日的高处镜头作复查。先用第 9.70 秒校舍 41 点反向跟踪，结合石钟之家、603 窗列和灯位再估相机。5、5.5、6、6.5、7、7.5 秒采用同一光心、同一焦距。640 × 360 工作帧上各 52–73 点的拟合偏差为 1.86–2.21 像素。隔帧选择三条横带参与拟合，另 45 处带心检查的沿街绝对偏差中位从 0.438 米减至 0.046 米，最大约 0.347 米。此数只衡量纵向带心，各相邻时刻并非独立测绘。第 50、51 号取 6.5 秒和 5 秒，第 52 号看近景。数据保存在 [square.json](../../scripts/europe/tyn/square.json)。
- 东侧五处石块和井盖取 [Tilman2007 的 2017 年原图](https://commons.wikimedia.org/wiki/File:Praha_1,_Starom%C4%9Bstsk%C3%A9_n%C3%A1m%C4%9Bst%C3%AD_605-13_20170809_002.jpg)，经地面单独配准后再重复使用。露台光照由桌椅、绿植、篷布及实际地面上的 48 个方向积分。遮蔽图存放在 eastSquare.webp 的透明通道。不能把这张图当普通不透明纹理压缩。
- [square-centre.py](../../scripts/europe/tyn/square-centre.py) 提取广场中央铺石。5 厘米格网上在取样区内计 1,338,107 点。1,144,746 点取 2026 原位置，103,454 点取 2023 同一位置，89,907 点两次受遮挡，用近邻石材补齐。像素覆盖率只反映该片区的基底影像来源。地面经照度校正，近处石缝经纹理加密，未逐石原位复测。胡斯纪念碑、圣母柱台阶、铜线与道路边带另处理。
- 街面共用 1,536 × 4,096 纹理。前 2,304 行为全城小样，接 512 行露台及铺地取样，末 1,280 行为广场中央。改动尺寸要联查 streets.js、eastSquare.js、knights.js 与 place/edges.js。市政与照片许可见 [fabric/CREDITS.txt](../../web/europe/fabric/CREDITS.txt)。

## 内景比例

[堂区平面与艺术品索引](http://tyn.cz/cz/index.php?modul=virtualni-prohlidka) 提供了祭台、柱列和东端小堂的相对位置。[查理大学 Peroutková 论文](https://dspace.cuni.cz/bitstream/handle/20.500.11956/40268/BPTX_2010_2__0_286546_0_109689.pdf?isAllowed=y&sequence=1#page=84) 第 83 页图 2、3 用于核对平面及四道门。以布拉格 IPR 外墙、[步行手册第 3 页](https://hotel-pav.cz/files/PDF/prague-castle-walk.pdf#page=3) 的 30 米净高和教堂实拍确定比例。没有取得完整的室内实测剖面，窗高和拱肋、祭坛纵深、雕刻背面及地砖间距保留估算。

[plan.js](../../web/europe/tyn/plan.js) 以西门地面为局部原点。向东为 +X，向南为 +Z，每单位一米。堂区 860×1200 平面上的像素 (u,v) 换算为 X=(1124−v)×0.05290、Z=(u−390)×0.05085。

|构件|模型坐标或尺寸，单位米|
|---|---|
|西侧楼座、四对自由柱与东端柱轴线 X|9.205，15.606，22.800，30.100，37.189，44.489|
|中殿净宽、两侧柱轴线 Z|9.509，±5.568|
|两侧廊内外边界离轴距离|6.712 至 13.323|
|主拱与侧廊拱顶|中殿起拱 25.957，顶高 29.995。侧廊顶高 15.794|
|东端后殿 X|55.333|

[内景入口](../../web/europe/tyn/index.js) 的 `await interior()` 返回 `group`、`ground(x,z)`、`canWalk(x,z)`、`piers`、`views`、`update(time,night,camera)` 与 `dispose()`。12 个视角连接中殿、主祭坛、两条侧廊、讲道坛、第谷纪念碑、管风琴和东端小堂。游客步行区以栏杆和座席为界，沿侧廊可到达东端小堂。中殿上部为重建后的筒拱与月窗，两侧保留交叉拱肋。第二枚顶饰只复原了影片可辨的多瓣外框和色带，未猜测中心纹章。

主祭坛、受难祭坛和管风琴以各自实拍原图的像素坐标描轮廓，再分离后板、柱身、人物浮雕与镀金部件。第谷肖像由历史插图形成浅浮雕，黑色墓石和铭文另用实拍。部分柱头雕塑共用有照片可查的可见面。教堂沿侧墙的画像、器物、饰纹、桌花和近景几何仍有简化，不具备逐件实测精度。

## 影像核查

- [捷克电视台《Toulavá kamera》2021 年 3 月 7 日](https://www.ceskatelevize.cz/porady/1126666764-toulava-kamera/221562221500010/) 的 03:53、04:08、04:13、04:23、04:28、04:43、04:53、05:03、05:08、05:13、05:33、05:38、05:43 分别用于检查洗礼池、受难祭坛、路加祭坛、两件拱顶饰物、第谷墓石和立碑及西廊管风琴。对应检查图以秒数命名。近摄和仰视只用于比照，部分相机位于游客范围之外。
- [Uoaei1 中殿横幅](https://commons.wikimedia.org/wiki/File:Praha_T%C3%BDn_Church_Interior_02.jpg) 与 [竖幅](https://commons.wikimedia.org/wiki/File:Praha_T%C3%BDn_Church_Interior_01.jpg) 的许可均为 CC BY-SA 4.0。以 500 像素宽为基准，焦距分别取 368.969 和 556.863 像素，主点分别为 (250,259.75) 和 (250,617.27)。`verify.cjs` 的 `calibration()` 使用平视光轴和偏心投影，`nave-12.jpg` 与 `nave-13.jpg` 可直接比对。在 500 像素宽的实拍和同幅截图上人工标记窗尖、天使、主祭坛两肩、石碑、立像托台、桌面等位置。横幅 14 点两维距离中位 3.18 像素，均方根 6.88 像素，最大 13.93 像素。竖幅 19 点分别为 3.61、6.31、12.21 像素。相机是图像估计，不能据此推断建筑总体的测量误差。
- [来源与许可](../../web/europe/tyn/CREDITS.txt) 包括外墙、历史文献、入口测量、两段广场短片和再利用图像的署名。只将许可开放的局部图片做成贴图。电视及素材网站的影片仅用于视觉比照。

## 重建与检查

在项目根运行。Python 需要 Pillow、NumPy、SciPy、OpenCV、curl。渲染需要项目内的 esbuild、Three.js、playwright-core 与本机 Chrome。遮蔽生成器复用圣维特的 C++ 射线采样器，室内窗户、采光权重和采样点独立计算。

```sh
cache=/tmp/ai-runs/home/europe/tyn
export PYTHONDONTWRITEBYTECODE=1
mkdir -p "$cache/photos"
python3 scripts/europe/tyn/textures.py "$cache/photos"
python3 scripts/europe/tyn/school.py "$cache/.."
node scripts/europe/tyn/light.cjs 64
node scripts/europe/tyn/verify.cjs --survey --compare --album
node scripts/europe/tyn/verify-entry.cjs
```

工作缓存根记作 `$cache/..`。复算广场时还需在 `zvon/` 放入 z117-1920、z118-1920、z115-960、z94--1、z95--1 的 JPEG 原图，后两张为原尺寸。平面图和 2005 年照片不作墙面取样。依次运行下列步骤。街面提取依赖已有布拉格市政缓存，行人依赖已校验的扫描原包。视频复查需相同的 640 × 360 L3 参考帧，`l3-10.jpg` 对应 5.0 秒，`l3-19.jpg` 对应 9.5 秒，校舍单帧为 `tyn/videos/l3_09.70s.jpg`。只有相机和数值随源码提供。

```sh
root=$PWD
work=/tmp/ai-runs/home/europe
python3 scripts/europe/tyn/bell.py "$work"
python3 scripts/europe/tyn/bellSide.py "$work"
python3 scripts/europe/tyn/bell-louvres.py "$work"
python3 scripts/europe/tyn/six-globes.py
python3 scripts/europe/seated.py "$work/scans"
(
  cd "$work/prague" || exit 1
  python3 "$root/scripts/europe/tyn/bellSurvey.py"
  python3 "$root/scripts/europe/tyn/square.py" imagery
  python3 "$root/scripts/europe/tyn/square.py"
  python3 "$root/scripts/europe/tyn/square.py" stones
  python3 "$root/scripts/europe/tyn/square-centre.py"
)
```

- [plates.json](../../scripts/europe/tyn/plates.json) 记录原片网址、校验和、摄影作者和四角透视采样框。缺少本地照片时按原地址获取并校验。版本不符时需要重新检查元数据和取样点。图集脚本同时生成 `CREDITS.txt` 与 `photos.js`。可加 `--output "$cache/rebuilt"` 先验证临时副本。
- 内景几何或图集分批变化后需重新生成 `indirect.bin`。每个顶点按 64 条射线估算环境遮蔽，另记窗光权重以随日夜变化。哈希、顶点数不合时运行时回退到基础照明，测试会失败。
- 测试结果在 `$cache/qa`。内景检查连通性、1.63 米眼高截面、表面属性和索引、24 处位置各六个方向的背景漏光。入口检查布拉格实际墙面裁剪、8.5 厘米间距的通路采样、花箱碰撞与 13 个视角。入口场景与内堂分开渲染，不覆盖整城行人互动或物理设备上的实际帧率。

2026 年 12 月 20 日校舍检查生成 54 项来源的 128 个局部贴图，共六张图集。校舍、通廊和院内有 103,801 个三角面，学校 10 个原始三角面需要裁剪。通路未出现断层或挡住眼睛的障碍。12 月 19 日内景检查记录有 367,391 个三角面，59,411 个可连通的 10 厘米网格单元，12 个观赏机位全部可达。144 帧六向检查未检出露底。
