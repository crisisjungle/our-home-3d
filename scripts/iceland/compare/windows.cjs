/* Check the stationary window against a forced redraw at the same instant.
 * Use the in-game clock, rendering 3 seats x 7 skies with rotating flow.
 * The output records the largest channel difference per pixel in bytes. */
const {chromium}=require('playwright-core')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const [html,file]=process.argv.slice(2)
if(!html||!file)throw Error('node windows.cjs GAME.html RESULT.json')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-renderer-backgrounding']})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID'))errors.push(m.text().slice(0,500))})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(resolve(html)).href+'#qa')
  await p.waitForFunction(()=>document.getElementById('boot').hidden)
  await p.evaluate(()=>home.atlas.visitIceland())
  await p.waitForTimeout(610)
  const samples=[]
  await p.evaluate(()=>{
   const {api:{studio},atlas,voyage}=home,land=atlas.outside.landscape
   const clock=land.skyLight.seconds,draw=studio.draw,gl=studio.renderer.getContext()
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const r=studio.renderer,render=r.render
   let mirrors=0
   r.render=function(scene,camera,...rest){
    if(scene===land.scene&&camera!==land.eye)mirrors++
    return render.call(this,scene,camera,...rest)
   }
   studio.draw=()=>{}
   function pixels(){
    const data=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
    return data
   }
   window.measure=(sky,flow)=>{
    land.setSky(sky)
    if(land.falls.stage!==flow)land.falls.setStage(flow)
    land.tick(10,0,voyage.f)
    clock.value=27
    draw()
    mirrors=0
    clock.value=27+1/30;draw()
    clock.value=27+2/30;draw()
    const mid=mirrors
    const a=pixels()
    // A reversed clock requires a fresh projection of each visible lake.
    clock.value=30;draw()
    mirrors=0
    clock.value=27+2/30;draw()
    const b=pixels()
    let sum=0,count=0,large=0,max=0
    for(let k=0;k<a.length;k+=4){
     const d=Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))
     max=Math.max(max,d);sum+=d
     if(d>0)count++
     if(d>4)large++
    }
    return {seat:document.body.dataset.iceSeat,sky,flow,mid,mirrors,max,count,large,mean:+(sum/(w*h)).toFixed(6)}
   }
  })
  for(let k=0;k<3;k++){
   if(k){await p.keyboard.press('k');await p.waitForTimeout(900)}
   for(const sky of [0,1,2,3,4,5,6]){
    samples.push(await p.evaluate(([sky,flow])=>measure(sky,flow),[sky,(sky+k)%3]))
   }
  }
  fs.writeFileSync(file,JSON.stringify({samples,errors},null,1))
  console.log(errors,samples.sort((a,b)=>b.mean-a.mean).slice(0,4))
  if(errors.length||new Set(samples.map(v=>v.seat)).size!==3||samples.some(v=>v.mean>.15||v.mirrors<1||v.mid!==0))throw Error('Stale or missing reflection')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
