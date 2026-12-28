# 米兰大教堂南横厅东墙

运行时从 [agnese/index.js](../../../web/europe/inside/agnese/index.js) 装入两座祭坛、两扇独立玻璃、三根附壁柱、两组栅门和一座木跪凳。坐标用米。面向东墙时，照片右方是南，向中殿方向的进深 d 为正，物点坐标是 `[116.8 - d, y, z0 + u]`。

| 实物 | 轴线 z | 定位依据与范围 |
|---|---:|---|
| 圣依搦斯祭坛 Sant’Agnese | 24.000 | 在靠近交叉厅的开间。彩石柱的柱身按 2.84 米建模，柱础和柱头单列。 |
| 第 16 号窗 | 24.000 | 南祭衣室上方的花纹玻璃，窗槛高 15.742 米。窗槛上的三个透雕石轮另建。 |
| 《圣母进殿》祭坛 Presentazione di Maria al Tempio | 33.600 | 临南端的开间。小圣母、九级露出的台阶、祭司、左右人群和拱腹分别建模。 |
| 第 15 号窗 | 34.303 | 《圣马丁生平》，窗槛高 5.476 米。沿用整座内堂的窗位，其轴线比祭坛偏南 0.703 米。 |
| 附壁柱 | 19.200、28.800、38.400 | 共用 Vallardi 第 XXVI 图 H、I 的柱脚剖面。第一根露出两面，最南只露出一角。 |

玻璃由 `agneseGlass` 和 `agneseWindow(n)` 选定，其他窗返回 `null`。内外窗框共用 [register.js](../../../web/europe/inside/aisles/register.js) 的轮廓，15、16 号再调 [trace.js](../../../web/europe/inside/agnese/trace.js)。实体由 `agnese(k)` 加入内堂的材质批次，`agneseBlocks(x,z)` 负责碰撞。两祭坛之间的独立纪念像由外层场景维护。

## 实证和取舍

