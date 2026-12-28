// Darafsh 183. A plain ivory diamond is let into one red shell
// motif. Its narrow red border is separate from the outer black fillet.
// Keep the rest of the aisle on the same polished, shadowed material.
import sizes from './sizes.json' with {type:'json'}
const {tx,mark,tile,tileD}=sizes.p
const X=83.2-tx,Z=38.4-mark
const mix=(a,b,t)=>a.map((n,i)=>n+t*(b[i]-n))
const turn=(a,b)=>[[0,-b],[a,0],[0,b],[-a,0]]
const ring=turn(.55,.531),red=turn(.493,.468),centre=turn(.457,.436)
const w=.737,box=turn(w,w)
const paving=(x,z)=>[.25+z/(2*tileD),.75+x/(2*tile)]
// Plain and red pieces of the already calibrated nave marble atlas.
const limestone=(x,z)=>[(418+30*x)/1280,1-(1034+30*z)/1280]
const jasper=(x,z)=>[(282+23*x)/1280,1-(1236+23*z)/1280]

export function mediciFloor(k,x,z,tint){
  const piece=(a,b,c,d,tex=paving)=>k.grid('floor',1,1,(u,v)=>{
    // Positive z followed by positive x gives a floor-facing normal.
    const [l,r]=mix(mix(a,b,v),mix(d,c,v),u)
    return [X+l,0,Z+r,...tex(l,r)]
  },tint)
  const left=x.lo-X,right=x.hi-X,back=z.lo-Z,front=z.hi-Z
  for(const [l,r,s,t]of [[left,-w,back,front],[w,right,back,front],[-w,w,back,-w],[-w,w,w,front]]){
    piece([l,s],[r,s],[r,t],[l,t])
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4,corner=box[i].map((n,l)=>n+box[j][l])
    const middle=mix(ring[i],ring[j],.5)
    piece(box[i],corner,middle,ring[i])
    piece(corner,box[j],ring[j],middle)
    piece(ring[i],ring[j],red[j],red[i],limestone)
    piece(red[i],red[j],centre[j],centre[i],jasper)
  }
  piece(...centre,limestone)
}
