import {respond} from '../bases.js'

export const centres=[19.2,28.8,38.4]
export function southernResponds(k){
  centres.forEach((z0,i)=>{
    // At the sacristy the return of a second face is exposed. The outer
    // corner by the exit has only one quadrant. Rotation keeps the normals
    // and the masonry coursing of the original Vallardi section.
    respond({grid:(mat,n,m,point)=>{
      const face=(u,v)=>{
        const [x,y,z,s,,gain]=point(u,v)
        const h=y+Math.min(7.2,Math.max(0,(y-1.243)*7.2/14.19))
        const span=i===2?Math.min(1,1.494/Math.max(.001,Math.abs(x))):1
        return [116.8+z-29.189,h,z0-x*span,s+.383*i,h/17.55,gain]
      }
      k.grid(mat,n*(i===2?.5:1),m,(u,v)=>face(i===2?u*.5:u,v))
      if(i===0)k.grid(mat,n*.5,m,(u,v)=>{
        const [x,y,z,s,t,g]=face(.5-u*.5,v)
        return [233.6-x,y,z,s,t,g]
      })
    }},0,1)
  })
}