- [Vallardi 1871 年图集](https://commons.wikimedia.org/wiki/File:Il_duomo_di_Milano_rappresentato_in_sessantaquattro_tavole_illustrate_da_cenni_storici_ed_istruttivi_(IA_gri_33125015575281).pdf) 第 16–17 页与 [MilanoFotografo 的分开间说明](https://www.milanofotografo.it/SvagoCulturaDettagliBellezzeMilano.aspx?ID=135) 用于核对不同年代的题材和方位。拍摄于 2022 年的 Chabe01 第 13 张照片可见圣安博、圣萨提罗两块底座铭文，模型保留实拍字形。
- [Veneranda Fabbrica《Nuovi Annali》2010](https://re.public.polimi.it/retrieve/e0c31c08-fbb1-4599-e053-1705fe0aef77/2011_annaliduomo_completo.pdf) 第 191 页注 51 载柱长 2 米 84、58 once。这里将其解释为单独柱身的长度。第 192 页图 2、204 页图 9 和 205–206 页用于复核檐口、波纹和对应开间。圣依搦斯祭坛四根柱的位置与柱头另按南侧照片拟合。
- 《新年鉴》第 234 页讨论同制式祭坛的约定。第 236–238 页及第 238 页图 6 用于核对《圣母进殿》。在 694 × 961 像素的立面图上，轴心横坐标 348.5，地坪纵坐标 942，与北横厅对应尺寸及五张实照联合估算比例为每米 108.7745 像素。修复调查辨明中央场景中小圣母为卡拉拉大理石，其余主体为坎多利亚大理石，不能将现存全部人物都归为布斯蒂一人原作。文献记载的十五级台阶属于历史图像传统。现状按近照中露出的九级制作。
- 下层两块 1863 年浮雕与中央祭坛主像分开。[米兰大学收录的《意大利人物辞典》](https://air.unimi.it/retrieve/dfa8b9a1-6dc0-748b-e053-3a05fe0a3a96/DBI_TANTARDINI%2C%20Antonio.pdf#page=2) 第 2 页说明两件作品的同时安装。圣依搦斯祭台的乔瓦尼·斯特拉扎作品被栅栏遮挡。选定裁切中，按铁栏掩膜有效权重可用约 43.6%，其余处仅取周边石材平均色。坦塔尔迪尼的《圣母诞生》与其署名取自同一张 Kamaras 照片。浮雕起伏用各区域的最前表面合成，限定在前缘线脚内。
- [大教堂工场彩窗图录](https://artsandculture.google.com/story/2QUxOKdMTVx6Lg?hl=it) 核对第 15 号窗中的六位先知。这六块来自原圣朱丽塔窗，中间一对比左右两对高出一格。五张照片依照各自的透视校正并配合成 676 × 3952 贴图。祭坛轮廓遮住的底部保留暗色。第 16 号按 Chabe01 第 14 张照片中三根中心铅条、窗槛与六道横杆的 21 个交点矫正为 508 × 1784。上方为旋转花格，没有替它填入人物故事。

## 影像、测量与可见误差

[来源清单](sources.json) 记录 19 个文件的原图、文件页、署名、日期、许可、应用 EXIF 后的尺寸和 SHA-256。授权与各材质的使用边界见 [CREDITS.txt](../../../web/europe/inside/agnese/CREDITS.txt)。原图在项目外的研究缓存中。复查现有视频 349049507 和 349049512 的抽帧，两扇窗都分四列，无法对应这里的三列开口。七个画面的标记点均取自实拍照片。两组跨年代现场照片曝光条件差异很大，场景采用固定漫射光、两处暖白光和可随昼夜变化的玻璃亮度。

`agnese.py`、`busti.py` 保存标记点，`fit.py` 联合拟合各自的结构与相机。纹理取样时可参考畸变、裁切和原照片校正，现场对照册另用客户端实际支持的针孔相机。`pairs.py` 生成的 [七个对照](pairs.json) 均按照片长边 832 像素计算欧氏距离均方根偏差。

| 镜头 | 文件 | 标记点 | 同图拟合偏差 |
|---|---|---:|---:|
| 四根彩石柱 | tr26 | 36 | 3.25 px |
| 《圣依搦斯殉道》 | tr27 | 9 | 4.90 px |
| 《圣母进殿》全景 | pr11 | 54 | 6.79 px |
| 祭司与小圣母 | pr9 | 21 | 12.20 px |
| 圣马丁生平窗 | sg61 | 35 | 0.87 px |
| 六位先知 | sg22 | 15 | 4.67 px |
| 圣依搦斯全景 | chabe13 | 46 | 3.09 px |

这些数值只描述参与拟合的点落在同一照片中的误差。近景中透视最强的祭坛侧墩、被人物挡住的轮廓以及光照仍有可见差异。两张 Dall’Orto 影像的 3,944 个对应点中，3,888 个可用同一单应变换拟合，均方根偏差约 1.02 像素。可用于纹理配准，无法单凭这组视角得到可靠的三维深度。雕像背面、装饰的厚度、位于栅栏后方的暗部及距墙进深仍是近似。照片和图集未提供现场逐点复测，成品不具备 1∶1 实测精度。

`beretta.py` 处理中央殉道浮雕。`marmi.py` 和 `figures.py` 从 Chabe01 相隔五秒的第 12、13 张照片获取六组上方雕像、两侧人物、檐下花饰和下层石板。`presentation.py` 拆出《圣母进殿》的前后层次。`coffers.py` 单独沿内外两道拱校正透视拱腹，以中排五个完整八边形和格间八个头像定位起伏。`glazing.py` 的纵向网格单位为相邻横杆的间隔。

## 复核和重建

在仓库根目录执行。实测环境为 Python 3.12.13、NumPy 2.5.5、SciPy 1.18.1、OpenCV 5.1.0、项目内的 esbuild、Three.js、playwright-core 和本机 Chrome。图像解码及拟合库版本可能影响逐字节复核。

```sh
study=/tmp/ai-runs/home/europe/milan/agnese
python=/tmp/ai-runs/home/europe/tools/bin/python
here=scripts/europe/agnese
"$python" -B "$here/reproduce.py" "$study"
"$python" -B "$here/overlap.py" "$study"
node "$here/check.mjs"
node scripts/europe/tecla/check.mjs
node scripts/europe/aisles/check.mjs
AGN_QA="$study/qa" node "$here/review.cjs"
```

如果缓存缺少原图，`reproduce.py` 加 `--fetch` 会从清单的公开链接取回缺少的版本并逐个核验。默认只读缓存，临时重算 11 份材质和高度数据后自动清理。需要更新成果时，先运行 `fit.py`，依次运行 `beretta.py`、`marmi.py`、`presentation.py`、`glazing.py` 并给后四个脚本传入 `"$study"`，最后运行 `pairs.py`。建图步骤会写回本模块的源码资源，避免在外层打包过程中同时执行。

`check.mjs` 核对图集边界、几何索引、碰撞、各档窗框及材质。`review.cjs` 打包并调用正式 `interior()`，对导览、对照、夜景与局部观察位检查 `canWalk`、顶点有效性、渲染动态范围和控制台错误。允许传入 `view94 view97 agnesFront bustiSteps` 等名称只检查指定视角。截图仅写入临时目录，无常驻服务。
