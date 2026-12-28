import {TAU,mix} from '../vitus/mesh.js'
import {world,front,segment,angle,plate,tex} from './frame.js'

export const corners=[[-4.752,4.45,59.383],[4.45,4.405,59.332],[4.65,-4.801,59.338],[-4.986,-4.467,59.369]]

// The panorama taken from inside a bay looks through the gallery, so
// pier returns, intrados, back jambs and soffits must be real geometry.
function arch(b,f,a,c,d,depth,small){
  const spring=small?50.436:50.481
  const rise=small?.476:.548
  const half=(c-a)/2,mid=(a+c)/2
  const radius=half-(small?.062:.094)
  const head=51.372
  const arc=t=>{
    const h=(t-.5)*2
    return [mid+radius*Math.sin(h*Math.PI/2),spring+rise*Math.cos(h*Math.PI/2)]
  }
  for(const z of [d,d-depth]){
    b.grid('photo',12,1,(s,v)=>{
      const [x,y]=arc(s)
      return f(x,mix(y,head,v),z)
    },(s,v)=>{
      const [x,y]=arc(s)
      return tex('arch',(x-a)/(c-a),(mix(y,head,v)-49.446)/2.103)
    },z===d?1.036:.323)
  }
  b.grid('limestone',12,1,(s,v)=>{
    const [x,y]=arc(s)
    return f(x,y,d-v*depth)
  },null,.515)
  const rib=Array.from({length:13},(_,i)=>{
    const [x,y]=arc(i/12)
    return f(x,y,d+.012)
  })
  b.rail('sand',rib,.023,5,.568)
  for(const sign of [-1,1]){
    const side=sign<0?a:c
    const vx=mid+sign*radius
    const lo=Math.min(vx,side),hi=Math.max(vx,side)
    b.prism('limestone',f,lo,hi,49.404,head,d-depth,d,.673)
    b.grid('photo',1,1,(s,t)=>f(mix(lo,hi,s),mix(49.422,head,t),d+.005),
      (s,t)=>tex('arch',(mix(lo,hi,s)-a)/(c-a),(mix(49.422,head,t)-49.446)/2.103),1.01)
    if(sign<0&&!small)continue
    for(const [y,w,h,p]of [[49.433,.132,.064,.034],[50.258,.121,.049,.023],[50.311,.14,.061,.047]]){
      b.prism('sand',f,side-w,side+w,y,y+h,d-depth-.003,d+p,.674)
    }
    b.line('sand',f(side,49.46,d),f(side,50.303,d),small?.042:.066,7,.652)
  }
}

