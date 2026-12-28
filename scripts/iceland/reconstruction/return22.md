# 下瀑东岸、草坡与分水缝

重建入口是 [return22.py](return22.py)。在仓库外的冰岛资料工作目录执行。运行游戏只读三份资产，无需照片、模型权重或 Python。

## 独立复算

[输入清单](return22_sources.json) 记录了原片、正射、先前解算结果、权重及本次输出校验值。已有工作目录需保留下列文件。

- 七张 Commons 原片以清单中的文件名存放。照片作者及派生资产说明见 [THIRD-PARTY.txt](../../../THIRD-PARTY.txt)。Glenn Langhorst 的 Pexels 13295821 只核对水流，复算东岸时无需视频。
- 五幅 2021 年 8 月 17 日的正射裁片可从 [Náttúrufræðistofnun 正射复算入口](natt/README.md) 重建。
- 下瀑已有成果包括 [初始岩壁](shelf.py) 的 `work/cataract/surface.npz`、[相似变换](eastbank.py) 的 `metric.npz`、[岸壁高斯](bankcheck.py) 的 `models/cliff-pair/layer.npz`，以及 [相机](basin_views.py)、[立体支持点](basin_samples.py)、[中央岩壁](basin_surface.py) 生成的 `work/basin15/{rig.json,support.npz,chart.npz}`。本次复算从这些已校准的输入开始，不重新训练高斯。
- RoMa Outdoor 和 DINOv2 ViT-L/14 预训练权重位于 `work/match13`，摘要同时由 [alcove_match.py](alcove_match.py) 检查。运行时无下载步骤。
- 两个环境均使用 Python 3.12.13、NumPy 2.5.5、opencv-python-headless 5.1.0.95、Pillow 13.0.0、SciPy 1.18.1。匹配环境 `matcher` 使用 romatch 0.1.2、torch 2.16.0、torchvision 0.29.2。烘焙环境 `venv` 使用 rasterio 1.5.2、Shapely 2.2.0。复核平台为 Apple Silicon，Node 22.14.0，依赖由仓库锁文件管理。还需 C++17 编译器和 cwebp 1.6.0。跨平台的浮点、编码器和数值库差异可能影响摘要。

把 `R` 指向含 `web/iceland` 的仓库目录。在资料工作目录执行以下命令。每次使用空目录，以免复用另一轮相机或裁区生成的匹配。

```sh
set -eu
export SRC="$R/scripts/iceland/reconstruction"
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$SRC"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
mkdir -p work/return22
export OUT="$(mktemp -d "$PWD/work/return22/check.XXXXXX")"
export RETURN_DIR="$OUT/pairs" DEPTH_SO="$OUT/depth.so"
venv/bin/python - <<'PY'
import hashlib, json, os, pathlib
cfg = json.loads((pathlib.Path(os.environ['SRC'])/'return22_sources.json').read_text())
files = {p['file']: p['sha256'] for p in cfg['originals'].values()}
for name, expected in (files | cfg['derivedInputs'] | cfg['modelInputs']).items():
    with open(name, 'rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != expected:
            raise ValueError(name)
PY
matcher/bin/python "$SRC/return22_match.py"
venv/bin/python "$SRC/return22_points.py"
venv/bin/python "$SRC/return22.py" --out "$OUT/bake"
for name in sill.json sill.webp piers.webp
do
    cmp "$OUT/bake/assets/$name" "$R/web/iceland/$name"
done
venv/bin/python - <<'PY'
import hashlib, json, os, pathlib
cfg = json.loads((pathlib.Path(os.environ['SRC'])/'return22_sources.json').read_text())
base = pathlib.Path(os.environ['OUT']) / 'bake'
for folder, group in [(base, 'outputCheck'), (base/'assets', 'gameAssets')]:
    for name, digest in cfg[group].items():
        if hashlib.sha256((folder/name).read_bytes()).hexdigest() != digest:
            raise ValueError(name)
print(base)
PY
(cd "$R" && node tests/iceland-cascade.cjs)
```

脚本只写入临时工作目录。每个 `north-i-j.npz` 存储照片对应点和双向匹配质量，`s-i-j.npy` 保存去畸变三角化结果。烘焙前会用 `controls.json` 比对 `falls-rock.js` 的断面控制表。参数有意改变后，应复核控制表、遮挡和射线结果，再同步更新三份资产与摘要。验证后可删除不再使用的 `check.*` 目录。

## 怎样解读复核数据

- 新凹壁用 Joe deSousa 的 83、84，Eric Kilby 的 106 和 Nicholas Kampouris 的 114 建立五组深度。新外壁投色用 83、84、106，经过实网格遮挡和静态区域筛选。中央旧岩壁保留原有相机与材料。只把原高斯定向渲染的局部细节转入可重新打光的图集。
- 35 / 68、83 / 68、35 / 23 三组不参加本次凹壁深度拟合。它们与拟合组共用部分照片，68 也参与过早期相机配准。这里检验的是不同配对的一致性，不能据此声称具备绝对测绘精度。
- [深度](return22_depth.py) 将 ENU 米制点逆变换到原始断面坐标。游戏生成网格时再应用一次正向变换。[提取器](return22_mesh.cjs) 从实际渲染对象读取变换后的三角面，将游戏坐标还原为东、北、高 `(-x,z,y)`。实测支持稀疏的背面、草土过渡和水下岩脚仍有建模推断。
- `evidence.npy` 每行依次为原断面站距、高度、混合深度、引导深度、有效配对数、配对深度中位绝对偏差、融合权重。5724 个候选格点中，4554 个有两组及以上配对，4537 个权重大于 0.24。配对数不等于独立机位数。
- [射线报告](return22_rays.py) 写入 `evidence.json`。检查组 `face` 在 E 57–65、N 13.97–18.2、高 4.32–8.84 米内的 142490 个样本全部命中，东向绝对差中位数 0.0415 米，P90 为 0.1844 米。凹进段 `notch` 的 P90 为 0.7172 米。岩顶水平射线有 3593 / 9586 条未命中，垂直射线命中 9585 条，高差中位数 0.370 米。样本属于重叠视域内的匹配记录，范围与未命中数都需要保留。
- [水帘回归](../../../tests/iceland-cascade.cjs) 对三档水量检查分水处前后层线段与岩壁的相交、后层折返、断面和飞行净空。只验证离散网格和流量档位，不能覆盖所有着色器位移和任意飞行姿态。
