// The second atlas belongs only to San Raffaele. Its cameras live in the
// local coordinate system of the façade. Never project a street photograph
// over the whole building. The portals, returns, shafts and figures have
// independent surfaces and separately chosen source views.
import meta from './raffaele.json' with {type:'json'}
import {tone} from './stone.js'

const CARVED=18
const clamp=x=>Math.min(1,Math.max(0,x))
const white=0xffffff
export const joint=0x847466,sand=0xc59e83,buff=0xcab498,milk=0xe1d5bd,rust=0xaa795e
const edge=meta.size
const areas={}
for(const [k,[x,y,w,h]] of Object.entries(meta.patch)){
  areas[k]=[(x+.5)/edge[0],1-(y+h-.5)/edge[1],(w-1)/edge[0],(h-1)/edge[1]]
}
const basis=[[0,0],[1,0],[1,1],[0,1]]
function uv(name,[x,y]){
  const [a,b,w,h]=areas[name]
  return [a+w*clamp(x),b+h*clamp(y)]
}
function drape(s,[x,y,z]){
  const {m,o,c,k,f,rect:r}=s
  x-=o[0];y-=o[1];z-=o[2]
  const d=m[6]*x+m[7]*y+m[8]*z
  const u=(m[0]*x+m[1]*y+m[2]*z)/d,v=(m[3]*x+m[4]*y+m[5]*z)/d
  const R=u*u+v*v
  let a=R,l=1
  for(let i=0;i<4;i++){
    l=1+a*(k[0]+a*k[1])
    a=R*l*l
  }
  return [(c[0]+u*l*f-r[0])/(r[2]-r[0]),(r[3]-c[1]-v*l*f)/(r[3]-r[1])]
}
export function tile(f,name,pts,st=basis,shade=null,tint=white){
  f.q(pts,null,tint,CARVED,st.map(p=>uv(name,p)),shade)
}
export function photo(f,name,pts,shade=null,tint=white){
  const s=meta.source[name]
  tile(f,name,pts,pts.map(p=>drape(s,p)),shade,tint)
}
export function plaque(f,name,a,b,y,h,z,tint=white,shade=null,window=null){
  const [u,v,r,s]=window||[0,0,1,1]
  tile(f,name,[[a,y,z],[b,y,z],[b,h,z],[a,h,z]],[[u,v],[r,v],[r,s],[u,s]],shade,tint)
}
export function face(f,name,a,b,y,h,z,u=1,v=1,tint=white){
  if(!f.detail)u=v=1
  for(let i=0;i<u;i++){
    const l=a+(b-a)*i/u,r=a+(b-a)*(i+1)/u
    for(let j=0;j<v;j++){
      const d=y+(h-y)*j/v,e=y+(h-y)*(j+1)/v
      photo(f,name,[[l,d,z],[r,d,z],[r,e,z],[l,e,z]],null,tint)
    }
  }
}
export function mould(f,x,w,y1,y2,z1,z2,col=milk,patch=null){
  if(!patch){
    f.block(x-w,x+w,y1,y2,z1,z2,col)
    return
  }
  f.block(x-w,x+w,y1,y2,z1,z2-.007,col)
  plaque(f,patch,x-w,x+w,y1,y2,z2)
}
export function stock(f,x,r,back,slices,col=buff){
  // Sections in pairs of [height, front, optional profile width].
  // Bevels are joined, with the underside kept darker.
  for(let j=1;j<slices.length;j++){
    const [y,z,w=r]=slices[j-1],[h,v,q=r]=slices[j]
    const A=[x-w,y,z],B=[x+w,y,z],C=[x+q,h,v],D=[x-q,h,v]
    f.q([A,B,C,D],null,v-z>.002?tone(col,.74):col)
    if(h>y){
      f.q([[x-w,y,back],A,D,[x-q,h,back]],null,tone(col,.84))
      f.q([B,[x+w,y,back],[x+q,h,back],C],null,tone(col,.84))
    }
  }
}
export function track(f,a,b,r,col,n=6){
  // A round fitting between arbitrary points, including the stair handrail.
  const [x,y,z]=a,[i,j,k]=b
  const dx=i-x,dy=j-y,dz=k-z,l=Math.hypot(dx,dy,dz)
  if(l<.00001)return
  const u=Math.hypot(dx,dz)
  const A=u>1e-5?[dz/u,0,-dx/u]:[1,0,0]
  const B=[dy*A[2]/l,(dz*A[0]-dx*A[2])/l,-dy*A[0]/l]
  const v=(p,s)=>p.map((a,j)=>a+r*(Math.cos(s)*A[j]+Math.sin(s)*B[j]))
  for(let i=0;i<n;i++){
    const s=Math.PI*2*i/n,t=Math.PI*2*(i+1)/n
    f.q([v(a,s),v(a,t),v(b,t),v(b,s)],null,col)
  }
}
