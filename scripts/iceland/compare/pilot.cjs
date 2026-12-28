/* Manual flight through the west fields. Drive only through the game's menu
 * and keyboard. Read the QA pose for steering cues and a separate DEM log.
 * node scripts/iceland/compare/pilot.cjs LABEL INPUT.html [short|wide]
 * Requires Chrome and ffmpeg. Output is a silent compositor recording.
 */
const toggleHud=require('../hud-key.cjs')
const {chromium}=require('playwright-core')
const {spawn}=require('node:child_process')
const {mkdirSync,writeFileSync}=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const [label,input,pass='short']=process.argv.slice(2)
if(!label||!input||!/^[a-z0-9_-]{1,24}$/i.test(label)||!['short','wide'].includes(pass))
  throw Error('pilot.cjs LABEL INPUT.html [short|wide]')
const wide=pass==='wide'
const width=Number(process.env.CAPTURE_WIDTH||(wide?1440:1280)),height=width*9/16,fps=30
if(!Number.isInteger(width)||width<=0||width%32)throw Error('CAPTURE_WIDTH must be a multiple of 32')
const dir=resolve(process.env.CAPTURE_ROOT||'/tmp/ai-runs/home/kirk-real/pasture14/cockpit',label)
const out=resolve(dir,'flight')
mkdirSync(dir,{recursive:true})

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const p=await browser.newPage({viewport:{width,height}})
  let pipe,timer
  try{
    const errors=[],stamps=[],trace=[],holds=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1024))})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    p.setDefaultTimeout(42000)
    await p.context().setOffline(true)
    const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
    const click=s=>p.locator(s).click(),delay=ms=>p.waitForTimeout(ms)
    await p.goto(pathToFileURL(resolve(input)).href+'#qa')
    await p.waitForFunction(()=>document.getElementById('boot').hidden&&window.home)
    await press('g')
    await click('[data-view=iceland]')
    await p.waitForFunction(()=>document.body.classList.contains('iceland'))
    await delay(3200)
    if(errors.length)throw Error(errors.join('\n'))
    const client=await p.context().newCDPSession(p)
    const encoder=process.env.CAPTURE_HW==='1'&&process.platform==='darwin'?
      ['-c:v','h264_videotoolbox','-q:v',process.env.CAPTURE_QUALITY||(wide?'68':'64')]:
      ['-c:v','libx264','-preset','fast','-crf',process.env.CRF||'21']
    pipe=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','image2pipe','-framerate',String(fps),
      '-vcodec','mjpeg','-i','pipe:0','-an',...encoder,'-pix_fmt','yuv420p','-movflags','+faststart',
      out+'.mp4'],{stdio:['pipe','ignore','inherit']})
    const finished=new Promise(done=>pipe.on('close',done))
    const fail=e=>{errors.push(e.message);p.close().catch(()=>{})}
    pipe.on('error',fail)
    pipe.stdin.on('error',fail)
    let begin,last,previous,frames=0,received=0,unique=0,worstGap=0
    // Resample compositor timestamps at 30 Hz. Record all repeats so a
    // slow capture cannot be mistaken for the game's interactive frame rate.
    client.on('Page.screencastFrame',({sessionId,data,metadata})=>{
      if(pipe.stdin.writableEnded)return
      const t=metadata.timestamp
      if(begin==null)begin=previous=t
      worstGap=Math.max(worstGap,t-previous)
      previous=t
      received++
      if(worstGap>2)return fail(Error('Interrupted capture'))
      const at=Math.round((t-begin)*fps)
      if(at>=frames){
        if(last&&at>frames)holds.push({at:frames/fps,frames:at-frames})
        while(last&&frames<at){pipe.stdin.write(last);frames++}
        last=Buffer.from(data,'base64')
        pipe.stdin.write(last)
        frames++
        unique++
      }
      const ack=()=>client.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
      if(pipe.stdin.writableLength>16777216)pipe.stdin.once('drain',ack)
      else ack()
    })

    const mark=text=>{
      const stamp=[+(frames/fps).toFixed(2),text]
      stamps.push(stamp)
      console.log(...stamp)
    }
    const log=async text=>{
      const row=await p.evaluate(()=>{
        // Same ENU origin and two hull rings as the Iceland pilot. This
        // diagnostic samples only the terrain, excluding structures.
        const f=home.voyage.f,h=home.atlas.outside.landscape.terrain.elevation
        const e=18-f.x,n=f.z-44,y=25+f.alt
        let floor=h(e,n)
        for(const r of [5.4,10.1])for(let k=0;k<20;k++)
          floor=Math.max(floor,h(e+r*Math.sin(k*Math.PI/10),n+r*Math.cos(k*Math.PI/10)))
        return [e,n,y,f.yaw,f.speed,y-h(e,n),y-floor,home.atlas.outside.landscape.sky]
      })
      trace.push([+(frames/fps).toFixed(2),...row.map(x=>+x.toFixed(3))])
      if(text)mark(text)
    }
    const bearing=async(yaw,left=false,inside=false)=>{
      const key=inside?(left?'ArrowLeft':'ArrowRight'):(left?'a':'d')
      await down(key)
      await p.waitForFunction(([y,turn])=>turn?home.voyage.f.yaw>=y:home.voyage.f.yaw<=y,[yaw,left])
      await up(key)
    }
    const north=n=>p.waitForFunction(z=>home.voyage.f.z-44>=z,n)
    const sky=async name=>{
      for(let i=0;i<5;i++){
        if(await p.locator('#change-sky [data-sky-name]').textContent()===name)return
        await press('y')
      }
      throw Error('无法切换天色至'+name)
    }
    const seat=async(name,text)=>{
      await press('k')
      if(await p.locator('body').getAttribute('data-ice-seat')!==name)throw Error('Expected '+name)
      mark(text)
    }
    await client.send('Page.startScreencast',{format:'jpeg',quality:94,maxWidth:width,maxHeight:height,everyNthFrame:1})
    timer=setInterval(()=>log().catch(e=>errors.push(e.message)),175)
    mark('从阳台出发')
    await delay(680);await press('t');await click('[data-sky="2"]')
    await delay(800);await click('#launch');await delay(1600)
    await log('接管飞屋');await toggleHud(p)
    await bearing(wide?.395:.331,true)
    await down('w');await down('Shift')
    await north(390);await log('飞向西侧草场')
    await north(675);await up('Shift')
    await bearing(.002)
    await north(817);await down('q');await north(wide?908:861);await up('q')
    await log('接近实测草沟')
    await bearing(wide?-1.17:-.91)
    await north(wide?965:919);await log('越过草沟')
    await p.waitForFunction(e=>18-home.voyage.f.x>=e,wide?-192:-189)
    await bearing(wide?-.21:-.33,true)
    await north(wide?1062:1001);await log('牧场东侧')
    await up('w');await delay(700);await press('v');await delay(800)
    await log('进屋后继续驾驶')
    await down('ArrowUp');await bearing(.035,true,true)
    await north(wide?1225:1175);await up('ArrowUp')
    await log('从阳台看山脚')
    await delay(630);await press('v');await delay(1060)
    await sky('秋暮');await log('秋暮')
    await down('w');await delay(1800);await up('w')
    await sky('极光');await press('v');await delay(2150)
    await seat('bay','客厅飘窗');await log('家里看极光');await delay(2450)
    await seat('lamp','灯下看山');await delay(2150);await toggleHud(p);await delay(860)
    clearInterval(timer)
    await client.send('Page.stopScreencast')
    pipe.stdin.end()
    if(await finished!==0)throw Error('Video encoding failed')
    const keys=['seconds','east','north','altitude','yaw','speed','clearanceCentre','clearanceHullDEM','sky']
    writeFileSync(out+'-trace.json',JSON.stringify({keys,trace},null,1)+'\n')
    const report={pass,width,height,encoder:encoder[1],fps,received,unique,frames,seconds:frames/fps,worstGap,stamps,holds,errors}
    writeFileSync(out+'.json',JSON.stringify(report,null,2)+'\n')
    console.log(out+'.mp4',report.seconds.toFixed(2)+' s',unique+'/'+frames,errors)
    if(errors.length||!frames||unique/frames<.75)throw Error('Screen capture failed')
  }finally{
    clearInterval(timer)
    if(pipe&&!pipe.stdin.writableEnded)pipe.stdin.end()
    await browser.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
