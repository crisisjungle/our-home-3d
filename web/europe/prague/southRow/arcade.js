// S7 records two pointed openings, followed by two wider arches and
// a shorter fifth opening on the return. The limits of the openings
// are measurable. There is no measured route through this property.
import {mix} from '../vitus/mesh.js'
import {piece,sheet} from './parts.js'
import {terrace,terraceObstacle} from './terrace.js'
import {faceMap} from './facade.js'
import {walls,limits,local} from './frame.js'

const foot=7.484
const openings=[
  [[2.155,1.216,10.674,12.312,.638],[5.755,1.236,10.65,12.293,.634],
    [10.142,1.777,10.55,12.307,.491],[15.221,1.80,10.543,12.252,.442]],
  [[3.153,1.119,10.628,12.158,.494]],
  [[1.518,.584,11.396,11.532,0],[4.158,1.209,10.506,11.449,0]],
  [[3.198,.901,11.699,11.893,0],[8.958,1.058,11.257,11.49,0],[12.041,.769,11.236,11.471,0]],
]
// No painting or view through the wall has been inferred here. Back
// panels record the dark openings visible between canopies and chairs.
function rear(b,k,f,x,r,depth,panel,spring){
  const gate=k<2,left=x-r,right=x+r
  const zone=k===1?1:x<4?1:x<8?2:x<12?3:4
  const image=gate?'rear'+zone:x<6?'oak':'display'
  piece(b,image,(s,t)=>f(...panel(s,t),depth),(_,v)=>
    gate?mix(1.273,.391,v*v):mix(1.182,.957,v),26,4)
  if(gate){
    if(k===0&&zone===4){
      // Brass rectangle in the fourth opening is behind the stand.
      sheet(b,'gold',f,x-.496,x-.148,9.935,10.223,depth+.021,1.33)
      b.prism('iron',f,x-.57,x-.077,10.227,10.325,depth,depth+.076,.37)
    }
    return
  }
  // Narrow Celetná recesses have a sill beneath the dark wood. The
  // shop was open on the 2013 plate and closed in the later view.
  const base=x<6?8.703:8.624
  for(const d of [-1,1]){
    const u=x+d*(r-.045)
    b.prism('iron',f,u-.027,u+.027,base,spring,depth,depth+.047,.415)
  }
  b.prism('stone',f,left,right,foot,base-.104,depth,.013,.607)
  b.prism('sand',f,left,right,base-.104,base,depth,.051,.767)
  b.prism('iron',f,left,right,base,base+.047,depth,depth+.118,.362)
}

// Recesses are measured back from the local plaster line. Door leaves
// remain closed. All panels stop at the individual curved soffits.
function arch(info,x,r,spring,peak,bend){
  const {b,f,k,uv,key,patch}=info
  const gate=k<2,shop=k===2
  const left=x-r,right=x+r
  const cut=t=>{
    const h=Math.abs(2*t-1)
    const top=Math.sqrt(Math.max(0,1-((h+bend)**2-bend*bend)/(1+2*bend)))
    return [mix(left,right,t),spring+(peak-spring)*top]
  }
  const depth=gate?-2.157:shop?-.24:-.304
  const low=k===0?12.397:12.849
  const head=(s,v)=>{
    const [u,y]=cut(s)
    return [u,mix(y,low,v)]
  }
  if(k===0)patch(left,right,low,12.852)
  if(shop)b.grid('shop',26,1,(s,t)=>f(...head(s,t)),(s,t)=>uv(...head(s,t)),1.026)
  else piece(b,k===0?'smooth':'paint',(s,t)=>f(...head(s,t)),k===0?1.053:1.089,26)
  const soffit=(s,t)=>f(...cut(s),mix(.017,depth,t))
  piece(b,gate?'smooth':'paint',soffit,(s,t)=>mix(gate?.374:.636,gate?.041:.267,t**.566),26,7)
  const raised=Array.from({length:29},(_,i)=>f(...cut(i/28),.018))
  b.rail('sand',raised,gate?.025:.048,6,gate?.589:.749)
  for(const u of [left,right]){
    piece(b,gate?'smooth':'paint',(i,t)=>f(u,mix(foot,spring,t),mix(0,depth,i)),
      (i,t)=>mix(gate?.586:.885,gate?.083:.475,i**.574)*mix(.829,1.,t),7,3)
    b.line('sand',f(u,foot,.018),f(u,spring,.018),gate?.019:.041,6,gate?.612:.803)
  }
  const panel=(s,t)=>{
    const [u,y]=cut(s)
    return [u,mix(foot,y,t)]
  }
  if(shop){
    b.grid(key,24,1,(s,t)=>f(...panel(s,t),depth),(s,t)=>uv(...panel(s,t)),.987)
    if(x>3){
      for(const h of [8.386,8.477]){
        const d=h>8.4?.035:.193
        b.prism('stone',f,left-.035,right+.035,h-.089,h,depth,d,.806)
        sheet(b,'toe',f,left-.035,right+.035,h-.088,h-.003,d+.001,.952)
      }
      b.line('iron',f(x,8.477,depth+.021),f(x,10.744,depth+.021),.024,5)
      for(const d of [-1,1])b.line('brass',f(x+.079*d,9.245,depth+.05),f(x+.079*d,9.538,depth+.05),.023,7)
    }else{
      b.prism('stone',f,left,right,foot,8.822,depth,.03,.709)
      sheet(b,'toe',f,left,right,foot,8.822,.032,.987)
      b.prism('stone',f,left-.016,right+.016,8.818,8.878,depth,.073,.811)
    }
  }else rear(b,k,f,x,r,depth,panel,spring)
}

