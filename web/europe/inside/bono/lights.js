// The former generic chapel was much narrower than the outside walls.
// Use the measured transept facets, offset into the church, with a real
// splay behind each jamb. Only the central glazed panel has a high sill.
import {pos,mix,ivory,warm,night} from './space.js'
import {line,crown} from '../stone.js'
import sections from './sections.json'
const {size:[tw,th],frames}=sections.glass
export const corners=[[-5.944,39.932],[-3.32,44.052],[3.32,44.052],[5.944,39.932]]
const marble=0xb9a38a,rust=0x978066,shadow=0x5a4834
const interp=(a,b,mid,t)=>mix(a,b,t)+4*t*(1-t)*(mid-(a+b)/2)

function lights(scene,left,right,frame){
  const {k,surface}=scene
  const [x,z]=left,X=right[0]-x,Z=right[1]-z,width=Math.hypot(X,Z)
  const ex=X/width,ez=Z/width,tx=x+X*.5,tz=z+Z*.5
  const local=(u,y,d=0)=>[tx+ex*u+ez*d,y,tz+ez*u-ex*d]
  const point=(...p)=>pos(...local(...p))
  const rod=(a,b,r,c)=>k.rib('stone',[point(...a),point(...b)],r,c,6)
  const ridge=(n,f,r,c)=>k.rib('stone',line(n,t=>point(...f(t))),r,c,6)
  const central=frame===2
  const w=central?2.404:2.687,r=w*.5,recess=central?.327:.383
  const h0=central?14.153:6.218,h1=central?22.712:22.977,rise=central?1.879:1.943
  const lens=t=>h1-rise+crown(t,r,rise)
  const [x0,y0,dx,dy]=frames[frame]
  k.grid('bonoGlass',30,16,(s,v)=>{
    const t=s*2-1
    const y=mix(h0,lens(t),v)
    const y01=(y-h0)/(h1-h0)
    return [...point(t*r,y,-recess),
      (x0+.5+(dx-1)*s)/tw,1-(y0+.5+(dy-1)*(1-y01))/th,
      central?.984:1.017+.274*y01]
  })
  // Outside the aperture there is ashlar above, below and to either side.
  // No continuous wall behind the glass interferes with the relief returns.
  function blocks(from,to,start,end,shade=.86){
    k.grid('ashlar',3,2,(u,v)=>{
      const x=mix(from,to,u),h=mix(start,end,v)
      return [...point(x,h),x/3.37,h/3.37,shade]
    },0xe7c499)
  }
  blocks(-width/2,width/2,.213,h0-.271)
  for(const a of [-1,1]){
    blocks(a*(r+.231),a*width/2,h0-.271,25.886)
    k.grid('stone',2,1,(s,t)=>[...point(a*(r+.004+s*.227),mix(h0-.271,h1-rise,t),
      mix(-recess,.017,s)),s*.15,t*3,.74+.28*s],warm)
  }
  k.grid('stone',34,2,(s,t)=>{
    const a=s*2-1
    return [...point(a*(r+.231*t),lens(a)+.216*t,-recess*(1-t)),s*1.511,t*.162,.61+.4*t]
  },warm)
  k.grid('ashlar',34,1,(s,t)=>{
    const a=s*2-1
    return [...point(a*(r+.231),mix(lens(a)+.216,25.886,t)),s*1.25,t*1.444,.88]
  },0xe7c499)
  k.grid('stone',1,1,(u,v)=>[...point((r+.231*v)*(u*2-1),h0-.28*v,mix(-recess,.103,v)),u,v*.233,.883],warm)
  for(const [edge,front,size,c]of [[0,-recess+.047,.059,rust],[.209,.031,.092,marble],
    [.353,.048,.079,warm],[.492,.069,.072,marble]]){
    const y=h1-rise+.91*edge
    ridge(26,t=>[(2*t-1)*(r+edge),lens(t*2-1)+edge*.91,front],size,c)
    for(const a of [-1,1])rod([a*(r+edge),h0-.244,front],[a*(r+edge),y,front],size,c)
  }
  for(const [delta,gain,col] of [[.167,.083,ivory],[.276,.101,marble],[.412,.043,warm]])
    rod([-width*.486,h0-delta,.135],[width*.486,h0-delta,.135],gain,col)
  const pitch=w/3
  // Triple lights. The lateral windows have another row of cusped
  // gables over the narrative scenes, interrupted by the high centre.
  const arch=(u,y,l,h,s=.035)=>{
    ridge(12,t=>[u+(2*t-1)*l,y+crown(2*t-1,l,h),-recess+.112],s,shadow)
  }
  for(let j=-1;j<=1;j++){
    const x=j*pitch
    const top=central?(j===0?.741:.784):(j===0?.912:.929)
    arch(x,mix(h0,h1,top)-.411,.426*pitch,.469,.041)
    if(!central){
      const y=mix(h0,h1,j===0?.62:.536)
      arch(x,y-.503,.455*pitch,.502,.042)
      arch(x,y-.578,.32*pitch,.423,.031)
      for(const a of [-1,1])arch(x+.186*pitch*a,y-.51,.167*pitch,.177,.023)
    }
  }
  for(const a of [-1,1]){
    const end=mix(h0,h1,central?.787:.926),u=a*pitch/2
    for(const [shift,radius,col] of [[.072,.072,shadow],[.137,.041,rust],[.169,.018,warm]])
      rod([u,h0,-recess+shift],[u,end,-recess+shift],radius,col)
    const start=central?.786:.925,peak=central?.928:.978
    for(const d of [-1,1])ridge(11,t=>[a*(1-t)*pitch,
      mix(h0,h1,interp(start,peak,(peak+start)*.5+d*.043,t)),-recess+.141],.036,rust)
  }
  if(central){
    ridge(19,t=>[(2*t-1)*r*.85,lens((2*t-1)*.85)-.174,-recess+.121],.043,marble)
    // The cushion obscures the back of the sill in the source photograph.
    // Close just the centre rebate, leaving the side flowers visible.
    k.grid('stone',12,1,(u,v)=>[...point((u-.5)*.948,h0-.112+v*(.182+.272*Math.sin(u*Math.PI)),-recess+.075),
      u*.561,v*.411,.673],marble)
    return
  }
  const span=width-.413
  surface(frame===0?'sideMarble':'sideMarbleR',2,2,(s,t)=>[...local((s-.5)*span,.911+t*4.291,.032),s,t,1.033])
  for(const [y,r,c] of [[.927,.073,night],[1.03,.064,warm],[5.235,.091,night],[5.387,.082,ivory],
    [5.513,.084,night],[5.64,.051,warm]]){
    rod([-width*.494,y,.11],[width*.494,y,.11],r,c)
  }
}
export function chapelGlass(scene){
  for(const [i,f]of [[0,0],[1,2],[2,1]])lights(scene,corners[i],corners[i+1],f)
  for(const a of [-1,1]){
    const x=3.309*a
    for(let i=-2;i<=2;i++){
      const outer=Math.abs(i),radius=i===0?.148:outer===1?.099:.073
      const p=x+.133*i,d=43.831-.191*outer
      scene.spool(p,d,[[.837,radius*1.52],[1.604,radius*1.26],[1.726,radius],[19.131,radius],
        [19.388,radius*1.33],[19.673,radius*1.41],[19.85,radius*1.68],[19.991,radius*1.897],
        [20.109,radius*1.634],[20.211,radius]],warm,9)
    }
    scene.spool(x,43.834,[[19.406,.231],[19.554,.331],[19.68,.396],[19.888,.488],
      [20.006,.457],[20.079,.496],[20.14,.42]],ivory,10)
  }
}
