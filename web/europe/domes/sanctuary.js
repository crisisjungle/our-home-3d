// Common detailing for the four walk-through interiors. All positions are
// measured above the main interior floor. Each church supplies its own plan.
import * as THREE from 'three'
import chambers from '../../../scripts/europe/domes/ceilings.json'
import { PI, TAU, assemble, tex, lit, cream, gold, coal, frame } from './stonework.js'

export const pair = [-1, 1]
export const gilt = 0xdcae65, bronze = 0x725434, wood = 0x573328
const pewter = 0x927e63

export function slab(b, x, z, y, sx, sz, m) {
  const a = x - sx / 2, c = x + sx / 2, u = z - sz / 2, v = z + sz / 2
  b.surface([[a,y,u],[a,y,v],[c,y,v],[c,y,u]], m)
}
export function annulus(b,x,z,y,outer,inner,m,n=64,start=PI/n,scaleZ=1) {
  const point = (i,r) => [x+r*Math.cos(start+i*TAU/n), y, z+r*scaleZ*Math.sin(start+i*TAU/n)]
  for(let i=0;i<n;i++){
    const p=[point(i,outer),point(i,inner),point(i+1,inner),point(i+1,outer)]
    if(inner===0)p.splice(1,1)
    b.surface(p,m)
  }
}
export function diskImage(b,x,z,y,r,m,n=48) {
  const position=i=>[x+r*Math.cos(TAU*i/n),y,z+r*Math.sin(TAU*i/n)]
  const map=tex(m,0xffffff,([u,,v])=>[.5+(v-z)/r*.5,.5-(u-x)/r*.5])
  for(let i=0;i<n;i++) b.surface([[x,y,z],position(i),position(i+1)],map)
}

// Corbels, capitals and coffers are generated as separate mouldings, keeping
// the photographs in their own UV spaces when the visitor moves sideways.
export function lintel(b,x,y,z,w,h,d,m,accent=gilt){
  for(const [dy,dh,depth,finish] of [[0,.12,.84,accent],[.12,.13,.64,m],[.25,.42,.37,m],[.67,.1,.69,accent],[.77,.13,.83,m],[.9,.1,1,m]]){
    b.box(x-d*depth/2,y+h*(dy+dh/2),z,d*depth,h*dh,w,finish)
  }
}
export function pilaster(b,x,z,y,top,w,m,cap=gilt,fluting=6){
  const h=top-y,k=Math.min(w,h*.15)
  b.box(x-.14,y+h/2,z,.3,h,w,m)
  b.box(x-.22,y+.57*k,z,.47,1.14*k,w*1.22,m)
  lintel(b,x,y+1.14*k,z,1.29*w,k*.42,.39,m)
  b.box(x-.19,top-.52*k,z,.54,k,w*1.22,cap)
  for(let i=0;i<fluting;i++){
    const u=z+w*((i+.5)/fluting-.5)
    b.box(x-.297,(y+1.61*k+top-k)/2,u,.045,top-y-2.61*k,.033,m)
    b.beam([x-.41,top-.95*k,u],[x-.56,top-.58*k,u],w*.10,cap,w*.14)
    b.beam([x-.56,top-.58*k,u],[x-.41,top-.21*k,u+w*.09],w*.093,cap,w*.115)
  }
  for(const s of pair)b.bead(x-.44,top-.25*k,z+w*.56*s,k*.122,cap,6)
  b.box(x-.24,top-.08*k,z,.61,.16*k,w*1.35,cap)
}

