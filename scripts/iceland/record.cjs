/* Real-time screen capture of the offline game via the Chrome compositor.
 * No injected camera moves or replacement frames. Requires ffmpeg on PATH.
 * node scripts/iceland/record.cjs r1 [summit|pasture|full|review|flight|window|home|ticket|walk|aurora|ramble|trek|deck|overland|coast|village|ring|cascade]
 */
const toggleHud=require('./hud-key.cjs')
const {chromium}=require('playwright-core')
const {spawn,execFileSync}=require('node:child_process')
const {mkdirSync,writeFileSync,unlinkSync}=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const [round='test',track='review']=process.argv.slice(2)
const foot=['trek','deck','overland','coast','village','ring','cascade'].includes(track)
if(!/^[a-z0-9_-]{1,24}$/i.test(round)||!foot&&!['summit','pasture','review','full','flight','window','home','ticket','walk','aurora','ramble'].includes(track))throw Error('invalid recording name')
const fromHome=track==='home'||track==='ticket'
const dir=resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/iceland/review',round)
mkdirSync(dir,{recursive:true})
const sound=process.env.LOCAL_AUDIO==='1'
const fps=30,width=Number(process.env.CAPTURE_WIDTH||1536),height=width*9/16
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 let pipe,client,onFrame,finished
 try{
  const p=await browser.newPage({viewport:{width,height}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,1024))})
  p.setDefaultTimeout(35000)
  await p.context().setOffline(true)
  const press=k=>p.keyboard.press(k),click=k=>p.locator(k).click(),delay=ms=>p.waitForTimeout(ms)
  // The control continues to update when the HUD is hidden. Reading the
  // label also keeps older three-light builds usable for comparisons.
  const sky=async name=>{
    const control=p.locator('#change-sky [data-sky-name]')
    const visited=new Set()
    for(;;){
      const current=await control.textContent()
      if(current===name)return
      if(visited.has(current))break
      visited.add(current)
      await press('y')
    }
    throw Error('无法切换天色至'+name)
  }
  const hold=async(keys,ms)=>{
    for(const k of keys)await p.keyboard.down(k)
    await delay(ms)
    for(const k of keys)await p.keyboard.up(k)
  }
  const entry=process.env.CAPTURE_FILE||resolve(__dirname,'../../我们的家.html')
  await p.goto(pathToFileURL(entry).href+(foot?'#qa':fromHome?'':'#iceland'))
  if(foot){
    await p.waitForFunction(()=>window.home&&document.getElementById('boot').hidden)
    await press('g');await click('[data-view=iceland]')
  }
  await p.waitForFunction(ice=>document.getElementById('boot').hidden&&document.body.classList.contains('iceland')===ice,!fromHome)
  await delay(3200)
  if(errors.length)throw Error(errors.join('\n'))
  client=await p.context().newCDPSession(p)
  const out=resolve(dir,track)
  let audioDelay=0
  const beginAudio=async()=>{
    await press('n')
    await p.waitForFunction(()=>window.gameAudio&&document.getElementById('ice-audio').getAttribute('aria-pressed')==='true')
    if(!fromHome)await delay(520)
    if(track!=='aurora')await p.evaluate(()=>window.gameAudio.media.start())
  }
  if(sound){
    // Capture only the game's sound bus. No microphone or system audio.
    await p.evaluate(()=>{
      const original=AudioNode.prototype.connect
      AudioNode.prototype.connect=function(target,...options){
        if(target===this.context.destination&&!window.gameAudio){
          const dest=this.context.createMediaStreamDestination()
          const media=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000})
          const data=[]
          media.ondataavailable=e=>data.push(e.data)
          const done=new Promise(resolve=>media.onstop=()=>{
            const file=new FileReader()
            file.onload=()=>resolve(file.result.split(',')[1])
            file.readAsDataURL(new Blob(data,{type:'audio/webm'}))
          })
          window.gameAudio={media,done,dest}
        }
        if(target===this.context.destination&&window.gameAudio?.dest.context===this.context){
          original.call(this,window.gameAudio.dest)
        }
        return original.call(this,target,...options)
      }
    })
    if(!fromHome)await beginAudio()
  }
  // Keep encoding off the CPU during longer live tests on Apple silicon.
  const encoder=process.env.CAPTURE_HW==='1'&&process.platform==='darwin'?
    ['-c:v','h264_videotoolbox','-q:v',process.env.CAPTURE_QUALITY||'64']:
    ['-c:v','libx264','-preset','fast','-crf',process.env.CRF||'21']
  pipe=spawn('ffmpeg',['-nostdin','-hide_banner','-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
    '-an',...encoder,'-pix_fmt','yuv420p','-movflags','+faststart',out+(sound?'-video.mp4':'.mp4')],{stdio:['pipe','ignore','inherit']})
  // Flush or close the encoder even if a waypoint assertion fails.
  // A late frame must not hide the original failure with a pipe error.
  let encoderError
  finished=new Promise(done=>{
    pipe.on('error',e=>{encoderError??=e})
    pipe.stdin.on('error',e=>{encoderError??=e})
    pipe.on('close',code=>{if(code!==0)encoderError??=Error('ffmpeg '+code);done()})
  })
  let begin,last,total=0,received=0,unique=0,gap=0,worstAt=0,lastTime=0,interrupted=false
  const stamps=[],holds=[]
  let openingIceland=false
  const loads=[]
  const waypoints=[],windows=[]
  async function travelling(minimum){
    const state=await p.evaluate(()=>({
      distance:parseFloat(document.getElementById('mileage')?.textContent),
      altitude:document.getElementById('height')?.textContent,
      automatic:document.getElementById('tour')?.textContent==='接管',
      clear:document.body.classList.contains('scenic')
    }))
    waypoints.push({seconds:total/fps,...state})
    if(!state.automatic||!state.clear||!(state.distance>=minimum))
      throw Error('Tour interrupted '+JSON.stringify(state))
  }
  const mark=label=>{
    const item=[Number((total/fps).toFixed(2)),label]
    stamps.push(item);console.log(...item)
  }
  const seat=async expected=>{
    await press('k')
    const observed=await p.locator('body').getAttribute('data-ice-seat')
    if(observed!==expected)throw Error('unexpected seat '+observed)
    mark({bay:'客厅飘窗',lamp:'灯下看山',balcony:'阳台'}[observed])
  }
  onFrame=({sessionId,data,metadata})=>{
    if(!pipe.stdin.writable||encoderError){
      if(encoderError&&!interrupted){
        interrupted=true
        console.error(encoderError)
        p.close().catch(()=>{})
      }
      return
    }
    const stamp=metadata.timestamp
    if(begin==null){begin=lastTime=stamp}
    const count=Math.round((stamp-begin)*fps)+1
    const interval=stamp-lastTime
    if(interval>gap){gap=interval;worstAt=total/fps}
    lastTime=stamp;received++
    // A sleeping host can jump forward by minutes. Never queue thousands of
    // copies of one frame or publish a recording from an interrupted session.
    // A cold scene switch can block the compositor while meshes upload.
    // Keep the entire hold in the film and log its duration separately.
    // The two-second interruption guard still applies to the actual flight.
    if(openingIceland&&interval>2&&interval<10){
      loads.push({at:total/fps,seconds:interval})
      console.log('冰岛首次载入停帧',interval.toFixed(3))
    }else if(interval>2){
      if(!interrupted){
        interrupted=true;errors.push('recording interrupted for '+interval.toFixed(2)+' seconds')
        console.error(errors.at(-1))
        p.close().catch(()=>{})
      }
      return
    }
    if(count>total){
      const jpeg=Buffer.from(data,'base64')
      if(last&&count>total+1&&(holds.length<100||count>total+2&&holds.length<1024))
        holds.push({at:total/fps,frames:count-total-1})
      while(total<count-1&&last){pipe.stdin.write(last);total++}
      pipe.stdin.write(jpeg);last=jpeg;total++;unique++
    }
    if(pipe.stdin.writableLength>16777216){
      pipe.stdin.once('drain',()=>client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{}))
    }else client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  }
  client.on('Page.screencastFrame',onFrame)
  if(track==='aurora'){
    // Start the capture once the real flight menu is closed. Stay at the
    // same window for the entire orbit, without steering or changing skies.
    await press('t');await click('#start-inside');await click('#launch-tour')
    await toggleHud(p)
    await p.waitForFunction(()=>document.body.matches('.cabin.scenic')&&document.getElementById('tour').textContent==='接管')
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    if(sound)await p.evaluate(()=>window.gameAudio.media.start())
  }
  // Browser animation timing and screencast delivery have separate
  // clocks. Record both so a late JPEG isn't counted as a stalled game.
  const timing=foot?await p.evaluateHandle(()=>{
    const start=performance.now(),slow=[],tasks=[]
    let then=0,maxMs=0,frames=0,id
    function tick(t){
      if(then>0){
        const ms=t-then
        maxMs=Math.max(maxMs,ms)
        if(ms>66.7&&slow.length<1024)slow.push({at:(then-start)/1000,ms})
      }
      frames++;then=t;id=requestAnimationFrame(tick)
    }
    const observer=new PerformanceObserver(list=>{
      for(const q of list.getEntries())if(tasks.length<256)
        tasks.push({at:(q.startTime-start)/1000,ms:q.duration})
    })
    if(PerformanceObserver.supportedEntryTypes.includes('longtask'))observer.observe({type:'longtask'})
    id=requestAnimationFrame(tick)
    return ()=>{
      cancelAnimationFrame(id);observer.disconnect()
      return {frames,maxMs,slow,tasks,duration:(then-start)/1000}
    }
  }):null
  await client.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:width,maxHeight:height,everyNthFrame:1})
  if(track==='review'||track==='window'){
    mark('阳台 · 极光');await delay(1450)
    await toggleHud(p);await delay(3500)
    await seat('bay');await delay(2650);await seat('lamp');await delay(3100)
    await seat('balcony');await delay(2050)
    mark('阳台 · 落日');await sky('落日');await delay(3350)
    mark('阳台 · 白昼');await sky('白昼');await delay(3500)
    if(track==='window'){
      mark('阳台 · 秋暮');await sky('秋暮');await delay(5600)
      if(!process.env.LEGACY_SKIES){
        mark('阳台 · 秋晴');await sky('秋晴');await delay(4000)
        mark('阳台 · 晴昼');await sky('晴昼');await delay(5100)
        mark('阳台 · 春雾');await sky('春雾');await delay(5100)
      }
      await sky('极光');await delay(2650)
    }
    await toggleHud(p)
  }
  if(track==='aurora'){
    mark('从阳台起飞')
    await p.waitForFunction(()=>document.getElementById('tour').textContent==='环游',null,{timeout:220000})
    if(!await p.locator('body.cabin.scenic[data-ice-seat=balcony]').count())throw Error('left balcony before arrival')
    mark('回到双瀑');await delay(3200)
  }else if(foot){
    await require('./on-foot.cjs')({p,width,height,track,mark,waypoints,windows,press,click,delay,out,sky})
  }else if(track==='ramble'){
    // Use only the public travel controls and their displayed odometer.
    // Keep the actual approach, door opening and walk back in the video.
    mark('从家里出发');await delay(1280);await press('t')
    await click('[data-sky="2"]');await delay(1160)
    mark('前往双瀑步道');await click('#launch-land')
    await delay(1120);await toggleHud(p)
    await p.waitForSelector('body.ashore')
    mark('四脚落地')
    await p.waitForSelector('body.hiking')
    mark('从玄关走到门廊');await delay(4150)
    mark('走下木梯')
    await p.keyboard.down('w')
    try{
      await p.waitForFunction(()=>parseInt(document.getElementById('mileage').textContent)>=12)
      await toggleHud(p);await delay(1300);await toggleHud(p)
      await p.waitForFunction(()=>parseInt(document.getElementById('mileage').textContent)>=26)
    }finally{await p.keyboard.up('w')}
    mark('观景台与旧桥');await delay(780)
    await hold(['ArrowLeft'],353);await delay(1720)
    await hold(['ArrowRight'],477);await delay(1050)
    await hold(['PageDown'],148);await delay(1150)
    mark('回看飞屋');await press('f');await delay(1950)
    await toggleHud(p);await delay(750)
    mark('回到门前');await press('b');await delay(1350)
    await toggleHud(p)
    mark('上楼回家')
    await p.keyboard.down('w')
    try{await p.waitForFunction(()=>document.body.matches('.cabin.ashore'))}
    finally{await p.keyboard.up('w')}
    await delay(2040)
    mark('从原处起飞');await press('v');await delay(1270);await press('h')
    await p.waitForFunction(()=>!document.body.classList.contains('mooring'))
    await hold(['a','w'],1470);await hold(['w','Space'],2370)
    await delay(1250);await toggleHud(p)
    mark('返航');await press('t');await delay(1830)
  }else if(track==='walk'){
    // Cross the existing apartment on foot. No window or room shortcuts.
    const room=async expected=>{
      const actual=(await p.locator('#place').textContent()).trim()
      if(actual!==expected)throw Error('walking route reached '+actual+' instead of '+expected)
    }
    mark('阳台 · 极光');await delay(1730)
    await press('t');await delay(700);await click('#start-inside');await delay(920)
    await click('#launch-tour');mark('沿岸环游 · 留在屋里');await delay(1670)
    await room('休闲阳台')
    mark('从窗前退开');await hold(['s'],755);await delay(510)
    await hold(['d'],700);await room('卧室');mark('卧室');await delay(320)
    await hold(['s'],1710);await hold(['d'],246);await hold(['s'],1400)
    await room('客厅');mark('走进客厅');await hold(['a'],1100);await hold(['s'],208)
    const x=Math.round(width*.68),y=Math.round(height*.49)
    await p.mouse.move(x,y);await p.mouse.click(x,y);await delay(310)
    mark('转身看飘窗')
    for(let i=1;i<=64;i++){
      const t=i/64,u=t*t*(3-2*t)
      await p.mouse.move(x-591*u,y-39*u)
      await delay(10)
    }
    await p.mouse.click(x-591,y-39,{button:'right'})
    await room('客厅');await delay(900)
    await toggleHud(p);mark('看着峡湾后退');await delay(6470)
    await press('v');mark('屋外看同一航段');await delay(4100)
    await toggleHud(p);await press('t');mark('直接回到起点');await delay(1530)
  }else if(track==='ticket'){
    mark('从客厅出发');await delay(1800)
    await press('t');mark('飞屋菜单');await delay(2350)
    await click('#to-iceland');await p.waitForSelector('#start-inside')
    mark('冰岛极光');await delay(2400)
    await click('[data-sky="2"]');await delay(2000)
    mark('选择双瀑越峰');await click('#launch-summit')
    if(sound){await beginAudio();audioDelay=Math.round(total*1000/fps)}
    await delay(2500);await toggleHud(p);await delay(10400)
    await travelling(55);mark('下游回望');await delay(6700)
    await toggleHud(p);await press('t');mark('返回起点');await delay(2700)
  }else if(track==='home'){
    mark('从家里出发');await delay(1850)
    await press('g');mark('窗外 · 选择目的地');await delay(1940)
    openingIceland=true
    await click('[data-view=iceland]')
    await p.waitForFunction(()=>document.body.classList.contains('iceland'))
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
    await delay(80)
    openingIceland=false
    mark('到阳台');await delay(1100)
    if(sound){await beginAudio();audioDelay=Math.round(total*1000/fps)}
    await delay(2550);await toggleHud(p);await delay(2200)
    await seat('bay');await delay(2020);await seat('lamp');await delay(2750)
    await toggleHud(p);await press('t');mark('屋内起飞');await delay(1150)
    await click('#start-inside');await delay(1240);await click('#launch')
    mark('在灯下驾驶');await hold(['ArrowUp','ArrowRight'],580)
    await hold(['ArrowUp','e','Shift'],3300);await hold(['ArrowUp','Shift'],4150)
    await seat('balcony');await delay(2600)
    mark('回到屋外');await press('v');await delay(1440)
    await press('r');mark('接入沿岸环游');await delay(7300)
    await press('v');await delay(2330)
    mark('离开窗边');await hold(['s'],740);await delay(1900)
    await seat('bay');await delay(1700);await seat('lamp');await delay(1780)
    await press('t');mark('直接回到起点');await delay(2600)
  }else if(track!=='window'){
    mark('飞屋菜单');await press('t');await delay(1250)
    if(track==='pasture'){
      await click('[data-sky="2"]');await delay(1230)
      mark('牧场低飞 · 从家出发');await click('#launch-pasture');await delay(2050)
      await toggleHud(p);await delay(17000)
      await travelling(55);mark('正对南坡');await delay(17800)
      mark('沿着车道靠近红屋');await delay(5720)
      mark('从阳台看农舍');await press('v');await delay(8700)
      mark('越过院落');await press('v');await delay(16600)
      mark('回望海湾');await delay(13500)
      mark('从河口飞回双瀑');await delay(23400)
      mark('回到家');await press('v');await delay(2310)
      await sky('极光');mark('阳台 · 极光');await delay(4880)
      await seat('bay');await delay(3360)
      await seat('lamp');await delay(3070)
      await toggleHud(p);await delay(930)
    }else if(track==='summit'){
      await click('[data-sky="2"]');await delay(1320)
      mark('双瀑越峰 · 从阳台起飞');await click('#launch-summit');await delay(2110)
      await toggleHud(p);await delay(11900)
      await travelling(55);mark('从下游回望两级跌水');await delay(17100)
      mark('越过步桥');await delay(11400)
      mark('沿南坡爬升');await delay(8860)
      mark('秋暮 · 南坡');await sky('秋暮');await delay(7480)
      mark('白昼 · 岩台');await sky('白昼');await delay(6110)
      await travelling(650);mark('飞过山顶');await delay(13800)
      mark('转向背坡');await delay(18000)
      mark('傍晚 · 长脊');await sky('落日');await delay(16800)
      mark('极光夜');await sky('极光');await delay(13300)
      mark('飞行中进屋');await press('v');await delay(5860)
      await seat('bay');await delay(3680)
      await seat('lamp');await delay(4100)
      mark('回到屋外');await press('v');await delay(21400)
      await toggleHud(p);await delay(1170)
    }else if(track==='full'||track==='flight'){
      if(track==='full'){
        await click('[data-sky="1"]');await delay(1120)
        await click('[data-sky="2"]');await delay(1190)
        await click('[data-sky="0"]');await delay(1350)
        await click('#start-inside');await delay(510)
        mark('留在屋里 · 从阳台起飞');await click('#launch-tour');await delay(2750)
        await toggleHud(p);await delay(5730)
        mark('从阳台接近教会山');await delay(4980)
        await seat('bay');await delay(2610);await seat('lamp');await delay(3220)
        mark('从灯下到屋外');await press('v');await delay(2800)
        mark('白昼');await sky('白昼');await delay(1200)
      }else{
        await click('[data-sky="2"]');await delay(1100)
        mark('起飞 · 沿溪东移');await click('#launch-tour');await delay(2750)
        await toggleHud(p);await delay(16800)
      }
      await travelling(85);mark('沿东侧水岸向山脊移动');await delay(20500)
      await travelling(595);mark('侧看山脊');await delay(9500)
      mark('日落');await sky('落日');await delay(9000)
      if(track==='full'){
        mark('越过背坡与岬角');await delay(28500)
        mark('极光夜');await sky('极光');await delay(13500)
        mark('回到家中');await press('v');await delay(2280)
        await seat('balcony');await delay(5000);await seat('bay');await delay(2920)
        await seat('lamp');await delay(2480);await seat('balcony');await delay(2320)
        mark('山体西岸');await press('v');await delay(26100)
        mark('落日下的溪流');await sky('落日');await delay(29500)
        await p.waitForFunction(()=>document.querySelector('#tour').textContent==='环游')
        mark('回到瀑布');await toggleHud(p);await delay(2900)
      }
    }else{
      mark('自由驾驶');await click('#launch');await delay(2500)
      await toggleHud(p);await delay(2150)
      mark('起飞向右转');await hold(['w','d'],560);await hold(['w','e'],1900)
      mark('加速沿湖接近山体');await hold(['w','Shift','e'],1500);await hold(['w','Shift'],10300)
      // Leave the right shoulder clear of the balloons as the camera
      // settles behind the ship. This only changes the recorded input.
      mark('左转看山');await hold(['a'],724);await delay(2046)
      mark('日落');await sky('落日');await delay(4100)
      mark('继续前进');await hold(['w'],2450)
      mark('进入极光夜');await sky('极光');await delay(4000)
      mark('飞行中进屋');await press('v');await delay(2600)
      mark('边看边驾驶');await hold(['ArrowLeft','ArrowUp'],840);await delay(1930)
      await seat('bay');await delay(2600);await seat('lamp');await delay(2450)
      mark('重回屋外');await press('v');await toggleHud(p);await delay(1800)
      mark('返航');await click('#homeport');await delay(1950)
    }
  }
  await client.send('Page.stopScreencast')
  client.off('Page.screencastFrame',onFrame)
  const animation=await timing?.evaluate(end=>end())
  if(sound){
    const audio=await p.evaluate(()=>{window.gameAudio.media.stop();return window.gameAudio.done})
    writeFileSync(out+'-audio.webm',Buffer.from(audio,'base64'))
  }
  pipe.stdin.end();await finished
  if(encoderError)throw encoderError
  if(sound){
    execFileSync('ffmpeg',['-hide_banner','-v','error','-y','-i',out+'-video.mp4','-i',out+'-audio.webm',
      '-c:v','copy','-c:a','aac','-b:a','160k','-af','adelay='+audioDelay+':all=1,volume=13dB,alimiter=limit=0.87:level=0,apad',
      '-shortest','-movflags','+faststart',out+'.mp4'])
    unlinkSync(out+'-video.mp4');unlinkSync(out+'-audio.webm')
  }
  const report={track,sound,width,height,encoder:encoder[1],fps,received,unique,frames:total,seconds:total/fps,worstGap:gap,worstAt,animation,loads,stamps,holds,waypoints,windows,errors}
  console.log(report.seconds.toFixed(2)+' s',unique+'/'+total,errors)
  writeFileSync(out+'.json',JSON.stringify(report,null,2)+'\n')
  if(errors.length||!total||unique/total<.75)throw Error('screen capture failed')
 }finally{
  if(onFrame)client.off('Page.screencastFrame',onFrame)
  if(pipe?.stdin.writable)pipe.stdin.end()
  await Promise.all([browser.close(),finished])
 }
}
run().catch(err=>{console.error(err);process.exitCode=1})

