import {axes} from './skin.js'
import {courtPoint} from './court.js'

// One cast cover and the nearby small shutoff lids in Bricks scene 1.
// Fourteen open apertures alternate around two solid lifting tabs.
// Only their bearings and silhouette are observed. The crest and the
// fine anti-skid teeth are simplified reliefs, down to a few millimetres.
const {W5}=axes
const axis=-.121,step=Math.PI/8
const dark=[.032,.029,.027],lip=[.147,.133,.123],iron=[.085,.073,.069],light=[.228,.206,.179]
export const services=[[1101,658,.406],[1235,726,.097],[1599,636,.071],[1582,680,.138]].map(([i,j,r])=>{
  const [x,z]=W5.plan(i/144,j/144)
  return {x,z,r,y:courtPoint(x,z)}
})
function place({x,z,r}){
  const map=(u,v,h)=>{
    const a=axis+Math.atan2(v,u),d=Math.hypot(u,v),along=d*Math.cos(a),side=d*Math.sin(a)
    const X=x+W5.dx*along-W5.dz*side,Z=z+W5.dz*along+W5.dx*side
    const y=courtPoint(X,Z)
    if(!Number.isFinite(y))throw Error('Cihelná cover outside the street')
    return [X,y+h,Z]
  }
  const polar=(r,a,h)=>map(r*Math.cos(a),r*Math.sin(a),h)
  return {map,polar}
}
function hatch(b,s,ink){
  const {map,polar}=place(s)
  const face=(...args)=>b.face('casting',...args)
  const ring=(lo,hi,h,tone,l=.0,span=Math.PI*2,n=64,y=h)=>{
    b.grid('casting',n,1,(u,v)=>polar(lo+v*(hi-lo),l+span*u,h+(y-h)*v),null,tone)
  }
  const rectangle=(a,c,v,w,h,col)=>{
    face(map(a,v,h),map(c,v,h),map(c,w,h),map(a,w,h),col)
  }
  const disk=(x,z,r,h,col,n)=>{
    b.grid('casting',n,1,(u,v)=>map(x+v*r*Math.cos(u*2*Math.PI),z+v*r*Math.sin(u*2*Math.PI),h),null,col)
  }
  const r=s.r
  if(r<.2){
    ring(0,r,.007,dark,0,2*Math.PI,24)
    ring(.719*r,.91*r,.01,lip,0,2*Math.PI,24)
    ring(0,r*.669,.012,iron,0,2*Math.PI,24)
    rectangle(-r*.338,r*.338,-r*.056,r*.056,.016,light)
    for(const sign of [-1,1])disk(0,sign*r*.427,.008,.017,dark,7)
    return
  }
  ring(0,r,.004,dark)
  ring(.363,r-.006,.008,lip)
  ring(.359,.365,.011,dark)
  ring(.316,.359,.009,iron)
  ring(.307,.315,.013,light)
  ring(.223,.306,.008,iron)
  ring(.217,.224,.011,light)
  ring(.156,.217,.009,lip)
  ring(.0,.155,.008,iron)
  for(let i=0;i<80;i++){
    const a=i*Math.PI*.025
    ring(.336,.369,.013,lip,a,.047,2)
    ring(.368,.375,.012,iron,a,.031,2)
  }
  for(let i=0;i<16;i++){
    const t=i*step
    ring(.231,.297,.013,lip,t-.164,.328,6)
    const x=Math.cos(t),z=Math.sin(t)
    if(i%8===4){
      ring(.227,.302,.016,dark,t-.043,.086,4)
      ring(.246,.268,.02,light,t-.071,.142,4)
    }else{
      disk(x*.251,z*.251,.022,.017,iron,12)
      disk(x*.251,z*.251,.016,.018,[.005,.004,.005],12)
    }
    for(const a of [t-.09,t,t+.09])disk(.282*Math.cos(a),.282*Math.sin(a),.007,.018,iron,6)
  }
  ink(b,polar)
  // Shield outline, three castle turrets and central arched gate.
  const panel=(r,h,col)=>{
    const row=[[-r,-.151],[r,-.151],[r,.024]]
    for(let i=1;i<=14;i++)row.push([r*Math.cos(i*Math.PI/14),.024+r*Math.sin(i*Math.PI/14)])
    for(let i=1;i<row.length-1;i++)face(map(...row[0],h),map(...row[i],h),map(...row[i+1],h),null,col)
  }
  panel(.135,.014,light)
  panel(.123,.015,iron)
  for(const x of [-.077,0,.077]){
    const y=x===0?-.128:-.107
    rectangle(x-.023,x+.023,y,.016,.018,lip)
    for(const j of [-1,0,1])rectangle(x+.019*j-.006,x+.019*j+.006,y-.017,y,.019,light)
    for(const j of [-1,1])rectangle(x+.011*j-.004,x+.011*j+.004,y+.017,y+.057,.021,dark)
  }
  rectangle(-.126,.126,.002,.014,.019,light)
  disk(0,.066,.047,.018,dark,12)
  rectangle(-.047,.047,.065,.112,.019,dark)
  for(let i=-2;i<3;i++)rectangle(.015*i-.002,.015*i+.002,.044,.094,.023,light)
  for(let j=0;j<3;j++)rectangle(-.034,.034,.055+j*.016,.059+j*.016,.024,lip)
}
export function ironwork(b,ink){
  for(const s of services)hatch(b,s,ink)
}
