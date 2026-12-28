// Kostel sv. Tomáše, Malá Strana · western front and Letenská aisle.
// IPR owner 75601 and KR 100019428244–336, metres in the Prague datum.
// W runs from the belfry to the street. S runs east along Letenská.
// Keep the surveyed hip, clerestory and spire. Only the flat wall proxies
// cutting the portals have to go. The cartouches are traced in detail.webp.
import {Color,ShapeUtils,Vector2} from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {frame,mix,TAU} from '../../vitus/mesh.js'
import relief from './detail.webp'
import cobbles from '../boxes.webp'
import kerb from '../../mostecka/kerb.webp'
import pavement from './pavement.bin'
import plates from './detail.json'

export const thomasFrontMaps={tRelief:relief,tCobbles:cobbles,tKerb:kerb}
export const thomasFrontPigments={tPlaster:0xffffff}
const W=frame([-452.8,-251],[-451.25,-237.65])
const S=frame(W.plan(0,0),W.plan(0,-40))
const local=(x,z)=>[(x-W.a[0])*W.dx+(z-W.a[1])*W.dz,(z-W.a[1])*W.dx-(x-W.a[0])*W.dz]
const F='tPlaster',P='tRelief'
const C=hex=>new Color(hex).toArray()
const tint=(c,q)=>c.map(x=>x*q)
const wall=C(0xedd4a8),wash=C(0xf1dfbe),ashlar=C(0xbeb1a0),white=C(0xe2dccf),lime=C(0xd3cec4)
const red=C(0xc7735d),rust=C(0x9f5343),marble=C(0x92776a),bronze=C(0x393034),shade=C(0x4a3c37)
const iron=C(0x302c2d),metal=C(0x68877f),eaves=C(0x513e35),gold=C(0xc39249)
const span=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count,i))
const mirror=(u,half)=>[...half.slice(1).reverse().map(([x,y,...v])=>[u-x,y,...v]),...half.map(([x,y,...v])=>[u+x,y,...v])]
const crossPlan=[
  [-5.30,.50],[-3.74,.54],[-3.34,-.60],[-.30,-.57],[-.14,.25],[.10,.67],[.82,.78],
  [1.66,1.01],[2.60,1.18],[3.61,1.41],[3.75,.71],[4.02,-.64],[5.2,-.62],[8.92,-.61],
  [9.30,1.47],[10.99,1.04],[11.21,1.06],[11.92,.90],[12.67,.80],[12.86,.77],
  [13.29,.30],[13.27,-.40],[16.40,-.41],[16.41,.37],[16.80,.87],[18.55,.73],[18.56,.13],
  [19.06,-.28],[19.97,-1.34],[19.51,-1.73],[18.87,-2.25]]
const sidePlan=[
  [2.25,18.87],[2.66,18.88],[8.14,18.94],[8.12,20.63],[9.54,20.64],[9.52,18.95],
  [11.97,19.00],[14.87,19.05],[14.92,20.67],[16.39,20.63],[16.38,19.74],[16.65,19.51],
  [16.95,19.01],[21.09,18.97],[21.33,19.57],[21.57,19.84],[21.61,20.70],[23.14,20.70],
  [23.09,20.17],[25.43,19.97],[29.8,20.05],[29.85,18.97],[35.39,19.00],[35.35,19.94],[36.51,19.94]]
const bollards=[[12.347,2.28,8.16],[14.389,2.329,8.147],[16.54,2.376,8.136]]
const bounds=(x,z)=>x>=-456&&x<=-413&&z>=-257.3&&z<=-228
function inside(plan,x,y){
  // Short returns can double back across an abscissa. Test the segment
  // itself instead of treating the whole projection as an obstruction.
  for(let i=1;i<plan.length;i++){
    const [a,d]=plan[i-1],[b,e]=plan[i]
    if(x<Math.min(a,b)-.035||x>Math.max(a,b)+.035)continue
    const t=a===b ? .5 : Math.max(0,Math.min(1,(x-a)/(b-a)))
    if(y<mix(d,e,t)+.035)return true
  }
  return false
}
export function thomasFrontObstacle(x,z){
  if(!bounds(x,z))return false
  const [u,d]=local(x,z),s=-d
  if(s>=2.25){
    if(Math.abs(s-19.024)<1.586&&u>18.68&&u<19.41)return true
    return u>=13.24&&inside(sidePlan,s,u)
  }
  if(s< -1.56)return bollards.some(([a,z])=>Math.hypot(u-a,d-z)<.097)
  if(d>-.433&&d<.647&&u>13.175&&u<16.519)return true
  if(d>-.597&&d<.535&&u> -3.568&&u< -.209)return true
  if((d<1.432&&u>3.54&&u<5.171)||(d<1.464&&u>7.793&&u<9.333))return true
  if(Math.abs(u-6.45)<2.1&&d<-.09)return true
  return inside(crossPlan,u,d)
}

const gableLift=t=>33.75-1.66*(1-(1-Math.min(1,t/4.34))**2.33)
export function thomasFrontCrown(x,z){
  if(!bounds(x,z))return null
  const [u,d]=local(x,z),s=-d
  if(u>=6.377&&u<=7.554&&d>=-1.93&&d<=-.556)return 35.667
  if(d<=1.83&&d>=-1.2&&u>=-.34&&u<=13.56){
    const a=Math.abs(u-7.04)
    if(a<4.79&&d<.89)return gableLift(a)+.473
    return d<1.14?32.63:22.37
  }
  if(s>=-1.24&&s<=2.26&&u>13.42&&u<=20.33)return u<16.7?Math.max(21.53,22.81-(u-13.43)*.4):21.13
  if(s>=2.18&&s<=23.53&&u>18.79&&u<21.48){
    if(s>14.46)return Math.abs(s-19.04)<.55?24.15:22.52
    if(u<(s>=7.8&&s<9.89?21.16:19.48))return 20.58
  }
  if(s>=15.05&&s<=23.55&&u>=13.32&&u<14.21)return 32.07-.415*Math.abs(s-19.36)
  return null
}

export function maskThomasFront(meshes,header){
  const id=header.features.findIndex(f=>f[0]==='75601')
  if(id<0)throw Error('Missing St Thomas church')
  for(const [kind,n,match] of [
    ['wall2',2,(u,d)=>u>-.01&&u<W.w+.01&&Math.abs(d)<.01],
    ['wall4',3,(u,d)=>u>19.26&&u<19.4&&d< -1.27&&d> -23.03]
  ]){
    const m=meshes[kind]
    let count=0
    for(let i=0;i<m.owners.length;i++){
      if(m.owners[i]!==id)continue
      if(![0,1,2].every(j=>{
        const pos=m.indices[i*3+j]*3
        return match(...local(m.position[pos],m.position[pos+2]))
      }))continue
      m.superseded??=new Uint8Array(m.owners.length)
      m.superseded[i]=1
      count++
    }
    if(count!==n)throw Error('St Thomas '+kind+' no longer matches the portal returns ('+count+')')
  }
}

function uv(key,s,t){
  const [x,y,w,h]=plates[key]
  return [(x+.5+s*(w-1))/1536,(y+.5+t*(h-1))/1024]
}
function photo(b,key,f,l,r,lo,hi,d,q=1){
  b.face(P,f(l,lo,d),f(r,lo,d),f(r,hi,d),f(l,hi,d),q,
    [uv(key,0,1),uv(key,1,1),uv(key,1,0),uv(key,0,0)])
}
function sheet(b,f,path,d,c,key,tex){
  const triangles=ShapeUtils.triangulateShape(path.map(([u,y])=>new Vector2(u,y)),[])
  const p=path.map(([u,y,z])=>f(u,y,z??d))
  for(const [i,j,k]of triangles){
    b.face(key?P:F,p[i],p[j],p[k],null,c,key?[i,j,k].map(i=>uv(key,...tex(...path[i]))):undefined)
  }
}
function wallPath(b,f,path,lo,hi,c){
  for(let j=1;j<path.length;j++){
    const [l,a]=path[j-1],[r,z]=path[j]
    b.face(F,f(l,lo,a),f(r,lo,z),f(r,hi,z),f(l,hi,a),c)
  }
}
function block(b,f,u,w,lo,hi,a,d,c){
  b.prism(F,f,u-w/2,u+w/2,lo,hi,a,d,c)
}
// Sweep a cut profile. Offsets are normal to the silhouette of an arch,
// vertical on horizontal entablatures. Split the arrises for flat normals.
function sweep(b,f,path,section,c,arch=false){
  const edge=path.map((p0,i)=>{
    if(!arch)return [0,1]
    const normal=([a,h],[u,v])=>[(h-v)/Math.hypot(u-a,v-h),(u-a)/Math.hypot(u-a,v-h)]
    if(!i)return normal(p0,path[1])
    if(i===path.length-1)return normal(path[i-1],p0)
    const a=normal(path[i-1],p0),z=normal(p0,path[i+1])
    const k=Math.max(.77,1+a[0]*z[0]+a[1]*z[1])
    return [(a[0]+z[0])/k,(a[1]+z[1])/k]
  })
  const at=(i,[h,v])=>f(path[i][0]+edge[i][0]*h,path[i][1]+edge[i][1]*h,path[i][2]+v)
  for(let j=1;j<section.length;j++){
    const q=tint(c,section[j][2]??1)
    b.grid(F,path.length-1,1,(s,t,p,r)=>at(p,section[j+r-1]),null,q)
  }
}
const cornice=[
  [0,-.29],[0,.025,.52],[.046,.095,.72],[.092,.087],[.162,.203,.73],
  [.226,.203],[.254,.162,.9],[.285,.265,.69],[.369,.265,1.05],[.384,-.31,.82]]
