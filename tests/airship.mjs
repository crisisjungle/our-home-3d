// All lengths in metres. Tests use the same slot, tie and motion functions
// as the renderer, including inflation and re-adding a just released bundle.
import assert from 'node:assert/strict'
import {Vector3,Quaternion,Scene,PerspectiveCamera} from 'three'
import {aerostat,strand,ties,pitch,radius,tie,perBundle,canopyCapacity} from '../web/airship/lift.js'
import {bouquet} from '../web/airship/bouquet.js'
import {cottage,anchor} from '../web/airship/cottage.js'
import {guide} from '../web/airship/guide.js'
import {sail,trim,ground,orbit} from '../web/airship/pilot.js'
import {createCliffs} from '../web/skylands/cliffs.js'

function clearance(from,to,b){
  const A=1.04*b.size,B=1.44*b.size
  const x=(from[0]-b.x)/A,y=(from[1]-b.y-.075*b.size)/B,z=(from[2]-b.z)/A
  const dx=(to[0]-from[0])/A,dy=(to[1]-from[1])/B,dz=(to[2]-from[2])/A
  const u=Math.max(0,Math.min(1,-(x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz)))
  return (Math.hypot(x+dx*u,y+dy*u,z+dz*u)-1)*A
}
const rig=aerostat()
rig.setLift(30,true);rig.tick(0)
const slots=rig.slots,cols=rig.columns
assert.equal(slots.length,canopyCapacity)
assert.equal(rig.total,30*perBundle)
// At takeoff the crown should be round, the shoulder above the middle,
// and the bottom taper to a short fan rather than a flat shelf.
assert.ok(18*perBundle>=1200&&18*perBundle<=2000)
for(let bundles=6;bundles<=30;bundles++){
  const load=slots.slice(0,bundles*perBundle)
  const bottomY=Math.min(...load.map(s=>s.y-tie*s.size))
  const topY=Math.max(...load.map(s=>s.y+1.12*s.size))
  const height=topY-bottomY
  assert.ok(bottomY>2&&bottomY<3.25)
  const bands=Array.from({length:10},()=>[])
  for(const s of load)bands[Math.floor((topY-s.y)/height*10)].push(s)
  assert.ok(bands.every(band=>band.length))
  for(let view=0;view<8;view++){
    const angle=view*Math.PI/8
    const x=s=>s.x*Math.cos(angle)+s.z*Math.sin(angle)
    const widths=bands.map(band=>Math.max(...band.map(s=>x(s)+s.size))-Math.min(...band.map(s=>x(s)-s.size)))
    const width=Math.max(...widths)
    if(bundles===18)assert.ok(width>14&&width<17)
    assert.ok(height/width>1.23&&height/width<1.42)
    assert.ok(Math.max(widths[3],widths[4])>.94*width&&widths[2]-widths[7]>.1*width)
    assert.ok(widths[9]<.47*width&&widths[8]<.71*width&&widths[7]<.87*width)
  }
}
let lateral=Infinity,vertical=Infinity,margin=Infinity
for(const c of cols){
  for(const d of cols){
    if(c===d)continue
    lateral=Math.min(lateral,Math.hypot(c.x-d.x,c.z-d.z)-2*radius)
  }
  for(const s of c.levels){
    if(s.below){
      assert.ok(s.index>s.below.index)
      vertical=Math.min(vertical,s.y-s.below.y-s.size*tie-1.12*s.below.size)
    }
  }
  // Each balloon, including the tie, is contained in the tested ellipsoid.
  // Test the nearest point of every actual segment in normalised space.
  const s=c.levels[0]
  for(let k=0;k<7;k++){
    const from=strand(s,k/7),to=strand(s,(k+1)/7)
    for(const b of slots){
      if(c===b.column||to[1]<b.y-b.size*1.9)continue
      margin=Math.min(margin,clearance(from,to,b))
    }
  }
}
console.log('最小保守间距 (mm)',{水平:lateral*1000,垂直:vertical*1000,球索:margin*1000})
assert.ok(lateral>.02&&vertical>.09&&margin>.001)
assert.ok(pitch>radius*(1.12+tie))
// Read actual vertex buffers through reversing turns. Check every junction
// in the fan and both ends of the short ties against the moving envelopes.
const weather={overIceland:{value:true},sun:{value:new Vector3(0,1,0)}}
const canopy=bouquet(weather),flight={balloons:21,speed:67,turn:1,external:true}
const [cords,latex]=canopy.group.children.map(mesh=>mesh.geometry)
const pos=cords.attributes.position,centres=latex.attributes.offset
const point=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)]
let moving=Infinity
for(let frame=0;frame<360;frame++){
  flight.turn=frame<120?1:frame<240?-1:0
  canopy.tick(1/30,flight)
  if(frame===119||frame===239){
    assert.ok(canopy.group.quaternion.y*flight.turn<-.03)
    assert.ok(Math.abs(pos.getZ(4)-strand(canopy.physics.columns[0].levels[0],2/7)[2])>.08)
  }
  if(frame%10)continue
  const balls=canopy.physics.slots.slice(0,latex.instanceCount).map((s,i)=>({...s,y:centres.getY(i)}))
  let i=0
  for(const c of canopy.physics.columns){
    if(!c.levels[0].scale)continue
    assert.equal(pos.getY(i),0)
    for(let j=0;j<7;j++,i+=2){
      const a=point(i),b=point(i+1)
      if(j)assert.deepEqual(a,point(i-1))
      for(const s of balls)if(s.column!==c&&b[1]>=s.y-s.size*1.9)
        moving=Math.min(moving,clearance(a,b,s))
    }
    for(const s of c.levels){
      if(!s.scale)break
      if(s.below){
        assert.equal(pos.getX(i),centres.getX(s.below.index))
        assert.equal(pos.getZ(i),centres.getZ(s.below.index))
        assert.ok(Math.abs(pos.getY(i)-centres.getY(s.below.index)-1.12*s.below.size)<4e-6)
        i+=2
      }
      assert.equal(pos.getX(i-1),centres.getX(s.index))
      assert.equal(pos.getZ(i-1),centres.getZ(s.index))
      assert.ok(Math.abs(pos.getY(i-1)-centres.getY(s.index)+tie*s.size)<4e-6)
    }
  }
  assert.equal(i,cords.drawRange.count)
}
assert.ok(moving>.001)
// The tilted knots at the bottom of the fan move towards the reel. Test
// the swept lines against moving centres, including the slack at departure.
const airborne=bouquet(weather)
for(const balloons of [6,18,30]){
  airborne.reset()
  const f={...flight,balloons,x:4,z:-8,alt:75,yaw:0,v:0,
    motion:{pitch:.12,roll:-.19,heave:0,windX:3.2,windZ:3.7,gust:.58,showCanopy:true}}
  const lines=airborne.group.children[0].geometry.attributes.position
  const tip=j=>[lines.getX(j),lines.getY(j),lines.getZ(j)]
  const {slots,columns}=airborne.physics
  for(let frame=0;frame<=180;frame++){
    f.turn=frame<64?1:frame<129?-1:0
    f.motion.slack=frame<30||frame>=130?1:0
    airborne.tick(1/30,f)
    if(frame%10)continue
    const balls=slots.filter(s=>s.scale>0).map(s=>({x:s.px,y:s.py,z:s.pz,size:s.size,column:s.column}))
    let index=0
    for(const c of columns){
      if(!c.levels[0].scale)continue
      for(let j=0;j<7;j++,index+=2){
        const a=tip(index),b=tip(index+1)
        for(const s of balls)if(s.column!==c&&b[1]>=s.y-s.size*1.9)
          moving=Math.min(moving,clearance(a,b,s))
      }
      for(const s of c.levels)if(s.below&&s.scale)index+=2
    }
  }
}
airborne.dispose()
assert.ok(moving>.001,'承力索与邻球的间隙不足 '+moving)
console.log('冰岛转弯、绳结与短绳检查通过，球索最小保守间距 (mm)',moving*1000)
const version=pos.version
canopy.tick(.05,{...flight,external:false})
assert.equal(pos.version,version)
weather.overIceland.value=false
canopy.tick(.05,flight)
for(let i=0;i<latex.instanceCount;i++)assert.equal(centres.getY(i),Math.fround(slots[i].y))
canopy.dispose()
const geo=cottage()
geo.computeBoundingBox()
assert.ok(geo.boundingBox.max.y<=anchor[1]+1e-5)
const lean=new Quaternion(),axis=new Vector3(0,1,0)
for(const roll of [-.15,0,.15])for(const pitch of [-.25,0,.25]){
  lean.setFromUnitVectors(axis,new Vector3(roll,1,pitch).normalize())
  for(const c of cols){
    const s=c.levels[0],bottom=new Vector3(s.x,s.y,s.z).applyQuaternion(lean).y-s.size*1.36
    assert.ok(bottom>2.1,'收口气球在倾斜时须避开烟囱')
    for(let k=1;k<=7;k++){
      assert.ok(new Vector3(...strand(s,k/7)).applyQuaternion(lean).y>.1)
    }
  }
}
geo.dispose()
let active=30,peak=0,checks=0,closest=Infinity
for(let frame=0;frame<1750;frame++){
  const dt=[1/30,1/120,1/60,.065,1/144][frame%5]
  if(frame%3===0){
    active=[6,30,6,30,30,28,26,22,16,28,8,20,10,12,26,30,16,30][Math.floor(frame/3)%18]
    rig.setLift(active)
  }
  rig.tick(dt)
  assert.equal(rig.total,active*perBundle)
  peak=Math.max(peak,rig.loose.length+rig.total)
  for(const c of cols){
    const spans=[]
    let empty=false
    for(const s of c.levels){
      if(s.scale<=.001){empty=true;continue}
      assert.ok(!empty,'空中出现不受下层承托的球')
      spans.push([s.y-tie*s.size*s.scale,s.y+1.12*s.size*s.scale])
    }
    for(const a of c.released)spans.push([a.y-tie*a.s.size*a.scale,a.y+1.12*a.s.size*a.scale])
    for(let j=1;j<spans.length;j++)closest=Math.min(closest,spans[j][0]-spans[j-1][1])
    ties(c,(lo,hi)=>{
      for(const [bottom,top] of spans){
        assert.ok(hi<=bottom+1e-6||lo>=top-1e-6,'短绳穿过球体')
      }
      checks++
    })
  }
}
assert.ok(closest>.09)
assert.ok(peak<cols.length*38)
rig.setLift(18)
for(let j=0;j<260;j++)rig.tick(1/60)
assert.equal(rig.loose.length,0)
assert.equal(rig.slots.filter(s=>s.scale===1).length,18*perBundle)
console.log('连续剪绳与回充通过',{最大球数上界:peak,检查过的短绳:checks,球间最小毫米:closest*1000})
const craft=()=>({x:0,z:0,alt:0,speed:0,yaw:0,turn:0,v:0,balloons:18})
for(const id of ['sea','cliffs']){
  const f=craft(),floor=()=>id==='sea'?-405:-245
  for(const n of [18,20,22,16,6,30]){
    const delta=Math.sign(trim(id,n)-f.alt)
    f.balloons=n
    sail(f,id,floor,.05,0,0,false)
    assert.equal(Math.sign(f.v),delta)
    for(let frame=0;frame<2300;frame++)sail(f,id,floor,1/60,0,0,false)
    assert.ok(Math.abs(f.alt-trim(id,n))<.08)
  }
  for(let frame=0;frame<2400;frame++)sail(f,id,floor,.04,0,1,true)
  assert.ok(f.z<=2200&&f.z>=2198)
  for(let frame=0;frame<80;frame++)sail(f,id,floor,.04,0,-1,true)
  assert.ok(f.z<2100)
}
// A single cut during acceleration must actually cause descent, even if the
// steady 18-bundle altitude would have been higher than the position reached.
for(const id of ['sea','cliffs']){
  const f=craft(),floor=()=>-245
  const step=()=>sail(f,id,floor,1/60,0,0,false)
  step();f.balloons=20
  for(let j=0;j<12;j++)step()
  assert.ok(f.v>0&&f.alt<12)
  f.balloons=18
  for(let j=0;j<27;j++)step()
  assert.ok(f.v<0)
  f.balloons=20
  for(let j=0;j<27;j++)step()
  assert.ok(f.v>0)
}
const f=craft()
const wall=(x,z)=>z>62&&z<67?196:-245
for(let j=0;j<90;j++)sail(f,'cliffs',wall,.065,0,1,true)
assert.ok(f.z<44.01&&f.z>42.3&&f.speed===0&&f.alt<15)
f.balloons=28
for(let j=0;j<260;j++)sail(f,'cliffs',wall,.065,0,1,true)
assert.ok(f.z>105&&f.alt>196)
const scene=new Scene()
const cliffs=createCliffs(scene,{seconds:{value:0},lightMix:new Vector3(1,0,0),sunDir:new Vector3(.65,.65,-.45).normalize(),craft:new Vector3()})
const route=[[0,0],[-144,485],[-157,559],[-222,716],[-222,790],[-163,987],[-130,1130],[-76,1230],[26,1340]]
let max=-Infinity
for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[X,Z]=route[i]
  for(let j=0;j<=500;j++)max=Math.max(max,ground(cliffs.heightAt,x+(X-x)*j/500,z+(Z-z)*j/500))
}
assert.ok(max<-95)
console.log('升降、边界、岩壁阻挡、加球越障与峡谷通道通过，航线最高障碍物',max)

