import uv from './details.json'
export const stone=0xc7b7a8, bead=0xd2b47d, gold=0xb58752, dark=0x3f3027
// Local +u is right in front of the wall, +depth toward the visitor.
// A south panel therefore has its right edge towards the west.
export function wall(k,x,s){
  const point=(u,y,d)=>[x-u*s,y,(19.2-d)*s]
  const box=(m,u,y,d,w,h,t,col)=>k.box(m,...point(u,y,d),w,h,t,col)
  const panel=(m,u,y,d,w,h,col=0xffffff,a)=>k.panel(m,...point(u,y,d),w,h,s>0?Math.PI:0,col,a)
  const plate=(key,u,y,d,w,h,col)=>panel('wallArt',u,y,d,w,h,col,uv[key])
  const tile=(key,u,v)=>{const [w,h,x,y]=uv[key];return [x+u*w,y+h*v]}
  const rod=(m,pts,r,col,sides)=>k.rib(m,pts.map(p=>point(...p)),r,col,sides)
  function frame(u,y,d,w,h,t,r,mat,color){
    for(const f of [-1,1]){
      box(mat,u+f*(w+t)/2,y-t,d,t,h+2*t,r,color)
      box(mat,u,y+h*(f+1)/2+t*(f-1)/2,d,w,t,r,color)
    }
  }
  function roll(u,y,d,w,h,r,mat,col){
    const p=w/2+r
    for(const f of [-1,1]){
      rod(mat,[[u+p*f,y-2*r,d],[u+p*f,y+h+2*r,d]],r,col)
      const yy=y+h*(f+1)/2+f*r
      rod(mat,[[u-w/2,yy,d],[u+w/2,yy,d]],r,col)
    }
  }
  return {point,box,panel,plate,tile,rod,frame,roll}
}
