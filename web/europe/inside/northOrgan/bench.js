// Local +u runs to the viewer's right (west) when looking from the
// Trivulzio candelabrum. Positive d is north, toward that viewer.
import {Color} from 'three'
import {tau} from '../stone.js'
export const world=(u,y,d)=>[112-u,y,-d]
export const chalk=0xcdbea6,warm=0xb09c82,stone=0xa99c8a,shadow=0x5b5146
export const bronze=0x835628,gold=0xbf9151,tip=0xdcb674
export const wood=0x513521,umber=0x291d19,black=0x151418
const {cos,sin,PI}=Math

// Correct the local exposure of the north wall on the vertex buffer.
// This leaves the per-material shaders and the rest of the church alone.
const paints=new Map()
function paint(m,c){
  const key=m+c
  if(!paints.has(key)){
    const scale=m==='stone'?3.43:m==='gold'?(c===tip?2.51:c===gold?1.41:.79):m==='oak'?1.53:1
    paints.set(key,new Color(c).multiplyScalar(scale))
  }
  return paints.get(key)
}
export function northBench(k){
  function block(mat,x,b,w,t,d,z,color){
    k.box(mat,112-x,b,-.5*(d+z),w,t-b,d-z,paint(mat,color))
  }
  const slab=(x,b,w,t,d,z,color=stone)=>block('stone',x,b,w,t,d,z,color)
  const trim=(x,b,w,t,d,z,color=gold)=>block('gold',x,b,w,t,d,z,color)
  const oak=(x,b,w,t,d,z,color=wood)=>block('oak',x,b,w,t,d,z,color)
  const lathe=(m,x,d,profile,n,c)=>k.lathe(m,112-x,-d,profile,n,paint(m,c))
  const rib=(m,path,r,c,n=6)=>k.rib(m,path.map(p=>world(...p)),r,paint(m,c),n)
  function front(m,i,j,get,tint){
    k.grid(m,i,j,(u,v)=>{
      const [x,h,d,gain=1]=get(u,v)
      return [...world(x,h,d),x*.33,h*.283,gain]
    },paint(m,tint))
  }
  // Sloping faces joining each rebate into the next. A depth is always
  // absolute, measured from the longitudinal axis of the church.
  function frame(m,x,b,w,t,profile,col){
    const c=(b+t)*.5
    for(let i=0;i<4;i++){
      const edge=(j,u,step)=>{
        const [r,d,g=1]=profile[step],a=w*.5-r,h=(t-b)*.5-r
        return [x+a*[2*u-1,1,1-2*u,-1][j],c+h*[-1,2*u-1,1,1-2*u][j],d,g]
      }
      front(m,1,profile.length-1,(u,v)=>edge(i,u,Math.round(v*(profile.length-1))),col)
    }
  }
  function mould(x,b,w,t,d,r,col=chalk){
    frame('stone',x,b,w,t,[[0,d-.017,.58],[.18*r,d+.016,.92],[.61*r,d+.014],
      [.68*r,d+.022],[.88*r,d+.014,.95],[r,d-.018,.61]],col)
  }
  function round(m,x,y,r,z,profile,col,n=24){
    front(m,n,profile.length-1,(u,v)=>{
      const [dr,q,g=1]=profile[Math.round(v*(profile.length-1))]
      const a=u*tau
      return [x+cos(a)*(r+dr),y+sin(a)*(r+dr),z+q,g]
    },col)
  }
  function boss(m,x,y,d,w,h,l,col,n=12){
    front(m,n,6,(u,v)=>{
      const a=tau*u,b=(v-.5)*PI,r=cos(b)
      return [x+w*cos(a)*r,y+h*sin(b),d+l*sin(a)*r,.64+.36*sin(a)]
    },col)
  }
  // One order of shallow, concave channels. The arc is cut back from
  // the same arris on either side, leaving a thin raised fillet.
  function striae(m,x,b,w,t,d,n,r,col){
    const span=w/n
    for(let i=0;i<n;i++){
      const left=x-w*.5+i*span
      front(m,7,3,(u,v)=>{
        const a=sin(PI*u)**.79
        return [left+u*span,b+v*(t-b),d-r*a*(v===0||v===1?.27:1),1-.27*a]
      },col)
    }
  }
  return {block,slab,trim,oak,lathe,rib,front,frame,mould,round,boss,striae}
}
