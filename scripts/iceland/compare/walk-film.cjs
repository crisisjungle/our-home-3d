/* Field review using only captured footage, actual reference photos and
 * graphic labels. Run after walk-film captures, recorded walks and aerial.cjs.
 * The separately linked full walks keep the original in-game sound. */
const {resolve,join,relative}=require('node:path')
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const ribbon=require('./ribbon.cjs')
const root=resolve(process.env.CAPTURE_ROOT)
const file=x=>resolve(root,x)
const read=x=>JSON.parse(fs.readFileSync(file(x)))
const output=name=>file('delivery/'+name+'.mp4')
const ff=args=>execFileSync('ffmpeg',['-y','-nostdin','-loglevel','error','-xerror',...args],{stdio:'inherit'})
const input=(path,when=0)=>['-threads','3','-ss',String(when),'-i',path]
const count=p=>Number(JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
  '-show_entries','stream=nb_frames','-of','json',p])).streams[0].nb_frames)
const enc=['-r','30','-c:v','libx264','-threads','5','-preset','fast','-pix_fmt','yuv420p','-colorspace','bt709',
  '-color_primaries','bt709','-color_trc','bt709','-crf','18']
const review='飞屋·实景与步行', valley='南谷和河流复飞'
const src={pilot:'自由驾驶与窗前极光',walk:'北岸徒步与回家',farm:'穿过牧场去红屋',cascade:'下瀑步道与三档水量',
  village:'西岸小镇走一圈',coast:'从峡湾小镇走到双瀑',ring:'自选落点与马场环线',deck:'钢台前沿与三档水量'}
