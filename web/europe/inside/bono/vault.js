// The arc of the southern crossing and its three triangular webs are
// registered separately on tr56. Its boundaries are shared vertices in
// space. Corner reliefs and the keystone are separate closed volumes.
import {pos,mix,ivory,warm,night} from './space.js'
import {line,crown} from '../stone.js'
import {uv} from '../reliefs.js'
import wings from '../wings.json'
import {corners,chapelGlass} from './lights.js'

export const throat=4.938
const front=37.64,back=39.932,start=20.352,peak=27.196
const outer=t=>start+crown(t,throat,peak-start)
const inner=t=>20.826+crown(t,5.944,26.936-20.826)
const ash=0xd4ab80

function jambs({k,block,spool,pipe,curve,panel,surface,figure,story}){
  // Intersections of IT25-15 corner rays with the wall plane, assuming
  // a perpendicular return. Stop 34 cm short of the full photographic
  // plane so the last mullion remains clear. See registration.py for the remaining depth ambiguity.
  const first=39.362,last=41.012,wall=5.203
  const spans=[[16.522,19.701],[12.976,15.888],[9.642,12.253],[6.121,8.973],[3.013,5.491]]
  for(const a of [-1,1]){
    const east=a<0
    // IT25-7 and -15 place the exposed wall at z=37.857. The story
    // panels turn the corner behind the photographed bishop.
    const at=x=>a*(throat+x)
    if(!east){
      block(at(.96),0,37.938,1.937,20.398,1.521,0xd4bb99)
      block(at(.962),0,37.112,1.963,1.811,2.641,0xbba28a)
      for(const y of [.081,.184,1.68,1.778])block(at(.957),y,37.167,2.043,.092,2.743,warm)
      for(let i=0;i<=16;i++){
        const x=at(.03+1.875*i/16),d=37.163-.217*Math.sin(i*.19)
        pipe([[x,1.802,d],[x,start,d]],i%3?.051:.089,ivory,7)
        if(i%3!==0||i>13)continue
        const c=x+.166
        curve(8,t=>[c+.167*(2*t-1),12.345+.465*(1-Math.abs(2*t-1)),d-.091],.027,warm)
        spool(c,d-.092,[[12.748,.012],[12.896,.068],[13.175,.008]],warm,7)
      }
    }else{
      for(let i=0;i<=5;i++){
        const d=37.77+i*.128
        pipe([[at(-.021),1.812,d],[at(-.021),start,d]],.036,warm)
      }
    }
    // Keep the deeper end walls behind the carved story panels.
    block(at(.176),20.264,38.671,.352,25.336,.542,0xd8caba,'ashlar')
    const base=at(.96)
    block(base,20.198,37.97,2.03,.434,1.811,0xb18b66)
    block(base,20.596,37.91,2.146,.129,2.022,ivory)
    block(base,20.723,37.942,1.938,.484,1.91,0xcda681)
    panel(east?'archFootL':'archFootR',base,20.093,36.886,2.151,.64,1.128)
    figure(east?'actorL':'actorR',a*5.967,20.697,37.024,1.029,1.768,.278,1.165,.096*a)
    for(let j=0;j<8;j++)block(base+(j-3.5)*.24,20.163,36.932,.128,.119,.173,warm)
    // Alternating sculpted groups and busts. Not a single continuous
    // plate. The five fields each have a black recess and a marble return.
    const Q=(s,h,d=0)=>{
      const z=mix(first,last,east?s:1-s)
      return [a*(wall-d),h,z]
    }
    const region=(h0,h1,d,c,m='stone')=>k.grid(m,1,3,(s,t)=>
      [...pos(...Q(s,mix(h0,h1,t),d)),s*.55,t*(h1-h0)*.27],c)
    region(.69,20.72,-.083,ivory,'ashlar')
    for(let j=0;j<spans.length;j++){
      const [b,h]=spans[j]
      const key=(east?'east':'west')+j
      region(b-.103,h+.094,-.008,night)
      surface(key,12,20,(s,v)=>{
        const z=story(j*2+(east?0:1),s,v)
        return [...Q(s,mix(b,h,v),.016+.23*z),s,v,.934+.419*z]
      })
      for(const y of [b-.064,h+.062]){
        pipe([Q(-.015,y,.023),Q(1.015,y,.023)],.067,warm)
        pipe([Q(-.015,y-.044,.077),Q(1.015,y-.044,.077)],.026,ivory)
      }
      if(j){
        const top=spans[j-1][0]-.152
        region(h+.14,top,.026,night)
        region(h+.217,top-.077,.034,0xc59564)
      }
    }
    for(const t of [0,1]){
      for(const q of [-.043,.003,.046])pipe([Q(t+q,1.385,.043),Q(t+q,20.473,.043)],q===.003?.069:.039,q===.003?ivory:warm)
    }
    for(const [y,z,c]of [[1.039,.107,ivory],[1.679,.072,night],[1.86,.111,warm],[2.421,.111,night],
      [2.617,.084,ivory],[19.917,.074,night],[20.047,.071,warm],[20.145,.062,ivory],[20.265,.082,warm]])
      pipe([Q(-.029,y,.063),Q(1.029,y,.063)],z,c)
    for(const [z0,z1,x0,x1] of [[37.794,first+.031,throat,wall],[last-.017,back,wall,5.944]]){
      k.grid('ashlar',1,1,(s,v)=>[...pos(a*mix(x0,x1,s),20.949*v,mix(z0,z1,s)),s*.474,v*7.427,.823],warm)
    }
    // Seal the short top return to the carved intrados.
    k.grid('stone',3,1,(s,v)=>[...pos(a*mix(throat,5.944,s),
      mix(mix(start,20.826,s),25.86,v),mix(front,back,s)),s,v*1.439,.811],ash)
  }
}

