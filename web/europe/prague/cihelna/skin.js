import {frame,lerp,mix} from '../vitus/mesh.js'
import atlas from './atlas.json'
import park from './park.json'

export const axes=Object.fromEntries(Object.entries({...atlas.axes,...park.axes}).map(([k,v])=>[k,frame(...v)]))
export const iron=[.059,.05,.042],lead=[.16,.176,.189],clay=[.47,.138,.059]
export const timber=[.19,.081,.036],oak=[.275,.128,.053],chalk=[.614,.548,.424]
export const plaster=[.732,.685,.58],sill=[.49,.429,.35],ash=[.31,.293,.264]
export const glass=[.041,.058,.081],shadow=[.043,.031,.023]
export const local=(f,[x,,z])=>[(x-f.a[0])*f.dx+(z-f.a[1])*f.dz,(z-f.a[1])*f.dx-(x-f.a[0])*f.dz]
export function uv(key,u,v){
  const sheet=park.patches[key]?park:atlas
  const [x,y,w,h,swap,a,c,b,d]=sheet.patches[key]
  const s=Math.max(0,Math.min(1,(u-a)/(b-a)))*(w-1)
  const t=Math.max(0,Math.min(1,(v-c)/(d-c)))*(h-1)
  return [(x+.5+(swap?t:s))/sheet.width,(y+.5+(swap?s:t))/sheet.height]
}
export function face(b,k,pts,shade=1){
  const f=axes[k]
  const coords=pts.map(p=>uv(k,local(f,p)[0],p[1]))
  b.face(park.patches[k]?'parkWall':'surface',pts[0],pts[1],pts[2],pts[3],shade,coords)
}
export function panel(b,k,a,c,lo,hi,d=0,shade=1){
  const f=axes[k]
  face(b,k,[f(a,lo,d),f(c,lo,d),f(c,hi,d),f(a,hi,d)],shade)
}
export function tiles(b,k,pts,shade=1){
  b.face(park.patches[k]?'parkTile':'tile',pts[0],pts[1],pts[2],pts[3],shade,pts.map(([x,,z])=>uv(k,x,z)))
}
export function flashing(b,f,a,c,h,y,d,z,color=lead){
  b.face('solid',f(a,h,d),f(c,h,d),f(c,y,z),f(a,y,z),color)
}
export function caps(b,p,q,r=.099,material=clay){
  const u=frame([p[0],p[2]],[q[0],q[2]])
  const n=Math.max(1,Math.round(Math.hypot(u.w,q[1]-p[1])/.349))
  const length=u.w/n
  for(let i=0;i<n;i++){
    const l=i*length
    b.grid('solid',6,1,(s,t)=>{
      const a=(s-.5)*3.92,x=l+t*(length+.012)
      const radius=r*(1.04-.113*t)
      return u(x,mix(p[1],q[1],x/u.w)+radius*Math.cos(a)-.009,radius*Math.sin(a))
    },null,material)
  }
}
export function gutter(b,f,a,c,y,d,r=.097){
  b.grid('solid',7,1,(u,v)=>f(mix(a,c,v),y-r*Math.sin(Math.PI*u),d-r*Math.cos(Math.PI*u)),null,lead)
  const n=Math.ceil((c-a)/1.02)
  for(let j=0;j<n;j++){
    const u=mix(a,c,(j+.5)/n)
    b.prism('solid',f,u-.014,u+.014,y-.106,y-.073,d-.194,d+.065,iron)
  }
  b.line('solid',f(a,y,d+r),f(c,y,d+r),.012,6,ash)
}
export function pipe(b,f,u,y,foot,d,side=0){
  const a=f(u,y,d),p=f(u,y-.207,d),q=f(u,y-.578,d+side)
  const v=f(u,foot+.123,d+side)
  b.lathe('solid',...a,[[-.213,.061],[-.093,.124],[-.02,.123],[0,.147]],10,lead)
  b.rail('solid',[p,q,v,f(u,foot,d+side+.144)],.064,8,lead)
  for(let t=y-1;t>foot;t-=1.901){
    const [x,,z]=lerp(q,v,(q[1]-t)/(q[1]-v[1]))
    b.post('solid',x,z,.076,t-.021,t+.021,8,iron)
  }
}
