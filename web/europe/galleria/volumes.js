// DBT 2020 rings, grouped by building. Heights include the datum shift to
// the level of Piazza del Duomo. The tile contours are reconstructed.
import data from './survey.json' with {type:'json'}
import {STONE,IVORY,IRON,WASH,VENT,SKYLIGHT,BRIGHT,tone} from './stone.js'
import {finish,cover} from './roofs.js'

function points(v,n){
  const out=[]
  for(let j=0;j<v.length;j+=n)out.push(v.slice(j,j+n).map(p=>p*.01))
  return out
}
export const volumes=data.volumes.map(([id,b,tag,cm,outline,roof,vs,faces])=>{
  const rings=outline.map(x=>points(x,2))
  const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1])
  const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
  // The surveyed top of the Corso front is the stone balustrade.
  // The walk surface lies below it, between its front and back edges.
  const top=cm*.01-(id===67658?1.217:0),kind=finish(id,tag,roof,top)
  const vertex=points(vs,3)
  if(kind==='terrace'||kind==='lead')for(const p of vertex)p[2]=0
  return {id,b,tag,top,rings,roof:kind,vs:vertex,faces,bounds}
})

export function inRing(x,z,v){
  let ok=false
  for(let i=0,j=v.length-1;i<v.length;j=i++){
    const [s,t]=v[i],[a,b]=v[j]
    if((b>z)!==(t>z)&&x<(a-s)*(z-t)/(b-t)+s)ok=!ok
  }
  return ok
}
function contains(x,z,v){
  const [l,t,r,b]=v.bounds
  return x>=l&&z>=t&&x<=r&&z<=b&&inRing(x,z,v.rings[0])&&!v.rings.slice(1).some(r=>inRing(x,z,r))
}
function adjacentHeight(f,v){
  let lower=Infinity
  for(const t of [.135,.5,.865]){
    const [x,z]=f.base(t*f.w,.044)
    let y=0
    for(const neighbor of volumes){
      if(neighbor!==v&&contains(x,z,neighbor))y=Math.max(y,neighbor.top)
    }
    lower=Math.min(lower,y)
  }
  return lower
}

function royalFront(f){
  const [x,z]=f.base(f.w/2)
  const central=.514*x+.858*z
  if(x>=4&&x<=70.5&&central>113.65&&central<115.48&&f.az>-.09)return true
  if(z>107&&z<132.2&&x<4.3&&Math.abs(.819*x-.573*z+72)<1.6)return true
  if(x>58.8&&x<71&&z>63&&z<93.2&&Math.abs(.937*x-.35*z-33.2)<3)return true
  return false
}
const galleryFace=f=>{
  const [x,z]=f.base(f.w*.5)
  if(((z<-74&&z>-140.7)||(z<-175.8&&z>-244.3))&&(Math.abs(x+57.9)<1.25||Math.abs(x+43.55)<1.25))return true
  if(x>=-103.6&&x<=2.6&&z<-149&&z>-166.2&&
     (Math.abs(z+150.8)<.75||Math.abs(z+165.3)<.8))return true
  return z<-138.9&&z>-177.8&&Math.abs(Math.hypot(x+50.63,z+158.1)-20)<1.8
}

function attic(f,v,lower){
  const w=f.w,h=v.top
  const deckTop=v.tag==='corso'&&v.id===58645||v.tag==='rinascente'&&v.id===58637
  const backing=v.tag==='fabbrica'?0xbdb7ac:0xb8ada1
  f.panel(0,lower-.038,w,h,-.042,null,backing,WASH,[0,lower,w,h])
  if(w<1.01||h-lower<.827)return
  const depth=Math.min(3.07,h-lower-.201),bottom=h-depth
  const unit=w/Math.max(1,Math.round(w/4.603))
  for(let u=0;u<w-.018;u+=unit){
    const dx=Math.min(.265,unit*.21)
    f.panel(u+dx,bottom+.081,u+unit-dx,h-.232,.01,null,
      deckTop?0xd0c7bf:0x978f89,deckTop?SKYLIGHT:VENT,[0,0,deckTop?3:unit,deckTop?2:depth])
    if(f.detail)f.block(u-.062,u+.062,bottom-.11,h-.129,-.046,.094,backing)
  }
  f.band(h-.227,.226,.137,.212,STONE)
  f.band(bottom-.091,.144,.096,.184,STONE)
}

