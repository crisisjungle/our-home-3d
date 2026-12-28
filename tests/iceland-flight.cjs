/* Run all itineraries, manual headings and high-speed route rejoining. The
 * clearance test samples the actual rendered terrain and mapped buildings. */
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const path=require('node:path')
const entry=`
 export {createGround} from './ground.js'
 export {riverHeight} from './falls.js'
 export {basaltShelf} from './shelf.js'
 export {settlement} from './settlement.js'
 export {origin} from './scene.js'
 export {pilot,routes} from './flight.js'
 export {Scene,PerspectiveCamera} from 'three'
`
const bundle=buildSync({stdin:{contents:entry,resolveDir:path.resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',loader:{'.webp':'empty'},write:false,bundle:true})
const js={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(js,js.exports,require)
const {createGround,riverHeight,settlement,origin,pilot,routes,Scene,PerspectiveCamera}=js.exports
const ground=createGround(),town=settlement(new Scene(),{},ground)
const shelf=js.exports.basaltShelf(new Scene(),{},ground)
let peak=0,at=[]
for(let n=1200;n<1900;n+=2)for(let e=80;e<430;e+=2){
 const h=ground.elevation(e,n)
 if(h>peak){peak=h;at=[e,n]}
}
console.log('Summit',at,peak)
assert.equal(peak,463)
assert.ok(Math.hypot(at[0]-240,at[1]-1456)<35)
// Cross-section in the 2021-08-17 ortho. The narrow bend lies between
// N34.6 and N40.8 at E158. N60 is the exposed gravel spit at this tide.
assert.ok(ground.elevation(158,38)<0)
for(const n of [44,60,78])assert.ok(ground.elevation(158,n)>0&&ground.elevation(158,n)<.65)
assert.ok(ground.elevation(100,80)>0)
assert.ok(ground.elevation(-3,-6)>ground.elevation(17,-6)+6)
assert.ok(ground.elevation(41,-2)>ground.elevation(67,12)+5)
const outside={
 heightAt(x,z){
  const e=-origin.x-x,n=origin.z+z
  return Math.max(0,ground.elevation(e,n),town.height(e,n),riverHeight(e,n),shelf(e,n))-origin.y
 }
}
const f={},control=pilot(f,outside),camera=new PerspectiveCamera(67,16/9,.022,1750)
function begin(yaw=0){
 Object.assign(f,{x:0,z:0,alt:0,yaw})
 control.reset()
}
function track(name,duration,dt,opts={}){
 const first=opts.start||0
 let clearance=1e6,eye=1e6,highest=0,topSpeed=0,worstHeightChange=0,nearest=1e6,range=0
 for(let t=first;t<duration;t+=dt){
  const previous=f.alt
  control.move(dt,0,opts.drive||0,opts.lift||0,opts.fast||false)
  const {x,z,alt,yaw}=f
  const c=Math.cos(yaw),s=Math.sin(yaw)
  assert.ok(Number.isFinite(x+z+alt+yaw))
  range=Math.max(range,Math.hypot(x,z))
  nearest=Math.min(nearest,Math.hypot(at[0]+origin.x+x,at[1]-origin.z-z))
  highest=Math.max(highest,alt+origin.y)
  topSpeed=Math.max(topSpeed,Math.abs(f.speed))
  worstHeightChange=Math.max(worstHeightChange,Math.abs(previous-alt))
  for(let dx=-4.2;dx<=4.7;dx+=1.48)for(let dz=-8.6;dz<=6.6;dz+=1.9){
    clearance=Math.min(clearance,alt-1.47-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
  }
  control.cameraPose(camera,t,dt)
  assert.ok(Math.abs(camera.rotation.z)<1e-5)
  const dx=camera.position.x-2.7,dz=camera.position.z+.5
  eye=Math.min(eye,camera.position.y+alt-outside.heightAt(x+c*dx+s*dz,z+c*dz-s*dx))
 }
 const summary={clearance,eye,highest,range,nearest,worstHeightChange,topSpeed}
 console.log(name, Object.entries(summary).map(([k,v])=>k+'='+v.toFixed(2)).join(' '))
 assert.ok(range<=4100&&highest<=1150)
 assert.ok(clearance>.1&&eye>.48,name+' collision')
 return summary
}
for(const [name,route] of Object.entries(routes)){
 begin();control.tour(name)
 const stats=track(name,route.at(-1)[0]+.3,1/30)
 assert.ok(!control.touring&&Math.hypot(f.x,f.z)<.05&&Math.abs(f.yaw%(2*Math.PI))<.01)
 if(name==='summit'){
   assert.ok(stats.nearest<12&&stats.highest>485)
   assert.ok(stats.worstHeightChange<1.1,'Abrupt avoidance climb on the waterfall route')
 }
 if(name==='pasture')assert.ok(stats.range>682&&stats.highest<105&&stats.topSpeed<43)
}
for(const degrees of [0,6,8.4,12,60,90,135,180,225,270,315]){
 begin(-degrees*Math.PI/180)
 const stats=track('manual '+degrees,107,.05,{drive:1,fast:true})
 assert.ok(stats.range>4095)
 if(degrees===225)assert.ok(stats.highest>990)
}
// A moving interception target used to let the house traverse 132 m/s and
// climb as fast as 200 m/s. Try rejoining from sea level and the high ridges.
let maxSpeed=0,maxVertical=0
for(const degrees of [0,40,80,120,160,180,205,225,265,300,331]){
 begin(degrees*Math.PI/180)
 for(let t=0;t<104;t+=.05)control.move(.05,0,1,-1,true)
 assert.ok(Math.hypot(f.x,f.z)>4095)
 control.tour()
 const intervals=[1/60,1/30,1/19,1/24,.05]
 for(let i=0,t=0;t<340&&control.touring;i++){
   const {x,z,alt}=f,dt=intervals[i%intervals.length]
   control.move(dt,0,0,0,false)
   maxSpeed=Math.max(maxSpeed,Math.hypot(f.x-x,f.z-z)/dt)
   maxVertical=Math.max(maxVertical,Math.abs(f.alt-alt)/dt)
   assert.ok(f.alt-outside.heightAt(f.x,f.z)>2.8)
   assert.ok(f.alt+origin.y<=1150&&Math.hypot(f.x,f.z)<=4100)
   t+=dt
 }
 assert.ok(!control.touring&&Math.hypot(f.x,f.z,f.alt)<.05)
}
console.log('Interception and cruise peaks (m/s)',maxSpeed.toFixed(2),maxVertical.toFixed(2))
assert.ok(maxSpeed<65&&maxVertical<26)
begin()
control.tour('pasture')
for(let i=0;i<52*30;i++)control.move(1/30,0,0,0,false)
assert.equal(control.name,'牧场低飞')
assert.ok(Math.hypot(f.x+origin.x-102,f.z+origin.z-614)<.5&&f.alt+origin.y<36)
control.move(.016,0,1,0,false)
assert.equal(control.touring,false)
begin()
control.tour('summit');control.move(.016,1,0,0,false)
assert.equal(control.touring,false)
track('ceiling',45,.05,{lift:1,fast:true})
assert.ok(f.alt+origin.y>1149)
track('descent',48,.05,{lift:-1,fast:true})
assert.ok(f.alt+origin.y<35)
console.log('Flight geometry OK')

