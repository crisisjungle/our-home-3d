const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const plate=require('./plate.cjs')
const pairs=require('./pairs.cjs')
const [cache,target]=process.argv.slice(2)
if(!target||!cache)throw Error('guide.cjs external-study-cache output.html')
const game=pathToFileURL(path.resolve(__dirname,'../../教堂之城·飞屋旅行.html')).href
const duomo='https://www.youtube.com/watch?v=RF5JGgTAccY&t='
const nick='https://www.youtube.com/watch?v=RAsr1oSROjA&t='
const altar='https://www.storyblocks.com/video/stock/milan-italy-the-interior-details-and-stained-glass-windows-inside-the-duomo-di-milano-or-milan-cathedral-or-metropolitan-cathedral-basilica-of-the-nativity-of-saint-mary-church-349049517'
const clips=[
  ...require('./prague/bridgeFilm.json').map((q,i)=>[
    ['桥塔拱下','水上的铜穹顶','从桥面看双塔'][i],['02:46.71','04:50.70','04:53.65'][i],
    '请在单独片段内定位，整集从 19:47 开始这段。对照'+q.checks.join('、')+'。'+
      ['拱壁受阳光照射的范围随季节改变。','实拍用了长焦，注意桥塔和穹顶前后错开的位置。','长焦下的人群和桥灯遮挡差异较大。'][i]+
      '原片宽 1,318 像素，'+q.marks+' 个标记点的拟合均方根偏差为 '+q.rms.toFixed(2)+' 像素。',
    'Česká televize · Náš Karel IV.',q.source,'bridge&view='+(41+i)
  ]),
  ['小城红瓦','02.88 – 06.56','沿屋脊横移，看窗顶和烟囱相对城堡的位置变化。','Mixkit · 44880','https://mixkit.co/free-stock-video/timelapse-aerial-view-of-the-old-architecture-in-prague-on-44880/','mala&view=8'],
  ['伏尔塔瓦河','00.20 – 06.61','隔着伏尔塔瓦河看城堡，沿前景旧砖厂、水边和坡顶追踪暮色中的灯光。','Mixkit · 27452','https://mixkit.co/free-stock-video/castle-lights-in-prague-27452/','bridge&view=51&sky=2'],
  ['城堡第三庭院','03.68','从庭院石板仰望圣维特大教堂的南塔。','Mixkit · 11167','https://mixkit.co/free-stock-video/time-lapse-of-the-prague-castle-11167/','castle&view=6'],
  ...require('./prague/vitusFountainFilm.json').map((q,i)=>[
    ['喷泉与方尖碑','骑士与龙首'][i],'00:'+q.seconds,'对照'+q.checks.join('、')+'。参照画面宽 '+q.size[0]+' 像素，用 '+q.marks+
      ' 个标记点校准视角，投影均方根偏差 '+q.rms.toFixed(2)+' 像素。青铜表面及喷泉水花经过简化。',
    q.title,q.source+'&t='+q.seconds+'s','castle&view='+(14+i)
  ]),
  ['十字军广场','00:05 – 00:07','看点灯人把长杆伸到灯下。灯芯先亮，玻璃随后变亮。按数字 3 可在桥头看夜景。','Mojmir Churavy · 2023','https://commons.wikimedia.org/wiki/File:Lampar_Zazeh_Plynove_Lampy_Praha_2023.webm','bridge&view=22&sky=2'],
  ['小城桥门','15:20 – 17:17','实拍从使馆方向沿莫斯特街走向桥门。漫游从桥门反向穿过拱廊，留意萨克森宫和黑熊之家的门洞。','Wanderlust Travel Videos','https://www.youtube.com/watch?v=u-koFF7Zps0&t=920s','mala&view=10'],
  ['校舍山花与红瓦','00:09.70','从老市政厅的高处向泰恩教堂看，数一下瓦顶前面的九颗石球。画面宽 640 像素，以 32 个窗角、拱尖和檐口定位，石球留作检查，均方根偏差约 2.02 像素。','Storyblocks · 2023 年 3 月','https://www.storyblocks.com/video/stock/prague-czech-republic-czechia-10-mar-2023-prague-old-town-square-staromestske-namesti-in-prague-featuring-a-traditional-market-and-the-imposing-church-of-our-lady-before-tyn-352561350','tyn&view=37','school75'],
  ['广场北花园','00:08 – 00:16','从老城的圣尼古拉教堂门边望向泰恩双塔，四只乳白灯球彼此遮挡。','Elekes Andor · 2022','https://commons.wikimedia.org/wiki/File:Old_Town_Square_(1).ogg','tyn&view=16','ot1'],
  ['广场圣母柱','00:08 – 00:16','从圣母柱回看胡斯像和圣尼古拉教堂，对照灯杆、塔尖、柱身与屋脊。','Elekes Andor · 2022','https://commons.wikimedia.org/wiki/File:Old_Town_Square_(2).ogg','tyn&view=17','ot2'],
  ['圣尼古拉教堂','00:52','从西端向东看，左手是金色讲坛，右边有十字架。','MACK TRAVELS',nick+'52s','nicholas&inside=0'],
  ['圣尼古拉教堂','11:43 – 12:14','沿楼廊俯看深浅石地，再抬头看弧面天顶画。','MACK TRAVELS',nick+'703s','nicholas&inside=1'],
  ['米兰大教堂','00:19 – 00:27','从南面露台看飞扶壁，再看西北石梯与阁窗。','大教堂官方影片',duomo+'19s','milan&view=29'],
  ['米兰大教堂','00:28 – 00:44','从西门穿过中殿，留意挑高的交叉穹顶与两层吊画。','大教堂官方影片',duomo+'28s','milan&inside=4'],
  ['米兰大教堂','00:20 – 00:28','游客从门垛旁走近，素铜下沿、门槛深色圈线与中缝逐渐露出。','Walking Vito · 游客实拍','https://www.youtube.com/shorts/0eu-bo3uXxw','milan&view=68'],
  ['米兰大教堂','01:05 – 01:09','北横厅的七枝烛台，后面是高窗与圣母祭坛。','大教堂官方影片',duomo+'65s','milan&inside=45'],
  ['米兰大教堂','01:31 – 01:46','从北面尖塔与花饰望向露台，比较围栏和石梯的方向。','大教堂官方影片',duomo+'91s','milan&view=32'],
  ['米兰大教堂','00:01 – 00:22','从主祭台缓慢仰望后殿花窗。漫游中有一段对应的连续抬镜。','Storyblocks · 带水印的原站预览',altar,'milan&inside=14'],
  ['南祭衣室的修复','官方纪录片','另可查看 2026 年 3 月拍摄的整扇门。门楣童女、三层人物石刻和最上面的十字架可以分别近看。','Veneranda Fabbrica del Duomo di Milano','https://www.youtube.com/watch?v=Z_IOFQ4d32I','milan&inside=307','vestryClean7'],
  ['南管风琴 · 长管和短管','00:18 – 00:22','从第一层中间的长管向上数。两边的短管上方各有一道小拱。影片有乐声。','Duomo Milano TV · 管风琴','https://www.youtube.com/watch?v=s6kD0k0b6h4&t=18s','milan&inside=281','organRanks'],
  ['琴楼下面的白石围屏','00:24 – 00:28','注意切镜。先是圣坛一侧的金栏，再切到回廊一侧的石柱、三幅浮雕和格栅门。','Duomo Milano TV · 管风琴','https://www.youtube.com/watch?v=s6kD0k0b6h4&t=24s','milan&inside=282','organGallery'],
  ...[
    ['南横厅的两座祭坛','33:01 – 33:18',1981,121,'从圣母进殿祭坛转向红柱间的圣依搦斯，留意两座祭坛之间的白色展台。'],
    ['从侧面看受缚基督','33:37 – 33:43',2017,120,'立柱在雕像身后，说明牌立在展台左前。两道黑线的位置是用这组画面估算的。'],
    ['索拉里像后面的南门','33:42 – 33:48',2022,138,'顺着雕像展台看向木门。三组双扇门上方有六格透光玻璃，再往上是圣加大肋纳的彩窗。','catherineAngle'],
    ['南回廊的木制琴柜','34:40 – 34:49',2080,294,'看左侧三格木板和柜底检修盖。穿过柱间，能看到木柜从白石围屏上方挑出。漫游接近 34 分 44 秒的仰角。'],
    ['圣巴多禄茂的新址','35:28 – 35:38',2128,103,'看形状不规则的八角底座与左边的说明牌，再看书册的位置。','bart2025'],
    ['蒙德拉戈内墓碑','35:48 – 35:58',2148,108,'从雕像手中的书册向后看，龙纹碑与右侧的半柱处在两个平面上。','mondragone'],
    ['卡拉乔洛的黑色墓碑','35:58 – 36:09',2158,109,'从黑色立柱向右，先找到人物龛，再找上方的碑文与墙下的圣母子。','caracciolo']
  ].map(([label,period,t,index,info,pair])=>[label,period,info,'Virtual Tours TV · 米兰大教堂步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t='+t+'s','milan&inside='+index,pair]),
  ['南琴柜下的四位天使','36:13 – 36:14','从南门旁回头，柱间露出琴柜和两道门。漫游中转向正面看到完整三幅浮雕，其中两幅据 1871 年的图版推绘。','Virtual Tours TV · 步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2173s','milan&inside=295'],
  ['石屏南端的诞生场景','36:14','从讲道台一侧沿石檐看向斜面。对照 1871 年的展开刻图时，注意拱门和相邻翼人的遮挡顺序。','Virtual Tours TV · 步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2174s','milan&inside=296','choirBirthPlate'],
  ['北回廊 · 从会旗望琴楼','39:03 – 39:09','看左侧柱间的现代琴柜如何从石屏上方挑出。近处立柱向左移时，另一台古琴逐渐进入视野。','Virtual Tours TV · 步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2343s','milan&inside=292'],
  ['北琴的两扇画门','39:13 – 39:14','比较下方门洞、石栏和两扇开启的画门。实拍只看清了开合方向，漫游中保留木质底色。','Virtual Tours TV · 步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2353s','milan&inside=286'],
  ['马丁五世的石龛','36:08 – 36:09','从右侧看纪念像与黑色墓碑如何错开。马丁五世像下方先是两栏铭文，再往下才是圣母子。','Virtual Tours TV · 步行实拍','https://www.youtube.com/watch?v=cOk9BnCo3ls&t=2168s','milan&inside=127','wall190'],
  ...require('./ambulatory/gospelFilm.json').map((q,i)=>[
    ['从南面接近玫瑰会旗','展柜的玻璃倒影','从会旗往上看彩窗','《新约》窗底部的白格'][i],
    '36:'+String(q.t-2160),
    ['从地面图案看向左侧的石柱和两盏灯。另附一张机位较低、取景较宽的照片，可以拖动对照。','墙上的石刻、木框和玻璃不在同一个平面。靠近以后，玻璃上的倒影会向画面另一侧移动。','抬头看底排玻璃，左起第四格在走拍里是白色的。','从左边数到第四块白格，上面还有彩画。用底部的按钮可以切换到较早照片里的样子。无法确认变化的原因。'][i]+
    '在宽 873 像素的画面上，'+q.n+' 个点的拟合偏差约 '+q.rms.toFixed(1)+' 像素。'+
    (q.holdouts?'另留 '+q.holdouts+' 个点复查，偏差约 '+q.holdRms.toFixed(1)+' 像素。':'镜头只用底排窗格估算。'),
    'Virtual Tours TV · 步行实拍',q.source,'milan&inside='+(154+i),i?undefined:'rosario'
  ]),
  ...[0,2,3,4,5,6,8,9].map(j=>{
    const q=Object.values(require('./ambulatory/dedication.json').walk)[j]
    const time=Math.floor(q.t/60)+':'+String(q.t%60).padStart(2,'0')
    const [title,read]=[
      ['北侧两座告解亭','第一座顶部有三角山花，另一座是平檐。门后的暗部是侧面的拱形开口。'],null,
      ['献堂纪念碑前的烛台','对照左边告解亭的浅色门板和右边的三角山花，看看烛台挡住了哪几行碑文。'],
      ['圣嘉禄铜像的壁龛','对齐正中的主教冠与顶上的尖角。用移开木亭按钮可以切到接近 2007 年照片的陈设。'],
      ['仰望《启示录》','顺山花向上看窗台的斜面与最下排玻璃，再找深色竖向分隔。'],
      ['从纪念碑转向南窗','对照两座木亭的间距和靠墙一侧的阴影。木料取自另一座告解亭。'],
      ['烛台下的白色卷叶','从左到右看三种相间的花心。注意转角处的小方花，黑色弧线没有和它连起来。'],null,
      ['穿过回廊看木亭','沿台脚和柱座的边线向前，比对告解亭正面和侧门的遮挡关系。'],
      ['从北侧望向玫瑰圣母','从三角山花的边缘看到远处的会旗，比较窗下石板的分缝。']
    ][j]
    return [title,time,read+' 在 873 像素宽的画面上用 '+q.n+' 个点拟合，均方根偏差约 '+q.rms.toFixed(1)+' 像素。另留 '+q.check+' 个点复查，偏差约 '+q.checkRms.toFixed(1)+' 像素。',
      'Virtual Tours TV · 步行实拍',q.source,'milan&inside='+(175+j),j===3?'dedication168':j===2?'dedication155':undefined]
  }),
  ...[0,3,4].map((j,i)=>{
    const q=require('./ambulatory/crossFilm.json').stations[j]
    return [['十字架上的红袍','走近贝尔蒂尼的尖顶碑','从北窗转向北回廊'][i],['38:16 – 38:17','38:20','38:21'][i],
      ['从展柜的金色边框看向长袖，左侧尖塔和石碑在两个不同的平面。','看尖顶下方的侧面人像、十字架的横臂和底框。','沿墙角转过去，注意两处铭文与柱脚的前后关系。'][i]+
      '宽 873 像素的实拍画面上取了 '+q.n+' 处特征，拟合偏差约 '+q.rms.toFixed(1)+' 像素。秒数按播放器显示。','Virtual Tours TV · 步行实拍',q.source,'milan&inside='+(146+i)]
  }),
  ...require('./ambulatory/wallFilm.json').map((q,i)=>[
    ['卡尔卡诺碑上方的双卷叶','同一面墙上的三件作品','从受难图看到庇护四世','转向北回廊深处'][i],q.period,
    ['注意卷叶弧线和深色碑身的对比。','从雕像底部沿石缝追到画框，再看石碑右边的墙垛。','画框挂在较高的位置，左侧的圣母子画框比它低。','看画框底边、两边柱脚和地面的拼花，远处的展台与临时陈设会变动。'][i]+
      '片中取了 '+q.n+' 个标记点，在宽 873 像素的画面上拟合镜头，均方根偏差约 '+q.rms.toFixed(1)+' 像素。播放器的秒数经过取整。',
    'Virtual Tours TV · 步行实拍',q.source,'milan&inside='+[136,137,130,131][i]
  ]),
  ['圣巴多禄茂换位','02:02 – 02:30','收听馆方对旧址与清洗后新址的说明。漫游中到唱诗席后面看雕像。此段是配图解说。','Duomo Milano TV · 意大利语解说','https://www.youtube.com/watch?v=HChY98UtBVI&t=122s','milan&inside=103','bart2025'],
  ['索拉里的受缚基督','02:42 – 03:49','馆方说明了两尊雕像的换位与受缚基督的卷发。展台的形状和位置另参照步行影片估计。','Duomo Milano TV · 意大利语解说','https://www.youtube.com/watch?v=HChY98UtBVI&t=162s','milan&inside=116'],
  ...[
    [13,'00:13 – 00:18',129,'从石街看三座门洞','看街心的深色小石、两侧浅色板石，再看三道门前的台阶。摊位和行人采用漫游当下的布置。','R14'],
    [23,'00:23 – 00:33',134,'圣拉斐尔 · 檐口下的头像','镜头从门楣横移到右边的两尊石像。注意下巴伸出托座的长度和鬓发在侧面的起伏。','R15'],
    [43,'00:43 – 00:49',138,'窗楣上方的翼人和铭文','沿上层窗框找两边圆柱。铭文和中间的小头像取自另一张近照。','R13'],
    [53,'00:53 – 01:05',140,'圣拉斐尔 · 由中殿仰看拱顶','从祭台逐渐望向高窗，再看穹窿里的椭圆。缺少近照的椭圆中心保留底色。','I0'],
    [69,'01:09 – 01:15',144,'石龛里的金色圣母','沿大理石立柱往上看圣母像和龛顶。局部取自 2008 年照片，背面深度仍是估计值。'],
    [79,'01:19 – 01:25',145,'天使、多俾亚与两侧的画','对照中央画面里的天使与两块有夹角的侧壁，再沿右侧廊走向圣热罗尼莫。'],
    [87,'01:27',161,'主祭台左侧的《以利亚之梦》','看挂画与前面石柱的遮挡。画面据 2008 年小幅斜照拉正，颜色和细节仍有偏差。','I6'],
    [119,'01:59 – 02:11',151,'烛台和小圆顶','从红色的灯盏和蜡烛看到后面的六根小柱，再比较前后两座祭台。'],
    [136,'02:16',152,'拱顶中间的四幅壁画','沿四条浅色分隔带观察画面往上弯曲的方向。壁画从远处的斜照采样，靠近拱顶时会模糊。']
  ].map(([t,period,index,title,info,pair])=>[title,period,info,'Tullio Quaianni · 圣拉斐尔教堂',
    'https://www.youtube.com/watch?v=5x0gxFMGczs&t='+t+'s','milan&view='+index,pair]),
  ['米兰大教堂','00.16','由西南望向主立面与南横厅。关注扶壁、侧廊与中脊的关系。','Kmeel · Pexels','https://www.pexels.com/video/drone-video-of-duomo-di-milano-cathedral-12498404/','milan&view=28']
]
function framedPlates(){
  if(!process.argv.includes('--framed'))return ()=>null
  const dir=path.resolve(cache,'framed')
  const {fields,restored}=JSON.parse(fs.readFileSync(path.join(dir,'records.json')))
  return row=>{
    const meta=Object.fromEntries(fields.filter(k=>row[k]!=null).map(k=>[k,row[k]]))
    if(!require('node:util').isDeepStrictEqual(restored[row.key],meta))return null
    return 'data:image/webp;base64,'+fs.readFileSync(path.join(dir,row.key+'.webp')).toString('base64')
  }
}
async function pack(){
  const previous=framedPlates()
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  try{
    const p=await browser.newPage()
    const media=async(file,w,h,quality,photoHeight=h,photoCrop)=>{
      const src=fs.readFileSync(path.resolve(cache,file)).toString('base64')
      return p.evaluate(plate,{file,w,h,quality,photoHeight,photoCrop,src})
    }
    for(const row of pairs){
      const {frame:[w,h],key}=row
      row.real=previous(row)||await media(row.photo,w,h,.933,row.photoHeight,row.photoCrop)
      row.model=await media('comparisons/'+key+'-model.jpg',w,h,.948)
      // Keep the exact aspect through validation, round only at the canvas.
      row.thumb=await media('comparisons/'+key+'-model.jpg',156,156*h/w,.79)
      if(row.clipStart!=null)row.film='data:video/mp4;base64,'+fs.readFileSync(path.resolve(cache,'comparisons',key+'-split.mp4')).toString('base64')
      delete row.photo;delete row.camera
    }
  }finally{await browser.close()}
  const data=JSON.stringify({game,clips,pairs}).replace(/</g,'\\u003c')
  const page=fs.readFileSync(path.join(__dirname,'compare.html'),'utf8').replace('__STUDY__',()=>data)
  fs.writeFileSync(target,page)
  console.log(target,pairs.length+' comparisons',clips.length+' films or timecodes',Math.round(Buffer.byteLength(page)/1024)+' KB')
}
pack().catch(e=>{console.error(e);process.exitCode=1})
