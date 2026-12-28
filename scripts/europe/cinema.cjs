// Offline film, rendered frame by frame from the shipped WebGL scene.
// node scripts/europe/cinema.cjs <scratch dir> proof|reel|film [shot indices...]
// Output uses fixed time and filmback. Re-rendering selected shots does not
// change the visitor phase in the other shots. There are no live web assets.
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {cuts,duration}=require('./itinerary.cjs')
const [dir,mode,...range]=process.argv.slice(2)
assert(dir&&['film','proof','reel'].includes(mode),'Choose external cache path and mode')
const release=process.env.EUROPE_RELEASE||path.resolve(__dirname,'../../教堂之城·飞屋旅行.html')
const full=mode==='film',proof=mode==='proof'
const width=Number(process.env.EUROPE_WIDTH||(full?1920:proof?960:896)),height=width*9/16
const fps=full?24:4
assert(Number.isInteger(height/2))
const out=path.resolve(dir,mode)
fs.mkdirSync(out,{recursive:true})
function encoder(file){
  const options=['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-',
    '-an','-filter_threads','2','-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-threads','4','-preset',full?'medium':'veryfast','-crf',full?'16':'18',
    '-g',String(fps*2),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',file]
  const task=spawn('ffmpeg',options,{stdio:['pipe','ignore','inherit']})
  task.stdin.on('error',()=>{})
  const end=once(task,'close')
  return {
    async put(bytes){
      if(task.exitCode!==null)throw Error('ffmpeg stopped during capture')
      if(!task.stdin.write(bytes))await Promise.race([once(task.stdin,'drain'),end])
    },
    async stop(){task.stdin.end();assert.equal((await end)[0],0,'ffmpeg error')}
  }
}
async function prepare({width,height}){
  const {world:w,flight:f}=europe,cam=w.camera
  cam.clearViewOffset()
  w.resize(width,height,1)
  const film=document.createElement('canvas')
  film.width=width;film.height=height
  const g=film.getContext('2d',{alpha:false})
  const clamp=a=>Math.min(1,Math.max(0,a)),smooth=a=>{const q=clamp(a);return q*q*(3-2*q)}
  const smoothstep=(lo,hi,t)=>smooth((t-lo)/(hi-lo))
  const titleInk='#fff8e8',gold='#f7ddab'
  function label(value,x,y,font,color,spacing=0,align='left'){
    g.save()
    g.font=font;g.fillStyle=color;g.textBaseline='alphabetic'
    g.textAlign=align;g.letterSpacing=spacing+'px'
    g.shadowBlur=12*width/1920;g.shadowColor='#0c1019e0'
    g.shadowOffsetY=2*width/1920
    g.fillText(value,x,y);g.restore()
  }
  function darken(alpha,color='#091019'){
    g.save();g.globalAlpha*=clamp(alpha);g.fillStyle=color;g.fillRect(0,0,1920,1080);g.restore()
  }
  function textLayer(c,t){
    g.setTransform(1,0,0,1,0,0)
    g.drawImage(w.renderer.domElement,0,0,width,height)
    g.save()
    g.scale(width/1920,width/1920)
    if(c.title){
      const a=smoothstep(.56,1.94,t)*smoothstep(6.31,5.1,t)
      darken(.32*a)
      darken(1-smooth(t/1.17))
      g.globalAlpha=a
      const y=18*(1-smoothstep(.57,3.8,t))
      label('教堂之城',974,523+y,'600 106px "Songti SC",serif',titleInk,26,'center')
      label('布拉格   ·   米兰   ·   佛罗伦萨   ·   罗马',964,627+y,'500 30px "Songti SC",serif',titleInk,7,'center')
      g.fillStyle=gold;g.fillRect(909,564+y,102,2)
    }else if(c.caption){
      const a=smoothstep(.16,.87,t)*smoothstep(c.seconds-.22,c.seconds-1.1,t)
      g.globalAlpha=a
      const grad=g.createRadialGradient(148,1010,0,148,1010,785)
      grad.addColorStop(0,'rgba(5,10,19,.64)');grad.addColorStop(.58,'rgba(8,11,18,.24)');grad.addColorStop(1,'rgba(8,11,18,0)')
      g.fillStyle=grad;g.fillRect(0,200,980,880)
      const y=11*(1-smoothstep(0,1.34,t))
      label(c.caption[0],115,895+y,'500 23px "Baskerville",serif',gold,4.6)
      label(c.caption[1],111,975+y,'600 53px "Songti SC",serif',titleInk,4)
    }else if(c.credits){
      darken(.23+.68*smoothstep(0,2,t))
      g.globalAlpha=smoothstep(.59,1.52,t)*smoothstep(c.seconds-.35,c.seconds-1.17,t)
      const mid=(value,y,font,color=titleInk,space=1.7)=>label(value,960+space*.5,y,font,color,space,'center')
      mid('教堂之城',376,'600 68px "Songti SC",serif',titleInk,15)
      mid('实景测绘与影像复原   ·   跨城组合场景',462,'500 29px "Songti SC",serif',gold,5.5)
      g.fillStyle=gold;g.fillRect(920,520,80,1.6)
      const line='400 26px "PingFang SC",sans-serif'
      mid('城市数据   © IPR Praha    ·    三维场景实时渲染',606,line)
      mid('圣维特钟声   Gampe    /    圣母百花钟声   Francesco Bini',661,line)
      mid('街声   Elekes Andor    ·    影像与录音的完整署名见随片资料',716,line)
      mid('CC BY-SA 4.0     ·     creativecommons.org/licenses/by-sa/4.0/',777,'500 24px "Baskerville",serif',gold,1.4)
      g.globalAlpha=1
      darken(smoothstep(c.seconds-1.17,c.seconds-.04,t),'#05070a')
    }
    g.restore()
  }
  const v=cam.position.clone()
  let rig,cut,track
  window.begin=async c=>{
    if(c.inside)await f.enter(c.id,c.view)
    else f.view(c.id,c.view)
    if((c.inside?f.state.roomView:f.state.view)!==c.view||c.id!==f.state.id)throw Error('Missing stop '+c.id+' '+c.view)
    if(w.indoor?.exhibition)w.indoor.exhibition.visible=!!c.exhibition
    rig=europe.cameraRig(cam,c)
    const {base,fov,right,facing}=rig
    cut=c;track=0
    // Keep the walking paths intact through cuts. If a person would
    // cross the near plane, omit that visitor for the entire shot so
    // they cannot vanish halfway across the frame.
    const room=w.indoor?.id||null
    const [sx=0,sy=0,sz=0]=c.travel
    const clearance=Math.min(12,Math.max(room?1.75:1.03,1.22/Math.tan(fov*Math.PI/360)))+.27
    for(const a of w.people.actors){
      a.outOfShot=false
      if(a.room!==room||c.motion||room&&base.y>5)continue
      const {x:ax,z:az}=a.stopped?a:a.line.sample(a.base,a.side)
      if(a.stopped&&Math.hypot(ax-base.x,az-base.z)>clearance+Math.hypot(sx,sz))continue
      for(let j=0;j<=44;j++){
        const u=j/44,t=6.73+c.start+c.seconds*u,mu=.73*u+.27*smooth(u)-.5
        v.copy(base).addScaledVector(right,sx*mu).addScaledVector(facing,sz*mu);v.y+=sy*mu
        const {x,z}=a.stopped?a:a.line.sample(a.base+t*a.rate+a.amplitude*Math.sin(.26*t+a.offset),a.side)
        if((v.x-x)**2+(v.z-z)**2>clearance*clearance)continue
        const y=room?w.indoor.ground(x,z):a.square?.y>25?a.square.y:w.ground(x,z)
        if(Math.hypot(v.x-x,v.z-z,v.y-y-.9)<clearance){a.outOfShot=true;break}
      }
    }
    w.reset()
  }
  let prev,dt
  window.expose=({u,first,step,full,proof})=>{
    const t=cut.seconds*u,now=6.73+cut.start+t
    if(cut.motion){
      const s=cut.motion[0]+(cut.motion[1]-cut.motion[0])*u
      f.tick(s-track);track=s
    }else rig.slide(u)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const [x,y,z]=cam.position.toArray()
    const above=w.indoor?null:y-w.surface(x,z)
    const walking=w.indoor?w.indoor.canWalk(x,z):w.land(x,z)!=null
    const degrees=first?0:cam.quaternion.angleTo(prev)/(t-dt)*180/Math.PI
    prev=cam.quaternion.clone();dt=t
    w.render(step,now,cut.sky||0,first)
    textLayer(cut,t)
    return {jpeg:film.toDataURL('image/jpeg',full?.982:proof?.942:.939).split(',')[1],above,walking,degrees,
      at:[x,y,z],count:w.renderer.info.render.triangles}
  }
}
;(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'})
  const names=[]
  try{
    const page=await browser.newPage({viewport:{width,height}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message.slice(0,400)))
    page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|context lost/.test(e.text()))errors.push(e.text().slice(0,360))})
    await page.goto(pathToFileURL(release).href+'?qa&clean',{timeout:150000})
    await page.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:120000})
    await page.evaluate(prepare,{width,height})
    for(const [index,c] of cuts.entries()){
      const name='s'+String(index).padStart(2,'0')
      names.push("file '"+name+".mp4'")
      if(range.length&&!range.includes(String(index)))continue
      const movie=path.join(out,name+'.mp4')
      const start=Date.now()
      await page.evaluate(c=>begin(c),c)
      const steps=proof?3:Math.round(c.seconds*fps)
      const writer=proof?null:encoder(movie)
      let level=1e9,angular=0,noGround=0,tri=0
      const sample=[]
      try{
        for(let j=0;j<steps;j++){
          const u=proof?[.003,.5,.997][j]:(j+.5)/steps
          const {jpeg,above,walking,degrees,at,count}=await page.evaluate(args=>expose(args),
            {u,first:j===0,step:1/fps,full,proof})
          if(errors.length)throw Error(errors.join(' / '))
          if(above!=null)level=Math.min(level,above)
          if(!walking)noGround++
          angular=Math.max(degrees,angular);tri=Math.max(count,tri)
          if(j===0||j===steps-1||j===Math.floor(steps/2))sample.push(at)
          const data=Buffer.from(jpeg,'base64')
          if(proof)fs.writeFileSync(path.join(out,name+'-'+j+'.jpg'),data)
          else await writer.put(data)
        }
      }finally{if(writer)await writer.stop()}
      const info={...c,frames:steps,secondsToRender:(Date.now()-start)/1000,
        minHeight:c.inside?null:+level.toFixed(2),noGround,angular:+angular.toFixed(2),tri,positions:sample}
      fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(info))
      console.log(name,c.id,c.view,'height',info.minHeight,'miss',noGround,'angular',info.angular,'elapsed',info.secondsToRender)
    }
    if(!proof)fs.writeFileSync(path.join(out,'sequence.txt'),names.join('\n')+'\n')
    console.log('Finished',mode,duration,'s')
  }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack||e).slice(0,1200));process.exitCode=1})
