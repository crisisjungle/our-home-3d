// Parked traffic, dated street closures and physical contacts.
const path=require('node:path'),fs=require('node:fs'),T=require('three')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../../../..')
const data=path.join(root,'web/europe/prague')
const {buildSync}=require('esbuild')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:data,contents:`
  export {gardenTop,detailMeshes,pedestrians} from './cupola/innStreet.js'
  export {houses,pierBlocked} from './karmelitska/arcades.js'
  export {thresholdLevels} from './cupola/paving.js'
  export {paths} from '../people/routes.js'
  export {inventory,parkedTop,vehicles} from './cupola/parking.js'
  export {decode,survey} from './survey.js'
  export {winterObstacle} from './cupola/winter.js'
  export {streetLevels} from './cupola/lanes.js'
  export {terraceTop,terracePatrons} from './cupola/veranda.js'
  export {westBase} from '../westgate/grade.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {thresholdLevels,houses,pierBlocked,gardenTop,detailMeshes,pedestrians,inventory,parkedTop,vehicles,terracePatrons,terraceTop,
  winterObstacle,paths,decode,survey,streetLevels,westBase}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(data,'data/city.bin')))
streetLevels(meshes)
thresholdLevels(meshes)
westBase(meshes,header)
const q=survey(meshes,header,[],{pavingMask:false})
const watch=['trinity133','guest112','trinity149']
const rows=inventory()
const routes=paths([]).filter(a=>['trinity','collegePass','hartig'].includes(a.district))

assert.deepEqual(rows.map(a=>a.length),[25,2,7])
assert.equal(routes.length,3)
const byDate=[['trinity133','precinct132','guest134'],['guest111','guest112'],['trinity149']]
for(const [i,list] of rows.entries())for(const {x,z,y,h,tag} of list){
 for(const ref of byDate[i])assert.ok(parkedTop(x,z,ref)>y+h,tag)
 assert.equal(parkedTop(x,z,null),-Infinity)
 assert.equal(parkedTop(x,z,'unlisted'),-Infinity)
 assert.ok(terraceTop(x,z,watch[i])<=0,tag)
}
for(const {district,line,width} of routes)for(const [i,ref] of watch.entries()){
 const hits=[]
 let points=0
 let inGap=false
 for(let d=0;d<=line.total;d+=.05){
   let hit=null
   for(const side of [-.56,0,.56]){
    const {x,z}=line.sample(d,side*width)
    const high=parkedTop(x,z,ref,.246)
    const border=winterObstacle(x,z,ref,.24,q.walk)
    if(high>0||border>0||gardenTop(x,z,ref,.246)>0){
     hit={x,z,high,border}
     break
    }
   }
   if(hit){
    if(!inGap)hits.push([Math.round(d),hit.high>0?'auto':'bank',+hit.x.toFixed(2),+hit.z.toFixed(2)])
    inGap=true
    points++
   }else inGap=false
 }
 assert.equal(points,0,JSON.stringify({district,ref,hits}))
}

const seats=terracePatrons()
assert.equal(seats.length,10)
for(const [i,ref] of watch.entries()){
 const parked=seats.filter(({x,z})=>parkedTop(x,z,ref,.183)>0)
 assert.equal(parked.length,i?0:6)
 if(!i)assert.ok(seats.every(({x,z})=>terraceTop(x,z,ref)<=0))
}
const gas=require(path.join(data,'../lamps/gas.json')).filter(([id,x,z])=>x> -668&&x< -614&&z< -122&&z> -234)
for(const {district,line,width} of routes)if(district==='trinity'){
  let min=[Infinity]
  for(let d=0;d<=line.total;d+=.02){
    for(const side of [-.62,0,.62]){
      const {x,z}=line.sample(d,side*width)
      for(const [id,u,v]of gas)if(Math.hypot(x-u,z-v)<min[0])min=[Math.hypot(x-u,z-v),id,x,z,d]
    }
  }
  assert.ok(min[0]>.7,JSON.stringify(min))
  console.log('nearest lamp',min.slice(0,2))
}
for(const [id,x,z] of gas)for(const key of watch)assert.ok(parkedTop(x,z,key,.26)<=0,id+' '+key)
const surface=new T.MeshBasicMaterial({side:T.DoubleSide})
for (const [index,list] of rows.entries()){
 const ref=watch[index]
 let tri=0,vtx=0,flat=0,dip=0,maxY=-Infinity,worst
 for(const o of list){
  const set=vehicles([o],q.walk,surface,surface)
  const g=set.children[0].geometry
  tri+=g.index.count/3;vtx+=g.attributes.position.count
  const p=g.attributes.position
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
    if(!Number.isFinite(x+y+z))throw Error(o.tag+' '+k)
    const ground=q.walk(x,z)
    const delta=y-ground
    if(delta<dip){dip=delta;worst=[o.tag,k,x,z]}
    const top=parkedTop(x,z,ref,.183)
    if(y-top>maxY)maxY=y-top
  }
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let k=0;k<g.index.count;k+=3){
    a.fromBufferAttribute(p,g.index.array[k])
    b.fromBufferAttribute(p,g.index.array[k+1])
    c.fromBufferAttribute(p,g.index.array[k+2])
    if(b.sub(a).cross(c.sub(a)).length()<1e-8)flat++
  }
 }
 assert.ok(dip>-.019,JSON.stringify(worst))
 assert.ok(maxY<=0,ref+' aerial clearance '+maxY)
 assert.equal(flat,0)
 console.log(ref,tri,vtx,flat,'lowest',dip,worst,'over',maxY)
}

// 10:34 & 10:35 on the south arcade. The people in the photographs
// are separate observations. No guests from another minute may block
// the pedestrian passage, or be inside the parked cars or the benches.
{
 const shop=detailMeshes(q.walk,null,{value:0})
 shop.populate()
 const customers=pedestrians(q.walk),walkers=customers.filter(a=>!a.seated)
 const seated=customers.filter(a=>a.streetCafe)
 assert.equal(seated.length,4)
 for(const {x,z,y,yaw} of seated){
   assert.ok(gardenTop(x,z,'guest111')>y+.7)
   assert.equal(gardenTop(x,z,'guest134'),-Infinity)
   assert.ok(Math.abs(y-q.walk(x+.366*Math.sin(yaw),z+.366*Math.cos(yaw)))<1e-5)
 }
 assert.deepEqual(['guest111','guest112'].map(k=>walkers.filter(x=>x.streetPlate===k).length),[3,2])
 for(const {kind,x,z,streetPlate} of walkers){
   assert.ok(Number.isFinite(q.walk(x,z)))
   assert.equal(pierBlocked(x,z),false)
   assert.equal(parkedTop(x,z,streetPlate,.183),-Infinity)
   assert.equal(gardenTop(x,z,streetPlate,.183),-Infinity,kind)
 }
 let vertices=0
 for(const m of shop.season.children){
   const a=m.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
    assert.ok(Number.isFinite(x+y+z))
    assert.equal(parkedTop(x,z,'guest111',.003),-Infinity)
    assert.equal(gardenTop(x,z,'guest134'),-Infinity)
    assert.equal(gardenTop(x,z,null),-Infinity)
    if(y<17.01||y<17.6&&z< -134.19){
      assert.ok(y<=gardenTop(x,z,'guest112'),[x,y,z].join())
      vertices++
    }
   }
 }
 assert.ok(vertices>6000)
 const h=houses.at(-1)
 let count=0
 // Bend around the two 2019 menu stands. Check three lanes all
 // the way from the last arch of 262/9 to the corner of 261/10.
 for(let u=-3.75;u<8.27;u+=.025)for(const side of [-1,0,1]){
  const bend=Math.max(0,Math.min(1,(u+3.45)/1.862,(2.955-u)/1.746))
  const d=-2.384-.525*bend+side*(.302-.116*bend)
  const [x,z]=h.baseLine.plan(u,d)
  assert.equal(gardenTop(x,z,'guest112',.183),-Infinity)
  assert.equal(pierBlocked(x,z),false)
  count++
 }
 console.log('tables, signs and guests',walkers.length,vertices,count)
}
