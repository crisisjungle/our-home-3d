# 教会山东南山肩

本次只在 E255–282、N1350–1416 内修正短肩的高度。坐标为本项目局部东、北、上，单位米。海拔接近 430–460 米。这里缺少连续的立体观测，照片共同约束可见轮廓，轮廓之后的高程仍是估计。没有更换材质、添加高斯、修改飞行逻辑或把照片设为背景。

## 依据与边界

- [来源和哈希](sources.json) 列出 18 幅对照图。8 帧出自 Caio Cezar 的 Pexels 航拍 34476928、34476925、34476920、34476924。其余包括 Mustang Joe 与 Joe deSousa 的 CC0 陆地照片、Sergei Gussev 的 CC BY 2.0 海湾照片及 David Yarian、Emily Bei Cheng 和 Jozef Vacval 的参考照片。仅用源片对照、提取轮廓和核对相机。包内不含这些原图或原视频。Jozef Vacval 的拍摄方式未单独核实，按高机位处理。
- 6 个正向机位进入拟合。7 个留出机位不参加拟合，用于各版筛查，其中 34476924 两帧来自整段留出的航拍。其余留出帧与拟合帧可能属于同一航次，不能把像素样本当成独立测站。另有 5 个保护机位参与约束，避免向已较准确的方向凸出。同一机位在修正前后保持相机、光照与时间一致。
- [north17](../north17/README.md) 八期 ArcticDEM 条带配准结果中的 63 个有效格点中心均保留原有高度，原格值与卫星值的差异也一并保留。山顶 E238、N1452 维持 463 米。原有 0.5 米网格上的 5,446 个顶点发生变化，最大上调 7.44 米。外边界保持不变，6 厘米的增量编码间隔不代表测量精度。
- 流程先沿原有山体轮廓的法线测量实拍与渲染的边缘距离，扣除周围山脊的部分配准偏差。目标高度场用高斯径向基表示，按六幅图的投影轮廓和梯度、曲率惩罚共同优化。其后在 0.5 米格网上限制反向陡坎、保护方向的轮廓和相邻峰顶高度。拟合与观测误差见 [算法](profile_fit.py) 与 [对照数据](comparison.json)。
- [浏览器检查](control.json) 在带 1 米边界的区域查 15,776 个原精度三角面。内部开边 0，三角面重心与碰撞面高度差最多约 4 × 10⁻¹³ 米。此值只说明渲染和碰撞一致。原石块抽样高度的 7,315 个网格点全部相同，放置高度跟随修正后地形。

## 误差

按 1600 × 900 坐标衡量峰顶右侧原地形海拔 428–458 米的轮廓，单位为像素。使用固定测线、相同的高斯平滑和 Sobel 边缘峰值，沿法线每 0.5 像素扫描一次。表中为原始绝对偏差，未从统计中扣除相机系统偏差。

| 分组 | 测线 | 中位数 | 90 分位 | 平均绝对误差 |
| --- | ---: | ---: | ---: | ---: |
| 6 幅拟合 | 278 | 9.5 → 3.5 | 13 → 8.5 | 9.626 → 4.207 |
| 7 幅留出 | 274 | 9.5 → 4.5 | 12.5 → 7.85 | 9.239 → 4.659 |
| 5 幅保护 | 374 | 1 → 1 | 3 → 3 | 1.322 → 1.317 |

留出集里，完整保留的 34476924 两个机位各有 5–5.5 像素中位偏差。山顶与短肩的相接处还有轻微凹口，个别边缘会受日照、遮挡和人物轮廓影响。不能由此判断山体达到了某一米级绝对精度。

## 复算

在项目根目录运行，版本及输入哈希见 [control.json](control.json)。Python 3.12、NumPy 和 SciPy 用于高度求解。可选的原始高程核对需要 rasterio，对照照片测线需要 OpenCV。

```sh
D="$PWD/scripts/iceland/reconstruction/shoulder"
O=/tmp/ai-runs/home/kirk-real/shoulder-replay
python "$D/rebuild.py" --out "$O" check
python "$D/rebuild.py" --out "$O" all
```

`check` 读取现有地面和 [south-shoulder.json](south-shoulder.json)，过滤已安装的同名层后仅在内存里叠加一次。`all` 还会从 [samples.json](samples.json) 的六组拟合、五组保护测线重新求解，并逐点比较量化结果。可加 `--pgc /path/to/pgc/consensus.tif` 核对 north17 生成的有效格点。跨平台 BLAS、优化器或压缩库版本可能带来舍入差异。

[validation.json](validation.json) 每行依次为像素位置、单位法线、实拍及两版现场截图边缘沿法线的偏移量。[views.json](views.json) 与 [tracks.json](tracks.json) 可传给项目的浏览器巡检脚本。准备好两份只差本修正的预览页后执行下列命令。重新调色后的阴影也会影响阈值和边缘位置。

```sh
C="$PWD/scripts/iceland/survey.cjs"
for rev in before after; do
  keys=$(node -e 'console.log(Object.keys(require(process.argv[1])).join(","))' "$D/views.json")
  EXTRA="$D/views.json" WIDTH=1600 node "$C" "$O/$rev/preview.html" "$O/$rev" still "$keys"
  EXTRA="$D/tracks.json" WIDTH=1280 SECONDS_PER=5 node "$C" "$O/$rev/preview.html" "$O/$rev-motion" motion shoulderSlope,shoulderCross,shoulderBack
done
python "$D/compare.py" "$O/before" "$O/after" --out "$O/observations.json"
```

使用 `--references /path/to/references` 可复读 [sources.json](sources.json) 中 reference_sha256 对应的 1600 × 900 裁图。原始测量不要求重新分发裁图。[instrument.js](instrument.js) 可插在巡检脚本的 `p.setDefaultTimeout(24000)` 前，在首帧后检查 `window.samplerBudget().check`。三条同轨巡检是独立观察相机，不能单独证明驾驶和室内视角已通过验收。

