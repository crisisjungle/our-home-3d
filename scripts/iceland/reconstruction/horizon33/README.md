# 海峡对岸和东侧山脊

对面横过 Breiðafjörður 的远岸和右侧较近的山脊来自两个不同精度的高程窗口。数据取自冰岛自然科学研究机构的 [ÍslandsDEM](https://www.natt.is/is/frettir/2020/10/nyjar-utgafur-af-islandsdem-haedarlikaninu)。下载地址和坐标在 [fetch.py](../../fetch.py)，许可与来源见 [THIRD-PARTY.txt](../../../../THIRD-PARTY.txt)。本地坐标为东、北、向上，单位为米。Three.js 的 x 轴指向西方。

- `block.py` 读取 50 米原始数据，范围 E −79 至 103 千米、N 14.2 至 138 千米。`headland.py` 在多个观察位置沿射线选择地平线附近的真实样点，加上支撑点和三角剖分，共 10,785 顶点、19,669 个三角形。每个顶点仍有原始距离，在玩家位移后重新投影。曲率半径取 6,371,000 / 0.87 米，包含估计的折射系数 0.13，天气会改变这一近似。`profiles.py` 从八个额外观察点对比原网格和简化网格。在每弧度 1518.4 像素时，轮廓偏差 P95 为 0.157–0.186 像素，最大 1.173。它只量化简化损失。
- `inlet.py` 另取 10 米源数据。`mountains.py` 复现 369 × 361 局部网格和 40 米父级的过渡。`channel.py` 以 [bench32](../bench32/) 的原始相机重新配准九个 A、B 画面，按网格遮挡取样。各帧输入山脊对齐误差中位数 1.15–3.85 → 0.20–0.49 像素，属于拟合内数据。`twilight.py` 分离云缝的直射光与暗部短距离纹理。C、D 两条航线只在这一项的检查及版本选择中用到。未获得足够观察的山面保留原有着色。
- `sunbeam.py` 从旧版粗网格测得云隙光照的二次曲线，作为跨越新网格边缘时的估计。`transect.py` 复核时改用细网格，把远岸、海面、斜阳与阴坡分开计算。不要将粗网格缓存当成细网格结果。颜色误差是 0–255 通道平均绝对误差，随光照、海况、焦距和摄影曝光一起变化。
- 运行时在 `web/iceland/headland.js`、`fjord.js` 和 `bench.js`。远岸使用真实视角、压缩写入的远景深度。北方的水面转到和山脊相同的曲率，避免贴着水面转向时盖住远山。反射相机高度为负，海平面相交用高度绝对值。远景只用于观看，不增加越界可飞区域。

## 复算与检查

使用 [bench32 的缓存](../bench32/README.md)及相同环境。在仓库外、缓存根目录下运行。首次执行需要联网读取两个高程文件的局部窗口，已有 `work/horizon33/northwest.tif` 和 `east10.tif` 时可离线运行。

```sh
B="$R/scripts/iceland/reconstruction"
D="$B/horizon33"
export PYTHONPATH="$D:$B/bench32:$B/cloud31:$B:$R/scripts/iceland"
export VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
python "$D/headland.py"
python "$D/profiles.py" --verify
python "$D/sunbeam.py"
python "$D/channel.py" matches
python "$D/twilight.py"
cmp work/horizon33/eastRidge.json "$R/web/iceland/east-ridge.json"
```

`headland.json` 为 100,004 字节，SHA-256 `dd70d15b4511c041cb75e24293a7e837a90df3dd11e32bdd1dc20908b218b7cc`。`east-ridge.json` 为 130,340 字节，SHA-256 `80dde871e1d11c6309e6b19d80a182ff7a7da0410f3a89d481843a07b7029e7e`。两套原相机截图分别放在 `qa/<版本>` 后，执行 `python "$D/transect.py" 旧版本 新版本`。首次从 15 个实际机位复核，C、D 的北岸区域 28.72 → 9.92，东侧山面 13.27 → 6.74。避免把画面相似度和地理位置精度混用。

