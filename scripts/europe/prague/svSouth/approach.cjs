// node scripts/europe/prague/svSouth/approach.cjs
const assert=require('node:assert/strict')
const T=require('three')
const fs=require('node:fs')
const {root,load}=require('./model.cjs')
const api=load()
const {header,meshes}=api.decode(fs.readFileSync(root+'/web/europe/prague/data/city.bin'))
const street=meshes.terrain,p=street.position
const approx=(a,b)=>Math.abs(a-b)<.001
const stations=api.toes.map(([x,z,y])=>{
  const j=p.findIndex((q,k)=>k%3===0&&approx(q,x)&&approx(p[k+2],z))
  assert(j>=0&&approx(y,p[j+1]),'Source station moved '+[x,z,y])
  return j+1
})
api.westBase(meshes,header)
const dome=api.cupola(meshes,header)
const first=p.slice()
const before=api.survey({...meshes,nicholasCrown:dome.survey},header,[],{pavingMask:false})
const flight=api.landings.at(-1)
const toe=api.step(flight,flight.n-1)
// Sample opposite sides of each actual stone. At the new ZPS limit the
// pavement drops 17 cm across this strip, unlike the old flat approach.
const foot=(t,r=toe,off=.008)=>api.world(flight.x+t,api.edge(flight,r,t)+off)
function levels(query){
  const front=Array.from({length:273},(_,j)=>{
    const t=(j-136)*.00995
    assert.equal(api.doorstep(...foot(t)),null)
    return api.doorstep(...foot(t,toe,-.008))-query.walk(...foot(t))
  })
  const rim=api.kerb.slice(0,-1).flatMap(([x,z],i)=>{
    const [X,Z]=api.kerb[i+1],d=Math.hypot(X-x,Z-z)
    return Array.from({length:65},(_,j)=>{
      const a=x+(X-x)*j/64,b=z+(Z-z)*j/64
      assert.equal(api.curbLift(a,b),null)
      return [-.063,0,.076].map(e=>query.walk(a+(Z-z)*e/d,b-(X-x)*e/d))
    })
  })
  return {front,rim}
}
const low=levels(before)
const wall=api.maskSvSouth(meshes,header)
const changed=[]
for(let j=0;j<p.length;j++)if(first[j]!==p[j])changed.push(j)
assert.deepEqual(changed.sort((a,b)=>a-b),stations.sort((a,b)=>a-b))
assert.equal(api.restoreFoot(street),0,'Duplicate application')
const after=api.survey({...meshes,nicholasCrown:dome.survey,nicholasAttic:wall.survey},header,[],{pavingMask:false})
const fixed=levels(after)
assert.deepEqual(fixed.rim,low.rim,'Moved road edge')
const course=[],deviation=[]
for(let j=0;j<fixed.front.length;j++){
  const t=(j-136)*.00995
  const h=api.doorstep(...foot(t,toe,-.008))
  const pitch=(api.y0-flight.lip-h)/(flight.n-1)
  deviation.push(Math.abs(fixed.front[j]-pitch))
  assert(fixed.front[j]>.12&&fixed.front[j]<.20,'Toe step '+[t,fixed.front[j]])
  for(let i=0;i<flight.n-1;i++){
    const r=api.step(flight,i)
    const rise=api.doorstep(...foot(t,r,-.008))-api.doorstep(...foot(t,r,.008))
    assert(rise>.15&&rise<.20&&approx(rise,pitch),'Interior rise '+[t,i,rise])
    course.push(rise)
  }
}
assert(Math.max(...deviation)<.04,'Excessive mismatch at the sloping toe')
const gas=require(root+'/web/europe/lamps/gas.json').filter(([id])=>id===180335||id===180336)
function floor(x,z){
  assert(!api.southRail(x,z),'Southern stair rail '+[x,z])
  assert(!api.westObstacle(x,z),'Western fixture '+[x,z])
  assert(!gas.some(([id,a,b])=>Math.hypot(a-x,b-z)<(id===180335?.422:.438)),'Gas lighting')
  const h=api.doorstep(x,z)
  if(h!=null)return h
  const y=after.walk(x,z)
  assert(after.lookup(x,z).y-y<=1.09,'Wall '+[x,z])
  return y
}
const movement=[],closed=[],other=[]
let samples=0,maximum=0
function cross(nodes,pace,climb){
  let n=0
  for(let i=1;i<nodes.length;i++){
    const [a,b]=nodes[i-1],[c,d]=nodes[i],N=Math.ceil(Math.hypot(a-c,b-d)/pace)
    let h=floor(a,b)
    for(let j=1;j<=N;j++){
      const x=a+(c-a)*j/N,z=b+(d-b)*j/N
      const y=floor(x,z)
      const delta=Math.abs(y-h)
      assert(delta<.20,'Unexpected step '+[x,z,y,h,delta])
      if(api.doorstep(x,z)!=null&&delta>.10)n++
      movement.push([x,z,y])
      maximum=Math.max(maximum,delta)
      h=y
      samples++
    }
  }
  if(climb)assert.equal(n,11,'Ten steps and the lip')
}
let paths=0
for(const pace of [.145,.084,.037]){
  for(const t of [-.72,-.54,-.26,0,.23,.58,.72]){
    const nodes=[14.5,1.054].map(d=>api.world(flight.x+t,d))
    cross(nodes,pace,true)
    cross(nodes.reverse(),pace,false)
    paths+=2
  }
  const around=[[-639.88,-142.04],[-634.7,-145.1],[-632.34,-147.06],[-631.84,-148.65],
    [-631.96,-151.21],api.world(flight.x,6.53),api.world(flight.x,1.056)]
  cross(around,pace,true)
  cross(around.reverse(),pace,false)
  paths+=2
}
const mm=v=>Math.round(v*1000)
const result=arr=>[Math.min(...arr),arr[136],Math.max(...arr)].map(mm)
// Verify both feet are anchored in the actual tread. Test a walk
// directly across the rails, then return to a clear spot either side.
const [a,b]=api.guardEnds
const seventh=api.y0+api.step(flight,6).y
const bearing=api.doorstep(...api.world(...a))
assert(Math.abs(seventh-bearing)<.08)
for(const [u,d] of [a,b]){
  for(const off of [0,-.167]){
    const p=api.world(u,d+off)
    assert(approx(api.doorstep(...p),bearing),'Foot floating over stair')
    assert(approx(api.doorstep(...api.world(u,api.edge(flight,api.step(flight,6),u-flight.x)-.008)),bearing),'Wrong return level')
    assert(api.southRail(...p))
  }
}
const span=b[0]-a[0],run=b[1]-a[1],length=Math.hypot(span,run)
for(let i=0;i<=52;i++){
  const u=a[0]+i*span/52,d=a[1]+i*run/52
  for(const off of [-.137,-.061,0,.061,.137]){
    const p=api.world(u-run*off/length,d+span*off/length)
    assert(api.southRail(...p),'Leak along guard '+p)
    closed.push(p)
  }
  for(const off of [-.45,.45]){
    const p=api.world(u-run*off/length,d+span*off/length)
    assert(!api.southRail(...p),'Blocked adjacent step '+p)
  }
}
for(const f of api.landings.slice(0,-1)){
  for(let i=0;i<f.n;i++){
    const r=api.step(f,i),p=api.world(f.x,r.d-.055)
    assert(approx(api.doorstep(...p),api.y0+r.y)&&!api.southRail(...p))
    other.push([...p,api.y0+r.y])
  }
}
const assembly=api.entrance({
  photo:new T.MeshBasicMaterial({name:'photo',side:T.DoubleSide}),
  stone:new T.MeshBasicMaterial({name:'stone',side:T.DoubleSide})
})
assembly.updateMatrixWorld(true)
let triangles=0,probes=0
for(const {geometry:g,material:m}of assembly.children){
  const p=g.attributes.position,I=g.index.array
  assert(p.array.every(Number.isFinite)&&g.attributes.uv.array.every(Number.isFinite))
  if(m.name==='photo'){
    for(let i=0;i<p.count;i++){
      const x=g.attributes.uv.getX(i)*1536,y=g.attributes.uv.getY(i)*1536
      assert(x>=970&&x<=1143&&y>=200&&y<=631,'V7 glass out of image')
    }
  }
  const t=new T.Triangle()
  for(let j=0;j<I.length;j+=3){
    t.setFromAttributeAndIndices(p,I[j],I[j+1],I[j+2])
    assert(t.getArea()>1e-8)
    triangles++
  }
}
function intercept(u,h,key){
  const [x,z]=api.world(u,5.05),[X,Z]=api.world(u,0)
  const ray=new T.Raycaster(new T.Vector3(x,h+api.y0,z),new T.Vector3(X-x,0,Z-z).normalize())
  const first=ray.intersectObjects(assembly.children,false)[0]
  assert.equal(first?.object.material.name,key,'Portal at '+[u,h])
  probes++
}
for(const d of api.grille){
  intercept(d+flight.x,6.945,'stone')
  intercept(d+flight.x,api.lowArch(d)+.039,undefined)
}
for(const h of api.bands)intercept(flight.x+.017,h,'stone')
for(const u of api.mullions)intercept(u,15.47,'stone')
for(const h of api.transoms.slice(1))intercept(10.72,h,'stone')
for(let i=1;i<api.mullions.length;i++)for(const h of api.transoms){
  intercept((api.mullions[i]+api.mullions[i-1])*.5,h+.227,'photo')
}
for(const t of [.198,.36,.535,.686,.872])intercept(a[0]+span*.5,bearing-api.y0+t*1.095,'stone')
console.log(JSON.stringify({triangles,probes,guard:closed.length,otherPortals:other.length,stations:changed.length,rimSamples:fixed.rim.length*3,
  courseSamples:course.length,courseMM:[mm(Math.min(...course)),mm(Math.max(...course))],mismatchMM:mm(Math.max(...deviation)),
  toeSamples:fixed.front.length,beforeMM:result(low.front),afterMM:result(fixed.front),
  paths,samples,maximumMM:mm(maximum)}))


