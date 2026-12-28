import assert from 'node:assert/strict'
import * as T from 'three'
import {film,frames,fps,elapsed,state,touchdown,unmoor,berth,sill,landAt} from '../scripts/skylands/route.js'
import {cruise,entries,g,level,returnToSea,ride,shoes,waterY} from '../scripts/skylands/skids.js'
import {fallTime} from '../scripts/skylands/waterfall.js'
import {seaLevel} from '../web/skylands/rock-surface.js'
import {spillways} from '../web/skylands/rock-mesas.js'
import {createCliffs} from '../web/skylands/cliffs.js'
import {cottage} from '../web/airship/cottage.js'
import {count,packing,bouquet} from '../scripts/skylands/crown.js'
import {meadow} from '../scripts/skylands/headland.js'

const near=(a,b,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b)
assert.equal(fps,30)
assert.equal(frames,2700)
assert.equal(film.length,21)
assert.equal(film.find(t=>t.canyon).first,40*fps)
assert.equal(film.at(-1).first+film.at(-1).frames,frames)
assert.deepEqual(film.filter(s=>s.slow).map(s=>s.first),[28*fps,67*fps])
assert.ok(film.every(s=>!s.caption&&!s.ink))
assert.deepEqual(film.filter(s=>s.home).map(s=>s.first/fps),[16.5,48.5])
assert.equal(film.filter(s=>s.landing).length,2)
const bulbs=packing()
assert.equal(bulbs.length,5680)
assert.equal(count,bulbs.length)
const diameter=Math.max(...bulbs.map(v=>v.x+v.size))-Math.min(...bulbs.map(v=>v.x-v.size))
const apex=Math.max(...bulbs.map(v=>v.y+v.size*1.12))
const tether=bulbs.filter(v=>v.string)
assert.ok(bulbs.every(v=>Number.isFinite(v.outer.x)&&v.size>.9&&v.size<1.41))
assert.ok(apex>79&&apex<82&&tether.length>=360)
const rig=buoy()
function buoy(){
  const rig=bouquet({sun:{value:new T.Vector3(0,1,0)},lightMix:{value:new T.Vector3(1,0,0)}})
  const fan=rig.group.children.filter(o=>o.isLineSegments)
  assert.equal(fan.length,1)
  const attr=fan[0].geometry.attributes
  assert.equal(attr.position.count,2*tether.length)
  for(let j=0;j<attr.position.count;j+=2){
    near(attr.props.getZ(j),0);near(attr.props.getZ(j+1),1)
    for(const key of ['getX','getY','getZ'])near(attr.position[key](j),attr.position[key](j+1))
  }
  assert.equal(rig.group.children.filter(o=>o.isMesh).reduce((n,o)=>n+o.geometry.instanceCount,0),count)
  return rig
}
rig.dispose()
near(spillways[0].y-.5*g*fallTime**2,seaLevel-4)

for(const [i,[x,z,t,impulse]] of entries.entries()){
  const [a,b]=shoes[i]
  near(a,x)
  near(cruise*t+b,z)
  assert.ok(impulse>0&&ride(t)[i+3]>0)
  near(ride(t-1/240)[i+3],0)
}
assert.equal(new Set(entries.map(e=>e[2])).size,4)
for(const k of [.62,1.08,2.83]){
  const [x,z,t,v]=returnToSea(0,waterY+.15,0,5,3.8,6,0,k)
  assert.ok(t>0&&t<1.95&&v>0)
  const tau=(1-Math.exp(-k*t))/k
  near(x,5*tau);near(z,6*tau)
  near(.15+3.8*tau-g*(t-tau)/k,level(x,z,t),.001)
}
assert.equal(returnToSea(0,waterY+50,0,5,3.8,6,0,1),undefined)

