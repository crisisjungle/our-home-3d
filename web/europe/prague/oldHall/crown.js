import {TAU,mix,lerp} from '../vitus/mesh.js'
import {world,front,angle} from './frame.js'
import {corners} from './gallery.js'

// 2023 IPR roof sections [height, Umin, Umax, Dmin, Dmax] and the 2019
// ridge end registration. The heel flares out over the top of the arches.
const section=[
  [51.57,-5.346,5.154,-5.112,5.083],
  [51.755,-5.127,4.971,-4.96,4.812],
  [52.39,-4.487,4.351,-4.151,3.97],
  [53.804,-3.925,3.72,-3.369,3.137],
  [59.22,-2.789,2.561,-1.837,1.543],
  [62.51,-2.014,1.788,-.929,.671],
  [65.038,-1.458,1.246,-.208,-.136],
]
function ring([y,a,c,l,r]){
  return [[a,y,r],[c,y,r],[c,y,l],[a,y,l]]
}
function hip(b){
  for(let j=1;j<section.length;j++){
    const lower=ring(section[j-1]),upper=ring(section[j])
    for(let i=0;i<4;i++){
      const next=(i+1)%4
      const A=lower[i],B=lower[next],C=upper[next],D=upper[i]
      const coord=([u,y,d])=>[[u,-d,-u,d][i]/2.6875,y/3.568]
      const shade=[.942,.841,.844,.95][i]
      b.face('slate',world(...A),world(...B),world(...C),world(...D),shade,[A,B,C,D].map(coord))
      b.line('bronze',world(...A),world(...D),.046,5,.566)
    }
  }
  const a=world(-1.458,65.038,-.136),c=world(1.246,65.036,-.21)
  b.line('bronze',a,c,.11,8,.856)
  for(const t of [.026,.264,.498,.744,.972]){
    const [x,y,z]=lerp(a,c,t)
    b.lathe('bronze',x,y,z,[[0,.053],[.144,.06],[.176,.014]],6,.72)
  }
}
function dome(b,key,x,y,z,r,h,steps,shade){
  const curve=Array.from({length:9},(_,i)=>[-h*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8)])
  b.lathe(key,x,y,z,curve,steps,shade)
}
function star(b,u,y,d){
  // A six-rayed gold star with a folded raised centre on each side.
  const station=i=>{
    const r=i%2?.147:.292,a=i*TAU/12
    return world(u+r*Math.sin(a),y+r*Math.cos(a),d)
  }
  for(let i=0;i<12;i++)for(const sign of [-1,1]){
    b.face('gold',station(i),station(i+1),world(u,y,d+sign*.093),null,i%2?1.33:.941)
  }
}
export function finial(b,u,d,y,main=false){
  const [x,,z]=world(u,y,d)
  const foot=main?65.037:y-1.999
  const w=main?.181:.092
  b.lathe('bronze',x,0,z,[[foot-.082,w],[foot+.053,w],[foot+.485,w*.65],[y-.524,w*.396],
    [y-.467,w*.532],[y-.4,w*.407],[y+.112,.045]],9,.925)
  dome(b,'gold',x,y,z,main?.272:.133,main?.329:.159,12,1.25)
  if(main){
    const sy=u<0?68.791:68.716
    b.post('iron',x,z,.025,y+.284,sy,6,.756)
    star(b,u,sy,d)
  }else b.post('bronze',x,z,.012,y+.148,y+.261,5,.79)
}
function spire(b,[u,d,y]){
  const [x,,z]=world(u,0,d)
  const levels=[[51.601,1.103],[51.787,1.026],[52.207,.873],[57.5,.082]]
  b.grid('slate',8,3,(s,t,i,j)=>{
    const a=angle+TAU/16-s*TAU,[h,r]=levels[j]
    return [x+r*Math.cos(a),h,z+r*Math.sin(a)]
  },(s,t,p)=>[s*2,p[1]/3.568],.918)
  for(let i=0;i<8;i++){
    const a=angle+TAU/16-i*TAU/8
    b.rail('iron',levels.map(([h,r])=>[x+r*Math.cos(a),h,z+r*Math.sin(a)]),.017,5,.61)
  }
  finial(b,u,d,y)
}

// Sawn louvres and bowed copper hoods. Each box penetrates the slate
// beneath it. The north and south dormers are a single unit, the east
// and west roofs have paired upper shutters and two smaller openings.
function dormer(b,f,u,y,d,width,height,paired,tall){
  const r=width*.5,rise=height*(tall?.429:.354),jamb=y+height-rise
  const frame=tall?.085:.053
  const z=d+(tall?.071:.062)
  const head=t=>jamb+rise*(1-Math.pow(Math.abs(2*t-1),tall&&!paired?1.02:1.764))
  const wall=(s,t)=>f(mix(u-r,u+r,s),mix(y,head(s),t),z-.026)
  b.grid('shadow',12,1,wall,null,.389)
  for(const side of [-1,1]){
    const x=u+side*r
    b.face('slate',f(x,y,z),f(x,jamb,z),f(x,jamb,z-.754),f(x,y,z-.754),.678)
    b.line('rim',f(x,y,z),f(x,jamb,z),frame,6,.875)
  }
  b.prism('rim',f,u-r-.028,u+r+.028,y-frame,y+.024,z-.46,z+.071,.823)
  if(paired)b.line('rim',f(u,y,z),f(u,y+height,z),frame,7,.671)
  const steps=tall?13:7
  for(let i=1;i<=steps;i++){
    const v=i/(steps+1),h=mix(y,y+height,v)
    const span=Math.min(1,Math.pow((1-v)*height/rise,.565))*r
    b.face('iron',f(u-span,h,z+.037),f(u+span,h,z+.037),
      f(u+span,h+frame,z-.004),f(u-span,h+frame,z-.004),.693)
  }
  b.grid('rim',12,1,(s,v)=>f(mix(u-r-.092,u+r+.092,s),head(s)+.035+v*.089,z+.086-v*.911),null,.885)
  b.rail('rim',Array.from({length:13},(_,i)=>f(mix(u-r-.092,u+r+.092,i/12),head(i/12)+.049,z+.086)),frame*.796,5,1.22)
}
export function crown(b){
  hip(b)
  for(const pt of corners)spire(b,pt)
  finial(b,-1.456,-.221,66.795,true)
  finial(b,1.197,-.256,66.799,true)
  for(const k of [0,2]){
    const sign=1-k
    dormer(b,front[k],-.096*sign,59.22,k?1.926:1.654,2.636,2.136,true,true)
    for(const u of [-1.962,1.63]){
      dormer(b,front[k],sign*u,53.68,k?3.453:3.241,.677,1.117,false,false)
    }
  }
  for(const k of [1,3]){
    dormer(b,front[k],k===1?.103:-.153,58.873,k===1?2.712:2.979,1.529,2.343,false,true)
    dormer(b,front[k],k===1?.134:-.134,53.34,k===1?4.:4.076,.754,1.271,false,false)
  }
}
