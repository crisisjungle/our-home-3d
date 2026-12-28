// Audit the actual posts and strand geometry on top of the finished terrain.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const source=path.resolve(process.argv[2]||__dirname+'/../../../..')
const load=require('node:module').createRequire(source+'/package.json')
const {buildSync}=load('esbuild')
const mod={exports:{}}
const text=fs.readFileSync(source+'/web/iceland/gardens.js','utf8')
const code=buildSync({stdin:{resolveDir:source+'/web/iceland',contents:text+`
  export {createGround} from './ground.js'
  export {batch} from '../outside-art.js'
  export {Scene,Vector3} from 'three'
  export {settlement} from './settlement.js'
  export {wireSpans,hillPosts,fenceLine}
`},platform:'node',format:'cjs',target:'node20',write:false,bundle:true})
new Function('module','exports','require',code.outputFiles[0].text)(mod,mod.exports,load)
const {createGround,settlement,Scene,batch,Vector3,wireSpans,hillPosts,fenceLine}=mod.exports
const scene=new Scene(),ground=createGround()
const town=settlement(scene,{},ground)
const H=(e,n)=>Math.max(ground.elevation(e,n),town.height(e,n))
const b=batch(),w=wireSpans(new Scene(),{},'wire'),spans=[]
fenceLine(b,ground.elevation,w,{ambient(){}},hillPosts,(...p)=>spans.push(p))
const poles=b.geometry(),line=w.finish().geometry,field=scene.getObjectByName('Hálsaból · 防风林和牧场').geometry
const stats={posts:hillPosts.length,wireSegments:line.index.count/6,obstacles:spans.length}
const A=(g,i)=>new Vector3().fromBufferAttribute(g.attributes.position,i)
let base=Infinity,gap=Infinity,barrier=Infinity,tips=Infinity,crown=Infinity,open=0
let west=[],below=[],rock=0,loft=0,leaves=0
for(let i=0;i<poles.attributes.position.count;i++){
 const {x,y,z}=A(poles,i)
 const delta=ground.elevation(-x,z)-y
 if(delta>.05)base=Math.min(base,delta)
 tips=Math.min(tips,H(-x,z)-y)
}
for(let i=0;i<line.attributes.position.count;i+=10){
 for(let j=0;j<4;j++){
  const lo=A(line,i+j*2),hi=A(line,i+j*2+2)
  for(let k=0;k<=23;k++){
    const {x,y,z}=lo.clone().lerp(hi,k/23),d=y-ground.elevation(-x,z)
    if(d<gap)below=[-x,z,y]
    gap=Math.min(gap,d)
    barrier=Math.min(barrier,H(-x,z)-y)
  }
 }
}
for(let i=0;i<field.attributes.position.count;i++){
 const {x,y,z}=A(field,i),pat=field.attributes.pattern.getZ(i)
 if(x>90||x< -58||z<695||z>787)continue
 if(Math.abs(pat-5.25)<.01){
  leaves++
  const d=Math.min(H(-x-.046,z),H(-x+.046,z),H(-x,z))-y
  if(d<crown)west=[-x,z,y]
  crown=Math.min(crown,d)
  if(d<-.0001)open++
 }else if(Math.abs(pat-3.12)<.01){
  const d=H(-x,z)-y
  if(d<-.0001)loft++
  rock++
 }
}
const roots=[]
scene.traverse(mesh=>{
  const attr=mesh.geometry?.attributes.root
  if(mesh.name!=='Mýrar · 田埂和草行'||!attr)return
  for(let i=0;i<attr.count;i++){
    const e=-attr.getX(i),n=attr.getZ(i)
    if(n<679||n>737||e< -85||e>88)continue
    roots.push(Math.abs(attr.getY(i)-ground.elevation(e,n)))
  }
})
const error=Math.max(...roots)
Object.assign(stats,{leaves,roots:roots.length,rootError:error,minimumStakeDepth:base,wireGap:gap,minWire:below,stakeHeadroom:tips,wireHeadroom:barrier,crownHeadroom:crown,exposedLeaves:open,minimumTree:west,rockVertices:rock,exposedRock:loft})
console.log(JSON.stringify(stats,null,2))
if(process.argv[3]){
 const stakes=hillPosts.map(([e,n,rise])=>[e,n,ground.elevation(e,n),rise+.031*Math.cos((9.133*n-3.741*e)*.916)])
 const lower=Array.from({length:30},(_,i)=>{
   const e=-67+i*119/29,n=657-i*34/29
   return [e,n,ground.elevation(e,n)]
 })
 fs.writeFileSync(process.argv[3],JSON.stringify({stats,stakes,lower},null,2)+'\n')
}
assert.equal(hillPosts.length,58)
assert(base>.07 && gap>.09 && tips>-.00001 && barrier>-.00001)
assert.equal(line.index.count/6,(hillPosts.length-1)*12)
assert(roots.length>0 && error<.0001)
assert(leaves>0 && !open && rock>0 && !loft)
