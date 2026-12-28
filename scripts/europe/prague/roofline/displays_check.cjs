// Mostecká 46/18, 45/20 and 44/22. Check entire front skins including
// the 17 pixel overscan. This catches daylight leaks even without IPR.
const fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path'),T=require('three'),{buildSync}=require('esbuild')
const dir=path.resolve(__dirname,'../../../../web/europe/prague')
const {outputFiles:[input]}=buildSync({stdin:{resolveDir:dir,contents:`
 export {displays} from './mostecka/cases.js'
 export {stops,parkingPostTop} from './mostecka/stops.js'
 export {boards} from './mostecka/boards.js'
 export {mosteckaVisitors} from './roofline/walk19.js'
 export {parkedTop} from './cupola/parking.js'
 export {decode,survey} from './survey.js'
`},platform:'node',target:'es2022',format:'cjs',bundle:true,write:false,
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',input.text)(mod,mod.exports,require)
const {mosteckaVisitors,displays,boards,parkingPostTop,parkedTop,stops,decode,survey}=mod.exports
const hidden={
 house18:[[141,852,285,926],[356,858,416,926],[620,837,664,911],[426,720,472,782]],
 house20:[[250,919,322,944],[346,871,410,948]],
 house22:[[179,994,239,1090],[576,1023,607,1092],[232,852,264,935]]
}
const result={}
for(const [name,{w,h,top,draw}] of Object.entries(displays)){
 const layers=[],edges=(p,n)=>[...new Set(p.flatMap(a=>[a[n],a[n+2]]))].sort((a,b)=>a-b)
 draw((x,y,r,t,d,patch)=>{
   const [a,b,c,e]=patch||[x,y,r,t]
   assert.ok(x<r&&y<t&&d>0&&d<.35&&x>=0&&r<=w&&y>=top)
   assert.ok(Math.min(a,c)>=0&&Math.max(a,c)<=w&&b>=0&&e<=h)
   layers.push([x,y,r,t,d,a,b,c,e])
 },h)
 const xs=edges(layers,0),ys=edges(layers,1)
 assert.ok(xs[0]===0&&xs.at(-1)===w&&ys[0]===top&&ys.at(-1)>=h+17)
 let area=0
 for(const [i,x] of xs.slice(1).entries())for(const [j,y] of ys.slice(1).entries()){
   const l=xs[i],u=ys[j]
   const zones=layers.filter(([a,b,c,e])=>a<=l&&b<=u&&c>=x&&e>=y).sort((a,b)=>b[4]-a[4])
   assert.ok(zones.length,`${name} hole at ${l} ${u}`)
   const [a,b,c,e,d,m,n,r,t]=zones[0]
   if(zones.length>1)assert.notEqual(d,zones[1][4],`${name} coincident ${l} ${u}`)
   const U=s=>m+(r-m)*(s-a)/(c-a)
   const V=s=>n+(t-n)*(s-b)/(e-b)
   for(const [p,q,z,k] of hidden[name]){
     assert.ok(Math.max(U(l),U(x))<=p||Math.min(U(l),U(x))>=z||V(y)<=q||V(u)>=k,
       `${name} masked photo near ${l} ${u}`)
   }
   area+=(x-l)*(y-u)
 }
 result[name]={area,panels:layers.length}
}
const {meshes,header}=decode(fs.readFileSync(path.join(dir,'data/city.bin')))
const city=survey(meshes,header,[],{pavingMask:false})
const people=mosteckaVisitors(),marks=[[1070.5,2694.5,26.2],[825,2105.5,15],[1133,2060,14.8],[928,1903.5,12]]
const view=require('./angles.json').find(a=>a.key==='roof19')
const [W,H]=view.frame
const camera=new T.PerspectiveCamera(view.fov,W/H,.1,2000)
camera.position.set(...view.eye)
camera.up.set(...view.up)
camera.lookAt(...view.target)
camera.setViewOffset(W,H,W*view.hShift/2,H*view.shift/2,W,H)
camera.updateMatrixWorld()
function frame(x,y,z){
 const p=new T.Vector3(x,y,z).project(camera)
 return [(1+p.x)*W,(1-p.y)*H]
}
let gap=Infinity,worst=0,width=0
const mat=new T.MeshBasicMaterial(),group=new T.Group()
const signs=boards(group,{joinery:mat,house18:mat,house22:mat})
assert.equal(signs.length,3)
for(const [i,[x,z,h,y,arrow]] of stops.entries()){
 const [u,v,w]=marks[i]
 const [a,b]=frame(x+.085*.957,h+y,z+.085*.291)
 const [r]=frame(x+.085*.957+.291*.246,h+y,z+.085*.291-.957*.246)
 worst=Math.max(worst,Math.hypot(u-a,v-b))
 width=Math.max(width,Math.abs(2*(r-a)-w))
 assert.ok(Math.abs(city.walk(x,z)-h)<.001)
 assert.ok(parkedTop(x,z,'roof19',.26)<0)
 assert.equal(parkingPostTop(x,z,'roof19',.18),h+y+arrow)
 for(const k of ['roof16','roof29',null])assert.equal(parkingPostTop(x,z,k,.18),-Infinity)
 for(const row of people){
   const distance=q=>Math.hypot(x-q.x,z-q.z)
   if(row.stopped)gap=Math.min(gap,distance(row))
   else for(let t=0;t<row.line.total;t+=.083)gap=Math.min(gap,distance(row.line.sample(t)))
 }
}
console.log({result,gap,worst,width})
assert.ok(gap>.65&&worst<3.1&&width<1.5)
