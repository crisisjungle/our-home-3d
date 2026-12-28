// Exercise the actual WebGL passes in memory. No server or asset download.
const assert=require('node:assert/strict')
const path=require('node:path')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')

async function run(){
  const {outputFiles}=buildSync({stdin:{
    contents:"export * as T from 'three'; export {createClouds} from './clouds.js'",
    resolveDir:path.resolve(__dirname,'../web/skylands')
  },bundle:true,write:false,globalName:'cloudTest'})
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try{
    const page=await browser.newPage()
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.addScriptTag({content:outputFiles[0].text})
    const reports=await page.evaluate(()=>{
      const {T,createClouds}=cloudTest
      const renderer=new T.WebGLRenderer()
      const width=192,height=108,target=new T.WebGLRenderTarget(width,height)
      const eye=new T.PerspectiveCamera(60,width/height,.4,16000)
      const pixels=new Uint8Array(width*height*4)
      const reports=[]
      for(const variant of ['sea','cliffs','sea']){
        const world=new T.Scene(),seconds={value:0}
        const sunDir=new T.Vector3(),lightMix=new T.Vector3(),craft=new T.Vector3()
        const env=createClouds(world,{variant,seconds,sunDir,lightMix,craft})
        const coverage=[0,-160,-355].map(y=>env.coverageAt(0,y,0))
        function view(y,dusk){
          eye.position.set(0,y,0)
          eye.lookAt(0,y,1)
          eye.updateMatrixWorld()
          lightMix.set(1-dusk,dusk,0)
          sunDir.set(...(dusk?[.97,.17,.32]:[.65,.65,-.45])).normalize()
          renderer.setRenderTarget(target)
          env.update(eye,renderer)
          if(renderer.getRenderTarget()!==target)throw Error('Cloud pass did not restore the target')
          renderer.render(world,eye)
          renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
          const rgb=[0,0,0]
          for(let i=0;i<pixels.length;i+=4)for(let j=0;j<3;j++)rgb[j]+=pixels[i+j]
          return rgb.map(v=>v/(width*height))
        }
        const noon=view(0,0),sunset=view(0,1),below=view(-355,0)
        env.dispose()
        reports.push({variant,coverage,noon,sunset,below,remaining:world.children.length,
          resources:{...renderer.info.memory,programs:renderer.info.programs.length}})
      }
      target.dispose()
      renderer.dispose()
      return reports
    })
    assert.deepEqual(errors,[])
    for(const {variant,coverage,noon,sunset,below,remaining,resources} of reports){
      assert.equal(remaining,0)
      assert.deepEqual(resources,reports[0].resources)
      assert.equal(coverage[0],0)
      assert.ok(noon[2]>noon[0]&&sunset[0]>sunset[2])
      if(variant==='sea'){
        assert.ok(coverage[1]>.3&&coverage[2]===0)
        assert.ok(noon[0]>below[0]+20&&below[2]>below[0])
      }else assert.equal(coverage[1],0)
    }
    assert.deepEqual(reports[0].coverage,reports[2].coverage)
    console.log('云海穿行、晴空与晚霞、切换和资源释放验证通过')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
