import data from './panels.json'
import {mix} from '../vitus/mesh.js'

export function sheet(b){
  function place(key,points,shade=1,uv=[[0,0],[1,0],[1,1],[0,1]]){
    const [x,y,w,h]=data.spots[key]
    b.face('plate',...points,shade,uv.map(([u,v])=>[(x+.5+u*(w-1))/data.width,(y+.5+v*(h-1))/data.height]))
  }
  function area(key,f,a,c,lo,hi,d,shade=1,u0=0,v0=0,u1=1,v1=1) {
    place(key,[f(a,lo,d),f(c,lo,d),f(c,hi,d),f(a,hi,d)],shade,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]])
  }
  function tile(key,f,a,c,lo,hi,d,width,height,shade=1) {
    const nx=Math.ceil((c-a)/width),ny=Math.ceil((hi-lo)/height)
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const u=a+i*width,v=hi-j*height,du=Math.min(c-u,width),dv=Math.min(v-lo,height)
      area(key,f,u,u+du,v-dv,v,d,shade,0,0,du/width,dv/height)
    }
  }
  return {place,area,tile}
}

export const iron=[.034,.039,.046],zinc=[.198,.196,.188],cream=[.687,.625,.519],sand=[.341,.269,.177]
export function fascia(b,skin,key,f,a,c,y1,y2,d1,d2,shade=1,tint=sand){
  b.prism('work',f,a,c,y1,y2,d1,d2,tint)
  skin.area(key,f,a,c,y1,y2,d2+.004,shade)
}
export function drain(b,f,x,d,start,end,elbow=0){
  const depth=d+.092
  const p=f(x,start,depth),q=f(x,start-.395,depth)
  const u=f(x+elbow,start-.596,depth),v=f(x+elbow,end,depth)
  b.lathe('work',p[0],start,p[2],[[-.265,.061],[-.134,.127],[-.115,.135],[0,.129]],9,iron)
  if(elbow)b.rail('work',[f(x,start-.2,depth),q,u,v],.062,7,iron)
  else b.line('work',p,v,.062,7,iron)
  const n=Math.ceil((start-end)/2.7)
  for(let i=1;i<n;i++){
    const h=mix(start,end,i/n)
    b.line('work',f(x+elbow,h,depth),f(x+elbow,h+.041,depth),.074,7,zinc)
  }
}
