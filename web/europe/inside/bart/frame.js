// u grows to the viewer's right. d is positive towards the viewer.
import fields from './surround.bin'
import atlas from './surround.json' with {type:'json'}
export function frame(x,z,angle){
  const s=Math.sin(angle),c=Math.cos(angle)
  const point=(u,y,d)=>[x+c*u+s*d,y,z-s*u+c*d]
  const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c]
  return {point,local,angle,x,z}
}
export const metal=0x4b4540,shadow=0x69615c,ivory=0xc4b39f
export function stone(k,b){
  const p=b.point
  function block(a,e,y,Y,q,d,col=ivory,mat='dusk'){
    const [X,,Z]=p((a+e)*.5,y,(q+d)*.5)
    k.box(mat,X,y,Z,e-a,Y-y,d-q,col,-b.angle)
  }
  function lathe(x,d,items,col,mat='dusk',n=16){
    const [X,,Z]=p(x,0,d)
    k.lathe(mat,X,Z,items,n,col)
  }
  function rib(points,r,col,mat='dusk',sides=7){
    k.rib(mat,points.map(t=>p(...t)),r,col,sides)
  }
  function plate(tag,point,level=1,steps=null){
    const [U,V,W,H,x=2,y=2,scale=0,offset=0]=atlas[tag]
    const [n,m]=steps||[x-1,y-1]
    k.grid('bartCarving',n,m,(u,v)=>{
      const h=scale?fields[offset+Math.round((1-v)*(y-1))*x+Math.round(u*(x-1))]*scale/255:0
      const [X,Y,Z,g=1]=point(u,v,h)
      return [X,Y,Z,U+W*u,V+H*v,g*level]
    })
  }
  function relief(tag,x,width,y,h,d,level=1,scale=1){
    plate(tag,(u,v,r)=>[...p(x+(u-.5)*width,y+v*h,d+r*scale),1],level)
  }
  return {p,block,lathe,rib,plate,relief}
}
export function rectangle(b,x,z,w,d,r){
  const [u,v]=b.local(x,z)
  return Math.max(0,Math.abs(u)-w)**2+Math.max(0,Math.abs(v)-d)**2<r*r
}
