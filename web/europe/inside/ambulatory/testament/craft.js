// Sections of V21 in metres, seen facing the glass from the ambulatory.
// The projected breadth of each post includes the dark rebate on its sides.
import opening from '../opening.json' with {type:'json'}
import {line,tau} from '../../stone.js'
export const pitch=opening.width/12, step=1.168
export const axis=i=>(i-6)*pitch
export const stone=0x75665a, warm=0x8f7d6a, dark=0x494039
export const steel=0x3a3331

export function curve(points,n=9){
  // One initial point followed by the control points of cubic segments.
  const path=[points[0]]
  for(let i=1;i<points.length;i+=3){
    const [a,b,c,d]=points.slice(i-1,i+3)
    for(let j=1;j<=n;j++){
      const t=j/n,s=1-t
      path.push(a.map((x,h)=>s*s*s*x+3*s*s*t*b[h]+3*s*t*t*c[h]+t*t*t*d[h]))
    }
  }
  return path
}
export const loop=(x,y,r,n=20)=>line(n,t=>[x+r*Math.cos(t*tau),y+r*Math.sin(t*tau)])

// The broad arrises, shadow groove and narrow central bead are separate
// facets. A rear wall of equal width would undo the measured oblique reveal.
const sections={
  chamfer:[[-1,0,.51],[-1,.66,.61],[-.68,.91,.94],[-.36,.78,.58],[0,1,1.23],[.36,.78,.58],[.68,.91,.94],[1,.66,.61],[1,0,.51]],
  shaft:[[-1,0,.49],[-1,.84,.63],[-.77,.88,.93],[-.62,1,1.11],[-.48,.71,.59],[-.35,.69,.46],[-.18,.96,.85],
    [0,1.13,1.15],[.18,.96,.85],[.35,.69,.46],[.48,.71,.59],[.62,1,1.11],[.77,.88,.93],[1,.84,.63],[1,0,.49]],
  fillet:[[-1,0,.48],[-1,.64,.58],[0,1,1],[1,.64,.58],[1,0,.48]],
  strap:[[-1,0,.46],[-1,.94,.61],[-.78,1,1],[.78,1,1],[1,.94,.61],[1,0,.46]]
}
export function builder(k,point,glass){
  const xyz=(s,y,d=0)=>point(s,y+opening.sill,glass+d)
  const mould=(path,width,depth,tint=stone,section='chamfer',material='stone',start=-.002)=>{
    const last=path.length-1
    const closed=Math.hypot(path[last][0]-path[0][0],path[last][1]-path[0][1])<.0001
    const profile=sections[section]
    let arc=0
    const normals=path.map(([x,y],i)=>{
      const a=path[i?i-1:closed?last-1:0]
      const b=path[i<last?i+1:closed?1:last]
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(i)arc+=Math.hypot(x-a[0],y-a[1])
      return [(b[1]-a[1])/l,(a[0]-b[0])/l,arc]
    })
    k.grid(material,profile.length-1,last,(u,v)=>{
      const i=Math.round(last*v)
      const [a,b,r]=normals[i],[x,y]=path[i]
      const [s,t,gain]=profile[Math.round(u*(profile.length-1))]
      const f=s*width*.5
      return [...xyz(x+a*f,y+b*f,start+t*(depth-start)),.31*x+u*width*.42,(path[0][1]+r)/3.23,gain]
    },tint)
  }
  const fine=(points,width=.054,d=.074,tint=stone)=>mould(points,width,d,tint,'fillet')
  const ball=(x,y,z,r,c=warm)=>{
    k.grid('stone',8,5,(u,v)=>{
      const s=Math.sin((v-.5)*Math.PI),t=Math.sqrt(1-s*s)
      return [...xyz(x+r*Math.cos(tau*u)*t,y+r*s,z+r*Math.sin(tau*u)*t),u*r,v*r,.66+.42*t]
    },c)
  }
  return {mould,fine,ball,xyz,k}
}
