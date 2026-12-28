// Local church coordinates. Depth d is positive into the nave (-Z).
// Heights in the hall are above the upper entrance sill.
import map from './sanctuary.json' with {type:'json'}
import {tone} from './stone.js'
export {mould,stock,track} from './carving.js'
export const paint=19,day=20,marble=21,candle=22,wood=23
export const chalk=0xf4e6ce,cream=0xdfd1b5,ash=0xb6a692,grey=0xa69582,coffer=0xcbb079,
 gild=0xd9ad60,oak=0x613921,bronze=0x674b2d,brown=0x492919,umber=0x272120
export const aisle=3.46,bay=3.597,end=20.109,rear=26.791,start=end-5*bay,drum=7.807
export const axis=j=>start+j*bay
export const white=0xffffff
const rect={}
const unit=[[0,0],[1,0],[1,1],[0,1]]
for(const [key,[x,y,w,h]] of Object.entries(map.patch)){
  const [W,H]=map.size
  rect[key]=[(x+.5)/W,1-(y+h-.5)/H,(w-1)/W,(h-1)/H]
}
export function surface(f,k,points,uv=unit,shade=null,col=white,kind=paint){
  const [a,b,w,h]=rect[k]
  f.q(points,null,col,kind,uv.map(([u,v])=>[a+u*w,b+v*h]),shade)
}
export function panel(f,k,a,b,y,h,z,amount=1,tint=white,kind=paint,sub=null){
  const [l,d,r,t]=sub||[0,0,1,1]
  const shade=Array.isArray(amount)?amount:[amount,amount,amount,amount]
  surface(f,k,[[a,y,z],[b,y,z],[b,h,z],[a,h,z]],[[l,d],[r,d],[r,t],[l,t]],shade,tint,kind)
}
export function rim(f,k,x,w,y,h,back,z,col=ash,amp=1){
  if(!k){f.block(x-w,x+w,y,h,back,z,col);return}
  f.block(x-w,x+w,y,h,back,z-.005,col)
  panel(f,k,x-w,x+w,y,h,z,amp)
}
export function side(f,s,x,d,w=2){
  return f.child(s*x,-d-s*w/2,s*x,-d+s*w/2)
}
export function canvas(f,k,x,w,y,h,z,frame=gild,a=.066,amp=1){
  rim(f,null,x,w+a,y-a,y+h+a,z-.066,z+.019,brown)
  for(const b of [-1,1]){
    const u=x+b*(w+a*.45)
    rim(f,null,u,a*.53,y-a,y+h+a,z,z+.071,frame)
    rim(f,null,x+b*(w+a*.9),a*.095,y-a,y+h+a,z+.061,z+.087,tone(frame,.786))
    const v=y+(b>0?h+a*.5:-a*.5)
    rim(f,null,x,w+.63*a,v-a*.5,v+a*.5,z-.04,z+.079,frame)
  }
  if(k)panel(f,k,x-w,x+w,y,y+h,z+.023,amp)
}
export function disk(f,x,y,rx,ry,z,col,n=20,pattern=null){
  for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n,b=2*Math.PI*(j+1)/n
    const p=t=>[x+rx*Math.cos(t),y+ry*Math.sin(t),z]
    const uv=t=>[.5+.5*Math.cos(t),.5+.5*Math.sin(t)]
    if(pattern)surface(f,pattern,[[x,y,z],p(a),p(b)],[[.5,.5],uv(a),uv(b)],null,col)
    else f.q([[x,y,z],p(a),p(b)],null,col)
  }
}
export function lathe(f,x,z,y,r,h,col,n=10){
  f.pillar(x,z,[[y,r*.13],[y+h*.15,r*.69],[y+h*.36,r],[y+h*.64,r],[y+h*.85,r*.69],[y+h,r*.13]],col,n)
}
export function wick(f,x,z,y,h,r=.022){
  f.pillar(x,z,[[y,r*2.13],[y+.05,r*1.606],[y+.066,r*1.63]],gild,7)
  f.pillar(x,z,[[y+.054,r],[y+h,r]],0xffedc3,7)
  for(let j=0;j<3;j++){
    const c=Math.cos(j*Math.PI/3)*r*.731,s=Math.sin(j*Math.PI/3)*r*.731
    f.q([[x-c,y+h,z-s],[x+c,y+h,z+s],[x,y+h+.081,z]],null,0xffdc95,candle)
  }
}
