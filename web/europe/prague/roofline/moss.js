// 48/14 looking from the bridge tower. The slope is a shallow set of
// transverse curves through the 34 mm survey. Keep the party lines tied
// to the old cadastral model and return the new ridge into its back slope.
import {frame,mix} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import fit from './moss.json' with {type:'json'}

const pitch=fit.course
export const rake=fit.rise
const ridge=frame([-386.15,-108.6],[-380.7,-107.5])
const soot=shade(0x342b29),clay=shade(0x964d32),lip=shade(0x767878)
const zinc=shade(0x595754),tie=shade(0x78422f),lime=shade(0xe1b89c)
export const mossUV=(x,y,n=4)=>[n+x/1536,y/1024]
export const augustUV=(x,y,n)=>mossUV(776+x-1160,208+y-2266,n)
export function coords48(x,z){
  const a=x+386.15,b=z+108.6
  return [a*ridge.dx+b*ridge.dz,b*ridge.dx-a*ridge.dz]
}
export function pitch48(u,d){
  const x=u-3.625
  let i=1
  while(i<pitch.length-1&&d>pitch[i][0])i++
  const h=([,a,b,c])=>a+x*(b+c*x)
  const A=pitch[i-1],B=pitch[i]
  return mix(h(A),h(B),(d-A[0])/(B[0]-A[0]))
}
export const height48=(x,z)=>pitch48(...coords48(x,z))
const west=d=>.615*d/9.363
const east=d=>d<.753?mix(6.835,6.885,d/.753):
  d<3.733?mix(6.885,7.028,(d-.753)/2.98):mix(7.028,7.519,(d-3.733)/6.226)
const at=(u,d,off=0)=>ridge(u,pitch48(u,d)+off,d)
// Edge of the drip, before the gutter. Survey places it .4 m inside
// the original 2009 street line. The photographed zinc has a second rim.
const end=u=>8.771+u*.0868
function side(u){
  let d=8.7
  for(let i=0;i<4;i++)d=end(mix(west(d),east(d),u))
  return d
}
function site(s,t,z=0){
  const d=side(s)*t
  return at(mix(west(d),east(d),s),d,z)
}
const weather=([x,,z])=>{
  const [u,d]=coords48(x,z)
  return mossUV(Math.max(5,u*100),Math.max(3,(d-.083*u)*100))
}
export function roof48(b){
  b.grid('hearth',26,40,(s,t)=>site(1-s,t),(_,__,p)=>weather(p),[1.29,1.245,1.196])
  const back=(s,t)=>ridge(mix(.011,6.832,s)-t*.084,
    mix(pitch48(s*6.835,0),mix(26.51,26.72,s),t),-t*.994)
  b.grid('hearth',18,6,back,(_,__,[x,,z])=>
    [2+((x+466)/.034-2028)/1536,((z+153)/.034-912)/1024],1.014)
  for(let i=0;i<24;i++){
    const t=i/24
    b.line('trim',site(t,0,.012),site(t+1/24,0,.012),.076,7,clay)
    b.line('trim',site(t,0,.014),site(t+.003,0,.014),.082,7,tie)
  }
  for(const s of [0,1]){
    b.grid('trim',6,1,(u,v)=>{
      const [x,h,z]=back(s,u)
      return [x,h-.8*v,z]
    },null,lime)
    // Flashing covers the curved join to the straight 2009 gable.
    const join=(t,off=0,dx=0)=>{
      const d=t*side(s),u=(s?east:west)(d)
      return ridge(u+dx,pitch48(u,d)+off,d)
    }
    b.grid('trim',40,1,(t,v)=>{
      const d=t*side(s)
      const old=s?(d<=3.733?27.17-d*.528:25.2-(d-3.733)*.5316):26.94-d*.52975
      const p=join(t,0,s?.011:-.011)
      if(v)p[1]=old-.089
      return p
    },null,s?lime:zinc)
    const strip=(t,v)=>join(t,.03,(s?1:-1)*mix(-.075,.058,v))
    b.grid('trim',40,1,strip,null,zinc)
    b.grid('trim',40,1,(t,v)=>join(t,.033-v*.099,s?.057:-.057),null,soot)
    b.rail('trim',Array.from({length:41},(_,j)=>strip(j/40,1)),.014,5,lip)
  }
  const drip=(s,y=0,d=0)=>{
    const D=side(s),u=mix(west(D),east(D),s)
    return ridge(u,pitch48(u,D)+y,D+d)
  }
  b.grid('trim',22,1,(s,t)=>drip(s,-.144*t),null,zinc)
  b.grid('trim',18,6,(s,t)=>drip(s,-.071-.079*Math.sin(t*Math.PI),.049-.087*Math.cos(t*Math.PI)),null,lip)
  for(const d of [-.038,.137]){
    b.rail('trim',Array.from({length:13},(_,i)=>drip(i/12,-.072,d)),.014,7,zinc)
  }
  for(let i=0;i<8;i++)b.rail('trim',Array.from({length:7},(_,j)=>drip((i+.37)/8,-.07-.087*Math.sin(j*Math.PI/6),.049-.093*Math.cos(j*Math.PI/6))),.014,5,soot)
  return guards(b)
}

function guards(b){
  // Three rows of small triangular clips at the eave, on V1. Do not
  // add clips under the dormers or on the side hidden behind the gable.
  let n=0
  for(const [y,centres]of [
    [713,[130,214,287,356,427,501,574,650,719]],
    [762,[164,240,313,385,456,528,601,672]],
    [786,[200,270,342,415,484,553,626,697]]
  ]){
    for(const x of centres){
      const u=x*.01,d=.083*u+6.04+(y*.01-6.04)/.951
      const a=at(u,d-.083,.013),c=at(u,d+.044,.011)
      b.line('trim',a,c,.006,4,tie)
      const p=at(u,d+.013,.081)
      b.line('trim',a,p,.006,4,tie)
      b.line('trim',p,c,.006,4,tie)
      n++
    }
  }
  return n
}

// A separate rounded lower edge and a downstand on each course. The
// cantilever is short (5–7 cm), with a 16 mm exposed clay edge. Both
// points and sampling coordinates are local to the actual valley.
const thickness=shade(0x663924)
export function courseEnd(b,at,uv,start,drop,n,offset,amplitude,light){
  const m=6*n
  const end=i=>{
    const local=((i+offset)%6-3)/3
    return Math.sqrt(1-local*local)
  }
  const coord=(s,t,i)=>mix(start,drop+amplitude*end(i),t)
  const line=(s,t,i)=>{
    const a=coord(s,t,i)
    const q=at(a,s)
    q[1]+=.002+.015*t
    return q
  }
  b.grid('hearth',m,1,line,(s,t,p,i)=>uv(Math.min(.996,coord(s,t,i)),s),light)
  b.grid('trim',m,1,(s,t,i)=>{
    const p=line(s,1,i)
    p[1]-=.016*t
    return p
  },null,thickness)
}
