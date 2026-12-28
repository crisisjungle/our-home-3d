// The standing iron grilles follow Annali p.192 and Darafsh 217.
// Each door has eight pitches. The two extremities rise further, with
// projecting collars. A narrow quatrefoil band runs at the foot.
import {mix,both,pi} from '../tecla/stonework.js'
const bronze=0x282831,ridge=0x51505a
export function grille(a,r,d,high){
  const {block,rib,lathe,k,point}=a
  const height=h=>.139+(high-.139)*h/1.84
  const post=(x,z,main)=>{
    const thick=main===2?1.023:main===1?.784:.482
    const Y=main===2?1.84:main===1?1.451:1.264
    if(main>0){
      block(x-.04,x+.04,0,.218,z-.039,z+.039,bronze,'iron')
      block(x-.051,x+.051,.044,.146,z-.053,z+.053,ridge,'iron')
    }
    const W=thick*.028
    block(x-W,x+W,height(0),height(Y-.061),z-W,z+W,bronze,'iron')
    const levels=[[1.031,.029],[Y-.182,.028],[Y-.14,.053],[Y-.126,.034],
      [Y-.104,.053],[Y-.077,.029],[Y-.045,.042],[Y,.003]]
    lathe(x,z,levels.map(([y,r])=>[height(y),r*thick]),ridge,'iron',6)
    // Stepped finials on the two end posts and both central uprights.
    if(main)for(const t of both){
      const f=(u,y)=>[x+u*t*thick,height(Y+y),z]
      rib([f(.026,-.172),f(.05,-.14),f(.054,-.109),f(.038,-.119)],
        [.008,.015,.008,.004],ridge,'iron',5)
    }
    if(main)for(const y of [.168,.87,Y-.343])
      lathe(x,z,[[height(y),.039],[height(y+.038),.056],[height(y+.051),.034]],ridge,'iron',6)
  }
  function rail(x,z,X,Z,count,side=0){
    const mid=(j,v,r=0)=>[mix(x,X,j/count)+r*side,height(v),mix(z,Z,j/count)+(side?0:r)]
    for(const [y,h,w] of [[.008,.031,.023],[.131,.169,.027],[.942,.972,.022]]){
      block(Math.min(x,X)-w,Math.max(x,X)+w,height(y),height(h),
        Math.min(z,Z)-w,Math.max(z,Z)+w,bronze,'iron')
    }
    for(let j=0;j<count;j++){
      if(!side||j>0)post(mix(x,X,j/count),mix(z,Z,j/count),
        !side&&j===0?2:j%8===0||side&&j<3?1:0)
      for(const t of both){
        const u=j+.5
        const f=(m,h)=>mid(u+m*t,h)
        rib([f(.441,.953),f(.379,1.024),f(.214,1.046),f(.019,1.135)],.011,bronze,'iron',5)
        rib([f(.407,1.162),f(.314,1.108),f(.167,1.073),f(.012,1.019)],.01,ridge,'iron',4)
      }
      const path=Array.from({length:13},(_,i)=>{
        const t=i*pi/6,s=.795+.205*Math.cos(4*t)
        return point(...mid(j+.5+.482*s*Math.cos(t),.083+.058*s*Math.sin(t)))
      })
      k.rib('iron',path,.0087,bronze,4)
    }
    post(X,Z,side?1:2)
  }
  rail(-r,d,r,d,24)
  for(const sign of both)rail(sign*r,d,sign*r,2.094,12,sign)
}