function entrance({k,curve,surface,figure}){
  const point=(t,v)=>{
    const e=t*2-1
    return [mix(throat,5.944,v)*e,mix(outer(e),inner(e),v)-.114*Math.sin(v*Math.PI),
      mix(front,back,v)]
  }
  // Interpolate in the actual photograph instead of stretching a common
  // rectangular trim over the three decorated webs inside the arch.
  k.grid('wings',60,11,(t,v)=>{
    const e=Math.abs(2*t-1),ratio=.52*e+.48*e*e
    const ty=mix(.03+.244*ratio,.251+.331*ratio,v)
    return [...pos(...point(t,v)),...uv(wings,'archS',.502+(t-.5)*.981,1-ty),1.587]
  },0xffe5ae)
  for(const v of [0,.78,.953,1])curve(44,t=>point(t,v),v===.78?.049:.098,v===.78?night:ivory,8,'baseCourse')
  k.grid('stone',56,1,(t,v)=>{
    const x=t*2-1,h=outer(x)
    return [...pos(x*throat,mix(h,45.61,v),38.406),t*3.01,v*5.675]
  })
  // Two carved triangular fields beside the apex, below the upper sill.
  // The relief surfaces meet the arc directly at v=0.
  for(const a of [-1,1]){
    surface(a<0?'spandrelL':'spandrelR',30,7,(s,v)=>{
      const u=a<0?1-s:s
      const h=mix(outer(u),28.653,v)
      const ty=mix(.935*(.425*u+.575*u*u),0,v)
      return [a*throat*u,h,front-.072*v,s,1-ty,1.325]
    },0xffdfb2)
    figure(a<0?'reclineL':'reclineR',a*3.64,26.139,front-.131,1.971,2.018,.221,1.219)
  }
  figure('sun',0,26.617,39.385,1.187,.871,.206,1.163,0,1.836)
}

// Three sectors meet at the same boss. Points below are clicks on
// Hermoso Cuesta, tr56, shown at width 910. Each edge is used on both
// adjacent faces, so a figure can run uninterrupted into a rib.
const seams=[
  [[101,279],[155,249],[222,210],[286,181],[352,155],[418,135]],
  [[245,394],[274,315],[309,248],[339,194],[374,158],[418,135]],
  [[582,388],[563,321],[537,258],[503,205],[463,160],[418,135]],
  [[741,258],[681,231],[615,202],[553,180],[486,153],[418,135]]
]
const feet=[
  [[101,279],[135,252],[181,257],[211,286],[231,339],[245,394]],
  [[245,394],[309,365],[371,344],[421,335],[472,343],[532,363],[582,388]],
  [[582,388],[597,335],[617,282],[658,250],[701,238],[741,258]]
]
function run(points,s){
  const n=points.length-1,t=n*s,i=Math.min(n-1,Math.floor(t))
  return points[i].map((v,j)=>mix(v,points[i+1][j],t-i))
}
function texture(i,u,v){
  const a=run(seams[i],v),b=run(seams[i+1],v)
  const base=run(feet[i],u)
  const [x,y]=a.map((n,j)=>mix(n,b[j],u)+
    (base[j]-mix(seams[i][0][j],seams[i+1][0][j],u))*(1-v)**1.42)
  return [(x*540/910-40)/414,1-y*540/910/274]
}
function web({k,curve,spool}){
  for(let i=0;i<3;i++){
    const a=corners[i],b=corners[i+1]
    function fan(u,v){
      const edge=i===0?1-u:i===2?u:0
      const s=Math.sin(Math.PI*u)
      const x=mix(a[0],b[0],u)*(1-v),d=mix(mix(a[1],b[1],u),back,v)
      const h0=22.915+1.259*s-2.089*edge
      const h=mix(mix(h0,26.936,v)+.757*Math.sin(v*Math.PI),inner(x/5.944),edge)
      return [x,h,d,...texture(i,u,v)]
    }
    k.grid('wings',26,15,(u,v)=>{
      const [x,h,d,s,t]=fan(u,v*.997)
      return [...pos(x,h,d),...uv(wings,'archS',s,t),1.804-.145*v]
    },0xffe0a3)
    if(i>0){
      for(const shift of [-.118,0,.118])curve(22,t=>{
        const [x,h,d]=fan(0,t)
        return [x+shift,h-.052,d]
      },shift?.05:.111,shift?ash:warm,7)
    }
    curve(22,u=>fan(u,0).slice(0,3),.111,warm)
  }
  spool(0,back,[[26.712,.058],[26.784,.161],[26.892,.269],[27.067,.223],[27.151,.043]],warm,12)
}
export function architecture(scene){
  jambs(scene)
  chapelGlass(scene)
  entrance(scene)
  web(scene)
}
