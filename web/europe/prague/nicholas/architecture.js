import {frame, mix, TAU} from '../vitus/mesh.js'
import {crossing} from './plan.js'
import {profiles} from './data/index.js'
import depth from './data/profiles.bin'

export const half=Math.PI/2,pi=Math.PI
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const arc=(t,n=1)=>Math.pow(Math.max(0,1-t*t),n*.5)
export const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
export const wave=t=>.5-.5*Math.cos(TAU*t)

// A wall seen from the crossing. Its lateral coordinate increases to the
// observer's right, positive projection is always towards the observer.
export function radial(angle,d,w=1,x=crossing,z=0) {
  const c=Math.cos(angle),s=Math.sin(angle)
  const plan=u=>[x+c*d-s*u,z+s*d+c*u]
  return frame(plan(-w/2),plan(w/2))
}

export const wall=(b,key,f,lo,hi,d=0,tint=1,period=null)=>b.panel(
  key,f,0,f.w,lo,hi,d,tint,period,Math.max(2,Math.ceil(f.w/.48)),Math.max(2,Math.ceil((hi-lo)/.52)))

// Parametric masonry strip with an arbitrary changing setback. Photograph
// coordinates are shared across the projections rather than restarted at
// the corners of every round shaft.
export function relief(b,key,f,lo,hi,at,tint=1,nu=42,nv=46,uv) {
  const pos=(u,v)=>f(f.w*u,mix(lo,hi,v),at(u,v))
  b.grid(key,nu,nv,pos,uv,tint)
}

// The silhouettes supply the controls for these shallow convex surfaces.
// Curvature is estimated from the matched photograph, not a rear scan.
export function carving(b,key,f,lo,hi,base,projection,tint=1) {
  const start=profiles[key]*45*69
  if(!Number.isFinite(start)||start+45*69>depth.length)throw Error('Missing Nicholas relief: '+key)
  b.grid(key,44,68,(u,v,i,j)=>{
    const d=depth[start+i+j*45]/255
    return f(u*f.w,mix(lo,hi,v),base+projection*(d+.155*arc(2*u-1)))
  },undefined,tint)
}

export function trim(b,f,lo,profile,tint=1) {
  for(let i=1;i<profile.length;i++){
    const [y1,d1]=profile[i-1],[y2,d2,key='rose']=profile[i]
    b.grid(key,Math.max(3,Math.ceil(f.w/.82)),1,
      (u,v)=>f(f.w*u,mix(lo+y1,lo+y2,v),mix(d1,d2,v)),
      (u,v)=>[u*f.w/2,v],tint)
  }
}

// Barrel intrados, a solid face above it, and stepped finials. This also
// makes the horizontal soffit at the tops of the gallery arches.
export function arch(b,f,spring,top,ceiling,depth=.88,keys={},width=.24) {
  const {band='rose',lintel='scagliola',soffit='ivory',fillet='gilt'}=keys
  const a=f.w/2,h=top-spring
  const curve=(t,add=0,d=0)=>f(a-(a+add)*Math.cos(pi*t),spring+(h+add)*Math.sin(pi*t),d)
  const n=Math.min(84,Math.max(22,Math.ceil(f.w*4)))
  b.grid(soffit,n,6,(u,v)=>curve(u,0,-depth*v),(u,v)=>[u*f.w/3.1,v],.91)
  for(const d of [0,-depth]){
    b.grid(lintel,n,6,(u,v)=>{
      const p=curve(u,0,d)
      p[1]=mix(p[1],ceiling,v)
      return p
    },(u,v)=>[u*f.w/2.5,v],.96)
  }
  for(const [k1,k2,d1,d2,key] of [
    [0,.13,0,.11,fillet],[.13,.22,.11,.14,band],[.22,.69,.14,.14,band],
    [.69,.77,.14,.18,fillet],[.77,1,.18,.07,band],[1,1,.07,0,soffit],
  ])b.grid(key,n,1,(u,v)=>curve(u,mix(k1,k2,v)*width,mix(d1,d2,v)*width),
    (u,v)=>[u*f.w/1.42,v])
}

export function colonnade(b,f,y,h,count,d=0,tint=1) {
  const sill=.09*h
  const profile=[
    [0,.096],[.065,.096],[.111,.076],[.143,.072],[.17,.079],[.23,.071],
    [.34,.051],[.44,.042],[.54,.057],[.65,.078],[.75,.083],[.82,.059],
    [.88,.067],[.94,.096],[1,.096],
  ].map(([v,r])=>[v*(h-2*sill),r*h])
  for(let i=0;i<count;i++){
    const [x,z]=f.plan(f.w*(i+.5)/count,d)
    b.lathe('baluster',x,y+sill,z,profile,8,tint)
  }
  b.prism('rose',f,0,f.w,y,y+sill,d-.13,d+.14,tint,[2,1])
  b.prism('roseDark',f,0,f.w,y+h-sill,y+h,d-.15,d+.16,tint,[2,1])
}

