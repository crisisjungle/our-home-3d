import {path} from './entry.js'

// Stay on the surveyed footpath through no. 604/14. Stop before the sculpted
// door and look up, never advance the camera through the closed door leaf.
const knots=[...path.slice(0,-1),[776.19,-127.433]]
const chain=[0]
for(const [i,a] of knots.entries()){
  const b=knots[i+1]
  if(b)chain.push(chain[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))
}
const length=chain.at(-1),slow=1.65
const point=s=>{
  let i=1
  while(i<chain.length-1&&s>chain[i])i++
  const a=knots[i-1],b=knots[i],u=(s-chain[i-1])/(chain[i]-chain[i-1])
  return [a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])]
}
const blend=(a,b,x)=>{
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
const duration=length/1.56+slow
export function tynWalk(city){
  const h=s=>city.ground(...point(Math.min(length,Math.max(0,s))))
  const floor=s=>(h(s-.195)+2*h(s-.094)+3*h(s)+2*h(s+.094)+h(s+.195))/9
  return {duration,camera(t){
    const left=duration-t
    const distance=t<slow?t*t/(2*slow):left<slow?length/1.56-left*left/(2*slow):t-slow*.5
    const d=distance*1.56
    const [x,z]=point(d)
    const y=floor(d)+1.63
    const [u,v]=point(d+4),[a,b]=point(d-1.18)
    const arrive=blend(36,46,d),step=blend(45,47.5,d)-blend(49.2,51,d)
    const pitch=.48*(1-blend(0,13,d))+.017+.25*arrive-.33*step+.48*blend(length-1.52,length,d)
    return {eye:[x,y,z],target:[x+u-a,y+Math.hypot(u-a,v-b)*Math.tan(pitch),z+v-b],fov:60+6*arrive}
  }}
}
