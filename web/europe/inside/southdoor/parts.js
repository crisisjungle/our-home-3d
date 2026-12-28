import regions from './regions.json' with {type:'json'}

// Inside looking south. Positive u is west (to the right). The depth
// datum is the light face of the glass, measured north towards the nave.
export const glassZ=39.507598
export const sill=5.957055,step=.957893,pitch=1.222502
export const edge=4.505382,run=.884199,ledge=5.128609/2
export const span=[-3.21,3.9],wall=glassZ-38.4,top=29.58
export const point=(u,h,d=0)=>[112-u,h,glassZ-d]
export const line=(count,f)=>Array.from({length:count+1},(_,i)=>f(i/count))
export const mix=(a,b,t)=>a+t*(b-a)
export const circle=(x,y,r,n=18)=>line(n,t=>[x+r*Math.sin(2*Math.PI*t),y+r*Math.cos(2*Math.PI*t)])
export function uv(key,u,v){
  const [a,b,w,h]=regions[key]
  return [a+u*w,b+v*h]
}
export function frame(k){
  function slab(mat,u,v,y,h,a,b,col){
    k.box(mat,112-(u+v)/2,y,glassZ-(a+b)/2,v-u,h-y,b-a,col)
  }
  function relief(mat,path,d,r,c,n=7){
    k.rib(mat,path.map(([u,y])=>point(u,y,d)),r,c,n)
  }
  function panel(mat,u,v,y,h,d,c,gain=1){
    k.grid(mat,1,1,(s,t)=>[...point(mix(u,v,s),mix(y,h,t),d),s,t,gain],c)
  }
  return {k,relief,slab,panel}
}
