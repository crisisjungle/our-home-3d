# Hálsaból 林缘的白色围栏

本轮仅改 [gardens.js](../../../../web/iceland/gardens.js)。原来那排 30 根棕桩从木屋后方斜过光坡，既低于照片中的林带，也挡错了方向。根据实拍将其重排为贴近林缘、疏密不均的 58 根浅桩。每根桩在地表上采样，周围使用现有草叶模型，飞行碰撞跟随桩顶和最高一股铁丝。末端可能与第二排木桩重叠，到能判断为同一排的位置为止。

## 判断依据和局限

- [Paolova97 的山脚实拍](https://commons.wikimedia.org/wiki/File:Monte_Kirkjufell_(Luglio_2024).jpg)，2024 年 7 月，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。相机东西、南北位置取照片定位，地面以上按 1.65 米估计。原图宽 4,032 像素。用现有山形的 779 个天际线方向估计航向、俯仰、滚转和焦距，竖向误差中位数 3.44 像素，90 分位 21.31 像素。误差主要在右侧山肩。相机方向以山形拟合为准，未锁定手机的方向读数。
- 沿图中浅桩记录 52 个候选点。向地形发射视线，参考可见桩高和相邻方向，按局部东坐标估计北坐标。在 E −34、−20、−9、11、27、42、65 米时分别用 N 687.6、689.8、695.6、704、710、716.1、725 米限制走向，拐点后沿可见部分单独拟合。前 43 个点能追踪至同一排，最上方 9 个缺少清楚的走向依据，未接入。桩脚投影和候选点之间的二维误差中位数 2.76 像素，90 分位 6.71 像素。与旧围栏在画面横向重叠的 40 个点上，竖向偏差中位数由 65.92 降到 2.73 像素。这些是参与拟合的点，不能代表独立检验或实地定位精度。
- [屋主 14 号](https://www.halsabol.is/assets/images/Gallery/pic14.jpg) 和 [02 号](https://www.halsabol.is/assets/images/Gallery/pic02.jpg) 分别摄于 2015 年 6 月和 2016 年 7 月。从游乐架和西屋旁均能看到上坡栅栏。西端约 15 根桩依这两个角度、坡形和现有林带估算，横向间隔、桩高、钉扣和铁丝股数并无逐根实测。[01 号](https://www.halsabol.is/assets/images/Gallery/pic01.jpg) 右侧还可见一段向摄影者接近的桩列，未能证明它与这排相连，也没有复原未确定的下坡延伸。
- 2018 年 6 月 26 日照片 #98、#99、#100 可见两根带横臂的高杆。使用两屋屋脊相对位置做局部对齐，在图 #99 横臂方向取 N 140 至 520 米作为排查范围。沿这两束视线投影后，落入 #100 的横臂附近。与 2024 年 #36 和 [2026 年 0806、0809](https://www.grundarfjordur.is/is/stjornsysla/baejarstjorn/fundargerdir/allar-fundargerdir/skipulags-og-umhverfisnefnd/724#2610005) 对照，未辨识出对应的横臂和连续杆身。#99 与 #100 的拍摄位置接近，坡面也遮挡杆脚，上述距离只是搜索区间。无法据此确认杆位、用途、是否拆除、是否改为埋地或工程年份。现状场景保留有依据的矮桩和路侧设施，未补旧高杆。
- 屋主旧照中已经有低矮植被。低处深色林带和坡上破碎灌丛的差别在 2026 年两张航拍中仍然明显。保留靠白楼的密林及院落开口。坡上小灌木增加分枝和亮梢，原石块随地势降低、带有断面和苔斑。保留原来随机序列、树根和岩块中心，更新枝端摆动的防穿范围。没有林木栽种日期和逐块岩石实测。影像、作者、许可和原图校验值见[来源表](sources.json)。

## 复核

在[木屋复算](README.md)同一外部目录中执行。`OUT` 指现有外部输出目录。`post-check.cjs` 无须照片。`pasture.py` 需要 `refs/field13/originals/g141.jpg` 原图。[候选点](slope-marks.json) 的每行依次为桩脚的横坐标、桩脚纵坐标和桩顶纵坐标。`utility` 记录三张裁切图的宽度和以屋面为参照的像素平移量，只用于测量。游戏中没有按相机改变场景。

```sh
L="$R/scripts/iceland/reconstruction/log22"
node "$L/post-check.cjs" "$R" "$OUT/stakes.json"
python "$L/pasture.py" "$OUT/stakes.json"
EXTRA="$L/slope-views.json" FLOW=0 WIDTH=1312 HEIGHT=656 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/check" still pasture141,stakes141,broad141,owner14,owner02,earth,gateEnd,frontEdge,post,blade,stainNight,west141,owner01,owner15,eves36,eves99,eves100,farm806,farm809
EXTRA="$L/slope-views.json" FLOW=0 SECONDS_PER=2 WIDTH=1080 HEIGHT=540 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/movie" motion skyrow,under,pale,rock,pelt,downwind,plains,duskPost
```

合入前基线用同角度、同光照和同一运行器复飞。木桩最浅埋入约 12.3 厘米，最低铁丝离地约 27.6 厘米。1,998 个草根的顶点锚定误差不超过 0.011 毫米。67,140 个枝梢顶点加上东西向最大 4.6 厘米摆幅，飞行上界最少仍高约 2.86 厘米。7,584 个新石面顶点未超出防穿上界。这些是模型内部的一致性检查。