// Optional test against the real city.land implementation. Offline release
// only, no navigation to another origin and no modifications to the scene.
async function offline(file){
  const {chromium}=require('playwright-core')
  const {pathToFileURL}=require('node:url')
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const ctx=await browser.newContext({offline:true,viewport:{width:1064,height:792}})
    const page=await ctx.newPage(),errors=[]
    page.on('pageerror',q=>errors.push(q.message))
    page.on('console',q=>{if(q.type()==='error')errors.push(q.text().slice(0,400))})
    await page.goto(pathToFileURL(file).href+'?qa&clean',{timeout:150000})
    await page.waitForFunction(()=>window.europe&&document.documentElement.dataset.ready==='true',null,{timeout:130000})
    const result=await page.evaluate(({movement,closed,other})=>{
      const {world:w}=window.europe
      const out=[]
      for(const original of [false,true]){
        w.setOriginal(original)
        let n=0,maximum=0
        for(const [x,z,expected]of [...movement,...other]){
          const actual=w.land(x,z),diff=Math.abs(actual-expected)
          if(actual==null||!(diff<.002))throw Error('Blocked walk or wrong level '+[original,x,z,expected,actual])
          maximum=Math.max(maximum,diff)
          n++
        }
        let stops=0
        for(const [x,z] of closed){
          if(w.land(x,z)!=null)throw Error('Pass through railing '+[original,x,z])
          stops++
        }
        out.push({original,walk:n,maximum,stops})
      }
      w.setOriginal(false)
      return out
    },{movement,closed,other})
    assert.deepEqual(errors,[])
    console.log(JSON.stringify({offline:result}))
  }finally{await browser.close()}
}
if(process.argv[2])offline(process.argv[2]).catch(err=>{console.error(err);process.exitCode=1})
