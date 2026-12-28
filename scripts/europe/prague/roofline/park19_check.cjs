// Verify the dated Mostecká observation on the actual walk mesh. Wheel
// and collision checks use the vertices that reach the GPU.
const path=require('node:path'),fs=require('node:fs'),{createRequire}=require('node:module')
const root=process.cwd(),pkg=createRequire(root+'/package.json'),T=pkg('three')
const assert=require('node:assert/strict')
const data=path.join(root,'web/europe/prague')
const {buildSync}=pkg('esbuild')
const {outputFiles:[compiled]}=buildSync({stdin:{resolveDir:data,contents:`
 export {inventory,inventory19,vehiclesFor,parking,vehicles,parkedTop} from '${process.env.TRIAL||'./cupola/parking.js'}'
 export {decode,survey} from './survey.js'
 export {rows as posts} from './mostecka/posts.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,pkg)
const {inventory,inventory19,vehiclesFor,parking,vehicles,parkedTop,decode,survey,posts}=mod.exports
const {meshes,header}=decode(fs.readFileSync(path.join(data,'data/city.bin')))
const q=survey(meshes,header,[],{pavingMask:false})
const rows=inventory19(),ref='roof19',east=vehiclesFor('e2'),west=vehiclesFor('u0')
assert.deepEqual(east.map(t=>t.tag),['E2Y','E2H','E2G'])
assert.deepEqual(west.map(t=>t.tag),['U0S','U0B'])
assert.deepEqual(inventory().map(a=>a.length),[25,2,7])
assert.equal(rows.length,16)
assert.equal(new Set(rows.map(o=>o.tag)).size,16)
assert.equal(rows.filter(o=>o.body).length,1)
assert.equal(rows.filter(o=>o.attrs.has('sky')).length,1)
const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
let tri=0,vertices=0,shadows=0,lowest=Infinity,highest=-Infinity,air=Infinity
const points=[],cloud={},stats=[]
for(const o of [...rows,...east,...west]){
 const ref=o.ref||'roof19'
 const {tag,x,z,c,s,l,w,h,y,shape}=o
 assert.ok(parkedTop(x,z,ref)>y+h,tag)
 for(const id of ['roof29','trinity133','trinity149','guest111',null])assert.equal(parkedTop(x,z,id),-Infinity)
 const scene=vehicles([o],q.walk,mat,mat)
 const main=scene.children[0],g=main.geometry,p=g.attributes.position
 tri+=g.index.count/3;vertices+=p.count
 shadows+=scene.children[1].geometry.index.count/3
 assert.equal(scene.children.length,2)
 const tyres=[]
 for(const a of [-1,1])for(const b of [-1,1]){
   const u=.5*l*shape[5]*a,v=.435*w*b
   tyres.push({x:x+c*u-s*v,z:z+s*u+c*v,gap:Infinity,tread:[],contact:[]})
 }
 // Intersect the rendered tyre triangles with the road. Also retain
 // a conservative 2 cm envelope for paint and kerb clearance tests.
 const gapAt=Array.from({length:p.count},(_,n)=>p.getY(n)-q.walk(p.getX(n),p.getZ(n)))
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 for(let n=0;n<g.index.count;n+=3){
   a.fromBufferAttribute(p,g.index.array[n])
   b.fromBufferAttribute(p,g.index.array[n+1])
   d.fromBufferAttribute(p,g.index.array[n+2])
   assert.ok(b.sub(a).cross(d.sub(a)).lengthSq()>=1e-16,tag+' flat '+n)
   for(let k=0;k<3;k++){
     const i=g.index.array[n+k],j=g.index.array[n+(k+1)%3]
     const h0=gapAt[i],h1=gapAt[j]
     if((h0<0)===(h1<0))continue
     const t=h0/(h0-h1)
     const X=T.MathUtils.lerp(p.getX(i),p.getX(j),t),Z=T.MathUtils.lerp(p.getZ(i),p.getZ(j),t)
     const wheel=tyres.find(t=>Math.hypot(t.x-X,t.z-Z)<.225)
     assert.ok(wheel,tag+' intersection')
     wheel.contact.push([X,Z])
   }
 }
 cloud[tag]=[]
 for(let n=0;n<p.count;n++){
   const X=p.getX(n),Y=p.getY(n),Z=p.getZ(n)
   const gap=gapAt[n]
   assert.ok(Number.isFinite(gap),tag+' height '+n)
   const margin=parkedTop(X,Z,ref,.183)-Y
   assert.ok(margin>=0,tag+' clearance '+[X,Y,Z,margin].join())
   air=Math.min(air,margin)
   if(process.env.OUT&&!o.ref)cloud[tag].push([X,Y,Z])
   if(gap>.02)continue
   const wheel=tyres.find(t=>Math.hypot(t.x-X,t.z-Z)<.225)
   assert.ok(wheel,tag+' undercarriage '+[X,Y,Z,gap].join())
   wheel.gap=Math.min(wheel.gap,gap)
   wheel.tread.push([X,Z])
 }
 for(const t of tyres){
   lowest=Math.min(lowest,t.gap);highest=Math.max(highest,t.gap)
   assert.ok(t.gap>-.019&&t.gap<.003,tag+' wheel contact '+t.gap)
   assert.ok(t.contact.length>=6,tag+' contact patch')
   points.push({tag,...t})
 }
 if(o.body){
   // Looking out from the open rear at chest height must not cross
   // a closed rear wall. Looking in reaches the headboard.
   const p0=new T.Vector3(x-.41*l*c,y+h*.5,z-.41*l*s)
   const look=new T.Vector3(c,0,s)
   const cast=new T.Raycaster(p0,look,0,l)
   const inside=cast.intersectObject(main)
   assert.ok(inside.length&&inside[0].distance>l*.61)
   cast.ray.direction.negate()
   assert.equal(cast.intersectObject(main).length,0)
 }
 stats.push([tag,g.index.count/3])
}
assert.equal(points.length,84)
for(const ref of ['roof19','e2','u0'])
for(const [id,x,z] of posts)assert.ok(parkedTop(x,z,ref,.26)<=0,id+' street light')
if(process.env.OUT){
 const dated=points.filter(t=>t.tag.startsWith('V0'))
 const contact=dated.map(({tag,x,z,gap,contact})=>({tag,x,z,gap,tread:contact}))
 for(const [name,item] of Object.entries({cloud:Object.fromEntries(Object.entries(cloud).filter(([k])=>k.startsWith('V0'))),treads:dated,contact,stats:stats.slice(0,rows.length)}))fs.writeFileSync(path.join(process.env.OUT,name+'.json'),JSON.stringify(item))
}
console.log({tri,vertices,shadows,wheels:points.length,lowest,highest,air,posts:posts.length})
// Visit the tower, walk and return after another source date. Only
// the requested period should load, without extra per-vehicle meshes.
async function activation(){
 const scene=new T.Group(),load=T.TextureLoader.prototype.loadAsync
 let layer
 try{
   T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
   layer=await parking(scene,q,{night:{value:0}})
 }finally{T.TextureLoader.prototype.loadAsync=load}
 const batch=scene.children[0]
 const set=(calendar,ridge,expected)=>{
   layer.update({userData:{calendar,ridge}})
   const active=batch.children.filter(a=>a.visible)
   assert.deepEqual(active.map(a=>a.userData.cars),expected)
   for(const group of active)assert.equal(group.children.length,2)
   return active[0]
 }
 set('roof29',null,[])
 assert.equal(batch.children.length,0)
 const first=set(ref,null,[16])
 assert.strictEqual(set(ref,null,[16]),first)
 assert.equal(batch.children.length,1)
 set(null,'guest111',[2])
 set(null,null,[])
 assert.strictEqual(set(ref,null,[16]),first)
 assert.equal(batch.children.length,2)
 const taxi=set('e2',null,[3])
 set('u0',null,[2])
 assert.strictEqual(set('e2',null,[3]),taxi)
 assert.strictEqual(set(ref,null,[16]),first)
 assert.equal(batch.children.length,4)
 layer.dispose()
 console.log('roof19 · walk, switch and return OK')
}
activation().catch(e=>{console.error(e);process.exitCode=1})
