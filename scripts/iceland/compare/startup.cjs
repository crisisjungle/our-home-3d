/* Profile real actions. No clocks, captures, material or camera overrides.
 * node scripts/iceland/compare/startup.cjs FILE.html DEST.json
 * Times isolate JS/game calls. They are not a measurement of GPU busy time.
 */
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const {writeFileSync}=require('node:fs')
const [html,file]=process.argv.slice(2)
async function check(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']})
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,384))})
  await p.context().setOffline(true)
  await p.goto(pathToFileURL(resolve(html)).href+'#qa')
  await p.waitForFunction(()=>document.getElementById('boot').hidden)
  await p.evaluate(()=>home.atlas.visitIceland())
  await p.waitForTimeout(1220)
  await p.evaluate(()=>{
    const {api:{studio},atlas,voyage}=home
    const start=performance.now(),now=()=>+(performance.now()-start).toFixed(2)
    const events=[],frames=[]
    let phase='idle'
    window.trial={events,frames,stage:k=>{phase=k;events.push([phase,k,now(),0])}}
    function wrap(obj,name,label){
      const f=obj[name]
      obj[name]=function(...args){
        const a=now()
        const val=f.apply(this,args)
        const d=now()-a
        if(d>.95)events.push([phase,label,a,+d.toFixed(2)])
        return val
      }
    }
    const rig=atlas.outside.rig,r=studio.renderer
    for(const [obj,keys] of [[studio,'draw'],[voyage,'update'],[rig,'tick'],[atlas.outside.landscape,'render'],[r,'render,compile,compileAsync']]){
      for(const k of keys.split(','))wrap(obj,k,(obj===r?'three.':obj===rig?'rig.':'')+k)
    }
    let last=now()
    function measure(){
      const t=now()
      frames.push([phase,t,+(t-last).toFixed(2),r.info.programs.length,r.info.memory.geometries])
      last=t
      requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
  })
  const mark=k=>p.evaluate(k=>trial.stage(k),k)
  const key=k=>p.keyboard.press(k)
  await p.waitForTimeout(520)
  for(const n of [1,2]){
    await mark('menu'+n);await key('t')
    await p.waitForTimeout(1060)
    await mark('day'+n);await p.click('[data-sky="2"]');await p.waitForTimeout(1020)
    await mark('start'+n);await p.click('#launch-summit')
    await p.waitForTimeout(1270)
    await mark('inside'+n);await key('v');await p.waitForTimeout(980)
    await mark('outside'+n);await key('v');await p.waitForTimeout(980)
    await mark('return'+n);await key('t');await p.waitForTimeout(580)
  }
  const {events,frames}=await p.evaluate(()=>trial)
  const rows=[]
  for(const phase of new Set(frames.map(a=>a[0]))){
    const match=frames.filter(a=>a[0]===phase).sort((a,b)=>a[2]-b[2])
    const key=events.filter(a=>a[0]===phase).sort((a,b)=>b[3]-a[3]).slice(0,5)
    rows.push([phase,match.length,match[match.length>>1][2],match.at(-1)[2],key.map(a=>a[1]+'='+a[3]).join(' ')])
  }
  console.table(rows)
  writeFileSync(file,JSON.stringify({errors,events,frames,rows},null,1)+'\n')
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
}
check().catch(err=>{console.error(err);process.exitCode=1})