// Use the model's actual lower vertices, including the steps, and the
// conservative collision map shared by the cliffs, trees and wind station.
const terrain=createCliffs(new T.Scene(),{
  seconds:{value:0},craft:new T.Vector3(),lightMix:new T.Vector3(1,0,0),
  sunDir:new T.Vector3(.65,.65,-.45).normalize()
})
const geom=cottage(),P=geom.attributes.position,footprint=new Map()
for(let i=0;i<P.count;i++){
  const v=new T.Vector3().fromBufferAttribute(P,i)
  if(v.y>.25)continue
  const key=[Math.round(v.x*6),Math.round(v.z*6)].join()
  if(!footprint.has(key)||footprint.get(key).y>v.y)footprint.set(key,v)
}
geom.computeBoundingBox()
const width=geom.boundingBox.max.x-geom.boundingBox.min.x
assert.ok(diameter/width>4.95&&diameter/width<5.85)
assert.ok(sill+geom.boundingBox.min.y>.066)
const ground=state(film.at(-1),.5)
for(const [x,z,depth,sole] of ground.f.berth.site.pads){
  near(sill,depth)
  for(const [dx,h,dz] of sole){
    const [r,y]=meadow(dx,dz)
    assert.ok(r<.97)
    near(y,berth[1]);near(h+sill,-.028)
  }
}
near(meadow(-1.484,-ground.f.berth.site.end)[1],berth[1])
assert.ok(touchdown<unmoor)
assert.equal(landAt(touchdown)[1],ground.f.alt)
assert.ok(landAt(touchdown+.12)[1]<ground.f.alt)
assert.deepEqual(landAt(touchdown+1.1),ground.pos)
const up=new T.Vector3(0,1,0),point=new T.Vector3()
const wet=[],orbit=[]
let clearance=Infinity,camera=Infinity,crown=Infinity,frame=0,previous
for(const shot of film){
  assert.equal(shot.first,frame)
  assert.ok(shot.spp>=40)
  assert.equal(shot.frames,shot.duration*fps)
  const initial=state(shot,0)
  if((previous?.water&&shot.water)||['00_lantern','01_strings','02_dawn','15_wall','16_time','17_over','19_settle'].includes(previous?.id)){
    near(initial.time,previous.time)
    initial.pos.forEach((x,j)=>near(x,previous.pos[j]))
  }
  let before=initial,angle=0
  for(let i=0;i<shot.frames;i++){
    const s=state(shot,(i+.5)/shot.frames),end=state(shot,(i+1)/shot.frames)
    assert.ok(s.time>before.time&&end.time>s.time)
    // Motion must read on screen through both slow passes. Test the
    // travelled distance as well as the camera-independent animation clock.
    if(shot.slow){
      assert.ok((end.time-before.time)*fps>=.37)
      assert.ok(end.pos[2]-before.pos[2]>.16)
      if(!shot.water)assert.ok(end.pos[1]>before.pos[1])
    }
    assert.ok([s.fov,s.focus,s.bank,...s.eye,...s.vel,...s.pos].every(Number.isFinite))
    const m=s.f.motion
    assert.equal(m.time,s.time)
    assert.ok(!m.frozen&&m.raise>=0&&m.raise<=1)
    if(shot.home)assert.ok(s.roomPose.length===8&&s.roomPose.every(Number.isFinite))
    if(shot.landing){
      assert.ok(s.f.berth.gear>=0&&s.f.berth.gear<=1)
      if(s.time>=touchdown)near(s.f.berth.gear,1)
      if(s.time>touchdown+1.03){
        assert.deepEqual(s.pos,ground.pos)
        near(m.roll,0);near(m.pitch,0)
      }
      near(m.release,Math.max(0,s.time-unmoor))
    }else near(m.release,0)
    assert.ok(s.focus>0&&s.fade>=0&&s.fade<=1)
    const orbitAngle=a=>Math.atan2(a.eye[0],-a.eye[2])
    const delta=orbitAngle(end)-orbitAngle(before)
    const arc=Math.atan2(Math.sin(delta),Math.cos(delta))*180/Math.PI
    assert.ok(Math.abs(arc)<1.5,shot.id+' camera jumped at '+i)
    angle+=arc
    if(shot.water&&s.f.motion.wet>0)wet.push(frame)
    if(shot.canyon){
      const craft=new T.Vector3(...s.pos)
      const yaw=new T.Quaternion().setFromAxisAngle(up,s.f.yaw)
      const rig=new T.Quaternion().setFromEuler(new T.Euler(s.f.motion.pitch,0,s.f.motion.roll))
      point.set(...s.eye).applyQuaternion(yaw).add(craft)
      camera=Math.min(camera,point.y-terrain.heightAt(point.x,point.z))
      // Measure the outside layer in the local light frame with an
      // extra metre for the live gust and approach to each knot.
      if(!s.landing){
        const chimney=new T.Vector3(0,8.88,0).applyQuaternion(rig)
        const dx=.55*m.windX-.23*m.ax,dz=-.081*s.f.speed+.22*m.windZ
        for(const v of bulbs){
          if(v.shell<.067)continue
          point.set(v.x+dx*v.y/79,v.y-v.size*1.32,v.z+dz*v.y/79)
          point.add(chimney).applyQuaternion(yaw).add(craft)
          crown=Math.min(crown,point.y-terrain.heightAt(point.x,point.z)-1)
        }
      }
      rig.premultiply(yaw)
      for(const v of footprint.values()){
        point.copy(v).applyQuaternion(rig).add(craft)
        clearance=Math.min(clearance,point.y-terrain.heightAt(point.x,point.z))
      }
    }
    before=end;frame++
  }
  previous=before
  if(shot.slow){
    orbit.push(Math.round(angle))
    near(elapsed(shot,1),shot.water?2.32:3.3)
    assert.ok(Math.abs(previous.off-initial.off)>.2)
  }
}
assert.equal(frame,frames)
assert.deepEqual(orbit,[97,-166])
assert.equal(wet[0],840)
assert.equal(wet.at(-1),1107)
assert.ok(clearance>.5&&camera>7&&crown>8,JSON.stringify({clearance,camera,crown}))
geom.dispose();terrain.dispose()
console.log('帧数、受力区间、两个环绕角度、屋底和镜头净空',frame,[wet[0],wet.at(-1)],orbit,clearance,camera)
console.log('气球与直线数量、宽度比、气球距岩台的保守垂直净空',count,tether.length,diameter/width,crown)