function ledge(b,f,path,c=white,scale=1){
  sweep(b,f,path,cornice.map(([h,d,q])=>[h*scale,d*scale,q]),c)
}
const archPath=(x,lo,sill,w,h,n=10)=>[[x-w,lo],...span(n,t=>[x-w*Math.cos(Math.PI*t),sill+h*Math.sin(Math.PI*t)]),[x+w,lo]]
const atDepth=(path,d)=>path.map(([u,y])=>[u,y,d])
const reveal=[[0,0],[0,.19,.54],[.047,.223,.87],[.13,.223],[.166,.185,.81],[.227,.183]]
function border(b,f,path,d,c,profile=reveal){
  sweep(b,f,atDepth(path,d),profile,c,true)
}
function portalGlass(b,f,path,d,c,key,q=1){
  const X=path.map(v=>v[0]),Y=path.map(v=>v[1])
  const l=Math.min(...X),r=Math.max(...X),lo=Math.min(...Y),hi=Math.max(...Y)
  sheet(b,f,path,d,key?q:c,key,(u,y)=>[(u-l)/(r-l),(hi-y)/(hi-lo)])
}
function cove(b,f,u,y,d,w,h){
  const arch=archPath(u,y,y+h-w,w,w*.81,8)
  portalGlass(b,f,arch,d,tint(wall,.63))
  border(b,f,arch,d,white,[[0,0],[.055,.085,.77],[.096,.088]])
  block(b,f,u,w*2.13,y-.097,y+.015,d-.02,d+.143,lime)
}
function scroll(b,f,x,y,d,r,s,c=white){
  const p=span(13,t=>{
    const a=t*TAU*1.18-.71,R=r*mix(1,.14,t)
    return f(x+s*R*Math.cos(a),y+R*Math.sin(a),d)
  })
  b.rail(F,p,t=>r*(.189-.072*t),4,c)
}


