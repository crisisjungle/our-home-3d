// Survey the live mesh before fitting kerbside props. Local working
// coordinates, in metres, are the ones used by the rendering path.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {buildSync}=require('esbuild')
const dir=path.resolve(__dirname,'../../../../web/europe/prague/cupola')
const {outputFiles:[compiled]}=buildSync({
 stdin:{resolveDir:dir,contents:`
  export {thresholdLevels,pavementHeight} from './paving.js'
  export {streetLevels} from './lanes.js'
  export {decode,survey} from '../survey.js'
  export {karmelitskaBlocked} from '../karmelitska/index.js'
  export {body} from '../karmelitska/tram.js'
  export * from './clockStreet.js'
  export {setRoad} from './belfryCars.js'
  export {pointers} from './pointers.js'
 `},target:'es2022',bundle:true,platform:'node',format:'cjs',external:['three'],write:false,
 loader:{'.bin':'binary','.webp':'empty'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const T=require('three')
const {decode,survey,thresholdLevels,streetLevels,pavementHeight,
       boards,curbside,belfryTop,karmelitskaBlocked,body,pointers}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(dir,'../data/city.bin')))
thresholdLevels(meshes)
streetLevels(meshes)
const q=survey(meshes,header,[],{pavingMask:false})
const floor=(x,z)=>pavementHeight(x,z,q.walk(x,z))

if(process.argv.includes('--grade')){
  const grid=new Float64Array(401*129)
  for(let i=0;i<401;i++)for(let j=0;j<129;j++)grid[i*129+j]=floor(-584+i/8,-146+j/8)
  process.stdout.write(Buffer.from(grid.buffer))
}else checkStreet()

function checkStreet(){
 const ledger=require(path.join(dir,'tower_street.json'))
 const parent=new T.Group()
 const update=curbside(parent,new T.Texture(),q.walk)
 const dates=['crown24','crown72','crown157']
 const gauges=[]
 for(const key of [undefined,...dates,'guest134','crown72',null]){
   update(key)
   const enabled=parent.children.filter(g=>g.visible)
   assert.equal(enabled.length,dates.includes(key)?1:0)
   if(enabled.length)assert.equal(enabled[0].name,'Zvonice · '+key)
   for(const [ref,x,z] of [...ledger.vehicles,...boards]){
     assert.equal(belfryTop(x,z,key)>0,ref===key,[key,ref,x,z].join(' '))
   }
   const [a,,b]=body(0,0)
   assert.equal(karmelitskaBlocked(a,b,key),!['crown72','crown157','crown10'].includes(key))
 }
 const visitors=mod.exports.towerVisitors(q.walk)
 assert.equal(visitors.length,4)
 for(const [i,[ref,x,z,bearing,L,W,H,R,A,B]]of ledger.vehicles.entries()){
   const rig=mod.exports.setRoad({x,z,A,B,W,c:Math.cos(bearing),s:Math.sin(bearing)},floor)
   const p=parent.children.find(v=>v.name.endsWith(ref))
   const m=p.children.find(g=>g.name==='tour · body '+i)
   assert(m)
   const dots=m.geometry.attributes.position.array
   let gap=0,high=0,miss=0
   for(const [a,b,r] of rig.wheels){
     const X=rig.X(a,b),Z=rig.Z(a,b)
     let y=Infinity
     for(let j=0;j<dots.length;j+=3)if(Math.hypot(dots[j]-X,dots[j+2]-Z)<.064)y=Math.min(y,dots[j+1]-floor(dots[j],dots[j+2]))
     gap=Math.max(gap,Math.abs(y))
   }
   for(const g of p.children.filter(g=>g.name.endsWith(' '+i)&&!g.name.includes('contact'))){
     for(const a of Object.values(g.geometry.attributes))assert(a.array.every(Number.isFinite))
     const pos=g.geometry.attributes.position
     for(let j=0;j<pos.count;j++){
       const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
       if(belfryTop(x,z,ref,.181)<y)miss++
       high=Math.max(high,y-rig.y)
     }
   }
   console.log(ref,i,'tread gap mm',Math.round(gap*1000),'height',+high.toFixed(3),'uncapped geometry',miss,'travel (mm)',rig.wheels.map(w=>+(w[2]*1000).toFixed(2)))
   assert(gap<.001)
   assert.equal(miss,0)
   if(i===2)continue
   const a=visitors[i+2]
   const foot=a.floorY-floor(a.x,a.z)
   assert(foot>.19&&foot<.4)
   assert(belfryTop(a.x,a.z,ref)>a.floorY+1)
 }
 // Each dial needle points in the same local direction on all four faces.
 const clock=new T.Group(),turn=pointers(clock)
 const M=new T.Matrix4()
 for(const ref of ['crown25','crown185','crown72','crown10','crown157','ridge88','ridge38','ridge43','guest134',null]){
   turn(ref)
   const angles=[]
   for(const arm of clock.children){
     assert.equal(arm.count,4)
     const dirs=[]
     for(let i=0;i<4;i++){
       arm.getMatrixAt(i,M)
       assert(Math.abs(M.determinant()-1)<1e-6)
       dirs.push(Math.round(Math.atan2(-M.elements[1],M.elements[5])*1800/Math.PI))
     }
     assert.equal(new Set(dirs).size,1)
     angles.push(dirs[0])
   }
   gauges.push(angles.join(','))
 }
 assert.equal(gauges[0],gauges.at(-1))
 assert.equal(new Set(gauges).size,9)
 console.log('Verified clock faces, dated signs, tram removal, coach footprints and floor contact')
}
