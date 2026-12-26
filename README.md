# 我们的家

[**已发布的单人版**](https://crisisjungle.github.io/our-home-3d/) · [**看实拍视频**](https://crisisjungle.github.io/our-home-3d/video/) · [下载原片](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Original.mp4)

当前源码按更新的室内录像调整了陈设和玩法。公开体验和下载链接仍指向先前发布的版本。要玩本地新版，双击构建好的 `我们的家.html`，或按[开发说明](开发说明.md)重新构建。

第一次可以去客厅用准星对准玻璃水杯，按空格拿起，一边走一边转头，对准茶几空位再按空格。也可以去卧室阳台的唱片角放一张黑胶，坐在摇椅上听一会儿。

[![客厅，白色圆几、深色沙发和飘窗](https://crisisjungle.github.io/our-home-3d/living-room.png)](https://crisisjungle.github.io/our-home-3d/)

## 怎么玩

手机上拖动画面看四周，用左下角摇杆走动。点家具或小物件就能看到能做什么。左上角的房间名可以直接带你过去。新版离线网页约 30 MB，建议用支持 WebGL 2 的浏览器打开。

右下角的灯泡能按房间控制灯光。客厅小圆茶几上有带星形键的电视遥控器，拿起后可开关窗帘上的星星灯。右下角齿轮里可以调鼠标灵敏度、开启点选删除或恢复误删的物件。单机删除记录留在本机浏览器。

电脑上用 **WASD** 移动，移动鼠标直接转头。双击门板或抽屉开合。**空格** 拿放，**E** 互动，**Q** 旋转物件，**V** 切换人称，**N** 切换昼夜，**M** 选地点，**B** 找物件，空手按 **C** 蹲下。按住 Alt 暂停转头，L 可锁定或释放鼠标。

拿着东西时，绿圈标出落点，橙圈表示需要靠近或换个位置。搜柜里的书会自动开柜。点衣筐或提篮选「翻找」，根据小图取一件，对准原筐按空格放回。想试试做家务，可以双击洗衣机舱门开关，空格放衣、取衣，洗完挂到生活阳台。冰箱上的微波炉能加热早餐和盛好的饭菜。浴室镜门可以打开取东西。

右上角可以换形象，也能用一张正脸照调整卡通人物的五官。照片在浏览器本地处理。

## 两个人一起玩

上面的公开网页是单人体验。在同一个 Wi-Fi 下，房主可以[下载离线和联机包](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Play.zip)，解压后在装有 Node.js 的 Mac 上双击 `联机启动.command`。在新打开的页面点「邀请朋友」，把临时链接发给另一位。结束时关闭终端窗口即可。

## 场景与源码

用 Blender 和 Python 构建场景，Three.js 渲染，Rapier 处理刚体物理。房间比例根据两段室内视频估算，以较长的实拍为主。窗外、柜子内部和食材等结合可见细节补全。已发布网页中的视频按钮对应约 41 秒的原片。原片和浏览器播放版都收录在 Releases 中。原片已去掉微信标识和创建时间，画面和声音均未重新编码。

- [下载 Blender 可编辑模型](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home.blend) · [GLB 模型](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home.glb) · [七张渲染图](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Previews.zip)
- [完整玩法](先读我.md) · [物件清单](物件清单.csv) · [交互清单](交互清单.csv) · [开发说明](开发说明.md)

仓库保留模型生成脚本与网页源码。过去发布的可运行网页、联机程序和模型保存在 [Releases](https://github.com/crisisjungle/our-home-3d/releases/latest)。
