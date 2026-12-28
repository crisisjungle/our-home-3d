import {patch} from './faces.js'
import {mix} from '../vitus/mesh.js'
import {shade} from './slopes.js'

// Local ridge frame, centre, wall footprint, coping level, projection,
// pipe count and long-axis direction. The two narrow cross-ridge stacks
// point down the incline. Foreground flues have added metal extensions.
// The pipes are counted on Uoaei1's 2017 image and the 2016 Savin closeup.
export const stacks=[
  ['east',2.498,.162,2.061,.683,31.40,.701,4,false],
  ['east',8.66,.058,1.647,.655,31.47,.681,3,false],
  ['east',17.696,.591,.661,2.127,31.511,.708,4,true],
  ['east',27.925,.017,2.096,.729,31.508,.673,4,false],
  ['street',7.373,-.005,.807,1.884,31.495,.668,4,true],
  ['back',1.106,4.473,.672,1.595,29.179,1.477,3,true],
  ['north',4.196,.355,1.989,.695,30.401,.611,5,false]
]
const metal=shade(0x86847e),soot=shade(0x393634),iron=shade(0x575453)
const patina=shade(0x746960),clay=shade(0xa69f95),light=shade(0xd8d6cb)
function flue(B,x,y,z,h,extension,last){
  const r=extension?.112:.104
  const lip=extension?.054:.018
  const edge=extension?metal:clay
  const short=extension?h*.5:h
  B.lathe('trim',x,y,z,[[0,r+.024],[.049,r+.024],[.071,r],[short-lip,r],
    [short-.009,r+.006],[short,r+.003],[short,r-.022]],10,edge)
  let bore=r-.022
  if(extension){
    const sleeve=last?.048:.086
    B.lathe('trim',x,y,z,[[short-.05,r+.005],[short-.01,r+.018],[short+.021,r+.015],
      [short+.037,sleeve],[h-.043,sleeve],[h-.032,sleeve+.01],[h,sleeve+.01],[h,sleeve-.011]],10,last?soot:metal)
    bore=sleeve-.011
  }
  // Visible dark throat, not a bright open hole through to the roof.
  B.lathe('trim',x,y,z,[[h,bore],[h-.107,bore],[h-.126,.002]],10,soot)
}

function chimney(B,s,u,d,width,length,hi,rise,count,turn,extension,index){
  const w=width*.5,l=length*.5
  const p=(x,h,z)=>s.f(u+x,h,d+z)
  const wall=(left,right,lo,top,back,front,tint)=>B.prism('trim',p,left,right,lo,top,back,front,tint)
  const base=Math.min(...[-w,w].flatMap(x=>[-l,l].map(z=>s.surface(u+x,d+z))))-.13
  const edges=[[-w,-l],[-w,l],[w,l],[w,-l]]
  for(let i=0;i<4;i++){
    const [x,z]=edges[i],[X,Z]=edges[(i+1)%4]
    const lo=base,top=hi-.052
    patch(B,30+index%3,p(x,top,z),p(X,top,Z),p(X,lo,Z),p(x,lo,z),1.21)
  }
  wall(-w-.015,w+.015,hi-.095,hi-.036,-l-.015,l+.015,shade(0xbab4a9))
  wall(-w-.038,w+.038,hi-.061,hi,-l-.038,l+.038,patina)
  // Stepped zinc flashing follows the pitch, including the long/slender
  // chimney whose foot reaches well below the crown of the inner slope.
  const corners=[[-w-.027,-l-.026],[w+.027,-l-.026],[w+.027,l+.026],[-w-.027,l+.026]]
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4]
    const foot=(q,h)=>{
      const z=d+q[1]
      return p(q[0],s.surface(u+q[0],z)+h,q[1])
    }
    B.face('trim',foot(a,-.071),foot(a,.137),foot(b,.137),foot(b,-.071),iron)
  }
  for(let j=0;j<count;j++){
    const pad=extension?.298:.258
    const t=mix(pad-(turn?l:w),(turn?l:w)-pad,j/(count-1))
    const [x,,z]=p(turn?0:t,hi,turn?t:0)
    const last=extension&&j===count-1
    flue(B,x,hi-.011,z,last?rise*.718:rise,extension,last)
  }
}

function walkBoard(B,s,start,end,v,supports){
  const pt=(u,d,y)=>s.pos(u,d,y)
  for(const h of [.305,.663]){
    B.line('trim',pt(start,v,h),pt(end,v,h),.024,6,iron)
  }
  for(const d of [v-.295,v+.023]){
    B.line('trim',pt(start,d,.31),pt(end,d,.31),.031,5,iron)
  }
  // The service shelf is level across its narrow span, despite the roof.
  B.face('trim',pt(start,v,.307),pt(end,v,.307),pt(end,v-.302,.058),pt(start,v-.302,.058),soot)
  for(const u of supports){
    B.line('trim',pt(u,v,.03),pt(u,v,.671),.021,5,iron)
    B.line('trim',pt(u,v,.32),pt(u,v+.44,.009),.034,5,iron)
    B.line('trim',pt(u-.081,v+.43,.023),pt(u+.081,v+.43,.023),.038,6,iron)
  }
}

export function pots(B,{east,street,back,north}){
  const slopes={east,street,back,north}
  stacks.forEach(([name,...params],i)=>chimney(B,slopes[name],...params,name==='back',i))
  walkBoard(B,east,9.64,17.371,.66,[9.916,11.125,12.36,13.59,14.824,16.08,17.105])
  walkBoard(B,north,3.293,5.455,1.111,[3.482,4.848])
  const p=street.pos(0,.12,.118)
  B.lathe('trim',p[0],p[1],p[2],[[0,.121],[.107,.096],[.157,.121],[.208,.037],[.29,.036],
    [.317,.078],[.357,.093],[.412,.052],[.424,.01]],9,light)
}

