// Intersect the south shoulder with all three static meshes together.
// The upper cap, cliff and bank occupy some of the same plan positions.
// Sample the topmost triangle, excluding paths over the jet and platforms.
const fs=require('node:fs')
const left=-2,base=-31,per=32,nx=18*per,ny=19*per
function raster(data){
  const height=new Float32Array(nx*ny),ceiling=new Float32Array(nx*ny)
  ceiling.fill(Infinity)
  for(let i=0;i<data.length;i+=10){
    const x0=-data[i],z0=data[i+2],h0=data[i+1]
    const x1=-data[i+3],z1=data[i+5],h1=data[i+4]
    const x2=-data[i+6],z2=data[i+8],h2=data[i+7]
    const d=x1-x0,s=z1-z0,b=x2-x0,t=z2-z0
    const area=d*t-b*s
    if(Math.abs(area)<.00000003)continue
    const west=Math.max(0,Math.ceil((Math.min(x0,x1,x2)-left)*per-.5))
    const east=Math.min(nx-1,Math.floor((Math.max(x0,x1,x2)-left)*per-.5))
    const south=Math.max(0,Math.ceil((Math.min(z0,z1,z2)-base)*per-.5))
    const north=Math.min(ny-1,Math.floor((Math.max(z0,z1,z2)-base)*per-.5))
    for(let j=south;j<=north;j++)for(let l=west;l<=east;l++){
      const e=left+(l+.5)/per-x0,n=base+(j+.5)/per-z0
      const p=(e*t-b*n)/area,q=(d*n-s*e)/area
      if(p<-.000001||q<-.000001||p+q>1.000001)continue
      const h=(1-p-q)*h0+p*h1+q*h2
      const ix=j*nx+l
      if(data[i+9]>=0)ceiling[ix]=Math.min(h,ceiling[ix])
      else height[ix]=Math.max(h,height[ix])
    }
  }
  return {height,ceiling}
}
// Plan traces estimated on municipal 0822, projected back to approximately
// 20-22 m. The offset in the eastern run corresponds to infill along the rail.
function bed(e,n){
  let x=e-.666*Math.max(0,-n-18)
  let up=Math.min(0,n+18)
  let loose=Math.exp(-(((n+21.7+e*.43)/.71)**2))
  let foot=Math.max(0,Math.min(1,(n+24.9)/2.9,(-n-12.46)/1.76))
  let trail=Math.max(0,Math.min(1,(x+.73-.76*Math.min(1,Math.max(0,n+18.8)))*2,
        (1.96+up*.105-x)*2))
  let bend=Math.exp(-(((n+15.05)*.89)**2+((e-2.56)*.59)**2))
  return Math.min(1,Math.max(loose*Math.min(1,e*.27),trail*foot,1.36*bend))
}
function populate(data,random,overlookMask){
  const {height:h,ceiling:roof}=raster(data)
  const rnd=random(887403)
  const samples=[],occupied=new Float32Array(nx*ny)
  const index=(e,n)=>Math.floor((e-left)*per)+nx*Math.floor((n-base)*per)
  function add(e,n,r,type,avoid=true){
    const i=index(e,n),e0=Math.floor((e-left)*per),n0=Math.floor((n-base)*per)
    if(e0<5||e0>=nx-5||n0<5||n0>=ny-5||h[i]<11.35)return
    const k=type>1?1:Math.max(1,Math.min(4,Math.round(r*17)))
    const a=h[i-k],b=h[i+k],c=h[i-k*nx],d=h[i+k*nx]
    const sx=(b-a)*per/(2*k),sz=(c-d)*per/(2*k)
    const f=1/Math.hypot(sx,1,sz)
    if(f<(type===0?.25:.43)||Math.abs((a+b+c+d)*.25-h[i])>.27*r+.014)return
    if(occupied[i]>.42*r&&avoid)return
    if(h[i]+r+.063>roof[i]||overlookMask(e,n,Math.max(-.24,r*.5)))return
    const x=left+(e0+.5)/per,z=base+(n0+.5)/per
    samples.push(Math.round(-x*1000),Math.round(h[i]*1000),Math.round(z*1000),
      Math.round(1000*r),Math.round(10000*sx*f),Math.round(10000*sz*f),type)
    const span=Math.ceil(1.43*per*r)
    for(let u=-span;u<=span;u++)for(let v=-span;v<=span;v++){
      const dist=Math.sqrt(u*u+v*v)/per
      const near=i+u+nx*v
      occupied[near]=Math.max(occupied[near],(type===2?.29:.81)*r-dist)
    }
  }
  // Large, embedded blocks around the eroded rim. Allow individual
  // centres to move to a nearby viable seat, never above open water.
  for(const [x,z,r] of [
    [2.98,-17.32,.24],[3.11,-18.83,.23],[3.9,-20.17,.21],[3.38,-21.76,.115],
    [5.37,-22.97,.22],[6.86,-23.96,.25],[8.11,-24.72,.33],[9.1,-25.07,.24],
    [9.47,-21.17,.35],[10.65,-21.87,.24],[9.51,-21.94,.32],[10.41,-22.82,.41],
    [8.13,-19.72,.27],[8.07,-20.39,.19],[9.46,-20.18,.32],[11.01,-24.11,.43],
    [4.26,-17.41,.23],[4.81,-18.27,.29],[5.28,-19.62,.24],[5.57,-20.06,.26]
  ]){
    const start=samples.length
    for(let j=0;j<12&&samples.length===start;j++)
      add(x+.092*j*(rnd()-.5),z+.092*j*(rnd()-.5),r*(1-j*.024),0)
  }
  for(const [type,total] of [[0,3370],[1,21470],[2,24230]]){
    for(let i=0;i<total;i++){
      const e=-1.55+16*rnd(),n=-29.38+16.6*rnd()
      const k=index(e,n)
      const level=h[k]
      if(n> -12.9||level<11.43)continue
      const cap=level>19.18&&e<11.93
      const foot=level<17.88&&e>3.2&&n< -15.4
      if(!cap&&!foot)continue
      const u=(e-n-28)*.7071067812,w=(e+n+16)*.7071067812
      const talus=foot?Math.max(0,Math.min(1,(5.28-w)*.63,(w+.35)*.91,(9.35-u)*.56,(u+5.51)*.46)):0
      const bare=foot?0:bed(e,n)
      const surface=foot?talus:Math.max(0,Math.min(1,(w+5.23)*.66,(9.18-u)*.45))
      const lump=.47+.21*Math.cos(2.66*e-4.81*n)+.13*Math.sin(3.56*n+.47*e)+
        .17*Math.cos(7.81*e+.51*n)+.074*Math.sin(8.5*e+8.57*n)+.11*(rnd()-.5)
      if(type===0){
        if(rnd()>surface*(foot?.41:.06+.24*bare)*lump)continue
        add(e,n,(foot?.083:.054)+rnd()**2*(foot?.205:.129),0)
      }else if(type===1){
        if(rnd()>surface*(foot?.27:.065+.85*bare)*(.3+lump))continue
        add(e,n,.014+rnd()**2*(foot?.059:.049),1)
      }else{
        if(rnd()>surface*(foot?.87:1.11-1.092*bare)*Math.max(0,lump*1.45-.22))continue
        add(e,n,(.041+.118*rnd()**1.4)*(.73+.55*lump),2)
      }
    }
  }
  const roots=new Int16Array(samples)
  const parts=[0,1,2].map(t=>roots.filter((v,i)=>i%7===6&&v===t).length)
  console.log('rim blocks, gravel and tufts',parts)
  fs.writeFileSync('work/town/fill.i16',Buffer.from(roots.buffer))
  return roots
}
module.exports=populate