// Pixel profiles follow separate close-ups of the two overdoors. Keep the
// recesses empty behind the projected figures. A flat duplicated saint on
// the back wall becomes visible immediately from the tram tracks.
function niche(b,f,x,d,west){
  const name=west?'augustine':'thomas'
  const [cx,bottom,y0,rx,ry,l,t]=west?[245,537,14.105,.0102,.01037,50,50]:[245,601,12.244,.00619,.006304,0,58]
  const u=p=>x+rx*(p-cx),h=v=>y0+(bottom-v)*ry
  const tex=(p,v)=>[(p-l)/plates[name][2],(v-t)/plates[name][3]]
  const at=(p,v,z)=>f(u(p),h(v),d+z)
  const xyz=(path,z)=>path.map(([p,v])=>[u(p),h(v),d+z])
  function relief(path,z,base,c=rust,bright=1){
    const front=xyz(path,z)
    sheet(b,f,front,d,bright,name,(a,y)=>tex(cx+(a-x)/rx,bottom-(y-y0)/ry))
    for(let i=0;i<path.length;i++){
      const a=path[i],e=path[(i+1)%path.length]
      b.face(F,at(...a,z),at(...a,base),at(...e,base),at(...e,z),c)
    }
  }
  function robes(rows,rear,rise){
    const count=rows.length-1
    b.grid(P,8,count,(s,t,ix,i)=>{
      const [y,l,r,q]=rows[i]
      const width=rise*(q??1)
      return at(mix(l,r,s),y,rear+width*Math.sin(s*Math.PI)**.63)
    },(s,t,p,ix,i)=>uv(name,...tex(mix(rows[i][1],rows[i][2],s),rows[i][0])),1.03)
    for(const k of [1,2])b.grid(F,1,count,(s,t,j,i)=>at(rows[i][k],rows[i][0],mix(.064,rear,s)),null,bronze)
    for(const i of [0,count]){
      const [y,a,z,q]=rows[i]
      b.grid(F,8,1,(s,t)=>at(mix(a,z,s),y,mix(.064,rear+rise*(q??1)*Math.sin(s*Math.PI)**.63,t)),null,bronze)
    }
  }
  if(west){
    // Augustine of Hippo, J. Kohl. Bell-shaped shell, garlands, mitre,
    // crozier, raised hand and a carved console above the broken pediment.
    const recess=archPath(x,h(456),h(224),.876,.645)
    portalGlass(b,f,recess,d+.021,tint(shade,1.19))
    border(b,f,recess,d+.023,rust,[[0,0],[0,.106,.68],[.126,.111]])
    relief([[113,139],[132,111],[236,85],[340,102],[371,137],[367,191],[322,172],[254,159],[144,174],[112,197]],.101,.015)
    relief([[130,87],[184,84],[213,76],[245,58],[277,75],[312,84],[362,94],
      [383,113],[391,136],[377,142],[351,131],[314,122],[283,118],[244,102],
      [206,120],[154,121],[130,132],[107,139],[96,126],[99,111],[130,103]],.286,.07,red)
    relief([[96,186],[105,123],[130,128],[157,148],[203,138],[217,119],[249,113],
      [273,121],[287,141],[348,148],[372,130],[382,147],[386,197],[363,185],[340,170],
      [293,160],[267,172],[217,172],[186,158],[130,165]],.151,.043,white)
    relief([[104,201],[122,176],[167,161],[210,145],[223,157],[257,158],[286,150],[346,166],
      [383,199],[364,237],[318,228],[291,232],[268,219],[226,216],[180,235],[142,229]],.144,.012)
    relief([[97,455],[112,364],[120,235],[104,200],[142,196],[176,213],[159,453]],.19,.032)
    relief([[331,453],[314,221],[355,198],[380,200],[364,237],[383,427],[389,459]],.19,.032)
    relief([[128,213],[178,213],[172,232],[128,232]],.247,.173)
    relief([[313,217],[361,220],[358,238],[317,236]],.247,.173)
    relief([[98,449],[162,449],[197,452],[290,453],[383,452],[392,469],[392,522],
      [414,549],[313,535],[301,556],[189,556],[179,535],[70,553],[93,515]],.145,.01)
    relief([[98,453],[390,456],[389,466],[97,465]],.211,.12)
    relief([[204,427],[287,428],[285,456],[291,483],[282,512],[277,522],
      [282,545],[208,543],[211,518],[204,502],[201,480],[208,459]],.374,.108,bronze)
    robes([[221,232,238,.32],[237,230,252,.55],[248,234,261,.69],[255,233,265,.74],
      [268,235,270,.65],[276,217,266,.72],[283,204,283,.83],[292,197,296,.91],
      [309,187,301],[328,182,299],[344,177,290],[359,173,282],[371,188,279],
      [382,195,286],[392,195,291],[401,204,284],[411,209,286],[422,199,283,.78],[430,204,285,.78]],.232,.346)
    robes([[218,202,207,.16],[226,197,211,.38],[237,195,209,.42],[247,191,211,.47],
      [253,190,213,.49],[260,188,221,.56],[270,184,239,.6],[278,183,235,.64],
      [296,181,221,.71],[324,179,215,.7],[343,176,214,.49],[359,174,209,.22]],.26,.265)
    b.rail(F,[at(244,415,.49),at(275,301,.599),at(292,246,.479)],.016,5,gold)
    const crook=[[292,246],[302,242],[309,230],[302,219],[291,220],[287,225],[291,233],[297,230]]
    b.rail(F,crook.map(([p,v])=>at(p,v,.478)),.021,5,gold)
  }else{
    // St Thomas stands in the red side surround. The gilded spear,
    // volutes and mantle are distinct from the Augustine niche.
    const recess=archPath(x,h(602),h(341),.592,.639)
    portalGlass(b,f,recess,d+.029,tint(rust,.36))
    border(b,f,recess,d+.032,rust,[[0,0],[0,.122,.76],[.1,.124]])
    // The 2025 frontal view shows the shell, book and hand on the spear
    // more clearly than the 2014 photograph used for the portal leaves.
    relief([[10,600],[1,559],[6,518],[22,492],[49,481],[79,482],[99,458],
      [104,320],[103,227],[126,193],[148,177],[146,153],[345,153],[346,179],
      [387,211],[393,225],[389,303],[390,474],[413,485],[441,471],[468,481],
      [490,503],[499,524],[499,571],[476,600],[334,601],[339,331],
      [334,302],[315,265],[278,242],[241,238],[208,244],[181,262],[158,296],
      [153,327],[146,601]],.177,.018)
    relief([[110,133],[128,129],[147,119],[172,91],[189,74],[219,68],[247,63],
      [288,66],[310,68],[342,102],[369,119],[380,122],[374,145],[353,163],[137,173]],.271,.062)
    relief([[102,219],[135,202],[159,195],[156,170],[337,162],[336,188],[372,201],
      [395,220],[388,227],[334,206],[328,181],[162,186],[161,205],[103,231]],.215,.077)
    relief([[0,602],[499,600],[499,614],[0,619]],.221,.015)
    relief([[152,338],[159,294],[187,263],[222,240],[247,235],[270,238],[299,252],[326,278],
      [341,317],[339,346],[319,337],[272,345],[261,285],[232,284],[226,335],[193,339]],.115,.044)
    robes([[284,237,253,.27],[289,232,265,.53],[301,228,265,.64],[311,232,264,.66],
      [320,228,265,.71],[332,219,277,.79],[344,211,291,.87],[362,191,299,.97],
      [379,188,309],[393,192,315],[407,198,310],[424,199,297],[446,205,302],
      [463,207,311],[473,205,301],[488,202,297],[505,201,287],[527,201,291],
      [539,195,287],[548,193,291],[562,207,286,.73],[572,209,283,.68]],.142,.311)
    b.rail(F,[at(219,554,.306),at(208,362,.461),at(203,305,.409)],.013,5,gold)
    const [a,y,z]=at(203,306,.409)
    b.lathe(F,a,y,z,[[0,.031],[.043,.048],[.077,.034],[.104,.05],[.151,.043],[.294,.007]],7,gold)
    block(b,f,x,.455,h(604),h(570),d+.025,d+.329,marble)
  }
}
function doors(b,f,x,d,west){
  const bottom=west?8.28:7.89,w=west?1.269:.907,spring=west?11.5:10.793
  const edge=west?2.235:1.647
  const top=west?13.33:11.26,peak=west?14.11:12.09
  const post=west?.449:.296
  const arch=west?archPath(x,bottom+.37,spring,w,1.248,15):[[x-w,bottom],[x-w,spring],[x+w,spring],[x+w,bottom]]
  if(west){
    block(b,f,x,w*2,bottom,bottom+.40,d-.01,d+.051,iron)
    const spandrel=[[x-edge+.29,spring-.05],[x-edge+.29,top],[x+edge-.29,top],
      [x+edge-.29,spring-.05],...arch.slice(1,-1).reverse()]
    sheet(b,f,spandrel,d+.117,tint(marble,.861))
  }else{
    block(b,f,x,w*2+.579,spring+.159,top,d+.077,d+.174,marble)
    block(b,f,x,edge*2-.438,top+.068,peak+.093,d-.037,d+.063,rust)
  }
  portalGlass(b,f,arch,d+.062,bronze,west?'bronzeW':'bronzeS')
  border(b,f,arch,d+.051,marble,[[0,0],[0,.181,.59],[.076,.182],[.096,.236,.74],
    [.141,.236],[.179,.206,.87],[.262,.192],[.282,.212],[.304,.177]])
  for(const s of [-1,1]){
    const a=x+s*(edge-.298)
    block(b,f,x+s*(w+.303),.497,bottom,spring,d-.018,d+.124,tint(marble,.91))
    block(b,f,a,post,bottom-.035,top,d-.036,d+.233,marble)
    block(b,f,a,post+.062,bottom-.033,bottom+.241,d+.041,d+.257,tint(marble,.83))
    block(b,f,a,post+.09,top-.63,top-.557,d+.04,d+.314,tint(marble,.78))
    block(b,f,a,post+.079,top-.545,top-.265,d+.029,d+.29,marble)
    if(west)block(b,f,x+s*(w+.164),.405,spring-.043,spring+.062,d+.025,d+.337,marble)
  }
  block(b,f,x,2*edge-.439,west?12.992:10.88,top,d+.052,d+.218,marble)
  photo(b,'portalStone',f,x-edge+.498,x+edge-.498,west?13.016:10.924,top-.064,d+.23,.86)
  block(b,f,x,2*edge,top-.046,top+.039,d-.033,d+.406,tint(marble,.78))
  const left=[x-edge,top+.027,d+.29],right=[x+edge,top+.027,d+.29]
  const lintel=[left,[x,peak,d+.29],right]
  sheet(b,f,lintel,d,west?tint(rust,.69):wall)
  for(const s of [-1,1]){
    const gap=west?.621:0
    sweep(b,f,[[x+s*gap,mix(peak,top+.027,gap/edge),d+.328],[x+s*edge,top+.027,d+.328]],
      [[-.015,-.29],[-.015,.048,.59],[.06,.113],[.087,.113],[.133,.207,.71],[.199,.207],[.214,-.316,.73]],marble)
  }
  block(b,f,x,.036,bottom+.02,west?12.69:spring,d+.061,d+.097,iron)
  block(b,f,x,edge*2-.28,bottom-.198,bottom,d-.04,d+.568,ashlar)
  block(b,f,x,edge*2-.18,bottom-.263,bottom-.11,d-.04,d+.809,tint(ashlar,.82))
  niche(b,f,x,d,west)
}

