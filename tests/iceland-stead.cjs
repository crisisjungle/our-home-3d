/* The seaward Kirkjufell farm is a low L in the meadow. Check both
 * actual roofs and the full flight surface, and reject a phantom light.
 * Run node tests/iceland-stead.cjs from the project root.
 */
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {settlement} from './settlement.js'
  export {pilot} from './flight.js'
  export {origin} from './scene.js'
  export {default as atlas} from './map.json'
  export {Scene} from 'three'
`},format:'cjs',target:'node20',platform:'node',loader:{'.webp':'empty'},bundle:true,write:false})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,settlement,atlas,origin,pilot,Scene}=mod.exports
const scene=new Scene(),ground=createGround(),town=settlement(scene,{},ground)
const [,e,n,,,angle]=atlas.houses.find(h=>h[0]===792217631)
const c=Math.cos(angle),s=Math.sin(angle),base=ground.elevation(e,n)
const vertex=(x,z)=>[e-c*x-s*z,n-s*x+c*z]
const light=scene.getObjectByName('岸边灯火').geometry.attributes.position
for(let i=0;i<light.count;i++)assert(Math.hypot(light.getX(i)+e,light.getZ(i)-n)>20,'Unverified farm lamp')
const model=scene.getObjectByName('54 号公路 · 步桥与山脚农庄').geometry
const {position:p,pattern:mat}=model.attributes
const touches=[],ridges=[[],[]]
let check=0,high=-1,low=Infinity,covered=0,roots=0
for(let k=0;k<p.count;k++){
  const dx=p.getX(k)+e,dz=p.getZ(k)-n,y=p.getY(k)
  if(Math.hypot(dx,dz)>10.6)continue
  const x=c*dx-s*dz,z=s*dx+c*dz,t=mat.getZ(k)
  assert(Number.isFinite(x+y+z+t))
  assert(t===0||t===4||t<=-632&&t>=-636,'Lit or residential pane in old shed')
  check++
  const h=ground.elevation(e-dx,n+dz)
  if(y<h-.1)touches.push([x,z])
  if(t===4&&mat.getY(k)===0){
    assert(y-h<-.015&&y-h>-.047,'Exposed grass underside')
    roots++
  }
  const gap=town.height(e-dx,n+dz)-y
  assert(gap>.11,'Building exceeds obstacle envelope')
  if(y>h+.18)covered++
  high=Math.max(high,y);low=Math.min(low,gap)
  if(Math.abs(t+636)>.0001)continue
  if(Math.abs(x+3.095)<.005&&y>base+3.688)ridges[0].push(z)
  if(Math.abs(z-2.65)<.005&&y>base+2.19)ridges[1].push(x)
}
const range=a=>Math.max(...a)-Math.min(...a)
assert(roots>190)
assert(check>700&&covered>600&&high>11.18&&high<11.7)
assert(range(ridges[0])>10.5&&range(ridges[1])>6.77,'Missing transverse ridge')
const corners=[[-5.72,-5.32],[-.47,-5.32],[-.47,.19],[6.165,.19],[6.165,5.11],[-5.72,5.11]]
let gap=0
for(let j=0;j<6;j++){
  const a=corners[j],b=corners[(j+1)%6]
  for(let i=0;i<=70;i++){
    const u=i/70,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u
    gap=Math.max(gap,Math.min(...touches.map(([X,Z])=>Math.hypot(X-x,Z-z))))
  }
}
assert(gap<.246,'Floating or missing plinth')
const outside={heightAt(x,z){
  const u=-origin.x-x,v=origin.z+z
  return Math.max(0,ground.elevation(u,v),town.height(u,v))-origin.y
}}
let clearance=Infinity,passes=0
for(const fast of [false,true])for(const theta of [0,.7854,1.5708,2.3562,3.1416,3.927,4.7124,5.4978]){
  const cos=Math.cos(theta),sin=Math.sin(theta)
  const f={x:-origin.x-e-78*sin,z:n-origin.z-78*cos,yaw:theta,alt:1}
  const helm=pilot(f,outside);helm.reset();helm.changeAltitude(-100)
  let crossed=false
  for(let i=0;i<220;i++){
    helm.move(1/30,0,1,-1,fast)
    const east=-origin.x-f.x,north=origin.z+f.z
    const d=Math.hypot(e-east,n-north)
    if(d>25&&crossed)break
    if(d>24)continue
    if(d<1.2)crossed=true
    for(let dx=-4.2;dx<=4.71;dx+=1.48)for(let dz=-8.6;dz<=6.61;dz+=1.9){
      const h=outside.heightAt(f.x+cos*dx+sin*dz,f.z+cos*dz-sin*dx)
      clearance=Math.min(clearance,f.alt-1.47-h)
    }
  }
  assert(crossed)
  passes++
}
assert(clearance>.06,'Loaded hull failed low flight')
console.log({vertices:check,roots,buried:touches.length,edgeSampleGap:gap,obstacleMargin:low,
  ridgeLengths:ridges.map(range),high,passes,clearance})
