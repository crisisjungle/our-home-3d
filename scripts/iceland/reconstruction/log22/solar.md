# 七月的低太阳、门廊和窗玻璃

[七月模式](../../../../web/iceland/scene.js) 的太阳从西面照来，与平常日间的方向相差约 103.8°。原来门廊仍取日间投影，阳光从门前照进来时，檐口和栏杆的阴影却落到另一侧。玻璃也沿用了平常日间的云层。

- [yard.js](../../../../web/iceland/yard.js) 用两座木屋和儿童区已生成的实体三角形投影。低太阳单独占深度纹理最后一行和上一行的空位，地面遮挡延伸到原有光照图加宽的 128 列。数据数组共增加 2.5625 MiB，采样器数量不变。门廊按接收面的斜率修正每个深度样本，减小细栏杆阴影与木板之间的偏移。
- [settlement.js](../../../../web/iceland/settlement.js) 让晴天木墙只接受相应天空和太阳的直接照度，避免重复加入草场的补光。两片坡屋顶沿同一脊线排列波纹。当细楞小于一个像素时，保留较宽的拼缝和沿脊方向展开的反光。
- [farmstead.js](../../../../web/iceland/farmstead.js) 按窗扇局部坐标单独求解反射光与两片檐底、角柱、横梁的交点。转角栏杆不再截掉一块三角形天空。反射采用 [summer.js](../../../../web/iceland/summer.js) 同一方向的云、低频天光和太阳。玻璃的毫米级起伏是外观近似，只折转反射光。门廊仍有木桌、扶手和室内的独立视差，石脚与砾石共用庭院接触阴影。

## 对照和范围

[Hálsaból 图库](https://www.halsabol.is/gallery.php) 02、11 至 16 用于本地核对，原始链接、日期及校验值见[来源表](sources.json)。重点为 2016 年 7 月 28 日所拍 02 的两座木屋、12 的桌腿和栏杆、15 的侧墙和红屋顶。照片与晴天模式的太阳高度、方位、曝光和天气不同。14 是 2015 年 6 月照片，16 拍于 2010 年 4 月。没有将照片作运行贴图或训练素材。

[Thomas Heins 的 36](https://commons.wikimedia.org/wiki/File:Kirkjufell_(55443825831).jpg) 为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。[Joe deSousa 的 99](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(45524177525).jpg) 和 [100](https://commons.wikimedia.org/wiki/File:Mt._Kirkjufell,_Grundarfj%C3%B6r%C3%B0ur,_Iceland_(43195361691).jpg) 为 [CC0](https://creativecommons.org/publicdomain/zero/1.0/)。三图在本地裁切，仅核对远景。航拍复查仍用[车道与前坡](drive.md)列出的 Caio Cezar 34476920、34476928 和 Grundarfjarðarbær 冬季航拍。木屋后的林带和部分草色仍有年代、季节差异。

## 复算

`R` 是工程根，`OUT` 为仓库外临时目录，`HTML` 为本地打包文件。[solar-check.cjs](solar-check.cjs) 从真实运行几何独立沿太阳平行投影，以每米一格检索三角形后求交，并与深度图的插值判定比较。复拍机位来自 [solar-views.json](solar-views.json)。屋主图取宽度不变、正中 2∶1 裁切，视场角也随之缩放。

```sh
L="$R/scripts/iceland/reconstruction/log22"
node "$L/solar-check.cjs" "$R"
EXTRA="$L/solar-views.json" FLOW=0 WIDTH=1120 HEIGHT=560 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/photos" still h02July,h11July,h12July,h13July,h14July,h15July,h16July,h12Rain,h02Night,h15Dusk,eves36July,eves99July,eves100July
EXTRA="$L/solar-views.json" FLOW=0 WIDTH=1024 HEIGHT=512 SECONDS_PER=2.13 node "$R/scripts/iceland/survey.cjs" "$HTML" "$OUT/flight" motion gableJuly,paneJuly,deckJuly,feetJuly,rimSun,longJuly,flareJuly,shedJuly,beamSun
```

首轮复算包含 48,336 个三角形。两座门廊各 5,760 点中，套普通日光投影约 50.7% 与几何遮挡一致，用单独低太阳投影为 11,154／11,520，约 96.8%。两屋与儿童区相邻地表为 8,440／8,487，约 99.4%。地面按各遮挡图中心附近的采样点比较，远端可能再与另一地块叠加。三角形求交只验证投影和几何是否一致，不能代表照片相似度。九段同轨共 576 帧，用于检查相机转向时的反光、遮挡和接地。