function modernSide(f,v,lower){
  // The flanking street is seen obliquely. Separate the masonry,
  // openings and cornices instead of stretching a sloping patch.
  const w=f.w,h=v.top,retail=v.tag==='rinascente'
  const tint=retail?0xc3b6a6:0xb4a297
  f.panel(0,lower-.034,w,h,-.038,null,tint,WASH,[0,lower,w,h])
  const count=Math.max(1,Math.round(w/(retail?2.663:4.356)))
  for(const y of retail?[20.48,24.15]:[10.43,15.35,18.52,23.24]){
    if(y<lower||y+1.94>h)continue
    for(let i=0;i<count;i++){
      const c=(i+.5)*w/count,r=Math.min(.738,w/count*.315)
      f.panel(c-r-.094,y-.074,c+r+.094,y+2.16,.012,null,0x7d7164)
      f.panel(c-r,y,c+r,y+2.09,.043,null,0x403c33,SKYLIGHT,[0,0,2,3])
    }
  }
  if(lower<9.9&&h>=10.1){
    f.band(9.971,.191,.181,.225,IVORY)
    const n=Math.max(1,Math.round(w/5.3))
    for(let j=0;j<n;j++){
      f.panel((j+.035)*w/n,lower,(j+.965)*w/n,9.65,.007,'corsoShop',0xb8b2a5,BRIGHT)
    }
  }
  if(h>27.3&&lower<26.9)f.band(26.931,.325,.291,.407,IVORY)
  f.band(h-.279,.305,.169,.225,STONE)
}

