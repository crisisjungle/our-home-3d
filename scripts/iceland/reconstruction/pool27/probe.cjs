// Run in a local offline preview. Sample the submitted water triangles under
// the 67 m boulder and compare against its fixed mesh, in ENU metres.
const {capture}=require('../gpu-channel.cjs')
const {chromium}=require('playwright-core')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')

const [html,output,...args]=process.argv.slice(2)
if(!html||!output)throw Error('Expected preview.html output-folder [--baseline] [survey.json ...]')
const baseline=args.includes('--baseline')
const times=Array.from({length:241},(_,i)=>4.3+i/30)
const levels=[0,1,2]
const box=[63.85,-.46,.0,70.6,4.58,3.5]
const surveys=Object.fromEntries(levels.map(level=>['pool'+level,{
  name:'Kirkjufellsá · 回流和水潭',level,box
}]))
const e0=66.45,n0=1.18,spacing=.014,width=150,height=132,area=width*height
const onWash=([e,n])=>e>64.56&&e<70.06&&n>.13&&n<4

function geometry(folder,level){
  const file=join(folder,'pool'+level)
  const {vertices}=JSON.parse(fs.readFileSync(file+'.json','utf8'))
  function numbers(ext,Kind){
    const b=fs.readFileSync(file+ext)
    return new Kind(b.buffer,b.byteOffset,b.byteLength/4)
  }
  const raw=numbers('.vtx',Float32Array)
  const triangles=numbers('.tri',Uint32Array)
  const positions=numbers('.pos',Float32Array)
  assert(raw.length===9*vertices&&positions.length===3*vertices*times.length)
  const points=Array.from({length:vertices},(_,i)=>[raw[9*i],raw[9*i+1],raw[9*i+2]])
  return {level,triangles,positions,points}
}

async function ground(models,tracks){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:640,height:360}})
    await p.context().setOffline(true)
    await p.goto(pathToFileURL(resolve(html)).href+'#qa')
    await p.waitForFunction(()=>document.getElementById('boot').hidden)
    await p.evaluate(()=>home.atlas.visitIceland())
    return await p.evaluate(({levels,tracks})=>{
      const land=home.atlas.outside.landscape
      home.api.studio.draw=()=>{}
      const rock=land.scene.getObjectByName('河床 · 玄武岩、苔藓与卵石').geometry
      const {position:q,weather}=rock.attributes
      const points=[],triangles=[],index=rock.index.array,lookup=new Map()
      for(let i=0;i<q.count;i++){
        const code=weather.getZ(i)
        if(code>=-7.6||code<-11)continue
        const e=-q.getX(i),n=q.getZ(i)
        if(Math.abs(code+7.72)>.001||e<66.4||e>68.7||n<1.1||n>3)
          throw Error('Wet rock material assigned to another stone')
        lookup.set(i,points.length)
        points.push([e,n,q.getY(i)])
      }
      for(let j=0;j<index.length;j+=3){
        const a=lookup.get(index[j]),b=lookup.get(index[j+1]),c=lookup.get(index[j+2])
        if(a!==undefined&&b!==undefined&&c!==undefined)triangles.push(a,b,c)
      }
      const floors=levels.map(({level,points})=>{
        land.falls.setStage(level)
        return points.map(([e,n])=>land.heightAt(18-e,n+44))
      })
      const paths={}
      tracks.forEach(({info,flow},take)=>{
        land.falls.setStage(flow)
        for(const [id,{cameraPath}] of Object.entries(info)){
          let min=Infinity
          for(const [e,n,z] of cameraPath){
            for(const a of [-.16,-.08,0,.08,.16])for(const b of [-.2,-.1,0,.1,.2])
              min=Math.min(min,z-land.heightAt(18-e-a,n+b+44))
          }
          paths[take+'-'+id]={flow,frames:cameraPath.length,margin:min}
        }
      })
      return {points,triangles,floors,paths}
    },{levels:models.map(({level,points})=>({level,points})),tracks})
  }finally{await browser.close()}
}

