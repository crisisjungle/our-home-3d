# 我们的家

[**进入 3D 小家**](https://crisisjungle.github.io/our-home-3d/) · [**看实拍视频**](https://crisisjungle.github.io/our-home-3d/video/) · [下载原片](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Original.mp4)

先去卧室找床尾的小黄鸭，把它搬到客厅的沙发上。也可以去电视柜放一张黑胶，坐在窗边听一会儿。

[![客厅，白色圆几、深色沙发和飘窗](https://crisisjungle.github.io/our-home-3d/living-room.png)](https://crisisjungle.github.io/our-home-3d/)

## 怎么玩

手机上拖动画面看四周，用左下角摇杆走动。点家具或小物件就能看到能做什么。左上角的房间名可以直接带你过去。首屏约 14 MB，微信里若加载不出来，可以选「在浏览器打开」。

电脑上用 **WASD** 移动，拖动鼠标转头，**V** 切换第一和第三人称。**E** 互动，**F** 拿放，**Q** 旋转，**空格** 扔出去。东西找不到了就按 **B**。

右上角可以换形象，也能用一张正脸照调整卡通人物的五官。照片在浏览器本地处理。

## 两个人一起玩

上面的公开网页是单人体验。在同一个 Wi-Fi 下，房主可以[下载离线和联机包](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Play.zip)，解压后在装有 Node.js 的 Mac 上双击 `联机启动.command`。在新打开的页面点「邀请朋友」，把临时链接发给另一位。结束时关闭终端窗口即可。

## 场景与源码

用 Blender 和 Python 构建场景，Three.js 渲染，Rapier 处理刚体物理。房间比例根据一段室内视频估算，窗外、柜子内部与冰箱食材等做了补充设计。点击网页里的摄像机按钮，可以打开约 41 秒的实拍视频，对照原景和模型。原片和浏览器播放版都收录在 Releases 中。原片已去掉微信标识和创建时间，画面和声音均未重新编码。

- [下载 Blender 可编辑模型](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home.blend) · [GLB 模型](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home.glb) · [七张渲染图](https://github.com/crisisjungle/our-home-3d/releases/download/v1.0.0/Our-Home-Previews.zip)
- [完整玩法](先读我.md) · [物件清单](物件清单.csv) · [交互清单](交互清单.csv) · [开发说明](开发说明.md)

仓库保留模型生成脚本与网页源码。可运行的单文件网页、已打包的联机程序和模型均在 [Releases](https://github.com/crisisjungle/our-home-3d/releases/latest)。
