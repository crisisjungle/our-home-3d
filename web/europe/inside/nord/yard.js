import atlas from './regions.json' with {type:'json'}
import data from './sienaRelief.bin'
import {line} from '../stone.js'

export const pale=0xc7b7a3,ivory=0xe1d8ca,salt=0xa8998c,grey=0x918276
export const gold=0xb18a45,bronze=0x9a7432,shadow=0x43372b,ebony=0x272223
export const world=(x,h,d)=>[83.2+x,h,-38.4+d]
export const px=x=>(x-480)/300
export const py=y=>5.88-y/300
export const screen=(x,y,d)=>world(px(x),py(y),d)
export const mix=(a,b,t)=>a+(b-a)*t
export const front='sienaMarble'
export function uv(key,u,v){
  const [s,t,w,h]=atlas[key]
  return [s+w*u,t+h*v]
}
export function material(key,u,v){
  const [,,,,n,m,h,base]=atlas[key]
  if(!h)return 0
  return data[base+Math.round((1-v)*m)*(n+1)+Math.round(u*n)]*h/255
}
export const point=(x,y,d,g=1)=>[...screen(x,y,d),...uv('front',x/960,1-y/1290),g*1.215]

// Curves in the rectified view are given at 300 pixels per metre.
// The same projection is used once per feature, with plain marble
// or gilding around the sides where the photos provide no reverse.
export function yard(k){
  function block(a,b,y,h,d,D,col=pale,key='stone'){
    k.box(key,83.2+(a+b)/2,y,-38.4+(d+D)/2,b-a,h-y,D-d,col)
  }
  const beam=(l,r,t,b,d,D,c,m)=>block(px(l),px(r),py(b),py(t),d,D,c,m)
  function rod(points,d,r,col=gold,mat='gold',sides=6){
    k.rib(mat,points.map(([x,y,t=d])=>screen(x,y,t)),r,col,sides)
  }
  function cap(x,y,r,h,d,col=gold,key='gold',sides=9){
    const [X,Y,Z]=screen(x,y,d)
    k.lathe(key,X,Z,[[Y-h,r*.72],[Y-h*.52,r],[Y-h*.21,r*.846],[Y,.001]],sides,col)
  }
  function tile(tag,n,m,p,c=0xffffff){
    k.grid(front,n,m,(u,v)=>{
      const [x,y,d,s,t,a=1]=p(u,v)
      return [...world(x,y,d),...uv(tag,s,t),a*(tag==='wall'?1.447:1.344)]
    },c)
  }
  function board(tag,a,b,y,h,d,g=1,displace=1,coords=[0,0,1,1]){
    const [s,t,S,T]=coords,[,,,,n=1,m=1]=atlas[tag]
    tile(tag,Math.max(1,Math.round(n*(S-s))),Math.max(1,Math.round(m*(T-t))),(u,v)=>{
      const U=mix(s,S,u),V=mix(t,T,v)
      return [mix(a,b,u),mix(y,h,v),d+displace*material(tag,U,V),U,V,g]
    })
  }
  function plaque(x,X,y,Y,d,n=1,m=1,a=1){
    k.grid(front,n,m,(u,v)=>point(mix(x,X,u),mix(Y,y,v),d,a))
  }
  function figure(rows,d,depth,col=ivory,g=1.12,n=12){
    // Each section gives left/right silhouette, its depth factor and
    // optional centre projection. Vertical subdivisions follow the
    // original photographed ridges rather than an even stack of rings.
    function surface(t,j,back){
      const [y,l,r,scale=1,delta=0]=rows[j]
      const x=mix(l,r,.5-.5*Math.cos(t*Math.PI))
      const s=Math.sin(Math.PI*t)
      const z=d+delta+scale*depth*(back?-.636*s:s**.59)
      const b=(.84+.41*s**.41)*g
      return back?[...screen(x,y,z),x/740,y/740,b*.729]:point(x,y,z,b)
    }
    k.grid(front,n,rows.length-1,(u,v)=>surface(u,Math.round(v*(rows.length-1)),false))
    k.grid('stone',Math.max(5,Math.floor(n/2)),rows.length-1,(u,v)=>surface(1-u,Math.round(v*(rows.length-1)),true),col)
    for(const j of [0,rows.length-1]){
      if(rows[j][2]-rows[j][1]<2)continue
      const [y,l,r,q=1,t=0]=rows[j]
      k.grid('stone',n,1,(u,v)=>{
        const a=Math.PI*(.0008+.9984*u)
        const x=mix(l,r,.5-.5*Math.cos(a))
        return [...screen(x,y,d+t+q*depth*(v?Math.sin(a)**.59:-.636*Math.sin(a))),x/740,v/12,.81]
      },col)
    }
  }
  return {k,block,beam,rod,cap,tile,board,plaque,figure}
}
export function archTop(x,y,r,h,n=18){
  return line(n,u=>[x-r*Math.cos(u*Math.PI),y-h*Math.sin(u*Math.PI)])
}
