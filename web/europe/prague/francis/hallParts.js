import {mix} from '../vitus/mesh.js'
import {atlas,cuts} from './inside/index.js'
export const rect=(u,y,v)=>[u,y,v]
export const sheet=(key,s,t)=>{
  const [x,y,w,h]=cuts[key]
  return [(x+.5+(w-1)*s)/atlas[0],1-(y+.5+(h-1)*t)/atlas[1]]
}
export const skin=(key,flip=false)=>(s,t)=>sheet(key,flip?1-s:s,1-t)
export function image(b,k,f,u,v,y,h,d=0,tint=1,n=1,m=1,flip=false){
  b.grid('panels',n,m,(s,t)=>f(mix(u,v,s),mix(y,h,t),d),skin(k,flip),tint)
}
// A section following an entire room wall or the face of a pilaster.
// Each return closes into the backing to avoid cracks in oblique views.
export function profile(b,k,f,u,v,section,d=0,tint=1,finish=null){
  const n=section.length-1
  const at=(s,j)=>(s?v:u)+(s?1:-1)*(section[j][2]||0)
  if(finish){
    const spans=Math.max(2,Math.round((v-u)/.923))
    b.grid('panels',spans,n,(s,t,i,j)=>f(mix(at(0,j),at(1,j),s),section[j][0],section[j][1]),
      (s,t,p,i,j)=>sheet(finish,i%2,section[j][3]),tint)
  }else{
    b.grid(k,1,n,(s,t,i,j)=>f(at(s,j),section[j][0],section[j][1]),
      (s,t,p,i,j)=>[at(s,j)/2.5,p[1]/3.4],tint)
  }
  for(const side of [0,1]){
    b.grid(k,1,n,(s,t,i,j)=>f(at(side,j),section[j][0],mix(d,section[j][1],s)),
      (s,t,p)=>[s*.43,p[1]/4],tint*.778)
    const j=side*n
    b.grid(k,1,1,(s,t)=>f(at(s,j),section[j][0],mix(d,section[j][1],t)),
      (s,t,p)=>[at(s,j)*.333,t*.231],tint*(side?.949:.608))
  }
}
export function curve(n,fn){
  return Array.from({length:n+1},(_,j)=>fn(j/n))
}
export function bead(b,k,p,r,tint=1,sy=1){
  b.lathe(k,...p,[[ -r*sy,.001],[-.71*r*sy,.706*r],[0,r],[.71*r*sy,.706*r],[r*sy,.001]],8,tint)
}
