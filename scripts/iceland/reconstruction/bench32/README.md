# 教会山南壁的九视角岩层

[秋暮天空标定](../cloud31/)复用的四条独立视频轨迹以 A、B、C、D 标记。[Caio Cezar 的 A 航线](https://www.pexels.com/video/34476928/)及 [B 航线](https://www.pexels.com/video/34476925/)提供 45 个 2400 × 1350 位姿及九帧 3840 × 2160 的局部细节。C、D 用于复飞和版本选择。它们没有进入这里的纹理合成，但也不能当成整个工程从未使用过的独立测试集。照片、DEM 和许可见[第三方材料](../../../../THIRD-PARTY.txt)。

## 从配准结果重复计算

在项目外的实拍缓存根目录运行，`R` 指向仓库。需要 `work/sfm/map/0`、`work/sfm/metric.json`、`work/cross11/raw{82,98,99}.png`、`work/caio`、`work/caio2`、`refs`。三张南坡照片使用之前确定的去畸变及方位。`grid.json` 固定本轮用作基准的地形，避免后续增加局部精度后误套旧测量。

```sh
B="$R/scripts/iceland/reconstruction"
D="$B/bench32"
export PYTHONPATH="$D:$B/cloud31:$B:$R/scripts/iceland"
export OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python -c 'from bundle32 import W, observations; import numpy as np; np.savez(W/"matches.npz", **observations())'
python "$D/control.py"
python "$D/bundle32.py" p2 --sigma .62 --free 1 --ground .236 --roof .115 --sky .226
python "$D/balance.py" matches p2
python "$D/slanted.py" p2
python "$D/fuse32.py" p2
cmp work/bench32/p2/bench.json "$R/web/iceland/bench.json"
python "$D/flight32.py" p2
```

`flight32.py` 另需 `refs/air14/data/check` 里的 C、D 特征。它输出 `work/bench32/p2-cameras.json` 用于辅助复拍，不改游戏或标准对照机位。将这些机位的两组截图置于 `qa/<版本>` 后，执行 `python "$D/compare32.py" p2 旧版本 新版本`。保留原机位的 `cloud31/check31.py` 作为主对照。

## 为什么只更新材质

- 33,195 个点、275,352 条观测，采用鲁棒光束法平差，在原有地形上增加 19,942 个高度约束。屋角、天际线、南坡岩层提供不同方向的约束。对照片 82、99 做空间分块，优化选用 592 个控制点，隔块及照片 98 共留出 1,352 个点。
- 保留岩层控制点误差中位数 3.09 → 1.29 像素，留出的两个屋角标记 6.55 → 1.54 像素，四条轮廓平均 5.32 → 3.61 像素。但 4,537 条保留观测的中位重投影误差 0.534 → 0.620 像素，3,527 个留出地形点的高度误差 0.356 → 0.416 米，高处变差更多。原始 COLMAP 模型也见过这些点。局部对齐适合采样，不宜替换整个世界的相机、高程或碰撞。
- 在倾斜的 960 × 1152 网格上重投影并检查遮挡，沿表面每格约 0.8 米。九帧消除曝光差异，418,256 格获得至少三视角支持，补小孔后有 439,578 个有效采样。仅保存分尺度的局部对比和深度位置。原图、天空、房屋与水面不写入这张图。
- `web/iceland/bench.js` 在拼缝完成后按同一世界坐标处理地形和岩架，碎石、山体高斯也用相同数据。近景自带细节，远景逐渐退回原地形。在仓库执行 `node tests/iceland-bench.cjs` 验证接缝、覆盖范围和编码。
- 独立重算的 `bench.json` 为 878,182 字节，SHA-256 `8f4e88f9313381af35e046cdd9c5245fef99069f8106497067de78394dd46fae`。以辅助相机审查，C、D 南壁区域 RGB 平均绝对误差 10.45 → 6.00，相关系数 0.481 → 0.704。这里衡量的是对应画面区域的相似度，不能推论整座山的米级测量精度。

