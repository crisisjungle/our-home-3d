// Sant'Agnese. Independent details of Wilfredo Rodríguez's CC0 front
// view. Preserve pigment across the reliefs and the turning faces by
// measuring UV in each piece's own coordinates. One map for both towers.
import atlas from './navona/rainaldi.json'
import {tex} from './stonework.js'

const ivory=0xe1d9ce,stone=0xc9c2b8,belt=0x928a80,reveal=0x554e46
const clamp=t=>Math.max(0,Math.min(1,t))
const square=[[0,0],[1,0],[1,1],[0,1]]

export function sample(name,uv,gain=1.46){
  const [u,v,w,h]=atlas.cuts[name],[W,H]=atlas.size
  return tex('rainaldi',0xffffff,(p,i,x,y,z)=>{
    const [a,c]=uv?uv(p,i,x,y,z):square[i]
    return [(u+.5+clamp(a)*(w-1))/W,1-(v+.5+(1-clamp(c))*(h-1))/H]
  },gain)
}

// The visible spindle shoulders on the unblocked right-hand run in
// Grandmont and left-hand run in Wilfredor give the sequence below.
// A straight, tiled box left daylight under the ledge on the inner bends.
export const shafts=23
export function spindle(b,x,z,bottom,h,r,detail=8){
  const finish=sample('baluster',([,,q],i,u,y)=>[.5+(q-z)/(2.3*r),(y-bottom)/h],1.48)
  const profile=[[0,.91],[.167,.91],[.205,1.07],[.255,.91],[.287,.64],
    [.32,.94],[.401,1.07],[.515,.96],[.636,.57],[.713,.443],
    [.746,.644],[.81,.639],[.864,.893],[.945,.917],[1,1.053]]
  b.lathe(x,z,profile.map(([a,s])=>[bottom+a*h,s*r]),finish,detail,0,false)
}

function atticPost(b,x,z,top){
  b.box(x,23.638,z,.855,1.366,.813,stone)
  b.wall(x-.436,22.91,z,.872,1.456,sample('post',null,1.576))
  for(const [y,w,h,m] of [[23.133,1.017,.265,stone],[23.328,.911,.115,ivory],
    [24.059,.891,.104,stone],[24.15,.98,.088,ivory],[24.232,1.092,.08,belt],
    [24.337,1.122,.129,ivory]]){
    b.box(x,y,z,w*.94,h,w,m)
  }
  b.close(()=>{
    for(const sign of [-1,1])b.box(x-.452,23.708,z+.341*sign,.075,.637,.066,ivory)
    for(const y of [23.449,23.987])b.box(x-.456,y,z,.073,.056,.66,stone)
    if(top)b.box(x,24.399,z,.752,.058,.793,stone)
  })
}