function inspect(group){
  const a=read('old/'+group+'/survey.json'),b=read('new/'+group+'/survey.json')
  assert.deepEqual(a,b)
  assert.deepEqual(a.errors,[])
  for(const k of ['old','new'])assert.equal(count(file(k+'/'+group+'/survey.mp4')),a.frame)
  return a
}
const album=(group,lens)=>inspect(group).info[lens].at
async function overflight(tmp,group='Valley'){
  const {frame:n,w,h,flow}=inspect(group)
  const shore=group==='Shore'
  if(shore)assert.equal(flow,2)
  const name=shore?'贴水复飞与两潭浅滩':valley
  const width=shore?1152:1280,height=Math.round(width*h/w)
  const header=join(tmp,'ribbon.png')
  await ribbon(header,{titles:['原版　R35','新版　R36'],detail:[shore?'两潭浅滩　/　丰水':'南谷与水系','相同机位、时间与水量'],width:2*width,height:76})
  const scale=`scale=${width}:${height}`
  ff([...input(file('old/'+group+'/survey.mp4')),...input(file('new/'+group+'/survey.mp4')),'-i',header,
    '-filter_complex_threads','2','-filter_complex',`[0:v]${scale}[a];[1:v]${scale}[b];`+
    `[a][b]hstack=inputs=2,pad=${width*2}:${height+76}:0:76[v];[v][2:v]overlay=repeatlast=1,setsar=1[out]`,
    '-map','[out]','-frames:v',String(n),'-an',...enc,'-movflags','+faststart',output(name)])
  assert.equal(count(output(name)),n)
}
// The two return walks finish at slightly different angles and speeds.
// Align at the doorway, crop the HUD and slow both recordings equally.
async function doors(tmp,before,after){
  const stem='门廊两版对照'
  const films=[before,after].map((dir,i)=>{
    const source=resolve(dir,'trek.mp4'),movie=read(resolve(dir,'trek.json'))
    assert.equal(movie.width,1280);assert.equal(movie.height,720)
    assert.deepEqual(movie.errors,[])
    const [arrival]=movie.stamps.find(([,q])=>q==='沿原梯回屋')
    return {source,start:arrival-(i?2.08:1.45)}
  })
  const header=join(tmp,'door.png')
  await ribbon(header,{titles:['修改前 · 外门消失','修改后 · 外门向外开启'],
    detail:['© OpenStreetMap 贡献者 · ODbL','独立实走　/　均为半速'],width:1920,height:74})
  const screenCrop=[280,88,720,540],crop='crop=720:540:280:88,scale=960:720'
  ff([...films.flatMap(r=>input(r.source,r.start)),'-i',header,'-filter_complex_threads','2',
    '-filter_complex','[0:v]'+crop+'[a];[1:v]'+crop+'[b];[a][b]hstack=inputs=2,pad=1920:794:0:74[p];'+
    '[p][2:v]overlay=repeatlast=1,setpts=2*PTS,setsar=1[v]',
    '-map','[v]','-frames:v','292','-an',...enc,'-movflags','+faststart',output(stem)])
  assert.equal(count(output(stem)),292)
  const recordings=films.map(f=>({source:relative(root,f.source),start:f.start}))
  fs.writeFileSync(output(stem).replace('.mp4','.json'),JSON.stringify({screenCrop,speed:.5,recordings},null,2)+'\n')
}
// Preserve every frame and hold from two independent, real-time pans.
async function pan(tmp,before,after,approach){
  const stem=approach?'钢台转身·两版慢放':'从水边转向峡湾·两版慢放'
  const mark=approach?'三层步道':'返回上层'
  const films=[before,after].map(dir=>{
    const source=resolve(dir,'deck.mp4'),movie=read(resolve(dir,'deck.json'))
    assert.equal(movie.width,1280);assert.equal(movie.height,720);assert.equal(movie.fps,30)
    assert.deepEqual(movie.errors,[])
    const [at]=movie.stamps.find(([,key])=>key===mark)
    const start=at-(approach ? .34 : .3)
    assert(start>0&&start+4<movie.seconds)
    const slow=movie.animation.slow.filter(q=>q.at>=at&&q.at<at+3)
    return {source,start,at,slow}
  })
  const header=join(tmp,'pan.png')
  await ribbon(header,{titles:approach?['转向钢台 · 调整前','转向钢台 · 调整后']:['从水边回望 · 调整前','从水边回望 · 调整后'],
    detail:['© OpenStreetMap 贡献者 · ODbL','两次实走　/　均为四倍慢放'],width:1920,height:68})
  ff([...films.flatMap(r=>input(r.source,r.start)),'-i',header,'-filter_complex_threads','2',
     '-filter_complex','[0:v]scale=960:540,setsar=1[a];[1:v]scale=960:540,setsar=1[b];'+
     '[a][b]hstack=inputs=2,pad=1920:608:0:68[p];[p][2:v]overlay=repeatlast=1,setpts=4*PTS,setsar=1[v]',
     '-map','[v]','-frames:v','480','-an',...enc,'-movflags','+faststart',output(stem)])
  assert.equal(count(output(stem)),480)
  const recordings=films.map(r=>({...r,source:relative(root,r.source)}))
  fs.writeFileSync(output(stem).replace('.mp4','.json'),JSON.stringify({mark,speed:.25,recordings},null,2)+'\n')
}
async function label(tab,s,out){
  const png=await tab.evaluate(async({title,area,caption,photo,by,duo,route})=>{
    const cv=document.createElement('canvas')
    cv.width=1920;cv.height=1080
    const g=cv.getContext('2d')
    const white='#f8f8f3',green='#c4e8ac',slate='#bdccc8',tan='#f8d79e',blue='#b6d6f3'
    g.textBaseline='middle'
    function text(x,y,sz,content,col=white,weight=550,max=1800){
      g.font=weight+' '+sz+'px "PingFang SC","Helvetica Neue",sans-serif'
      if(g.measureText(content).width>max)throw Error('Long label '+content)
      g.fillStyle=col;g.fillText(content,x,y)
    }
    function tag(x,y,content,color){
      g.fillStyle=color;g.fillRect(x,y-14,4,27)
      text(x+16,y,26,content,color,600,662)
    }
    if(route){
      // The map and both action buttons must stay readable throughout.
      const font='600 32px "PingFang SC","Helvetica Neue",sans-serif'
      g.font=font
      const w=Math.ceil(g.measureText(route).width)+74,x=(1920-w)*.5
      if(w>1000)throw Error('Long route label '+route)
      g.fillStyle='rgba(9,22,22,.91)'
      g.beginPath();g.roundRect(x,24,w,70,35);g.fill()
      g.fillStyle=green;g.beginPath();g.arc(x+26,59,5,0,2*Math.PI);g.fill()
      text(x+45,59,32,route,white,600)
    }else if(photo||duo){
      g.fillStyle='#101918';g.fillRect(0,0,1920,1080)
      text(54,54,23,area,green,580)
      text(52,115,48,title,white,620,1100)
      if(photo){
        const img=new Image()
        img.src=photo;await img.decode()
        const h=img.width/1.5
        g.drawImage(img,0,(img.height-h)/2,img.width,h,1242,94,624,416)
        tag(1242,54,'实拍',tan)
        text(1350,54,22,by,slate,520,510)
        tag(1242,552,'原版   /   R35',blue)
        tag(941,117,'新版   /   R36',green)
        text(54,969,27,caption,slate,500,1140)
        text(54,1018,22,'实拍按地标估算机位，两版游戏使用相同镜头和时间。',slate,430,1140)
      }else{
        tag(54,209,'原版   /   R35',blue)
        tag(972,209,'新版   /   R36',green)
        text(54,937,30,caption,white,550)
        text(54,999,24,by,slate,420,1210)
      }
    }else{
      const v=g.createLinearGradient(0,745,0,1080)
      v.addColorStop(0,'rgba(8,17,17,0)');v.addColorStop(1,'rgba(8,17,17,.81)')
      g.fillStyle=v;g.fillRect(0,745,1920,335)
      text(58,915,25,area,green,600)
      text(56,988,52,title,white,630)
    }
    // Keep the explicit map credit when the footage is cropped or
    // reduced for comparison. The uncut walks also include it in-game.
    if(photo||duo)text(1420,1017,21,'© OpenStreetMap 贡献者   /   ODbL',slate,500,459)
    return cv.toDataURL('image/png').split(',')[1]
  },{...s,photo:s.photo?'data:image/jpeg;base64,'+fs.readFileSync(file(s.photo)).toString('base64'):null})
  fs.writeFileSync(out,Buffer.from(png,'base64'))
}
function cutList(){
  const at=(id,name,t)=>{
    // The bay window appears both before takeoff and near the end.
    const a=read('delivery/'+src[id]+'.json'),hit=a.stamps.findLast(e=>e[1]===name)
    assert(hit,id+' '+name);assert(!a.errors.length)
    return Math.max(0,hit[0]+t)
  }
  const real=(id,start,delta,d,area,title)=>({v:output(src[id]),s:at(id,start,delta),d,area:'游戏实录    /    '+area,title})
  const twin=(area,title,lens,caption,photo,by,group='Moving')=>({d:4,area,title,caption,photo,by,duo:!photo,
    s:album(group,lens),lens,group})
  return [
    real('walk','支脚贴地',-6.4,6.9,'KIRKJUFELL    ·    冰岛西部','把家停在教会山下'),
    {v:file('watch/videos/C.mp4'),s:.2,d:6.9,quad:true},
    twin('KIRKJUFELL    /    南坡','从南岸望向山脊','day98','顺着坡面的横向岩带，往下看山脚的草场和道路。',
      'cabins/south/refs/98.jpg','Mustang Joe    /    CC0'),
    {...twin('KIRKJUFELLSÁ    /    南谷','沿着溪流往上游飞','foothill36',
      '留意河谷左侧的台地、右侧岩脊和山脚的沟壑。',null,
      '新版在南谷加密了地形，用四块三维高斯补充沿坡的细纹。','Valley'),d:5},
    real('walk','走下门廊',-1.7,7.1,'出门','走下台阶，踏上草地'),
    twin('KIRKJUFELLSFOSS    /    下潭','两层水帘之间的分水岩','bank84full','实拍的水丝受快门速度影响。游戏里的水雾随落水点变化。',
      'reference/84.jpg','Joe deSousa    /    CC0'),
    real('walk','上瀑观景台',1.5,6.3,'上瀑观景台','沿栏杆俯看上瀑'),
    twin('KIRKJUFELLSFOSS    /    步道','旧照片里的河湾','site99full','两版均保留现在的观景台，左侧栏杆挡住了一部分水面。',
      'cabins/south/refs/99.jpg','Joe deSousa    /    CC0'),
    {...real('walk','按 C 对准山和瀑布',-.5,6.6,'观景台中层','山瀑同框'),clean:true},
    real('deck','上瀑石滩 · 丰水',.17,4.5,'上瀑石滩    /    L 切换水量','丰水漫过了砾石滩'),
    real('deck','上瀑石滩 · 枯水',.17,4.5,'上瀑石滩    /    L 切换水量','枯水时露出的河床'),
    twin('KIRKJUFELLSFOSS    /    晴昼','上潭露出的砾石滩','gravel32',
      '枯水时石冠变干，背光处的碎石和缝里的薄水仍然偏暗。',null,
      '两版都按 32 号实拍估算的机位取景，保留新观景台。','LowWater'),
    real('cascade','沿石阶下山',.16,4.9,'下瀑步道','从南岸走到下潭'),
    real('cascade','双瀑近景 · 常水',.17,4.5,'下瀑步道    /    常水    ·    慢门','站在绳栏边看两道瀑布'),
    real('cascade','双瀑近景 · 丰水',.17,4.5,'下瀑步道    /    丰水    ·    即时','水流漫过石滩，白浪向外翻滚'),
    real('cascade','双瀑近景 · 春雾',.17,4.5,'五月春雾    /    丰水    ·    即时','低云下的双瀑'),
    twin('KIRKJUFELLSFOSS    /    秋晴','飞沫绕过岩檐','fall137full',
      '看右边黑岩露出的部分、两侧向外翻的水花和近处三角石的水线。',null,
      '两版都用丰水，机位参照 137 号实拍。水位和流速由影像推断。','HighWater'),
    real('farm','过旧桥',.4,4.8,'前往牧场','穿过步桥，往山脚走'),
    real('farm','横穿 54 号公路',.75,4.6,'前往牧场','穿过公路，走进草场'),
    real('farm','牧场的弯路',14.1,4.7,'前往牧场','沿碎石路靠近红屋'),
    twin('HÁLSABÓL    /    两座木屋','檐下的木板与门廊','facade02','沿栏杆横梁往下看，注意支柱、木板和门廊底下的阴影。',null,
      '机位参照 Hálsaból 经营方的相册，屋檐间距按多段航拍估算。'),
    real('farm','走到红屋前',8,5.6,'牧场','走到红屋的木门廊'),
    real('village','落在小镇',-7.6,6.8,'GRUNDARFJÖRÐUR    /    西岸','把家停在海边的草坪上'),
    real('village','转进住宅街',5.9,5.4,'SÆBÓL    /    住宅街','沿车库与院墙走到街口'),
    real('village','在海边看教会山',3.16,4.92,'SÆBÓL    /    石堤','从海岸回望教会山'),
    real('coast','穿过安全岛',-.5,4.4,'小镇到双瀑    /    另一段长途徒步','穿过安全岛，接上山侧步道'),
    real('coast','回望堤后的浅水',1.21,5.86,'54 号公路    /    海湾','堤内浅水有自己的倒影'),
    {...real('ring','点海面查看附近的落点',-.33,4.94,'GRUNDARFJÖRÐUR    /    海湾','白圈是点击处，橙点是能停靠的空地'),route:'点击海面　·　白圈是点击处，橙点是实际落点'},
    {...real('ring','在地图上自己选草地',.55,5.92,'FÁKAFELL    /    自选落点','拖动地图，选中跑道内的草坪'),route:'马场　·　选中跑道内的草坪'},
    real('ring','落在跑道中间的草坪',-5.12,5.9,'FÁKAFELL    /    自选落点','飞屋停进跑道中央'),
    real('ring','从东弯看马厩',-.8,4.68,'FÁKAFELL    /    碎石跑道','从跑道东弯望向马厩'),
    real('ring','回看跑道里的飞屋',.08,4.94,'FÁKAFELL    /    碎石跑道','从北边的直道回望飞屋'),
    {...real('ring','在地图上看一圈脚印',.06,5.82,'FÁKAFELL    /    足迹','绕场一圈，沿草地走回家'),route:'马场　·　绕跑道一圈的足迹'},
    {...real('walk','地图上沿脚印回家',-.22,4.7,'双瀑北岸返程','在地图上找到自己的脚印'),route:'另一趟徒步　·　从双瀑北岸原路回家'},
    {...real('walk','原路走回旧桥',5.3,4.8,'北岸返程','走过旧桥'),clean:true},
    real('walk','沿原梯回屋',-2.8,10.3,'回到飞屋','沿原来的台阶走进家门'),
    real('pilot','起飞向右转',-.45,5.3,'自由驾驶','转向山脚，再度升空'),
    real('pilot','进入极光夜',-.73,3.73,'自由驾驶    /    Y 切换天色','飞到山脊边，点亮极光'),
    real('pilot','飞行中进屋',-1.0,5.43,'空中驾驶    /    V 进出飞屋','从阳台正对教会山'),
    real('pilot','客厅飘窗',-.97,5.8,'屋内视角    /    K 换窗','转到客厅飘窗，再到纸灯旁'),
    {...real('ring','回到窗边',1.66,6.04,'马场上空    /    灯下的窗户','从家里看极光'),end:true}
  ]
}
async function feature(tmp){
  const cuts=cutList()
  const windowIndex=cuts.findIndex(q=>q.title==='转到客厅飘窗，再到纸灯旁')
  const a=cuts[windowIndex-1],b=cuts[windowIndex]
  assert(a.v===b.v&&Math.abs(a.s+a.d-b.s)<1/30,'The return to the cabin must be continuous')
  const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  await page.context().setOffline(true)
  try{
    for(const [i,shot] of cuts.entries()){
      if(!shot.quad&&!shot.clean)await label(page,shot,join(tmp,i+'.png'))
    }
  }finally{await browser.close()}
  let frames=0
  const timeline=[]
  const parts=[]
  for(const [i,shot] of cuts.entries()){
    const {s,d,v,quad,clean,photo,duo,group='Moving'}=shot,n=Math.round(d*30)
    let args,filter
    const insert=join(tmp,i+'.png')
    if(quad||clean){
      args=input(v,s)
      filter='[0:v]scale=1920:1080:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos,'+
        'pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x101918[out]'
    }else if(photo||duo){
      const w=photo?624:894,h=photo?416:596
      args=[...input(file('old/'+group+'/survey.mp4'),s),...input(file('new/'+group+'/survey.mp4'),s),
        '-loop','1','-framerate','30','-i',insert]
      const fit=group==='LowWater'?'crop=iw:trunc(iw/3)*2,scale=':'crop=trunc(ih*1.5/2)*2:ih,scale='
      filter='[0:v]'+fit+w+':'+h+':flags=lanczos[a];[1:v]'+fit+(photo?'1134:756':'894:596')+
        ':flags=lanczos[b];[2:v][a]overlay='+(photo?'1242:588':'54:250')+
        '[under];[under][b]overlay='+(photo?'54:164':'972:250')+'[out]'
    }else{
      args=[...input(v,s),'-i',insert]
      filter='[0:v]scale=1920:1080:flags=lanczos[a];[a][1:v]overlay=repeatlast=1'+
        (shot.end?',fade=t=out:st='+(d-.72)+':d=0.72':'')+'[out]'
    }
    const part=join(tmp,i+'.mp4')
    ff([...args,'-filter_complex_threads','2','-filter_complex',filter+';[out]setsar=1,format=yuv420p[v]',
      '-map','[v]','-an','-frames:v',String(n),...enc,part])
    assert.equal(count(part),n,shot.title||v)
    timeline.push({...shot,d:n/30,v:v?.startsWith(root)?v.slice(root.length+1):v,at:frames/30,frames:n})
    parts.push("file '"+i+".mp4'")
    frames+=n
    console.log(i,frames,shot.title||v)
  }
  fs.writeFileSync(join(tmp,'parts.txt'),parts.join('\n')+'\n')
  // Only the procedural sound of the game. No audio from external
  // footage or the desktop is part of this edit.
  const total=frames/30
  // Keep footsteps in time with the screen recording. Non-live
  // comparisons use only wind / river from the game at rest.
  const beds=[],filters=[],atWalk=cuts.find(q=>q.area?.endsWith('上瀑观景台')).s
  cuts.forEach(({v,s,quad,lens,end},i)=>{
    // The audio cut must end on the same frame as the rendered picture.
    const d=timeline[i].frames/30
    if(v&&!quad)beds.push(...input(v,s))
    else if(['bank84full','site99full','gravel32','fall137full'].includes(lens))beds.push(...input(output(src.walk),atWalk))
    else beds.push(...input(output(src.pilot),2))
    const tail=end?1.2:.14
    filters.push('['+(i+1)+':a]aresample=48000,apad,atrim=duration='+d+
      ',asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st='+(d-tail)+':d='+tail+'[s'+i+']')
  })
  filters.push(cuts.map((_,i)=>'[s'+i+']').join('')+'concat=n='+cuts.length+':v=0:a=1[a]')
  ff(['-f','concat','-safe','0','-i',join(tmp,'parts.txt'),...beds,
    '-filter_complex_threads','2','-filter_complex',filters.join(';'),
    '-map','0:v','-map','[a]','-t',String(total),'-c:v','copy','-c:a','aac','-b:a','160k',
    '-movflags','+faststart',output(review)])
  assert.equal(count(output(review)),frames)
  fs.writeFileSync(output(review).replace('.mp4','.json'),JSON.stringify({frames,total,timeline},null,2)+'\n')
}
const work=fs.mkdtempSync(file('film-work-'))
;(async()=>{
  if(process.argv[2]==='--porch')return doors(work,process.argv[3],process.argv[4])
  if(process.argv[2]==='--pan')return pan(work,process.argv[3],process.argv[4],process.argv[5]==='entry')
  if(process.argv[2]==='--shore-only')return overflight(work,'Shore')
  if(!process.argv.includes('--edit-only'))await overflight(work)
  if(!process.argv.includes('--valley-only')&&!process.argv.includes('--edit-only'))await overflight(work,'Shore')
  if(!process.argv.includes('--valley-only'))await feature(work)
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(work,{recursive:true,force:true}))