function lower(info) {
  const {b,k,f,left,right,patch,raised}=info
  // The plaque and Moser lettering on this wall are in the 2020 plate.
  // The white projecting sign in the 2013 photograph is no longer there.
  function pier(a,c){
    if(c<=a)return
    if(k===2){
      patch(a,c,8.24,12.852)
      b.prism('stone',f,a,c,7.643,8.245,-.067,.054,.68)
      return
    }
    if(k===0){
      patch(a,c,12.397,12.853)
      // Only the last stone pier has red block joints over the full
      // height. On the other piers the rough facing ends at the lower
      // courses just above the seats, below a single field of plaster.
      if(a>16.8){
        b.grid('vault',2,3,(u,v)=>f(mix(a,c,u),mix(8.817,12.397,v)),
          (u,v)=>[.029+.954*u,.945-.926*v],1.086)
        sheet(b,'toe',f,a,c,foot,8.817,.013,1.147)
      }else{
        sheet(b,'smooth',f,a,c,10.056,12.397,0,1.053)
        sheet(b,'course',f,a,c,9.157,10.056,0,1.134)
        const h=a<4?8.422:a<9?8.672:8.824
        sheet(b,'base',f,a,c,h,9.157,.012,1.319)
        sheet(b,'toe',f,a,c,foot,h,.012,1.041)
      }
    }else{
      sheet(b,'paint',f,a,c,8.755,12.85,0,k===1?.792:1.089)
      sheet(b,'toe',f,a,c,foot,8.755,.014,k===1?.787:.962)
    }
  }
  let x=left
  for(const section of openings[k]){
    pier(x,section[0]-section[1])
    arch(info,...section)
    x=section[0]+section[1]
  }
  pier(x,right)
  if(k===0)sheet(b,'digits',f,11.667,11.899,11.976,12.143,.017)
  if(k===1||k===3){
    for(let h=8.774;h<12.823;h+=.594){
      let cursor=left
      for(const [x,r,spring,peak]of openings[k]){
        const space=h<=spring?r:h>peak+.081?0:r*Math.sqrt(1-((h-spring)/(peak+.081-spring))**2)
        if(!space)continue
        b.prism('stone',f,cursor,x-space-.093,h,h+.012,0,.012,.389)
        cursor=x+space+.093
      }
      b.prism('stone',f,cursor,right,h,h+.012,0,.012,.389)
    }
  }
  if(k===2){
    raised(6.387,7.251,12.216,12.656,.036)
    raised(3.163,5.228,11.753,12.368,.044)
  }
  if(k===3){
    // Celetná plaque on the corner and the later, smaller shop name.
    b.grid('street',1,1,(u,v)=>f(mix(.245,1.122,u),mix(12.705,12.29,v),.028),(u,v)=>[mix(.009,.082,u),mix(.882,.926,v)])
    b.grid('shop',1,1,(u,v)=>f(mix(5.143,7.197,u),mix(12.34,11.757,v),.039),
      (u,v)=>[mix(.419,.701,u),mix(.81,.836,v)])
  }
}

export function southObstacle(x,z){
  if(x<740||x>780||z< -116||z> -84)return false
  if(terraceObstacle(x,z))return true
  for(const [k,f]of walls.entries()){
    const [s,v]=local(f,x,z)
    if(s>=limits[k][0]-.101&&s<=limits[k][1]+.101&&v<.211&&v>-.523)return true
  }
  return false
}
export function arcade(b,ground){
  for(let k=0;k<4;k++)lower(faceMap(b,k))
  terrace(b,ground)
}
