// The wall photographs and the arcade sections meet at the same surveyed
// cornice. U increases from the east end of the square towards Karmelitská.
// Only the seven documented spans are hollow. Groin profiles, rebate depths
// and obscured shop thresholds are approximations from U0, E2, P94 and R9.
import {mix} from '../vitus/mesh.js'
import {corner} from './oriel.js'
import {shopfronts,signs} from './arcade.js'
import {petEnd} from './square.js'
import {arcades,faceAxis,axis as baseline,arcadePier as pier,arcadeBack as back} from './passage.js'

const plaster=[.96,0,.76],dark=[.68,0,.625],trim=[1.16,0,.73]
const lane=(u,y,d)=>faceAxis(u,y,-d)
const arch=(t,h)=>Math.sqrt(Math.max(0,1-(2*t-1)**2))*h
const unit=v=>Math.min(1,Math.max(0,v))
function sections(b,site,wall,make){
  const {a,b:end,arches,top,key}=site
  const axis=key==='pet'?faceAxis:baseline,spandrel=key==='pet'?'petLime':key
  const lane=(u,y,d)=>axis(u,y,-d)
  const {point}=make(wall)
  const toU=u=>(u-a)/(end-a)*1000
  const toV=y=>key==='pet'?petEnd+(top-y)/.01796:(wall.eave-y)/(wall.eave-wall.floor)*1000
  const facade=(u,y,d)=>key==='pet'?axis(u,y,d):point(toU(u),toV(y),d)
  const uv=(u,y)=>[toU(u)*.001,1-(wall.crown+toV(y))/(1000+wall.crown)]
  const base=wall.floor-.14
  // The lamps and tablet in U0 are also separate meshes. The area of
  // plaster over the red plate is free of foreground silhouettes.
  const fill=(s,t,u,y)=>key==='pet'?[(688+65*s)/1092,1-(765-42*t)/997]:uv(u,y)
  const up=(l,r,start)=>{
    b.grid(spandrel,2,4,(s,t)=>facade(mix(l,r,s),mix(start,top,t),.114),
      (s,t)=>fill(s,t,mix(l,r,s),mix(start,top,t)),plaster)
  }
  function support(l,r,low){
    if(r-l<.04)return
    up(l,r,low)
    // The faces in the survey are flush with the wall above. The cheeks
    // fade into the much deeper shadow below each arch. Make a single
    // continuous reveal instead of two co-planar quads on every jamb.
    const white=key==='cafe',stone=key==='pet'?'plinth':'bankStone'
    const albedo=(s,t)=>[.56+.44*unit(6*t)*(.88+.12*Math.sin(Math.PI*s)),0,.67]
    const ash=(s,t)=>[.173+.55*(1-s)**2+.14*Math.sin(Math.PI*t),0,.511]
    b.grid(stone,4,10,(s,t)=>lane(mix(l,r,s),mix(base,low,t),-.162),
      stone==='plinth'?null:(s,t)=>[s,.71+.049*t],albedo)
    for(const u of [l,r]){
      b.grid(key==='pet'?'petVault':'arcVault',5,8,(s,t)=>lane(u,mix(base,low,t),mix(-.162,pier,s)),null,ash)
      if(key==='pet')b.prism('plinth',axis,u-.024,u+.024,base,low-.077,.145,.174,[.94,0,.557])
    }
    b.grid('arcVault',3,5,(s,t)=>lane(mix(l,r,s),mix(base,low,t),pier),null,
      (s,t)=>[.55+.349*Math.sin(t*Math.PI),0,.43])
    if(white){
      // Rustication on the piers of 271/2 in P94, not horizontal
      // bands repeated as texture across all four faces of a block.
      for(let y=base+.409;y<low-.2;y+=.491){
        b.prism('plinth',axis,l,r,y-.023,y,-.003,.187,[.75,0,.71])
        b.prism('plinth',axis,l,r,y,y+.041,-.008,.199,[1.23,0,.73])
      }
    }
    b.prism('plinth',axis,l-.072,r+.072,low-.092,low+.048,-pier-.047,.225,trim)
    b.prism('plinth',axis,l-.034,r+.034,low-.173,low-.089,-pier-.021,.19,plaster)
  }
  if(key==='pet'){
    // Continuous stringcourse over the three keystones. The pair of
    // lower shadow lines is visible from the E2 side of the junction.
    for(const [h,r,grey] of [[15.676,.138,.64],[15.704,.187,.91],[15.738,.163,.823],
      [15.777,.214,1.07],[15.807,.175,.656],[15.841,.159,.876]]){
      b.prism('plinth',axis,.046,end-.04,h,h+.033,.089,r,[grey,0,.638])
    }
    for(const u of [6.29,13.047]){
      b.prism('plinth',axis,u-.013,u+.013,14.664,15.718,.112,.137,[.656,0,.692])
    }
  }
  let last=a
  for(const [l,r,spring,peak] of arches){
    // The traffic signs, waiting pedestrians and car roofs in the lower
    // part of the photographs are not a surface of the stone piers.
    const low=spring+.04
    support(last,l,low)
    const rise=peak-spring
    const rim=(s,offset=0)=>{
      const angle=(s-.5)*Math.PI
      return [mix(l,r,.5)+((r-l)*.5+offset)*Math.sin(angle),spring+(rise+offset)*Math.cos(angle)]
    }
    const outside=(s,t)=>{const [x,y]=rim(s);return [x,mix(y,top,t)]}
    b.grid(spandrel,32,3,(s,t)=>facade(...outside(s,t),.114),(s,t)=>fill(s,t,...outside(s,t)),plaster)
    // Continuous curved intrados. Each opening spans the full depth of
    // the outer pier. Never place an opaque material across a passage.
    b.grid('soffit',32,7,(s,t)=>lane(...rim(s),mix(-.171,pier,t)),null,
      (s,t)=>[.73+.76*(1-t)**2+.18*Math.sin(s*Math.PI),0,.55])
    for(const [w,h,d] of [[.012,.056,.21],[.065,.089,.169],[.109,.153,.204],[.163,.188,.159]]){
      b.grid(key==='pet'?'plinth':'bankStone',32,3,(s,t,i,j)=>lane(...rim(s,mix(w,h,t)),
        -[.093,d,d,.091][j]),null,jambColor(key,w))
    }
    if(key==='pet')keyStone(b,(l+r)*.5,peak)
    last=r
  }
  support(last,end,arches.at(-1)[2]+.04)
  const boundaries=[a,...arches.slice(1).map(([l],i)=>(l+arches[i][1])*.5),end]
  for(let j=0;j<arches.length;j++){
    const left=boundaries[j],right=boundaries[j+1]
    const [l,r,spring,peak]=arches[j]
    // Two intersecting barrels make the groin vault. At the street edge
    // its transverse section matches the opening, including its spring.
    const vault=key==='pet'?'petVault':'arcVault'
    b.grid(vault,28,18,(s,t)=>{
      const u=mix(left,right,s)
      const rise=Math.max(arch(unit((u-l)/(r-l)),peak-spring),arch(t,(back-pier)*.333))
      return lane(u,spring+rise,mix(pier,back,t))
    },(s,t)=>[j%2?s:1-s,j===1?1-t:t],(s,t)=>[
      (key==='pet'?.27:.81)*(.425+.652*Math.sin(s*Math.PI))*(1-.512*t),0,.522])
    if(j||a>0){
      // The next vault need not share the same spring height.
      const adjacent=j?arches[j-1]:arcades.find(q=>q.b===a).arches.at(-1)
      const low=Math.min(spring,adjacent[2])
      b.grid(vault,18,2,(s,t)=>lane(left,mix(low+arch(s,(back-pier)*.333)-.012,top,t),
        mix(pier,back,s)),null,[.31,0,.42])
    }
    if(j){
      const rib=Array.from({length:19},(_,i)=>lane(left,Math.min(spring,arches[j-1][2])+arch(i/18,(back-pier)*.333),
        mix(pier,back,i/18)))
      b.rail(vault,rib,.052,6,[.272,0,.551])
    }
  }
}
function jambColor(key,width){
  return key==='pet'?[width<.031?.746:width<.087?1.172:width<.139?.628:1.014,0,.7]:[.9+width,0,.69]
}

function keyStone(b,u,y){
  // The three keys in E2 are narrower at the soffit than at the cornice.
  const xyz=(s,t,d)=>lane(u+(s-.5)*(.322+.137*t),y-.012+.426*t,d)
  b.grid('plinth',3,3,(s,t)=>xyz(s,t,-.263),null,trim)
  for(const s of [0,1])b.grid('plinth',2,1,(t,v)=>xyz(s,t,-.261+.161*v),null,plaster)
  for(const t of [0,1])b.grid('plinth',2,1,(s,v)=>xyz(s,t,-.263+.162*v),null,dark)
  b.ring('plinth',faceAxis,u,y+.167,.266,.056,.015,15,trim)
  for(const dir of [-1,1]){
    b.rail('plinth',[lane(u+dir*.111,y+.11,-.268),lane(u+dir*.142,y+.32,-.268),
      lane(u+dir*.187,y+.37,-.268)],.014,5,trim)
  }
}

export function shelter(b,walls,make,ground){
  for(const site of arcades)sections(b,site,walls.find(w=>w.name===site.key),make)
  shopfronts(b,ground)
  signs(b,ground)
  corner(b)
}
