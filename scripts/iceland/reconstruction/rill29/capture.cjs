// Capture one complete turn at 30 Hz. The shader clock resets at 4.3 s
// for each shot in survey.cjs, so both routes share the same 180 samples.
const {capture}=require('../gpu-channel.cjs')
const {chromium}=require('playwright-core')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const [html,output,...files]=process.argv.slice(2)
if(!html||!output)throw Error('Expected preview.html output-folder [survey.json ...]')
const tracks=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8')))
const times=Array.from({length:180},(_,i)=>4.3+i/30)
const surveys={}
for(const level of [0,1,2]){
  surveys['rib'+level]={name:'岩槽 · 贴石径流',level,box:[52,4,1.1,65,10,12],range:[6.57,8.35]}
  surveys['toe'+level]={name:'Kirkjufellsá · 回流和水潭',level,box:[60.73,5.5,1.1,63.08,9.24,3.4]}
  surveys['head'+level]={name:'Kirkjufellsfoss · 两级溪瀑',level,box:[55.94,5.88,8.1,57.22,8.71,9.8]}
}
async function ground(){
  const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await b.newPage({viewport:{width:640,height:360}})
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(resolve(html)).href+'#qa')
    await page.waitForFunction(()=>document.getElementById('boot').hidden)
    await page.evaluate(()=>home.atlas.visitIceland())
    const {bytes,parts,margins}=await page.evaluate(tracks=>{
      const land=home.atlas.outside.landscape
      home.api.studio.draw=()=>{}
      land.falls.setStage(1)
      land.scene.updateMatrixWorld(true)
      const parts={},triangles=[],margins=[]
      for(const name of ['瀑布岩台','河床 · 玄武岩、苔藓与卵石','下瀑 · 玄武岩断面','岸边 · 碎石和草根']){
        const o=land.scene.getObjectByName(name)
        const {index,attributes:{position:p}}=o.geometry
        if(o.matrixWorld.elements.some((x,i)=>Math.abs(x-Number(i%5===0))>.00001))throw Error('Use world coordinates for '+name)
        const count=index?index.count:p.count
        const point=i=>{const j=index?index.getX(i):i;return [-p.getX(j),p.getZ(j),p.getY(j)]}
        const start=triangles.length
        for(let j=0;j<count;j+=3){
          const a=point(j),b=point(j+1),c=point(j+2)
          if(Math.max(a[0],b[0],c[0])<56||Math.min(a[0],b[0],c[0])>62.75||
             Math.max(a[1],b[1],c[1])<5.8||Math.min(a[1],b[1],c[1])>9.16||
             Math.max(a[2],b[2],c[2])<1.63||Math.min(a[2],b[2],c[2])>9.5)continue
          triangles.push(...a,...b,...c)
        }
        parts[name]=(triangles.length-start)/9
      }
      for(const {flow,info,errors} of tracks){
        if(errors.length)throw Error(errors.join(' '))
        land.falls.setStage(flow)
        for(const [view,{cameraPath}] of Object.entries(info)){
          let margin=Infinity
          for(const [e,n,z] of cameraPath){
            for(const a of [-.16,-.08,0,.08,.16])for(const b of [-.2,-.1,0,.1,.2])
              margin=Math.min(margin,z-land.heightAt(18-e-a,n+b+44))
          }
          margins.push({view,flow,frames:cameraPath.length,margin})
        }
      }
      const raw=new Uint8Array(new Float32Array(triangles).buffer),chunks=[]
      for(let j=0;j<raw.length;j+=24576)chunks.push(String.fromCharCode(...raw.subarray(j,j+24576)))
      return {bytes:btoa(chunks.join('')),parts,margins}
    },tracks)
    fs.writeFileSync(join(output,'rock.bin'),Buffer.from(bytes,'base64'))
    fs.writeFileSync(join(output,'rock.json'),JSON.stringify({parts,margins},null,2)+'\n')
    console.log(parts,margins.map(v=>v.margin))
  }finally{await b.close()}
}
capture(html,output,surveys,times).then(ground).catch(e=>{console.error(e);process.exitCode=1})