// The stone architrave bends in plan as well as elevation. The cap projects
// beyond the measured masonry crest (7.04, 33.75, .22) by about 44 cm.
const crestAxis=7.04
function westTop(b){
  const x=crestAxis,y0=30.35
  const path=mirror(x,span(10,t=>{
    const a=4.41*t
    return [a,gableLift(a),.22+.126*t*t]
  }))
  const cap=[[0,-.23],[0,.044,.61],[.078,.124],[.141,.121],[.218,.202,.69],
    [.28,.226,.9],[.337,.336,.71],[.437,.336],[.458,-.67,.8]]
  const face=(i,y,z)=>W(path[i][0],y,z)
  for(let i=1;i<path.length;i++){
    const [,lo,l]=path[i-1],[,hi,r]=path[i]
    const pl=path[i-1][0],pr=path[i][0]
    // No opaque backing inside the small quatrefoil-like aperture.
    const base=pl>=x-1.77&&pr<=x+1.77?31.27:y0
    if(pl>=x-1.77&&pr<=x+1.77){
      b.face(F,face(i-1,y0,l),face(i,y0,r),face(i,base,r),face(i-1,base,l),wall)
    }else b.face(F,face(i-1,y0,l),face(i,y0,r),face(i,hi,r),face(i-1,lo,l),wall)
    b.face(F,face(i-1,y0,-.536),face(i,y0,-.536),face(i,hi,-.536),face(i-1,lo,-.536),tint(lime,.82))
    b.face(F,face(i-1,lo,l),face(i,hi,r),face(i,hi,-.536),face(i-1,lo,-.536),ashlar)
  }
  // The recess is bounded by the same painted outline on all four sides.
  // Break the two horizontal strips around it rather than covering the
  // reveal with a second photograph of the window.
  const ridge=path.filter(([u])=>Math.abs(u-x)<1.77)
  const opening=mirror(x,[[0,32.663],[.34,32.611],[.67,32.49],[.94,32.335],[1.08,32.208],[1.126,32.036]])
  const ring=[...opening,[x+1.076,31.82],[x+.923,31.67],[x+.82,31.599],
    [x-.82,31.599],[x-.923,31.67],[x-1.076,31.82]]
  const edge=[...ridge.map(([a,h,d])=>[a,h,d]),[x+1.764,31.269,.24],[x-1.764,31.269,.24]]
  const triangles=ShapeUtils.triangulateShape(edge.map(([a,h])=>new Vector2(a,h)),[ring.map(([a,h])=>new Vector2(a,h))])
  const skin=[...edge,...ring.map(([u,h])=>[u,h,.22])]
  for(const [a,c,e]of triangles)b.face(F,W(...skin[a]),W(...skin[c]),W(...skin[e]),null,wall)
  const rim=mirror(x,[[0,33.354],[.41,33.012],[.91,32.816],[1.49,32.557],
    [1.44,32.134],[1.514,31.824],[1.502,31.596],[1.373,31.537],[1.373,31.383]])
  const ids=ShapeUtils.triangulateShape(rim.map(([a,h])=>new Vector2(a,h)),[ring.map(([a,h])=>new Vector2(a,h))])
  const rosette=[...rim,...ring]
  for(const [a,c,e]of ids){
    const vertices=[a,c,e].map(i=>rosette[i])
    b.face(F,...vertices.map(([u,h])=>W(u,h,.299)),null,red)
  }
  const seal=mirror(x,[[0,33.328],[.337,33.057],[.281,32.783]])
  sheet(b,W,seal,.326,1,'seal',(u,y)=>[(u-x)/.791+.5,(33.355-y)/.603])
  for(let i=0;i<ring.length;i++){
    const a=ring[i],z=ring[(i+1)%ring.length]
    b.face(F,W(...a,.299),W(...z,.299),W(...z,-.143),W(...a,-.143),tint(rust,.61))
  }
  portalGlass(b,W,ring,-.143,C(0x1f1e21))
  block(b,W,x,.046,31.599,32.656,-.144,-.083,iron)
  block(b,W,x,2.11,31.905,31.956,-.144,-.082,shade)
  sweep(b,W,path,cap,white)
  sweep(b,W,path,[[.443,.35],[.476,.35],[.469,-.773,.7]],metal)
  // The rectangular chimney immediately behind the gable is visible in
  // both opposite-square photographs, distinct from the dark ridge.
  block(b,W,6.965,.966,31.67,35.56,-1.842,-.645,tint(lime,.924))
  block(b,W,6.965,1.048,35.355,35.577,-1.902,-.586,ashlar)
  block(b,W,6.965,1.157,35.527,35.663,-1.929,-.559,white)
  for(const s of [-1,1]){
    const p=x+s*4.84
    block(b,W,p,1.642,30.775,31.649,-.78,.279,wall)
    const profile=span(13,t=>{
      const a=-1.863+TAU*1.12*t,R=mix(.797,.085,t)
      return [p+s*R*Math.cos(a),31.652-R*Math.sin(a),.5]
    })
    const front=profile.slice(0,7).map(([q,h])=>[q,h])
    sheet(b,W,[[p-.535,y0],...front.sort((a,b)=>a[0]-b[0]),[p+.535,y0]],.406,lime)
    sweep(b,W,profile,[[-.138,-.511],[-.138,.044,.72],[-.098,.123],[.113,.14],[.174,.048],[.174,-.472]],white,true)
    sweep(b,W,profile.slice(0,4),[[-.147,.091],[-.172,-.49]],metal,true)
  }
  for(const a of [.658,12.68]){
    block(b,W,a,1.50,30.224,32.52,-.802,.617,lime)
    block(b,W,a,1.09,30.327,32.523,.613,.744,white)
    block(b,W,a,1.744,32.429,32.546,-.97,.846,lime)
    block(b,W,a,1.81,32.489,32.634,-.994,.903,white)
  }
}

function westLight(b){
  const x=6.82,d=-.409
  // v47 looks straight up from the entrance. Three vertical fields of
  // hexagonal glazing, five transverse irons, one shallow raised sill.
  const glass=archPath(x,20.266,24.031,1.387,1.377,16)
  glass.push([x+.884,20.251],[x+.464,20.416],[x,20.475],[x-.464,20.416],[x-.884,20.251])
  portalGlass(b,W,glass,d,iron,'westGlass',.925)
  const top=q=>24.031+1.377*Math.sqrt(Math.max(0,1-(q/1.387)**2))
  for(const q of [-.463,.463])block(b,W,x+q,.035,20.394,top(q),d+.004,d+.057,tint(iron,1.451))
  for(const y of [20.615,21.625,22.612,23.613,24.635]){
    const l=1.387*Math.sqrt(Math.max(0,1-(Math.max(0,y-24.031)/1.377)**2))
    block(b,W,x,2*l,y,y+.027,d+.014,d+.059,iron)
  }
  const arch=glass.slice(0,19)
  border(b,W,arch,d-.024,rust,[[0,0],[0,.364,.59],[.079,.429],[.148,.429],[.195,.36,.73],[.433,.356]])
  border(b,W,glass.slice(18).concat([glass[0]]),d,red,[[0,.012],[0,.329,.68],[.149,.348]])
  for(const s of [-1,1]){
    block(b,W,x+s*1.929,.547,20.168,24.681,d+.045,.047,red)
    block(b,W,x+s*1.783,.12,20.191,24.281,d+.051,.141,tint(red,1.11))
    const strip=[[1.885,24.387],[1.99,24.164],[1.974,23.781],[1.917,23.192],[1.862,23.572],[1.838,24.083]]
    sheet(b,W,strip.map(([q,y])=>[x+q*s,y]),.166,.939,'pendant',
      (a,y)=>[(Math.abs(a-x)-1.837)/.163,(24.392-y)/1.204])
    scroll(b,W,x+s*2.076,26.035,.176,.272,s,red)
  }
  const hood=mirror(x,[[0,28.029],[.41,28.014],[.877,27.956],[1.076,27.774],
    [1.216,27.862],[1.506,28.504],[2.586,26.745]])
  const surround=[...hood,[x+2.459,26.297],[x+2.576,25.958],[x+2.265,25.402],[x+2.163,24.114],
    ...glass.slice(1,18).reverse(),[x-2.163,24.114],[x-2.265,25.402],[x-2.576,25.958],[x-2.459,26.297]]
  sheet(b,W,surround,.069,red)
  const step=[[0,-.39],[0,.087,.68],[.065,.189],[.147,.21],[.197,.287,.78],[.289,.294],[.313,-.535,.776]]
  sweep(b,W,atDepth(hood,.117),step,rust)
  const curve=mirror(x,[[0,27.541],[.631,27.512],[.958,27.377],[1.063,27.021],[1.261,27.178],[1.52,27.642],[2.286,26.452]])
  sweep(b,W,atDepth(curve,.132),[[0,-.118],[.041,.036],[.132,.081],[.184,-.138,.67]],red)
  const badge=[[433,344],[465,346],[474,344],[481,336],[485,325],[499,324],[507,315],
    [515,320],[522,325],[534,327],[539,339],[548,344],[566,344],[566,348],[545,349],
    [536,347],[528,353],[518,354],[509,358],[497,354],[478,350],[471,348],[442,349]]
  const sculpted=badge.map(([u,y])=>[x+(u-508.5)*.0192,25.576-(y-359)*.0428])
  sheet(b,W,sculpted,.278,.992,'shield',(u,y)=>[((u-x)/.0192+104.5)/210,((25.576-y)/.0428+51)/86])
  for(let i=0;i<sculpted.length;i++){
    const a=sculpted[i],q=sculpted[(i+1)%sculpted.length]
    b.face(F,W(...a,.068),W(...q,.068),W(...q,.278),W(...a,.278),lime)
  }
}

function capital(b,f,x,w,y,d,c){
  block(b,f,x,w+.221,y-.176,y+.097,d-.49,d+.166,c)
  block(b,f,x,w+.328,y+.097,y+.217,d-.55,d+.244,tint(c,1.035))
  block(b,f,x,w+.414,y+.219,y+.294,d-.577,d+.28,c)
  photo(b,'capital',f,x-.378*w,x+.378*w,y-.312,y+.033,d+.173,1.05)
  for(const s of [-1,1])scroll(b,f,x+s*(w*.5-.038),y-.121,d+.139,.179,s,c)
}
function shaft(b,f,x,z,y,h,r){
  const [a,c]=f.plan(x,z)
  block(b,f,x,r*2.52,y-.53,y+.654,z-r*1.265,z+r*1.265,ashlar)
  photo(b,'plinth',f,x-r*1.249,x+r*1.249,y-.303,y+.593,z+r*1.265+.008,.908)
  block(b,f,x,r*2.68,y+.591,y+.742,z-r*1.342,z+r*1.342,lime)
  const profile=[[.741,1.24],[.821,1.24],[.85,1.09],[.886,1.17],[.954,1.19],[1.006,1.124],
    [1.044,1.03],[1.087,1.075],[1.14,1.045],[1.179,1],[h-y-1.4,.866],[h-y-.717,.866],
    [h-y-.696,.947],[h-y-.624,.919],[h-y-.426,.918],[h-y-.401,.969],[h-y-.322,1.05],[h-y-.24,1.169],[h-y-.182,1.19]]
  b.lathe(F,a,y,c,profile.map(([v,k])=>[v,r*k]),14,white,Math.PI/14)
  block(b,f,x,r*2.542,h-.184,h-.065,z-r*1.271,z+r*1.271,white)
  block(b,f,x,r*2.687,h-.067,h+.04,z-r*1.343,z+r*1.343,lime)
}
function pier(b,f,x,w,lo,hi,d,back,c=lime){
  block(b,f,x,w,lo,hi,back,d,c)
  block(b,f,x,w+.077,lo,lo+1.074,back,d+.035,ashlar)
  block(b,f,x,w+.197,lo+1.071,lo+1.171,back,d+.121,c)
  block(b,f,x,w+.158,hi-.466,hi-.38,back,d+.051,tint(c,.86))
  block(b,f,x,w+.172,hi-.207,hi-.14,back,d+.078,c)
  block(b,f,x,w+.254,hi-.148,hi+.054,back,d+.158,white)
}


