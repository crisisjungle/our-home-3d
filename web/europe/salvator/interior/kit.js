import {workshop,line} from '../../inside/stone.js'
import plan from './plan.json'
import regions from './uv.json'

export const P=plan,A=P.axes,M=P.centre
export const pi=Math.PI,tau=2*pi,E=pi/2,sides=[-1,1]
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=u=>Math.max(0,Math.min(1,u))
export const colour={lime:0xeee6d8,ivory:0xe6d9c3,cream:0xd8c8ae,shade:0xbbae9b,
  sill:0xa3927e,stone:0xb59d80,gilt:0xc19556,bronze:0x644428,reed:0xb7aa92,
  dark:0x2b231d,ebony:0x211b16,mahogany:0x5b311d,walnut:0x76503b,
  red:0x8c1c25,rose:0x9c675e,maroon:0x703c32}
export {line}

// Frames are centred on the wall face, origin X=0 at the west threshold.
// Across the nave positive Z is on the right looking towards the altar.
export function kit(materials){
  const b=workshop(materials,'Salvátor · interiér')
  const glass=[]
  const box=(...args)=>b.box('plaster',...args)
  const rib=(pts,r,c=colour.ivory,n=6)=>b.rib('plaster',pts,r,c,n)
  const lathe=(x,z,profile,c=colour.ivory,n=8,phase=0,flat=false)=>b.lathe('plaster',x,z,profile,n,c,phase,flat)
  const sheet=(nu,nv,p,c=colour.lime)=>b.grid('plaster',nu,nv,p,c)
  const patch=(key,nu,nv,p,c=0xffffff,bright=false)=>{
    const [mat,[a,b0,w,h]]=regions[key]
    b.grid(bright?'glass':mat,nu,nv,(u,v)=>{
      const [x,y,z,s=u,t=v,g=1]=p(u,v)
      return [x,y,z,a+w*clamp(s),b0+h*clamp(t),g]
    },c)
  }
  const frame=(x,z,turn=E)=>{
    const a=Math.cos(turn),d=Math.sin(turn)
    const pt=(u,y,v=0)=>[x+u*a-v*d,y,z+d*u+a*v]
    const wall=(u,y,v,w,h,q,c=colour.lime)=>box(...pt(u,y,v),w,h,q,c,turn)
    const rect=(key,u,y,v,w,h,c=0xffffff,flip=false)=>patch(key,1,1,(i,j)=>[
      ...pt(u+(i-.5)*w,y+j*h,v),flip?1-i:i,j],c)
    const curve=(n,p,r,c,s=6)=>rib(line(n,t=>pt(...p(t))),r,c,s)
    const block=(position,depth,y0,y1,x0,x1,c=colour.lime)=>{
      if(y1-y0<.001||x1-x0<.001)return
      wall((x0+x1)/2,y0,position,(x1-x0),y1-y0,depth,c)
    }
    return {pt,wall,rect,curve,block}
  }
  const emitter=(f,u,y,d,w)=>{
    const [x0,_,z0]=f.pt(u,y,d),[x1,,z1]=f.pt(u,y,d+1)
    glass.push([x0,y,z0,x1-x0,z1-z0,w])
  }
  const finish=group=>{b.finish(group);return glass}
  return {b,sheet,patch,box,rib,lathe,frame,finish,emitter}
}
