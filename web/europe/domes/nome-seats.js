// Seating visible at either edge of Mattis 011. The centre and opposite
// banks, partly hidden, use the same panel details and foot mouldings.
import { PI, tex } from './stonework.js'

const walnut=0x3b241c,edge=0x644334,end=0x291713
const surface=(name,gain=1.68)=>tex(name,0xffffff,null,gain)

function scroll(b,x,z){
  let lower
  for(const [h,l,r]of [[.016,-.26,.231],[.056,-.26,.233],[.083,-.25,.219],
    [.097,-.25,.179],[.112,-.238,.156],[.13,-.238,.11],[.163,-.232,.084],
    [.197,-.232,.079],[.25,-.23,.098],[.283,-.231,.126],[.311,-.231,.184],
    [.352,-.231,.195],[.368,-.237,.223],[.406,-.239,.224]]){
    const row=[[l,-1],[r,-1],[r,1],[l,1]].map(([a,s])=>[x+a,h,z+s*.048])
    if(lower)for(let j=0;j<4;j++)b.surface([lower[j],lower[(j+1)%4],row[(j+1)%4],row[j]],end)
    lower=row
  }
}
function pew(b,x,z,w){
  b.box(x,.427,z,.429,.056,w,walnut)
  b.box(x+.002,.457,z,.448,.026,w+.039,edge)
  b.box(x-.203,.502,z,.055,.791,w,walnut)
  b.box(x-.203,.086,z,.094,.094,w+.002,end)
  b.box(x-.207,.91,z,.091,.044,w+.036,edge)
  b.box(x-.207,.886,z,.084,.018,w+.018,0x4b3629)
  b.box(x-.209,.432,z,.105,.057,w+.021,end)
  b.box(x-.207,.466,z,.114,.017,w+.035,edge)
  b.box(x+.448,.114,z,.201,.061,w-.091,walnut)
  b.box(x+.448,.152,z,.206,.043,w-.085,0x35261f)
  for(const d of [-w/2+.071,0,w/2-.071]){
    scroll(b,x,z+d)
    b.box(x+.426,.051,z+d,.167,.1,.091,end)
    b.box(x-.208,.458,z+d,.089,.84,.069,walnut)
    b.disc(x-.264,.896,z+d,.036,.04,0x211410,10)
  }
  const step=w/9
  for(let i=0;i<9;i++){
    const u=z-w/2+(i+.5)*step
    const back=surface('nomePewBack',1.818),shade=.842+.084*(i%3)
    b.surface([[x-.221,.472,u-step*.5],[x-.221,.472,u+step*.5],
      [x+.226,.472,u+step*.5],[x+.226,.472,u-step*.5]],surface('nomePewTop'),null,shade)
    b.wall(x-.234,.493,u,step-.036,.378,surface('nomePewPanel',.965),shade)
    b.wall(x-.234,.143,u,step-.036,.255,surface('nomePewLower',1.25),shade)
    b.wall(x-.172,.49,u,step-.037,.379,back,shade)
    if(i>0&&i!==4&&i!==5)b.box(x-.203,.496,u-step*.5,.079,.765,.032,walnut)
    for(const y of [.153,.395,.492,.863])b.box(x-.237,y,u,.012,.014,step-.041,edge)
  }
}
export function nomePews(b,x,z,w,n,pitch){
  for(let i=0;i<n;i++)pew(b,x+i*pitch,z,w)
  return (a,v)=>a>x-.49&&a<x+(n-1)*pitch+.76&&Math.abs(v-z)<w/2+.21
}

// A separate prie-dieu in the gap between the two rows of loose chairs.
// Its narrow sloping book rest and padded kneeler are both visible in 011.
export function prayerDesk(b){
  const point=(u,y,z)=>[u,y,z-.043*(u+2.11)]
  const plank=(a,c,u,v,h,k,height,base,map)=>{
    const top=[point(a,h,u),point(a,h,v),point(c,k,v),point(c,k,u)]
    const bottom=top.map(([x,y,z])=>[x,y-height,z])
    b.surface(top,surface(map))
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      b.surface([bottom[i],bottom[j],top[j],top[i]],base)
    }
    b.surface(bottom,end)
  }
  plank(-3.061,-2.109,-.019,.124,.708,.773,.038,edge,'nomeRest')
  plank(-2.964,-2.104,-.371,-.182,.094,.139,.051,0x301e1a,'nomeKneel')
  for(const u of [-2.937,-2.146]){
    const beam=(y,z)=>point(u,y,z)
    b.beam(beam(.036,-.35),beam(.036,.123),.066,end,.061)
    b.beam(beam(.041,.082),beam(u<-2.5?.699:.753,.082),.069,walnut,.066)
    let prev=beam(.096,-.171)
    for(let i=1;i<=9;i++){
      const a=i*PI/18,c=beam(.096+.354*(1-Math.cos(a)),-.171+.248*Math.sin(a))
      b.beam(prev,c,.048,walnut,.047)
      prev=c
    }
  }
  b.surface([point(-2.938,.426,.092),point(-2.148,.426,.092),
    point(-2.148,.736,.092),point(-2.938,.677,.092)],surface('nomePewBack',1.25))
}
export function kneeling(u,v){
  const x=Math.max(0,-3.061-u,u+2.104)
  const z=v+.043*(u+2.11)
  return Math.hypot(x,Math.max(0,-.371-z,z-.124))<.177
}