// Only the outward street edges are replaced. Keep the municipal massing,
// individual roof breaks and party walls behind the San Raffaele façades.
const viaWest=[67150,70958,58525,70982,71231]
function viaEdge(f,v){
  const [x,z]=f.base(f.w*.5)
  if(viaWest.includes(v.id))return f.az<-.972&&Math.abs(x-52.79-(z+74.4)*.111)<.42
  if(v.id===70874)return f.az>.965&&x<63.81&&z< -72.33&&Math.abs(x-63.51-(z+75.29)*.1045)<.46
  if(v.id===71579)return f.az>.93&&x<58.66
  return v.id===98225&&f.az>.994&&x<63.61
}
function outerWall(f,v,lower){
  if(viaEdge(f,v))return
  const h=v.top
  // Only the short front edge of 60279. The recessed entrance in
  // palace.js closes its own back and both reveals. Keep the roof
  // and all four other faces of the municipal volume.
  if(v.id===60279&&royalFront(f))lower=Math.max(lower,6.72)
  // The centre of Carminati is a passage. The lifted volumes on both
  // ends and the continuous street fronts are supplied in perimeter.js.
  if(v.tag==='carminati'){
    const [x,z]=f.base(f.w*.5)
    if(v.id===57115||v.id===58447){
      if(v.id===57115&&x>-173.3)return
      lower=Math.max(lower,9.19)
    }
    if(x>-173.36&&z<28.32&&z>-48.04)return
    if(v.id===61132&&x>-179.08&&z>28.31)return
  }
  if(v.id===69703){
    const [x,z]=f.base(f.w*.5)
    if(x>-173.45||(z<75.65&&x>-189.05))return
  }
  if(v.tag==='fabbrica'){
    const [x,z]=f.base(f.w*.5)
    if(x<176.25&&z>-32.75&&z<33)return
    if(v.id===59837||v.id===67306||v.id===68617){
      if(z>38.2)return
      if(v.id===59837&&x<182.7)return
      lower=Math.max(lower,8.8)
    }
  }
  if(v.tag==='arcivescovado'){
    const [x,z]=f.base(f.w*.5)
    if(v.id===67011&&z<61&&x>119.5)return
    if(v.id===59823&&x>221)return
    if(v.id===98192&&x>216.85)return
  }
  if(v.id===98183||v.id===98225){
    const [x,z]=f.base(f.w*.5)
    if(z>-67.6&&x>64.01&&x<122.5)return
    lower=Math.max(lower,10.32)
  }
  if(v.id===67658||v.id===58645){
    const [x,z]=f.base(f.w*.5)
    const edge=-67.65-Math.max(0,x-161)*.29
    if(v.id===67658&&z>edge-1.01&&x>134&&x<204)return
    lower=Math.max(lower,8.84)
  }
  if(v.id===58513||v.id===93523)lower=Math.max(28.59,lower)
  if(h<lower+.055||f.w<.035)return
  if(lower>=22&&v.roof!=='tile'&&h-lower>.84)return attic(f,v,lower)
  if((v.tag==='corso'||v.tag==='rinascente')&&f.w>2.18)return modernSide(f,v,lower)
  const chapel=v.tag==='chapel'
  const palace=v.tag==='palace'||v.tag==='museum'||v.tag==='court'||v.tag==='arcivescovado'
  const inside=v.tag.startsWith('back')&&v.tag!=='backS'&&galleryFace(f)
  const custom=inside||(v.tag==='palace'&&royalFront(f))
  const finish=palace?0xd4c7b4:chapel?0xac6745:0xc6ad94
  if(inside){
    if(h>26)f.panel(0,26,f.w,h,-.045,null,tone(finish,.62))
  }else if(custom||f.w<2.25||h-lower<3.7){
    f.panel(0,lower-.06,f.w,h,-.045,null,tone(finish,inside?.47:.88))
  }else{
    const count=Math.max(1,Math.round(f.w/(chapel?4.25:palace?4.55:4.46)))
    const bay=f.w/count
    const north=v.b===4893
    const partial=h<18||lower>7
    for(let j=0;j<count;j++){
      const x=bay*j
      const key=chapel?'apse':v.tag==='arcivescovado'?(j%2?'archbishopA':'archbishopB'):
        palace||partial?(j%2?'palaceA':'palaceB'):north?(j%2?'east1':'east2'):(j%2?'south1':'south2')
      const base=palace||partial||chapel?0:Math.min(6.1,h*.24)
      const y=Math.max(lower,base)
      if(base>lower){
        f.panel(x,lower-.06,x+bay,base,-.03,'palaceA',0xc5bbab,BRIGHT,[0,lower/base*.262,1,.262])
      }
      const s=palace||partial||chapel?0:.01
      f.panel(x,y,x+bay,h,-.03,key,0xe0d8ce,BRIGHT,[0,Math.max(s,(y-base)/(h-base)),1,1],[.68,.68,.94,.94])
    }
    f.band(h-.62,.14,.22,.295,STONE)
    if(f.detail&&lower<=.01)f.band(0,.61,.106,.18,tone(STONE,.72))
  }
  if(f.w>1.1&&!custom)f.band(h-.22,.231,.19,.23,tone(v.roof==='tile'?0x9c8069:STONE,.86))
}
const custom=new Set(['arch','loggia','towerE','towerW','campanile','frontE','frontW','frontS'])
const placement=new Map()
export function fabric(b,keys){
  for(const v of volumes){
    if(!keys.includes(v.tag))continue
    if(v.id===67596)continue // curved copper clock hood in perimeter.js
    if(v.roof!=='separate')cover(b,v)
    if(custom.has(v.tag))continue
    for(const ring of v.rings){
      for(let j=0;j<ring.length;j++){
        const face=b.frame(ring[(j+1)%ring.length],ring[j])
        if(face.w<.01)continue
        const key=face.x+':'+face.z+':'+v.id
        if(!placement.has(key))placement.set(key,adjacentHeight(face,v))
        outerWall(face,v,placement.get(key))
      }
    }
  }
}
