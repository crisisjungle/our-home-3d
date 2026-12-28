import {upperPortal,unproject} from './southCrown.js'
import data from './vestry.json'
import zMap from './vestry.bin'
import {wall} from './wall.js'
// The grid includes the negative spaces between the stone shafts. Only
// triangles with all three vertices on the object are emitted. Close
// EVERY exposed edge back to the wall, also inside the narrow cusps.
function sculpture(k,m,part){
  const {W,H,l,r,t,b,uv,offset}=data[part]
  const depth=(i,j)=>i<0||i>=W||j<0||j>=H?0:zMap[offset+j*W+i]/400
  const south=part==='S'
  const coord=(i,j,d=depth(i,j))=>{
    const x=l+i*(r-l)/(W-1),y=b+j*(t-b)/(H-1)
    if(!south)return m.point(x,y,d)
    const [u,v]=unproject(x,y,depth(i,j)||.235)
    return m.point(u,v,d)
  }
  k.grid('vestry',W-1,H-1,(s,v)=>{
    const i=Math.round(s*(W-1)),j=Math.round(v*(H-1)),d=depth(i,j)
    return [...coord(i,j,d),uv[0]+uv[2]*s,uv[1]+uv[3]*v*(south?(t-b)/(data.S.top-b):1),d?1:0]
  },0xffffff,true)
  function close(i,j,a,c){
    k.quad('stone',coord(a,c),coord(i,j),coord(i,j,-.008),coord(a,c,-.008),south?0xad9582:0x827369,
      Math.hypot(a-i,c-j)*.013,.24,i*.012,j*.012)
  }
  for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
    if(!depth(i,j)||!depth(i+1,j+1))continue
    const p=depth(i+1,j)>0,q=depth(i,j+1)>0
    if(p){
      if(!depth(i,j-1))close(i,j,i+1,j)
      if(!depth(i+2,j+1))close(i+1,j,i+1,j+1)
      if(!q)close(i+1,j+1,i,j)
    }
    if(q){
      if(!depth(i+1,j+2))close(i+1,j+1,i,j+1)
      if(!depth(i-1,j))close(i,j+1,i,j)
      if(!p)close(i,j,i+1,j+1)
    }
  }
}
function jambs(k,m,north){
  // The frame is only as wide as the lintel. Photograph 4364 shows
  // the narrow timber threshold below the seven quatrefoils.
  const {box,rod}=m
  const w=north?.547:.532,h=north?2.04:2.031,b=north?1.049:1.086
  box('oak',0,0,.024,w*2+.106,h+.052,.06,0x1e1818)
  const count=9
  for(let i=0;i<count;i++){
    const p=(i-(count-1)/2)*2*w/count
    box('oak',p,.017,.071,2*w/count-.002,h-.02,.057,i%2?0x39271c:0x402d24)
  }
  box('oak',0,h-.049,.088,2*w,.053,.068,0x241810)
  for(const sign of [-1,1]){
    const u=(b+w)*sign/2
    const d=north?.239:.311
    const step=(base,height,width,level,tint)=>{
      box('stone',u,base,level/2,b-w+width,height,level,tint)
    }
    step(0,.145,.045,d+.042,0x84715e)
    step(.145,1.849,0,d,0xb2a08a)
    step(1.976,.078,.024,d+.022,0xb4a498)
    for(const [off,r] of [[.031,.019],[.072,.023],[b-w-.02,.027]])
      rod('stone',[[sign*(w+off),.108,d],[sign*(w+off),2.018,d]],r,0xbeac93,6)
    for(const y of [.152,1.947,1.985,2.021])
      rod('stone',[[w*sign,y,d+.014],[b*sign,y,d+.014]],.015,0xc3b199,6)
  }
}
export function portal(k,s){
  const north=s<0
  const m=wall(k,north?123.76:123.812,s)
  jambs(k,m,north)
  sculpture(k,m,north?'N':'S')
  if(!north)upperPortal(k,m)
}
