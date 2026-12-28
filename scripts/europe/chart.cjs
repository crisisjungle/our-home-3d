// Bake two orthographic overview textures (CSS flips the framebuffer rows) from the actual release.
// Usage: node scripts/europe/chart.cjs <offline.html> <staging directory>
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')

async function chart(){
  const [file,folder]=process.argv.slice(2)
  if(!file||!folder)throw Error('Pass a release and an external staging directory')
  fs.mkdirSync(folder,{recursive:true})
  const b=await chromium.launch({channel:'chrome',headless:true})
  try{
    const p=await b.newPage({viewport:{width:1152,height:720}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    await p.goto(pathToFileURL(path.resolve(file)).href+'?qa&clean&go=bridge',{timeout:120000})
    await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:120000})
    assert.equal(await p.evaluate(()=>document.documentElement.dataset.ready),'true',errors.join('\n'))
    for(const name of ['churches','prague']){
      console.time(name)
      const result=await p.evaluate(async original=>{
        const {flight:f,world:w}=europe
        w.setOriginal(original)
        f.view('bridge',0)
        f.changeSky(0)
        europe.draw(true)
        if(w.indoor||w.original!==original)throw Error('Map mode changed')
        const image=new Image()
        image.src=w.chart(true)
        await image.decode()
        const {naturalWidth:width,naturalHeight:height}=image
        const canvas=document.createElement('canvas')
        canvas.width=width;canvas.height=height
        const ctx=canvas.getContext('2d')
        ctx.drawImage(image,0,0)
        const {data}=ctx.getImageData(0,0,width,height)
        let lit=0
        for(let i=0;i<data.length;i+=4)if(data[i]+data[i+1]+data[i+2]>54)lit++
        return {src:image.src,width,height,lit:lit/(width*height),gl:w.renderer.getContext().getError()}
      },name==='prague')
      const {src,width,height,lit,gl}=result
      assert.equal(width,1152);assert.equal(height,720)
      assert(lit>.7);assert.equal(gl,0);assert.deepEqual(errors,[])
      const match=src.match(/^data:image\/webp;base64,(.*)$/)
      assert(match)
      const dest=path.join(folder,name+'.webp')
      const bytes=Buffer.from(match[1],'base64')
      fs.writeFileSync(dest,bytes)
      console.log(dest,bytes.length,'lit',lit.toFixed(3))
      console.timeEnd(name)
    }
  }finally{await b.close()}
}
chart().catch(error=>{console.error(error);process.exitCode=1})
