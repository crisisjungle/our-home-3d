// Exercise the public R and explore actions on an offline build. Keep this
// independent of the pair generation script and the production flight paths.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const file=path.resolve(process.argv[2]||'教堂之城·飞屋旅行.html')
const out=process.argv[3]
async function run(){
  const b=await chromium.launch({headless:true,channel:'chrome'})
  try{
    const p=await b.newPage({viewport:{width:1232,height:748}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await p.goto(pathToFileURL(file).href+'?qa&go=fiore&view=14',{timeout:115000})
    await p.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:95000})
    const sample=async tag=>{
      const info=await p.evaluate(()=>{
        const {world:w,ui,flight:f}=europe,cam=w.camera
        const {id,view,mode}=f.state,{x,y,z}=cam.position
        const site=w.byId[id],gl=w.renderer.getContext()
        return {id,view,mode,proof:ui.photos.active()?ui.photos.current.key:null,pose:[x-site.x,y-site.base,z-site.z],
          lens:!!cam.view?.enabled,clearance:y-w.surface(x,z),land:w.land(x,z),tri:w.renderer.info.render.triangles,
          graphics:gl.getError()===0&&!gl.isContextLost()}
      })
      if(out)await p.screenshot({path:path.resolve(out,tag+'.jpg'),quality:87})
      console.log(tag,JSON.stringify(info))
      return info
    }
    const views=[['fiore',14,'c3_9'],['fiore',15,'d1_6']]
    for(const [id,index,key] of views){
      await p.evaluate(([id,v])=>{europe.flight.view(id,v);europe.draw(true)},[id,index])
      const init=await sample(key+'-free')
      assert.ok(!init.lens&&init.graphics&&init.tri>0)
      for(const kind of ['Escape','r','explore']){
        await p.keyboard.press('r')
        await p.waitForFunction(()=>europe.ui.photos.active()&&document.getElementById('proof').getAttribute('aria-busy')==='false')
        const proof=await sample(key+'-plate')
        assert.equal(proof.proof,key)
        assert.ok(proof.graphics)
        if(kind==='explore')await p.click('#proof-explore')
        else await p.keyboard.press(kind)
        await p.waitForFunction(()=>!europe.ui.photos.active(),null,{timeout:6000})
        await p.evaluate(()=>europe.step(.05,true))
        const last=await sample(key+'-end-'+kind)
        assert.equal(last.id,id)
        assert.equal(last.view,index)
        assert.ok(last.graphics&&!last.lens&&last.tri>0&&last.clearance>.46)
      }
    }
    assert.deepEqual(errors,[])
  }finally{await b.close()}
}
run().catch(e=>{console.error(String(e).slice(0,340));process.exitCode=1})
