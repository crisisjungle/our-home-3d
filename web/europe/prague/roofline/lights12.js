// Rear hip of 49/12. Two low terminals and one narrow pipe pierce the
// east face. V0 shows the louvres under the separate single-pitch hood,
// a light-grey inset to its left and two black uprights.
import {mix} from '../vitus/mesh.js'
import {slate,tarnish,porcelain,trim,mv,zinc} from './apron.js'
import {shade} from './slopes.js'
const black=shade(0x222021),dark=shade(0x392a25),gutter=shade(0x69544b)
const silver=shade(0xc5c1ae),rim=shade(0x8a8279)
export function lights12(b,{hip}){
  const at=hip.axis,base=(x,d)=>hip.h(...at.plan(x,d))
  const wall=(x,d,h=0)=>at(x,base(x,d)+h,d)
  function flashed(a,c,d,e,mat,delta=.016){
    const pos=(s,t)=>wall(mix(a,c,s),mix(d,e,t),delta)
    b.grid('trim',3,4,pos,null,mat)
    return pos
  }
  flashed(.389,.76,1.305,1.704,tarnish)
  // Light-coloured panel next to the vertical firewall. Narrow battens
  // and a lead skirt, visible between the clay hood and the round pipes.
  flashed(.691,1.678,.085,1.634,slate)
  const white=flashed(.71,1.65,.102,1.422,silver,.062)
  for(const u of [0,.5,1])b.line('trim',white(u,0),white(u,1),.018,6,u===.5?rim:zinc)
  for(const r of [0,.554,1])b.line('trim',white(0,r),white(1,r),.019,6,rim)
  // Front lip and shoulder measured on both tower images. A single fall
  // here, not a duplicate of the three pitched windows on 48/14.
  const cover=(s,t)=>at(mix(1.737,2.624,s),mix(25.428,24.787,t),mix(-.021,1.241,t))
  b.grid('fore',3,6,cover,(s,t)=>porcelain(1836+15*s-71*t,2086+7*s+32*t),1.15)
  const front=(s,t)=>{
    const p=cover(.104+.78*s,.898),baseLevel=hip.h(p[0],p[2])
    return [p[0],mix(baseLevel-.014,p[1]-.034,t),p[2]]
  }
  for(const s of [0,1]){
    const k=.104+.78*s
    b.grid('trim',6,1,(r,t)=>{
      const q=cover(k,r*.898)
      return t?q:[q[0],hip.h(q[0],q[2])-.022,q[2]]
    },null,dark)
    b.line('trim',cover(s,0),cover(s,1),.026,5,trim)
    b.line('trim',mv(cover(s,0),-.04),mv(cover(s,1),-.04),.018,5,gutter)
  }
  b.grid('fore',1,3,front,(s,t)=>porcelain(1771+s*12,2163+6*s-24*t),1.124)
  b.face('trim',cover(0,1),cover(1,1),mv(cover(1,1),-.058),mv(cover(0,1),-.058),gutter)
  for(const s of [0,1])b.line('trim',front(s,0),front(s,1),.023,6,dark)
  for(let j=0;j<6;j++){
    const t=.15+j*.131
    b.line('trim',front(.048,t),front(.952,t),.016,5,silver)
  }
  b.line('trim',front(0,.032),front(1,.032),.029,6,zinc)
  flashed(1.764,2.562,1.067,1.454,slate,.041)
  flashed(5.593,5.991,-.462,.203,tarnish,.041)
  flashed(4.352,4.85,-1.241,-.477,tarnish,.021)
  const outlets=[
    [.47,1.506,.049,.281],[1.424,.469,.087,1.184],
    [4.743,-.582,.058,.832],[5.761,.044,.043,.269],[5.743,-.283,.045,.271]]
  for(const [x,d,r,h] of outlets){
    const [a,y,z]=wall(x,d)
    b.lathe('trim',a,y,z,[[-.15,r*1.41],[.103,r*1.3],[.124,r],[h,r],[h+.015,.009]],9,black)
    b.lathe('trim',a,y+h,z,[[0,.009],[.018,r*1.44],[.034,r*1.7],[.063,r*.63],[.065,.011]],9,slate)
    b.lathe('trim',a,y+h-.044,z,[[0,r*1.04],[.02,1.04*r]],9,tarnish)
  }
  const aerial=wall(2.69,.045)
  b.line('trim',aerial,mv(aerial,.82),.009,5,slate)
  return {pipes:outlets.length,blades:6}
}
