import {frame} from '../vitus/mesh.js'
import {courtPoint} from './court.js'
import corner from './corner.json'

// Wheel contacts measured in sw31 and sw37. The two views are different
// days. Retain the empty bays too. Distances are from the plaster line.
// Front/rear glass breaks use fractions of half length in the fleet mesh.
const outline={
  hatch:[.447,.118,-.647,-.899,.627,2.54/3.99],
  estate:[.437,.094,-.591,-.829,.651,2.75/4.8],
  wagon:[.438,.119,-.632,-.934,.59,.588],
  saloon:[.438,.137,-.398,-.803,.615,.604],
  cross:[.46,.122,-.543,-.856,.626,.599]
}
const lineup=[
  ['brickSwan','hatch',10.897,2.707,3.99,1.75,1.47,.31,'bcbdbb','c3'],
  ['brickSwan','cross',15.863,2.784,4.51,1.817,1.57,.342,'e1ded8','rail'],
  ['brickSwan','saloon',27.371,2.706,4.644,1.813,1.406,.318,'352f30','midnight'],
  ['brickSwan','wagon',32.477,2.682,4.689,1.836,1.477,.325,'383734','rail'],
  ['brickSwanDay','estate',17.01,2.527,4.8,1.84,1.48,.338,'f0eee1','rail mazda'],
  ['brickSwanDay','wagon',34.653,2.489,4.697,1.846,1.515,.334,'49443c','rail']
]
const f=frame(...corner.eave.slice(1).map(i=>[corner.point[i][0],corner.point[i][2]]))
export const parkedSwan=lineup.map(([ref,p,along,depth,l,w,h,radius,paint,flags],i)=>{
  const [x,z]=f.plan(along,depth-.378),shape=outline[p]
  const yaw=Math.atan2(f.dz,f.dx),wheel=l*shape[5]*.5,tread=w*.435
  const feet=[]
  for(const a of [-1,1])for(const d of [-1,1]){
    const at=f.plan(along+a*wheel,depth-.378+d*tread)
    const ground=courtPoint(...at)
    if(!Number.isFinite(ground))throw Error('Cihelná wheel off road')
    feet.push([ground,a,d])
  }
  const level=feet.reduce((s,[y])=>s+y*.25,0)
  const pitch=feet.reduce((s,[y,a])=>s+y*a*.25/wheel,0)
  const roll=feet.reduce((s,[y,,d])=>s+y*d*.25/tread,0)
  return {p:p==='estate'?'wagon':p,tag:'Cihelná '+i,ref,flags,shape,paint,
    pose:[x,z,yaw,l,w,h,radius,level,pitch,roll],slot:along>15.8?9:8}
})

// Side windows reflect the facing houses. Use the same two local
// directions as the windows above them, with a separate zenith fallback.
export const streetPaint=`
  vec2 axis=vec2(.0275685,-.99961992);
  float side=-dot(bounced.xz,axis);
  float front=dot(bounced.xz,vec2(.99961992,.0275685));
  float k=1.;
  if(abs(side)>front){
    k+=sign(side);
    float next=-front*sign(side);
    front=abs(side);
    side=next;
  }
  vec2 st=vec2(.5)+vec2(side,-bounced.y)*(.482844/max(.01,front));
  vec2 cell=vec2(k+3.,paint.y);
  vec2 uv=(cell+clamp(st,.006,.994))/vec2(6.,10.);
  vec3 trim=mix(vec3(.088,.073,.051),vec3(.411,.528,.632),smoothstep(.07,.592,bounced.y));
  float border=1.-smoothstep(.374,.495,abs(st.y-.5));
  vec3 lookup=mix(trim,texture2D(streetView,uv).rgb,border*smoothstep(.014,.117,front));
`