// A continuous curved intrados through the opening, with stepped mouldings.
// Its force lines and the transverse joints remain visible under the vault.
export function barrel(b,start,end,width,spring,rise,m,trim,divisions=4) {
  const half=width/2,n=24, span=end-start
  function p(x,i,contraction=0) {
    const a=i*PI/n
    return [x,spring+(rise-contraction)*Math.sin(a),(half-contraction)*Math.cos(a)]
  }
  for(let j=0;j<divisions;j++){
    const a=start+span*j/divisions, c=start+span*(j+1)/divisions
    for(let i=0;i<n;i++) {
      b.surface([p(a,i),p(a,i+1),p(c,i+1),p(c,i)],m,null,.68+.31*Math.cos(i*PI/6)**2)
    }
    for(const [x,t,d,color] of [[a+.03,.065,.049,trim],[a+.10,.1,.074,m],[a+.18,.041,.058,trim]]){
      b.ring(x+t/2,spring,0,half+.03,rise+.03,d+.03,t,color,n,0,PI)
    }
    for(let i=1;i<n;i+=4) {
      const h=(a+c)/2
      for(const k of [i-.62,i+.62])b.beam(p(a+.23,k,.04),p(c-.044,k,.04),.048,trim,.044)
      for(const k of [i-.4,i+.4]) b.beam(p(h,k,.048),p(h,i,.115),.11,trim,.083)
    }
  }
}
// Solid masonry above the arch and its piers. No painted hole in a flat wall.
export function spandrels(b,x,width,clear,spring,rise,low,top,stone,trim,n=24) {
  const radius=clear/2, skin=(width-clear)/2
  if(skin>.001)for(const s of pair){
    // The joint with the curved part starts exactly at the springing.
    // Matching vertices avoid a T-junction along the face of the spandrel.
    b.wall(x,low,s*(radius+skin/2),skin,spring-low,stone)
    b.wall(x,spring,s*(radius+skin/2),skin,top-spring,stone)
    // A narrow stone return behind each springing covers the T-joint
    // between the full-height jamb, vault and face above the arch.
    b.box(x+.029,(low+top)/2,s*(radius+.024),.046,top-low+.028,.052,stone)
  }
  const vertex=i=>[x,spring+rise*Math.sin(i*PI/n),radius*Math.cos(i*PI/n)]
  for(let i=0;i<n;i++){
    const p=vertex(i),q=vertex(i+1)
    b.surface([p,q,[x,top,q[2]],[x,top,p[2]]],stone)
  }
  b.ring(x,spring,0,radius+.21,rise+.21,.23,.18,trim,n,0,PI)
  b.ring(x-.12,spring,0,radius+.24,rise+.24,.06,.13,gilt,n,0,PI)
}
export function door(b,x,y,z,w,h,stone) {
  b.wall(x,y,z,w,h,wood)
  frame(b,x-.02,y,z,w+.27,h+.23,.19,.24,stone)
  for(const s of pair){
    const u=z+w*.239*s
    b.wall(x-.04,y+.07,u,.454*w,h-.18,0x3c241e)
    for(let j=0;j<4;j++){
      frame(b,x-.05,y+.12+j*h*.24,u,w*.412,h*.212,.051,.046,0x795340)
    }
    b.bead(x-.085,y+h*.44,z+w*.066*s,.052,gilt,8)
  }
  lintel(b,x,y+h,z,w+.52,.48,.42,stone)
}
export function balustrade(b,x,y,z,w,h,m,count) {
  b.box(x,y+.1,z,.43,.2,w,m)
  b.box(x,y+h-.1,z,.53,.2,w,m)
  b.box(x,y+h-.049,z,.57,.071,w+.03,cream)
  for(let i=0;i<count;i++){
    const zz=z+w*((i+.5)/count-.5)
    if(i%6===0||i===count-1)b.box(x,y+h/2,zz,.39,h,.27,m)
    else b.lathe(x,zz,[[y+.18,.104],[y+.28,.115],[y+h*.58,.066],[y+h-.28,.124],[y+h-.15,.13]],m,7,0,false)
  }
}
// In the two unobstructed Roman interiors the seat backs consist of rails
// and separate posts. Keep the kneeler, the aisle and the walking envelope
// unchanged. Loreto has an additional transverse lower rail.
function openPew(b,x,z,w,map){
  const loreto=map==='pewL',timber=loreto?0x33201b:0x41291f
  const strip=tex(map,0xffffff,([,y,u])=>[.5+(u-z)/(w+.051),.046+.481*(y-.794)/.124],1.287)
  const cap=tex(map,0xffffff,([a,,u])=>[.5+(u-z)/(w+.051),.669+(a-x+.239)*1.429],1.153)
  b.box(x,.448,z,.409,.062,w,timber)
  b.box(x-.232,.852,z,.082,.116,w+.011,timber)
  b.wall(x-.278,.794,z,w+.031,.119,strip)
  b.box(x-.236,.922,z,.182,.038,w+.056,timber)
  slab(b,x-.236,z,.942,.183,w+.058,cap)
  b.box(x+.458,.144,z,.226,.074,w-.119,timber)
  if(loreto)b.box(x-.219,.638,z,.066,.083,w,timber)
  for(const dz of [0,w/2-.054,.054-w/2]){
    const u=z+dz
    b.box(x,.047,u,.673,.087,.099,timber)
    b.box(x-.208,.486,u,.081,.832,.082,timber)
    b.box(x+.154,.249,u,.077,.346,.084,timber)
    b.box(x+.413,.062,u,.081,.108,.083,timber)
    b.box(x-.217,.779,u,.114,.106,.115,timber)
    b.box(x-.212,.713,u,.096,.028,.096,0x55372c)
    b.beam([x-.176,.28,u],[x-.034,.422,u],.041,timber,.061,[0,0,1])
  }
}
export function pews(b,x,z,w,n,pitch,rail=null) {
  const len=(n-1)*pitch
  for(let j=0;j<n;j++){
    const sx=x+j*pitch
    if(rail){
      openPew(b,sx,z,w,rail)
      continue
    }
    slab(b,sx,z,.008,.84,w+.12,0x705141)
    b.box(sx,.451,z,.41,.073,w,0x754631)
    b.box(sx-.22,.669,z,.078,.46,w,wood)
    b.box(sx-.225,.913,z,.119,.065,w+.045,0x7d513f)
    b.box(sx+.46,.14,z,.216,.084,w-.13,0x653d2d)
    for(const side of pair){
      const u=z+side*(w/2-.047)
      b.box(sx-.035,.291,u,.477,.57,.098,wood)
      b.box(sx-.148,.684,u,.299,.276,.11,wood)
      b.box(sx-.072,.82,u,.42,.046,.108,0x80563b)
      for(const t of pair)b.box(sx+t*.231,.153,u,.105,.3,.13,wood)
    }
  }
  // Match the collision envelope to the seat banks and kneelers, allowing
  // cross passage at ends and free movement down the central processional aisle.
  return (px,pz)=>px>x-.49&&px<x+len+.76&&Math.abs(pz-z)<w/2+.21
}
export function candle(b,x,y,z,h=.83) {
  b.lathe(x,z,[[y,.115],[y+.11,.097],[y+.16,.044],[y+h*.49,.037],[y+h*.52,.095],[y+h*.56,.088]],gilt,8)
  b.cylinder(x,z,y+h*.56,y+h,.03,0xffecc6,8)
  b.bead(x,y+h+.044,z,.024,lit(0xffe690),6,.066)
}
export function sconce(b,x,y,z) {
  b.disc(x,y,z,.173,.252,bronze,12)
  for(const s of [-1,0,1]){
    const yy=y+(s===0?.37:.12)
    b.beam([x,y,z],[x-.22,y-.11,z+s*.19],.038,gilt)
    b.beam([x-.22,y-.11,z+s*.19],[x-.33,yy,z+s*.19],.036,gilt)
    b.cylinder(x-.33,z+s*.19,yy,yy+.038,.097,bronze,7)
    b.cylinder(x-.33,z+s*.19,yy+.034,yy+.23,.088,lit(0xffebbe),9,.063)
  }
}
export function organ(b,x,y,w,h,m){
  const step=w/34
  b.wall(x,y,0,w,h,0x352824)
  for(let i=0;i<33;i++){
    const z=(i-16)*step,f=(i%11)-5
    const top=y+h*(.61+.3*Math.abs(f/5)**1.7)
    b.cylinder(x-.07,z,y+.44,top,step*.46,0xe5dcc6,8)
    b.cylinder(x-.07,z,y+.05,y+.43,step*.13,pewter,8,step*.33)
    b.box(x-.07-step*.45,y+.48,z,.027,.082,step*.64,coal)
  }
  for(let i=0;i<=3;i++)b.box(x-.22,y+h*.5,w*(i/3-.5),.29,h,.153,m)
  lintel(b,x-.03,y+h-.24,0,w+.3,.42,.53,m)
}
export function view(name,eye,target){ return {name,eye,target} }
export function ceilingView(id,name){
  const {camera}=chambers.find(row=>row.id===id)
  return {name,eye:camera.slice(0,3),target:camera.slice(3,6),fov:camera[6]}
}

export async function hall(b,title,views,canWalk,lighting,sources=null) {
  const model=await assemble(b,sources,title)
  const { group }=model
  const sky=new THREE.HemisphereLight(lighting.sky??0xfff4df,lighting.bounce??0xe5d9c9,lighting.hemi??1.76)
  const key=new THREE.DirectionalLight(lighting.sun??0xffead1,lighting.key??.68)
  key.position.set(-5,7,2)
  group.add(sky,key)
  for(const [x,y,z,intensity,distance,color=0xffdda1] of lighting.lamps){
    const lamp=new THREE.PointLight(color,intensity,distance,2)
    lamp.position.set(x,y,z)
    group.add(lamp)
  }
  return {...model,views,canWalk,ground:()=>0}
}
