// Run the actual standalone release offline. No web maps or third-party
// cameras. Explicitly use the photograph's aspect and field of view.
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const scenes=require('./pairs.cjs')
const sync=require('./sync.cjs')
const root=path.resolve(__dirname,'../..')
const game=path.resolve(process.env.EUROPE_RELEASE||path.join(root,'教堂之城·飞屋旅行.html'))
const [cache,...selected]=process.argv.slice(2)
if(!cache)throw Error('Supply an external cache path')
const folder=path.resolve(cache,'comparisons')
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const p=await browser.newPage({viewport:{width:1200,height:800}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,560))})
    await p.goto(pathToFileURL(game).href+'?qa&clean',{timeout:105000})
    await p.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:70000})
    for(const s of scenes){
      if(selected.length&&!selected.includes(s.key))continue
      const rendered=await p.evaluate(async s=>{
        const {world:w,flight:f}=europe,cam=w.camera
        const [width,height]=s.frame
        cam.clearViewOffset()
        w.indoor?.setLegacyWest?.(false)
        cam.userData.plateNear=s.nearClip||0
        cam.userData.cylinder=s.camera?.cylinder
        w.resize(width,height,1)
        if(s.indoor)await f.enter(s.id,s.index)
        else f.view(s.id,s.index)
        if(s.reference&&cam.userData.calendar!==s.reference)throw Error('Album date differs from tour stop for '+s.key)
        if(!s.indoor&&f.state.view!==s.index)throw Error('Unknown camera '+s.id+'/'+s.index+' in '+s.key)
        w.indoor?.setLegacyWest?.(s.key==='vitWest')
        cam.userData.proofKey=s.key
        const t=s.camera
        if(t){
          cam.position.fromArray(t.eye)
          cam.up.fromArray(t.up||[0,1,0])
          cam.lookAt(...t.target)
          cam.up.set(0,1,0)
          if(t.camera)cam.rotateZ(t.camera.at(-1))
        }
        if(s.shift||s.hShift)cam.setViewOffset(width,height,(s.hShift||0)*width*.5,(s.shift||0)*height*.5,width,height)
        cam.fov=s.fov
        if(s.bearing)cam.rotateZ(s.bearing)
        if(s.roll)cam.rotateZ(s.roll)
        cam.updateProjectionMatrix()
        // Reproducible frame. For the stone floor under the Visconti
        // tomb, wait for the passing visitor to clear both column feet.
        europe.t=s.visitorTime??6.73
        if(s.pragueOnly)w.setOriginal(true)
        w.reset()
        w.render(1/50,europe.t,s.sky||0,true)
        const canvas=w.renderer.domElement
        if(canvas.width!==width||canvas.height!==height)throw Error('Aspect changed')
        const frame=canvas.toDataURL('image/jpeg',.969).split(',')[1]
        if(s.pragueOnly)w.setOriginal(false)
        return frame
      },s)
      if(errors.length)throw Error(errors.join('\n'))
      fs.writeFileSync(path.join(folder,s.key+'-model.jpg'),Buffer.from(rendered,'base64'))
      console.log(s.key,s.frame.join('x'))
      if(s.clipStart!=null){
        await sync(p,s,cache)
        if(errors.length)throw Error(errors.join('\n'))
      }
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