for(const id of ['sea','cliffs'])for(const fps of [16,30,60]){
  const f=craft(),route=guide(f)
  const obstacles=id==='sea'?()=>-405:cliffs.heightAt
  route.begin(id)
  let ticks=0,stops=0
  while(route.active&&ticks<fps*300){
    const input=route.drive()
    const report=sail(f,id,obstacles,1/fps,input.steer,input.drive,false)
    if(report&&f.speed===0)stops++
    ticks++
  }
  assert.ok(!route.active&&stops===0,'领航中断 '+JSON.stringify({id,fps,f,stops}))
  console.log(id,fps+' fps','自然领航通过，共 '+(ticks/fps).toFixed(1)+' 秒')
}
// Check around the full flight, including the inside of bends, and a fan
// of approaches that stop at the walls. Verify actual eye and line of sight.
const camera=new PerspectiveCamera(44,1.7,.28,1200),centre=new Vector3(2.7,0,-.5)
const voyager=craft(),nav=guide(voyager),sight=new Vector3()
let samples=0
function inspect(t){
  for(let i=0;i<36;i++){
    Object.assign(voyager,{orbit:i*Math.PI/18,zoom:1.085,tilt:-.072})
    orbit(camera,voyager,cliffs.heightAt,'cliffs',t)
    const eye=camera.position.clone().sub(centre).applyAxisAngle(axis,voyager.yaw)
    camera.getWorldDirection(sight)
    const targetY=eye.y+Math.hypot(eye.x,eye.z)*sight.y/Math.max(1e-6,Math.hypot(sight.x,sight.z))
    for(let j=1;j<=20;j++){
      const k=j/20,h=voyager.alt+targetY*(1-k)+eye.y*k
      assert.ok(h>cliffs.heightAt(voyager.x+eye.x*k,voyager.z+eye.z*k),'转动镜头时岩壁遮挡')
    }
    samples++
  }
}
nav.begin('cliffs')
for(let i=0;i<480;i++){
  for(let j=0;j<3&&nav.active;j++){
    const {steer,drive}=nav.drive()
    sail(voyager,'cliffs',cliffs.heightAt,1/30,steer,drive,false)
  }
  inspect(i/10)
}
for(let i=0;i<301;i++){
  if(i%7===0)Object.assign(voyager,craft(),{yaw:i*.381,alt:14})
  voyager.speed=77
  for(let j=0;j<25;j++)sail(voyager,'cliffs',cliffs.heightAt,1/30,0,1,true)
  inspect(48+i/30)
}
console.log('峡谷相机与视线检查通过',samples)
cliffs.dispose()
assert.equal(scene.children.length,0)
