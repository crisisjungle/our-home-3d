// Cross-check a recorded survey path against the live level. These
// cameras have no craft. fly33 also reserves the centre and both outer
// radii used by the free-flight pilot, interpreting the path as hull ASL.
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')

async function check(html,files){
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await b.newPage({viewport:{width:800,height:450}})
    p.setDefaultTimeout(40000)
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(path.resolve(html)).href+'#qa')
    await p.waitForFunction(()=>document.getElementById('boot').hidden)
    await p.evaluate(()=>home.atlas.visitIceland())
    for(const file of files){
      const {info,flow,errors}=JSON.parse(fs.readFileSync(file))
      assert(!errors.length)
      for(const [name,{cameraPath:points}] of Object.entries(info)){
        assert(points.length>=90)
        const [underEye,underHull]=await p.evaluate(({points,flow})=>{
          const land=home.atlas.outside.landscape
          land.falls.setStage(flow)
          let underEye=Infinity,underHull=Infinity
          for(const [e,n,h]of points){
            const dx=18-e,dz=n+44
            underEye=Math.min(underEye,h-land.heightAt(dx,dz))
            for(const radius of [5.4,10.1])for(let k=0;k<20;k++){
              const a=k*Math.PI/10
              const y=land.heightAt(dx+radius*Math.sin(a),dz+radius*Math.cos(a))
              underHull=Math.min(underHull,h-y)
            }
          }
          return [underEye,Math.min(underEye,underHull)]
        },{points,flow})
        console.log(name,flow,points.length,underEye,underHull)
        assert(underEye>0,'A survey camera entered the terrain')
        if(name==='fly33')assert(underHull>3.05,'A hull sample crossed the safety floor')
      }
    }
  }finally{await b.close()}
}
check(process.argv[2],process.argv.slice(3)).catch(e=>{console.error(e);process.exitCode=1})
