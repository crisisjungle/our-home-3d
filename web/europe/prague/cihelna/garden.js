import {axes,ash,timber} from './skin.js'
import {bottom,reaches} from './quay.js'

const troughs=[['R1',7.737,.237,1.023],['R1',10.825,.173,1.007],
  ['R2',4.246,.088,1.068],['R2',7.687,.12,1.011],['R2',10.871,.109,1.032]]
const tubs=[['R2',1.126,.342],['R2',14.55,.448]]
// The two rounded rows of flowerpots stand on the pale cap, not
// at a constant offset from the three different wall directions.
export const flowers=[[0,5.76],[0,12.996],[1,4.824],[1,11.78],[2,2.76],[2,6.75]].map(([i,u])=>{
  const {r:f,top}=reaches[i],d=-.281
  const [x,z]=f.plan(u,d)
  return {f,u,d,x,z,y:top(u)}
})
export const fixtures=[
  ...troughs.map(row=>[...row,.321,1.333]),
  ...tubs.map(row=>[...row,.378,.378,1.811])
].map(([k,u,v,w,r,h])=>{
  const f=axes[k],[x,z]=f.plan(u,v)
  return {f,x,z,u,v,w,r,top:bottom(x,z)+h}
})
export function gardenTop(x,z,margin=.012){
  let top=-Infinity
  for(const a of fixtures){
    const {f}=a,dx=x-a.x,dz=z-a.z
    if(Math.abs(dx*f.dx+dz*f.dz)<a.w+margin&&Math.abs(dz*f.dx-dx*f.dz)<a.r+margin)top=Math.max(top,a.top)
  }
  for(const p of flowers)if((x-p.x)**2+(z-p.z)**2<(.337+margin)**2)top=Math.max(top,p.y+.61)
  return top
}
export function planters(b,detail){
  let seed=1883
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const greens=[[.086,.128,.024],[.135,.178,.046],[.164,.184,.053],[.193,.236,.022],[.082,.101,.019]]
  const clay=[.321,.097,.044]
  for(const [k,u,v,w]of troughs){
    const f=axes[k],h=bottom(...f.plan(u,v))
    b.prism('solid',f,u-w,u+w,h-.023,h+.281,v-.295,v+.285,[.18,.141,.085])
    b.prism('solid',f,u-w-.035,u+w+.035,h+.242,h+.303,v-.318,v+.309,ash)
    b.prism('solid',f,u-w+.03,u+w-.03,h+.304,h+.32,v-.27,v+.266,[.055,.029,.013])
    for(let j=0;j<451;j++){
      const a=u+(2*rand()-1)*(w-.041),d=v+.449*(rand()-.5)
      const phi=rand()*2*Math.PI
      const tilt=.057+rand()*.311,span=.36+rand()*.65
      const x=tilt*Math.cos(phi),z=tilt*Math.sin(phi)
      const leaf=(s,t)=>{
        const yaw=(s-.5)*(.006+.012*(1.-t))
        return f(a+t*t*x+yaw*Math.sin(phi),h+.315+span*t-tilt*t*t*.86,d+t*t*z-yaw*Math.cos(phi))
      }
      const color=greens[Math.floor(rand()*greens.length)]
      const mesh=j<189?b:detail
      mesh.grid('solid',1,3,leaf,null,(_,t)=>color.map(a=>a*(.49+t*.87)))
    }
  }
  for(const [k,u,d]of tubs){
    const f=axes[k],[x,z]=f.plan(u,d),y=bottom(x,z)
    b.lathe('solid',x,y,z,[[0,.209],[.45,.329],[.45,.365],[.534,.369],[.534,.296],[.467,.283]],14,clay)
    b.post('solid',x,z,.287,y+.416,y+.49,12,[.047,.027,.018])
    b.line('solid',[x,y+.325,z],[x,y+1.349,z],.047,7,timber)
    for(let j=0;j<98;j++){
      const a=u+.592*(rand()-.5),v=d+.648*(rand()-.5)
      const h=y+1.24+(rand()-.37)*.695
      const top=f(a,h,v)
      b.line('solid',f(u,y+1.02,d),top,.009,4,timber)
      for(let l=0;l<4;l++){
        const x=a+.177*(rand()-.5),z=v+.177*(rand()-.5)
        b.face('solid',top,f(x-.042,h+.062,z-.024),f(x,h+.097,z),f(x+.056,h+.038,z+.029),greens[l])
      }
    }
  }
  const petals=[[.715,.029,.014],[.509,.011,.007],[.478,.006,.005]]
  for(const {f,u,d,x,z,y}of flowers){
    b.lathe('solid',x,y,z,[[0,.115],[.232,.171],[.232,.194],[.267,.194],[.267,.15],[.247,0]],10,clay)
    for(let t=0;t<83;t++){
      const angle=rand()*Math.PI*2,r=Math.sqrt(rand())*.254
      const a=u+Math.cos(angle)*r,p=d+Math.sin(angle)*r
      const h=y+.35+rand()*.118-r*.26
      b.face('solid',f(u,y+.239,d),f(a-.06,h,p-.03),f(a,h+.054,p),f(a+.047,h,p+.023),greens[t%5])
      if(t%3)continue
      const tip=f(a,h+.086,p)
      for(let g=0;g<4;g++){
        const yaw=g*1.57
        b.face('solid',tip,f(a+.056*Math.cos(yaw),h+.104,p+.056*Math.sin(yaw)),f(a-.06*Math.sin(yaw),h+.137,p+.06*Math.cos(yaw)),null,petals[g%3])
      }
    }
  }
}
