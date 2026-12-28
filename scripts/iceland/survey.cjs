/* Repeatable inspection cameras for the real WebGL scene. These are surveying
 * views without a ship. record.cjs separately verifies real controls in game.
 * node scripts/iceland/survey.cjs input.html output-dir [still|motion|series|bench] [view,...]
 * series watches moving water at one fixed pose per view. SAMPLES and
 * SAMPLE_SECONDS specify its length and interval. No frame interpolation.
 */
const fs=require('node:fs'),path=require('node:path')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const [html,out,type='still',filter='']=process.argv.slice(2)
const w=Number(process.env.WIDTH||1440),h=Number(process.env.HEIGHT||2*Math.round(w*9/32)),fps=30
// East, north, elevation, target east, north, elevation, vertical FOV.
const views={
  south:[[145,113,118,213,1410,205,40],[15,202,118,217,1410,216,40]],
  fells:[[92,36,19,28,4,12,50],[74,19,13,26,4,12,50]],
  lip:[[25,24,15,6,1,15,47],[23,12,15,6,2,15.2,47]],
  ford:[[17,-42,24,10,55,26,61],[33,-25,23,28,39,23,61]],
  meadow:[[-66,375,56,-80,640,29,43],[-78,529,57,-103,650,23,43]],
  huts:[[-108,584,39,-82,641,25,49],[-77,622,28,-66,630.5,27,49]],
  cabin:[[-111,647,26.4,-95,651,24,42],[-107,639,26.5,-94,652,24,42]],
  west:[[-125,633,29,-156,701,18,43],[-134,656,23,-156,701,18,43]],
  ledge:[[260,830,256,218,1310,341,53],[352,1030,372,225,1360,396,53]],
  high:[[333,1240,462,231,1458,434,49],[308,1395,495,233,1557,427,49]],
  bay:[[1572,895,179,251,1411,192,45],[1412,1380,193,250,1405,196,45]],
  ridge:[[-634,1872,245,217,1480,237,52],[-711,1400,213,217,1472,216,52]],
  back:[[9,2765,380,221,1612,266,46],[481,2695,321,214,1656,251,46]],
  night:[[17,-42,25,160,1120,126,56],[6,-42,25,137,1120,136,56],0],
  evening:[[157,545,135,224,1460,168,50],[370,545,135,224,1460,168,50],1]
}
if(process.env.EXTRA)Object.assign(views,JSON.parse(fs.readFileSync(process.env.EXTRA)))
const names=filter?filter.split(','):Object.keys(views)
function pose(start,end,track,u){
  // Roll and the two lens offsets are optional. Crossing from a
  // calibrated still to a level camera must interpolate them to zero.
  if(!track?.length)return Array.from({length:Math.max(start.length,end.length)},(_,j)=>{
    const x=start[j]??0
    return x+((end[j]??0)-x)*u
  })
  // Interpolate consecutive camera solutions in metric coordinates. Keep
  // each one-second mark in the original flight, including changes in speed.
  const t=(track.length-1)*u,i=Math.min(track.length-2,Math.floor(t))
  const a=track[i-1]||track[0],b=track[i],c=track[i+1],d=track[i+2]||c
  const s=t-i
  return Array.from({length:Math.max(a.length,b.length,c.length,d.length)},(_,k)=>{
    const x=b[k]??0,y=c[k]??0
    return x+(y-x)*s*s*(3-2*s)+.5*s*(1-s)*((1-s)*(y-(a[k]??0))+s*(x-(d[k]??0)))
  })
}
async function run(){
 fs.mkdirSync(out,{recursive:true})
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const errors=[],info={}
 let ff
 try{
  const p=await b.newPage({viewport:{width:w,height:h}})
  p.setDefaultTimeout(24000)
  p.on('pageerror',e=>errors.push(e.message.slice(0,300)))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,500))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(path.resolve(html)).href+(process.env.SPLAT==='0'?'?splat=0':'')+'#qa')
  await p.waitForFunction(()=>document.getElementById('boot').hidden)
  await p.evaluate(()=>home.atlas.visitIceland())
  if(process.env.FLOW!==undefined)await p.evaluate(level=>{
    const {falls}=home.atlas.outside.landscape
    falls.setStage(level)
    if(falls.stage!==level)throw Error('Invalid river stage')
  },Number(process.env.FLOW))
  await p.evaluate(({zone,amount,oldBank})=>{
   const land=home.atlas.outside.landscape,{studio,camera}=home.api
   const draw=studio.draw,cam=camera.clone(),clock=[],skip=[]
   studio.draw=()=>{}
   const render=land.render
   land.render=renderer=>render(renderer,cam)
   // The outside view owns a second camera with its own near plane.
   // Apply lens shift there, after its projection is recomputed. This
   // inspection hook also works on the frozen pre-reconstruction HTML.
   const eye=land.eye,update=eye.updateMatrixWorld
   eye.updateMatrixWorld=function(force){
     const a=this.projectionMatrix.elements,b=cam.projectionMatrix.elements
     if(a[8]!==b[8]||a[9]!==b[9]){
       a[8]=b[8];a[9]=b[9]
       this.projectionMatrixInverse.copy(this.projectionMatrix).invert()
     }
     return update.call(this,force)
   }
   home.api.scene.visible=false
   // Only for measurement against pre-platform exposures. In particular,
   // the contemporary deck fills the foreground at the old #99 camera.
   if(oldBank){
     const deck=land.scene.getObjectByName('Kirkjufellsfoss · 东岸三层观景台')
     if(!deck)throw Error('Expected viewing deck for the pre-platform comparison')
     // town.update() sets mesh visibility from the distance each frame.
     deck.material.visible=false
   }
   land.scene.traverse(o=>{
    const t=o.material?.uniforms?.seconds
    if(t&&!clock.includes(t))clock.push(t)
    if(o.material?.uniforms?.fieldAmount&&location.search.includes('splat=0'))skip.push(o)
   })
   const fields={lower:'下潭',nose:'分水岩',throat:'北崖',sod:'下瀑南岸'}
   const pool=land.scene.getObjectByName((fields[zone]||'上潭')+' · 岩壁高斯')
   const poolAmount=pool?.material.uniforms.fieldAmount
   if(amount!==undefined){
     if(!poolAmount||!Number.isFinite(amount)||amount<0||amount>1)throw Error('Invalid local field')
     poolAmount.value=amount
   }
   const gain=poolAmount?.value
   const readback=new Uint8Array(4)
   window.snap=(a,sky,t,bench)=>{
     const [e,n,h,te,tn,th,fov,roll=0,cx=0,cy=0]=a
     cam.fov=fov
     cam.position.set(-e+18+2.7,h-25,n+44-.5)
     cam.lookAt(-te+18+2.7,th-25,tn+44-.5)
     cam.rotateZ(roll)
     cam.updateProjectionMatrix()
     // Cropped source images can have an off-axis optical centre. Offsets
     // are fractions of the corresponding output dimension, independent
     // of the size of the replay. Never change the player's projection.
     if(cx||cy){
       cam.projectionMatrix.elements[8]-=2*cx
       cam.projectionMatrix.elements[9]+=2*cy
       cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
     }
     cam.updateMatrixWorld()
     land.setSky(sky);land.tick(12,t,home.voyage.f)
     for(const c of clock)c.value=t
     for(const o of skip)o.material.uniforms.fieldAmount.value=0
     if(bench!==undefined){
       if(!poolAmount)throw Error('Missing pool material')
       poolAmount.value=bench?gain:0
       const gl=studio.renderer.getContext()
       const start=performance.now()
       draw()
       // Include CPU sort, rendering and a forced readback in both legs.
       // These synchronous timings are not interactive frame rates.
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,readback)
       const elapsed=performance.now()-start
       return [elapsed,pool.visible]
     }
     draw()
     if(Math.abs(eye.projectionMatrix.elements[8]+2*cx)>1e-6||
        Math.abs(eye.projectionMatrix.elements[9]-2*cy)>1e-6)
       throw Error('Outside projection does not match the calibrated view')
     return studio.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
   }
  },{zone:process.env.FIELD,oldBank:process.env.HISTORIC_BANK==='1',
      amount:process.env.AMOUNT===undefined?undefined:Number(process.env.AMOUNT)})
  if(type==='bench'){
    for(const name of names){
      const [a,b,sky=2,track]=views[name]
      const n=Number(process.env.SAMPLES||48)
      const points=Array.from({length:n+8},(_,i)=>pose(a,b,track,i/(n+7)))
      const result=await p.evaluate(([points,sky])=>{
        const samples=[[],[]],seen=[0,0]
        points.forEach((point,index)=>{
          for(const leg of (index%2?[1,0]:[0,1])){
            const [ms,active]=window.snap(point,sky,4.3+index/30,leg)
            if(index<8)continue
            samples[leg].push(ms)
            if(active)seen[leg]++
          }
        })
        return samples.map((values,leg)=>{
          values.sort((a,b)=>a-b)
          const q=x=>Number(values[Math.floor(x*values.length)].toFixed(3))
          return {enabled:!!leg,shown:seen[leg],n:values.length,q50:q(.5),q90:q(.9)}
        })
      },[points,sky])
      info[name]=result
      console.log(name,result.map(m=>[m.shown,m.q50,m.q90]))
      if(errors.length)throw Error(errors.join('\n'))
    }
    fs.writeFileSync(path.join(out,'bench.json'),JSON.stringify({w,h,info,errors},null,2))
    return
  }
  if(type==='motion'){
    ff=spawn('ffmpeg',['-y','-loglevel','error','-nostdin','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-preset','fast','-movflags','+faststart',path.join(out,'survey.mp4')],{stdio:['pipe','ignore','inherit']})
  }
  const series=type==='series'
  const interval=series?Number(process.env.SAMPLE_SECONDS||.241):1/fps
  const samples=series?Number(process.env.SAMPLES||12):1
  if(!Number.isInteger(samples)||samples<1||samples>600||!Number.isFinite(interval)||interval<=0)
    throw Error('Invalid series length or time interval')
  let frame=0
  for(const name of names){
    const [start,end,sky=2,track]=views[name]
    const count=ff?Math.round(fps*Number(process.env.SECONDS_PER||3)):samples
    const tick=Date.now()
    info[name]=series?{start,end:start,sky,at:4.3,count,interval}:{start,end,sky,at:frame/fps,count,poses:track?.length}
    // Retain every submitted pose. A later measurement does not need
    // to guess the endpoint convention or duplicate spline tangents.
    if(ff)info[name].cameraPath=[]
    for(let i=0;i<count;i++){
      // A measured track covers [start,end) on the clip timeline.
      // The next sample after the last encoded frame is its end key.
      const u=i/Math.max(1,track?.length?count:count-1),a=series?start:pose(start,end,track,u)
      if(ff)info[name].cameraPath.push(a)
      if(a.length<7||!a.every(Number.isFinite)||a[6]<=0||a[6]>=180)
        throw Error(name+' invalid pose at frame '+i)
      const data=Buffer.from(await p.evaluate(args=>window.snap(...args),[a,sky,4.3+(series?i*interval:i/fps)]),'base64')
      if(series||!i||i===Math.floor(count/2)||i===count-1){
        const suffix=!i?'':series?'-'+i:i===count-1?'-end':'-mid'
        fs.writeFileSync(path.join(out,name+suffix+'.jpg'),data)
      }
      if(ff&&!ff.stdin.write(data))await once(ff.stdin,'drain')
      frame++
      if(errors.length)throw Error(errors.join('\n'))
    }
    console.log(name,count,Date.now()-tick)
  }
  if(ff){const finish=once(ff,'close');ff.stdin.end();if((await finish)[0])throw Error('encode failed')}
  fs.writeFileSync(path.join(out,'survey.json'),JSON.stringify({mode:type,w,h,fps:series?1/interval:fps,frame,
    flow:process.env.FLOW===undefined?undefined:Number(process.env.FLOW),
    platform:process.env.HISTORIC_BANK==='1'?'hidden for historical comparison':'present',info,errors},null,1))
 }finally{ff?.stdin.end();await b.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={views,pose}
