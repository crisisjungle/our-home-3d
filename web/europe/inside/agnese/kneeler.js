// The oak bench at the north return of this grille is visible at bottom
// left on Chabe01 13. The second, narrower rail is a kneeling board.
// It is placed across the line of sight, not facing the altar.
import {mix} from '../tecla/stonework.js'

export const kneelerBounds={lo:1.411,hi:3.459,left:-2.961,right:-1.752}
export function kneeler(a){
  const {k,point,rib,block}=a
  const {lo,hi,left,right}=kneelerBounds
  const edge=0x67472f,oak=0x543422,dark=0x362319,wear=0x84674a
  const panel=(u,v,y,Y,d,D,c=oak)=>block(u,v,y,Y,d,D,c,'oak')
  const atDepth=(d,s,t,color)=>{
    // panel between two cross sections along the length of the bench
    for(let i=0;i<s.length;i++){
      const j=(i+1)%s.length
      k.quad('oak',point(...s[i],d),point(...s[j],d),
        point(...t[j],d+.044),point(...t[i],d+.044),color)
    }
  }
  panel(left,right,.004,.065,lo,hi,dark)
  panel(left+.027,right-.028,.063,.079,lo+.019,hi-.015,wear)
  panel(left+.072,left+.223,.201,.228,lo+.042,hi-.018,wear)
  panel(left+.079,left+.219,.188,.201,lo+.05,hi-.024,oak)
  panel(left+.042,left+.193,.887,.934,lo,hi,edge)
  panel(left+.011,left+.219,.928,.946,lo-.008,hi+.009,wear)
  panel(right-.49,right-.064,.506,.55,lo+.015,hi-.031,oak)
  panel(right-.509,right-.035,.548,.566,lo,hi+.001,edge)
  panel(right-.078,right-.025,.535,1.368,lo+.015,hi-.018,oak)
  panel(right-.096,right-.012,1.333,1.382,lo,hi,edge)
  for(let i=0;i<7;i++){
    const d=mix(lo+.081,hi-.072,i/6)
    panel(right-.096,right-.079,.586,1.33,d-.013,d+.013,i%6===0?edge:dark)
  }
  for(const d of [lo+.031,(lo+hi)*.5,hi-.069]){
    panel(left+.108,left+.195,.075,.192,d,d+.054,dark)
    const post=[[left+.138,.202],[left+.197,.202],[left+.184,.924],[left+.106,.924]]
    atDepth(d,post,post,oak)
    rib([[left+.152,.216,d+.018],[left+.131,.905,d+.018]],.029,edge,'oak',6)
    panel(right-.095,right-.014,.081,1.367,d,d+.057,oak)
    panel(right-.471,right-.053,.471,.506,d,d+.061,dark)
    panel(right-.454,right-.049,.082,.112,d,d+.064,dark)
    // Open curved brackets at the ends of the seat.
    const curve=Array.from({length:13},(_,j)=>{
      const t=(j/12-.5)*Math.PI
      return [right-.417+.257*Math.cos(t),.287+.198*Math.sin(t),d+.024]
    })
    rib(curve,.033,oak,'oak',7)
    rib(curve.map(([u,y])=>[u+.016,y,d+.056]),.012,edge,'oak',5)
  }
}