function westWing(b,x,d){
  const l=x-1.601,r=x+1.601
  block(b,W,x,3.33,7.32,20.518,d-.78,d,wall)
  block(b,W,x,3.35,7.42,9.149,d-.133,d+.049,ashlar)
  const arch=archPath(x,10.465,14.147,.855,.734)
  portalGlass(b,W,arch,d+.032,iron,'grill',.81)
  border(b,W,arch,d+.048,red)
  for(let i=-3;i<=3;i++)block(b,W,x+i*.22,.023,10.465,14.094,d+.058,d+.111,iron)
  for(const s of [-1,1]){
    block(b,W,x+s*1.114,.37,9.116,14.17,d+.028,d+.27,red)
    block(b,W,x+s*1.114,.447,10.283,10.862,d+.028,d+.299,rust)
    scroll(b,W,x+s*1.112,14.066,d+.31,.173,s,red)
  }
  block(b,W,x,2.984,10.275,10.453,d-.041,d+.326,rust)
  // Clip the painted relief above the iron grating to its segmental arch.
  const shape=mirror(x,[[0,16.159],[1.372,15.736],[1.24,15.409],[1.212,14.963],[1.365,14.523],[1.333,14.192]])
  sheet(b,W,[...shape,...arch.slice(1,-1).reverse()],d+.248,1,'lunette',(a,h)=>[(a-x)/3.012+.5,(16.252-h)/2.33])
  const hood=atDepth([[x-1.475,15.65],[x,16.063],[x+1.475,15.65]],d+.276)
  ledge(b,W,hood,rust,.849)
  photo(b,'console',W,x-1.12,x+1.12,16.351,16.991,d+.096,.965)
  const high=[[x-.742,17.596],[x-.742,18.734],[x-.596,18.972],[x,19.223],[x+.596,18.972],[x+.742,18.734],[x+.742,17.596]]
  portalGlass(b,W,high,d+.04,iron)
  border(b,W,high,d+.043,lime)
  for(let i=-1;i<=1;i++)block(b,W,x+.38*i,.033,17.602,18.991,d+.054,d+.092,shade)
  for(const y of [17.19,20.176])ledge(b,W,[[l,y,d+.175],[r,y,d+.175]],white,.975)
  for(const s of [-1,1]){
    const u=x+s*1.044
    block(b,W,u,.259,17.603,19.038,d-.069,d+.302,lime)
    photo(b,'cornice',W,u-.151,u+.151,18.617,18.927,d+.313)
  }
  ledge(b,W,atDepth([[l,19.072],[x-.995,19.072],[x-.715,19.354],[x,19.629],[x+.715,19.354],[x+.995,19.072],[r,19.072]],d+.275),white,.886)
}

// The surveyed roof slopes behind the low outer window. A lower,
// reverse-curved tiled parapet hides its western return in v25 and v56.
function aisleGable(b){
  const path=[[13.237,21.735],[13.58,21.724],[13.821,21.612],[14.071,21.236],
    [14.237,21.017],[14.457,20.852],[14.691,20.762],[14.974,20.711],
    [15.183,20.714],[15.47,20.781],[15.718,20.928],[16.092,21.064],[16.564,21.123],[16.981,21.113]]
  sheet(b,W,[[13.249,20.286],...path,[16.98,19.428],[16.375,19.428],[16.343,20.286]],-.342,wash)
  sweep(b,W,atDepth(path,-.218),[[-.16,-.226],[-.143,.038],[.017,.054],[.083,-.112]],white)
  sweep(b,W,atDepth(path,-.231),[[.012,.067],[.107,.061],[.131,-1.113]],eaves)
  sheet(b,W,[[13.414,20.38],[13.414,22.805],[19.285,20.477],[19.285,20.38]],-1.203,tint(wash,.846))
  block(b,W,16.359,.366,19.173,21.118,-.78,-.393,white)
  ledge(b,W,[[16.195,19.381,.763],[18.759,19.381,.763]],white,.78)
}
function westEntablature(b){
  const spanPlan=[[0,.626],[.991,.765],[2.226,.938],[3.918,1.31],[4.145,.514],[4.986,.171],
    [5.829,.045],[6.617,-.024],[7.39,.063],[8.147,.188],[9.026,.516],[9.114,1.39],
    [10.847,1.09],[12.495,.793],[13.198,.526],[13.43,.088]]
  // The lower moulding terminates against the returns. Taking it
  // across the portal would bury the bishop's head and the garland.
  for(const side of [spanPlan.slice(0,5),spanPlan.slice(10)])wallPath(b,W,side,17.432,19.196,white)
  const centre=spanPlan.slice(4,11)
  wallPath(b,W,centre,19.294,19.592,lime)
  ledge(b,W,centre.map(([u,d])=>[u,19.132,d]),white,.754)
  for(const [y,k] of [[17.387,.66],[17.674,.621],[18.871,1.37],[19.262,1.221]]){
    const paths=y>19?[spanPlan]:[spanPlan.slice(0,5),spanPlan.slice(10)]
    for(const path of paths)ledge(b,W,path.map(([u,d])=>[u,y,d]),y<18?lime:white,k)
  }
  // Gilded papal tiaras on either side of the central opening.
  for(const s of [-1,1]){
    const x=s===1?9.934:3.017
    const p=s===1?frame(W.plan(9.078,1.43),W.plan(11.169,1.091)):frame(W.plan(1.713,.891),W.plan(3.926,1.371))
    const center=s===1?.85:1.286
    photo(b,'crown',p,center-.426,center+.426,18.039,18.837,.075,1.09)
    for(const h of [-1,1]){
      for(const a of [.57,.727,.887]){
        block(b,p,center+h*a,.081,18.044,18.839,-.069,.093,white)
        block(b,p,center+h*a,.093,17.889,18.059,-.094,.187,tint(white,.8))
      }
    }
    // Broken pediments curl back from the light. Their rounded soffits are
    // visible from below and their copper flashing from the bell tower.
    const wing=span(10,t=>{
      const a=6.58+s*mix(2.097,6.813,t)
      return [a,20.905-1.627*t*t,1.047-.363*t+.407*Math.sin(Math.PI*t)]
    })
    const edge=wing[0][0]
    wallPath(b,W,[[x-1.352,.811],[x+.998,.783]],19.399,20.682,wall)
    const face=wing.map(([u,y,z])=>[u,y,z-.18])
    sheet(b,W,[...face,[face.at(-1)[0],19.177,.56],[edge,19.177,.849]],.755,wall)
    const profile=[[0,-.937],[0,.246,.51],[.122,.417,.68],[.189,.421],[.254,.333,.82],
      [.467,.487],[.492,.583,.71],[.626,.584],[.768,.655],[.843,.634],[.914,-.974,.87]]
    sweep(b,W,wing,profile,white)
    sweep(b,W,wing,[[.821,.671],[.907,.697],[.946,-1.021]],metal)
    const section=profile.map(([h,v])=>W(edge,wing[0][1]+h,wing[0][2]+v))
    for(let k=1;k<section.length-1;k++)b.face(F,section[0],section[k],section[k+1],null,lime)
    scroll(b,W,edge+s*.115,19.982,1.037,.424,-s,white)
    scroll(b,W,edge+s*.304,20.611,1.01,.255,s,white)
    b.rail(F,[[edge+s*.26,19.621,1.043],[edge+s*.54,19.94,.969],[edge+s*.59,20.393,.975],[edge+s*.373,20.928,1.079]].map(p=>W(...p)),.13,6,white)
  }
}

