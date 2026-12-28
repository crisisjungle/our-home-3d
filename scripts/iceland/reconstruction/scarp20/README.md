# 北岸小径岩台和上潭侵蚀坡脚

`web/iceland/scarp.js` 从 `peat.js` 接入。`scarp.json` 保存连续岸坡、岛内浅表层、崩积石、草束起点和独立飞行净空。`scarp.webp` 是这些表面的颜色图集。材质只在新增对象上使用，保留原路面、石块、河水和房屋的测高。原岸与新表面的碰撞取较高值。岛内土径和干砾带保留半米网格及其三角剖分，在上面增加几厘米起伏。

## 素材和边界

[来源与校验值](sources.json) 记录原始照片、许可和航片范围。第 24、32、36、76、99 号图沿用 `peat_registration.py` 的局部姿态和已筛选的立体匹配。第 32、76、99 号参与本轮新颜色采样。沿用原有 `bank.webp` 和 `peat.webp` 的交界色，岛内细节来自 Náttúrufræðistofnun 2021 年 8 月 17 日的正射影像。第 100 号图只用于补检，和第 99 号图拍摄位置相近。它的相机解算利用了 99 号照片和同一个岸坡点云，无法检验绝对坐标。

坡面在东向与北向加相对高程 1.9 倍的斜坐标中拟合，沿有测量依据的岩头回折。保留原路基和突起石顶，表面在支持不足处接回旧地面。局部图像约束会随拍摄季节、施工和侵蚀变化。小块崩积石背面、隐蔽区厚度、单株草与根的分布为推估。几何高程按毫米存储，实测精度不由编码步长决定。新颜色图集和几何数据作为改编成果按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供。

## 离线复算

从仓库根目录记下 `R`，再进入已有原图、上潭测量和 Python 环境的外部工作目录。该目录含 `refs`、`work`、`venv`，还需 `peat_registration.py` 产出的 `surface.npy` 和 `align.json`。若它们不在默认的 `work/peat` 下，将 `PEAT_WORK` 设为实际目录。运行时网格及现有标定依赖与上轮一致。脚本不下载权重和影像，不修改仓库资源。

```sh
R="$PWD"
cd /tmp/ai-runs/home/kirk-real
B="$R/scripts/iceland/reconstruction"
L="$B/scarp20"
export PYTHONPATH="$L:$B"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
export SCARP_WORK=work/scarp20
node "$L/probe.cjs" "$SCARP_WORK"
venv/bin/python "$L/scarp.py"
venv/bin/python "$L/color.py"
venv/bin/python "$L/compile20.py"
cmp "$SCARP_WORK/out/scarp.json" "$R/web/iceland/scarp.json"
cmp "$SCARP_WORK/out/scarp.webp" "$R/web/iceland/scarp.webp"
venv/bin/python "$L/check.py"
```

- `probe.cjs` 从当前已安装的场景读取测量网格。`scarp.py` 只使用旧 T、E、K、R 地面和 D 道路作支承。`color.py` 剔除不可见面，`rubble.py` 与 `chips.py` 闭合并展开石块。`plants.py` 根据局部色调和坡向选择草束着生处。`compile20.py` 导出运行时资产，默认目录为 `SCARP_WORK/out`。可另用 `SCARP_RQ` 指到独立的输出目录。
- [本轮复算记录](results.json) 保存新资产校验值和合入后的抽检。云数据校验取 `surface.npy` 前四列的连续小端 float32 字节。输出已用同一环境复算并逐字节比对。在同一场景中修改道路或石块时应复核这些支承位置，避免旧测量失效。
- 单独运行 `check.py` 不依赖原图。它检查三档流量和新增网格，覆盖 39,000 个边界样本、309 块闭合且接地的岩石、14,296 片草的根部和 2,850,386 个飞行净空样本。道路重合区域最小净距约 0.118 米。草尖处最小飞行余量约 0.088 米。上述采样在 GPU 水波着色前进行。`tests/iceland-{peat,north-walk,roads,cascade,water,flight,crest,outlet}.cjs` 另覆盖原场景。
- [同轨镜头](tracks.json) 用于 `scripts/iceland/survey.cjs`。依次录制 `cragRail,cragOrbit,mudOrbit,mudLift,pathVisit`，每段 4 秒，1280 × 720，30 帧每秒。前后两次采用同一套相机参数。不含手动操纵，手动飞行由既有飞行检查覆盖。