export function profilePier(b,f,size,height,tint=1,offset=0){
  // The recessed marble panel ends at the dark belt. Above it, the
  // photographs show a thin gold torus and a tall continuous flat shaft.
  const w=f.w,h=height
  b.prism('roseDark',f,0,w,0,.72,-size,.02,tint,[2,1])
  b.prism('rose',f,0,w,.72,2.13,-size,0,tint,[2.,1.6])
  wall(b,'base',f.sub(w*.083,w*.917),.83,2.04,.016,tint)
  trim(b,f,2.12,[[0,0],[.014,.12,'roseDark'],[.071,.14,'roseDark'],
    [.087,.11],[.141,.074],[.285,.047],[.308,.128],[.359,.134,'goldDust'],
    [.399,.054,'goldDust'],[.43,.104,'gilt'],[.477,.059,'goldDust'],[.484,0,'gilt']],tint)
  b.prism('scagliola',f,0,w,2.12,h,-size,-.025,tint,[1.18,9.78])
  wall(b,'scagliola',f,2.605,h+.004,-.012,tint)
  // Corinthian leaves in the capital, with a golden bead at the neck.
  for(const [lo,hi,dep,key] of [
    [-.067,0,.05,'gilt'],[0,.99,.139,'goldDust'],[1.,1.09,.225,'gilt'],
    [1.09,1.22,.24,'abacus'],[1.22,1.41,.15,'roseDark'],[1.41,2.38,.113,'rose'],
    [2.38,2.5,.258,'roseDark'],[2.5,2.97,.286,'rose'],[2.97,3.48,.408,'abacus'],
    [3.48,3.63,.495,'gilt'],[3.63,3.81,.56,'rose'],
  ])b.prism(key,f,-dep,w+dep,h+lo,h+hi,-size,dep,tint)
  const cap=f.sub(-.19,w+.19)
  relief(b,'corinthian',cap,h+.005,h+1.045,(u,v)=>.149+.179*v*v+.045*wave(6*u),1.04*tint,26,9)
  for(const side of [0,1]){
    const c=side?w+.12:-.12
    const spiral=samples(30,v=>{
      const t=pi*2.36*v
      const r=(.026+.104*v)
      return f(c+r*Math.cos(t),h+.82+r*Math.sin(t),.37)
    })
    b.rail('gilt',spiral,.023,6,tint)
  }
  if(offset)b.line('gilt',f(offset,h+1.17,.245),f(w-offset,h+1.17,.245),.021,5)
}

export function doorway(b,f,y,h) {
  wall(b,'clergy',f,y,y+h,.01,.86)
  for(const u of [0,f.w])b.prism('roseDark',f,u-.08,u+.08,y,y+h+.08,0,.127)
  b.prism('rose',f,-.16,f.w+.16,y+h,y+h+.22,0,.19)
}

// Side walls of the altar table return to the main retable. The frontal
// has its own registration: a gilded shield, patterned marble or a glass
// case can all be seen below the linen, depending on the chapel.
export function mensa(b,key,f,base,top,depth,back,width){
  const middle=f.w/2
  const glass=key==='ignatius'||key==='xavier'
  const high=key==='highAltar'
  const frame=glass?'walnut':'roseDark'
  const fabric=high?.286:glass?.193:.244
  const a=middle-width*.5,c=middle+width*.5
  const h=top-base
  const d=depth-.154
  b.prism(frame,f,a+.19,c-.19,base,top-h*fabric,back,d)
  b.prism('ivory',f,a+.016,c-.016,top-h*fabric,top,back,d+.094)
  b.grid(key+'Front',40,14,(u,v)=>{
    const cloth=clamp((v-1+fabric)*36+.677)
    const taper=glass?1:.917+.083*v
    const w=width*mix(taper,1,cloth)
    const emblem=(glass?0:.089)*arc((u-.5)*9)*arc((v-.404)*2.42)
    const edge=cloth*(.087+.016*wave(8*u))
    return f(middle+w*(u-.5),mix(base,top,v)+.015*cloth*wave(u*3),d+.027+emblem+edge)
  },undefined,1.063)
  // A side view sees the return of the cloth and the stone at both ends.
  for(const side of [-1,1]){
    const end=middle+width*side*.5
    b.grid(frame,4,6,(u,v)=>f(end-(glass?0:1.-v*.756)*.0415*width*side,
      mix(base,top-h*fabric,v),mix(back,d+.023,u)),undefined,.93)
    b.grid('ivory',5,2,(u,v)=>f(end,mix(top-h*fabric,top,v),mix(back,d+.104,u)))
  }
}