function west(b){
  // Up to the first cornice the southern and northern shoulders follow
  // the measured returns 325 and 326. The centre is set back 2.08 m
  // from the most advanced column base.
  const lo=[[-.247,-.591],[-.252,.178],[.136,.309],[3.723,.331],[4.02,-.644],
    [5.2,-.636],[8.92,-.62],[9.21,.289],[12.629,.34],[13.276,.12],[13.442,-.416]]
  wallPath(b,W,lo,6.997,19.687,wall)
  westWing(b,-1.813,-.587)
  westWing(b,14.87,-.421)
  aisleGable(b)
  block(b,W,13.136,.661,7.656,20.548,-1.133,-.037,lime)
  block(b,W,-.171,.604,7.668,20.421,-1.146,-.145,lime)
  block(b,W,-2.638,5.305,20.424,30.129,-1.189,-.843,wall)
  block(b,W,13.235,.412,20.338,29.433,-.936,.049,lime)
  doors(b,W,6.446,-.614,true)
  for(const [a,z,r]of [[2.79,.641,.594],[10.184,.602,.626]])shaft(b,W,a,z,8.266,17.579,r)
  for(const [a,d,j,z]of [[.084,.661,1.704,.956],[11.175,1.017,12.899,.755]]){
    const f=frame(W.plan(a,d),W.plan(j,z))
    pier(b,f,f.w*.5,f.w,7.959,17.591,-.112,-.83)
    block(b,f,f.w*.5,f.w+.117,7.65,9.17,-.81,.02,ashlar)
    photo(b,'plinth',f,-.03,f.w+.037,8.021,9.033,.029,.938)
    if(a>10){
      block(b,f,.897,.758,9.653,10.891,-.147,.019,iron)
      photo(b,'bulletin',f,.588,1.201,9.738,10.811,.033,.975)
    }
    block(b,f,f.w*.5,f.w+.169,9.03,9.207,-.85,.061,white)
  }
  pier(b,W,-4.51,1.58,8.022,17.555,.448,-.95)
  ledge(b,W,[[-5.409,17.484,.43],[-3.275,17.484,.43]],white,1.03)
  pier(b,W,17.669,1.717,8.091,17.546,.72,-.592)
  const upper=[[-.084,-.729],[.124,.16],[1.491,.138],[2.862,.015],[3.446,.24],[4.25,-.472],[9.37,-.472],
    [10.217,.173],[11.181,.127],[12.59,.176],[13.282,.01],[13.478,-.492]]
  wallPath(b,W,upper,19.187,30.647,wash)
  block(b,W,6.658,13.56,30.442,30.728,-1.048,-.142,wall)
  for(const a of [.717,3.132,10.37,12.675]){
    const w=a<2||a>11?1.302:.63,d=w>1?.49:.351
    block(b,W,a,w,19.459,29.101,-.51,d,white)
    capital(b,W,a,w,29.082,d,white)
  }
  for(const a of [2.13,11.433])cove(b,W,a,24.315,.199,.412,3.214)
  const band=[[.04,.56],[1.614,.566],[2.16,.314],[2.68,.275],[3.374,.391],[3.771,.073],[5.928,-.058],
    [7.32,-.058],[9.284,.073],[9.949,.282],[10.864,.399],[11.568,.316],[12.014,.573],[13.504,.577]]
  wallPath(b,W,band,29.198,30.895,lime)
  for(const [y,k]of [[29.247,.59],[29.554,.473],[30.069,.92],[30.446,1.259]])
    ledge(b,W,band.map(([x,d])=>[x,y,d]),white,k)
  // Only the legible run is present. The foreground tiles in v5 conceal
  // the beginning of the inscription.
  photo(b,'date',W,5.841,9.266,29.756,30.086,.085,1.026)
  westLight(b)
  westEntablature(b)
  westTop(b)
}

function roundLight(b,f,u,y,d,r){
  const ring=span(14,t=>[u+r*Math.cos(t*TAU),y+r*Math.sin(t*TAU)])
  portalGlass(b,f,ring.slice(0,-1),d,iron)
  b.grid(F,14,4,(s,t,p,j)=>{
    const [scale,z]=[[1,0],[1,.136],[1.1,.174],[1.205,.14],[1.267,-.04]][j]
    return f(u+Math.cos(s*TAU)*r*scale,y+Math.sin(s*TAU)*r*scale,d+z)
  },null,(s,t,p,i,j)=>tint(white,j<2?.72:1))
  block(b,f,u,.022,y-r,y+r,d,d+.044,shade)
}
function lowerLight(b,u,d,blind){
  const y0=11.93,arch=archPath(u,y0,15.711,.879,.212,8)
  const top=mirror(u,[[0,16.928],[.194,16.946],[.433,16.917],[.726,16.872],
    [.922,16.794],[.889,16.539],[1.026,16.318],[1.357,16.145]])
  const bottom=mirror(u,[[0,11.014],[.339,11.085],[.626,11.258],[1.16,11.296],[1.344,11.253]])
  portalGlass(b,S,arch,d,blind?tint(wall,.831):iron,blind?null:'grilleS',.89)
  border(b,S,arch,d+.003,rust,[[0,0],[0,.14,.73],[.045,.199],[.21,.179],[.314,.202],[.436,.192]])
  const outside=[...top,...bottom.slice().reverse()]
  const inner=[[u-.965,y0-.013],[u-.965,15.768],[u-.826,15.854],[u-.399,15.977],
    [u,16.027],[u+.498,15.979],[u+.932,15.855],[u+.953,y0-.013]]
  const frame=outside.map(([a,h])=>new Vector2(a,h))
  const holes=inner.map(([a,h])=>new Vector2(a,h))
  const all=[...outside,...inner]
  for(const row of ShapeUtils.triangulateShape(frame,[holes])){
    const section=row.map(k=>all[k])
    b.face(P,...section.map(([a,h])=>S(a,h,d+.226)),null,1,section.map(([a,h])=>uv('scroll',.497+(a-u)/2.803,(17.015-h)/6.146)))
  }
  sweep(b,S,atDepth(top,d+.171),[[-.045,-.059],[.01,.062],[.037,-.176,.67]],red,true)
  for(const s of [-1,1]){
    block(b,S,u+s*1.322,.079,11.237,16.136,d-.09,d+.221,red)
    scroll(b,S,u+s*.811,16.689,d+.249,.141,-s,rust)
  }
  photo(b,'keystone',S,u-.751,u+.751,16.071,16.909,d+.252,1.08)
  if(!blind){
    for(let k=-3;k<=3;k++)block(b,S,u+k*.227,.02,11.934,15.72,d+.024,d+.071,iron)
    for(const h of [12.165,13.852,15.33])block(b,S,u,1.719,h,h+.028,d+.032,d+.089,iron)
  }
}
function anglePier(b){
  // The narrow niche and cross occupy the 45-degree face, not the
  // yellow bay facing Tomášská. The plinth turns twice before the aisle.
  const corner=[[16.45,-.461],[17.72,-.835],[18.56,.031],[19.069,-.288],[19.967,-1.339],[19.508,-1.73],[18.87,-2.251],[18.883,-2.689]]
  wallPath(b,W,corner,7.19,20.33,wall)
  const f=frame(W.plan(19.069,-.288),W.plan(19.967,-1.339))
  const x=f.w*.5
  block(b,f,x,1.37,7.57,9.264,-.807,.026,ashlar)
  cove(b,f,x,10.006,.027,.399,2.947)
  // v37 shows a brass inlay at the foot of the cross, above the
  // Augustinian memorial. The temporary notice is outside both clips.
  block(b,f,x,.054,10.006,12.694,.079,.157,shade)
  block(b,f,x,.726,12.294,12.361,.073,.157,shade)
  const plaque=[[129,485],[215,367],[295,485],[260,485],[246,464],[172,464],[161,485]]
  const letter=plaque.map(([p,v])=>[x+(p-212)*.00422,10.709-(v-364)*.0057])
  sheet(b,f,letter,.181,1,'centenary',(a,y)=>[(a-x)/(.00422*166)+.5,(10.709-y)/(.0057*121)])
  block(b,f,x,.735,9.294,9.887,.047,.139,iron)
  photo(b,'schubert',f,x-.34,x+.34,9.327,9.852,.143)
  const plaqueFace=frame(W.plan(18.556,.711),W.plan(18.562,.141))
  block(b,plaqueFace,.27,.463,9.639,10.436,.001,.049,bronze)
  const cheek=frame(W.plan(18.56,.113),W.plan(19.054,-.286))
  pier(b,cheek,cheek.w*.5,cheek.w-.012,8.028,17.347,.037,-.586)
  const cornerCap=[[16.196,.644],[16.595,.876],[18.807,.753],[18.811,.248],[19.3,-.173],[20.141,-1.207],[19.769,-1.792],[19.428,-2.188],[19.423,-2.537]]
  const path=h=>cornerCap.map(([u,d])=>[u,h,d])
  wallPath(b,W,cornerCap,17.211,18.987,white)
  ledge(b,W,path(17.382),white,.876)
  ledge(b,W,path(17.756),white,.764)
  ledge(b,W,path(18.789),white,1.174)
  ledge(b,W,path(19.178),white,1.113)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)block(b,f,x+s*(.55+.105*i),.061,18.189,18.796,.045,.366,lime)
  }
  block(b,W,17.797,2.31,19.165,20.632,-1.417,.528,wall)
  const crest=[[-.15,20.462],[.237,20.785],[.589,20.934],[.819,20.911],[1.086,20.782],[1.43,20.394]]
  sheet(b,f,[[0,19.33],...crest,[1.389,19.33]],.077,wash)
  sweep(b,f,atDepth(crest,.082),[[0,-.354],[0,.115],[.085,.137],[.142,-.467]],eaves)
}
function quoin(b,f,x,w,d,base,top,back){
  block(b,f,x,w,base-.44,top,back,d-.049,tint(ashlar,.615))
  block(b,f,x,w+.059,base-.44,base+1.11,back,d+.047,ashlar)
  for(let i=0;i<16;i++){
    const h=mix(base+1.102,top-1.022,i/16)
    block(b,f,x,w+.031,h,mix(base+1.102,top-1.022,(i+1)/16)-.013,back,d,lime)
  }
  block(b,f,x,w+.122,top-1.031,top-.823,back,d+.075,white)
  block(b,f,x,w+.26,top-.828,top-.615,back,d+.133,lime)
  block(b,f,x,w+.438,top-.614,top-.403,back,d+.184,white)
  block(b,f,x,w+.542,top-.403,top-.349,back,d+.26,eaves)
  block(b,f,x,w-.17,top-.354,top+.126,back,d+.019,lime)
  block(b,f,x,w+.061,top+.085,top+.201,back,d+.131,eaves)
}
function lowerAisle(b){
  anglePier(b)
  const flat=[[2.24,18.856],[2.66,18.869],[8.14,18.923],[9.52,18.937],[11.97,18.987],
    [14.87,19.034],[16.38,19.054],[16.95,19],[21.09,18.96],[21.42,19.405],[23.11,19.39]]
  wallPath(b,S,flat,7.142,20.436,wall)
  for(const [l,r,d,hi]of [[2.652,8.122,18.952,9.192],[9.533,14.935,19.061,9.016]]){
    block(b,S,(l+r)/2,r-l,7.18,hi,d-.2,d,ashlar)
    for(let i=0;i<4;i++){
      const a=mix(l,r,i/4),z=mix(l,r,(i+1)/4)
      photo(b,'plinth',S,a,z,7.429,hi-.037,d+.007,.879+.04*(i%2))
    }
    block(b,S,(l+r)/2,r-l,hi-.071,hi+.065,d-.2,d+.068,lime)
    // Ground-level weathering comes from this same aisle in v30.
    b.grid(P,3,5,(a,t)=>S(mix(l,r,a),mix(hi+.067,hi+2.429,t),d+.015),
      (a,t)=>uv('stone',l>3?1-a:a,1-t), (a,t)=>tint(wall,.76+.24*t))
  }
  lowerLight(b,5.437,18.945,true)
  lowerLight(b,12.27,19.076,false)
  quoin(b,S,8.831,1.437,20.634,8.023,18.507,18.695)
  const chamfer=frame(W.plan(19.967,-1.339),W.plan(18.87,-2.25))
  quoin(b,chamfer,chamfer.w*.5,chamfer.w,.005,8.132,19.187,-.751)
  const balcony=[[1.935,19.19],[8.119,19.22],[9.533,19.23],[14.865,19.256],[15.24,19.749],[22.993,19.812]]
  for(const [y,n]of [[17.327,.709],[17.626,.817],[20.004,.931]]){
    ledge(b,S,balcony.map(([u,d])=>[u,y,d-.163]),white,n)
    if(y>17.5)block(b,S,8.155,13.939,y+.296,y+.397,18.726,19.43,eaves)
  }
  for(const [s,d]of [[3.481,18.943],[7.454,18.952],[11.085,19.055],[13.506,19.063]])roundLight(b,S,s,19.018,d,.51)
  // The original eaves stand slightly proud of the surveyed wall.
  block(b,S,12.067,22.154,20.369,20.501,18.658,19.441,ashlar)
  block(b,S,12.075,22.181,20.479,20.559,18.656,19.495,eaves)
  // Return east of the side door. Retain the adjoining city's roof,
  // courtyard and house 76033 beyond the last visible arch.
  block(b,S,26.415,6.774,7.171,17.343,19.349,19.646,wall)
  const path=archPath(26.064,11.269,15.372,.873,.243,10)
  portalGlass(b,S,path,19.675,iron,'grilleS')
  border(b,S,path,19.679,ashlar,[[0,0],[0,.127,.68],[.139,.136]])
  ledge(b,S,[[23.05,17.017,19.709],[29.746,17.017,19.709]],lime,1.014)
  block(b,S,26.41,6.913,17.406,17.509,19.32,19.982,eaves)
}