// Parameterise by distance along the moulding, preserving the real rhythm
// of the balusters even where the tangent is nearly diagonal to the square.
export function gallery(b,curve,sign){
  const a=5.88,c=13.0
  const x=t=>curve(t)-.36
  const at=(t,y,d=0)=>[x(t)-d,y,sign*t]
  function band(start,end,rows,map){
    const n=Math.max(4,Math.ceil(4*(end-start)))
    const t=i=>start+(end-start)*i/n
    for(let i=0;i<n;i++){
      for(let j=1;j<rows.length;j++){
        const [lo,u]=rows[j-1],[hi,v,material]=rows[j]
        const m=material||(map?sample(map,([,y,z])=>[(Math.abs(z)-start)/(end-start),
          (y-rows[0][0])/(rows.at(-1)[0]-rows[0][0])],1.683):stone)
        b.surface([at(t(i),lo,u),at(t(i+1),lo,u),at(t(i+1),hi,v),at(t(i),hi,v)],m)
      }
    }
  }
  // Concentric profiles close the exposed soffits and meet the actual
  // curved wall. The attic has a blind recessed panel on either wing.
  band(a,c,[[17.737,-.378],[17.741,.071,reveal],[17.953,.095,ivory],
    [18.184,.012,stone],[18.234,.149,ivory],[18.324,.195,ivory],
    [18.601,.188,stone],[18.749,.301,belt],[18.832,.36,stone],[18.926,.381,ivory],
    [19.073,.457,stone],[19.21,.472,ivory],[19.27,.55,belt],[19.481,.544,ivory],
    [19.513,.331,stone],[19.571,.28,stone],[19.621,.19,ivory],[19.645,0,stone]])
  band(a,c,[[19.641,0],[22.83,0]],'attic')
  band(a,c,[[22.447,.012],[22.521,.062,stone],[22.568,.087,ivory],[22.672,.141,belt],
    [22.765,.167,ivory],[22.821,.25,stone],[22.879,.287,reveal],[22.984,.364,belt],
    [23.02,-.36,stone]])
  const l=6.53,r=11.786
  band(l,r,[[20.209,0],[20.213,.08,belt],[20.26,.128,ivory],[20.343,.128,stone],
    [20.386,.066,ivory],[20.406,.024,belt]])
  band(l,r,[[22.146,.021],[22.178,.049,stone],[22.237,.099,ivory],[22.273,.01,stone]])
  for(const p of [l,r]){
    const s=p===l?1:-1
    b.surface([at(p,20.218,.106),at(p+.095*s,20.322,.038),at(p+.095*s,22.18,.038),at(p,22.27,.106)],ivory)
  }
  // A short horizontal opening below the panel on the south and a
  // narrow vertical slot next to the tower, visible in the full plate.
  function vent(t,y,w,h){
    const start=t-w/2,end=t+w/2
    b.surface([at(start,y,.027),at(end,y,.027),at(end,y+h,.027),at(start,y+h,.027)],0x24221f)
    band(start,end,[[y-.034,.047],[y,.083,stone],[y+.026,.025,belt]])
  }
  vent(12.056,21.379,.155,.56)
  vent(sign<0?8.728:8.57,19.74,sign<0?.921:.661,.214)
  if(sign<0)vent(8.73,19.164,.952,.162)
  // The end blocks are solid. Leave their bases under the statue intact.
  for(const z of [13.017,21.294])atticPost(b,-2.404,z*sign,z<15&&sign>0)
  const t0=5.996,t1=12.653
  const run=[0]
  for(let i=1;i<=64;i++){
    const step=(t1-t0)/64,t=t0+i*step
    run.push(run.at(-1)+Math.hypot(step,x(t)-x(t-step)))
  }
  const byDistance=v=>{
    const q=v*run.at(-1),i=run.findIndex(u=>u>q)
    return t0+(t1-t0)*(i-1+(q-run[i-1])/(run[i]-run[i-1]))/64
  }
  band(a,t1,[[22.981,-.34],[22.981,.201,belt],[23.235,.179],[23.303,.213],
    [23.344,.193],[23.347,-.323,stone],[23.326,-.336,stone]],'foot')
  // A separate return prevents the handrail becoming a paper-thin strip
  // from above. The visible opening is between 23.34 and 24.09 m.
  band(a,t1,[[24.083,-.251],[24.083,.209,reveal],[24.138,.219],[24.223,.266],
    [24.361,.255],[24.41,.313],[24.466,.316],[24.471,-.271,stone]],'lip')
  band(a,t1,[[24.083,-.251],[24.471,-.271,stone]])
  band(a,t1,[[22.988,-.333],[23.33,-.333,stone]])
  for(let j=0;j<shafts;j++){
    const t=byDistance((j+.5)/shafts)
    spindle(b,x(t)-.019,t*sign,23.331,.767,.099)
  }
  // Join the plinths to the belfries with two shorter bays per side.
  for(const [low,high] of [[13.389,14.328],[20.503,20.959]]){
    const w=high-low,m=sign*(low+high)*.5
    b.box(-2.578,23.104,m,.415,.35,w,stone)
    b.box(-2.562,24.184,m,.479,.248,w,ivory)
    const count=low<18?3:2
    for(let i=0;i<count;i++)spindle(b,-2.592,sign*(low+(i+.5)*w/count),23.268,.804,.094)
  }
}