function facade(b,k){
  const f=front[k]
  const d=[4.925,5.084,5.004,5.215][k]
  const a=[-3.957,-3.453,-3.835,-3.95][k],c=[3.673,3.623,4.013,3.783][k]
  const l=[-5.06,-4.95,-5.17,-5.03][k]
  const r=[4.85,4.97,5.185,4.9][k]
  for(const [bottom,top,projection,z]of [
    [47.744,47.909,.019,.81],[47.909,48.035,.159,.85],
    [48.035,48.60,.075,.63],[48.602,48.682,.131,.96],[48.681,48.76,.169,1.103],
    [48.764,49.452,.016,.636],[49.411,49.485,.118,1.1],
    [51.365,51.481,.07,1.065],[51.48,51.659,.183,.85],
  ])b.prism('limestone',f,l,r,bottom,top,d-.295,d+projection,z*.686)
  plate(b,'balcony',f,a,c,51.319,51.657,d+.191,1.096)
  plate(b,'blind',f,a,c,48.757,49.468,d+.023,1.036)
  plate(b,'corbel',f,a,c,47.902,48.717,d+.092,1.18)
  plate(b,'carving',f,a,c,47.917,48.39,
    (x,y,t)=>d+.178+.037*Math.sin(t*14*Math.PI)**2,1.079,56,2)
  plate(b,'coping',f,a,c,48.389,48.758,d+.185,1.037)
  for(let i=0;i<7;i++){
    const x=mix(a,c,i/7),y=mix(a,c,(i+1)/7)
    arch(b,f,x,y,d,.326,false)
    for(const t of [.22,.41,.61,.79]){
      const u=mix(x,y,t)
      b.line('iron',f(u,49.486,d-.147),f(u,50.977,d-.147),.009,4,.314)
    }
    b.line('iron',f(x,50.386,d-.159),f(y,50.386,d-.159),.014,4,.373)
    for(let j=0;j<3;j++){
      const centre=mix(x,y,(j+.5)/3)
      const line=[f(centre-.136,48.839,d+.043)]
      for(let n=0;n<=6;n++){
        line.push(f(centre-.136*Math.cos(Math.PI*n/6),49.126+.145*Math.sin(Math.PI*n/6),d+.043))
      }
      line.push(f(centre+.136,48.839,d+.043))
      b.rail('sand',line,.016,3,.692)
    }
  }
  // The inside gallery is much darker than the sandstone exposed to the
  // sun. Each of its seven bays has a cast iron safety rail above the sill.
  for(const y of [49.524,49.699])b.line('iron',f(a,y,d-.083),f(c,y,d-.083),.013,5,.46)
  b.panel('shadow',f,-2.77,2.77,48.68,51.67,2.769,.412)
}

function turret(b,[u,d]){
  const [x,,z]=world(u,0,d)
  const rotation=angle+TAU/16
  b.lathe('limestone',x,0,z,[[46.7,.141],[47.37,.619],[47.5,.664],[47.6,.757],
    [47.78,.801],[47.9,.879],[48.37,.982],[48.49,1.01],[48.54,1.047],
    [48.586,1.047],[48.604,.998],[49.41,.998],[49.492,1.034],[49.535,1.004],[49.535,0]],8,.924,rotation)
  b.lathe('shadow',x,0,z,[[51.317,0],[51.317,.966]],8,.721,rotation)
  b.lathe('sand',x,0,z,[[51.329,0],[51.329,.967],[51.412,1.002],[51.526,1.072],[51.653,1.087],[51.692,.953]],8,.347,rotation)
  const point=i=>[u+Math.sin((i-.5)*TAU/8)*.998,d+Math.cos((i-.5)*TAU/8)*.998]
  for(let i=0;i<8;i++){
    const f=segment(point(i),point(i+1))
    const out=Math.sin(i*TAU/8)*u+Math.cos(i*TAU/8)*d
    if(out< -1.55)continue
    arch(b,f,0,f.w,0,.195,true)
    plate(b,'rosette',f,0,f.w,48.637,49.473,.041,1.063)
    b.ring('sand',f,f.w/2,49.068,.064,.277,.019,12,.613)
    const layers=[[46.783,.215],[47.381,.683],[47.624,.793],[47.921,.917],[48.344,1.032],[48.548,1.088],[48.596,1.078]]
    b.grid('photo',2,layers.length-1,(s,t,p,j)=>{
      const [h,m]=layers[j]
      const a=point(i),c=point(i+1)
      return world(u+(mix(a[0],c[0],s)-u)*m,h,d+(mix(a[1],c[1],s)-d)*m)
    },(s,t)=>tex('boss',s,t),1.22)
  }
}

export function gallery(b){
  for(const [y,top,u,d]of [[46.713,47.731,4.693,4.53],[47.712,48.726,5.034,4.834],[51.461,51.654,5.086,4.945]]){
    b.prism('limestone',world,-u-.106,u-.043,y,top,-d-.098,d,y>50?.105:.389)
  }
  b.face('shadow',world(-5.195,51.443,-5.046),world(-5.195,51.443,4.947),world(5.046,51.443,4.947),world(5.046,51.443,-5.046),.714)
  for(let i=0;i<4;i++)facade(b,i)
  for(const corner of corners)turret(b,corner)
}