function porch(b){
  const x=19.024
  doors(b,S,x,19.021,false)
  for(const s of [-1,1]){
    const u=x+s*3.293
    const j=frame(S.plan(u-.757,19.866),S.plan(u+.757,19.866))
    pier(b,j,.756,1.507,7.774,17.35,.126,-1.493,lime)
    shaft(b,S,u,20.119,7.864,17.312,.482)
    const f=frame(S.plan(x+s*2.994,20.055),S.plan(x+s*2.321,19.553))
    pier(b,f,f.w*.5,f.w*.986,7.771,17.398,.017,-.835)
  }
  const bow=mirror(x,[[0,19.476],[.962,19.516],[1.883,19.615],[2.736,19.997],[2.684,20.716],[3.984,20.739],[4.263,20.632]])
  wallPath(b,S,bow,17.329,19.64,white)
  const lift=a=>Math.min(1,Math.abs(a-x)/3.7)**2.08
  const at=y=>bow.map(([s,d])=>[s,y+.661*lift(s),d])
  ledge(b,S,at(17.224),white,.791)
  ledge(b,S,at(17.572),white,.732)
  const art=span(8,t=>[mix(x-2.21,x+2.21,t),19.509+.313*(t*2-1)**2])
  b.grid(P,8,1,(s,t,p)=>S(art[p][0],18.037+.188*lift(art[p][0])+t*.955,art[p][1]+.036),
    (s,t)=>uv('frieze',s,1-t),1.032)
  for(let n=-2;n<=2;n++){
    const s=x+n*1.126,d=19.569+.313*(n/2)**2
    for(const i of [-1,0,1]){
      const h=18.856+.109*(n/2)**2
      block(b,S,s+i*.104,.062,h-.875,h+.128,d-.089,d+.059,white)
      block(b,S,s+i*.104,.087,h-.919,h-.79,d-.08,d+.126,lime)
    }
  }
  // Raised, tiled interrupted pediment around the cross.
  const curved=mirror(x,span(9,t=>[4.169*t,19.545+.991*t*t,19.519+1.174*t*t]))
  for(let i=1;i<curved.length;i++){
    const [a,y,d]=curved[i-1],[z,h,e]=curved[i]
    b.face(F,S(a,19.078,d),S(z,19.078,e),S(z,h,e),S(a,y,d),white)
  }
  ledge(b,S,curved,white,1.287)
  sweep(b,S,curved,[[.48,.374],[.56,.439],[.618,-.853,.74]],eaves)
  for(const s of [-1,1]){
    const rise=span(10,t=>{
      const a=1.477+2.739*t
      return [x+s*a,21.893+.168*Math.sin(Math.PI*t*1.8)-1.386*t**1.821,19.804+1.031*t]
    })
    const arcHead=[[-.16,-.682],[-.16,.045,.65],[0,.054],[.107,.203,.78],[.181,.246],[.296,.326],
      [.422,.379],[.451,-.926],[-.16,-.682,.61]]
    sweep(b,S,rise,arcHead,white)
    for(const [a,h,d] of [rise[0],rise.at(-1)]){
      const points=arcHead.map(([dy,dz])=>S(a,h+dy,d+dz))
      for(let j=1;j<points.length-2;j++)b.face(F,points[0],points[j],points[j+1],null,lime)
    }
    // Projecting brackets are visible through the interruption in
    // v29. Leave the masonry between the bracket and the cross open.
    const foot=[[2.621,19.884],[2.819,20.191],[2.66,20.657],[2.208,21.069],
      [1.58,21.301],[1.711,21.768],[2.321,21.753],[3.491,20.979],[3.337,19.773]]
    sheet(b,S,foot.map(([u,h])=>[x+s*u,h,19.379+.233*u]),19.712,lime)
    const bracket=foot.slice(0,6).map(([u,h])=>[x+s*u,h,19.443+.233*u])
    sweep(b,S,bracket,[[0,-.386],[0,.08,.82],[.099,.153],[.156,-.237]],white,true)
    sweep(b,S,rise,[[.409,.354],[.506,.413],[.531,-1.12]],eaves)
  }
  const shoulder=mirror(x,[[0,21.438],[.414,21.438],[.49,20.927],[.78,20.406],[1.151,19.946]])
  sheet(b,S,shoulder,19.473,white)
  sweep(b,S,atDepth(shoulder,19.52),[[0,-.921],[0,.135],[.113,.177],[.156,-1.138]],white,true)
  block(b,S,x,1.084,21.397,21.546,18.652,19.843,lime)
  block(b,S,x,1.146,21.546,21.684,18.613,19.915,eaves)
  const [a,c]=S.plan(x,19.467)
  b.lathe(F,a,21.629,c,[[0,.469],[.143,.437],[.29,.312],[.346,.097]],9,iron)
  block(b,S,x,.087,21.856,24.127,19.419,19.521,gold)
  block(b,S,x,1.284,23.342,23.426,19.419,19.521,gold)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    b.line(F,S(x,23.391,19.48),S(x+.447*Math.cos(a),23.391+.428*Math.sin(a),19.486),.013,4,gold)
  }
}


