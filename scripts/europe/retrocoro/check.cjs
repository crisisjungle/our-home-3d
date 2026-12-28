const esbuild=require('esbuild'),path=require('node:path')
const root=path.resolve(__dirname,'../../..')
const code=esbuild.buildSync({stdin:{resolveDir:root,contents:`
import * as T from 'three'
import {strict as assert} from 'node:assert'
import {workshop} from './web/europe/inside/stone.js'
import {retroBlocks,retrocoro,transverse} from './web/europe/inside/retrocoro/index.js'
import bars from './web/europe/inside/retrocoro/register.json'
import heights from './web/europe/inside/retrocoro/profiles.bin'
const mats=Object.fromEntries(['stone','iron','retroStone'].map(name=>[name,new T.MeshBasicMaterial({name,side:T.DoubleSide})]))
const group=new T.Group(),k=workshop(mats,'retrocoro')
retrocoro(k)
k.finish(group)
group.updateMatrixWorld(true)
assert.equal(group.children.length,3)
const counts={angel:0,scene:0,symbol:0}
assert.equal(bars.pages.filter(b=>b.base).length,2)
assert.equal(bars.pages.flatMap(b=>b.scrolls).length,42)
for(const b of bars.pages){
 assert.equal(b.crest.reduce((w,f)=>w+f.w,0),b.w)
 assert(b.crest.every(f=>f.u>=2&&f.v>=2&&f.u+18<bars.w&&f.v+f.w+2<bars.h))
}
let tally=0
for(const b of bars.pages)for(const f of b.fields){
 assert.equal(f.index,tally)
 tally+=(f.nx+1)*(f.ny+1)
 assert.ok(f.u>=2&&f.v>2&&f.u+f.w<bars.w&&f.v+f.h<bars.h)
 counts[f.kind]++
}
assert.deepEqual(counts,{angel:26,scene:11,symbol:10})
assert.equal(tally,heights.byteLength)
// Interpolate along the actual polygon edges of shell.js. Interpolating
// the two radii directly overestimates the radius of the chord.
const shaft=[1,.996,.972,.929,.883,.865,.87,.891,.879,.865,.883,.929,.972,.996]
function distance(dx,dz){
 const h=Math.PI/(4*shaft.length)
 const t=((Math.atan2(dz,dx)+2*Math.PI)/h)%shaft.length
 const i=Math.floor(t),r=shaft[i],s=shaft[(i+1)%shaft.length],q=(t-i)*h
 return Math.hypot(dx,dz)-1.275*r*s*Math.sin(h)/(r*Math.sin(q)+s*Math.sin(h-q))
}
let triangles=0,minClearance=Infinity
for(const mesh of group.children){
 const g=mesh.geometry
 for(const m of Object.values(g.attributes))assert(m.array.every(Number.isFinite))
 assert(g.index.array.every(i=>i<g.attributes.position.count))
 triangles+=g.index.count/3
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(mesh.material.name==='retroStone'&&y<=4.864){
     const a=Math.abs(z)
     minClearance=Math.min(minClearance,distance(x-126.4,a-9.6),distance(x-134.4,a-9.6),distance(x-140,a-4.18769))
   }
   if(y<2.18)assert.ok(retroBlocks(x,z),'edge '+x+' '+y+' '+z)
   assert(x>=126.38&&x<140.9&&Math.abs(z)<10.06&&y>=0&&y<5.2,[x,y,z].join(' '))
 }
}
for(const [x,z] of [[140.89,0],[140.91,.14],[136.76,9.23],[138.681,-14.797]])assert(!retroBlocks(x,z))
for(const t of [15.372,7.938,0,-7.938,-15.372]){
 const world=transverse(t)
 function hit(u,h){
   const a=new T.Vector3(...world(u,h,2)),b=new T.Vector3(...world(u,h,0))
   const ray=new T.Raycaster(a,b.sub(a).normalize())
   const q=ray.intersectObjects(group.children)
   assert(q.length,'open screen at '+t+' '+u+' '+h)
   return q[0].object.material.name
 }
 assert.equal(hit(0,4.033),'retroStone')
 assert.equal(hit(0,1.64),'iron')
 assert.equal(hit(.047,1.61),'stone')
 assert.equal(hit(0,4.97),'stone')
   assert.equal(hit(0,5.015),'retroStone')
 for(const y of [.41,1.417,2.431,3.009,3.998,4.936]){
   for(let i=0;i<=50;i++)hit((i-25)*.102,y)
 }
}
// The 2018 axial stations face east, 45 degrees up. Test the closest
// walkable boundary at the feet and actual eye, as well as the two cameras.
const ray=(x,y,z,a)=>new T.Raycaster(
  new T.Vector3(x,y,z),new T.Vector3(Math.cos(a),Math.sin(a),0)
).intersectObjects(group.children)[0]
for(const z of [0,.16,.42,.79,.91,.945,.997,1.06,1.12]){
  for(const y of [.077,.126,1.63]){
    const edge=ray(143,y,z,Math.PI)
    assert.ok(edge&&edge.point.x<140.596,[z,y,edge?.point?.x])
  }
  assert.ok(!retroBlocks(140.61,z)&&retroBlocks(140.49,z))
  for(const a of [0,45,69.4,82])assert(!ray(140.61,1.63,z,a*Math.PI/180))
}
for(const eye of [[140.8961216,1.4937754,.1635646],[140.9014977,1.4234248,.1776381]]){
  for(const a of [0,21,45,70,90])assert(!ray(...eye,a*Math.PI/180))
}
assert(minClearance>0,'Pier/figure contact '+minClearance)
console.log({triangles,counts,tally,minClearance})
`},target:'node20',loader:{'.bin':'binary'},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text
new Function('require',code)(require)
