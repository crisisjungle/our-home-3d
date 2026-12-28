// IPR Praha 2023 orthographic texture of the east wing itself. Openings
// on this wing use u,d of the overhead plate. No repeated tile image.
import {rows,eyebrows,stacks,lights,spacing} from './palace.json'
import {mix} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'

const {min,max,sin,cos,PI,abs,floor}=Math
const lead=shade(0x67645e),dark=shade(0x291b17),zinc=shade(0x75655b)
const chalk=shade(0xe9e4d7),stone=shade(0xc9b8a4),edge=shade(0x9c573c)
const patina=shade(0x799789),metal=shade(0x658175),shadow=shade(0x433d38)
const uv=(u,d)=>[u/88,(d+12.6)/12.75]
const grid=rows.map(row=>row.map(t=>t/1000))
const parts=grid[0].length-4
function prof(u){
  const ix=grid.findIndex(a=>a[0]>=u)
  const i=ix<0?grid.length-1:max(1,ix)
  const a=grid[i-1],b=grid[i]
  const t=max(0,min(1,(u-a[0])/(b[0]-a[0])))
  return a.map((x,j)=>mix(x,b[j],t))
}
function at(u,d){
  const a=prof(u)
  const t=min(parts,max(0,(d-a[1])*parts/min(-.0001,a[2]-a[1])))
  const j=min(parts-1,floor(t))
  return mix(a[3+j],a[4+j],t-j)
}
function surface(B,f){
  // Linear interpolation on the two original hip lines. Only the interior
  // knots are adjusted to the newer survey.
  for(let i=1;i<grid.length;i++){
    const width=grid[i][0]-grid[i-1][0],n=Math.ceil(width/.438)
    const section=Array.from({length:n+1},(_,k)=>prof(grid[i-1][0]+k*width/n))
    const point=(s,t,k,j)=>{
      const a=section[k]
      // The measured lower cornice lies behind the idealised IPR
      // footprint in the two wings. Terminate at the back of the wall.
      const d=mix(a[1],a[2],t)
      const allowance=min(1,a[0]/3.2,(87.496-a[0])/3.2)*1.382
      return f(a[0],a[j+3],min(d,-allowance))
    }
    const map=(s,t,p,k)=>{
      const a=section[k]
      return uv(a[0],mix(a[1],a[2],t))
    }
    if(i>1&&i<grid.length-1){
      B.grid('survey',n,parts,point,map,1.173)
      continue
    }
    // Collapse the two ends of the slope to true triangle fans.
    for(let k=1;k<=n;k++)for(let j=1;j<=parts;j++){
      const south=i===1&&k===1,north=i===grid.length-1&&k===n
      const corners=[[k-1,j-1],[k,j-1],[k,j],[k-1,j]].filter((_,id)=>!(south&&id===3||north&&id===2))
      const ps=corners.map(([k,j])=>point(0,j/parts,k,j))
      B.face('survey',ps[0],ps[1],ps[2],ps[3],1.173,corners.map(([k,j])=>map(0,j/parts,null,k)))
    }
  }
}

