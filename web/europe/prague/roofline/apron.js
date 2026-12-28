import {frame,lerp,dist} from '../vitus/mesh.js'
import {shade} from './slopes.js'
import measured from './forefield.json' with {type:'json'}
export const zinc=shade(0x827e73),tarnish=shade(0x403939),edgeRed=shade(0x9c432c)
export const trim=shade(0x4c2822),slate=shade(0x676565),terracotta=shade(0xb75c42)
export const porcelain=(s,t)=>[(s-1148)/772,(t-1934)/954]
export const july=(s,t)=>[2+s/1904,(t-1970)/1054]
export const tint=(rgb,k)=>rgb.map(a=>a*k)
export const sub=(p,q)=>p.map((v,i)=>v-q[i])
export const plus=(p,v)=>p.map((x,i)=>x+v[i])
export const mv=(p,d)=>[p[0],p[1]+d,p[2]]
export const axes=measured.axes.map(v=>frame(...v))
export function local(f,p){
  const x=p[0]-f.a[0],z=p[2]-f.a[1]
  return [x*f.dx+z*f.dz,z*f.dx-x*f.dz,p[1]]
}
// A fired ridge cap follows the line through the measured knuckles.
// The butt joints are slightly raised rings, not painted tile outlines.
export function spine(b,path,r=.063,pitch=.347){
  for(let k=1;k<path.length;k++){
    const a=path[k-1],c=path[k]
    const n=Math.max(1,Math.round(dist(a,c)/pitch))
    b.line('trim',a,c,r,9,terracotta)
    for(let j=0;j<n;j++){
      const u=j/n
      b.line('trim',lerp(a,c,u),lerp(a,c,u+.084/n),r*1.087,8,edgeRed)
    }
  }
}