function naveLight(b,x,d,i){
  const main=i===2,curled=i%2===0
  const w=main?1.264:1.18
  const y=main?25.741:25.734
  const opening=archPath(x,curled?23.659:22.975,y,w,1.107,12)
  if(curled)opening.push([x+w-.223,23.645],[x+.71,23.446],[x+.48,23.152],[x,22.991],
    [x-.48,23.152],[x-.71,23.446],[x-w+.223,23.645])
  const c=main?red:white
  portalGlass(b,S,opening,d,iron,'glass',.755)
  border(b,S,opening,d,c,[[0,0],[0,.272,.53],[.068,.309],[.169,.295],[.227,.327],[.304,.309]])
  border(b,S,[opening.at(-1),opening[0]],d,c)
  for(const v of [-1,0,1]){
    const k=w*.499*v
    block(b,S,x+k,.034,curled?23.176:22.975,y+1.096*Math.sqrt(1-(k/w)**2),d+.012,d+.062,iron)
  }
  for(let i=0;i<5;i++){
    const h=23.398+i*.712
    const r=i===0&&curled?.742:w*Math.sqrt(1-(Math.max(0,h-y)/1.107)**2)
    block(b,S,x,r*2,h,h+.028,d+.011,d+.065,iron)
  }
  for(const s of [-1,1]){
    scroll(b,S,x+s*(w+.286),y+.092,d+.248,.137,s,c)
    if(curled)scroll(b,S,x+s*(w+.129),23.648,d+.27,.238,s,c)
  }
  const hood=main?[[0,28.452],[.706,28.452],[.805,28.261],[.943,28.06],[1.147,27.876],[1.499,27.776]]:
    [[0,27.692],[.258,27.471],[.571,27.321]]
  const path=mirror(x,hood)
  const apron=main?[[x+1.506,27.246],[x+1.395,27.026],[x+1.366,26.246],
    [x+.936,26.788],[x+.584,27.013],[x,27.187],[x-.584,27.013],[x-.936,26.788],
    [x-1.366,26.246],[x-1.395,27.026],[x-1.506,27.246]]:[[x+.406,26.993],[x-.406,26.993]]
  sheet(b,S,[...path,...apron],d+.24,c)
  sweep(b,S,atDepth(path,d+.266),[[0,-.329],[0,.092,.74],[.105,.161],[.163,-.293,.79]],c)
  if(!main){
    for(const s of [-1,1])scroll(b,S,x+s*.42,27.186,d+.311,.139,s,white)
  }
}

function clerestory(b){
  const d=13.49
  block(b,S,18.241,36.604,22.536,30.036,13.078,d,wash)
  const pk=19.382
  block(b,S,pk,7.969,22.413,29.928,13.238,13.917,wall)
  for(const [i,x]of [6.094,12.706,pk,26.036,32.355].entries()){
    naveLight(b,x,i===2?13.946:d+.029,i)
  }
  for(const x of [.279,3.029,3.873,8.985,9.855,15.849,16.728,22.097,22.973,28.602,29.497,35.647]){
    const raised=Math.abs(pk-x)<4.101
    const z=raised?14.065:13.654
    block(b,S,x,.487,22.358,29.456,d-.039,z,white)
    block(b,S,x,.526,29.187,29.398,d-.173,z+.055,lime)
    block(b,S,x,.597,29.411,29.521,d-.093,z+.111,white)
    if(raised){
      for(const h of [27.292,27.587,27.873]){
        b.face(F,S(x-.092,h,z+.007),S(x,h-.135,z+.112),S(x+.092,h,z+.007),null,ashlar)
      }
    }
  }
  const rim=[[0,13.778],[14.881,13.727],[15.201,14.035],[23.622,14.035],[23.843,13.72],[36.563,13.739]]
  for(const [y,k]of [[29.212,.763],[29.581,1.145]])ledge(b,S,rim.map(([x,z])=>[x,y,z]),white,k)
  block(b,S,18.253,36.823,30.012,30.139,13.22,14.052,eaves)
  const triangle=[[pk-4.222,29.855],[pk,31.827],[pk+4.222,29.855]]
  sheet(b,S,triangle,14.039,ashlar)
  for(const s of [-1,1]){
    const path=atDepth([[pk,31.827],[pk+s*4.222,29.855]],14.051)
    sweep(b,S,path,[[0,-.894],[0,.053,.68],[.065,.10],[.108,.268],[.225,.265],[.241,-.874]],white)
    sweep(b,S,path,[[.192,.284],[.281,.299],[.282,-.916]],eaves)
  }
  ledge(b,S,[[pk-4.22,29.81,14.035],[pk+4.22,29.81,14.035]],white,.743)
  const sun=span(16,t=>[pk-Math.cos(Math.PI*t)*1.634,30.161+1.043*Math.sin(Math.PI*t)])
  portalGlass(b,S,sun,14.093,white,'sun',1.044)
}

// ZPS OPL pavements, clipped again against the sloping IPR triangles.
// The 33 steep faces are the photographed kerb return, not an extrusion.
function street(b){
  const raw=unzlibSync(pavement)
  const data=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
  const counts=new Uint32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
  let index=0
  for(const key of ['tCobbles','tKerb']){
    const n=counts[index++]
    if(index+n*15>data.length)throw Error('St Thomas pavement is incomplete')
    for(let i=0;i<n;i++){
      const pts=[],offsets=[]
      for(let k=0;k<3;k++){
        const [x,y,z,s,t]=data.subarray(index,index+5)
        pts.push([x,y,z])
        offsets.push([s,t])
        index+=5
      }
      b.face(key,...pts,null,key==='tCobbles'?.707:.773,offsets)
    }
  }
  if(index!==data.length)throw Error('St Thomas pavement record changed')
  // Three bollards survive in v7, v17 and v55. Their curb offset is
  // interpolated within the measured 2.8 m wide apron.
  for(const [a,d,h]of bollards){
    const [x,z]=W.plan(a,d)
    b.lathe(F,x,h-.094,z,[[0,.069],[.197,.069],[.222,.055],[.827,.047],[.859,.063],[.905,.059],[.938,.012]],8,iron)
  }
  function fence(a,c,d,h,n,rise,pointed){
    const y=h+rise
    for(const k of [h+.119,y-.212])block(b,W,(a+c)/2,c-a,k,k+.031,d-.016,d+.016,iron)
    for(let i=0;i<=n;i++){
      const x=mix(a,c,i/n),r=i===0||i===n?.026:.017
      block(b,W,x,2*r,h-(i%4===0?.056:-.031),y-.066,d-r,d+r,iron)
      if(pointed&&i%2===0){
        const p=W(x,y+.009,d)
        const l=W(x-r*1.43,y-.085,d),q=W(x+r*1.43,y-.085,d)
        const m=W(x,y-.097,d+.025)
        b.face(F,p,q,m,null,iron)
        b.face(F,p,m,l,null,iron)
      }
    }
  }
  fence(-3.417,-.292,.403,8.315,17,1.307,true)
  fence(3.642,5.063,1.364,8.248,6,.856,false)
  fence(7.866,9.316,1.416,8.205,6,.856,false)
  fence(13.227,16.462,.55,8.232,19,1.339,true)
  b.line(F,W(13.39,9.342,.573),W(16.183,8.384,.573),.017,4,iron)
}
export function thomasFront(b){
  west(b)
  lowerAisle(b)
  porch(b)
  clerestory(b)
  street(b)
}
