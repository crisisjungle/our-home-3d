// Check terrain, clumps and navigable approach on the same game model.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=process.argv[2]||path.resolve(__dirname,'../../../..')
const {buildSync}=require('node:module').createRequire(root+'/package.json')('esbuild')
const folder=root+'/web/iceland'
const code=fs.readFileSync(folder+'/gardens.js','utf8')
const bundle=buildSync({stdin:{contents:code+`
 export {driveVerge,drivePatches}
 export {createGround} from './ground.js'
 export {batch} from '../outside-art.js'
 export {settlement} from './settlement.js'
 export {Scene} from 'three'
 `,resolveDir:folder},format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,settlement,Scene,driveVerge,drivePatches,batch}=js.exports
const scene=new Scene(),ground=createGround()
const uniforms={}
const town=settlement(scene,uniforms,ground)
const {data,width}=uniforms.yardPaths.value.image
const bank=scene.getObjectByName('Hálsaból · 草坡和院坪边缘').geometry.attributes.position
const shades={ambient(){},shoulder(e,n){
 const x=(e+196)*4-.5,y=(n-367)*4-.5
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,p=2*(i+j*width),q=p+2*width
 return ((1-v)*((1-u)*data[p]+u*data[p+2])+v*((1-u)*data[q]+u*data[q+2]))/255
}}
const bed={elevation(e,n){
 const raw=ground.elevation(e,n)
 const u=(e+91)*6,v=(n-616)*6
 if(u<0||u>=198||v<0||v>=222)return raw
 const i=Math.floor(u),j=Math.floor(v),x=u-i,y=v-j
 const a=i+j*199,b=a+199
 return Math.max(raw,bank.getY(a)*(1-Math.max(x,y))+bank.getY(b+1)*Math.min(x,y)
 +Math.abs(x-y)*bank.getY(x>y?a+1:b))
}}
const stats={groups:drivePatches.length,shortGrass:0,rootRoad:0,hardPoints:0,earth:0,heel:0,low:999,high:-999,hardRoad:0,maxDrive:0,softRoad:0,maxSoft:0,outside:0,maxRoot:0}
const pile=batch()
const yOf=bed.elevation
const key=(x,y,z)=>[x,y,z].map(v=>Math.fround(v)).join(',')
const stems=new Set()
scene.traverse(o=>{
 if(o.name!=='Mýrar · 田埂和草行'||!o.geometry)return
 const attr=o.geometry.attributes.root
 for(let j=0;j<attr.count;j++)stems.add(key(attr.getX(j),attr.getY(j),attr.getZ(j)))
})
const rows={add(x,y,z,h,dx,dz,w,seed,phi,bend,dry,tone){
 stats.shortGrass++
 assert(stems.has(key(x,y,z)))
 assert(Number.isFinite(x+y+z+h+w+dx+dz+seed+phi+bend+dry+tone))
 if(shades.shoulder(-x,z)>.0121)stats.rootRoad++
 stats.maxRoot=Math.max(stats.maxRoot,Math.abs(y-bed.elevation(-x,z)))
 if(z<585||z>628||x>111||x<43)stats.outside++
}}
driveVerge(pile,rows,bed,shades)
const geom=pile.geometry()
const actual=scene.getObjectByName('Hálsaból · 防风林和牧场').geometry
const p=geom.attributes.position,q=geom.attributes.pattern,r=actual.attributes.position
stats.vertices=p.count;stats.triangles=geom.index.count/3
const start=r.count-p.count
let discrepancies=0
for(let i=0;i<p.count;i++){
 const j=i+start,e=-p.getX(i),n=p.getZ(i),x=-r.getX(j),z=r.getZ(j)
 if(Math.hypot(e-x,n-z,p.getY(i)-r.getY(j))>.00001){discrepancies++;continue}
 const y=p.getY(i),s=q.getZ(i)
 const delta=y-yOf(e,n)
 const road=shades.shoulder(e,n)
 assert(Number.isFinite(delta+road+s))
 if(n<584.6||n>628||e< -111||e> -43)stats.outside++
 if(Math.abs(s-3.12)<.001){
   stats.hardPoints++
   if(road>.0121)stats.hardRoad++
   stats.maxDrive=Math.max(stats.maxDrive,road)
   stats.high=Math.max(stats.high,delta)
   stats.low=Math.min(stats.low,delta)
   if(delta<-.038)stats.earth++
 }else{
   stats.maxSoft=Math.max(stats.maxSoft,delta)
   if(road>.3)stats.softRoad++
 }
}
assert.equal(stats.hardPoints%96,0)
stats.stones=stats.hardPoints/96
for(let i=0;i<p.count;){
 if(Math.abs(q.getZ(i)-3.12)>.001){i++;continue}
 let max=-1e3,heel=-1e3
 for(let u=0;u<96;u++){
  const j=i+u,delta=p.getY(j)-yOf(-p.getX(j),p.getZ(j))
  max=Math.max(max,delta)
  if(u%16===0||u%16===1||u%16>12)heel=Math.max(heel,delta)
 }
 if(heel>-.03||max<=0)stats.heel++
 i+=96
}
stats.discrepancies=discrepancies
for(const name of ['heel','outside','rootRoad','softRoad','hardRoad','maxRoot','discrepancies']){
 assert.equal(stats[name],0,name)
}
assert(stats.stones>200&&stats.high<.36&&stats.maxSoft<.68)
console.log(JSON.stringify(stats,null,1))
if(process.argv[3]){
 // External output for the image measurements, at 25 cm sampling.
 const dest=path.resolve(process.argv[3]);fs.mkdirSync(dest,{recursive:true})
 const values=new Float32Array(445*417*2)
 for(let j=0,k=0;j<445;j++)for(let i=0;i<417;i++){
  const e=-132+.25*i,n=660-.25*j
  values[k++]=bed.elevation(e,n)
  values[k++]=shades.shoulder(e,n)
 }
 fs.writeFileSync(path.join(dest,'drive.bin'),Buffer.from(values.buffer))
 fs.writeFileSync(path.join(dest,'drive-controls.json'),JSON.stringify(drivePatches))
}

