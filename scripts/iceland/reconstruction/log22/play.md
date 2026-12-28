# 儿童区的拱桥、木盖和石沟

采用 [Hálsaból 图库](https://www.halsabol.is/gallery.php) 14 号与 15 号的相向照片。原片日期分别是 2015-06-09 与 2016-07-28，路径和校验值见[来源表](sources.json)。原片仅用于本地核对位置与形状。没有将其作为材质或训练数据。两次拍摄间隔超过一年，树叶、草高、阴影位置和散落石块不作为固定同名点。

## 测量与限制

沿用屋主照片配准的镜头，图宽为 1000 像素，完整图高分别为 750、667。已有的屋脊、滑梯与秋千等控制点的重投影均方根误差约 10.1、17.4 像素。下表为使用同一批照片手选轮廓后的拟合残差，单位为像素。它反映几何对齐程度，无法独立验证绝对尺寸。

| 量测 | 14 号旧版 | 14 号新版 | 15 号旧版 | 15 号新版 |
| --- | ---: | ---: | ---: | ---: |
| 桥板一侧标记到投影曲线的平均距离 | 19.83 | 13.51 | 11.93 | 4.08 |
| 桥板另一侧 | 7.56 | 4.75 | 21.53 | 15.60 |
| 沙坑木板四角的平均距离 | 11.76 | 9.21 | 12.35 | 5.07 |

- 拱桥固定两端时拟合拱高约 0.476 米。放开两端约 0.431 米，但拟合跨度会从 2.604 米拉到约 3.40 米。保留两端和原跨度，将中点相对连线的高度从 0.296 米改为 0.453 米。实际最高处略偏上坡一侧。桥头和石阶仍按原模型。只有靠石阶的一端有露出桥面的桩。
- 木盖按 13 条横板与前后两排错位压条构造。四角取横板上表面的外缘，不计压条和盒框。保留盒框方位，盖面高差约 9 厘米。新版单角最大偏差 17.8 像素。盖板木纹沿板长，秋千踏板改为沿另一局部轴的纹理和开缝。
- 保留石沟走向。以投影中心线强行匹配两侧，部分交点会落到现有地面以下约 0.6 至 1 米。沿用原有石头位置与随机序列，按地表削出断面，补两张照片都有的低草带。石沟两头、秋千脚部和坡面仍有偏差。15 号可见的木踏板在实机中偏高数十像素，强制对齐会穿入原始地形，故保留原高度。

## 复算

`R` 为工程根目录，`HTML` 为本地打包页，`OUT` 指向仓库外的临时目录。Python 使用 NumPy 和 SciPy。[play.py](play.py) 记录图上的控制点和约束，[play-check.cjs](play-check.cjs) 对比独立生成的顶点与场景中实际网格，检查支脚、石底和净空。相机见 [play-views.json](play-views.json)。

```sh
L="$R/scripts/iceland/reconstruction/log22"
python3 "$L/play.py"
node "$L/play-check.cjs" "$R"
node "$L/solar-check.cjs" "$R"
export EXTRA="$L/play-views.json" FLOW=0
WIDTH=1000 HEIGHT=750 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/forward" still site14July,site14Sun
WIDTH=1000 HEIGHT=667 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/back" still site15July,site15Sun
WIDTH=1024 HEIGHT=576 SECONDS_PER=1.94 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/flight" motion toyriseJuly,toyarcJuly,toyunderJuly,toyroundJuly,toyslatsJuly,toyditchJuly,toywalkJuly,toyslideSun,toyaboveJuly,toyairSun
```

首轮实测 623 块沟石的底部顶点均埋入地面至少 4.49 厘米，最低飞行面相对石顶的最小余量约 0.67 米。桥中段板角下方按梁高扣除 17.3 厘米，至地面仍有约 34 厘米，属于模型几何检查。拱桥、沙坑保留碰撞覆盖，并将桥面凸起的螺钉计入顶高。儿童区 2,829 个近地采样点中，2,806 个七月投影与沿太阳方向的独立射线结果一致。
