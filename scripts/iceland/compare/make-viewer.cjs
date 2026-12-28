/* Produce an offline, local-use contact viewer in the survey workspace.
 * The reference renders are strictly separated from the playable bundle.
 * See reconstruction/README.md for the expected files and recording passes. */
const {view,clip,write}=require('./viewer-kit.cjs')
function water(k,title,caption,flow=1){
  view('双瀑','sod'+flow,'sod'+k,title,'work/tides34/real/sod'+k+'.jpg',k,caption,
    {baseline:'legacy',flow:['枯水','常水','丰水'][flow]})
}
function native(k,title,caption){
  view(k===83||k===84?'双瀑':'山体','fullframe',(k===83||k===84?'wall':'wc')+k+'full',
    title,'refs/native/'+k+'.jpg',k,caption)
}
function house(id,title,caption){
  const aspect43=['11','13','14'].includes(id)
  view('木屋',aspect43?'porch43':'porch','facade'+id,title,'farm/pic'+id+'.jpg','pic'+id,
    caption,{baseline:'legacy'})
}
function drone(lens,id,title,caption){
  const held=id===20||id===24
  view('航拍',held?'hold':'photos',lens,title,'work/sfm/'+(held?'check':'hd')+'/'+lens+'.png',
    '344769'+id,caption,{season:held?'holdFall':'fall'})
}
native(84,'从下潭看两级瀑布','沿着上方的桥找到分水岩，再看下瀑的三段水帘。原片中的长曝光会把水丝连在一起，游戏截的是流动中的一帧。')
native(83,'草檐下的黑岩','看左侧草檐下的凹口和右岸剥落的岩面。近处的步道绳索采用较新的测绘位置，与拍摄当天不同。')
water(68,'草丘旁的两道跌坎','看上游左支。第一道短坎把水分开，接着汇入下级白水。草丘背面、岩底和水下的部分由模型补齐。')
water(137,'丰水时的南岸','实拍依据水面范围选择丰水档。注意岩檐上方被白水淹过的位置。实际流量未知，原版只有一种水量。',2)
water(106,'从潭底仰望','这张照片没有参与南岸岩壁取色。看中央的岩柱和水帘之间的负空间，水雾和阴影仍有差异。')
water(114,'雾中的草脊','这张雾天照片为草脊提供另一条视线。对照的是地形位置，游戏里的能见度更高。原版只有一种水量。',0)
native(98,'从南岸看教会山','把分界线沿山尖移到草坡，看玄武岩层如何从山脊延伸下来。近处道路和草地取自不同时期的资料。')
native(82,'山腰的岩带','观察山体左肩的岩层和两段草坡分界。坡脚的车辆、行人和露水会随拍摄时间变化。')
native(94,'从海上回望北脊','峰顶后方的短岩头由多期航片和海岸角度共同约束。背光、残雪和低云由场景模拟。')
native(99,'旧机位与新观景台','旧照片中前景较开阔。游戏保留后期增设的步道和栏杆，同一个位置会被部分遮挡。')
drone('caio20_003',20,'公路上空','用秋暮看航拍里的色调，用白昼看砾石路弯道和西侧草沟。航拍沿路升高，位置由镜头配准估算。')
drone('caio24_010',24,'横过山脚','比较树带、红顶木屋和山脊的位置。细看山体中段和西侧草沟，贴地后可以看到航拍中分辨不出的细节。')
drone('caio_001',28,'南坡迎面','第一条航线靠近正面。斜阳下的山脊和层状阴影最容易辨认。秋暮与白昼使用同一套地形。')
drone('caio_013',28,'俯瞰木屋车道','下方的道路通向两座木屋。实拍的檐口位置用于测量相对间距。屋前的植物、墙体和路面用近景补足。')
drone('caio2_009',25,'越过草坡','从另一侧接近山体。画面上方的云层在游戏中自由移动，拍摄时的低云边缘不会逐帧重合。')
house('02','红屋门廊','看屋顶挑檐、柱脚、窗框和远处第二栋小屋。原版只用白色方块占位。实拍来自木屋经营方的相册。')
house('12','从露台望向山谷','沿栏杆和野餐桌望向对面山谷。镜头位于门廊下，旧版在这一点会直接撞进占位建筑。')
house('16','草地里的侧墙','近处查看木板、窗格和架空的露台。实拍的枯草季节和新版的白昼草色有别。')
house('15','碎石院和滑梯','看院里的矮石边、平衡桥和秋千。积木与细小玩具等活动物件只取近似位置。')
house('11','围栏里的浴池','从屋角看围栏横板、矮灯和浴池。背面没有连续照片，模型按周围尺度补足。')
house('01','从路口看两座屋','实拍与航拍年份不同。新版按多个斜向机位保留了路边的深色箱体，后方石墙和车轮会被遮住一部分。')
clip('驾驶','80 秒看教会山','watch/videos/Kirkjufell.mp4',17.5,'驾驶、实拍与同机位对照剪辑。5 秒看航拍，39 秒看木屋，53 秒看双瀑。57 秒起，上排为实拍和南岸两版，下排为同轨复飞。风和水声剪自游戏。')
clip('驾驶','在家里起飞','cockpit/smooth/home.mp4',13,'实际操作录屏。保留从家里的换景菜单进入冰岛的等待时间。在屋里驾驶，换窗看极光，切到屋外再返航。')
clip('驾驶','手动飞越牧场','cockpit/final/flight.mp4',20,'用按键驾驶飞屋经过西侧草场，转向接近红屋，进屋后用方向键继续飞。录屏经过 30 帧时间重采样。')
clip('驾驶','双瀑越峰','cockpit/smooth/summit.mp4',20,'从阳台上方起飞，回望两级瀑布，逆流过桥，爬升越过山顶。后半段从背坡绕回，切换天色和室内视点。')
clip('驾驶','牧场低飞','cockpit/smooth/pasture.mp4',42,'沿山脚车道飞近红屋，回到阳台看院子。再从屋外看草场、海湾和河口，最后回到家看极光。')
clip('驾驶','窗外的极光','cockpit/final/aurora.mp4',11,'留在同一个阳台窗口，沿海岸环游一圈。没有手动转向或切换天色。')
clip('驾驶','三扇窗与六种天色','cockpit/smooth/window.mp4',32,'先换到飘窗和纸灯旁，再从阳台看极光、落日、白昼、秋暮、秋晴和晴昼。飞屋停在同一地点。')
for(const [letter,id,title] of [['C',20,'公路上空'],['D',24,'横过山脚'],['A',28,'南坡迎面'],['B',25,'越过草坡']]){
  clip('航拍',title,'watch/videos/'+letter+'.mp4',4,'左上为实拍，右上为新版秋暮。左下为改造前，右下为新版白昼。三个游戏画面按相同的相机轨迹逐帧录制。','344769'+id)
}
clip('双瀑','南岸的急流','qa/下瀑南支·常水与丰水.mp4',1,'左侧为实拍照片，中间为调整这两道跌坎之前，右侧为调整后。局部画面以半速回放。照片来自 Simon Strehl 和 Jakub Hałun。')
clip('双瀑','沿水面绕飞','qa/南岸·沿水复飞.mp4',6,'三段同轨飞行。左侧为调整草丘前，右侧为现在的草坡、两道短跌水和岩台。')
clip('双瀑','上瀑的浪头','fall22/review32/donal34/上瀑南槽·实拍与两版.mp4',2,'上瀑南槽的局部复查。用实景视频比对两道浪头与中间暗槽，水量按外观估计。',5254508)
clip('山体','飞越北脊','sky34/near/ready/comparison.mp4',9,'北脊短岩头调整前后的同轨复飞。各小段从海侧、峰顶和山腰接近，注意近距离的转折。')
clip('木屋','红屋下方的草沟','farm33/low/L6/bank-flight.mp4',3,'调整草沟前后的低飞测试。草沟走向由航拍估计，沟深和植被为近似。')
write()