const returnHeight=(x,d)=>38.19-max(0,41.295-x)*.437-max(0,x-41.295)*.365-.037*(d+5.382)
function sheet(K,f){
  const {B,rod}=K
  const z=-2.24
  // A low double pitch in the aerial material behind the higher segmental
  // front, visible between the two standing seams. The south half is steeper.
  for(const dir of [-1,1]){
    const w=dir<0?6.019:6.624
    const pos=(t,v,h=0)=>{
      const u=41.295+t*dir*w,d=mix(z,-6.184+t*3.552,v)
      return [u,returnHeight(u,d)+h,d]
    }
    const pt=(s,t,h=0)=>f(...pos(s,t,h))
    B.grid('survey',30,12,(s,t)=>pt(s,t),(s,t)=>{
      const [u,,d]=pos(s,t);return uv(u,d)
    },1.066)
    B.grid('stone',27,1,(s,v)=>{
      const [x,y,d]=pos(s,0)
      return f(x,mix(34.473,y,v),d)
    },null,shadow)
    B.grid('stone',11,1,(v,t)=>{
      const [x,y,d]=pos(1,v)
      return f(x,mix(34.66,y,t),d)
    },null,metal)
    B.grid('stone',35,1,(v,t)=>{
      const [x,y,d]=pos(v,1)
      return f(x,mix(y-.381,y,t),d)
    },null,metal)
    for(let n=1;n<6;n++){
      const j=n/6
      rod([pt(0,j,.025),pt(1,j,.025)],.023,patina,6)
    }
    rod([pt(0,1,.036),pt(1,1,.036)],.079,metal,7)
    rod([pt(0,0,.035),pt(1,0,.035)],.057,patina,7)
  }
  rod([f(41.295,38.256,-6.205),f(41.295,38.123,z)],.064,patina,8)
}
function eye(K,f,[x,d,r]){
  const {B,rod}=K
  const w=1.317
  const curve=(u,t)=>{
    const U=x+(2*u-1)*w,D=d-t*1.906
    const edge=.019*cos(2*PI*(U-x)/spacing)*(1-t)**4
    const y=(r+edge)*sin(PI*u)**2*(1-t)**1.42+.009
    return [U,D,y]
  }
  const pt=(u,t,h=0)=>{
    const [x,d,r]=curve(u,t)
    return f(x,at(x,d)+r+h,d)
  }
  B.grid('survey',30,12,(u,v)=>pt(u,v),(u,v)=>uv(...curve(u,v)),1.027)
  B.grid('stone',32,1,(u,v)=>pt(u,0,-v*.052),null,edge)
  B.grid('stone',31,3,(u,v)=>{
    const [x,d,r]=curve(u,0)
    return f(x,at(x,d)+max(.006,r-.047)*(1-v)+.012,d-.043-.104*v)
  },null,dark)
  B.grid('stone',22,1,(u,v)=>{
    const U=x+.391*cos(PI*u)
    return f(U,at(U,d)+.016+.294*sin(PI*u)*v,d-.017)
  },null,shade(0x170e08))
  B.grid('stone',28,1,(u,v)=>{
    const U=x+(2*u-1)*w,D=d+.184*v-.044
    return f(U,at(U,D)+.029+.046*sin(PI*u),D)
  },null,zinc)
  rod([f(x-w,at(x-w,d+.16)+.041,d+.168),f(x+w,at(x+w,d+.16)+.041,d+.168)],.021,zinc)
}
function pane(K,f,[x,d,w,l],hood){
  const {B,rod}=K
  const y=hood?returnHeight:at
  const pt=(u,v,h=.112)=>{
    const X=x+w*u,Z=d+l*v
    return f(X,y(X,Z)+h,Z)
  }
  const rim=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4]
    rod([pt(...a),pt(...b)],.048,hood?patina:lead,7)
    B.face('stone',pt(...a),pt(...b),pt(...b,-.049),pt(...a,-.049),shadow)
  }
  B.grid('survey',3,3,(s,t)=>pt(s-.5,t-.5,.091),
    (s,t)=>uv(x+w*(s-.5)*.81,d+l*(t-.5)*.81),.791)
}
function stack(K,f,[u,d,top,w,l]){
  const {B,beam}=K
  w-=.129;l-=.095
  const bit=(x,W,y,Y,z,D,c)=>beam(f,x,W,y,Y,z-D*.5,z+D*.5,c)
  const feet=at(u,d)
  bit(u,w,feet-2.908,top-.168,d,l,chalk)
  bit(u,w+.092,top-.27,top-.211,d,l+.087,stone)
  bit(u,w+.156,top-.206,top-.102,d,l+.132,chalk)
  bit(u,w+.181,top-.102,top-.083,d,l+.164,lead)
  // Centres of the soot marks; unseen ducts stop at the cap.
  const along=l>w
  const n=along?3:w>2?4:w>1.64?3:2
  const step=max(w,l)/n
  for(let i=0;i<n;i++){
    const t=(i+.5-n*.5)*step
    const x=u+(along?0:t),z=d+(along?t:0)
    bit(x,.389,top-.116,top,z,.381,stone)
    bit(x,.273,top-.019,top+.002,z,.261,dark)
  }
}
export function palaceRoof(K,f){
  surface(K.B,f)
  sheet(K,f)
  for(const vent of eyebrows)eye(K,f,vent)
  for(const [i,a] of lights.entries())pane(K,f,a,i===lights.length-1)
  for(const b of stacks)stack(K,f,b)
  return {eyebrows:eyebrows.length,stacks:stacks.length,lights:lights.length,spacing}
}