// Horizontal coordinates of the displaced water are checked below. Cache
// barycentric interpolation once, then recompute the vertical envelope.
function interpolants({points,triangles}){
  const samples=[]
  for(let i=0;i<triangles.length;i+=3){
    const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
    const [x,y]=points[a],[u,v]=points[b],[j,k]=points[c]
    const det=(u-x)*(k-y)-(v-y)*(j-x)
    if(Math.abs(det)<1e-10)continue
    const left=Math.max(0,Math.ceil((Math.min(x,u,j)-e0)/spacing))
    const right=Math.min(width-1,Math.floor((Math.max(x,u,j)-e0)/spacing))
    const south=Math.max(0,Math.ceil((Math.min(y,v,k)-n0)/spacing))
    const north=Math.min(height-1,Math.floor((Math.max(y,v,k)-n0)/spacing))
    for(let r=south;r<=north;r++)for(let s=left;s<=right;s++){
      const dx=e0+spacing*s-x,dy=n0+spacing*r-y
      const B=(dx*(k-y)-dy*(j-x))/det,C=(dy*(u-x)-dx*(v-y))/det,A=1-B-C
      if(Math.min(A,B,C)>=-1e-6)samples.push({index:r*width+s,a,b,c,A,B,C})
    }
  }
  return samples
}
function raster(samples,values,grid){
  grid.fill(-Infinity)
  for(const {index,a,b,c,A,B,C} of samples)
    grid[index]=Math.max(grid[index],values[a]*A+values[b]*B+values[c]*C)
}
function spread(data){
  const v=data.slice().sort((a,b)=>a-b)
  return [0,.05,.5,.95,1].map(q=>+v[Math.round((v.length-1)*q)].toFixed(5))
}

function inspect(model,floors,bed,apex){
  const {level,points,positions}=model,samples=interpolants(model)
  const values=new Float64Array(points.length),water=new Float64Array(area)
  const apexIndex=Math.round((apex[1]-n0)/spacing)*width+Math.round((apex[0]-e0)/spacing)
  let gap=Infinity,top=-Infinity
  const exposed=[],contact=[],step=[],waterLevel=[]
  for(let frame=0;frame<times.length;frame++){
    for(let i=0;i<points.length;i++){
      const j=3*(frame*points.length+i),z=positions[j+2]
      assert(Number.isFinite(z)&&Math.abs(z-2.2)<.95,'Invalid displaced water vertex')
      assert(Math.abs(positions[j]-points[i][0])+Math.abs(positions[j+1]-points[i][1])<1e-5,
        'Horizontal displacement requires a fresh surface interpolation')
      values[i]=z
      if(!onWash(points[i]))continue
      gap=Math.min(gap,floors[i]-z)
      top=Math.max(top,z)
    }
    raster(samples,values,water)
    let visible=0,seam=0
    for(let i=0;i<area;i++){
      if(!Number.isFinite(water[i]))throw Error('Gap in the pool')
      const d=bed[i]-water[i]
      if(d>0)visible++
      if(Math.abs(d)<.013)seam++
    }
    const size=visible*spacing*spacing
    if(frame)step.push(Math.abs(size-exposed[frame-1]))
    exposed.push(size)
    contact.push(seam*spacing*spacing)
    waterLevel.push(water[apexIndex])
  }
  assert(Number.isFinite(gap)&&gap>=.002,'Water crosses the flight floor')
  return {level,vertices:points.filter(onWash).length,top,gap,waterLevel:spread(waterLevel),
    exposed:spread(exposed),contact:spread(contact),step:spread(step)}
}

async function run(){
  fs.mkdirSync(output,{recursive:true})
  const dir=fs.mkdtempSync(join(output,'pool-'))
  let models
  try{
    await capture(html,dir,surveys,times)
    models=levels.map(level=>geometry(dir,level))
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
  const tracks=args.filter(p=>p!=='--baseline').map(file=>JSON.parse(fs.readFileSync(file,'utf8')))
  const stone=await ground(models,tracks)
  const apex=stone.points.reduce((a,b)=>a[2]>b[2]?a:b)
  assert(stone.points.length===560&&stone.triangles.length===3000)
  assert(Math.hypot(apex[0]-67.176,apex[1]-2.019,apex[2]-2.461)<.002)
  const bed=new Float64Array(area)
  raster(interpolants(stone),stone.points.map(v=>v[2]),bed)
  const rows=models.map(m=>inspect(m,stone.floors[m.level],bed,apex))
  const report={frames:times.length,area,spacing,apex,stone:stone.points.length,
    triangles:stone.triangles.length/3,levels:rows,paths:stone.paths}
  fs.writeFileSync(join(output,'wet.json'),JSON.stringify(report,null,2)+'\n')
  for(const row of rows)console.log(row.level,row.exposed,row.gap)
  if(!baseline){
    const [low,mean,full]=rows.map(q=>q.exposed)
    assert(low[2]>.8&&low[2]<1.45,'Low flow exposure')
    assert(mean[2]>.35&&mean[2]<.8*low[2],'Normal flow exposure')
    assert(full[2]<.35&&full[3]>.005,'High flow exposure')
    for(const q of rows)assert(q.step[4]<.16&&q.top<=2.56&&q.contact[2]>.035)
    for(const [id,p] of Object.entries(report.paths))assert(p.margin>=.25,'Flight margin on '+id)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
