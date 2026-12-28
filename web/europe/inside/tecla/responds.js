// Segment of the actual pier section (Vallardi, pl. XXVI H/I). The terminal
// responds at the east wall reach the springing of the 24 m transept. The
// corner at the sacristy has three exposed quadrants, the outer corner one.
import {respond} from '../bases.js'
export const positions=[-19.2,-28.8,-38.4]
export function transeptResponds(k){
  for(let j=0;j<3;j++){
    const z0=positions[j]
    respond({grid:(mat,n,m,point)=>{
      const span=j===2?.5:1
      const stone=(u,v)=>{
        const [x,y,z,s,,gain]=point(u,v)
        const Y=y+Math.min(7.2,Math.max(0,(y-1.243)*7.2/14.19))
        // The wall faces stand closer to the opening of V25 on the northern
        // jamb. Keep the lateral roll clear of the outside arch moulding.
        const clip=j===2?Math.min(1,1.54/Math.max(.001,Math.abs(x))):1
        return [116.8+z-29.189,Y,z0-x*clip,s+.346*j,Y/17.55,gain]
      }
      k.grid(mat,n*span,m,(u,v)=>stone(1-span+u*span,v))
      if(j===0)k.grid(mat,n*.5,m,(u,v)=>{
        const [x,y,z,s,t,g]=stone(1-u*.5,v)
        return [116.8*2-x,y,z,s,t,g]
      })
    }},0,1)
  }
}
