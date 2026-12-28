// WebGL2 pool displacement along the graded near shoreline. All files
// are written to the supplied output folder outside the game tree.
const {capture}=require('../gpu-channel.cjs')
const {chromium}=require('playwright-core')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const [html,out,...takes]=process.argv.slice(2)
if(!html||!out)throw Error('Expected preview.html output-folder [survey.json ...]')
const tracks=takes.map(f=>JSON.parse(fs.readFileSync(f,'utf8')))
const levels=[0,1,2],times=Array.from({length:150},(_,i)=>4.3+i/30)
const surveys=Object.fromEntries(levels.map(level=>['pool'+level,{
  name:'Kirkjufellsá · 回流和水潭',level,box:[75.4,4.41,.1,84.7,10.6,3.55]
}]))
const grid={e:76,n:5,width:65,height:41,step:.125}

async function shore(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}})
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(resolve(html)).href+'#qa')
    await page.waitForFunction(()=>document.getElementById('boot').hidden)
    await page.evaluate(()=>home.atlas.visitIceland())
    return await page.evaluate(({tracks,grid})=>{
      const land=home.atlas.outside.landscape
      home.api.studio.draw=()=>{}
      const bed=[]
      for(let j=0;j<grid.height;j++)for(let i=0;i<grid.width;i++){
        const e=grid.e+grid.step*i,n=grid.n+grid.step*j
        bed.push([land.terrain.gravelHeight(e,n),land.terrain.elevation(e,n),land.heightAt(18-e,n+44)])
      }
      const paths=[]
      for(const {errors,flow,info} of tracks){
        if(errors.length)throw Error(errors.join(' '))
        land.falls.setStage(flow)
        for(const [name,{cameraPath}] of Object.entries(info)){
          let min=Infinity
          for(const [e,n,z] of cameraPath){
            for(const a of [-.16,-.08,0,.08,.16])for(const b of [-.2,-.1,0,.1,.2]){
              min=Math.min(min,z-land.heightAt(18-e-a,n+44+b))
            }
          }
          paths.push({name,flow,frames:cameraPath.length,margin:min})
        }
      }
      return {paths,bed}
    },{tracks,grid})
  }finally{await browser.close()}
}

function inspect(level,bed){
  const file=join(out,'pool'+level)
  const {vertices,triangles}=JSON.parse(fs.readFileSync(file+'.json','utf8'))
  function array(ext,T){
    const b=fs.readFileSync(file+ext)
    return new T(b.buffer,b.byteOffset,b.byteLength/4)
  }
  const src=array('.vtx',Float32Array),ix=array('.tri',Uint32Array),pos=array('.pos',Float32Array)
  assert(pos.length===3*vertices*times.length&&ix.length===triangles*3)
  const cells=[],{e,n,width,height,step}=grid
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    const x=src[9*a],y=src[9*a+1],u=src[9*b],v=src[9*b+1],s=src[9*c],t=src[9*c+1]
    const det=(u-x)*(t-y)-(v-y)*(s-x)
    if(Math.abs(det)<1e-10)continue
    const left=Math.max(0,Math.ceil((Math.min(x,u,s)-e)/step))
    const right=Math.min(width-1,Math.floor((Math.max(x,u,s)-e)/step))
    const south=Math.max(0,Math.ceil((Math.min(y,v,t)-n)/step))
    const north=Math.min(height-1,Math.floor((Math.max(y,v,t)-n)/step))
    for(let j=south;j<=north;j++)for(let k=left;k<=right;k++){
      const dx=e+step*k-x,dy=n+step*j-y
      const B=(dx*(t-y)-dy*(s-x))/det,C=(dy*(u-x)-dx*(v-y))/det,A=1-B-C
      if(Math.min(A,B,C)>=-1e-6)cells.push([j*width+k,a,b,c,A,B,C])
    }
  }
  const peaks=new Float32Array(bed.length),heights=new Float64Array(vertices)
  let wetLoss=0,wetGain=0,checked=0,minimum=1e6,dryCut=1e6,changed=0,waveMin=1e6,waveMax=-1e6
  for(let frame=0;frame<times.length;frame++){
    peaks.fill(-Infinity)
    for(let i=0;i<vertices;i++){
      const k=(frame*vertices+i)*3
      assert(Math.abs(pos[k]-src[9*i])<1e-5&&Math.abs(pos[k+1]-src[9*i+1])<1e-5)
      heights[i]=pos[k+2]
      assert(Number.isFinite(heights[i]))
    }
    for(const [i,a,b,c,A,B,C] of cells){
      peaks[i]=Math.max(peaks[i],A*heights[a]+B*heights[b]+C*heights[c])
    }
    for(let i=0;i<bed.length;i++){
      const [old,ground,floor]=bed[i],z=peaks[i]
      if(!Number.isFinite(z))continue
      checked++
      minimum=Math.min(minimum,floor-z)
      waveMin=Math.min(waveMin,z)
      waveMax=Math.max(waveMax,z)
      if(Math.abs(old-ground)<1e-5)continue
      changed++
      if(old<=z&&ground>z)wetLoss++
      if(old>z&&ground<=z)wetGain++
      if(ground<old)dryCut=Math.min(dryCut,ground-z)
    }
  }
  return {level,frames:times.length,vertices,triangles,checked,changed,wetLoss,wetGain,
          minimum,dryCut,waveMin,waveMax}
}
async function run(){
  await capture(html,out,surveys,times)
  const {bed,paths}=await shore()
  const stages=levels.map(level=>inspect(level,bed))
  const report={grid,stages,paths}
  fs.writeFileSync(join(out,'shore.json'),JSON.stringify(report,null,1)+'\n')
  console.log(report)
  for(const s of stages){
    assert(s.checked>10000&&s.changed>8000)
    assert(s.minimum>.04&&s.dryCut>.04&&s.wetGain===0&&s.wetLoss===0)
  }
  for(const p of paths)assert(p.frames===times.length&&p.margin>.7)
}
run().catch(e=>{console.error(e);process.exitCode=1})
